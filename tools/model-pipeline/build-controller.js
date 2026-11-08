/**
 * Builds static/models/Props/controller.glb from the downloaded Sketchfab model.
 *
 * Source: "XBox 360 controller" by Carlos Nava, CC-BY-SA-4.0
 *   https://sketchfab.com/3d-models/xbox-360-controller-31f699500e58427ebf042ff75abd4bec
 *   Download the glTF version into assets-source/xbox_360_controller/.
 *
 * Modifications (recorded in the GLB's asset.extras; the licence is
 * ShareAlike, so this derived GLB is also CC-BY-SA-4.0):
 * - dropped the unused emissive and transmission textures, the translucent
 *   blend mode, tangents and the extra UV sets
 * - baked the node transforms, scaled to a real 152 mm wide controller in mm,
 *   re-centred with its underside on y = 0
 * - downsampled textures 4096² → 1024² (colour) and 512² (normal, roughness)
 *
 * Usage: node tools/model-pipeline/build-controller.js [sourceDir] [outFile]
 */
const path = require('path');
const {
    mat4Multiply,
    transformPoint,
    transformDirection,
    determinant3,
    readGltf,
    writeGlb,
} = require('./lib/gltf');
const { decodePng, toRgba, toRgb, downsampleRgba, encodePng } = require('./lib/png');

const ROOT = path.resolve(__dirname, '../..');
const SOURCE_DIR = path.resolve(
    process.argv[2] || path.join(ROOT, 'assets-source/xbox_360_controller')
);
const OUT_FILE = path.resolve(process.argv[3] || path.join(ROOT, 'static/models/Props/controller.glb'));

// A real Xbox 360 pad is about 152 mm wide
const TARGET_WIDTH_MM = 152;
// Orientation fix applied before scaling (radians about X, then Y). −90° about X
// lays the pad on its back, sticks, D-pad and face buttons pointing up (checked
// in the scene from the drawer camera). Override with ROTATE_X for experiments.
const ROTATE_X = process.env.ROTATE_X !== undefined ? Number(process.env.ROTATE_X) : -Math.PI / 2;
const ROTATE_Y = Number(process.env.ROTATE_Y || 0);
// Textures 4096² → 1024² (colour) / 512² (normal, metal-rough)
const DOWNSAMPLE = { color: 4, data: 8 };

const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;

