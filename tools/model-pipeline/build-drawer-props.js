/** Pack the downloaded mirror cube, digital camera and notepad for the drawer. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { readGltf, transformDirection, transformPoint, writeGlb } = require('./lib/gltf');
const { decodePng, toRgba, toRgb, downsampleRgba, encodePng } = require('./lib/png');

const root = path.resolve(__dirname, '../..');
const props = [
    { source: 'standard_mirror_rubiks_cube_silver', file: 'mirror-cube', name: 'MirrorCube', scale: 18, imageLimits: [1024, 512] },
    { source: 'digital_camera', file: 'digital-camera', name: 'DigitalCamera', scale: 215, imageLimits: [1024, 512, 0, 1024], faceDown: true },
    { source: 'notepad', file: 'notepad', name: 'Notepad', scale: 1000, imageLimits: [0, 0, 0] },
];

function resizeJpeg(data, maxDimension) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-drawer-'));
    const input = path.join(dir, 'texture.jpg'), output = path.join(dir, 'resized.jpg');
    try {
        fs.writeFileSync(input, data);
        execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
            path.join(__dirname, 'convert-image.ps1'), input, output, '91', String(maxDimension)]);
        return fs.readFileSync(output);
    } finally {
        for (const file of [input, output]) if (fs.existsSync(file)) fs.unlinkSync(file);
        fs.rmdirSync(dir);
    }
}

function resizeImage(image, maxDimension) {
    if (!maxDimension) return image;
    let data;
    if (image.mimeType === 'image/jpeg') data = resizeJpeg(image.data, maxDimension);
    else {
        const png = decodePng(image.data);
        const factor = Math.max(png.width, png.height) / maxDimension;
        assert(Number.isInteger(factor) && factor >= 1);
        const pixels = downsampleRgba(toRgba(png), factor);
        data = encodePng(toRgb(pixels)); // These source maps are opaque.
    }
    return { ...image, data };
}

for (const prop of props) {
    const source = readGltf(path.join(root, 'assets-source', `${prop.source}.glb`));
    const materials = structuredClone(source.json.materials);
    const images = [], textures = [], textureIndex = new Map();
    if (prop.faceDown) {
        // The camera is powered off in storage, so its LCD needs no emissive map.
        delete materials[0].emissiveTexture;
        delete materials[0].emissiveFactor;
        delete materials[0].extensions.KHR_materials_emissive_strength;
    }
    for (const material of materials) {
        const pbr = material.pbrMetallicRoughness;
        for (const map of [pbr.baseColorTexture, pbr.metallicRoughnessTexture, material.normalTexture]) {
            if (!map) continue;
            if (!textureIndex.has(map.index)) {
                const texture = source.json.textures[map.index];
                const image = resizeImage(source.readImage(texture.source), prop.imageLimits[texture.source]);
                textureIndex.set(map.index, textures.length);
                textures.push({ ...texture, source: images.length });
                images.push(image);
            }
            map.index = textureIndex.get(map.index);
        }
    }

    const orient = ([x, y, z]) => prop.faceDown ? [x, -z, y] : [x, y, z];
    const batches = new Map();
    for (const { prim, world } of source.primitives()) {
        const material = prim.material;
        if (!batches.has(material)) batches.set(material, {
            name: materials[material].name, material, positions: [], normals: [], uvs: [], indices: [],
            tangents: prim.attributes.TANGENT === undefined ? undefined : [],
        });
        const mesh = batches.get(material), offset = mesh.positions.length;
        const attrs = prim.attributes;
        for (const point of source.readAccessor(attrs.POSITION)) mesh.positions.push(orient(transformPoint(world, point)).map(v => v * prop.scale));
        for (const normal of source.readAccessor(attrs.NORMAL)) mesh.normals.push(orient(transformDirection(world, normal)));
        for (const uv of source.readAccessor(attrs.TEXCOORD_0)) mesh.uvs.push(uv);
        for (const index of source.readAccessor(prim.indices)) mesh.indices.push(index + offset);
        if (mesh.tangents) for (const tangent of source.readAccessor(attrs.TANGENT)) {
            mesh.tangents.push([...orient(transformDirection(world, tangent)), tangent[3]]);
        }
    }
    const { size } = writeGlb(path.join(root, 'static/models/Props', `${prop.file}.glb`), {
        asset: { ...source.json.asset, generator: 'surya-portfolio drawer prop packaging' },
        materials, images, textures, samplers: source.json.samplers,
        extensionsUsed: (source.json.extensionsUsed || []).filter(ext => ext !== 'KHR_materials_emissive_strength'),
        meshes: [...batches.values()], rootName: prop.name,
    });
    console.log(`${prop.name}: ${size} bytes, ${batches.size} material batches, ${images.length} textures`);
}
