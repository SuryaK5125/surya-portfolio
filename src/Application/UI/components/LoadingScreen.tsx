import React, { useEffect, useRef, useState } from 'react';
import eventBus from '../EventBus';
import Application from '../../Application';
import { prefersReducedMotion } from '../../Utils/motion';
import { LOAD_GROUPS, LoadGroup } from '../../sources';

/**
 * Boot-log loading screen: the room's broad groups (desk, electronics, ...)
 * tick off as their bytes arrive, then "lighting" follows the renderer
 * compiling every shader before its first frame. A first visit ends on an enter prompt:
 * that click or key press is also the gesture that lets sound start with
 * the camera flight. Cached visits (and ?debug) go straight in.
 */

type Stage = 'loading' | 'warming' | 'ready' | 'leaving' | 'gone' | 'error';
type Groups = Record<LoadGroup, { progress: number; empty: boolean }>;

const LEADER = 16;
const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'CapsLock'];

const hasWebGL = () => {
    try {
        const canvas = document.createElement('canvas');
        // three r164 renders with WebGL2 only
        return !!canvas.getContext('webgl2');
    } catch (e) {
        return false;
    }
};

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const LoadingScreen: React.FC = () => {
    const [stage, setStage] = useState<Stage>(() => (hasWebGL() ? 'loading' : 'error'));
    const [assetsIn, setAssetsIn] = useState(false);
    const [overall, setOverall] = useState(0);
    const [groups, setGroups] = useState<Groups | null>(null);
    const [shaders, setShaders] = useState(0);
    const [assetError, setAssetError] = useState(false);
    const entered = useRef(false);
    const peak = useRef(0);
    const enterButton = useRef<HTMLButtonElement>(null);
    const pollTimer = useRef<number>();

    const enter = () => {
        if (entered.current) return;
        entered.current = true;
        window.clearInterval(pollTimer.current);
        setStage('leaving');
        const ui = document.getElementById('ui');
        if (ui) ui.style.pointerEvents = 'none';
        // The camera's opening move starts underneath the fade.
        eventBus.dispatch('loadingScreenDone', { skipIntro: new Application().resources.criticalFromCache() });
        window.setTimeout(() => setStage('gone'), prefersReducedMotion() ? 250 : 1250);
    };

    useEffect(() => {
        if (stage === 'error') return;
        const resources = new Application().resources;
        const onCount = (loaded: number, toLoad: number) => { if (toLoad && loaded >= toLoad) setAssetsIn(true); };
        eventBus.on('loadingFailed', () => { setAssetError(true); setStage('error'); });
        eventBus.on('loadedSource', (data: { loaded: number; toLoad: number }) => onCount(data.loaded, data.toLoad));
        if (resources) onCount(resources.loaded, resources.toLoad);
        // Byte progress has no event of its own; a light poll while loading.
        const poll = () => {
            if (!resources) return;
            const snapshot = resources.byteProgress();
            peak.current = Math.max(peak.current, snapshot.overall);
            setOverall(peak.current);
            setGroups(snapshot.groups);
            setShaders(new Application().renderer?.shaderProgress ?? 0);
        };
        poll();
        pollTimer.current = window.setInterval(poll, 120);
        if (new URLSearchParams(window.location.search).has('debug')) enter();
        return () => window.clearInterval(pollTimer.current);
    }, []);

    // Once every asset is in, wait for real frames: the world is built on
    // the resources' ready event, then the first frames compile its shaders.
    useEffect(() => {
        if (!assetsIn || entered.current || stage === 'error') return;
        let cancelled = false;
        (async () => {
            setStage('warming');
            // The renderer compiles every shader before its first frame
            const renderer = new Application().renderer;
            while (!cancelled && !renderer.shadersReady) await nextFrame();
            await nextFrame();
            await nextFrame();
            await nextFrame();
            if (cancelled) return;
            const resources = new Application().resources;
            // Cached entry skips the flight, so do not expose a blank laptop
            // while the real desktop document finishes its cached CSS/images.
            if (resources.criticalFromCache()) {
                const screen = document.getElementById('computer-screen') as HTMLIFrameElement | null;
                if (screen && (screen.contentDocument?.readyState !== 'complete' || screen.contentDocument.URL === 'about:blank')) {
                    await new Promise<void>(resolve => screen.addEventListener('load', () => resolve(), { once: true }));
                }
                if (!cancelled) enter();
                return;
            }
            if (!cancelled) setStage('ready');
        })();
        return () => {
            cancelled = true;
        };
    }, [assetsIn]);

    // First visit: any key, click or tap goes in.
    useEffect(() => {
        if (stage !== 'ready') return;
        enterButton.current?.focus({ preventScroll: true });
        const onKey = (event: KeyboardEvent) => {
            if (MODIFIERS.includes(event.key) || event.repeat) return;
            event.preventDefault();
            enter();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [stage]);

    if (stage === 'gone') return null;

    const lit = stage === 'ready' || stage === 'leaving';
    const pct = Math.round((lit ? 1 : Math.min(overall, 0.99)) * 100);

    // Groups that are finished, plus the first one still going.
    const lines: { group: LoadGroup; status: string; done: boolean }[] = [];
    if (groups) {
        for (const group of LOAD_GROUPS) {
            const entry = groups[group];
            const done = group === 'lighting' ? lit : entry.progress >= 1;
            if (entry.empty && group !== 'lighting') continue;
            // Lighting's last step is compiling the shaders: its line follows that
            // (its textures are the first fifth, so the line only ever climbs)
            const share = group === 'lighting' ? entry.progress * 0.2 + shaders * 0.8 : entry.progress;
            lines.push({ group, done, status: done ? 'ok' : `${Math.min(99, Math.floor(share * 100))}%` });
            if (!done) break;
        }
    }

    return (
        <div
            className={`loader${stage === 'leaving' ? ' is-leaving' : ''}${lit ? ' is-ready' : ''}`}
            aria-busy={!lit}
            // click, not pointerdown: the release must not fall through to the scene
            onClick={lit ? enter : undefined}
        >
            {stage === 'error' ? (
                <div className="loader-box">
                    <p className="loader-text" role="alert">{assetError ? 'A scene asset could not be loaded.' : 'WebGL is required to view this site. Please enable it or try another browser.'}</p>
                    {assetError && <button type="button" onClick={() => window.location.reload()}>Retry loading</button>}
                </div>
            ) : (
                <div className="loader-box">
                    <p className="loader-sr" role="status">{lit ? 'The room is ready.' : 'Loading the room.'}</p>
                    <ol className="loader-log" aria-hidden="true">
                        {lines.map(({ group, status, done }) => (
                            <li key={group} className={done ? 'is-done' : 'is-current'}>
                                <span>{group} {'.'.repeat(Math.max(2, LEADER - group.length))}</span>
                                <span className="loader-status">{status}</span>
                            </li>
                        ))}
                    </ol>
                    <div
                        className="loader-bar"
                        role="progressbar"
                        aria-label="Loading"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                    >
                        <span style={{ transform: `scaleX(${pct / 100})` }} />
                    </div>
                    <div className="loader-foot">
                        {lit ? (
                            <button ref={enterButton} type="button" className="loader-enter" onClick={enter}>
                                press any key to enter<span className="loader-caret" aria-hidden="true">_</span>
                            </button>
                        ) : (
                            <p className="loader-pct">{pct}%</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default LoadingScreen;
