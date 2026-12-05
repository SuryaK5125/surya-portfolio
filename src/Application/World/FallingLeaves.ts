import * as THREE from 'three';
import Application from '../Application';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Easter egg (Ghost of Tsushima poster): a gust carries a stream of crimson
 * and gold leaves across the sunbeam, thick at first and thinning as it
 * passes. Two leaf cut-outs (a lobed maple and a fan) share one alpha mask
 * atlas; every leaf is an instance of a single double-sided mesh, lit by the
 * room and casting a real shadow in the window light. They ride the wind,
 * flutter and tumble, then shrink away. Built once, reused, one draw call.
 */

const COUNT = 84;
const LIFE = 6.5; // seconds each leaf is in flight
const STREAM = 3.2; // seconds over which the leaves enter
const SIZE = 64; // mm across, before per-leaf variation
const WIND = new THREE.Vector3(185, -105, 26); // mm per second: sideways and down
// Mostly crimson and scarlet, with a few golds and one deep rust
const COLOURS = [0xa81e1a, 0xc0261d, 0xd23a22, 0x9a1b17, 0xb8301c, 0xe06a2a, 0xe8a23a, 0x7e1d16];

/** A two-cell alpha atlas: a five-lobed maple (left) and a fan leaf (right). */
function leafAtlas() {
    const cell = 128;
    const canvas = document.createElement('canvas');
    canvas.width = cell * 2;
    canvas.height = cell;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    c.fillStyle = '#fff';

    // Maple
    c.save();
    c.translate(cell / 2, cell * 0.6);
    c.beginPath();
    const lobes = [-90, -40, 14, -140, 166].map(d => (d * Math.PI) / 180);
    const lengths = [54, 44, 30, 44, 30];
    c.moveTo(0, 0);
    lobes.forEach((angle, i) => {
        const r = lengths[i];
        const left = angle - 0.3, right = angle + 0.3;
        c.quadraticCurveTo(Math.cos(left) * r * 0.62, Math.sin(left) * r * 0.62, Math.cos(angle) * r, Math.sin(angle) * r);
        c.quadraticCurveTo(Math.cos(right) * r * 0.62, Math.sin(right) * r * 0.62, 0, 0);
    });
    c.fill();
    c.fillRect(-1.5, 0, 3, 24);
    c.restore();

    // Fan
    c.save();
    c.translate(cell * 1.5, cell * 0.78);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-48, -58);
    c.quadraticCurveTo(-30, -78, -6, -70);
    c.lineTo(0, -60);
    c.lineTo(6, -70);
    c.quadraticCurveTo(30, -78, 48, -58);
    c.closePath();
    c.fill();
    c.fillRect(-1.5, 0, 3, 20);
    c.restore();

    return new THREE.CanvasTexture(canvas);
}

type Leaf = {
    start: THREE.Vector3;
    delay: number;
    spin: THREE.Vector3;
    sway: number;
    phase: number;
    scale: number;
    drift: number;
};

export default class FallingLeaves {
    application: Application;
    mesh: THREE.InstancedMesh;
    private leaves: Leaf[] = [];
    private startedAt = -1;
    private dummy = new THREE.Object3D();

