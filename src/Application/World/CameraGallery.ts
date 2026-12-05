import * as THREE from 'three';
import Application from '../Application';
import { photos } from '../../desktop/content/photos';

/**
 * The digital camera in the lower drawer: click it and it comes up out of the
 * drawer and turns its back to you, where its screen plays back a handful of
 * photos (Prev / Next), played back like tape: colour bleed, soft colour,
 * scanlines, grain and a drifting tracking band, with the deck's PLAY display.
 * Photos are prepared by tools/camera-photos.py, which strips every bit of
 * metadata; they load only when the camera is picked up.
 *
 * The screen is a canvas texture on a plane laid over the model's own rear
 * display, in the model's frame (mm).
 */

// The model's rear display, in its own frame (measured off the GLB by
// raycasting its back). The model lies on its back: lens along +Y, display
// facing -Y, its top towards +Z. The back is not square to Y: it leans
// 5.8 degrees about Z (its depth runs from -20.65 at x = -42 to -14.39 at
// x = 20), so the screen is laid along that slope, 0.15 mm proud of it.
const TILT = Math.atan(0.101);
const NORMAL = new THREE.Vector3(Math.sin(TILT), -Math.cos(TILT), 0);
export const SCREEN = {
    centre: new THREE.Vector3(-11, -17.52, 39).addScaledVector(NORMAL, 0.15),
    width: 55,
    height: 43,
};
const PIXELS = { width: 640, height: 480 };
// The playback dial (the round multi-selector beside the display), printed on
// the same flat back: tap its right half for the next photo, left for the last
const DIAL = { x: 30.3, z: 34.7, radius: 9.5 };
const surface = (x: number) => -17.42 + 0.101 * (x + 10);

export default class CameraGallery {
    application: Application;
    private model: THREE.Object3D | null = null;
    private screen?: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    private canvas = document.createElement('canvas');
    private texture = new THREE.CanvasTexture(this.canvas);
    private images: (HTMLImageElement | null)[] = photos.map(() => null);
    private index = 0;
    private taped = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
    private grains: HTMLCanvasElement[] = [];
    private lastFrame = 0;
    private dial?: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    private dialHot = false;
    /** The free view before Centre, to go back to on a second press. */
    private beforeCentre: ReturnType<NonNullable<Application['world']['inspector']>['snapshot']> | null = null;
    private centredPose = new THREE.Quaternion();

    constructor() {
        this.application = new Application();
        this.canvas.width = PIXELS.width;
        this.canvas.height = PIXELS.height;
        this.texture.colorSpace = THREE.SRGBColorSpace;
        this.texture.anisotropy = 8;
        this.application.resources.on('backgroundReady', () => this.attach());
        this.attach();
    }

