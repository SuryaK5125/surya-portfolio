import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import Application from '../Application';
import { ScreenFrame } from './ScreenFrame';
import { STUDIO } from './StudioEnvironment';
import { createWindowCaster } from './WindowLight';
import { prefersReducedMotion } from '../Utils/motion';
import { installSoftShadows } from '../Utils/SoftShadows';
import { setRoomEnvironment } from '../Utils/threeSetup';

// Softer reflections: the room is lit by one warm window, not a softbox.
const ENV_INTENSITY = 0.32;

// Nominal late-afternoon sun, low from the front left. The window is fixed in
// the room relative to this sun; per-visit and slow drift offsets move only the
// sun, so the pane light slides across the wall the way real sunlight does.
const SUN_BASE = new THREE.Vector3(-2700, 2500, 3000);
const SUN_TARGET = new THREE.Vector3(-110, 230, -560);
const SUN_INTENSITY = 2.7;
const SUN_CONE = 0.62;
const SHADOW_NEAR = 900;
const SHADOW_FAR = 9000;
// The window sits this far from the nominal sun along its ray.
const WINDOW_DISTANCE = 2050;

// Golden hour, art-directed. Degrees and ratios; every value stays inside a
// range that keeps the composition (panes across the poster wall, the left
// of the desk in light, the right in shade).
const RANGE = {
    // Where the sun sits on arrival (one value per visit)
    visitAzimuth: [-4.5, 3.0],
    visitElevation: [-2.0, 2.2],
    visitWarmth: [0, 1],
    visitIntensity: [0.95, 1.04],
    // Slow wander from there (amplitude, seconds per noise knot)
    driftAzimuth: [1.1, 170],
    driftElevation: [0.55, 230],
    driftWarmth: [0.12, 260],
    // Thin cloud: rare, soft attenuation
    cloudDepth: 0.15,
    cloudKnot: 26,
};
const WARM = new THREE.Color(0xffba74);
const SOFT = new THREE.Color(0xffd5a8);
const HAZE = new THREE.Color(0xf6e6d4);

/** Smooth, non-repeating 1D value noise in [-1, 1] (seeded hash per knot). */
function valueNoise(t: number, seed: number) {
    const hash = (n: number) => {
        const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
        return (s - Math.floor(s)) * 2 - 1;
    };
    const i = Math.floor(t);
    const f = t - i;
    const u = f * f * f * (f * (f * 6 - 15) + 10);
    return hash(i) + (hash(i + 1) - hash(i)) * u;
}
/** Two octaves, so the wander has no single visible rhythm. */
const organic = (t: number, seed: number) => valueNoise(t, seed) * 0.72 + valueNoise(t * 2.13 + 5.7, seed + 19) * 0.28;
const pick = ([a, b]: number[], r: number) => a + (b - a) * r;

// The Star Destroyer passing the window: seconds, and how far it travels (mm)
const FLYOVER = { duration: 7, span: 2000, dim: 0.14, size: 1.5, height: 380 };

/**
 * "After class, golden hour": one warm low sun through an unseen window does
 * the drawing. A cool sky fill keeps the shadow side legible, a faint warm
 * bounce lifts the floor, and the laptop is the second, cooler light.
 */
export default class Lighting {
    application: Application;
    scene: THREE.Scene;
    key: THREE.SpotLight;
    window: THREE.Mesh;
    screenLight: THREE.PointLight | null = null;
    /** Current sun strength relative to its nominal intensity (clouds, visit). */
    sunStrength = 1;
    hemisphere!: THREE.HemisphereLight;
    private skyBase!: THREE.Color;
    /** Fill lights the weather turns up or down. */
    fill!: THREE.DirectionalLight;
    rim!: THREE.DirectionalLight;
    /**
     * Set by Weather each frame: how the sun and sky depart from golden hour
     * (identity values = golden hour as art-directed).
     */
    weather = {
        sun: 1,
        colour: new THREE.Color(1, 1, 1),
        colourMix: 0,
        elevation: 0,
        sky: new THREE.Color(1, 1, 1),
        skyIntensity: 0.34,
    };
    private visit = { azimuth: 0, elevation: 0, warmth: 0.5, intensity: 1, seed: 0 };
    private offset = new THREE.Vector3();
    private axis = new THREE.Vector3();
    private ship: { mesh: THREE.Mesh; start: number } | null = null;

    private shadowFrame = false;
    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;

        // Must be patched before any shadow-receiving material compiles.
        installSoftShadows({ near: SHADOW_NEAR, far: SHADOW_FAR, halfAngle: SUN_CONE, sourceAngle: 0.0115 });

        this.scene.background = new THREE.Color(STUDIO.background);
        this.scene.fog = null;

