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
    // ...and the field is softly heathered: a smooth mottle on a ~6 cm grid
    const cell = 60 * DENSITY;
    const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
    const grid = Array.from({ length: gw * gh }, () => random() - 0.5);
    const mottle = (x: number, y: number) => {
        const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy);
        const fx = gx - x0, fy = gy - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const at = (i: number, j: number) => grid[j * gw + i];
        const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
        const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
        return top + (bottom - top) * sy;
    };
    const border = 70 * DENSITY, gap = 26 * DENSITY, line = 7 * DENSITY;

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
            let base = COLOURS.field;
            if (edge < border) base = COLOURS.border;
            else if (edge >= border + gap && edge < border + gap + line) base = COLOURS.line;
            // Weft ribs every 8 mm (several texels each, so they fade evenly
            // into the mipmaps instead of shimmering), lighter on the crown
            const rib = 0.5 + 0.5 * Math.cos((y / DENSITY) / 8 * Math.PI * 2);
            const fleck = (random() - 0.5) * 6;
            const field = base === COLOURS.field ? mottle(x, y) * 0.09 : 0;
            const shade = 1 + rows[y] * 0.03 + (rib - 0.5) * 0.05 + field;
            const i = (y * w + x) * 4;
            for (let k = 0; k < 3; k++) image.data[i + k] = Math.max(0, Math.min(255, base[k] * shade + fleck));
            image.data[i + 3] = 255;
            const height = 128 + (rib - 0.5) * 90 + fleck * 2;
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
    // Only the box's four sides: a top face just under the woven one would
    // fight it for the same pixels (the flicker seen from far away)
    const box = new THREE.BoxGeometry(width, RUG.thickness, depth);
    const index = box.index as THREE.BufferAttribute;
    const keep: number[] = [];
    box.groups.forEach((group, face) => {
        if (face === 2 || face === 3) return; // +y top, -y bottom
        for (let i = group.start; i < group.start + group.count; i++) keep.push(index.getX(i));
    });
    box.setIndex(keep);
    box.clearGroups();
    const edge = new THREE.Mesh(box, side);
    edge.position.y = RUG.thickness / 2;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), top);
    face.position.y = RUG.thickness;
    for (const mesh of [edge, face]) {
        mesh.receiveShadow = true;
        mesh.raycast = () => {};
        rug.add(mesh);
    }
    return rug;
}
