import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from './Application';
import Sizes from './Utils/Sizes';
import Camera from './Camera/Camera';
import type { RendererStats } from '../desktop/rendererStats';

// Desktop displays at 1x are drawn at this ratio and scaled down by the browser:
// supersampling that smooths edges and fine texture detail MSAA alone leaves soft.
const MIN_DESKTOP_RATIO = 1.5;
// ...within a pixel budget: a large or high-DPI window would otherwise ask for
// 5-8 million pixels a frame, where the extra sharpness is no longer visible.
// Never below the screen's own resolution.
const SUPERSAMPLE_PIXEL_BUDGET = 3.4e6;
// Quality ladder: while frames average slower than this (below ~48 fps), step
// down once per sample window: first drop supersampling, then halve the sun's
// shadow map. Fast machines keep both; nothing ever steps back up.
const SLOW_FRAME_MS = 21;
// On fast (120-165 Hz) displays, supersampling also goes when it holds the
// room well below the display's own rate. Shadows only step down at SLOW_FRAME_MS.
const REFRESH_HEADROOM = 1.4;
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
    /** Hidden objects' textures are uploading: those frames are not judged. */
    private preparing = false;
    private monitorSample?: { at: number; frame: number };
    private shaders: 'waiting' | 'compiling' | 'ready' = 'waiting';
    /** The display's frame interval, measured on the light frames before the room draws. */
    private refreshMs = 0;
    private refreshSamples: number[] = [];
    private lastTick = 0;
    /** Inside the laptop the room is only a frame round the desktop: drawn every other frame. */
    private skipNext = false;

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
        // Drawer props, notepad pages and gallery photos arrive after the first
        // frame and stay hidden until opened. Without this, their shaders and
        // textures were prepared on the first click: a 0.3-1.1 s freeze.
        // The timeout lets the world attach them first.
        this.application.resources.on('backgroundReady', () => window.setTimeout(() => this.prepareHidden(), 0));
    }

    /** Compiles shaders and uploads textures for everything in the scene, hidden objects included. */
    private prepareHidden() {
        if (!this.shadersReady) {
            // The first compile covers them; try again once it is done
            window.setTimeout(() => this.prepareHidden(), 500);
            return;
        }
        const textures = new Set<THREE.Texture>();
        this.scene.traverse((object) => {
            const material = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
            if (!material) return;
            for (const entry of Array.isArray(material) ? material : [material]) {
                for (const value of Object.values(entry)) if ((value as THREE.Texture)?.isTexture) textures.add(value as THREE.Texture);
            }
        });
        // Neither the compile nor the uploads count against the quality
        // ladder; once both are done the next full window settles, like the first
        this.preparing = true;
        let pending = 2;
        const done = () => {
            if (--pending) return;
            this.preparing = false;
            this.warmingUp = true;
        };
        this.instance.compileAsync(this.scene, this.camera.instance).then(done, done);
        // A driver that never reports the compile done must not switch the ladder off for good
        window.setTimeout(() => { if (this.preparing) { pending = 1; done(); } }, 20000);
        // One texture upload per frame, so no single frame carries all of them
        const queue = [...textures].filter(texture => !(texture as THREE.CubeTexture).isCubeTexture);
        const next = () => {
            const texture = queue.shift();
            if (!texture) { done(); return; }
            this.instance.initTexture(texture);
            requestAnimationFrame(next);
        };
        requestAnimationFrame(next);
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
        if (this.supersampleDisabled || phone) return native;
        const area = Math.max(1, this.sizes.width * this.sizes.height);
        const budget = Math.sqrt(SUPERSAMPLE_PIXEL_BUDGET / area);
        return Math.max(native, Math.min(MIN_DESKTOP_RATIO, Math.floor(budget * 20) / 20));
    }

    /** Light frames before the first draw show how often the display refreshes. */
    private sampleRefresh() {
        const now = performance.now();
        const delta = now - this.lastTick;
        this.lastTick = now;
        if (this.refreshMs || delta <= 2 || delta > 50) return;
        this.refreshSamples.push(delta);
        if (this.refreshSamples.length < 20) return;
        const sorted = this.refreshSamples.sort((a, b) => a - b);
        // The quicker frames are the display's interval; slow ones are loading work
        this.refreshMs = THREE.MathUtils.clamp(sorted[Math.floor(sorted.length * 0.25)], 4, 20);
        this.refreshSamples = [];
    }

    /** Drops supersampling once, if the first seconds of frames show the GPU can't keep up. */
    private watchFramePacing() {
        const now = performance.now();
        const delta = now - this.lastFrame;
        this.lastFrame = now;
        if (this.qualityFloor || delta <= 0 || delta > 250) return;
        if (this.preparing) {
            this.sampleFrames = 0;
            this.sampleTotal = 0;
            return;
        }
        this.sampleTotal += delta;
        if (++this.sampleFrames < QUALITY_SAMPLE_FRAMES) return;
        // The first window covers shader compiles and texture uploads: not representative
        const judged = !this.warmingUp;
        this.warmingUp = false;
        const average = this.sampleTotal / this.sampleFrames;
        const supersampling = !this.supersampleDisabled && this.renderRatio() > Math.min(this.sizes.pixelRatio, 2);
        const fastDisplay = this.refreshMs > 0 && this.refreshMs < 12;
        if (judged && supersampling && (average > SLOW_FRAME_MS || (fastDisplay && average > this.refreshMs * REFRESH_HEADROOM))) {
            this.supersampleDisabled = true;
            this.instance.setPixelRatio(this.renderRatio());
        } else if (judged && average > SLOW_FRAME_MS && !this.application.world?.lighting?.reduceShadows()) {
            this.qualityFloor = true;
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
            refreshMs: this.refreshMs ? +this.refreshMs.toFixed(1) : null,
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
            this.sampleRefresh();
            // The world exists once the first-frame assets are in
            if (this.shaders === 'waiting' && this.application.world?.weather) this.compileShaders();
            return;
        }
        // Settled on the laptop screen: the desktop (HTML) keeps every frame,
        // the room round its bezel is drawn at half rate, freeing the GPU for it
        const camera = this.camera;
        // (CameraKey.MONITOR, compared by value so this module needs no camera import at runtime)
        const inLaptop = String(camera.currentKeyframe) === 'monitor' && !camera.targetKeyframe && !camera.freeCam;
        if (inLaptop) {
            this.skipNext = !this.skipNext;
            // Half-rate frames say nothing about the GPU: not judged
            this.sampleFrames = 0;
            this.sampleTotal = 0;
            this.lastFrame = 0;
            if (!this.skipNext) this.instance.render(this.scene, camera.instance);
        } else {
            this.skipNext = false;
            this.instance.render(this.scene, camera.instance);
            if (this.sizes) this.watchFramePacing();
        }
        this.cssInstance.render(this.cssScene, camera.instance);
    }
}
