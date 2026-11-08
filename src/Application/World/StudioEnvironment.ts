import * as THREE from 'three';
import { FLOOR_Y, WALL_Z } from './SceneLayout';

// Millimetres. One open studio sweep, with no side walls or enclosing room.
export const STUDIO = {
    halfWidth: 80000,
    frontZ: 28000,
    height: 24000,
    radius: 650,
    acrossSegments: 64,
    curveSegments: 48,
    color: 0x646766,
    background: 0x666968,
};

/** A single indexed floor/cove/backdrop, with analytic, tangent-continuous normals. */
export function createStudioSweep() {
    const profile: { z: number; y: number; ny: number; nz: number; distance: number }[] = [];
    const tangentZ = WALL_Z + STUDIO.radius;
    const floorLength = STUDIO.frontZ - tangentZ;
    // More samples around the setup keep the very slight vertex tint smooth.
    const floorZ = [STUDIO.frontZ, 18000, 10000, 6000, 3500, 2000, 1000, 0, tangentZ];
    floorZ.forEach(z => profile.push({ z, y: FLOOR_Y, ny: 1, nz: 0, distance: STUDIO.frontZ - z }));
    for (let i = 1; i <= STUDIO.curveSegments; i++) {
        const angle = i / STUDIO.curveSegments * Math.PI / 2;
        profile.push({
            z: tangentZ - STUDIO.radius * Math.sin(angle),
            y: FLOOR_Y + STUDIO.radius * (1 - Math.cos(angle)),
            ny: Math.cos(angle), nz: Math.sin(angle),
            distance: floorLength + STUDIO.radius * angle,
        });
    }
    const curveLength = floorLength + STUDIO.radius * Math.PI / 2;
    [1000, 2500, 5000, 10000, STUDIO.height].forEach(height => profile.push({
        z: WALL_Z, y: FLOOR_Y + height, ny: 0, nz: 1,
        distance: curveLength + height - STUDIO.radius,
    }));
    const positions: number[] = [], normals: number[] = [], colors: number[] = [], indices: number[] = [];
    const columns = STUDIO.acrossSegments + 1;
    for (const p of profile) {
        for (let column = 0; column < columns; column++) {
            const x = (column / STUDIO.acrossSegments * 2 - 1) * STUDIO.halfWidth;
            positions.push(x, p.y, p.z); normals.push(0, p.ny, p.nz);
            // Broad tonal variation below 1.5%; no grain, noise overlay or textures.
            const tint = 1 + 0.014 * (Math.sin(x * 0.0007 + p.distance * 0.0005) * 0.6 + Math.cos(x * 0.0003 - p.distance * 0.0008) * 0.4);
            colors.push(tint, tint, tint);
        }
    }
    for (let row = 0; row < profile.length - 1; row++) {
        for (let column = 0; column < columns - 1; column++) {
            const a = row * columns + column, b = a + 1, c = a + columns, d = c + 1;
            indices.push(a, b, c, b, d, c);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(STUDIO.color).convertSRGBToLinear(),
        roughness: 0.94, metalness: 0, vertexColors: true,
    });
    const sweep = new THREE.Mesh(geometry, material);
    sweep.name = 'SeamlessStudioSweep';
    sweep.receiveShadow = true;
    // Scenery never intercepts the drawer/laptop interaction raycasters.
    sweep.raycast = () => {};
    return sweep;
}
