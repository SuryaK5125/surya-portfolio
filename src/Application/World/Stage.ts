import * as THREE from 'three';
import Application from '../Application';
import createWallPosters from './WallPosters';
import { FLOOR_Y, WALL_Z } from './SceneLayout';

/** Temporary room shell. Authored props are separate from this placeholder. */
export default class Stage {
    group: THREE.Group;
    constructor() {
        const application = new Application();
        this.group = new THREE.Group();
        this.group.name = 'Stage';
        this.group.add(this.createRoom(), createWallPosters(application.resources.items.texture));
        application.scene.add(this.group);
    }

    createRoom() {
        const room = new THREE.Group();
        room.name = 'temp:room';
        room.userData.temporary = true;
        const wall = new THREE.Mesh(new THREE.PlaneGeometry(9000, 3400), new THREE.MeshStandardMaterial({ color: 0x4a423b, roughness: .95 }));
        wall.position.set(0, FLOOR_Y + 1700, WALL_Z);
        wall.receiveShadow = true;
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(9000, 6000), new THREE.MeshStandardMaterial({ color: 0x1f1a16, roughness: .9 }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, FLOOR_Y, WALL_Z + 2500);
        floor.receiveShadow = true;
        room.add(wall, floor);
        return room;
    }
}
