// Cold-load the production build in Chrome under a few device profiles and
// record what the ?perf readout reports (src/Application/Utils/PerfReport.ts).
//
//   npm run build && npm run preview        (serves public/ at :4173)
//   npm run perf                            (all profiles)
//   npm run perf -- phone                   (one profile)
//   npm run perf -- --url http://127.0.0.1:4173/ --chrome "C:/path/chrome.exe"
//
// Each run uses a fresh browser profile, so every load is a first visit.
// CPU and network are throttled through DevTools; the GPU cannot be, so frame
// rates still reflect this machine's graphics. Use the phone/low profiles to
// compare builds over time, and ?perf on real devices for the true numbers.
// Results go to perf-results/<date>-<profile>.json (ignored by git).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PROFILES = {
    desktop: { width: 1440, height: 900, scale: 1, mobile: false, cpu: 1, net: null, note: 'this PC, no throttling' },
    low: { width: 1366, height: 768, scale: 1, mobile: false, cpu: 4, net: { down: 10, up: 2, latency: 40 }, note: 'budget laptop CPU, slow broadband' },
    phone: { width: 390, height: 844, scale: 3, mobile: true, cpu: 4, net: { down: 9, up: 1.5, latency: 150 }, note: 'mid-range phone CPU, 4G' },
};

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args.splice(i, 2)[1] : fallback; };
const url = flag('url', 'http://127.0.0.1:4173/');
const chromePath = flag('chrome', process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const chosen = args.length ? args : Object.keys(PROFILES);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const outDir = path.resolve('perf-results');
mkdirSync(outDir, { recursive: true });

async function run(name, profile, port) {
    const dataDir = path.join(tmpdir(), `perf-run-${name}-${Date.now()}`);
    const chrome = spawn(chromePath, [
        '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dataDir}`,
        '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--hide-scrollbars',
        '--autoplay-policy=no-user-gesture-required', `--window-size=${profile.width},${profile.height}`, 'about:blank',
    ], { stdio: 'ignore' });
    let ws;
    let id = 0;
    const pending = new Map();
    const send = (method, params = {}) => new Promise(resolve => {
        const msg = { id: ++id, method, params };
        pending.set(msg.id, resolve);
        ws.send(JSON.stringify(msg));
    });
    const evaluate = async expression => {
        const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        return r.exceptionDetails ? { error: r.exceptionDetails.exception?.description || r.exceptionDetails.text } : r.result?.value;
    };
    try {
        let targets;
        for (let i = 0; i < 60 && !targets; i++) {
            try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); }
        }
        ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
        await new Promise(r => ws.addEventListener('open', r));
        ws.addEventListener('message', e => {
            const m = JSON.parse(e.data);
            if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m); pending.delete(m.id); }
        });
        await send('Page.enable');
        await send('Network.enable');
        await send('Emulation.setDeviceMetricsOverride', { width: profile.width, height: profile.height, deviceScaleFactor: profile.scale, mobile: profile.mobile });
        if (profile.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        if (profile.cpu > 1) await send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
        if (profile.net) await send('Network.emulateNetworkConditions', {
            offline: false, latency: profile.net.latency,
            downloadThroughput: profile.net.down * 125000, uploadThroughput: profile.net.up * 125000,
        });
        // Note when the enter prompt appears, from inside the page
        await send('Page.addScriptToEvaluateOnNewDocument', { source: `new MutationObserver((_, o) => { if (document.querySelector('.loader-enter')) { window.__promptAt = performance.now(); o.disconnect(); } }).observe(document, { childList: true, subtree: true });` });
        await send('Page.navigate', { url: url + (url.includes('?') ? '&' : '?') + 'perf' });

        const started = Date.now();
        let prompt = null;
        while (Date.now() - started < 180000) {
            prompt = await evaluate('window.__promptAt ?? null');
            if (prompt !== null) break;
            const failed = await evaluate(`!!document.querySelector('.loader [role="alert"]')`);
            if (failed) throw new Error('the page showed a loading error');
            await sleep(250);
        }
        if (prompt === null) throw new Error('no enter prompt within 3 minutes');
        // A trusted key press, the same as a visitor's
        for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, text: type === 'keyDown' ? 'a' : undefined });
        // Intro flight, then a full sampling window of the resting desk view
        await sleep(13000);
        const report = await evaluate('window.__perf ? window.__perf.snapshot() : null');
        if (!report) throw new Error('?perf readout did not load');
        report.promptS = +(prompt / 1000).toFixed(1);
        return report;
    } finally {
        try { ws?.close(); } catch { /* closing anyway */ }
        chrome.kill();
        await sleep(500);
        try { rmSync(dataDir, { recursive: true, force: true }); } catch { /* Chrome may still hold files */ }
    }
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const rows = [];
let port = 9440;
for (const name of chosen) {
    const profile = PROFILES[name];
    if (!profile) { console.error(`Unknown profile "${name}". Profiles: ${Object.keys(PROFILES).join(', ')}`); process.exitCode = 1; continue; }
    process.stdout.write(`${name.padEnd(8)} ${profile.note} ... `);
    try {
        const report = await run(name, profile, port++);
        writeFileSync(path.join(outDir, `${stamp}-${name}.json`), JSON.stringify({ profile: name, ...profile, url, report }, null, 2));
        console.log('done');
        rows.push({ name, report });
        if (/swiftshader|llvmpipe/i.test(report.gpu)) console.log('         warning: software GPU, frame rates are not meaningful');
    } catch (error) {
        console.log(`failed: ${error.message}`);
        process.exitCode = 1;
    }
}

if (rows.length) {
    console.log('\nprofile   prompt  MB     fps  p95ms  worst  >50ms  ratio  shadows  gpu');
    for (const { name, report: r } of rows) {
        console.log([
            name.padEnd(8), `${r.promptS}s`.padStart(6), String(r.transferMB).padStart(5), String(r.fps ?? '-').padStart(5),
            String(r.frameMs.p95).padStart(6), String(r.frameMs.worst).padStart(6), String(r.longFrames).padStart(6),
            String(r.quality.pixelRatio).padStart(6), String(r.quality.shadowMap).padStart(8), ` ${r.gpu.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 40)}`,
        ].join(' '));
    }
    console.log(`\nSaved to ${outDir}`);
}
