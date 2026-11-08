import { useCallback, useEffect, useState } from 'react';

const SESSION_KEY = 'desktop.hint.shown';
const SHOW_AFTER_MS = 2500;
const VISIBLE_FOR_MS = 8000;

// sessionStorage can throw (blocked storage); then the hint shows each load
function alreadyShown(): boolean {
    try {
        return window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
        return false;
    }
}

function markShown() {
    try {
        window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
        /* not remembered; harmless */
    }
}

/**
 * Tray balloon that hints at the Konami code. Appears shortly after the
 * desktop loads, once per browser session (a reload in the same tab doesn't
 * repeat it), and hides itself after ~8 seconds. Skipped on phone layouts,
 * which have no keyboard. It never takes focus.
 */
export function useHintBalloon(enabled: boolean): [boolean, () => void] {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!enabled || alreadyShown()) return;
        let hideTimer: number | undefined;
        const showTimer = window.setTimeout(() => {
            markShown();
            setVisible(true);
            hideTimer = window.setTimeout(() => setVisible(false), VISIBLE_FOR_MS);
        }, SHOW_AFTER_MS);
        return () => {
            window.clearTimeout(showTimer);
            window.clearTimeout(hideTimer);
        };
    }, [enabled]);

    const dismiss = useCallback(() => setVisible(false), []);
    return [visible, dismiss];
}
