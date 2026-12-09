import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * The notepad in the lower drawer: its top page carries a handwritten to-do
 * list (Caveat, OFL, drawn on canvas) in place of the model's blank paper.
 * Double-click it (lower drawer open) and the top page tears off, folds
 * itself into a paper dart, handwriting and all, and glides up through the
 * sunbeam and out towards the window; the pad shows the next page.
 *
 * The notepad model lies flat in its own frame: paper top at y = 8.58,
 * x from -50.7 to 52.7, binding along z = -24, pages run towards +z.
 */

const PAGE = { x0: -50.2, x1: 52.2, z0: -21.5, z1: 123.2, y: 8.84 };
const INK = '#141d42';
const DONE = '#4a557a';

type Line = { text: string; done?: boolean };
type Page = { title: string; lines: Line[] };

const TODO: Page = {
    title: 'to do',
    lines: [
        { text: 'open the window', done: true },
        { text: 'make coffee', done: true },
        { text: 'tidy the cables' },
        { text: 'find the other secrets' },
    ],
};

// Each flight uses up a page; the pad keeps a running account of them
const NEXT_PAGES: Page[] = [
    { title: 'to do', lines: [{ text: 'fold a paper plane', done: true }, { text: 'tidy the cables' }, { text: 'find the other secrets' }] },
    { title: 'to do', lines: [{ text: 'fold another one', done: true }, { text: 'stop folding planes' }, { text: 'tidy the cables' }] },
    { title: 'to do', lines: [{ text: 'buy a new notepad' }, { text: 'tidy the cables' }] },
];

// Plane timing (s): the page lifts, folds, then flies
const LIFT = 0.35, FOLD = 1.0, FLY = 4.6;
const SHEET = { w: PAGE.x1 - PAGE.x0, l: PAGE.z1 - PAGE.z0 };

/** Where a point of the flat sheet ends up in the folded dart (nose towards +z). */
function folded(x: number, z: number, out: THREE.Vector3) {
    const u = x / (SHEET.w / 2);
    const v = (z + SHEET.l / 2) / SHEET.l; // 0 tail, 1 nose
    const side = Math.sign(u) || 1;
    const a = Math.abs(u);
    const keel = 0.28;
    if (a < keel) {
        // The keel: both halves folded down together under the spine
        const k = (keel - a) / keel;
        out.set(side * 1.2, -k * 24 * (1 - v * 0.85), z * 0.94);
    } else {
        // The wings: a dart's swept planform, a touch of dihedral
        const t = (a - keel) / (1 - keel);
        const span = SHEET.w * 0.46 * Math.pow(1 - v, 0.85);
        out.set(side * (1.2 + t * span), t * 7, z * 0.94);
    }
    return out;
}

let fontReady: Promise<void> | null = null;
function loadFont() {
    if (!fontReady) {
        const face = new FontFace('NotepadHand', "url('fonts/caveat-latin-500-normal.woff2') format('woff2')", { weight: '500' });
        fontReady = face.load().then(loaded => { document.fonts.add(loaded); }).catch(() => undefined);
    }
    return fontReady;
}