        const renderer = this.application.renderer.instance;
        const pmrem = new THREE.PMREMGenerator(renderer);
        // Not scene.environment: see setRoomEnvironment (keeps per-material reflection levels)
        setRoomEnvironment(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
        pmrem.dispose();

        // Sky (cool, from above) and bounce (warm, from the floor and wood)
        const hemisphere = new THREE.HemisphereLight(0xb6c6d4, 0x6b5240, 0.34);
        this.scene.add(hemisphere);
        this.hemisphere = hemisphere;
        this.skyBase = hemisphere.color.clone();

        // Every visit arrives at a slightly different moment of the same hour
        const random = Math.random;
        this.visit = {
            azimuth: pick(RANGE.visitAzimuth, random()),
            elevation: pick(RANGE.visitElevation, random()),
            warmth: pick(RANGE.visitWarmth, random()),
            intensity: pick(RANGE.visitIntensity, random()),
            seed: random() * 1000,
        };

        // Sun through the window. A spot gives the light a gentle falloff
        // across the room; the window caster cuts it into panes.
        this.key = new THREE.SpotLight(0xffc585, SUN_INTENSITY, 0, SUN_CONE, 0.4, 0);
        this.key.position.copy(SUN_BASE);
        this.key.target.position.copy(SUN_TARGET);
        this.key.castShadow = true;
        const shadowSize = window.innerWidth > 700 ? 4096 : 2048;
        this.key.shadow.mapSize.set(shadowSize, shadowSize);
        this.key.shadow.camera.near = SHADOW_NEAR;
        this.key.shadow.camera.far = SHADOW_FAR;
        this.key.shadow.bias = -0.00012;
        this.key.shadow.normalBias = 1.2;
        // Redrawn on alternate frames (see update): the sun drifts slowly and
        // the moving casters (leaves, drops, the passing ship) read the same at 30 Hz
        this.key.shadow.autoUpdate = false;
        this.key.shadow.needsUpdate = true;
        this.scene.add(this.key, this.key.target);

        // The window is fixed in the room, placed on the nominal sun's ray
        this.window = createWindowCaster();
        const ray = SUN_TARGET.clone().sub(SUN_BASE).normalize();
        this.window.position.copy(SUN_BASE).addScaledVector(ray, WINDOW_DISTANCE);
        this.window.lookAt(SUN_TARGET);
        // A frame that leans a hair off true, like an old house
        this.window.rotateZ(THREE.MathUtils.degToRad(-1.2));
        // Opening a little lower in the wall, so the panes cross the posters
        // and the back of the desk rather than the bare wall above them
        this.window.translateY(-140);
        this.window.updateMatrixWorld();
        this.scene.add(this.window);

        // Cool skylight from the front right: keeps speaker baffles and the
        // keyboard readable on the side the sun doesn't reach. No shadows.
        const sky = new THREE.DirectionalLight(0xa9bccd, 0.26);
        sky.position.set(1600, 1200, 1900);
        this.scene.add(sky);
        this.fill = sky;

        // Faint warm rim from behind: separates dark objects from the wall.
        const rim = new THREE.DirectionalLight(0xffe2c2, 0.16);
        rim.position.set(900, 1100, -900);
        this.scene.add(rim);
        this.rim = rim;

        this.update();
    }

    /** The laptop display lights the keyboard deck and desk in front of it. */
    addScreenLight(frame: ScreenFrame) {
        const light = new THREE.PointLight(0xcbdcff, 0.42, 640, 2);
        light.position.copy(frame.position).addScaledVector(frame.normal, 90);
        this.scene.add(light);
        this.screenLight = light;
    }

    /**
     * The sun's slow life: a per-visit position plus an organic wander with no
     * loop, and the odd thin cloud. Held still for reduced motion.
     */
    /** Lower the sun's shadow resolution (the renderer's quality fallback). */
    reduceShadows() {
        const shadow = this.key.shadow;
        if (shadow.mapSize.x <= 2048) return false;
        shadow.mapSize.set(2048, 2048);
        shadow.map?.dispose();
        (shadow as { map: THREE.WebGLRenderTarget | null }).map = null;
        shadow.needsUpdate = true;
        return true;
    }

