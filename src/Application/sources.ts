import { POSTERS, POSTER_FOLDER } from './World/PosterLayout';

const sources: Resource[] = [
    { name: 'cube4Model', type: 'gltfModel', path: 'models/Props/cube-4x4.meshopt.glb', phase: 'background' },
    { name: 'megaminxModel', type: 'gltfModel', path: 'models/Props/megaminx.meshopt.glb', phase: 'background', optional: true },
    { name: 'mirrorCubeModel', type: 'gltfModel', path: 'models/Props/mirror-cube.meshopt.glb', phase: 'background', optional: true },
    { name: 'digitalCameraModel', type: 'gltfModel', path: 'models/Props/digital-camera.meshopt.glb', phase: 'background', optional: true },
    { name: 'notepadModel', type: 'gltfModel', path: 'models/Props/notepad.meshopt.glb', phase: 'background', optional: true },
    { name: 'headphoneModel', type: 'gltfModel', path: 'models/Props/headphones.meshopt.glb' },
    { name: 'mouseModel', type: 'gltfModel', path: 'models/Props/mouse.meshopt.glb' },
    // "Office Chair Modern" by thethieme, CC-BY-4.0 (tools/model-pipeline/build-chair.js)
    { name: 'chairModel', type: 'gltfModel', path: 'models/Props/chair.meshopt.glb' },
    {
        // Dell Latitude 5400 by Yolala1232, CC-BY-4.0 (see ASSETS.md);
        // built by tools/model-pipeline/build-laptop.js
        name: 'laptopModel',
        type: 'gltfModel',
        path: 'models/Laptop/laptop.meshopt.glb',
    },
    {
        // LEGO 10295 Porsche 911 by Sleepy Sea Otter, CC-BY-4.0 (see ASSETS.md);
        // built by tools/model-pipeline/blender/optimize_porsche.py + build-porsche.js
        name: 'porscheModel',
        type: 'gltfModel',
        path: 'models/Porsche/porsche.meshopt.glb',
    },
    {
        // Bookshelf speaker by rendysix, CC-BY-4.0 (see ASSETS.md);
        // built by tools/model-pipeline/build-speaker.js
        name: 'speakerModel',
        type: 'gltfModel',
        path: 'models/Speaker/speaker.meshopt.glb',
    },
    {
        // TEMPORARY: original project's desk and chair (see ASSETS.md)
        name: 'deskModel',
        type: 'gltfModel',
        path: 'models/World/environment.glb',
    },
    {
        // Baked texture with the old desk objects' footprints removed
        // (tools/model-pipeline/clean-desk-texture.js)
        name: 'deskTexture',
        type: 'texture',
        path: 'models/World/baked_environment_desk.jpg',
    },
    { name: 'floorPlantsModel', type: 'gltfModel', path: 'models/Props/floor-plants.glb', optional: true },
    { name: 'lunarColor', type: 'texture', path: 'textures/moon-lamp/lunar-color.jpg', optional: true },
    { name: 'lunarNormal', type: 'texture', path: 'textures/moon-lamp/lunar-normal.jpg', optional: true },
    // Visible artwork is part of the first complete frame, not a late pop-in.
    ...POSTERS.map(poster => ({ name: `poster:${poster.id}`, type: 'texture' as const, path: `${POSTER_FOLDER}${poster.file}`, optional: true })),
];

// Fetch desk + display first, then other visible objects, then wall prints.
const priority = ['deskModel', 'deskTexture', 'laptopModel'];
sources.sort((a, b) => {
    const rank = (source: Resource) => {
        const index = priority.indexOf(source.name);
        return index >= 0 ? index : source.name.startsWith('poster:') ? 4 : 3;
    };
    return rank(a) - rank(b);
});

/** The loading screen's boot log lists the room in these broad groups, in this order. */
export const LOAD_GROUPS = ['desk', 'electronics', 'vehicles', 'posters', 'plants', 'lighting'] as const;
export type LoadGroup = typeof LOAD_GROUPS[number];
export const loadGroup = (name: string): LoadGroup => {
    if (name.startsWith('poster:')) return 'posters';
    if (name === 'porscheModel') return 'vehicles';
    if (name === 'floorPlantsModel') return 'plants';
    if (name.startsWith('lunar')) return 'lighting';
    if (['laptopModel', 'mouseModel', 'headphoneModel', 'speakerModel'].includes(name)) return 'electronics';
    return 'desk';
};

export default sources;
