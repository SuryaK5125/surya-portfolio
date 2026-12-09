/** Extract the potted palm and fern from the original Sketchfab room GLB. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { readGltf, transformPoint, transformDirection, writeGlb } = require('./lib/gltf');

const root = path.resolve(__dirname, '../..');
const source = readGltf(path.join(root, 'assets-source/loft_13_living_room_interior.glb'));
const primitives = source.primitives();
assert.equal(source.json.asset.extras.source.split('-').at(-1), 'cfc0e5806d14415d9e9adaa08a59ddcf');

// Primitive numbers are in scene traversal order. The palm uses multiple
// cutout surfaces with distinct orientations and a shared material.
const plants = [
    { name: 'Palm', pot: 19, foliage: [0, 1, 2] },
    { name: 'Fern', pot: 17, foliage: [33] },
];

const images = [], materials = [], textures = [], meshes = [], nodes = [];
const materialIndices = new Map();
function addMaterial(index) {
    if (materialIndices.has(index)) return materialIndices.get(index);
    const material = structuredClone(source.json.materials[index]);
    const map = material.pbrMetallicRoughness.baseColorTexture;
    if (map) {
        const texture = source.json.textures[map.index];
        map.index = textures.length;
        textures.push({ ...texture, source: images.length });
        images.push(source.readImage(texture.source));
    }
    const output = materials.push(material) - 1;
    materialIndices.set(index, output);
    return output;
}

for (const { name, pot, foliage } of plants) {
    const base = primitives[pot];
    const positions = source.readAccessor(base.prim.attributes.POSITION).map(point => transformPoint(base.world, point));
    const origin = [base.world[12], Math.min(...positions.map(point => point[1])), base.world[14]];
    const firstMesh = meshes.length;
    for (const [part, ids] of [['Pot', [pot]], ['Foliage', foliage]]) {
        const mesh = { name: `${name}${part}`, positions: [], normals: [], uvs: [], indices: [] };
        for (const id of ids) {
            const { prim, world } = primitives[id];
            assert.deepEqual(Object.keys(prim.attributes).sort(), ['NORMAL', 'POSITION', 'TEXCOORD_0']);
            const material = addMaterial(prim.material);
            assert(mesh.material === undefined || mesh.material === material);
            mesh.material = material;
            const vertexOffset = mesh.positions.length;
            mesh.positions.push(...source.readAccessor(prim.attributes.POSITION).map(point => {
                const [x, y, z] = transformPoint(world, point);
                return [x - origin[0], y - origin[1], z - origin[2]];
            }));
            mesh.normals.push(...source.readAccessor(prim.attributes.NORMAL).map(normal => transformDirection(world, normal)));
            mesh.uvs.push(...source.readAccessor(prim.attributes.TEXCOORD_0));
            mesh.indices.push(...source.readAccessor(prim.indices).map(index => index + vertexOffset));
        }
        meshes.push(mesh);
    }
    nodes.push({ name, children: [firstMesh, firstMesh + 1] });
}

const output = path.join(root, 'static/models/Props/floor-plants.glb');
const { size } = writeGlb(output, {
    asset: { ...source.json.asset, generator: 'surya-portfolio floor plant extraction' },
    materials, images, textures, samplers: source.json.samplers, meshes, nodes,
    rootName: 'FloorPlants',
});
console.log(`${size} bytes, ${meshes.reduce((sum, mesh) => sum + mesh.positions.length, 0)} vertices, `
    + `${meshes.reduce((sum, mesh) => sum + mesh.indices.length / 3, 0)} triangles, ${meshes.length} material batches`);
