import * as THREE from 'three';
import Application from '../Application';
import createWallPosters from './WallPosters';
import { FLOOR_Y, FRAGRANCE_DISPLAY, LEGO_CAR, WALL_Z } from './SceneLayout';

/**
 * TEMPORARY placeholder geometry: room wall and floor, the stepped fragrance
 * display and the LEGO car. Simple primitives in flat colours, only to hold
 * composition, scale and lighting until the authored models land. Every
 * object here is named `temp:*` and flagged `userData.temporary`.
 */

const material = (
    color: number,
    roughness = 0.6,
    extra: THREE.MeshStandardMaterialParameters = {}
) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

const MATERIALS = {
    wall: material(0x4a423b, 0.95),
    floor: material(0x1f1a16, 0.9),
    standWood: material(0x9a7552, 0.5),
    bottleGlass: material(0xd8c9a8, 0.15, { transparent: true, opacity: 0.55 }),
    bottleCap: material(0x1e1e1e, 0.35, { metalness: 0.6 }),
    carBody: material(0x9da3a8, 0.5),
    carCabin: material(0x2a2d31, 0.4),
};

const box = (w: number, h: number, d: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
};

const cylinder = (r: number, h: number, mat: THREE.Material, segments = 32) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segments), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
};

const tempGroup = (name: string) => {
    const group = new THREE.Group();
    group.name = `temp:${name}`;
    group.userData.temporary = true;
    return group;
};

export default class Stage {
    application: Application;
    scene: THREE.Scene;
    group: THREE.Group;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;
        this.group = new THREE.Group();
        this.group.name = 'Stage';

        this.group.add(
            this.createRoom(),
            createWallPosters(this.application.resources.items.texture),
            this.createFragranceDisplay(),
            this.createLegoCar()
        );
        this.scene.add(this.group);
    }

    createRoom() {
        const room = tempGroup('room');

        const wall = new THREE.Mesh(new THREE.PlaneGeometry(7000, 3400), MATERIALS.wall);
        wall.position.set(0, FLOOR_Y + 1700, WALL_Z);
        wall.receiveShadow = true;

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(7000, 5000), MATERIALS.floor);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, FLOOR_Y, WALL_Z + 2500);
        floor.receiveShadow = true;

        room.add(wall, floor);
        return room;
    }

    createFragranceDisplay() {
        const display = tempGroup('fragrance-display');
        const width = 230;

        // Lower step (front) and raised rear step
        const lower = box(width, 24, 130, MATERIALS.standWood);
        lower.position.set(0, 12, 0);
        const upper = box(width, 70, 60, MATERIALS.standWood);
        upper.position.set(0, 35, -35);
        display.add(lower, upper);

        const bottle = (x: number, baseY: number, z: number, height: number) => {
            const glass = cylinder(19, height, MATERIALS.bottleGlass, 24);
            glass.position.set(x, baseY + height / 2, z);
            const cap = cylinder(9, 18, MATERIALS.bottleCap, 20);
            cap.position.set(x, baseY + height + 9, z);
            display.add(glass, cap);
        };
        // Three bottles on the lower row, three on the raised rear row
        [-70, 0, 70].forEach((x, i) => bottle(x, 24, 32, 78 + (i % 2) * 10));
        [-70, 0, 70].forEach((x, i) => bottle(x, 70, -35, 90 - (i % 2) * 12));

        display.position.copy(FRAGRANCE_DISPLAY.position);
        display.rotation.y = FRAGRANCE_DISPLAY.rotationY;
        return display;
    }

    createLegoCar() {
        const car = tempGroup('lego-porsche-911');
        const { x: length, y: height, z: width } = LEGO_CAR.size;

        const body = box(length, height * 0.5, width, MATERIALS.carBody);
        body.position.y = height * 0.3;
        const cabin = box(length * 0.42, height * 0.42, width * 0.82, MATERIALS.carCabin);
        cabin.position.set(-length * 0.05, height * 0.76, 0);

        car.add(body, cabin);
        car.position.copy(LEGO_CAR.position);
        car.rotation.y = LEGO_CAR.rotationY;
        return car;
    }
}
