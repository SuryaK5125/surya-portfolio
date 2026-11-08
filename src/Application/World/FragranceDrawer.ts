import * as THREE from 'three';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import { HENRY_DESK } from './SceneLayout';
import { splitTopDrawer } from './DrawerGeometry';

const wood = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x30251f).convertSRGBToLinear(), roughness: .78 });
const felt = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x373b36).convertSRGBToLinear(), roughness: 1 });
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
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private hovered = false;
    private lastPointer: { x: number; y: number } | null = null;

    constructor(desk: THREE.Mesh) {
        this.application = new Application();
        const parts = splitTopDrawer(desk.geometry);
        desk.geometry = parts.fixed;
        this.front = new THREE.Mesh(parts.moving, desk.material);
        this.front.name = 'TopDrawerOriginalFrontAndHandle';
        this.front.scale.setScalar(HENRY_DESK.scale);
        this.front.position.copy(HENRY_DESK.position);
        this.moving.name = 'TopDrawer';
        this.moving.userData.interactive = 'Top fragrance drawer';
        this.moving.add(this.front);
        this.application.scene.add(this.moving);
        this.makeInterior();
        this.contents.visible = false;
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
        const lining = box(bodyWidth - 20, 23, depth - 24, felt);
        lining.position.set(centreX, floor + 11.5, centreZ);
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
        const bottleLength = 140;
        const bottleCentreZ = bottleFrontZ - bottleLength / 2;
        [-82, 82].forEach((x) => {
            const hole = new THREE.Path();
            rounded(hole, x - 38, -(bottleCentreZ - centreZ) - bottleLength / 2, 76, bottleLength, 22);
            shape.holes.push(hole);
        });
        const foam = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: false, curveSegments: 8 }), felt);
        foam.name = 'TwoFittedBottleCompartments';
        foam.rotation.x = -Math.PI / 2;
        foam.position.set(centreX, floor + 23, centreZ);
        foam.receiveShadow = true;
        this.contents.add(foam);

        const { gltfModel } = this.application.resources.items;
        [gltfModel.cartierModel.scene, gltfModel.tomFordModel.scene].forEach((model, i) => {
            const bottle = new THREE.Group();
            bottle.name = i === 0 ? 'CartierInDrawer' : 'TomFordInDrawer';
            model.rotation.x = -Math.PI / 2;
            // Labels face up; caps point into the cabinet. Both lie on the felt.
            bottle.add(model);
            bottle.rotation.y = THREE.MathUtils.degToRad(i === 0 ? -2 : 2);
            model.traverse((child) => {
                if (!(child instanceof THREE.Mesh)) return;
                child.castShadow = true; child.receiveShadow = true;
            });
            bottle.updateMatrixWorld(true);
            const bounds = new THREE.Box3().setFromObject(bottle);
            const centre = bounds.getCenter(new THREE.Vector3());
            bottle.position.set(centreX + (i === 0 ? -82 : 82) - centre.x, floor + 23.2 - bounds.min.y, bottleFrontZ - 8 - bounds.max.z);
            bottle.updateMatrixWorld(true);
            bounds.setFromObject(bottle);
            if (bounds.max.y > frontTop - 8 || bounds.min.z < rearZ + 20 || bounds.max.z > frontZ - 22) {
                throw new Error(`${bottle.name} does not clear the drawer opening`);
            }
            this.contents.add(bottle);
        });
    }

    private canInteract() {
        const camera = this.application.camera;
        return !camera.freeCam && !camera.targetKeyframe && (camera.currentKeyframe === CameraKey.DESK || camera.currentKeyframe === CameraKey.IDLE);
    }

    private hit(x: number, y: number) {
        if (!this.canInteract()) return false;
        this.pointer.set(x / this.application.sizes.width * 2 - 1, 1 - y / this.application.sizes.height * 2);
        this.application.camera.instance.updateMatrixWorld();
        this.application.scene.updateMatrixWorld();
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        // Include the whole scene so the tabletop, chair and other props can
        // occlude the front. Never interact through the desk or an unrelated prop.
        const hits = this.raycaster.intersectObjects(this.application.scene.children, true);
        const nearest = hits.find(({ object }) => {
            for (let parent: THREE.Object3D | null = object; parent; parent = parent.parent) if (!parent.visible) return false;
            return object instanceof THREE.Mesh && object !== this.application.world.deskAndChair?.shadowCatcher;
        });
        return nearest?.object === this.front;
    }

    installInteraction() {
        document.addEventListener('mousemove', (event) => {
            if ((event as MouseEvent & { inComputer?: boolean }).inComputer || (event.target as HTMLElement).closest('#ui, #ui-interactive, iframe')) {
                this.lastPointer = null;
                this.setHover(false);
                return;
            }
            this.lastPointer = { x: event.clientX, y: event.clientY };
            this.setHover(this.hit(event.clientX, event.clientY));
        });
        document.addEventListener('mousedown', (event) => {
            if (event.button !== 0 || (event.target as HTMLElement).closest('#ui, #ui-interactive, iframe')) return;
            if (!this.hit(event.clientX, event.clientY)) return;
            // This click belongs to the drawer, not the general desk/idle camera toggle.
            event.preventDefault(); event.stopImmediatePropagation();
            this.open = !this.open;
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
        // Refresh hover while the moving handle passes under a stationary pointer.
        if (this.lastPointer) this.setHover(this.hit(this.lastPointer.x, this.lastPointer.y));
    }
}
