import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from './Application';
import Sizes from './Utils/Sizes';
import Camera from './Camera/Camera';
import type { RendererStats } from '../desktop/rendererStats';

// Desktop displays at 1x are drawn at this ratio and scaled down by the browser:
// supersampling that smooths edges and fine texture detail MSAA alone leaves soft.
const MIN_DESKTOP_RATIO = 1.5;
// Quality ladder: while frames average slower than this (below ~48 fps), step
// down once per sample window: first drop supersampling, then halve the sun's
// shadow map. Fast machines keep both; nothing ever steps back up.
const SLOW_FRAME_MS = 21;
const QUALITY_SAMPLE_FRAMES = 90;

type ReadyProgram = { isReady?: () => boolean };

export default class Renderer {
    private lastFrame = 0;
    private sampleFrames = 0;
    private sampleTotal = 0;
    private supersampleDisabled = false;
    /** Nothing left to lower. */
    private qualityFloor = false;
    private warmingUp = true;
    private monitorSample?: { at: number; frame: number };
    private shaders: 'waiting' | 'compiling' | 'ready' = 'waiting';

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
            // The poster niche is cut into the wall with the stencil buffer (off by default since r163)
            stencil: true,
        });
        // Settings
        // r164 with r137's look: legacy light units (every intensity in the room
        // was tuned with them) and sRGB output; colour management is off in
        // Utils/threeSetup.ts.
        (this.instance as THREE.WebGLRenderer & { useLegacyLights: boolean }).useLegacyLights = true;
        this.instance.outputColorSpace = THREE.SRGBColorSpace;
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
        if (this.qualityFloor || delta <= 0 || delta > 250) return;
        this.sampleTotal += delta;
        if (++this.sampleFrames < QUALITY_SAMPLE_FRAMES) return;
        // The first window covers shader compiles and texture uploads: not representative
        const judged = !this.warmingUp;
        this.warmingUp = false;
        if (judged && this.sampleTotal / this.sampleFrames > SLOW_FRAME_MS) {
            if (!this.supersampleDisabled && this.renderRatio() > Math.min(this.sizes.pixelRatio, 2)) {
                this.supersampleDisabled = true;
                this.instance.setPixelRatio(this.renderRatio());
            } else if (!this.application.world?.lighting?.reduceShadows()) {
                this.qualityFloor = true;
            }
        }
        this.sampleFrames = 0;
        this.sampleTotal = 0;
    }

    /** The room's shaders are compiled and the first frame can be drawn. */
    get shadersReady() {
        return this.shaders === 'ready';
    }

    /** Share of the room's shader programs compiled, for the loading screen. */
    get shaderProgress() {
        if (this.shaders === 'ready') return 1;
        const programs = this.instance.info.programs as unknown as ReadyProgram[] | null;
        if (!programs?.length) return 0;
        return programs.filter(program => program.isReady?.() ?? true).length / programs.length;
    }

    /**
     * Before the first frame: hand every material's shader to the driver at
     * once and draw nothing until all are compiled. On Windows each lit
     * material takes 0.3-0.9 s through Direct3D; compiled one by one inside
     * the first render (three's default) that froze the page for ~10 s.
     * compileAsync keeps the main thread free and lets the driver compile in
     * parallel where it can.
     */
    private compileShaders() {
        this.shaders = 'compiling';
        const finish = () => { this.shaders = 'ready'; };
        // Never hold the room back on a driver that stops reporting progress
        window.setTimeout(finish, 45000);
        this.instance.compileAsync(this.scene, this.camera.instance).then(finish, (error) => {
            console.warn('Shader precompile failed; compiling on first draw instead', error);
            finish();
        });
    }

    /** Where the quality ladder stands, for the ?perf readout. */
    qualityState() {
        return {
            pixelRatio: this.instance.getPixelRatio(),
            supersampling: !this.supersampleDisabled && this.renderRatio() > Math.min(this.sizes.pixelRatio, 2),
            supersampleDropped: this.supersampleDisabled,
            shadowMap: this.application.world?.lighting?.key?.shadow.mapSize.x ?? null,
            floor: this.qualityFloor,
        };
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
        if (!this.shadersReady) {
            // The world exists once the first-frame assets are in
            if (this.shaders === 'waiting' && this.application.world?.weather) this.compileShaders();
            return;
        }
        this.instance.render(this.scene, this.camera.instance);
        if (this.sizes) this.watchFramePacing();
        this.cssInstance.render(this.cssScene, this.camera.instance);
    }
}
