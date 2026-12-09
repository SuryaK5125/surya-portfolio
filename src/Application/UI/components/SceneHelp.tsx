import React, { useEffect, useRef, useState } from 'react';
import { photos } from '../../../desktop/content/photos';

/**
 * A spoiler's keyboard/touch route: the same action as clicking the thing
 * (handled by SceneSecrets, or the drawer focus). The panel closes so the
 * effect can be seen; the native click is passed on so sound may play.
 */
const Try: React.FC<{ id?: string; focus?: 'drawer' | 'lower-drawer'; label?: string; close: () => void }> = ({ id, focus, label = 'Try', close }) => (
    <button type="button" className="scene-help-try" onClick={event => {
        close();
        if (focus) document.dispatchEvent(new CustomEvent('requestSceneFocus', { detail: focus }));
        else document.dispatchEvent(new CustomEvent('sceneSecret', { detail: { id, input: event.nativeEvent } }));
    }}>{label}</button>
);

const SceneHelp: React.FC<{ available: boolean }> = ({ available }) => {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    useEffect(() => { if (!available) setOpen(false); }, [available]);
    const close = () => setOpen(false);
    useEffect(() => {
        if (!open) return;
        const dismiss = (event: PointerEvent) => {
            if (!(event.target as HTMLElement).closest?.('.scene-help, .scene-help-trigger')) setOpen(false);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            event.preventDefault(); event.stopImmediatePropagation(); setOpen(false); trigger.current?.focus();
        };
        document.addEventListener('pointerdown', dismiss);
        document.addEventListener('keydown', escape, true);
        return () => {
            document.removeEventListener('pointerdown', dismiss);
            document.removeEventListener('keydown', escape, true);
        };
    }, [open]);
    return <>
        <button type="button" ref={trigger} className="scene-help-trigger" aria-label="Scene help" aria-expanded={open}
            aria-controls="scene-help" onClick={() => setOpen(value => !value)}>?</button>
        {open && <section id="scene-help" className="scene-help" role="dialog" aria-label="Portfolio controls">
            <header><strong>Quick guide</strong><button type="button" aria-label="Close help" onClick={() => { setOpen(false); trigger.current?.focus(); }}>×</button></header>
            <dl>
                <dt>Explore</dt><dd>Free camera: drag to look around; scroll or pinch to zoom.</dd>
                <dt>Enter</dt><dd>Click/tap the laptop for the desktop, or the top drawer to open it.</dd>
                <dt>Return</dt><dd>Use Desk, Close drawer or Esc to leave a focused view. Free camera’s Exit camera returns to the scene.</dd>
                <dt>Weather</dt><dd>On the laptop, open Weather for morning, night or rain.</dd>
                <dt>Theme</dt><dd>On the laptop&rsquo;s desktop, click the little Steve above the clock to switch to a Minecraft look.</dd>
                <dt>Curiosities</dt>
                <dd>A few things here do more than they let on. The posters that light up under the pointer are a good place to start.</dd>
            </dl>
            <details className="scene-help-secrets">
                <summary>Curiosities (spoilers)</summary>
                <p className="scene-help-try-note">Each <b>Try</b> button does the same as the click, for keyboards and touch screens.</p>
                <ul>
                    <li>Click the <b>Resident Evil 4</b> poster. <Try id="resident-evil-4" close={close} /></li>
                    <li>Click the <b>Star Destroyer</b> poster, or rest the pointer on it, and watch the window. <Try id="star-destroyer" close={close} /></li>
                    <li>Click the <b>Ghost of Tsushima</b> poster and follow the wind. <Try id="gos-game" close={close} /></li>
                    <li>Click the <b>coffee mug</b>; double-click it to drink (and keep going). <Try id="mug" label="Puff" close={close} /> <Try id="mug-drink" label="Drink" close={close} /></li>
                    <li>Click the <b>Porsche 911</b> poster. <Try id="porsche-911" close={close} /></li>
                    <li>Click a <b>Japanese poster</b> for its season; click it again to go back (then try Ghost of Tsushima). <Try id="blue-orchid" label="Winter" close={close} /> <Try id="tsubaki" label="Spring" close={close} /></li>
                    <li>Double-click the <b>LEGO Porsche</b>. <Try id="porsche" close={close} /></li>
                    <li>Click the <b>moon lamp</b>; double-click it too. <Try id="lamp" label="Switch" close={close} /> <Try id="lamp-spin" label="Spin" close={close} /></li>
                    <li>Open the top drawer and tap the timer&rsquo;s round pads.</li>
                    <li>In the top drawer, pick up the <b>2x2</b> or <b>3x3</b>. <Try focus="drawer" label="Open" close={close} /></li>
                    <li>Open the lower drawer and double-click the <b>notepad</b>. <Try id="notepad" label="Fold" close={close} /></li>
                    {photos.length > 0 && <li>Open the lower drawer and pick up the <b>camera</b>. <Try focus="lower-drawer" label="Open" close={close} /></li>}
                </ul>
            </details>
        </section>}
    </>;
};
export default SceneHelp;
