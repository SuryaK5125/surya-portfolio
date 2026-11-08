import React from 'react';

const KEYS = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'];

/** Notification balloon pointing at the system tray (clock). */
const HintBalloon: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <div className="dsk-balloon" role="status" aria-live="polite">
        <button
            type="button"
            className="dsk-balloon-close"
            aria-label="Dismiss hint"
            title="Dismiss"
            tabIndex={-1}
            onClick={onClose}
        >
            ×
        </button>
        <strong className="dsk-balloon-title">
            <span aria-hidden="true">⛏️</span> Psst... not everything here is on the surface.
        </strong>
        <p>
            Press{' '}
            <span className="dsk-keys" aria-label="Up, Up, Down, Down, Left, Right, Left, Right, B, A">
                {KEYS.map((key, i) => (
                    <kbd key={i}>{key}</kbd>
                ))}
            </span>{' '}
            to unlock it.
        </p>
        <small>On your keyboard, one key after another, while the desktop is focused (not inside an app or text box).</small>
    </div>
);

export default HintBalloon;