function drawPage(page: Page, number: number) {
    const w = 512, h = Math.round(512 * (PAGE.z1 - PAGE.z0) / (PAGE.x1 - PAGE.x0));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    c.fillStyle = '#f6f2e8';
    c.fillRect(0, 0, w, h);
    // Faint rules and a margin, like the pad's own paper
    const top = 92, rule = 64;
    c.strokeStyle = 'rgba(92, 132, 190, 0.32)';
    c.lineWidth = 1.5;
    for (let y = top + rule; y < h - 10; y += rule) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = 'rgba(205, 80, 80, 0.35)';
    c.beginPath(); c.moveTo(58, 0); c.lineTo(58, h); c.stroke();

    // A slightly uneven hand: each line sits a little off the rule
    let seed = 31 + number * 17;
    const wobble = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5);
    c.fillStyle = INK;
    c.textBaseline = 'alphabetic';
    c.font = '500 74px NotepadHand, cursive';
    c.save();
    c.translate(70, top + rule - 12);
    c.rotate(-0.025);
    c.fillText(page.title, 0, 0);
    const width = c.measureText(page.title).width;
    c.strokeStyle = INK; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 9); c.quadraticCurveTo(width / 2, 13, width + 6, 7); c.stroke();
    c.restore();

    c.font = '500 54px NotepadHand, cursive';
    page.lines.forEach((line, i) => {
        const y = top + rule * (i + 2) - 9 + wobble() * 4;
        const x = 72 + wobble() * 6;
        c.save();
        c.translate(x, y);
        c.rotate(wobble() * 0.02);
        c.fillStyle = line.done ? DONE : INK;
        const mark = line.done ? '☑ ' : line.done === false || page.title === 'to do' ? '☐ ' : '– ';
        // Long lines get a smaller hand rather than running off the page
        const room = w - x - 18;
        const natural = c.measureText(mark + line.text).width;
        if (natural > room) c.font = `500 ${Math.floor(54 * room / natural)}px NotepadHand, cursive`;
        c.fillText(mark + line.text, 0, 0);
        if (line.done) {
            const lw = c.measureText(mark + line.text).width;
            c.strokeStyle = DONE; c.lineWidth = 3;
            c.beginPath(); c.moveTo(44, -16); c.lineTo(lw + 4, -18); c.stroke();
        }
        c.restore();
        c.font = '500 54px NotepadHand, cursive';
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
}

export default class NotepadPages {
    application: Application;
    private page?: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
    private model?: THREE.Object3D;
    private pages = 0;
    private flight?: {
        group: THREE.Group;
        mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
        flat: Float32Array;
        start: number;
        launched: boolean;
        path?: THREE.CatmullRomCurve3;
        from: THREE.Vector3;
        /** The double-click that sent it, which lets its sound play */
        input?: Event;
        bank: number;
    };
    private target = new THREE.Vector3();
    private ahead = new THREE.Vector3();

    constructor() {
        this.application = new Application();
        this.application.resources.on('backgroundReady', () => this.attach());
        this.attach();
    }

    /** Lays the page on the model once it is in the drawer. */
    private attach() {
        if (this.page) return;
        const contents = this.application.scene.getObjectByName('LowerDrawerContents');
        const model = contents?.children.find(child => child.name === 'Notepad');
        if (!model) return;
        this.model = model;
        const geometry = new THREE.PlaneGeometry(PAGE.x1 - PAGE.x0, PAGE.z1 - PAGE.z0);
        // Flat on the pad, the top of the page towards the binding
        geometry.rotateX(-Math.PI / 2);
        geometry.translate((PAGE.x0 + PAGE.x1) / 2, PAGE.y, (PAGE.z0 + PAGE.z1) / 2);
        const material = new THREE.MeshStandardMaterial({
            color: 0xd9d4c8, roughness: 0.92, envMapIntensity: 0.3,
            polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
        });
        this.page = new THREE.Mesh(geometry, material);
        this.page.name = 'NotepadPage';
        this.page.receiveShadow = true;
        model.add(this.page);
        // First draw now; redraw once the handwriting font is in
        const draw = () => this.showPage();
        draw();
        void loadFont().then(draw);
    }

    /** The pad's current top page: the to-do list, then the running account. */
    private showPage() {
        const material = this.page?.material;
        if (!material) return;
        material.map?.dispose();
        const page = this.pages === 0 ? TODO : NEXT_PAGES[Math.min(this.pages, NEXT_PAGES.length) - 1];
        material.map = drawPage(page, 2 + this.pages);
        material.needsUpdate = true;
    }

    get flying() { return !!this.flight; }

    /**
     * Tears off the top page and sends it out of the window as a paper dart.
     * The lower drawer must be open; returns false if it cannot fly now.
     */
    fly(input?: Event): boolean {
        const page = this.page, model = this.model;
        if (!page || !model || this.flight) return false;
        const still = prefersReducedMotion();
        if (still) {
            // No flight: the page is simply gone, and the pad moves on
            this.pages++;
            this.showPage();
            return true;
        }
        // The flying sheet: its own copy of the page, subdivided so it can fold
        const geometry = new THREE.PlaneGeometry(SHEET.w, SHEET.l, 12, 18);
        geometry.rotateX(-Math.PI / 2);
        // Top of the page (by the binding) becomes the nose, at +z
        geometry.rotateY(Math.PI);
        // The flying sheet takes the page's texture with it
        const map = page.material.map;
        page.material.map = null;
        const material = new THREE.MeshStandardMaterial({
            map, roughness: 0.9, envMapIntensity: 0.3, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.raycast = () => {};
        const group = new THREE.Group();
        group.name = 'PaperPlane';
        group.add(mesh);
        // Starts exactly where the page lies on the pad
        model.updateWorldMatrix(true, false);
        group.position.copy(model.localToWorld(new THREE.Vector3((PAGE.x0 + PAGE.x1) / 2, PAGE.y + 0.4, (PAGE.z0 + PAGE.z1) / 2)));
        group.quaternion.copy(model.getWorldQuaternion(new THREE.Quaternion()))
            .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
        this.application.scene.add(group);
        this.flight = {
            group, mesh, flat: Float32Array.from(geometry.attributes.position.array as Float32Array),
            start: this.application.time.elapsed / 1000, launched: false, from: group.position.clone(), input, bank: 0,
        };
        // The next page shows beneath at once
        this.pages++;
        this.showPage();
        return true;
    }

    update() {
        const flight = this.flight;
        if (!flight) return;
        const t = this.application.time.elapsed / 1000 - flight.start;
        const { group, mesh, flat } = flight;

        // Lift: off the pad, nose rising a little
        const lift = THREE.MathUtils.smoothstep(t, 0, LIFT);
        // Fold: sides first, then the keel, eased
        const fold = THREE.MathUtils.smoothstep(t, LIFT * 0.6, LIFT + FOLD);
        if (fold < 1 || !mesh.userData.folded) {
            const position = mesh.geometry.attributes.position as THREE.BufferAttribute;
            const out = position.array as Float32Array;
            for (let i = 0; i < position.count; i++) {
                const x = flat[i * 3], z = flat[i * 3 + 2];
                const edge = Math.abs(x) / (SHEET.w / 2);
                const own = THREE.MathUtils.smoothstep(fold * 1.35 - (1 - edge) * 0.35, 0, 1);
                folded(x, z, this.target);
                out[i * 3] = x + (this.target.x - x) * own;
                out[i * 3 + 1] = this.target.y * own;
                out[i * 3 + 2] = z + (this.target.z - z) * own;
            }
            position.needsUpdate = true;
            mesh.geometry.computeVertexNormals();
            mesh.geometry.computeBoundingSphere();
            if (fold >= 1) mesh.userData.folded = true;
        }
        if (!flight.launched) {
            group.position.copy(flight.from).y += lift * 70 + fold * 50;
            if (t >= LIFT + FOLD) this.launch();
            return;
        }

        // Flight: up through the sunbeam and away towards the window
        const f = (t - LIFT - FOLD) / FLY;
        if (f >= 1 || !flight.path) { this.land(); return; }
        // Picks up speed off the launch, then glides at an even pace
        const eased = f < 0.2 ? f * f / 0.4 : f - 0.1;
        const at = 0.02 + (eased / 0.9) * 0.98;
        flight.path.getPointAt(at, group.position);
        flight.path.getPointAt(Math.min(1, at + 0.01), this.ahead);
        group.lookAt(this.ahead);
        // Banks into its turns (from how the heading swings), plus a little flutter
        flight.path.getTangentAt(Math.min(1, at + 0.04), this.target);
        const turn = this.ahead.sub(group.position).normalize().cross(this.target).y;
        flight.bank = THREE.MathUtils.lerp(flight.bank, THREE.MathUtils.clamp(turn * 9, -0.9, 0.9), 0.08);
        group.rotateZ(flight.bank + Math.sin(t * 9) * 0.04);
    }

    private launch() {
        const flight = this.flight;
        if (!flight) return;
        flight.launched = true;
        const from = flight.group.position.clone();
        // Climbs out of the drawer over the desk, sweeps right across the
        // poster wall through the window light (its shadow on the wall), then
        // banks round and leaves by the window (front left, above the room)
        flight.path = new THREE.CatmullRomCurve3([
            from,
            from.clone().add(new THREE.Vector3(80, 240, 60)),
            new THREE.Vector3(-150, 420, -150),
            new THREE.Vector3(420, 620, -330),
            new THREE.Vector3(680, 760, 20),
            new THREE.Vector3(60, 780, 320),
            new THREE.Vector3(-900, 820, 900),
            new THREE.Vector3(-2500, 1250, 2300),
        ], false, 'centripetal');
        // The drawer closes behind it, so the camera follows the flight from the desk
        const drawer = this.application.world.deskAndChair?.drawer;
        if (drawer?.lowerOpen) drawer.setLowerOpen(false);
        UIEventBus.dispatch('sceneSound', { cue: 'wind', input: flight.input });
    }

    private land() {
        const flight = this.flight;
        if (!flight) return;
        flight.group.removeFromParent();
        flight.mesh.geometry.dispose();
        // The map is the pad's old page texture, now unused
        flight.mesh.material.map?.dispose();
        flight.mesh.material.dispose();
        this.flight = undefined;
    }
}
