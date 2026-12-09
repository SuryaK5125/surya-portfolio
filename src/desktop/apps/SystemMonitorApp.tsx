import React, { useEffect, useState } from 'react';
import { RendererStats, STATS_REPLY, STATS_REQUEST } from '../rendererStats';
import './SystemMonitorApp.css';

const HISTORY_MS = 60_000;
const number = new Intl.NumberFormat();
const ratio = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const unavailable = '—';
const count = (value: number | null | undefined) => value == null ? unavailable : number.format(value);
const scale = (value: number | undefined) => value == null ? unavailable : `${ratio.format(value)}×`;

function formatUptime(milliseconds: number) {
    const seconds = Math.floor(milliseconds / 1000);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(value => String(value).padStart(2, '0')).join(':');
}

function FrameHistory({ samples }: { samples: RendererStats[] }) {
    const peak = Math.max(60, ...samples.map(sample => sample.fps ?? 0));
    const ceiling = Math.ceil(peak / 30) * 30;
    const right = samples[samples.length - 1]?.uptimeMs ?? 0;
    let penAt: number | null = null;
    let path = '';
    for (const sample of samples) {
        if (sample.fps === null) { penAt = null; continue; }
        const x = 600 * (1 - (right - sample.uptimeMs) / HISTORY_MS);
        const y = 120 * (1 - sample.fps / ceiling);
        const connected = penAt !== null && sample.uptimeMs - penAt <= 2500;
        path += `${connected ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}${connected ? '' : 'h.1'}`;
        penAt = sample.uptimeMs;
    }

    return (
        <div className="dsk-monitor-history">
            <span className="dsk-monitor-axis" aria-hidden="true"><span>{ceiling}</span><span>{ceiling / 2}</span><span>0</span></span>
            <svg className="dsk-monitor-chart" viewBox="0 0 600 120" preserveAspectRatio="none"
                role="img" aria-label={`Rendered frames per second over the past minute, scale 0 to ${ceiling} FPS`}>
                <path d="M0 30H600M0 60H600M0 90H600M100 0V120M200 0V120M300 0V120M400 0V120M500 0V120"
                    className="dsk-monitor-grid" vectorEffect="non-scaling-stroke" />
                <path d={path} className="dsk-monitor-trace" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="dsk-monitor-time-axis" aria-hidden="true"><span>60 seconds ago</span><span>Now</span></div>
        </div>
    );
}

const SystemMonitorApp: React.FC<{ minimized?: boolean }> = ({ minimized }) => {
    const [samples, setSamples] = useState<RendererStats[]>([]);
    const [standaloneUptime, setStandaloneUptime] = useState(() => performance.now());
    const embedded = window.parent !== window;

    useEffect(() => {
        if (minimized) return;
        let timer: number | undefined;
        const origin = window.location.origin;
        const request = () => {
            if (embedded) window.parent.postMessage({ type: STATS_REQUEST }, origin);
            else setStandaloneUptime(performance.now());
        };
        const schedule = () => {
            window.clearInterval(timer);
            if (document.hidden) return;
            request();
            timer = window.setInterval(request, 1000);
        };
        const receive = (event: MessageEvent) => {
            if (event.source !== window.parent || event.origin !== origin || event.data?.type !== STATS_REPLY) return;
            const sample: RendererStats = event.data.stats;
            if (document.hidden || !sample || !Number.isFinite(sample.uptimeMs)) return;
            setSamples(previous => [...previous.filter(item => item.uptimeMs >= sample.uptimeMs - HISTORY_MS), sample]);
        };
        if (embedded) window.addEventListener('message', receive);
        document.addEventListener('visibilitychange', schedule);
        schedule();
        return () => {
            window.clearInterval(timer);
            if (embedded) window.removeEventListener('message', receive);
            document.removeEventListener('visibilitychange', schedule);
        };
    }, [embedded, minimized]);

    const stats = samples[samples.length - 1];
    const uptime = embedded ? stats?.uptimeMs : standaloneUptime;
    const status = !embedded ? 'Open the in-scene laptop for WebGL measurements.'
        : stats?.paused ? '3D rendering paused while the mobile desktop is open.'
        : stats?.fps == null ? 'Waiting for a renderer sample…' : 'Live · updates every second';

    return (
        <div className="dsk-monitor">
            <div className="dsk-monitor-toolbar">Performance</div>
            <div className="dsk-monitor-content">
                <fieldset>
                    <legend>Frame rate history</legend>
                    <dl className="dsk-monitor-readings">
                        <div><dt>Live FPS</dt><dd>{stats?.fps == null ? unavailable : stats.fps.toFixed(1)}</dd></div>
                        <div><dt>Frame time</dt><dd>{stats?.frameMs == null ? unavailable : `${stats.frameMs.toFixed(1)} ms`}</dd></div>
                    </dl>
                    <FrameHistory samples={samples} />
                </fieldset>
                <div className="dsk-monitor-details">
                    <fieldset>
                        <legend>3D renderer</legend>
                        <dl className="dsk-monitor-table">
                            <dt>Triangles</dt><dd>{count(stats?.triangles)}</dd>
                            <dt>Draw calls</dt><dd>{count(stats?.calls)}</dd>
                            <dt>Loaded textures</dt><dd>{count(stats?.textures)}</dd>
                            <dt>Loaded geometries</dt><dd>{count(stats?.geometries)}</dd>
                        </dl>
                    </fieldset>
                    <fieldset>
                        <legend>Display and session</legend>
                        <dl className="dsk-monitor-table">
                            <dt>Rendering resolution</dt><dd>{stats ? `${stats.width} × ${stats.height}` : unavailable}</dd>
                            <dt>Device pixel ratio</dt><dd>{scale(embedded ? stats?.devicePixelRatio : window.devicePixelRatio)}</dd>
                            <dt>Render pixel ratio</dt><dd>{scale(stats?.pixelRatio)}</dd>
                            <dt>Session uptime</dt><dd>{uptime === undefined ? unavailable : formatUptime(uptime)}</dd>
                        </dl>
                    </fieldset>
                </div>
            </div>
            <div className="dsk-monitor-status"><span>{status}</span>{stats && <span>{stats.paused ? 'Last rendered frame' : 'WebGL scene'}</span>}</div>
        </div>
    );
};

export default SystemMonitorApp;
