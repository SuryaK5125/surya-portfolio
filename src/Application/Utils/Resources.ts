import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import EventEmitter from './EventEmitter';
import Loading from './Loading';
import { LOAD_GROUPS, LoadGroup, loadGroup } from '../sources';

/** Size guesses until a file reports its real length (textures never do). */
const GUESS_BYTES = { gltfModel: 800_000, texture: 400_000, cubeTexture: 600_000 };
type Bytes = { loaded: number; total: number; done: boolean };

/** First-frame objects gate entry. Hidden drawer assets never gate the desk. */
export default class Resources extends EventEmitter {
    sources: Resource[];
    items: {
        texture: { [name: string]: LoadedTexture };
        cubeTexture: { [name: string]: LoadedCubeTexture };
        gltfModel: { [name: string]: LoadedModel };
    } = { texture: {}, cubeTexture: {}, gltfModel: {} };
    toLoad: number;
    loaded = 0;
    loaders: { gltfLoader: GLTFLoader; textureLoader: THREE.TextureLoader; cubeTextureLoader: THREE.CubeTextureLoader };
    application: Application;
    loading: Loading;
    private backgroundTask?: Promise<void>;
    private bytes = new Map<string, Bytes>();

    constructor(sources: Resource[]) {
        super();
        this.sources = sources;
        this.toLoad = sources.filter(source => source.phase !== 'background').length;
        this.application = new Application();
        this.loading = this.application.loading;
        this.loaders = {
            gltfLoader: new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
            textureLoader: new THREE.TextureLoader(),
            cubeTextureLoader: new THREE.CubeTextureLoader(),
        };
        this.startLoading();
        // After the complete scene has rendered, use the existing intro flight
        // to prepare the closed drawer. Clicking early promotes the same task.
        const prepare = () => void this.ensureBackground().catch(error => console.warn('Drawer assets can be retried on open', error));
        document.addEventListener('loadingScreenDone', () => {
            // The drawers fill themselves on backgroundReady, so the room must
            // exist first: with ?debug the loader can finish before it does
            if (this.application.world?.weather) prepare();
            else this.on('ready', () => window.setTimeout(prepare, 0));
        }, { once: true });
    }

    private load(source: Resource): Promise<void> {
        if (this.items[source.type][source.name]) return Promise.resolve();
        return new Promise<void>((resolve, reject) => {
            const done = (file: LoadedResource) => { this.sourceLoaded(source, file); resolve(); };
            const failed = (error: unknown) => {
                if (source.optional) {
                    console.warn(`Optional scene asset unavailable: ${source.path}`);
                    this.sourceLoaded(source);
                    resolve();
                } else reject(error);
            };
            const progress = (event: ProgressEvent) => this.trackBytes(source, event.loaded, event.lengthComputable ? event.total : 0);
            if (source.type === 'gltfModel') this.loaders.gltfLoader.load(source.path, done, progress, failed);
            else if (source.type === 'texture') this.loaders.textureLoader.load(source.path, file => {
                file.colorSpace = THREE.SRGBColorSpace; done(file);
            }, undefined, failed);
            else this.loaders.cubeTextureLoader.load(source.path, done, undefined, failed);
        });
    }

    private trackBytes(source: Resource, loaded: number, total: number, done = false) {
        const guess = GUESS_BYTES[source.type];
        const entry = this.bytes.get(source.name) || { loaded: 0, total: guess, done: false };
        if (total > 0) entry.total = total;
        entry.loaded = done ? entry.total : Math.min(loaded, entry.total * 0.98);
        entry.done = entry.done || done;
        this.bytes.set(source.name, entry);
    }

    /**
     * Share of the first-frame bytes in, overall and per boot-log group.
     * Models stream real byte counts; textures count when they finish.
     */
    byteProgress(): { overall: number; groups: Record<LoadGroup, { progress: number; empty: boolean }> } {
        const sums = {} as Record<LoadGroup, { loaded: number; total: number }>;
        LOAD_GROUPS.forEach(group => { sums[group] = { loaded: 0, total: 0 }; });
        let loaded = 0;
        let total = 0;
        for (const source of this.sources) {
            if (source.phase === 'background') continue;
            const entry = this.bytes.get(source.name);
            const size = entry ? entry.total : GUESS_BYTES[source.type];
            const got = entry ? entry.loaded : 0;
            const sum = sums[loadGroup(source.name)];
            sum.loaded += got; sum.total += size;
            loaded += got; total += size;
        }
        const groups = {} as Record<LoadGroup, { progress: number; empty: boolean }>;
        LOAD_GROUPS.forEach(group => {
            const { loaded: l, total: t } = sums[group];
            groups[group] = { progress: t ? l / t : 1, empty: t === 0 };
        });
        return { overall: total ? loaded / total : 1, groups };
    }

    startLoading() {
        void Promise.all(this.sources.filter(source => source.phase !== 'background').map(source => this.load(source)))
            .then(() => this.trigger('ready'))
            .catch(error => {
                console.error('Initial scene asset failed', error);
                UIEventBus.dispatch('loadingFailed', {});
            });
    }

    /** Use the existing short camera entry only with positive HTTP-cache evidence.
     * No visit cookie/cooldown: a genuinely cold visit retains the full flight. */
    criticalFromCache(entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]): boolean {
        const critical = this.sources.filter(source => source.phase !== 'background' && !source.optional);
        return critical.length > 0 && critical.every(source => {
            const paths = Array.isArray(source.path) ? source.path : [source.path];
            return paths.every(path => {
                const url = new URL(path, document.baseURI).href;
                const entry = entries.filter(entry => entry.name === url).pop();
                return !!entry && entry.encodedBodySize > 0 && entry.transferSize < entry.encodedBodySize;
            });
        });
    }

    ensureBackground(): Promise<void> {
        if (!this.backgroundTask) {
            this.backgroundTask = Promise.all(this.sources.filter(source => source.phase === 'background').map(source => this.load(source)))
                .then(() => {
                    this.trigger('backgroundReady');
                    UIEventBus.dispatch('backgroundResourcesReady', {});
                }).catch(error => { this.backgroundTask = undefined; throw error; });
        }
        return this.backgroundTask;
    }

    sourceLoaded(source: Resource, file?: LoadedResource) {
        const maxAnisotropy = Math.min(16, this.application.renderer?.instance.capabilities.getMaxAnisotropy() || 1);
        const tune = (texture: THREE.Texture | null) => {
            if (!texture) return;
            texture.anisotropy = maxAnisotropy;
            texture.minFilter = THREE.LinearMipmapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
        };
        if (file instanceof THREE.Texture) tune(file);
        else if (file) (file as LoadedModel).scene.traverse(object => {
            if (!(object instanceof THREE.Mesh)) return;
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material: THREE.MeshStandardMaterial) => {
                [material.map, material.normalMap, material.roughnessMap, material.metalnessMap, material.aoMap, material.emissiveMap].forEach(tune);
            });
        });
        if (file) this.items[source.type][source.name] = file;
        if (source.phase === 'background') return;
        this.trackBytes(source, 0, 0, true);
        this.loaded++;
        this.loading.trigger('loadedSource', [source.name, this.loaded, this.toLoad]);
    }
}
