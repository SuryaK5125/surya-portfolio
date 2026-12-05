import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * A turnable 2x2 or 3x3, built in code to match the drawer's solved cube
 * models (the same edge length and the models' own sticker colours; those
 * models are single merged shells that cannot turn). Each piece is one mesh:
 * a rounded black body and its stickers merged with vertex colours.
 *
 * Orientation in its own frame, as held in WCA scrambling: U (white) is +Y,
 * F (green) is +X, so R (red) is -Z, L (orange) +Z, B (blue) -X, D (yellow) -Y.
 * The group's origin is the bottom centre, like the models.
 */

// Sticker colours per face, linear RGB. Blue leans a little towards cyan so it stays blue, not violet, in the warm sun
const COLOURS: { [face: string]: [number, number, number] } = {
    U: [0.8, 0.8, 0.8], D: [0.711, 0.428, 0.001], F: [0.009, 0.152, 0.021],
    B: [0.002, 0.085, 0.6], R: [0.376, 0.004, 0.006], L: [0.581, 0.149, 0.0],
};
const BODY: [number, number, number] = [0.012, 0.012, 0.012];
// Each face: its outward normal in the cube's frame
const NORMALS: { [face: string]: THREE.Vector3 } = {
    U: new THREE.Vector3(0, 1, 0), D: new THREE.Vector3(0, -1, 0),
    F: new THREE.Vector3(1, 0, 0), B: new THREE.Vector3(-1, 0, 0),
    R: new THREE.Vector3(0, 0, -1), L: new THREE.Vector3(0, 0, 1),
};
// Whole-cube rotations turn like the face they follow: x like R, y like U, z like F
const ROTATIONS: { [axis: string]: string } = { x: 'R', y: 'U', z: 'F' };

type Piece = { mesh: THREE.Mesh; home: THREE.Vector3; centre: boolean };
type Turn = { face: string; turns: number; whole: boolean; untracked?: boolean }; // turns: 1, 2 or -1; whole: x, y or z
type Turning = { turn: Turn; pieces: Piece[]; axis: THREE.Vector3; angle: number; progress: number };

export function parseMoves(text: string): Turn[] {
    return text.trim().split(/\s+/).filter(Boolean).map(token => {
        const turns = token.includes('2') ? 2 : token.includes("'") ? -1 : 1;
        const rotation = ROTATIONS[token[0]];
        if (rotation) return { face: rotation, turns, whole: true };
        const face = token[0];
        if (!NORMALS[face]) throw new Error(`Unknown move ${token}`);
        return { face, turns, whole: false };
    });
}

/** The inverse of a sequence: reversed, each turn undone. */
export function invertMoves(text: string) {
    const axis = (face: string) => Object.keys(ROTATIONS).find(k => ROTATIONS[k] === face) as string;
    return parseMoves(text).reverse().map(({ face, turns, whole }) => (whole ? axis(face) : face) + (turns === 2 ? '2' : turns === 1 ? "'" : '')).join(' ');
}

function coloured(geometry: THREE.BufferGeometry, colour: [number, number, number]) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const count = g.attributes.position.count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colours.set(colour, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    g.deleteAttribute('uv');
    return g;
}

export default class PuzzleCube {
    readonly group = new THREE.Group();
    readonly size: number;
    readonly n: number;
    private pieces: Piece[] = [];
    private queue: Turn[] = [];
    private turning: Turning | null = null;
    private pivot = new THREE.Group();
    private done: (() => void) | null = null;
    /** Whole-cube rotations played so far (undone before the next scramble). */
    private rotations: string[] = [];
    /** Seconds per quarter turn. */
    speed = 0.16;

