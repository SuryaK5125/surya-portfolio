import * as THREE from 'three';
import { MOUNT_Z, POSTERS, POSTER_FOLDER, PosterDef } from './PosterLayout';
import { WALL_Z } from './SceneLayout';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The print floats this far in front of the paper. It must be well above the
// depth buffer's resolution at viewing distance, or the two surfaces z-fight
// (white flicker across the poster whenever the camera moves).
const PRINT_LIFT = 0.6;
// Pinned at the top corners, so the bottom corners lift a little off the wall.
const CURL = { min: 1.1, max: 3.4, reach: 0.34 };
// Faint paper waviness (mm)
const WAVE = 0.22;

/**
 * Prints on paper, pinned to the wall with brass thumbtacks at the two top
 * corners. Layout and file names live in PosterLayout.ts.
 *
 * Everything is lit like the rest of the room: the sheet and the print are
 * matte PBR surfaces that receive the sun's (window) shadows, so pane light
 * and mullion shadows cross wall and artwork as one surface, and a poster in
 * shade is lit by the cool sky fill alone. The sheet also casts, so its edge
 * leaves a fine contact shadow on the wall. The unpinned bottom corners curl a
 * few millimetres; the print is displaced by the same function as its sheet,
 * so the two stay locked together. Each image is fitted inside its sheet
 * without changing its ratio; the sheet takes the colour of the print's
 * border, so any spare margin reads as part of the print.
 */
export default function createWallPosters(maxAnisotropy = 4, preloaded?: { [name: string]: THREE.Texture }) {
    const group = new THREE.Group();
    group.name = 'Wall posters';
    const loader = new THREE.TextureLoader();

    const tackGeometry = createThumbtack();
    const brass = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xb39458).convertSRGBToLinear(),
        roughness: 0.38,
        metalness: 1,
        envMapIntensity: 0.35,
    });
    const paperBack = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xe4e0d6).convertSRGBToLinear(),
        roughness: 0.95,
        metalness: 0,
        envMapIntensity: 0.1,
        side: THREE.BackSide,
    });

    let seed = 23;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    const frameMaterial = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0x151515).convertSRGBToLinear(),
        roughness: 0.5,
        metalness: 0,
        envMapIntensity: 0.3,
    });

    const mount = (def: PosterDef) => {
        const { width, height } = def.paper;
        const centreY = def.bottom + height / 2;
        const frame = def.frame;
        // A framed print lies flat, a few mm behind the moulding's front face
        const mountZ = frame ? WALL_Z + frame.depth - 6 : MOUNT_Z;

        // This sheet's own lift: each bottom corner curls by a different amount
        const curlLeft = THREE.MathUtils.lerp(CURL.min, CURL.max, random());
        const curlRight = THREE.MathUtils.lerp(CURL.min, CURL.max, random());
        const phase = random() * Math.PI * 2;
        const reach = CURL.reach * Math.min(width, height);
        const lift = (x: number, y: number) => {
            if (frame) return 0;
            const corner = (cx: number, amount: number) => {
                const t = Math.max(0, 1 - Math.hypot(x - cx, y + height / 2) / reach);
                return amount * t * t * (3 - 2 * t);
            };
            // Pinned along the top: waviness fades out towards the tacks
            const free = THREE.MathUtils.smoothstep(height / 2 - y, 0, height * 0.35);
            const wave = WAVE * free * Math.sin(x * 0.021 + phase) * Math.sin(y * 0.017 + phase * 0.7);
            return corner(-width / 2, curlLeft) + corner(width / 2, curlRight) + wave;
        };

        // Sheet: front takes the print's border colour; casts from both faces
        // (a single-sided plane would otherwise cast nothing towards the sun)
        const sheetGeometry = displacedPlane(width, height, lift);
        const paperFront = new THREE.MeshStandardMaterial({
            color: 0xe9e7e0,
            roughness: 0.92,
            metalness: 0,
            envMapIntensity: 0.1,
        });
        paperFront.shadowSide = THREE.DoubleSide;
        const sheet = new THREE.Mesh(sheetGeometry, paperFront);
        sheet.name = `Poster ${def.id}: paper`;
        sheet.position.set(def.x, centreY, mountZ);
        sheet.castShadow = true;
        sheet.receiveShadow = true;
        group.add(sheet);

        // Slightly whiter back, only seen where a corner lifts
        const back = new THREE.Mesh(sheetGeometry, paperBack);
        back.name = `Poster ${def.id}: paper back`;
        back.position.copy(sheet.position);
        back.receiveShadow = true;
        group.add(back);

        if (frame) {
            // Four mitred-looking bars: their lip overlaps the sheet's edge by 4 mm
            const lip = 4;
            const outerW = width + 2 * (frame.width - lip), outerH = height + 2 * (frame.width - lip);
            const bars: [number, number, number, number][] = [
                [outerW, frame.width, 0, (outerH - frame.width) / 2],
                [outerW, frame.width, 0, -(outerH - frame.width) / 2],
                [frame.width, outerH - 2 * frame.width, -(outerW - frame.width) / 2, 0],
                [frame.width, outerH - 2 * frame.width, (outerW - frame.width) / 2, 0],
            ];
            // One mesh (one draw, one shadow draw) for the four bars
            const pieces = bars.map(([w, h, x, y]) => new THREE.BoxGeometry(w, h, frame.depth).translate(x, y, 0));
            const moulding = new THREE.Mesh(mergeGeometries(pieces), frameMaterial);
            pieces.forEach(piece => piece.dispose());
            moulding.name = `Poster ${def.id}: frame`;
            moulding.position.set(def.x, centreY, WALL_Z + frame.depth / 2);
            moulding.castShadow = true;
            moulding.receiveShadow = true;
            group.add(moulding);
        }

        // Brass thumbtacks through the two top corners
        for (const sx of frame ? [] : [-1, 1]) {
            const x = sx * (width / 2 - 9);
            const y = height / 2 - 9;
            const tack = new THREE.Mesh(tackGeometry, brass);
            tack.name = `Poster ${def.id}: pin`;
            tack.position.set(def.x + x, centreY + y, MOUNT_Z + lift(x, y) + PRINT_LIFT + 0.15);
            tack.rotation.z = random() * Math.PI;
            tack.castShadow = true;
            tack.receiveShadow = true;
            group.add(tack);
        }

        const addPrint = (texture: THREE.Texture) => {
            const image = texture.image as HTMLImageElement;
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = maxAnisotropy;
            texture.minFilter = THREE.LinearMipmapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
            const scale = Math.min(width / image.width, height / image.height);
            const print = new THREE.Mesh(
                displacedPlane(image.width * scale, image.height * scale, lift),
                new THREE.MeshStandardMaterial({
                    map: texture,
                    // Matte, uncoated print: a faint sheen in raking sun, never glossy
                    roughness: 0.88,
                    metalness: 0,
                    envMapIntensity: 0.12,
                    // Always wins the depth test against the paper behind it
                    polygonOffset: true,
                    polygonOffsetFactor: -2,
                    polygonOffsetUnits: -4,
                })
            );
            print.name = `Poster ${def.id}: print`;
            print.position.set(def.x, centreY, mountZ + PRINT_LIFT);
            // Receives the window light and its shadows like the wall around it.
            // It does not cast: the sheet 0.6 mm behind already does.
            print.receiveShadow = true;
            print.castShadow = false;
            group.add(print);
            paperFront.color.copy(borderColour(image));
        };
        if (preloaded) {
            const texture = preloaded[`poster:${def.id}`];
            if (texture) addPrint(texture);
        } else {
            loader.load(`${POSTER_FOLDER}${def.file}`, addPrint, undefined,
                () => console.warn(`Poster image missing, leaving blank paper: ${POSTER_FOLDER}${def.file}`));
        }
    };

    POSTERS.forEach(mount);
    return group;
}

