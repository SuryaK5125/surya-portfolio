import React from 'react';
import ReactDOM from 'react-dom';
import Desktop from './Desktop';
import { startBridge } from './bridge';
import './desktop.css';
import './aero.css';
import './minecraft.css';

startBridge();

/**
 * "Who Am I?" opens the About page (/about/) in a frame. Once the room has
 * settled and the browser is idle, fetch that page and hint its scripts and
 * styles into the cache, so the first open doesn't wait on the network.
 */
function prefetchAbout() {
    const base = new URL('../about/', window.location.href);
    fetch(base.href)
        .then(response => (response.ok ? response.text() : ''))
        .then(html => {
            if (!html) return;
            const page = new DOMParser().parseFromString(html, 'text/html');
            page.querySelectorAll('script[src], link[rel="stylesheet"][href]').forEach(element => {
                const link = document.createElement('link');
                link.rel = 'prefetch';
                link.href = new URL(element.getAttribute('src') || element.getAttribute('href') || '', base).href;
                document.head.appendChild(link);
            });
        })
        .catch(() => { /* it loads on open instead */ });
}
const idle = (window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
window.setTimeout(() => (idle ? idle(prefetchAbout, { timeout: 4000 }) : prefetchAbout()), 9000);

ReactDOM.render(<Desktop />, document.getElementById('desktop-root'));
