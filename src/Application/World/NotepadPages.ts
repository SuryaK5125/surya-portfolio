import * as THREE from 'three';
import Application from '../Application';

/**
 * The notepad in the lower drawer: its top page carries a handwritten to-do
 * list (Caveat, OFL, drawn on canvas) in place of the model's blank paper.
 * Static: it is not interactive.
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
        const draw = () => {
            material.map?.dispose();
            material.map = drawPage(TODO, 2);
            material.needsUpdate = true;
        };
        draw();
        void loadFont().then(draw);
    }
}
