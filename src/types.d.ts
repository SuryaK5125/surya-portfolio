type Resource = (
    | TextureResource
    | CubeTextureResource
    | ModelResource) & { phase?: 'background'; optional?: boolean };

declare interface StyleSheetCSS {
    [key: string]: React.CSSProperties;
}

type TextureResource = {
    name: string;
    type: 'texture';
    path: string;
};

type CubeTextureResource = {
    name: string;
    type: 'cubeTexture';
    path: string[];
};

type ModelResource = {
    name: string;
    type: 'gltfModel';
    path: string;
};

type EnclosingPlane = {
    size: import("three").Vector2;
    position: import("three").Vector3;
    rotation: import("three").Euler;
};

type CameraKeyframe = {
    position: import("three").Vector3;
    focalPoint: import("three").Vector3;
};

type LoadedResource =
    | LoadedTexture
    | LoadedCubeTexture
    | LoadedModel;

type LoadedTexture = import("three").Texture;

type LoadedModel = import('three/examples/jsm/loaders/GLTFLoader').GLTF;

type LoadedCubeTexture = import("three").CubeTexture;

type ResourceType = 'texture' | 'cubeTexture' | 'gltfModel';

// Runtime decoder is bundled with Three.js; DefinitelyTyped omits it.
declare module 'three/examples/jsm/libs/meshopt_decoder.module.js' {
    export const MeshoptDecoder: {
        supported: boolean;
        ready: Promise<void>;
        decodeGltfBuffer(target: Uint8Array, count: number, stride: number, source: Uint8Array, mode: string, filter?: string): void;
    };
}
