import * as THREE from 'three';
import Application from '../Application';
import createWallPosters from './WallPosters';
import { FLOOR_Y, WALL_Z } from './SceneLayout';
import { createMicrocement, createPlaster } from '../Utils/SurfaceTextures';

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

    /**
     * Cool greige painted plaster, a muted micro-cement floor and a painted
     * skirting. Procedural, tileable surface textures (Utils/SurfaceTextures)
     * give the plaster its cloudy tone and fine relief and the floor a soft,
     * uneven satin sheen; a very low-frequency vertex tint keeps large areas
     * from looking uniform. No image assets.
     */
    createRoom() {
        const room = new THREE.Group();
        room.name = 'RoomShell';

        // `extendTop` grows the plane upwards without changing the shading of
        // the original area (the variation is computed in the same local space).
        const surface = (w: number, h: number, material: THREE.MeshStandardMaterial, variation: number, tile: number, extendTop = 0) => {
            const geometry = new THREE.PlaneGeometry(w, h + extendTop, 36, Math.round(16 * (h + extendTop) / h));
            geometry.translate(0, extendTop / 2, 0);
            const colors: number[] = [];
            const positions = geometry.getAttribute('position');
            for (let i = 0; i < positions.count; i++) {
                const x = positions.getX(i), y = positions.getY(i);
                const amount = 1 + variation * (Math.sin(x * .0011 + y * .0009) * .6 + Math.cos(y * .0023 - x * .0004) * .4);
                colors.push(amount, amount, amount);
            }
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
            // Texture repeats every `tile` mm
            const repeat = new THREE.Vector2(w / tile, (h + extendTop) / tile);
            for (const texture of [material.map, material.bumpMap, material.roughnessMap]) {
                if (texture) texture.repeat.copy(repeat);
            }
            const mesh = new THREE.Mesh(geometry, material);
            mesh.receiveShadow = true;
            return mesh;
        };

        const plaster = createPlaster();
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xa9aaa6).convertSRGBToLinear(),
            map: plaster.map,
            bumpMap: plaster.bump,
            bumpScale: 0.35,
            roughnessMap: plaster.roughness,
            roughness: 1,
            vertexColors: true,
        });
        // Extended above the camera's highest orbit so the free camera never
        // looks over the top edge of the wall into the void.
        const wall = surface(9000, 3400, wallMaterial, .05, 1400, 1800);
        wall.name = 'PlasterWall';
        wall.position.set(0, FLOOR_Y + 1700, WALL_Z);

        const cement = createMicrocement();
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0x4c4b48).convertSRGBToLinear(),
            map: cement.map,
            bumpMap: cement.bump,
            bumpScale: 0.2,
            roughnessMap: cement.roughness,
            roughness: 1,
            vertexColors: true,
        });
        const floor = surface(9000, 6000, floorMaterial, .06, 1800);
        floor.name = 'MicrocementFloor';
        floor.rotation.x = -Math.PI / 2;
        floor.position.set(0, FLOOR_Y, WALL_Z + 3000);

        // Painted skirting: a touch lighter than the wall, satin, with a small
        // rounded-over top edge picked out by the key light.
        const skirtingMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0xbdbdb9).convertSRGBToLinear(),
            roughness: 0.48,
        });
        const skirting = new THREE.Mesh(new THREE.BoxGeometry(9000, 92, 15), skirtingMaterial);
        skirting.name = 'WallSkirting';
        skirting.position.set(0, FLOOR_Y + 46, WALL_Z + 7.5);
        const lip = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 9000, 8, 1), skirtingMaterial);
        lip.rotation.z = Math.PI / 2;
        lip.position.set(0, FLOOR_Y + 92, WALL_Z + 11);
        for (const part of [skirting, lip]) {
            part.receiveShadow = true;
            part.castShadow = true;
        }

        room.add(wall, floor, skirting, lip);
        return room;
    }
}