    constructor() {
        this.application = new Application();
        const atlas = leafAtlas();
        let seed = 41;
        const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

        // Half the instances use the maple cell, half the fan cell
        const geometry = new THREE.PlaneGeometry(SIZE, SIZE);
        const fan = new Float32Array(COUNT);
        const material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            alphaMap: atlas,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
            roughness: 0.72,
            envMapIntensity: 0.25,
        });
        // Pick the atlas cell per instance (the depth material for shadows
        // reads the same alphaMap, so it is patched the same way)
        const pickCell = (shader: { vertexShader: string }) => {
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nattribute float aFan;')
                .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.x = vMapUv.x * 0.5 + aFan * 0.5;\n#endif\n#ifdef USE_ALPHAMAP\nvAlphaMapUv.x = vAlphaMapUv.x * 0.5 + aFan * 0.5;\n#endif');
        };
        material.onBeforeCompile = pickCell;
        const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: atlas, alphaTest: 0.5, side: THREE.DoubleSide });
        depth.onBeforeCompile = pickCell;

        this.mesh = new THREE.InstancedMesh(geometry, material, COUNT);
        this.mesh.name = 'FallingLeaves';
        this.mesh.customDepthMaterial = depth;
        this.mesh.castShadow = true;
        this.mesh.receiveShadow = true;
        this.mesh.frustumCulled = false;
        this.mesh.visible = false;
        this.mesh.raycast = () => {};
        const tint = new THREE.Color();
        for (let i = 0; i < COUNT; i++) {
            fan[i] = random() < 0.35 ? 1 : 0;
            tint.set(COLOURS[Math.floor(random() * COLOURS.length)]).convertSRGBToLinear();
            this.mesh.setColorAt(i, tint);
            this.leaves.push({
                // Enter high on the window side, spread through the room's depth
                start: new THREE.Vector3(-1250 + random() * 950, 640 + random() * 600, -380 + random() * 980),
                // Front-loaded: most arrive in the first second of the gust
                delay: Math.pow(random(), 1.8) * STREAM,
                spin: new THREE.Vector3(0.8 + random() * 2.2, 0.6 + random() * 1.8, 0.5 + random() * 1.2),
                sway: 25 + random() * 55,
                phase: random() * Math.PI * 2,
                scale: 0.6 + random() * 0.75,
                drift: 0.8 + random() * 0.45,
            });
        }
        geometry.setAttribute('aFan', new THREE.InstancedBufferAttribute(fan, 1));
        this.application.scene.add(this.mesh);
    }

    /** Sends one gust of leaves through the room (ignored while one is passing). */
    /** The season's colours for the next gust (see Seasons). */
    setPalette(colours: number[]) {
        let seed = 7;
        const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        const tint = new THREE.Color();
        for (let i = 0; i < COUNT; i++) {
            tint.set(colours[Math.floor(random() * colours.length)]).convertSRGBToLinear();
            this.mesh.setColorAt(i, tint);
        }
        if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }

    gust() {
        if (prefersReducedMotion()) return false;
        const now = this.application.time.elapsed / 1000;
        if (this.startedAt >= 0 && now - this.startedAt < LIFE + STREAM) return false;
        this.startedAt = now;
        this.mesh.visible = true;
        return true;
    }

    update() {
        if (this.startedAt < 0) return;
        const elapsed = this.application.time.elapsed / 1000 - this.startedAt;
        if (elapsed > LIFE + STREAM + 0.1) {
            this.startedAt = -1;
            this.mesh.visible = false;
            return;
        }
        const { dummy } = this;
        this.leaves.forEach((leaf, i) => {
            const t = elapsed - leaf.delay;
            if (t <= 0 || t >= LIFE) {
                dummy.scale.setScalar(0);
                dummy.updateMatrix();
                this.mesh.setMatrixAt(i, dummy.matrix);
                return;
            }
            // Pushed hard at first, then settling into a lazy drift
            const carried = (t * 0.7 + (1 - Math.exp(-t * 1.5)) * 1.0) * leaf.drift;
            dummy.position.set(
                leaf.start.x + WIND.x * carried + Math.sin(t * 2.1 + leaf.phase) * leaf.sway,
                leaf.start.y + WIND.y * t * leaf.drift + Math.sin(t * 3.3 + leaf.phase) * 14,
                leaf.start.z + WIND.z * t + Math.cos(t * 1.7 + leaf.phase) * leaf.sway * 0.6
            );
            dummy.rotation.set(leaf.spin.x * t + leaf.phase, leaf.spin.y * t, Math.sin(t * leaf.spin.z) * 1.2);
            // Grow in at the start of the flight and shrink away at the end
            const life = THREE.MathUtils.smoothstep(t, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(t, LIFE - 1.1, LIFE));
            dummy.scale.setScalar(Math.max(0.001, life * leaf.scale));
            dummy.updateMatrix();
            this.mesh.setMatrixAt(i, dummy.matrix);
        });
        this.mesh.instanceMatrix.needsUpdate = true;
    }
}
