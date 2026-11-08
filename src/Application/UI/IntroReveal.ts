/** Timing for the room introduction only; no desktop events or typing sounds. */
export const INTRO_NAME = 'Surya Kalimuthu';
export const INTRO_DETAIL = 'IT undergraduate · NIT Kurukshetra';
export const INTRO_LENGTH = INTRO_NAME.length + INTRO_DETAIL.length;
const VISIT_KEY = 'portfolio-room-intro-v1';
const REPLAY_AFTER = 24 * 60 * 60 * 1000;
let revealedThisVisit = false;

export function initialIntroCount() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || revealedThisVisit) return INTRO_LENGTH;
    try {
        const saved = window.localStorage.getItem(VISIT_KEY);
        const age = Date.now() - Number(saved);
        if (saved !== null && age >= 0 && age < REPLAY_AFTER) return INTRO_LENGTH;
    } catch (_) { /* Private browsing/storage restrictions must not block the UI. */ }
    return 0;
}

export function completeIntroReveal() {
    revealedThisVisit = true;
    try { window.localStorage.setItem(VISIT_KEY, String(Date.now())); } catch (_) {}
}

/** Emits actual character counts, with a small pause between the two lines. */
export function startIntroReveal(update: (count: number) => void) {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let count = 0, stopped = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
        stopped = true;
        if (timeout !== undefined) clearTimeout(timeout);
        motion.removeEventListener('change', changedMotion);
    };
    const finish = () => { stop(); update(INTRO_LENGTH); };
    const changedMotion = () => { if (motion.matches) finish(); };
    // Record the visit immediately so a refresh/interruption never restarts it.
    completeIntroReveal();
    if (motion.matches) { update(INTRO_LENGTH); return stop; }
    motion.addEventListener('change', changedMotion);
    const next = () => {
        if (stopped) return;
        update(++count);
        if (count === INTRO_LENGTH) { stop(); return; }
        const delay = count === INTRO_NAME.length ? 160 : count < INTRO_NAME.length ? 40 : 26;
        timeout = setTimeout(next, delay);
    };
    timeout = setTimeout(next, 180);
    return stop;
}
