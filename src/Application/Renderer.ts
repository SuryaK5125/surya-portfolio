import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from './Application';
import Sizes from './Utils/Sizes';
import Camera from './Camera/Camera';
import type { RendererStats } from '../desktop/rendererStats';

// Desktop displays at 1x are drawn at this ratio and scaled down by the browser:
// supersampling that smooths edges and fine texture detail MSAA alone leaves soft.
const MIN_DESKTOP_RATIO = 1.5;
// If the supersampled scene averages slower than this, fall back to native ratio.
const SLOW_FRAME_MS = 30;
const QUALITY_SAMPLE_FRAMES = 90;

export default class Renderer {
    private lastFrame = 0;
    private sampleFrames = 0;
    private sampleTotal = 0;
    private supersampleDisabled = false;
    private monitorSample?: { at: number; frame: number };

    application: Application;
    sizes: Sizes;
    scene: THREE.Scene;
    cssScene: THREE.Scene;
    camera: Camera;
    instance: THREE.WebGLRenderer;
    cssInstance: CSS3DRenderer;

    constructor() {
        this.application = new Application();
        this.sizes = this.application.sizes;
        this.scene = this.application.scene;
        this.cssScene = this.application.cssScene;
        this.camera = this.application.camera;

        this.setInstance();
    }

    setInstance() {
        this.instance = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
        });
        // Settings
        // this.instance.physicallyCorrectLights = true;
        this.instance.outputEncoding = THREE.sRGBEncoding;
        this.instance.toneMapping = THREE.ACESFilmicToneMapping;
        // Lit surfaces only; the baked desk is not tone mapped and keeps its look
        this.instance.toneMappingExposure = 0.9;
        this.instance.shadowMap.enabled = true;
        // Filtered PCF: window-pane and contact shadows without the light
        // bleeding variance maps show where shadows overlap.
        this.instance.shadowMap.type = THREE.PCFSoftShadowMap;
        this.instance.setSize(this.sizes.width, this.sizes.height);
        this.instance.setPixelRatio(this.renderRatio());
        this.instance.setClearColor(0x000000, 0.0);

        // Style
        this.instance.domElement.style.position = 'absolute';
        this.instance.domElement.style.zIndex = '1';
        this.instance.domElement.style.top = '0px';

        document.querySelector('#webgl')?.appendChild(this.instance.domElement);

        // No full-viewport film-grain pass: room UI and iframe content stay clean.
        this.cssInstance = new CSS3DRenderer();
        this.cssInstance.setSize(this.sizes.width, this.sizes.height);
        this.cssInstance.domElement.style.position = 'absolute';
        this.cssInstance.domElement.style.top = '0px';

        document
            .querySelector('#css')
            ?.appendChild(this.cssInstance.domElement);
    }

    /** Native ratio, raised to a supersampling floor on 1x desktop screens. */
    renderRatio() {
        const native = Math.min(this.sizes.pixelRatio, 2);
        const phone = this.sizes.width <= 700;
        return this.supersampleDisabled || phone ? native : Math.max(native, MIN_DESKTOP_RATIO);
    }

    /** Drops supersampling once, if the first seconds of frames show the GPU can't keep up. */
    private watchFramePacing() {
        const now = performance.now();
        const delta = now - this.lastFrame;
        this.lastFrame = now;
        if (this.supersampleDisabled || delta <= 0 || delta > 250) return;
        this.sampleTotal += delta;
        if (++this.sampleFrames < QUALITY_SAMPLE_FRAMES) return;
        if (this.sampleTotal / this.sampleFrames > SLOW_FRAME_MS && this.renderRatio() > Math.min(this.sizes.pixelRatio, 2)) {
            this.supersampleDisabled = true;
            this.instance.setPixelRatio(this.renderRatio());
        }
        this.sampleFrames = 0;
        this.sampleTotal = 0;
    }

    resize() {
        this.instance.setSize(this.sizes.width, this.sizes.height);
        this.instance.setPixelRatio(this.renderRatio());

        this.cssInstance.setSize(this.sizes.width, this.sizes.height);
    }

    private get roomCovered() {
        return document.body.classList.contains('mobile-desktop-active');
    }

    readStats(): RendererStats {
        const at = performance.now();
        const { render, memory } = this.instance.info;
        const paused = this.roomCovered || document.hidden;
        const previous = this.monitorSample;
        const elapsed = previous ? at - previous.at : 0;
        const frames = previous ? render.frame - previous.frame : 0;
        // The renderer's own counter avoids an extra per-frame callback.
        // A stale polling interval includes time while the monitor was closed.
        const frameMs = !paused && frames > 0 && elapsed > 0 && elapsed <= 2500 ? elapsed / frames : null;
        this.monitorSample = paused ? undefined : { at, frame: render.frame };
        return {
            paused, frameMs, fps: frameMs === null ? null : 1000 / frameMs,
            triangles: render.frame ? render.triangles : null,
            calls: render.frame ? render.calls : null,
            width: this.instance.domElement.width, height: this.instance.domElement.height,
            pixelRatio: this.instance.getPixelRatio(), devicePixelRatio: window.devicePixelRatio,
            textures: memory.textures, geometries: memory.geometries, uptimeMs: at,
        };
    }

    update() {
        // The mobile desktop covers the scene completely; avoid drawing the
        // hidden WebGL/CSS3D room while visitors read apps. State stays live.
        if (this.roomCovered) return;
        this.instance.render(this.scene, this.camera.instance);
        if (this.sizes) this.watchFramePacing();
        this.cssInstance.render(this.cssScene, this.camera.instance);
    }
}
