import * as THREE from 'three';

/** Measured against Henry's unchanged 304-triangle `desk` mesh, in source units.
 * The top front is 2 triangles; its handle is 68. No lower drawer faces move. */
export function splitTopDrawer(source: THREE.BufferGeometry) {
    const positions = source.getAttribute('position');
    const index = source.getIndex();
    if (!index) throw new Error('Henry desk must be indexed before extracting the top drawer');
    const fixed: number[] = [];
    const moving: number[] = [];
    const point = new THREE.Vector3();
    for (let i = 0; i < index.count; i += 3) {
        const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
        const front = triangle.every((v) => {
            point.fromBufferAttribute(positions, v);
            return point.x > -3.459 && point.x < -1.761 && point.y > -1.194 && point.y < -.687 && Math.abs(point.z - 1.60541) < .0001;
        });
        const handle = triangle.every((v) => {
            point.fromBufferAttribute(positions, v);
            return point.x > -2.872 && point.x < -2.399 && point.y > -.837 && point.y < -.765 && point.z > 1.617 && point.z < 1.722;
        });
        (front || handle ? moving : fixed).push(...triangle);
    }
    // Fail closed if a different desk is supplied: never silently cut other faces.
    if (moving.length !== 70 * 3 || index.count !== 304 * 3) {
        throw new Error(`Unexpected Henry desk topology: ${moving.length / 3} moving of ${index.count / 3} triangles`);
    }
    const part = (indices: number[]) => {
        const geometry = source.clone();
        geometry.setIndex(indices);
        // Bounds must use referenced vertices, not the unused original desk vertices.
        const box = new THREE.Box3();
        indices.forEach((i) => box.expandByPoint(point.fromBufferAttribute(positions, i)));
        geometry.boundingBox = box;
        geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
        return geometry;
    };
    return { fixed: part(fixed), moving: part(moving) };
}
