import * as THREE from 'three';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import { HENRY_DESK } from './SceneLayout';
import { splitTopDrawer } from './DrawerGeometry';
import { bottleCradle } from './BottleCradle';

const wood = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x30251f).convertSRGBToLinear(), roughness: .78 });
const felt = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x373b36).convertSRGBToLinear(), roughness: 1 });
const cradleFelt = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x50534a).convertSRGBToLinear(), roughness: 1 });
const cavity = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x12120f).convertSRGBToLinear(), roughness: 1 });
const rail = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x454a4e).convertSRGBToLinear(), metalness: .65, roughness: .4 });
const box = (w: number, h: number, d: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
};

/** An additive drawer mechanism behind the existing UV-mapped front.
 * The original GLB and baked image are never rewritten. Units are millimetres. */
export default class FragranceDrawer {
    application: Application;
    moving = new THREE.Group();
    contents = new THREE.Group();
    front: THREE.Mesh;
    progress = 0;
    open = false;
    readonly travel = 290;
    readonly duration = 650;
    private bottles: THREE.Group[] = [];
    private controls: HTMLDivElement;
    private backButton: HTMLButtonElement;
    private caption: HTMLSpanElement;
    private inspected: THREE.Group | null = null;
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private hovered = false;
    private lastPointer: { x: number; y: number } | null = null;

    constructor(desk: THREE.Mesh) {
        this.application = new Application();
        const parts = splitTopDrawer(desk.geometry);
        desk.geometry = parts.fixed;
        this.front = new THREE.Mesh(parts.moving, desk.material);
        this.front.castShadow = true;
        this.front.name = 'TopDrawerOriginalFrontAndHandle';
        this.front.scale.setScalar(HENRY_DESK.scale);
        this.front.position.copy(HENRY_DESK.position);
        this.moving.name = 'TopDrawer';
        this.moving.userData.interactive = 'Top fragrance drawer';
        this.moving.add(this.front);
        this.application.scene.add(this.moving);
        this.makeInterior();
        this.contents.visible = false;
        this.createControls();
        this.installInteraction();
    }

