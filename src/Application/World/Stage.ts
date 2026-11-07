import * as THREE from 'three';
import Application from '../Application';
import {
    AMPLIFIER,
    DESK,
    FLOOR_Y,
    FRAGRANCE_DISPLAY,
    LEGO_CAR,
    SPEAKERS,
    WALL_Z,
} from './SceneLayout';

/**
 * TEMPORARY placeholder geometry for everything except the laptop: desk,
 * wall, speakers, amplifier, fragrance display and the LEGO car. Simple
 * primitives in flat colours, only to lock composition, scale and lighting
 * until the authored models land (M5–M8). Every object here is named
 * `temp:*` and flagged `userData.temporary`.
 */

const material = (
    color: number,
    roughness = 0.6,
    extra: THREE.MeshStandardMaterialParameters = {}
) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });

const MATERIALS = {
    desk: material(0x6a4a33, 0.55),
    wall: material(0x3a332d, 0.95),
    floor: material(0x1a1613, 0.9),
    veneer: material(0x7a5232, 0.5),
    baffle: material(0x1c1a18, 0.8),
    driver: material(0x0f0f10, 0.4),
    ampBody: material(0x2b2c2e, 0.45, { metalness: 0.4 }),
    ampFace: material(0x3b3d40, 0.4, { metalness: 0.5 }),
    knob: material(0x8d8f93, 0.3, { metalness: 0.9 }),
    led: new THREE.MeshStandardMaterial({
        color: 0x331a00,
        emissive: 0xffa040,
        emissiveIntensity: 2.2,
    }),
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
            this.createSpeaker('speaker-left', SPEAKERS.left),
            this.createSpeaker('speaker-right', SPEAKERS.right),
            this.createAmplifier(),
            this.createFragranceDisplay(),
            this.createLegoCar()
        );
        this.scene.add(this.group);
    }

    createRoom() {
        const room = tempGroup('room');

        const desk = box(DESK.width, DESK.thickness, DESK.depth, MATERIALS.desk);
        desk.position.set(0, -DESK.thickness / 2, DESK.centerZ);
        desk.castShadow = false;

        const wall = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3200), MATERIALS.wall);
        wall.position.set(0, 1600 + FLOOR_Y, WALL_Z);
        wall.receiveShadow = true;

        const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 4000), MATERIALS.floor);
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, FLOOR_Y, 1600);
        floor.receiveShadow = true;

        room.add(desk, wall, floor);
        return room;
    }

    createSpeaker(name: string, placement: { position: THREE.Vector3; rotationY: number }) {
        const speaker = tempGroup(name);
        const { x: w, y: h, z: d } = SPEAKERS.size;

        const cabinet = box(w, h, d, MATERIALS.veneer);
        cabinet.position.y = h / 2;

        const baffle = box(w - 16, h - 16, 4, MATERIALS.baffle);
        baffle.position.set(0, h / 2, d / 2 + 2);

        const woofer = cylinder(68, 10, MATERIALS.driver);
        woofer.rotation.x = Math.PI / 2;
        woofer.position.set(0, h * 0.36, d / 2 + 5);

        const tweeter = cylinder(16, 10, MATERIALS.driver);
        tweeter.rotation.x = Math.PI / 2;
        tweeter.position.set(0, h * 0.76, d / 2 + 5);

        speaker.add(cabinet, baffle, woofer, tweeter);
        speaker.position.copy(placement.position);
        speaker.rotation.y = placement.rotationY;
        return speaker;
    }

    createAmplifier() {
        const amp = tempGroup('amplifier');
        const { x: w, y: h, z: d } = AMPLIFIER.size;

        const body = box(w, h, d, MATERIALS.ampBody);
        body.position.y = h / 2;

        const face = box(w, h - 6, 6, MATERIALS.ampFace);
        face.position.set(0, h / 2, d / 2 + 3);

        const volume = cylinder(26, 22, MATERIALS.knob, 48);
        volume.rotation.x = Math.PI / 2;
        volume.position.set(w * 0.3, h / 2, d / 2 + 14);

        const selector = cylinder(16, 18, MATERIALS.knob, 40);
        selector.rotation.x = Math.PI / 2;
        selector.position.set(w * 0.08, h / 2, d / 2 + 12);

        const led = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), MATERIALS.led);
        led.position.set(-w * 0.4, h * 0.62, d / 2 + 7);
        led.name = 'temp:amplifier-power-led';

        amp.add(body, face, volume, selector, led);
        amp.position.copy(AMPLIFIER.position);
        amp.rotation.y = AMPLIFIER.rotationY;
        return amp;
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
