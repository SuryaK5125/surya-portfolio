import React from 'react';
import FreeCamToggle from './FreeCamToggle';
import MuteToggle from './MuteToggle';

/** Scene-only introduction and utilities, independent of the desktop apps. */
const InfoOverlay: React.FC<{ visible: boolean; controlsVisible: boolean }> = ({ visible, controlsVisible }) => (
    <>
        <aside className="scene-introduction" aria-label="About Surya Kalimuthu" aria-hidden={!visible}>
            <p className="scene-introduction-name">Surya Kalimuthu</p>
            <p className="scene-introduction-detail">IT undergraduate · NIT Kurukshetra</p>
        </aside>
        <nav className="scene-utilities" aria-label="Scene controls" aria-hidden={!controlsVisible}>
            <MuteToggle /><FreeCamToggle />
        </nav>
    </>
);

export default InfoOverlay;
