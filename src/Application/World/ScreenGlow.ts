import * as THREE from 'three';
import Application from '../Application';

/**
 * Soft light from the display spilling onto the desk and keyboard deck in
 * front of the laptop. The screen itself is live HTML under the canvas, so a
 * post-processing bloom has nothing to sample; this reproduces the effect in
 * the scene instead. One procedural, additive, depth-tested quad: no image
 * assets, no extra passes, and the canvas's transparent screen cutout is
 * left untouched.
 */

const SPILL_COLOUR = 0xb9d3ff; // cool white-blue, like the desktop wallpaper
const SPILL_OPACITY = 0.38;
const SURFACE_LIFT = 1.6; // above the contact shadows (1.1) and shadow catcher (0.8)

function createSpillTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    // Radial falloff, brightest at the laptop-facing edge (top of the texture)
    const gradient = context.createRadialGradient(size / 2, size * 0.08, 0, size / 2, size * 0.08, size * 0.62);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    gradient.addColorStop(0.7, 'rgba(255,255,255,0.1)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
}

export default class ScreenGlow {
    mesh: THREE.Mesh;

    constructor(laptop: THREE.Object3D) {
        const application = new Application();
        const bounds = new THREE.Box3().setFromObject(laptop);
        const width = (bounds.max.x - bounds.min.x) * 1.9;
        const depth = width * 0.62;

        this.mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(width, depth),
            new THREE.MeshBasicMaterial({
                map: createSpillTexture(),
                color: SPILL_COLOUR,
                transparent: true,
                opacity: SPILL_OPACITY,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false,
                toneMapped: false,
            })
        );
        this.mesh.name = 'ScreenSpill';
        this.mesh.rotation.x = -Math.PI / 2;
        // Texture top (brightest) sits at the laptop's front edge, fading outward
        this.mesh.position.set(
            (bounds.min.x + bounds.max.x) / 2,
            SURFACE_LIFT,
            bounds.max.z + depth / 2 - 40
        );
        this.mesh.renderOrder = 2;
        application.scene.add(this.mesh);
    }
}
