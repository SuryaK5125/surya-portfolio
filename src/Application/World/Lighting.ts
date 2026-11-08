import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import Application from '../Application';
import { ScreenFrame } from './ScreenFrame';

// Cool neutral darkness beyond the room (was a warm brown-black)
const BACKGROUND = 0x0a0b0c;
// Reflections come from a procedural room (no image assets); subtle, so the
// key light still shapes everything.
const ENV_INTENSITY = 0.45;

/**
 * Soft daylight. One large, gently warm-neutral key from the front-left (the
 * scene's original light direction, so its identity is unchanged) casting
 * soft, blurred shadows; a cool sky/ground hemisphere; a faint cool fill from
 * the right so dark objects keep their form; a cool rim to lift them off the
 * wall; procedural reflections; and the laptop screen's own spill.
 * Contact darkening under objects comes from World/ContactShadows.
 */
export default class Lighting {
    application: Application;
    scene: THREE.Scene;
    key: THREE.SpotLight;
    screenLight: THREE.PointLight | null = null;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;

        this.scene.background = new THREE.Color(BACKGROUND);
        this.scene.fog = new THREE.Fog(BACKGROUND, 3400, 8000);

        const renderer = this.application.renderer.instance;
        const pmrem = new THREE.PMREMGenerator(renderer);
        this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();

        // Sky: cool and bright; ground bounce: neutral grey from the floor
        const hemisphere = new THREE.HemisphereLight(0xdde4ec, 0x3b3936, 0.36);
        this.scene.add(hemisphere);

        // Key: a broad, soft source from the front-left (the scene's original
        // light direction). A wide spotlight rather than a parallel light, so the
        // light pools on the desk and falls off gently across the wall and floor.
        this.key = new THREE.SpotLight(0xfff2e4, 2.0, 0, 0.56, 0.98, 0);
        this.key.position.set(-2150, 3000, 1750);
        this.key.target.position.set(-120, -80, -180);
        this.key.castShadow = true;
        this.key.shadow.mapSize.set(2048, 2048);
        this.key.shadow.camera.near = 1200;
        this.key.shadow.camera.far = 6500;
        // Variance shadow map (Renderer.ts): radius/blurSamples give a soft penumbra
        this.key.shadow.bias = -0.0004;
        this.key.shadow.normalBias = 0.4;
        this.key.shadow.radius = 7;
        this.key.shadow.blurSamples = 14;
        this.scene.add(this.key, this.key.target);

        // Soft cool fill from front-right so speaker baffles and the keyboard read
        const fill = new THREE.DirectionalLight(0xdfe7f4, 0.32);
        fill.position.set(900, 600, 1500);
        this.scene.add(fill);

        // Cool rim from behind-right to separate dark objects from the wall
        const rim = new THREE.DirectionalLight(0xbfcdff, 0.32);
        rim.position.set(900, 900, -900);
        this.scene.add(rim);
    }

    /**
     * The lit display gently illuminates the keyboard and desk in front of it.
     * A short-range point light just in front of the panel (much lighter than
     * an area light, which would add ~200 KB of lookup tables to the bundle).
     */
    addScreenLight(frame: ScreenFrame) {
        const light = new THREE.PointLight(0xdbe4ff, 0.55, 650, 2);
        light.position.copy(frame.position).addScaledVector(frame.normal, 70);
        this.scene.add(light);
        this.screenLight = light;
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
                        material.envMapIntensity = ENV_INTENSITY;
                    }
                }
            }
        });
    }
}
