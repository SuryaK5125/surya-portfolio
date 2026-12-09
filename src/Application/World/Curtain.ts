import * as THREE from 'three';
import Application from '../Application';
import { paneRects } from './WindowLight';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * A linen curtain drawn back to the left side of the (unseen) window. Like
 * the window itself it is a shadow caster only, never drawn, so it is seen
 * the way a real curtain beside you would be: its edge slips over the first
 * pane and its shadow sways softly across the window light on the wall and
 * the desk. Weighted at the hem, fixed at the rod, it drifts in a faint
 * draught and billows with the leaves' gust (the Ghost of Tsushima poster).
 */

const SEGMENTS = { x: 14, y: 24 };
// Local window units (mm): how far its edge reaches over the first pane, how
// much fabric is bunched behind the frame, and its distance into the room
const OVER_PANE = 26;
const BUNCH = 190;
const ROOM_SIDE = 14;

export default class Curtain {
    application: Application;
    mesh: THREE.Mesh;
    private base: Float32Array;
    private top: number;
    private height: number;
    private inner: number;
    private gustLevel = 0;
    private lastTime = 0;

    constructor(windowCaster: THREE.Object3D) {
        this.application = new Application();
        const panes = paneRects();
        const first = panes[0];
        const y0 = Math.min(...panes.map(p => p.y0)) - 90;
        const y1 = Math.max(...panes.map(p => p.y1)) + 70;
        this.top = y1;
        this.height = y1 - y0;
        this.inner = first.x0 + OVER_PANE;

        const width = OVER_PANE + BUNCH;
        const geometry = new THREE.PlaneGeometry(width, this.height, SEGMENTS.x, SEGMENTS.y);
        geometry.translate(this.inner - width / 2, (y0 + y1) / 2, ROOM_SIDE);
        this.base = Float32Array.from(geometry.attributes.position.array as Float32Array);

        const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
        material.shadowSide = THREE.DoubleSide;
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.name = 'CurtainShadowCaster';
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = false;
        this.mesh.frustumCulled = false;
        this.mesh.raycast = () => {};
        windowCaster.add(this.mesh);
        this.update();
    }

    /** A breath of wind through the window: the curtain billows, then settles. */
    gust() {
        this.gustLevel = 1;
    }

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        const still = prefersReducedMotion();
        const t = still ? 0 : now;
        this.gustLevel *= Math.exp(-dt * 0.55);
        const gust = still ? 0 : this.gustLevel;

        const position = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
        const out = position.array as Float32Array;
        const span = OVER_PANE + BUNCH;
        for (let i = 0; i < position.count; i++) {
            const x = this.base[i * 3], y = this.base[i * 3 + 1], z = this.base[i * 3 + 2];
            // 0 at the rod, 1 at the hem; 0 deep in the bunch, 1 at the free edge
            const drop = THREE.MathUtils.clamp((this.top - y) / this.height, 0, 1);
            const free = THREE.MathUtils.clamp(1 - (this.inner - x) / span, 0, 1);
            const sway = drop * drop * (3 - 2 * drop);
            // A slow draught: the edge drifts and ripples, more towards the hem
            const draught = Math.sin(t * 0.43 + y * 0.0021) * 0.6 + Math.sin(t * 0.91 + y * 0.0047 + 1.7) * 0.4;
            const across = sway * free * (12 * draught + 48 * gust * Math.sin(t * 2.6 + y * 0.004));
            // Gathered folds, rolling a little with the draught
            const fold = Math.sin(x * 0.075 + t * 0.35) * (3 + 5 * free) * (0.6 + 0.4 * sway);
            out[i * 3] = x + across;
            out[i * 3 + 1] = y;
            out[i * 3 + 2] = z + fold + sway * free * 24 * gust;
        }
        position.needsUpdate = true;
    }
}