    update() {
        this.shadowFrame = !this.shadowFrame;
        if (this.shadowFrame) this.key.shadow.needsUpdate = true;
        const still = prefersReducedMotion();
        const t = still ? 0 : this.application.time.elapsed / 1000;
        const { seed } = this.visit;
        const deg = THREE.MathUtils.degToRad;

        const now = this.application.time.elapsed / 1000;
        const azimuth = this.visit.azimuth + organic(t / RANGE.driftAzimuth[1], seed) * RANGE.driftAzimuth[0];
        const elevation = this.visit.elevation + organic(t / RANGE.driftElevation[1], seed + 41) * RANGE.driftElevation[0] + this.weather.elevation;
        const warmth = THREE.MathUtils.clamp(this.visit.warmth + organic(t / RANGE.driftWarmth[1], seed + 83) * RANGE.driftWarmth[0], 0, 1);

        // Thin cloud: mostly clear, occasionally a soft dip lasting tens of seconds
        const cloudNoise = still ? -1 : valueNoise(t / RANGE.cloudKnot, seed + 131) * 0.65 + valueNoise(t / (RANGE.cloudKnot * 0.37), seed + 173) * 0.35;
        const cloud = THREE.MathUtils.smoothstep(cloudNoise, 0.32, 0.85);

        // Rotate the sun about its target: azimuth around up, elevation around the side axis
        this.offset.copy(SUN_BASE).sub(SUN_TARGET);
        this.offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), deg(azimuth));
        this.axis.set(0, 1, 0).cross(this.offset).normalize();
        this.offset.applyAxisAngle(this.axis, deg(-elevation));
        this.key.position.copy(SUN_TARGET).add(this.offset);

        this.key.color.copy(WARM).lerp(SOFT, warmth).lerp(HAZE, cloud * 0.28);
        // The season (Japanese posters) leans the light, still golden hour
        const seasons = this.application.world?.seasons;
        this.hemisphere.color.copy(this.skyBase);
        if (seasons) {
            this.key.color.multiply(seasons.sun);
            this.hemisphere.color.multiply(seasons.sky);
        }
        // The weather (laptop's Weather app): morning, night, rain
        const weather = this.weather;
        this.key.color.lerp(weather.colour, weather.colourMix);
        this.hemisphere.color.multiply(weather.sky);
        this.hemisphere.intensity = weather.skyIntensity;
        this.sunStrength = this.visit.intensity * (1 - RANGE.cloudDepth * cloud);
        this.sunStrength *= 1 - FLYOVER.dim * this.updateShip(now);
        this.sunStrength *= weather.sun;
        this.key.intensity = SUN_INTENSITY * this.sunStrength;
    }

    /**
     * A Star Destroyer passes outside the window: a dagger silhouette between
     * the sun and the panes, so its real shadow sweeps across the room.
     */
    flyover() {
        if (this.ship) return;
        const hull = new THREE.Shape();
        // Seen from below: the wedge, with the engine block across its stern
        hull.moveTo(430, 0);
        hull.lineTo(-330, 170);
        hull.lineTo(-330, 60);
        hull.lineTo(-372, 60);
        hull.lineTo(-372, -60);
        hull.lineTo(-330, -60);
        hull.lineTo(-330, -170);
        hull.lineTo(430, 0);
        const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
        material.shadowSide = THREE.DoubleSide;
        const mesh = new THREE.Mesh(new THREE.ShapeGeometry(hull), material);
        mesh.name = 'PassingShip';
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        mesh.raycast = () => {};
        mesh.scale.setScalar(FLYOVER.size);
        this.scene.add(mesh);
        this.ship = { mesh, start: this.application.time.elapsed / 1000 };
        this.updateShip(this.ship.start);
    }

    /** Moves the passing ship; returns how much of the window it shades (0..1). */
    private updateShip(now: number) {
        if (!this.ship) return 0;
        const p = (now - this.ship.start) / FLYOVER.duration;
        if (p >= 1) {
            this.scene.remove(this.ship.mesh);
            this.ship.mesh.geometry.dispose();
            (this.ship.mesh.material as THREE.Material).dispose();
            this.ship = null;
            return 0;
        }
        // Slides across the outside of the window (towards the sun), a little
        // nose-down, unhurried at the edges of the view. High enough that its
        // shadow crosses the panes of light on the wall.
        const eased = p * p * (3 - 2 * p);
        const x = (eased - 0.5) * 2 * FLYOVER.span;
        this.window.updateMatrixWorld();
        this.ship.mesh.position.copy(this.window.localToWorld(new THREE.Vector3(x, FLYOVER.height - eased * 160, -260)));
        this.ship.mesh.quaternion.copy(this.window.quaternion);
        this.ship.mesh.rotateZ(THREE.MathUtils.degToRad(-4));
        return Math.sin(Math.PI * p);
    }

    /** Applies the shared reflection strength to every PBR material in the scene. */
    applyEnvironmentIntensity() {
        this.scene.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                const materials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];
                for (const material of materials) {
                    if (material instanceof THREE.MeshStandardMaterial) {
                        material.envMapIntensity = Math.min(material.envMapIntensity, ENV_INTENSITY);
                    }
                }
            }
        });
    }
}
