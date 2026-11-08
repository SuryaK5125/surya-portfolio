import * as THREE from 'three';

/** A moulded support under the actual tilted bottle's lower convex profile.
 * Uses the packaged geometry, so neither bottle hangs above a generic flat tray. */
export function bottleCradle(bottle: THREE.Object3D, baseY: number, material: THREE.Material) {
    bottle.updateMatrixWorld(true);
    const points: THREE.Vector2[] = [];
    bottle.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const positions = object.geometry.getAttribute('position');
        for (let i = 0; i < positions.count; i++) {
            const p = new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
            points.push(new THREE.Vector2(p.z, p.y));
        }
    });
    points.sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (a: THREE.Vector2, b: THREE.Vector2, c: THREE.Vector2) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
    const lower: THREE.Vector2[] = [];
    const samples = points.filter((p, i) => i === 0 || Math.abs(p.x - points[i-1].x) > .01);
    for (const p of samples) {
        while (lower.length > 1 && cross(lower[lower.length-2], lower[lower.length-1], p) <= 0) lower.pop();
        lower.push(p);
    }
    const bounds = new THREE.Box3().setFromObject(bottle);
    const width = bounds.max.x - bounds.min.x + 12;
    const shape = new THREE.Shape();
    shape.moveTo(-lower[0].x, baseY);
    lower.forEach((p) => shape.lineTo(-p.x, p.y - .3));
    shape.lineTo(-lower[lower.length-1].x, baseY); shape.closePath();
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false }), material);
    mesh.name = `${bottle.name}ContouredSupport`;
    mesh.rotation.y = Math.PI / 2;
    mesh.position.x = (bounds.min.x + bounds.max.x - width) / 2;
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
}
