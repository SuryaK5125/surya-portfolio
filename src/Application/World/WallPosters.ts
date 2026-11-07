import * as THREE from 'three';
import { WALL_Z } from './SceneLayout';

/** Physical paper sizes in the scene's millimetres. Both sheets share a centreline.
 * The originals are fitted inside the paper, without changing ratio. XO trims only its black outer margin. */
export default function createWallPosters(textures: { [name: string]: THREE.Texture }) {
    const group = new THREE.Group();
    group.name = 'Wall posters';
    const centreX = -285;
    const lowerBottom = 130;
    const gap = 25;
    const paperDepth = 0.7;

    const poster = (name: string, texture: THREE.Texture, width: number, height: number, centreY: number, color: number, zoom = 1) => {
        const sheet = new THREE.Mesh(
            new THREE.BoxGeometry(width, height, paperDepth),
            new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0, envMapIntensity: 0.1 })
        );
        sheet.name = `${name}: paper`;
        // A small mounting gap allows the existing warm key to cast a contact shadow.
        sheet.position.set(centreX, centreY, WALL_Z + 2);
        sheet.castShadow = true;
        sheet.receiveShadow = true;
        group.add(sheet);

        const image = texture.image as HTMLImageElement;
        const scale = Math.min(width / image.width, height / image.height);
        texture.anisotropy = 8;
        // Uniform UV zoom preserves the logo proportions. At 1.12 the cropped
        // perimeter is entirely black; no part of the white XO is removed.
        texture.repeat.set(1 / zoom, 1 / zoom);
        texture.offset.set((1 - 1 / zoom) / 2, (1 - 1 / zoom) / 2);
        const print = new THREE.Mesh(
            new THREE.PlaneGeometry(image.width * scale, image.height * scale),
            new THREE.MeshStandardMaterial({ map: texture, roughness: 0.96, metalness: 0, envMapIntensity: 0.1 })
        );
        print.name = `${name}: print`;
        print.position.set(centreX, centreY, WALL_Z + 2 + paperDepth / 2 + 0.05);
        print.receiveShadow = true;
        group.add(print);
    };

    poster('House of Balloons · A4', textures.hobPoster, 210, 297, lowerBottom + 297 / 2, 0xeae9df);
    // Landscape A3. The black paper supplies black bars above/below the wider XO image.
    poster('XO · A3', textures.xoPoster, 420, 297, lowerBottom + 297 + gap + 297 / 2, 0x000000, 1.12);
    return group;
}
