import * as THREE from 'three';
import Application from '../Application';
import createWallPosters from './WallPosters';
import { FLOOR_Y, WALL_Z } from './SceneLayout';

/** Original room geometry; the existing desk and baked textures stay intact. */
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
        room.name = 'RoomShell';
        // Subtle vertex variation gives the existing plain surfaces depth without
        // adding image assets, high frequency noise or distracting decoration.
        const surface = (w: number, h: number, color: number, variation: number) => {
            const geometry = new THREE.PlaneGeometry(w, h, 36, 16);
            const base = new THREE.Color(color).convertSRGBToLinear();
            const colors: number[] = [];
            const positions = geometry.getAttribute('position');
            for (let i = 0; i < positions.count; i++) {
                const x = positions.getX(i), y = positions.getY(i);
                const amount = 1 + variation * (Math.sin(x * .0021 + y * .0018) * .55 + Math.cos(y * .0043) * .3);
                const shade = base.clone().multiplyScalar(amount);
                colors.push(shade.r, shade.g, shade.b);
            }
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94 }));
            mesh.receiveShadow = true;
            return mesh;
        };
        const wall = surface(9000, 3400, 0x77736b, .13);
        wall.name = 'WarmPlasterWall';
        wall.position.set(0, FLOOR_Y + 1700, WALL_Z);
        const floor = surface(9000, 6000, 0x48413a, .17);
        floor.name = 'MatteFloor';
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, FLOOR_Y, WALL_Z + 3000);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(9000, 66, 14), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x514b44).convertSRGBToLinear(), roughness: .82 }));
        trim.name = 'WallSkirting';
        trim.position.set(0, FLOOR_Y + 33, WALL_Z + 7.1);
        trim.receiveShadow = true; trim.castShadow = true;
        // Recessed line above the skirting makes the wall/floor junction legible.
        const reveal = new THREE.Mesh(new THREE.PlaneGeometry(9000, 7), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x2b2926).convertSRGBToLinear(), roughness: 1 }));
        reveal.position.set(0, FLOOR_Y + 69.5, WALL_Z + .2);
        room.add(wall, floor, trim, reveal);
        return room;
    }
}
