const sources: Resource[] = [
    { name: 'cube2Model', type: 'gltfModel', path: 'models/Props/cube-2x2.glb' },
    { name: 'cube3Model', type: 'gltfModel', path: 'models/Props/cube-3x3.glb' },
    { name: 'cube4Model', type: 'gltfModel', path: 'models/Props/cube-4x4.glb' },
    { name: 'headphoneModel', type: 'gltfModel', path: 'models/Props/headphones.glb' },
    { name: 'mouseModel', type: 'gltfModel', path: 'models/Props/mouse.glb' },
    // "XBox 360 controller" by Carlos Nava, CC-BY-SA-4.0 (tools/model-pipeline/build-controller.js)
    { name: 'controllerModel', type: 'gltfModel', path: 'models/Props/controller.glb' },
    // "Office Chair Modern" by thethieme, CC-BY-4.0 (tools/model-pipeline/build-chair.js)
    { name: 'chairModel', type: 'gltfModel', path: 'models/Props/chair.glb' },
    {
        // Dell Latitude 5400 by Yolala1232, CC-BY-4.0 (see ASSETS.md);
        // built by tools/model-pipeline/build-laptop.js
        name: 'laptopModel',
        type: 'gltfModel',
        path: 'models/Laptop/laptop.glb',
    },
    {
        // LEGO 10295 Porsche 911 by Sleepy Sea Otter, CC-BY-4.0 (see ASSETS.md);
        // built by tools/model-pipeline/blender/optimize_porsche.py + build-porsche.js
        name: 'porscheModel',
        type: 'gltfModel',
        path: 'models/Porsche/porsche.glb',
    },
    {
        // Bookshelf speaker by rendysix, CC-BY-4.0 (see ASSETS.md);
        // built by tools/model-pipeline/build-speaker.js
        name: 'speakerModel',
        type: 'gltfModel',
        path: 'models/Speaker/speaker.glb',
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
    {
        name: 'mouseDown',
        type: 'audio',
        path: 'audio/mouse/mouse_down.mp3',
    },
    {
        name: 'mouseUp',
        type: 'audio',
        path: 'audio/mouse/mouse_up.mp3',
    },
    {
        name: 'keyboardKeydown1',
        type: 'audio',
        path: 'audio/keyboard/key_1.mp3',
    },
    {
        name: 'keyboardKeydown2',
        type: 'audio',
        path: 'audio/keyboard/key_2.mp3',
    },
    {
        name: 'keyboardKeydown3',
        type: 'audio',
        path: 'audio/keyboard/key_3.mp3',
    },
    {
        name: 'keyboardKeydown4',
        type: 'audio',
        path: 'audio/keyboard/key_4.mp3',
    },
    {
        name: 'keyboardKeydown5',
        type: 'audio',
        path: 'audio/keyboard/key_5.mp3',
    },
    {
        name: 'keyboardKeydown6',
        type: 'audio',
        path: 'audio/keyboard/key_6.mp3',
    },
    {
        name: 'startup',
        type: 'audio',
        path: 'audio/startup/startup.mp3',
    },
    {
        name: 'office',
        type: 'audio',
        path: 'audio/atmosphere/office.mp3',
    },
    {
        name: 'ccType',
        type: 'audio',
        path: 'audio/cc/type.mp3',
    },
];

export default sources;
