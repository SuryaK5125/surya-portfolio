import Application from '../Application';
import UIEventBus from '../UI/EventBus';

/**
 * ?perf: a small readout for checking how the room runs on someone else's
 * device, where there are no DevTools (phones, a friend's laptop). It shows
 * the GPU, load timings, frame pacing over the last few seconds and where the
 * renderer's quality ladder ended up, with a Copy button so the numbers can be
 * sent back as text. Loaded only with ?perf; tools/perf-run.mjs reads the same
 * report through window.__perf.
 */

const WINDOW_MS = 5000;

type Report = ReturnType<PerfReport['snapshot']>;

const gpuName = (gl: WebGLRenderingContext | WebGL2RenderingContext) => {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
};

const percentile = (sorted: number[], p: number) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0;

export default class PerfReport {
    private application = new Application();
    private frames: { at: number; ms: number }[] = [];
    private last = 0;
    private assetsReadyMs: number | null = null;
    private enteredMs: number | null = null;
    private panel: HTMLDivElement;
    private body: HTMLPreElement;

    constructor() {
        UIEventBus.on('loadedSource', (data: { loaded: number; toLoad: number }) => {
            if (data.loaded >= data.toLoad && this.assetsReadyMs === null) this.assetsReadyMs = performance.now();
        });
        UIEventBus.on('loadingScreenDone', () => { this.enteredMs = performance.now(); });

        this.panel = document.createElement('div');
        this.panel.className = 'perf-report';
        this.panel.setAttribute('role', 'region');
        this.panel.setAttribute('aria-label', 'Performance readout');
        this.body = document.createElement('pre');
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.textContent = 'Copy';
        copy.addEventListener('click', () => {
            const text = this.text();
            void navigator.clipboard?.writeText(text).then(() => { copy.textContent = 'Copied'; }, () => { window.prompt('Copy the report:', text); });
            window.setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
        });
        this.panel.append(this.body, copy);
        (document.getElementById('ui') || document.body).appendChild(this.panel);

        (window as Window & { __perf?: PerfReport }).__perf = this;
        const tick = (now: number) => {
            if (this.last && !document.hidden) {
                this.frames.push({ at: now, ms: now - this.last });
                while (this.frames.length && this.frames[0].at < now - WINDOW_MS) this.frames.shift();
            }
            this.last = document.hidden ? 0 : now;
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        window.setInterval(() => { this.body.textContent = this.text(); }, 500);
    }

    snapshot() {
        const renderer = this.application.renderer;
        const gl = renderer.instance.getContext();
        const sorted = this.frames.map(frame => frame.ms).sort((a, b) => a - b);
        const average = sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;
        const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        const bytes = resources.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
        // The readout loads lazily; if the assets beat it, read their finish time back
        const loaded = this.application.resources;
        if (this.assetsReadyMs === null && loaded.toLoad && loaded.loaded >= loaded.toLoad) {
            const paths = new Set(loaded.sources.filter(source => source.phase !== 'background')
                .flatMap(source => (Array.isArray(source.path) ? source.path : [source.path]).map(path => new URL(path, document.baseURI).href)));
            this.assetsReadyMs = Math.max(0, ...resources.filter(entry => paths.has(entry.name)).map(entry => entry.responseEnd));
        }
        const nav = navigator as Navigator & { deviceMemory?: number };
        const { render } = renderer.instance.info;
        return {
            gpu: gpuName(gl),
            webgl2: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext,
            viewport: `${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}x`,
            cores: navigator.hardwareConcurrency || null,
            memoryGB: nav.deviceMemory ?? null,
            assetsReadyS: this.assetsReadyMs === null ? null : +(this.assetsReadyMs / 1000).toFixed(1),
            enteredS: this.enteredMs === null ? null : +(this.enteredMs / 1000).toFixed(1),
            transferMB: +(bytes / 1048576).toFixed(1),
            fps: average ? +(1000 / average).toFixed(0) : null,
            frameMs: { average: +average.toFixed(1), p95: +percentile(sorted, 0.95).toFixed(1), worst: +(sorted[sorted.length - 1] || 0).toFixed(1) },
            longFrames: sorted.filter(ms => ms > 50).length,
            drawCalls: render.calls,
            triangles: render.triangles,
            quality: renderer.qualityState(),
        };
    }

    text(report: Report = this.snapshot()) {
        const q = report.quality;
        return [
            `gpu      ${report.gpu}${report.webgl2 ? '' : ' (WebGL1)'}`,
            `screen   ${report.viewport}  cores ${report.cores ?? '?'}  mem ${report.memoryGB ?? '?'}GB`,
            `load     assets ${report.assetsReadyS ?? '…'}s  entered ${report.enteredS ?? '…'}s  ${report.transferMB}MB`,
            `fps      ${report.fps ?? '…'}  (avg ${report.frameMs.average}ms, p95 ${report.frameMs.p95}ms, worst ${report.frameMs.worst}ms, ${report.longFrames} over 50ms / ${WINDOW_MS / 1000}s)`,
            `draw     ${report.drawCalls} calls  ${Math.round(report.triangles / 1000)}k tris`,
            `quality  ratio ${q.pixelRatio}  supersample ${q.supersampling ? 'on' : q.supersampleDropped ? 'dropped' : 'off'}  shadows ${q.shadowMap ?? '?'}${q.floor ? '  (at floor)' : ''}`,
        ].join('\n');
    }
}
