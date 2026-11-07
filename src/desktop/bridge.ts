/**
 * Input bridge: forwards pointer and key events from the desktop document to
 * the 3D scene in the parent window, so the camera and the click/key sounds
 * react while the cursor is on the in-scene screen.
 *
 * Message shape: { type, clientX?, clientY?, key? } — validated by the
 * parent's listener in World/MonitorScreen.ts.
 */

const POINTER_EVENTS = ['mousemove', 'mousedown', 'mouseup'] as const;
const KEY_EVENTS = ['keydown', 'keyup'] as const;

export function startBridge() {
    // Opened standalone (not framed): nothing to forward to.
    if (window.parent === window) return;

    // The desktop is served from the same origin as the scene, so never
    // broadcast to '*'.
    const targetOrigin = window.location.origin;
    const send = (message: object) =>
        window.parent.postMessage(message, targetOrigin);

    for (const type of POINTER_EVENTS) {
        document.addEventListener(type, (event: MouseEvent) => {
            send({ type, clientX: event.clientX, clientY: event.clientY });
        });
    }

    for (const type of KEY_EVENTS) {
        document.addEventListener(type, (event: KeyboardEvent) => {
            send({ type, key: event.key });
        });
    }
}