/** A plane in the sheet's local XY, pushed off the wall (+Z) by `lift(x, y)`. */
function displacedPlane(width: number, height: number, lift: (x: number, y: number) => number) {
    const segments = (size: number) => Math.max(4, Math.round(size / 14));
    const geometry = new THREE.PlaneGeometry(width, height, segments(width), segments(height));
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
        position.setZ(i, lift(position.getX(i), position.getY(i)));
    }
    geometry.computeVertexNormals();
    return geometry;
}

/** A flat-headed brass thumbtack, head facing +Z, its base on the paper. */
function createThumbtack() {
    const profile = [
        new THREE.Vector2(0.01, 1.85),
        new THREE.Vector2(2.6, 1.78),
        new THREE.Vector2(4.4, 1.45),
        new THREE.Vector2(5.1, 0.95),
        new THREE.Vector2(5.25, 0.45),
        new THREE.Vector2(5.0, 0.05),
        new THREE.Vector2(0.01, 0.0),
    ];
    const geometry = new THREE.LatheGeometry(profile, 24);
    geometry.rotateX(Math.PI / 2); // lathe axis (Y) -> Z, head facing out of the wall
    return geometry;
}

/** Average colour of the four corners of an image (linear), for the paper margin. */
function borderColour(image: HTMLImageElement) {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) return new THREE.Color(0xe9e7e0);
    context.drawImage(image, 0, 0, size, size);
    let r = 0, g = 0, b = 0;
    const corners = [[1, 1], [size - 2, 1], [1, size - 2], [size - 2, size - 2]];
    for (const [x, y] of corners) {
        const [cr, cg, cb] = context.getImageData(x, y, 1, 1).data;
        r += cr; g += cg; b += cb;
    }
    return new THREE.Color(r / 1020, g / 1020, b / 1020).convertSRGBToLinear();
}
