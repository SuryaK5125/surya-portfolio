import React, { useEffect, useRef, useState } from 'react';
import UIEventBus from '../EventBus';
import { isTouchPrimary } from '../../Utils/motion';

/**
 * Small, state-aware guidance shown over the 3D scene (the opening flight
 * itself has no UI; a click or Esc quietly skips it):
 * - on the desk: a one-off hint about what can be clicked;
 * - on the laptop screen: a persistent Back control (the only way back on
 *   touch screens) plus a one-off hint the first time;
 * - in free camera: a one-off hint about dragging and zooming.
 * Hints never block input (pointer-events: none) and fade on their own.
 */

type Mode = 'boot' | 'intro' | 'scene' | 'monitor' | 'free';

const HINT_MS = { desk: 7000, monitor: 4500, free: 6000 };

const SceneHints: React.FC = () => {
    // Mounted with the boot screen so it hears introStart/introDone, which the
    // camera dispatches synchronously when the boot screen is dismissed.
    const [mode, setMode] = useState<Mode>('boot');
    const [hint, setHint] = useState<string | null>(null);
    const shown = useRef<{ [key: string]: boolean }>({});
    const current = useRef<string | null>(null);
    const timer = useRef<number | undefined>(undefined);
    const touch = isTouchPrimary();

    const clearHint = () => {
        window.clearTimeout(timer.current);
        current.current = null;
        setHint(null);
    };
    const showOnce = (key: keyof typeof HINT_MS, text: string) => {
        if (shown.current[key]) return;
        shown.current[key] = true;
        window.clearTimeout(timer.current);
        current.current = key;
        setHint(text);
        timer.current = window.setTimeout(clearHint, HINT_MS[key]);
    };

    useEffect(() => {
        const verb = touch ? 'Tap' : 'Click';
        UIEventBus.on('introStart', () => setMode('intro'));
        UIEventBus.on('introDone', (detail?: { skipped?: boolean }) => {
            setMode('scene');
            // Delay slightly so a skip's short glide lands first
            window.setTimeout(
                () => showOnce('desk', `${verb} the laptop screen to use it · ${verb} the drawer to open it`),
                detail && detail.skipped ? 900 : 200
            );
        });
        UIEventBus.on('enterMonitor', () => {
            setMode('monitor');
            clearHint();
            window.setTimeout(
                () => showOnce('monitor', touch ? 'Tap Back to return to the desk' : 'Move the pointer off the screen, or press Esc, to return to the desk'),
                900
            );
        });
        UIEventBus.on('leftMonitor', () => {
            setMode('scene');
            clearHint();
        });
        UIEventBus.on('freeCamToggle', (on: boolean) => {
            setMode(on ? 'free' : 'scene');
            clearHint();
            if (on) showOnce('free', touch ? 'Drag to look around · Pinch to zoom' : 'Drag to look around · Scroll to zoom');
        });
        // The first real interaction dismisses the desk hint early
        const onDown = () => {
            if (current.current !== 'desk') return;
            window.setTimeout(() => {
                if (current.current === 'desk') clearHint();
            }, 1200);
        };
        document.addEventListener('pointerdown', onDown);
        return () => document.removeEventListener('pointerdown', onDown);
    }, []);

    return (
        <div className="scene-ui">
            <p className={`scene-hint${hint ? ' is-visible' : ''}`} role="status" aria-live="polite">
                {hint || ''}
            </p>
            {mode === 'monitor' && (
                <button
                    type="button"
                    className="scene-back"
                    aria-label="Back to the desk"
                    title="Back to the desk (Esc)"
                    onClick={() => UIEventBus.dispatch('requestLeaveMonitor', {})}
                >
                    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                        <path d="M12.5 4.5 7 10l5.5 5.5" />
                    </svg>
                    <span>Desk</span>
                </button>
            )}
        </div>
    );
};

export default SceneHints;