function build() {
    const src = readGltf(path.join(SOURCE_DIR, 'scene.gltf'));
    const { json } = src;

    const cy = Math.cos(ROTATE_Y), sy = Math.sin(ROTATE_Y);
    const cx = Math.cos(ROTATE_X), sx = Math.sin(ROTATE_X);
    const rotY = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
    const rotX = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1];
    const rotate = mat4Multiply(rotY, rotX);
    const prims = src.primitives();
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const { world, prim } of prims) {
        const m = mat4Multiply(rotate, world);
        for (const p of src.readAccessor(prim.attributes.POSITION)) {
            const q = transformPoint(m, p);
            for (let k = 0; k < 3; k++) {
                if (q[k] < min[k]) min[k] = q[k];
                if (q[k] > max[k]) max[k] = q[k];
            }
        }
    }
    console.error('raw bounds after rotation', min.map((v) => round(v, 3)), max.map((v) => round(v, 3)));
    const scale = TARGET_WIDTH_MM / Math.max(max[0] - min[0], max[2] - min[2]);
    const place = [
        scale, 0, 0, 0,
        0, scale, 0, 0,
        0, 0, scale, 0,
        -((min[0] + max[0]) / 2) * scale, -min[1] * scale, -((min[2] + max[2]) / 2) * scale, 1,
    ];
    const orient = mat4Multiply(place, rotate);

    // Merge primitives per material
    const groups = new Map();
    for (const { world, prim } of prims) {
        const m = mat4Multiply(orient, world);
        const key = prim.material;
        const g = groups.get(key) || { positions: [], normals: [], uvs: [], indices: [] };
        groups.set(key, g);
        const base = g.positions.length;
        const positions = src.readAccessor(prim.attributes.POSITION);
        const normals = src.readAccessor(prim.attributes.NORMAL);
        const uvs = src.readAccessor(prim.attributes.TEXCOORD_0);
        const indices = src.readAccessor(prim.indices);
        const mirrored = determinant3(m) < 0;
        positions.forEach((p, i) => {
            g.positions.push(transformPoint(m, p));
            g.normals.push(transformDirection(m, normals[i]));
            g.uvs.push(uvs[i]);
        });
        for (let i = 0; i < indices.length; i += 3) {
            const [a, b, c2] = [indices[i], indices[i + 1], indices[i + 2]];
            g.indices.push(base + a, base + (mirrored ? c2 : b), base + (mirrored ? b : c2));
        }
    }

    // Textures: downsample each used image once
    const images = [];
    const textures = [];
    const textureFor = new Map();
    const textureNotes = [];
    const useTexture = (info, kind) => {
        if (!info) return undefined;
        if (!textureFor.has(info.index)) {
            const image = src.readImage(json.textures[info.index].source);
            const decoded = toRgba(decodePng(image.data));
            const small = downsampleRgba(decoded, kind === 'color' ? DOWNSAMPLE.color : DOWNSAMPLE.data);
            // The source blends the body; the pad is solid plastic, so alpha is dropped
            const data = encodePng(toRgb(small));
            images.push({ name: image.name.replace(/\.png$/, ''), mimeType: 'image/png', data });
            textures.push({ source: images.length - 1, sampler: 0 });
            textureFor.set(info.index, textures.length - 1);
            textureNotes.push(`${image.name}: ${decoded.width}² → ${small.width}² (${Math.round(data.length / 1024)} KB)`);
        }
        return { index: textureFor.get(info.index) };
    };

    const materialKeys = [...groups.keys()];
    const materials = materialKeys.map((sourceIndex) => {
        const source = json.materials[sourceIndex];
        const pbr = source.pbrMetallicRoughness || {};
        // Printed plastic with a satin finish; the source's near-full metalness
        // comes from its texture channels, which are kept
        const material = {
            name: 'ControllerBody',
            pbrMetallicRoughness: {
                baseColorFactor: [1, 1, 1, 1],
                metallicFactor: 1,
                roughnessFactor: 1,
            },
            doubleSided: false,
        };
        const baseColor = useTexture(pbr.baseColorTexture, 'color');
        if (baseColor) material.pbrMetallicRoughness.baseColorTexture = baseColor;
        const mr = useTexture(pbr.metallicRoughnessTexture, 'data');
        if (mr) material.pbrMetallicRoughness.metallicRoughnessTexture = mr;
        const normal = useTexture(source.normalTexture, 'data');
        if (normal) material.normalTexture = normal;
        return material;
    });

    const meshes = materialKeys.map((key, i) => {
        const g = groups.get(key);
        const textured = materials[i].normalTexture || materials[i].pbrMetallicRoughness.baseColorTexture;
        return {
            name: materials[i].name,
            material: i,
            positions: g.positions,
            normals: g.normals,
            uvs: textured ? g.uvs : null,
            indices: g.indices,
        };
    });

    const sourceAsset = json.asset.extras || {};
    const { size } = writeGlb(OUT_FILE, {
        asset: {
            version: '2.0',
            generator: 'surya-portfolio tools/model-pipeline/build-controller.js',
            copyright: `${sourceAsset.author || 'Carlos Nava'} (CC-BY-4.0); modified`,
            extras: {
                title: sourceAsset.title || 'XBox 360 controller',
                author: sourceAsset.author,
                source: sourceAsset.source,
                license: sourceAsset.license,
                modifications:
                    'Dropped emissive/transmission textures, blend mode and unused attributes; ' +
                    'baked transforms, scaled to millimetres; downsampled textures. Licensed CC-BY-SA-4.0.',
            },
        },
        materials,
        images,
        samplers: json.samplers,
        textures,
        meshes,
        rootName: 'XboxController',
        quantize: 50,
    });

    const finalMin = [Infinity, Infinity, Infinity];
    const finalMax = [-Infinity, -Infinity, -Infinity];
    for (const m of meshes)
        for (const p of m.positions)
            for (let k = 0; k < 3; k++) {
                finalMin[k] = Math.min(finalMin[k], p[k]);
                finalMax[k] = Math.max(finalMax[k], p[k]);
            }
    console.log(
        JSON.stringify(
            {
                output: path.relative(ROOT, OUT_FILE),
                sizeKB: Math.round(size / 1024),
                triangles: meshes.reduce((n, m) => n + m.indices.length / 3, 0),
                vertices: meshes.reduce((n, m) => n + m.positions.length, 0),
                meshes: meshes.length,
                scale: round(scale, 2),
                sizeMm: {
                    width: round(finalMax[0] - finalMin[0], 1),
                    height: round(finalMax[1] - finalMin[1], 1),
                    depth: round(finalMax[2] - finalMin[2], 1),
                },
                frontZ: round(finalMax[2], 1),
                textures: textureNotes,
            },
            null,
            2
        )
    );
}

build();
