import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MOON_LAMP } from './SceneLayout';
import Application from '../Application';

const RADIUS = 66;
const BASE_HEIGHT = 23;
const MAGNET_HEIGHT = 1.4;
const GAP = 25;
const MOON_Y = BASE_HEIGHT + MAGNET_HEIGHT + GAP + RADIUS;
const INITIAL_YAW = -Math.PI / 2 + .1;
const TURN_PER_SECOND = 2 * Math.PI / 90; // one turn every 90 s
const GLOW_INTENSITY = 1.4;
/**
 * The globe lives on its own layer: the camera, the sun's shadow and the
 * pointer all include it, but the lamp's own shadow pass does not (its light
 * sits inside the globe, which would otherwise shade the whole room).
 */
export const GLOBE_LAYER = 2;
const SHADOW_EVERY = 2; // frames between lamp shadow refreshes while it is lit
const colour = (hex: number) => new THREE.Color(hex).convertSRGBToLinear();

export default class MoonLamp {
    readonly group = new THREE.Group();
    private readonly moon: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
    private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    private phase = 0;
    private readonly globe: THREE.MeshStandardMaterial;
    private readonly indicator: THREE.MeshStandardMaterial;
    /** Warm light thrown on the wall and desk while the lamp is on. */
    readonly glow: THREE.PointLight;
    private onGlow: number;
    /** Off until a visitor switches it on. */
    on = false;
    /** 0 (off) .. 1 (on), eased so the lamp fades rather than snaps. */
    private level = 1;
    private frame = 0;
    /** Extra turn from a double-click spin, in radians per second. */
    private spinSpeed = 0;
    private spinAngle = 0;

