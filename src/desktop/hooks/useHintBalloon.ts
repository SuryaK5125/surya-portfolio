import { useCallback, useEffect, useRef, useState } from 'react';

const SHOW_DELAY_MS = 900;
const VISIBLE_FOR_MS = 10000;

/**
 * Tray balloon that hints at the Konami code. It appears the first time the
 * visitor opens an app after the desktop loads (on every page load, so a
 * refresh shows it again), stays for ~10 seconds and then hides itself.
 * Skipped on phone layouts, which have no keyboard. It never takes focus.
 *
 * Returns [visible, dismiss, notifyAppOpened]; call notifyAppOpened whenever
 * an app window opens.
 */
export function useHintBalloon(enabled: boolean): [boolean, () => void, () => void] {
    const [visible, setVisible] = useState(false);
    const triggered = useRef(false);
    const timers = useRef<number[]>([]);

    useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

    const notifyAppOpened = useCallback(() => {
        if (!enabled || triggered.current) return;
        triggered.current = true;
        timers.current.push(
            window.setTimeout(() => {
                setVisible(true);
                timers.current.push(window.setTimeout(() => setVisible(false), VISIBLE_FOR_MS));
            }, SHOW_DELAY_MS)
        );
    }, [enabled]);

    const dismiss = useCallback(() => setVisible(false), []);
    return [visible, dismiss, notifyAppOpened];
}