    constructor(n: 2 | 3, size: number) {
        this.n = n;
        this.size = size;
        const pitch = size / n;
        const cubie = pitch * 0.985;
        const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.4 });
        const inner = new THREE.Group();
        inner.position.y = size / 2;
        inner.add(this.pivot);
        this.group.add(inner);
        const half = (n - 1) / 2;
        for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
            const at = new THREE.Vector3(x - half, y - half, z - half);
            // No hidden core piece
            if (n === 3 && at.lengthSq() === 0) continue;
            const parts = [coloured(new RoundedBoxGeometry(cubie, cubie, cubie, 2, cubie * 0.12), BODY)];
            for (const face in NORMALS) {
                const normal = NORMALS[face];
                if (at.dot(normal) < half - 1e-6) continue;
                // A rounded-square sticker standing just proud of the face
                const shape = new THREE.Shape();
                const s = cubie * 0.43, r = cubie * 0.09;
                shape.moveTo(-s + r, -s); shape.lineTo(s - r, -s); shape.quadraticCurveTo(s, -s, s, -s + r);
                shape.lineTo(s, s - r); shape.quadraticCurveTo(s, s, s - r, s); shape.lineTo(-s + r, s);
                shape.quadraticCurveTo(-s, s, -s, s - r); shape.lineTo(-s, -s + r); shape.quadraticCurveTo(-s, -s, -s + r, -s);
                const sticker = new THREE.ShapeGeometry(shape, 3);
                sticker.lookAt(normal);
                sticker.translate(normal.x * (cubie / 2 + 0.12), normal.y * (cubie / 2 + 0.12), normal.z * (cubie / 2 + 0.12));
                parts.push(coloured(sticker, COLOURS[face]));
            }
            const mesh = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, material);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.position.copy(at).multiplyScalar(pitch);
            inner.add(mesh);
            // Centres (one sticker) may sit turned in place on a solved cube
            this.pieces.push({ mesh, home: at.clone(), centre: parts.length === 2 });
        }
    }

    get busy() { return !!this.turning || this.queue.length > 0; }

    /** Solved in any orientation: every piece turned the same way as the whole cube, in its place. */
    get solved() {
        const pitch = this.size / this.n;
        const at = new THREE.Vector3();
        const reference = this.pieces.find(p => !p.centre);
        if (!reference) return true;
        const whole = reference.mesh.quaternion;
        const placed = new THREE.Vector3();
        return this.pieces.every(({ mesh, home, centre }) => {
            at.copy(mesh.position).divideScalar(pitch);
            placed.copy(home).applyQuaternion(whole);
            if (at.distanceTo(placed) > 1e-3) return false;
            // Centres may sit turned in place
            return centre || Math.abs(Math.abs(mesh.quaternion.dot(whole)) - 1) < 1e-4;
        });
    }

    /** Turns a (solved) cube back to white on top, green in front, before a scramble. */
    upright() {
        if (!this.rotations.length) return;
        const back = parseMoves(invertMoves(this.rotations.join(' '))).map(turn => ({ ...turn, untracked: true }));
        this.rotations = [];
        this.queue.push(...back);
    }

    /** Plays a sequence of moves; `then` runs when the last one lands. */
    play(text: string, then?: () => void) {
        this.queue.push(...parseMoves(text));
        this.done = then || null;
    }

    /** Applies moves at once, with no animation. */
    apply(text: string) {
        for (const turn of parseMoves(text)) {
            this.start(turn);
            this.finish();
        }
    }

    private start(turn: Turn) {
        const normal = NORMALS[turn.face];
        const half = (this.n - 1) / 2;
        const pitch = this.size / this.n;
        const pieces = turn.whole
            ? this.pieces.slice()
            : this.pieces.filter(({ mesh }) => Math.abs(mesh.position.dot(normal) / pitch - half) < 1e-3);
        if (turn.whole && !turn.untracked) {
            const axis = Object.keys(ROTATIONS).find(k => ROTATIONS[k] === turn.face) as string;
            this.rotations.push(axis + (turn.turns === 2 ? '2' : turn.turns === -1 ? "'" : ''));
        }
        this.pivot.quaternion.identity();
        this.pivot.updateMatrixWorld();
        for (const { mesh } of pieces) this.pivot.attach(mesh);
        // Clockwise seen from the face: a negative turn about its outward normal
        this.turning = { turn, pieces, axis: normal.clone(), angle: -turn.turns * Math.PI / 2, progress: 0 };
    }

    private finish() {
        const turning = this.turning;
        if (!turning) return;
        this.pivot.quaternion.setFromAxisAngle(turning.axis, turning.angle);
        this.pivot.updateMatrixWorld();
        const inner = this.pivot.parent as THREE.Object3D;
        const pitch = this.size / this.n;
        for (const { mesh } of turning.pieces) {
            inner.attach(mesh);
            // Snap to the grid and to exact quarter turns, so error never builds up
            mesh.position.divideScalar(pitch).set(Math.round(mesh.position.x * 2) / 2, Math.round(mesh.position.y * 2) / 2, Math.round(mesh.position.z * 2) / 2).multiplyScalar(pitch);
            const e = new THREE.Euler().setFromQuaternion(mesh.quaternion);
            const snap = (a: number) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
            mesh.quaternion.setFromEuler(new THREE.Euler(snap(e.x), snap(e.y), snap(e.z), e.order));
        }
        this.pivot.quaternion.identity();
        this.turning = null;
    }

    update(dt: number) {
        if (!this.turning) {
            const next = this.queue.shift();
            if (!next) return;
            this.start(next);
        }
        const turning = this.turning as Turning;
        const length = this.speed * Math.abs(turning.turn.turns);
        turning.progress = Math.min(1, turning.progress + dt / length);
        const t = turning.progress;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this.pivot.quaternion.setFromAxisAngle(turning.axis, turning.angle * eased);
        if (t < 1) return;
        this.finish();
        if (!this.queue.length && this.done) {
            const done = this.done;
            this.done = null;
            done();
        }
    }
}
