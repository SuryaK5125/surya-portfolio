/**
 * A quiet one-line message over the room, used by the scene's easter eggs.
 * One at a time; a new message replaces the current one. Announced politely
 * to screen readers. Styling lives in design-pass.css (.scene-secret).
 */
let element: HTMLParagraphElement | null = null;
let hideTimer: number | undefined;
let removeTimer: number | undefined;

export function showSceneToast(text: string, duration = 3600) {
    const host = document.getElementById('ui') || document.body;
    if (!element) {
        element = document.createElement('p');
        element.className = 'scene-secret';
        element.setAttribute('role', 'status');
        element.setAttribute('aria-live', 'polite');
    }
    if (!element.isConnected) host.appendChild(element);
    window.clearTimeout(hideTimer);
    window.clearTimeout(removeTimer);
    element.textContent = text;
    // Next frame, so the fade-in transition runs from the hidden state
    element.classList.remove('is-visible');
    void element.offsetWidth;
    element.classList.add('is-visible');
    hideTimer = window.setTimeout(() => {
        element?.classList.remove('is-visible');
        removeTimer = window.setTimeout(() => element?.remove(), 700);
    }, duration);
}
