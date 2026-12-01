/** Pack the original Megaminx into millimetres and batch pieces by material. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { readGltf, transformPoint, transformDirection, writeGlb } = require('./lib/gltf');

const root = path.resolve(__dirname, '../..');
const source = readGltf(path.join(root, 'assets-source/megaminx.glb'));
const millimetresPerUnit = 16;
assert(!source.json.textures?.length, 'Source should use solid-colour materials');

const batches = new Map();
for (const { prim, world } of source.primitives()) {
    const material = prim.material;
    let mesh = batches.get(material);
    if (!mesh) {
        mesh = { name: source.json.materials[material].name, material, positions: [], normals: [], indices: [] };
        batches.set(material, mesh);
    }
    const offset = mesh.positions.length;
    mesh.positions.push(...source.readAccessor(prim.attributes.POSITION).map(point =>
        transformPoint(world, point).map(value => value * millimetresPerUnit)
    ));
    mesh.normals.push(...source.readAccessor(prim.attributes.NORMAL).map(normal => transformDirection(world, normal)));
    mesh.indices.push(...source.readAccessor(prim.indices).map(index => index + offset));
}

const meshes = [...batches.values()];
const { size } = writeGlb(path.join(root, 'static/models/Props/megaminx.glb'), {
    asset: { ...source.json.asset, generator: 'surya-portfolio Megaminx packaging' },
    materials: source.json.materials, images: [], meshes, rootName: 'Megaminx',
});
console.log(`Megaminx: ${size} bytes, ${meshes.length} material batches`);
