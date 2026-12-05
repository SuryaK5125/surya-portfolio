import * as THREE from 'three';
import Application from '../Application';
import { LEGO_CAR } from './SceneLayout';

/**
 * LEGO 10295 Porsche 911 (Turbo) by Sleepy Sea Otter (CC-BY-4.0, see ASSETS.md),
 * optimised by tools/model-pipeline (optimize_porsche.py in Blender, then
 * build-porsche.js): millimetres, wheels on y = 0, nose towards +X, one mesh
 * per LEGO colour.
 */
export default class LegoPorsche {
    application: Application;
    model: THREE.Group;

    constructor() {
        this.application = new Application();
        const gltf = this.application.resources.items.gltfModel.porscheModel;

        this.model = gltf.scene;
        this.model.position.copy(LEGO_CAR.position);
        this.model.rotation.y = LEGO_CAR.rotationY;

        this.model.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;
            const material = child.material as THREE.MeshStandardMaterial;
            child.receiveShadow = true;
            if (material.transparent) {
                // Trans-clear/black pieces: let the cabin show through
                child.castShadow = false;
                material.depthWrite = false;
            } else {
                child.castShadow = true;
            }
            if (material.userData.print) {
                // Printed decorations lie on the surface of the part below them
                material.polygonOffset = true;
                material.polygonOffsetFactor = -1;
                material.polygonOffsetUnits = -4;
            }
        });

        this.application.scene.add(this.model);
        this.buildLights();
    }

    // ---- Headlights (double-click the car) --------------------------------

    on = false;
    private lenses: THREE.Sprite[] = [];
    private beam!: THREE.SpotLight;
    private level = 0;
    private lastTime = 0;

    /**
     * Two lenses on the front-wing domes (found from the trans-clear parts,
     * in the model's millimetres, nose towards +X), a soft halo round each,
     * and one warm beam onto the desk ahead. The beam is always in the scene
     * at zero intensity when off, so switching never recompiles shaders.
     */
    private buildLights() {
        const halo = (() => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 64;
            const c = canvas.getContext('2d') as CanvasRenderingContext2D;
            const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, 'rgba(255,255,255,1)');
            g.addColorStop(0.35, 'rgba(255,244,214,0.55)');
            g.addColorStop(1, 'rgba(255,236,200,0)');
            c.fillStyle = g;
            c.fillRect(0, 0, 64, 64);
            return new THREE.CanvasTexture(canvas);
        })();
        for (const z of [52, -52]) {
            // A camera-facing glow, so it reads from any angle the car is seen at
            const lens = new THREE.Sprite(new THREE.SpriteMaterial({
                map: halo, color: 0xfff1d6, transparent: true, opacity: 0,
                depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }));
            lens.scale.set(46, 46, 1);
            lens.position.set(160, 61, z);
            lens.raycast = () => {};
            lens.renderOrder = 6;
            this.model.add(lens);
            this.lenses.push(lens);
        }
        this.beam = new THREE.SpotLight(0xffe6bd, 0, 1000, THREE.MathUtils.degToRad(26), 0.6, 1);
        this.beam.name = 'PorscheHeadlights';
        this.beam.position.set(160, 62, 0);
        this.beam.target.position.set(600, -60, 0);
        this.model.add(this.beam, this.beam.target);
    }

    /** Double-click: lights on or off. Returns the new state. */
    toggleLights() {
        this.on = !this.on;
        return this.on;
    }

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        const target = this.on ? 1 : 0;
        if (this.level === target) return;
        // A quick flicker up as the lamps strike; a soft fade out
        const rate = this.on ? 9 : 6;
        this.level = THREE.MathUtils.lerp(this.level, target, 1 - Math.exp(-dt * rate));
        if (Math.abs(this.level - target) < 1e-3) this.level = target;
        for (const lens of this.lenses) lens.material.opacity = this.level;
        this.beam.intensity = 3.2 * this.level;
    }
}
