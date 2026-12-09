import * as THREE from 'three';
import { FLOOR_Y, RUG } from './SceneLayout';

/**
 * A flat-woven wool rug under the chair and the desk's front: a deep sage field with a fine
 * weave, framed by a charcoal border and a thin inner line. Drawn here (no
 * image files): the colour and a matching weave relief come from one seeded
 * canvas, so the same rug appears on every visit. It receives the window's
 * sun and shadows like the floor, and warms the dark lower part of the room.
 */

// Canvas pixels per millimetre of rug
const DENSITY = 0.55;
// Taken from the room: a deep sage a few shades under the wall, a charcoal
// border like the chair and desk frame, and a thin brass-sand line that
// picks up the drawer pulls, the poster tacks and the late sun
const COLOURS = {
    field: [80, 90, 84],
    fieldDark: [72, 81, 76],
    border: [36, 39, 37],
    line: [196, 166, 120],
};

function weave(width: number, depth: number) {
    const w = Math.round(width * DENSITY), h = Math.round(depth * DENSITY);
    const colour = document.createElement('canvas');
    const relief = document.createElement('canvas');
    colour.width = relief.width = w;
    colour.height = relief.height = h;
    const c = colour.getContext('2d') as CanvasRenderingContext2D;
    const r = relief.getContext('2d') as CanvasRenderingContext2D;
    const image = c.createImageData(w, h);
    const bump = r.createImageData(w, h);

    let seed = 31;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    // Yarn varies a little row to row, as hand-dyed wool does
    const rows = Array.from({ length: h }, () => random() - 0.5);
    const border = 70 * DENSITY, gap = 26 * DENSITY, line = 7 * DENSITY;

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
            let base = COLOURS.field;
            if (edge < border) base = COLOURS.border;
            else if (edge >= border + gap && edge < border + gap + line) base = COLOURS.line;
            else if (((x / DENSITY) | 0) % 180 < 3) base = COLOURS.fieldDark; // faint warp stripes
            // Weft ribs: one every ~3.6 mm, each yarn a touch lighter on its crown
            const rib = 0.5 + 0.5 * Math.cos((y / DENSITY) / 3.6 * Math.PI * 2);
            const fleck = (random() - 0.5) * 10;
            const shade = 1 + rows[y] * 0.06 + (rib - 0.5) * 0.08;
            const i = (y * w + x) * 4;
            for (let k = 0; k < 3; k++) image.data[i + k] = Math.max(0, Math.min(255, base[k] * shade + fleck));
            image.data[i + 3] = 255;
            const height = 128 + (rib - 0.5) * 150 + fleck * 3;
            bump.data[i] = bump.data[i + 1] = bump.data[i + 2] = height;
            bump.data[i + 3] = 255;
        }
    }
    c.putImageData(image, 0, 0);
    r.putImageData(bump, 0, 0);
    const map = new THREE.CanvasTexture(colour);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(relief);
    bumpMap.colorSpace = THREE.NoColorSpace;
    for (const texture of [map, bumpMap]) {
        texture.anisotropy = 8;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
    }
    return { map, bumpMap };
}

export default function createRug(maxAnisotropy = 8) {
    const width = RUG.maxX - RUG.minX;
    const depth = RUG.maxZ - RUG.minZ;
    const { map, bumpMap } = weave(width, depth);
    map.anisotropy = bumpMap.anisotropy = maxAnisotropy;
    const top = new THREE.MeshStandardMaterial({
        map,
        bumpMap,
        bumpScale: 0.9,
        roughness: 0.97,
        metalness: 0,
        envMapIntensity: 0.12,
    });
    const side = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x2e2b28).convertSRGBToLinear(), roughness: 1, envMapIntensity: 0.1 });
    // Two draws: the pile's edge as one box in the side colour, and the woven
    // top as a plane laid on it (a six-material box would cost six)
    const rug = new THREE.Group();
    rug.name = 'Rug';
    rug.position.set((RUG.minX + RUG.maxX) / 2, FLOOR_Y, (RUG.minZ + RUG.maxZ) / 2);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(width, RUG.thickness - 0.2, depth), side);
    edge.position.y = (RUG.thickness - 0.2) / 2;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), top);
    face.position.y = RUG.thickness;
    for (const mesh of [edge, face]) {
        mesh.receiveShadow = true;
        mesh.raycast = () => {};
        rug.add(mesh);
    }
    return rug;
}
