import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import Application from '../Application';
import { ScreenFrame } from './ScreenFrame';

const BACKGROUND = 0x0b0908;
// Reflections come from a procedural room (no image assets); kept subtle so
// the warm key light dominates.
const ENV_INTENSITY = 0.35;

/**
 * Restrained, warm lighting: one shadow-casting key, a soft hemisphere fill,
 * a cool rim, procedural reflections, and a soft spill from the laptop screen.
 */
export default class Lighting {
    application: Application;
    scene: THREE.Scene;
    key: THREE.DirectionalLight;
    screenLight: THREE.PointLight | null = null;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;

        this.scene.background = new THREE.Color(BACKGROUND);
        this.scene.fog = new THREE.Fog(BACKGROUND, 3200, 7500);

        const renderer = this.application.renderer.instance;
        const pmrem = new THREE.PMREMGenerator(renderer);
        this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();

        const hemisphere = new THREE.HemisphereLight(0xffe9d2, 0x231c17, 0.45);
        this.scene.add(hemisphere);

        // Warm key from front-left, casting soft shadows across the desk
        this.key = new THREE.DirectionalLight(0xffd2a1, 1.7);
        this.key.position.set(-900, 1400, 900);
        this.key.target.position.set(0, 0, -120);
        this.key.castShadow = true;
        this.key.shadow.mapSize.set(2048, 2048);
        const shadowCamera = this.key.shadow.camera as THREE.OrthographicCamera;
        shadowCamera.left = -1100;
        shadowCamera.right = 1100;
        shadowCamera.top = 900;
        shadowCamera.bottom = -900;
        shadowCamera.near = 200;
        shadowCamera.far = 4000;
        this.key.shadow.bias = -0.0004;
        this.key.shadow.normalBias = 0.6;
        this.key.shadow.radius = 4;
        this.scene.add(this.key, this.key.target);

        // Cool rim from behind-right to separate dark objects from the wall
        const rim = new THREE.DirectionalLight(0xa9bcff, 0.35);
        rim.position.set(900, 800, -900);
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
