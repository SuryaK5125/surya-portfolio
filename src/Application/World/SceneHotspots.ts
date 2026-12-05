import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { ScreenFrame } from './ScreenFrame';

/**
 * Discoverable objects: a small breathing marker over the laptop lid and the
 * drawer handles, projected from the 3D scene each frame. Real buttons (keyboard
 * and screen reader reachable), placed in #ui so the camera treats clicks on
 * them as interface, not as scene picks. They open the same views as clicking
 * the objects themselves.
 */

type SpotId = 'laptop' | 'drawer' | 'lower-drawer';
type Spot = {
    id: SpotId;
    element: HTMLButtonElement;
    anchor: () => THREE.Vector3;
    x: number;
    y: number;
};

export default class SceneHotspots {
    application: Application;
    container: HTMLDivElement;
    spots: Spot[] = [];
    private state = { intro: false, monitor: false, drawer: false, free: false };
    private projected = new THREE.Vector3();

    constructor(frame: ScreenFrame, drawerFront: THREE.Object3D, lowerHandle: THREE.Object3D) {
        this.application = new Application();

        this.container = document.createElement('div');
        this.container.className = 'scene-hotspots';
        this.container.setAttribute('role', 'group');
        this.container.setAttribute('aria-label', 'Things on the desk');
        (document.getElementById('ui') || document.body).appendChild(this.container);

        // On the display itself, in the plain upper-right area of the wallpaper
        // (clear of the icons, the logo and the name text), lifted 1.5 mm off the
        // glass. Built from the screen's own axes, so it tracks the lid exactly.
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(frame.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(frame.quaternion);
        const onScreen = frame.position.clone()
            .addScaledVector(right, frame.width * 0.34)
            .addScaledVector(up, frame.height * 0.29)
            .addScaledVector(frame.normal, 1.5);
        const drawerBox = new THREE.Box3();
        const drawerAnchor = new THREE.Vector3();

        this.add('laptop', 'Open the laptop', 'Desktop, projects, resume', () => onScreen);
        const atFront = (front: THREE.Object3D) => () => {
            drawerBox.setFromObject(front);
            return drawerBox.getCenter(drawerAnchor).setZ(drawerBox.max.z + 6);
        };
        this.add('drawer', 'Top drawer', '', atFront(drawerFront));
        this.add('lower-drawer', 'Lower drawer', '', atFront(lowerHandle));

        UIEventBus.on('introDone', () => { this.state.intro = true; this.refresh(); });
        UIEventBus.on('enterMonitor', () => { this.state.monitor = true; this.refresh(); });
        UIEventBus.on('leftMonitor', () => { this.state.monitor = false; this.refresh(); });
        UIEventBus.on('drawerFocusChange', (focused: boolean) => { this.state.drawer = focused; this.refresh(); });
        UIEventBus.on('freeCamToggle', (on: boolean) => { this.state.free = on; this.refresh(); });
    }

    private add(id: SpotId, label: string, detail: string, anchor: () => THREE.Vector3) {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = `scene-hotspot scene-hotspot--${id}`;
        element.setAttribute('aria-label', detail ? `${label}: ${detail}` : label);
        element.innerHTML = `<span class="scene-hotspot-dot" aria-hidden="true"></span>`
            + `<span class="scene-hotspot-label" aria-hidden="true"><strong>${label}</strong>${detail ? `<em>${detail}</em>` : ''}</span>`;
        element.addEventListener('click', () => UIEventBus.dispatch('requestSceneFocus', id));
        this.container.appendChild(element);
        this.spots.push({ id, element, anchor, x: -1, y: -1 });
    }

    private refresh() {
        const { intro, monitor, drawer, free } = this.state;
        const visible = intro && !monitor && !free;
        this.container.classList.toggle('is-visible', visible);
        this.container.setAttribute('aria-hidden', String(!visible));
        this.container.toggleAttribute('inert', !visible);
        for (const spot of this.spots) {
            const hidden = !visible || (spot.id !== 'laptop' && drawer);
            spot.element.classList.toggle('is-hidden', hidden);
            spot.element.tabIndex = hidden ? -1 : 0;
        }
        document.body.classList.toggle('scene-in-monitor', monitor);
    }

    update() {
        if (!this.state.intro) return;
        const { width, height } = this.application.sizes;
        const camera = this.application.camera.instance;
        for (const spot of this.spots) {
            this.projected.copy(spot.anchor()).project(camera);
            const behind = this.projected.z > 1;
            // Kept inside a safe margin, so a marker never hangs off the screen edge
            const x = Math.round(THREE.MathUtils.clamp((this.projected.x * 0.5 + 0.5) * width, 26, width - 26) * 2) / 2;
            const y = Math.round(THREE.MathUtils.clamp((-this.projected.y * 0.5 + 0.5) * height, 26, height - 26) * 2) / 2;
            spot.element.classList.toggle('is-offscreen', behind);
            // Near the right edge the label opens to the left, so it never runs off screen
            spot.element.classList.toggle('is-flipped', x > width - 210);
            if (x === spot.x && y === spot.y) continue;
            spot.x = x; spot.y = y;
            spot.element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
    }
}