    private attach() {
        if (this.model) return;
        const contents = this.application.scene.getObjectByName('LowerDrawerContents');
        const model = contents?.children.find(child => child.name === 'DigitalCamera');
        if (!model) return;
        this.model = model;
        const geometry = new THREE.PlaneGeometry(SCREEN.width, SCREEN.height);
        // Facing -Y, picture up along +Z, then leaning with the camera's back
        geometry.rotateX(Math.PI / 2);
        geometry.rotateZ(TILT);
        geometry.translate(SCREEN.centre.x, SCREEN.centre.y, SCREEN.centre.z);
        // Self-lit, like a real display; dark until picked up
        this.screen = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }));
        this.screen.name = 'Camera screen';
        this.screen.visible = false;
        this.screen.raycast = () => {};
        model.add(this.screen);

        // A faint ring and arrows over the dial, so it reads as the way through
        const mark = document.createElement('canvas');
        mark.width = mark.height = 256;
        const c = mark.getContext('2d') as CanvasRenderingContext2D;
        c.strokeStyle = '#fff';
        c.lineWidth = 7;
        c.beginPath(); c.arc(128, 128, 112, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
        for (const side of [-1, 1]) {
            c.beginPath();
            c.moveTo(128 + side * 70, 100); c.lineTo(128 + side * 92, 128); c.lineTo(128 + side * 70, 156);
            c.stroke();
        }
        const dialGeometry = new THREE.PlaneGeometry(DIAL.radius * 2.3, DIAL.radius * 2.3);
        dialGeometry.rotateX(Math.PI / 2);
        dialGeometry.rotateZ(TILT);
        const at = new THREE.Vector3(DIAL.x, surface(DIAL.x), DIAL.z).addScaledVector(NORMAL, 0.2);
        dialGeometry.translate(at.x, at.y, at.z);
        this.dial = new THREE.Mesh(dialGeometry, new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(mark), transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
        }));
        this.dial.name = 'Camera dial marker';
        this.dial.visible = false;
        this.dial.raycast = () => {};
        model.add(this.dial);
    }

    /** Which half of the dial a point (in the camera's frame) is on: -1, 1, or 0 off it. */
    private dialSide(local: THREE.Vector3) {
        const dx = local.x - DIAL.x, dz = local.z - DIAL.z;
        if (Math.hypot(dx, dz) > DIAL.radius * 1.15) return 0;
        return dx < 0 ? -1 : 1;
    }

    /** Is this mesh part of the camera? */
    owns(object: THREE.Object3D) {
        for (let p: THREE.Object3D | null = object; p; p = p.parent) if (p === this.model) return true;
        return false;
    }

    private load(i: number) {
        if (this.images[i] || !photos[i]) return;
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => { if (i === this.index) this.draw(); };
        image.src = photos[i].file;
        this.images[i] = image;
    }

    /** A photo as tape: colour bleed, soft lifted colour and scanlines (worked out once per photo). */
    private tape(image: HTMLImageElement) {
        const cached = this.taped.get(image);
        if (cached) return cached;
        const { width: w, height: h } = this.canvas;
        const work = document.createElement('canvas');
        work.width = w; work.height = h;
        const c = work.getContext('2d') as CanvasRenderingContext2D;
        // A touch soft, like a VHS luma channel
        c.filter = 'blur(0.6px)';
        c.drawImage(image, 0, 0, w, h);
        c.filter = 'none';
        const source = c.getImageData(0, 0, w, h);
        const out = c.createImageData(w, h);
        const a = source.data, b = out.data;
        const bleed = 3; // chroma smears sideways: red right, blue left
        for (let y = 0; y < h; y++) {
            const scan = y % 2 ? 0.86 : 1;
            for (let x = 0; x < w; x++) {
                const i = (y * w + x) * 4;
                const r = a[(y * w + Math.max(0, x - bleed)) * 4];
                const g = a[i + 1];
                const bl = a[(y * w + Math.min(w - 1, x + bleed)) * 4 + 2];
                // Less saturated, blacks lifted, a faint warm cast
                const l = 0.3 * r + 0.59 * g + 0.11 * bl;
                const k = 0.78;
                b[i] = (14 + (l + (r - l) * k) * 0.9 + 6) * scan;
                b[i + 1] = (12 + (l + (g - l) * k) * 0.88) * scan;
                b[i + 2] = (18 + (l + (bl - l) * k) * 0.84) * scan;
                b[i + 3] = 255;
            }
        }
        c.putImageData(out, 0, 0);
        this.taped.set(image, work);
        return work;
    }

    /** Grain for the live layer: a few frames, reused. */
    private grain() {
        if (this.grains.length) return this.grains;
        const { width: w, height: h } = this.canvas;
        for (let f = 0; f < 3; f++) {
            const g = document.createElement('canvas');
            g.width = w / 2; g.height = h / 2;
            const c = g.getContext('2d') as CanvasRenderingContext2D;
            const data = c.createImageData(g.width, g.height);
            for (let i = 0; i < data.data.length; i += 4) {
                const v = Math.random() * 255;
                data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
                data.data[i + 3] = 18;
            }
            c.putImageData(data, 0, 0);
            this.grains.push(g);
        }
        return this.grains;
    }

    private draw() {
        const c = this.canvas.getContext('2d') as CanvasRenderingContext2D;
        const { width: w, height: h } = this.canvas;
        c.fillStyle = '#050505';
        c.fillRect(0, 0, w, h);
        c.font = 'bold 30px "Courier New", Courier, monospace';
        c.textBaseline = 'top';
        if (!photos.length) {
            c.fillStyle = '#d8d8d8';
            c.textAlign = 'center';
            c.fillText('NO TAPE', w / 2, h / 2 - 15);
            this.texture.needsUpdate = true;
            return;
        }
        const image = this.images[this.index];
        if (image?.complete && image.naturalWidth) {
            c.drawImage(this.tape(image), 0, 0);
            // Live: grain, and a tracking band that drifts down the picture
            const t = performance.now() / 1000;
            c.drawImage(this.grain()[Math.floor(t * 12) % 3], 0, 0, w, h);
            const band = ((t * 0.09) % 1.3) * h - 40;
            if (band > -30 && band < h) {
                const shift = 6 + Math.sin(t * 23) * 3;
                c.drawImage(this.canvas, 0, band, w, 16, shift, band, w, 16);
                c.fillStyle = 'rgba(255, 255, 255, 0.07)';
                c.fillRect(0, band + 4, w, 6);
            }
        } else {
            c.fillStyle = '#9a9a9a';
            c.textAlign = 'center';
            c.fillText('LOADING', w / 2, h / 2 - 15);
        }
        // The deck's on-screen display
        c.shadowColor = 'rgba(255, 255, 255, 0.6)';
        c.shadowBlur = 6;
        c.fillStyle = '#f2f2f2';
        c.textAlign = 'left';
        c.fillText('PLAY ►', 26, 22);
        c.textAlign = 'right';
        c.fillText(`${this.index + 1}/${photos.length}`, w - 26, 22);
        const caption = photos[this.index].caption;
        if (caption) {
            c.textAlign = 'left';
            c.font = 'bold 24px "Courier New", Courier, monospace';
            c.fillText(caption.toUpperCase(), 26, h - 50, w - 52);
        }
        c.shadowBlur = 0;
        this.texture.needsUpdate = true;
    }

    /** While it is in hand, the tape keeps playing (about 12 frames a second). */
    update() {
        if (this.dial?.visible) {
            // A slow, faint breathing; brighter under the pointer
            const breath = 0.32 + 0.18 * Math.sin(performance.now() / 1000 * 2.4);
            this.dial.material.opacity = this.dialHot ? 0.95 : breath;
        }
        if (!this.screen?.visible || !photos.length) return;
        const now = performance.now();
        if (now - this.lastFrame < 80) return;
        this.lastFrame = now;
        this.draw();
    }

    private step(by: number) {
        if (photos.length < 2) return;
        this.index = (this.index + by + photos.length) % photos.length;
        this.load(this.index);
        this.load((this.index + 1) % photos.length);
        this.draw();
    }

    /** Centred, and not turned since (a drag hands it back to the free view). */
    private isCentred() {
        const held = this.application.world.inspector?.held;
        if (!this.beforeCentre || !held) return false;
        return Math.abs(Math.abs(held.object.quaternion.dot(this.centredPose)) - 1) < 1e-4 || this.application.world.inspector.moving;
    }

    /** Until photos are added (tools/camera-photos.py) the camera is only a prop. */
    get hasPhotos() { return photos.length > 0; }

    /** Picks the camera up, screen towards you. */
    pick() {
        const inspector = this.application.world.inspector;
        if (!this.model || !inspector || !this.hasPhotos) return false;
        this.attach();
        // Its back (the display) towards you, held upright: model X to the
        // right, its top (+Z) up, the display (-Y) facing the camera
        const pose = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
            new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)))
            // Square to you, allowing for the lean of its back
            .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -TILT));
        return inspector.pick({
            object: this.model,
            size: 72,
            pose,
            centre: SCREEN.centre.clone(),
            caption: () => (photos.length ? photos[this.index].caption || '' : ''),
            actions: [
                { label: '‹ Prev', run: () => this.step(-1), disabled: () => photos.length < 2 },
                // Square it up and bring the screen close; again to go back to the free view
                {
                    label: () => (this.isCentred() ? 'Free view' : 'Centre'),
                    run: () => {
                        if (this.isCentred() && this.beforeCentre) {
                            inspector.restore(this.beforeCentre);
                            this.beforeCentre = null;
                            return;
                        }
                        this.beforeCentre = inspector.snapshot();
                        inspector.frame(34, SCREEN.centre);
                        this.centredPose.copy(inspector.goal);
                    },
                },
                { label: 'Next ›', run: () => this.step(1), disabled: () => photos.length < 2 },
            ],
            tappable: local => {
                this.dialHot = !!local && this.dialSide(local) !== 0;
                return this.dialHot;
            },
            onTap: local => {
                const side = this.dialSide(local);
                if (side) this.step(side);
            },
            onPick: () => {
                this.load(this.index);
                this.load((this.index + 1) % Math.max(1, photos.length));
                this.draw();
                if (this.screen) this.screen.visible = true;
                if (this.dial) this.dial.visible = true;
            },
            onReturn: () => {
                this.beforeCentre = null;
                if (this.screen) this.screen.visible = false;
                if (this.dial) this.dial.visible = false;
                this.dialHot = false;
            },
        });
    }
}