    makeInterior() {
        const scale = HENRY_DESK.scale;
        const centreX = (-3.45813 - 1.76203) / 2 * scale;
        const frontZ = 1.60541 * scale + HENRY_DESK.position.z;
        const frontTop = -.68804 * scale + HENRY_DESK.position.y;
        const bottom = -1.19290 * scale + HENRY_DESK.position.y;
        const width = (3.45813 - 1.76203) * scale;
        const depth = 420;
        const rearZ = frontZ - 16 - depth;
        const centreZ = (rearZ + frontZ - 16) / 2;
        const floor = bottom + 18;
        const bodyWidth = width - 10;

        // Fixed opaque liner: closes the cabinet behind the top opening, including
        // the roof and divider above the untouched lower drawer.
        const fixed = new THREE.Group();
        fixed.name = 'TopDrawerCabinetLiner';
        const liningWidth = width + 48;
        const liningTop = frontTop + 9;
        const liningBottom = bottom - 8;
        const liningHeight = liningTop - liningBottom;
        const addFixed = (w: number, h: number, d: number, x: number, y: number, z: number) => {
            const mesh = box(w, h, d, cavity); mesh.position.set(x, y, z); fixed.add(mesh);
        };
        addFixed(liningWidth, 8, depth + 30, centreX, liningTop, centreZ);
        addFixed(liningWidth, 8, depth + 30, centreX, liningBottom, centreZ);
        addFixed(liningWidth, liningHeight, 10, centreX, (liningTop + liningBottom) / 2, rearZ - 12);
        [-1, 1].forEach((side) => {
            addFixed(10, liningHeight, depth + 30, centreX + side * (liningWidth / 2 - 5), (liningTop + liningBottom) / 2, centreZ);
            const runner = box(8, 14, depth - 30, rail);
            runner.position.set(centreX + side * (bodyWidth / 2 + 5), floor + 12, centreZ);
            fixed.add(runner);
        });
        this.application.scene.add(fixed);

        const addMoving = (w: number, h: number, d: number, x: number, y: number, z: number, material = wood) => {
            const mesh = box(w, h, d, material); mesh.position.set(x, y, z); this.moving.add(mesh);
        };
        // The source front was a plane. Add a 16 mm back and edge thickness,
        // slightly recessed to retain its original textured surface exactly.
        addMoving(width, frontTop - bottom, 16, centreX, (frontTop + bottom) / 2, frontZ - 8.25);
        addMoving(bodyWidth, 10, depth, centreX, bottom + 13, centreZ);
        addMoving(bodyWidth, 82, 10, centreX, bottom + 54, rearZ + 5);
        [-1, 1].forEach((side) => {
            addMoving(10, 82, depth, centreX + side * (bodyWidth / 2 - 5), bottom + 54, centreZ);
            addMoving(5, 12, depth - 20, centreX + side * (bodyWidth / 2 + 1), floor + 12, centreZ, rail);
        });
        this.contents.name = 'FittedOrganizerAndPerfumes';
        this.moving.add(this.contents);
        const lining = box(bodyWidth - 20, 12, depth - 24, felt);
        lining.position.set(centreX, floor + 6, centreZ);
        this.contents.add(lining);

        const rounded = (shape: THREE.Shape | THREE.Path, x: number, y: number, w: number, h: number, r: number) => {
            shape.moveTo(x + r, y); shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
            shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
            shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
        };
        const insertWidth = bodyWidth - 22, insertDepth = depth - 26;
        const shape = new THREE.Shape();
        rounded(shape, -insertWidth / 2, -insertDepth / 2, insertWidth, insertDepth, 8);
        const bottleFrontZ = frontZ - 76;
        const bottleLength = 154;
        const bottleCentreZ = bottleFrontZ - bottleLength / 2;
        [-82, 82].forEach((x) => {
            const hole = new THREE.Path();
            rounded(hole, x - 40, -(bottleCentreZ - centreZ) - bottleLength / 2, 80, bottleLength, 24);
            shape.holes.push(hole);
        });
        const foam = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 26, bevelEnabled: false, curveSegments: 8 }), felt);
        foam.name = 'TwoFittedBottleCompartments';
        foam.rotation.x = -Math.PI / 2;
        foam.position.set(centreX, floor + 12, centreZ);
        foam.receiveShadow = true;
        this.contents.add(foam);

        const { gltfModel } = this.application.resources.items;
        [gltfModel.cartierModel.scene, gltfModel.tomFordModel.scene].forEach((model, i) => {
            const bottle = new THREE.Group();
            bottle.name = i === 0 ? 'CartierInDrawer' : 'TomFordInDrawer';
            model.rotation.x = THREE.MathUtils.degToRad(-75);
            // Cartier's printed face is +X in the source; turn it up before reclining.
            model.rotation.y = i === 0 ? -Math.PI / 2 : 0;
            // A 15-degree recline lifts the caps, with labels facing the focus camera.
            // Upright leaves insufficient room for the insert and sliding clearance.
            bottle.add(model);
            bottle.rotation.y = THREE.MathUtils.degToRad(i === 0 ? -2 : 2);
            model.traverse((child) => {
                if (!(child instanceof THREE.Mesh)) return;
                child.castShadow = true; child.receiveShadow = true;
            });
            bottle.updateMatrixWorld(true);
            const bounds = new THREE.Box3().setFromObject(bottle);
            const centre = bounds.getCenter(new THREE.Vector3());
            bottle.position.set(centreX + (i === 0 ? -82 : 82) - centre.x, floor + 12.3 - bounds.min.y, bottleFrontZ - 8 - bounds.max.z);
            bottle.updateMatrixWorld(true);
            bounds.setFromObject(bottle);
            if (bounds.max.y > frontTop - 8 || bounds.min.z < rearZ + 20 || bounds.max.z > frontZ - 22) {
                throw new Error(`${bottle.name} does not clear the drawer opening`);
            }
            this.contents.add(bottle);
            this.bottles.push(bottle);
            const support = bottleCradle(bottle, floor + 3, cradleFelt);
            this.contents.add(support);
        });
    }

    private canInteract() {
        const camera = this.application.camera;
        const key = camera.targetKeyframe || camera.currentKeyframe;
        return !camera.freeCam && [CameraKey.DESK, CameraKey.IDLE, CameraKey.DRAWER, CameraKey.BOTTLE].includes(key as CameraKey);
    }

    private hit(x: number, y: number): THREE.Object3D | null {
        if (!this.canInteract()) return null;
        this.pointer.set(x / this.application.sizes.width * 2 - 1, 1 - y / this.application.sizes.height * 2);
        this.application.camera.instance.updateMatrixWorld();
        this.application.scene.updateMatrixWorld();
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        const hits = this.raycaster.intersectObjects(this.application.scene.children, true);
        const nearest = hits.find(({ object }) => {
            for (let parent: THREE.Object3D | null = object; parent; parent = parent.parent) if (!parent.visible) return false;
            return object instanceof THREE.Mesh && object !== this.application.world.deskAndChair?.shadowCatcher;
        });
        if (nearest?.object === this.front) return this.front;
        if (this.open && this.progress === 1) {
            for (let p: THREE.Object3D | null = nearest?.object || null; p; p = p.parent) {
                if (this.bottles.includes(p as THREE.Group)) return p;
            }
        }
        return null;
    }

    setOpen(open: boolean) {
        this.open = open;
        this.inspected = null;
        const camera = this.application.camera;
        if (!camera.freeCam) camera.transition(open ? CameraKey.DRAWER : CameraKey.DESK, 1000);
        this.refreshControls();
    }

    private returnToDrawer() {
        this.inspected = null;
        this.application.camera.transition(CameraKey.DRAWER, 850);
        this.refreshControls();
    }

    private createControls() {
        this.controls = document.createElement('div');
        this.controls.id = 'drawer-controls';
        this.controls.hidden = true;
        this.controls.setAttribute('aria-label', 'Fragrance drawer');
        this.caption = document.createElement('span');
        this.caption.setAttribute('aria-live', 'polite');
        this.backButton = document.createElement('button');
        this.backButton.type = 'button';
        this.backButton.textContent = 'Back to drawer';
        this.backButton.addEventListener('click', () => this.returnToDrawer());
        const close = document.createElement('button');
        close.type = 'button'; close.textContent = 'Close drawer';
        close.addEventListener('click', () => this.setOpen(false));
        this.controls.append(this.caption, this.backButton, close);
        document.body.appendChild(this.controls);
        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape' || !this.open || !this.canInteract()) return;
            if (this.inspected) this.returnToDrawer(); else this.setOpen(false);
        });
    }

    private refreshControls() {
        const camera = this.application.camera;
        const key = camera.targetKeyframe || camera.currentKeyframe;
        this.controls.hidden = !this.open || camera.freeCam || (key !== CameraKey.DRAWER && key !== CameraKey.BOTTLE);
        this.backButton.hidden = !this.inspected;
        const caption = this.inspected ? (this.inspected === this.bottles[0] ? 'Cartier - Edition Noire' : 'Tom Ford') : 'Select a bottle to inspect';
        if (this.caption.textContent !== caption) this.caption.textContent = caption;
    }

    installInteraction() {
        const isUI = (event: MouseEvent) => (event as MouseEvent & { inComputer?: boolean }).inComputer || (event.target as HTMLElement).closest('#ui, #ui-interactive, #drawer-controls, iframe');
        document.addEventListener('mousemove', (event) => {
            if (isUI(event)) {
                this.lastPointer = null;
                this.setHover(false);
                return;
            }
            this.lastPointer = { x: event.clientX, y: event.clientY };
            this.setHover(!!this.hit(event.clientX, event.clientY));
        });
        document.addEventListener('mousedown', (event) => {
            if (event.button !== 0 || isUI(event)) return;
            const hit = this.hit(event.clientX, event.clientY);
            if (!hit) return;
            event.preventDefault(); event.stopImmediatePropagation();
            if (hit === this.front) this.setOpen(!this.open);
            else {
                this.inspected = hit as THREE.Group;
                const target = new THREE.Box3().setFromObject(hit).getCenter(new THREE.Vector3());
                this.application.camera.inspectBottle(target);
                this.refreshControls();
            }
        }, true);
    }

    private setHover(hovered: boolean) {
        if (hovered === this.hovered) return;
        this.hovered = hovered;
        document.body.style.cursor = hovered ? 'pointer' : '';
    }

    update() {
        const step = Math.min(this.application.time.delta, 50) / this.duration;
        this.progress = THREE.MathUtils.clamp(this.progress + (this.open ? step : -step), 0, 1);
        const eased = this.progress * this.progress * (3 - 2 * this.progress);
        this.moving.position.z = eased * this.travel;
        this.contents.visible = this.progress > 0;
        this.refreshControls();
        // Refresh hover while the moving handle passes under a stationary pointer.
        if (this.lastPointer) this.setHover(!!this.hit(this.lastPointer.x, this.lastPointer.y));
    }
}
