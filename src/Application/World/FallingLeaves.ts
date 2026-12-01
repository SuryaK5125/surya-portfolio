import * as THREE from 'three';
import Application from '../Application';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Easter egg (Ghost of Tsushima poster): a gust carries a handful of red and
 * gold leaves across the sunbeam. Each leaf is a small double-sided cut-out
 * (an alpha mask drawn in code), lit by the room and casting a real shadow in
 * the window light. They ride the wind sideways, flutter and tumble, then
 * shrink away above the desk. No textures from files; built once, reused.
 */

const COUNT = 22;
const LIFE = 7.5; // seconds
const SIZE = 70; // mm across
const WIND = new THREE.Vector3(150, -95, 22); // mm per second: sideways and down
const COLOURS = [0xb3261c, 0xc9401f, 0xd8622a, 0xe09a36, 0x9c2a1d];

/** A five-lobed leaf silhouette as an alpha mask (white leaf, transparent ground). */
function leafMask() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    c.translate(size / 2, size * 0.58);
    c.fillStyle = '#fff';
    c.beginPath();
    const lobes = [-90, -38, 18, -142, 162].map(d => (d * Math.PI) / 180);
    const lengths = [52, 42, 30, 42, 30];
    c.moveTo(0, 0);
    lobes.forEach((angle, i) => {
        const r = lengths[i];
        const left = angle - 0.34, right = angle + 0.34;
        c.quadraticCurveTo(Math.cos(left) * r * 0.7, Math.sin(left) * r * 0.7, Math.cos(angle) * r, Math.sin(angle) * r);
        c.quadraticCurveTo(Math.cos(right) * r * 0.7, Math.sin(right) * r * 0.7, 0, 0);
    });
    c.fill();
    // Stem
    c.fillRect(-1.5, 0, 3, 22);
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
}

type Leaf = {
    mesh: THREE.Mesh;
    start: THREE.Vector3;
    delay: number;
    spin: THREE.Vector3;
    sway: number;
    phase: number;
};

export default class FallingLeaves {
    application: Application;
    group = new THREE.Group();
    private leaves: Leaf[] = [];
    private startedAt = -1;

    constructor() {
        this.application = new Application();
        this.group.name = 'FallingLeaves';
        this.group.visible = false;
        const mask = leafMask();
        const geometry = new THREE.PlaneGeometry(SIZE, SIZE);
        let seed = 41;
        const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        const materials = COLOURS.map(colour => new THREE.MeshStandardMaterial({
            color: new THREE.Color(colour).convertSRGBToLinear(),
            alphaMap: mask,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.7,
            envMapIntensity: 0.25,
        }));
        for (let i = 0; i < COUNT; i++) {
            const mesh = new THREE.Mesh(geometry, materials[i % materials.length]);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.raycast = () => {};
            this.group.add(mesh);
            this.leaves.push({
                mesh,
                // Enter high on the window side and in front of the wall
                start: new THREE.Vector3(-1050 + random() * 850, 900 + random() * 420, -380 + random() * 600),
                delay: random() * 1.6,
                spin: new THREE.Vector3(0.8 + random() * 1.6, 0.6 + random() * 1.4, 0.4 + random()),
                sway: 30 + random() * 45,
                phase: random() * Math.PI * 2,
            });
        }
        this.application.scene.add(this.group);
    }

    /** Sends one gust of leaves through the room (ignored while one is passing). */
    gust() {
        if (prefersReducedMotion()) return false;
        const now = this.application.time.elapsed / 1000;
        if (this.startedAt >= 0 && now - this.startedAt < LIFE + 1.6) return false;
        this.startedAt = now;
        this.group.visible = true;
        return true;
    }

    update() {
        if (this.startedAt < 0) return;
        const elapsed = this.application.time.elapsed / 1000 - this.startedAt;
        if (elapsed > LIFE + 1.7) {
            this.startedAt = -1;
            this.group.visible = false;
            return;
        }
        for (const leaf of this.leaves) {
            const t = elapsed - leaf.delay;
            const { mesh } = leaf;
            if (t <= 0 || t >= LIFE) {
                mesh.visible = false;
                continue;
            }
            mesh.visible = true;
            // The gust is strongest early, then the leaves settle into a drift
            const carried = t * 0.75 + (1 - Math.exp(-t * 1.4)) * 0.9;
            mesh.position.set(
                leaf.start.x + WIND.x * carried + Math.sin(t * 2.1 + leaf.phase) * leaf.sway,
                leaf.start.y + WIND.y * t + Math.sin(t * 3.3 + leaf.phase) * 12,
                leaf.start.z + WIND.z * t + Math.cos(t * 1.7 + leaf.phase) * leaf.sway * 0.6
            );
            mesh.rotation.set(leaf.spin.x * t + leaf.phase, leaf.spin.y * t, Math.sin(t * leaf.spin.z) * 1.2);
            // Shrink away at the end of each leaf's flight
            const fade = 1 - THREE.MathUtils.smoothstep(t, LIFE - 1.1, LIFE);
            mesh.scale.setScalar(Math.max(0.001, fade));
        }
    }
}
