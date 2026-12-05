import * as THREE from 'three';
import Application from '../Application';
import PuzzleCube, { invertMoves } from './PuzzleCube';
import { cubeSolves, CubeSolve } from '../../desktop/content/cubeSolves';
import { CameraKey } from '../Camera/Camera';

/**
 * The 2x2 and 3x3 in the top drawer: turnable cubes built in code (no models
 * are downloaded for them), placed by CubingDrawer. Click one to pick it up; it
 * offers Scramble (when solved) and Solve (when scrambled), each played as
 * real turns, with the scramble shown above it so it can be timed on the
 * drawer's timer. The cube keeps its state when put back; a refresh resets.
 */

type Kind = '2x2' | '3x3';
type Held = { marker?: HTMLButtonElement; kind: Kind; cube: PuzzleCube; solves: { scramble: string; solution: string }[]; next: number; current: number; phase: 'scrambling' | 'solving' | null };

const SPECS: { kind: Kind; model: string; n: 2 | 3; size: number }[] = [
    { kind: '2x2', model: 'Solved2x2', n: 2, size: 50 },
    { kind: '3x3', model: 'Solved3x3', n: 3, size: 56 },
];

/** A solution is kept only if it really solves its scramble. */
function checked(kind: Kind, n: 2 | 3, size: number, solve: CubeSolve) {
    const fallback = invertMoves(solve.scramble);
    if (!solve.solution) return { scramble: solve.scramble, solution: fallback };
    const test = new PuzzleCube(n, size);
    try {
        test.apply(solve.scramble);
        test.apply(solve.solution);
        if (test.solved) return { scramble: solve.scramble, solution: solve.solution };
    } catch (_) { /* reported below */ }
    console.warn(`${kind} solution does not solve "${solve.scramble}"; undoing the scramble instead.`);
    return { scramble: solve.scramble, solution: fallback };
}

export default class DrawerCubes {
    application: Application;
    private cubes: Held[] = [];
    private lastTime = 0;
    /** Faint "pick up" markers over the cubes while the top drawer is in view. */
    private markers = document.createElement('div');
    private projected = new THREE.Vector3();

    constructor() {
        this.application = new Application();
        this.markers.className = 'drawer-pickups';
        this.markers.setAttribute('role', 'group');
        this.markers.setAttribute('aria-label', 'Cubes you can pick up');
        (document.getElementById('ui') || document.body).appendChild(this.markers);
        this.application.resources.on('backgroundReady', () => this.swap());
        this.swap();
    }

    /** Adopts the turnable cubes the drawer placed (built in CubingDrawer) and adds their markers. */
    private swap() {
        if (this.cubes.length) return;
        const contents = this.application.scene.getObjectByName('SpeedcubingContents');
        if (!contents) return;
        for (const spec of SPECS) {
            const model = contents.children.find(child => child.name === spec.model);
            const cube = model?.userData.puzzle as PuzzleCube | undefined;
            if (!cube) continue;
            cube.group.name = `Puzzle${spec.kind}`;
            const solves = cubeSolves[spec.kind].map(solve => checked(spec.kind, spec.n, spec.size, solve));
            const held: Held = { kind: spec.kind, cube, solves, next: 0, current: -1, phase: null };
            const marker = document.createElement('button');
            marker.type = 'button';
            marker.className = 'drawer-pickup';
            marker.setAttribute('aria-label', `Pick up the ${spec.kind}`);
            marker.innerHTML = '<span class="drawer-pickup-ring" aria-hidden="true"></span><span class="drawer-pickup-label" aria-hidden="true">Pick up</span>';
            marker.addEventListener('click', event => {
                event.stopPropagation();
                this.application.world.inspector?.swap(() => this.pick(cube.group));
            });
            this.markers.appendChild(marker);
            held.marker = marker;
            this.cubes.push(held);
        }
    }

    /** The cubes' groups (for cheap pointer pre-tests). */
    get groups(): THREE.Object3D[] { return this.cubes.map(c => c.cube.group); }

    /** The cube a mesh belongs to, if any. */
    cubeOf(object: THREE.Object3D) {
        for (let p: THREE.Object3D | null = object; p; p = p.parent) {
            const held = this.cubes.find(c => c.cube.group === p);
            if (held) return held;
        }
        return null;
    }

    /** Picks a cube up into the inspector. */
    pick(object: THREE.Object3D) {
        const held = this.cubeOf(object);
        const inspector = this.application.world.inspector;
        if (!held || !inspector) return false;
        const { cube } = held;
        // Green front facing you, turned a little to show the top and right
        const pose = new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(24), THREE.MathUtils.degToRad(-122), 0, 'XYZ'));
        return inspector.pick({
            object: cube.group,
            size: cube.size * 1.6,
            pose,
            centre: new THREE.Vector3(0, cube.size / 2, 0),
            caption: () => {
                const solve = held.solves[held.current];
                if (held.phase === 'solving') return `Solve: ${solve.solution}`;
                if (held.phase === 'scrambling') return `Scramble: ${solve.scramble}`;
                if (cube.solved) return `${held.kind}: solved`;
                return `Scramble: ${solve.scramble}  ·  try timing it on the timer`;
            },
            actions: [
                {
                    label: 'Scramble',
                    disabled: () => cube.busy || !cube.solved,
                    run: () => {
                        if (cube.busy || !cube.solved) return;
                        held.current = held.next;
                        held.next = (held.next + 1) % held.solves.length;
                        held.phase = 'scrambling';
                        // Back to white on top first (a solve may end upside down)
                        cube.upright();
                        cube.play(held.solves[held.current].scramble, () => { held.phase = null; inspector.render(); });
                    },
                },
                {
                    label: 'Solve',
                    disabled: () => cube.busy || cube.solved,
                    run: () => {
                        if (cube.busy || cube.solved) return;
                        held.phase = 'solving';
                        cube.play(held.solves[held.current].solution, () => { held.phase = null; inspector.render(); });
                    },
                },
            ],
        });
    }

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        for (const { cube } of this.cubes) cube.update(dt);
        this.placeMarkers();
    }

    private placeMarkers() {
        const drawer = this.application.world.deskAndChair?.drawer;
        const camera = this.application.camera;
        const inspector = this.application.world.inspector;
        const key = camera.targetKeyframe || camera.currentKeyframe;
        const show = !!drawer && drawer.open && drawer.progress === 1 && !camera.freeCam && key === CameraKey.DRAWER && !camera.targetKeyframe;
        this.markers.classList.toggle('is-visible', show && !inspector?.busy);
        if (!show) return;
        const { width, height } = this.application.sizes;
        for (const { cube, marker } of this.cubes) {
            if (!marker) continue;
            const inHand = inspector?.holds(cube.group) ?? false;
            marker.hidden = inHand;
            marker.tabIndex = inHand ? -1 : 0;
            if (inHand) continue;
            // Just above the cube's top face
            cube.group.localToWorld(this.projected.set(0, cube.size + 10, 0)).project(camera.instance);
            const x = Math.round((this.projected.x * 0.5 + 0.5) * width);
            const y = Math.round((-this.projected.y * 0.5 + 0.5) * height);
            marker.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
    }
}