    constructor(colorMap?: THREE.Texture, normalMap?: THREE.Texture) {
        this.group.name = 'MoonLamp';
        this.group.position.copy(MOON_LAMP.position);
        this.group.rotation.y = MOON_LAMP.rotationY;

        const casing = new THREE.MeshStandardMaterial({ color: colour(0x262728), roughness: .61, envMapIntensity: .24 });
        const top = new THREE.MeshStandardMaterial({ color: colour(0x3a3a38), roughness: .76, envMapIntensity: .20 });
        const accent = new THREE.MeshStandardMaterial({ color: colour(0x78736a), metalness: .72, roughness: .52, envMapIntensity: .24 });
        const base = new THREE.Mesh(new RoundedBoxGeometry(152, BASE_HEIGHT, 142, 2, 4.5), casing);
        base.name = 'MoonLampBase';
        base.position.y = BASE_HEIGHT / 2;
        base.castShadow = true;
        base.receiveShadow = true;
        const magnet = new THREE.Mesh(new THREE.CylinderGeometry(44, 44, MAGNET_HEIGHT, 48), top);
        magnet.position.y = BASE_HEIGHT + MAGNET_HEIGHT / 2;
        magnet.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.RingGeometry(44, 45.1, 48), accent);
        rim.rotation.x = -Math.PI / 2;
        rim.position.y = BASE_HEIGHT + MAGNET_HEIGHT - .16;
        rim.receiveShadow = true;
        const button = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1.1, 20), accent);
        button.position.set(0, BASE_HEIGHT + .35, 57);
        const indicator = new THREE.MeshStandardMaterial({ color: colour(0x5f5143), roughness: .55, emissive: colour(0xffb35c), emissiveIntensity: 1 });
        this.indicator = indicator;
        const led = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .7, 12), indicator);
        led.position.set(0, BASE_HEIGHT + .94, 57);
        this.group.add(base, magnet, rim, button, led);

        for (const map of [colorMap, normalMap]) if (map) map.wrapS = THREE.RepeatWrapping;
        if (normalMap) normalMap.colorSpace = THREE.NoColorSpace;
        const globe = new THREE.MeshStandardMaterial({
            color: colour(0xd0ccc5), map: colorMap ?? null, normalMap: normalMap ?? null,
            normalScale: new THREE.Vector2(.8, .8), roughness: .88, envMapIntensity: .18,
            emissive: colour(0xffebcf), emissiveMap: colorMap ?? null, emissiveIntensity: colorMap ? .24 : .09,
        });
        globe.onBeforeCompile = shader => {
            // Interior diffusion softens the difference in transmission between maria and highlands.
            shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
                #ifdef USE_EMISSIVEMAP
                    // The GPU now decodes the sRGB map to linear; the weighting was tuned on sRGB values
                    float lunarAlbedo = dot(sRGBTransferOETF(texture2D(emissiveMap, vEmissiveMapUv)).rgb, vec3(.2126, .7152, .0722));
                    totalEmissiveRadiance *= .28 + lunarAlbedo * .78;
                #endif
            `);
        };
        this.globe = globe;
        // Switched on it glows clearly, even in the afternoon sun
        this.onGlow = globe.emissiveIntensity * 1.9;
        globe.emissiveIntensity = this.onGlow;
        this.moon = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 32), globe);
        this.moon.name = 'LunarGlobe';
        this.moon.position.y = MOON_Y;
        this.moon.rotation.y = INITIAL_YAW;
        this.moon.rotation.z = -.10;
        this.moon.castShadow = true;
        this.moon.receiveShadow = true;
        this.group.add(this.moon);

        // Always in the scene, shadows included (only its intensity changes, and
        // its shadow map only redraws while lit), so toggling never recompiles.
        this.glow = new THREE.PointLight(colour(0xffc58a), GLOW_INTENSITY, 2400, 2);
        this.glow.name = 'MoonLampGlow';
        this.glow.position.set(0, MOON_Y, 0);
        this.glow.castShadow = true;
        this.glow.shadow.mapSize.set(512, 512);
        this.glow.shadow.camera.near = RADIUS + 4;
        // Only the desk and the wall behind it: the window's shadow casters stay out
        this.glow.shadow.camera.far = 1400;
        this.glow.shadow.bias = -0.002;
        this.glow.shadow.radius = 3;
        this.glow.shadow.autoUpdate = false;
        this.group.add(this.glow);

        this.moon.layers.set(GLOBE_LAYER);
        const application = new Application();
        application.camera.instance.layers.enable(GLOBE_LAYER);
        application.world.lighting.key.shadow.camera.layers.enable(GLOBE_LAYER);
        this.apply(0);
    }

    /** Click: switch the lamp on or off. */
    toggle() {
        this.on = !this.on;
        if (this.motion.matches) this.apply(this.on ? 1 : 0);
        return this.on;
    }

    /** Double-click: a quick spin that slows back to the usual turn. */
    spin() {
        if (this.motion.matches) return;
        this.spinSpeed = 7.5;
    }

    private apply(level: number) {
        this.level = level;
        this.globe.emissiveIntensity = this.onGlow * (.06 + .94 * level);
        this.indicator.emissiveIntensity = level;
        this.glow.intensity = GLOW_INTENSITY * level;
        // One last redraw as it goes dark, then the shadow map rests
        this.glow.shadow.needsUpdate = true;
    }

    update(delta: number) {
        if (this.motion.matches) return;
        const dt = THREE.MathUtils.clamp(delta, 0, 50) / 1000;
        this.phase += dt;
        const target = this.on ? 1 : 0;
        if (this.level !== target) {
            const next = THREE.MathUtils.lerp(this.level, target, 1 - Math.exp(-dt * 6));
            this.apply(Math.abs(next - target) < 1e-3 ? target : next);
        }
        // Lit: keep its shadows current (leaves, swaying cables), a little less than every frame
        if (this.level > 0 && ++this.frame % SHADOW_EVERY === 0) this.glow.shadow.needsUpdate = true;
        // The spin decays smoothly back to the slow 90 s turn
        this.spinAngle += this.spinSpeed * dt;
        this.spinSpeed *= Math.exp(-dt * 1.1);
        if (this.spinSpeed < 1e-3) this.spinSpeed = 0;
        this.moon.position.y = MOON_Y + .85 * Math.sin(this.phase * 2 * Math.PI / 9.5);
        this.moon.rotation.y = INITIAL_YAW + (this.phase * TURN_PER_SECOND + this.spinAngle) % (2 * Math.PI);
    }
}
