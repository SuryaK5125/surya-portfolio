import * as THREE from 'three';
import { CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from '../Application';
import Camera, { CameraKey } from '../Camera/Camera';
import EventEmitter from '../Utils/EventEmitter';
import type Lighting from './Lighting';
import { ScreenFrame } from './ScreenFrame';
import { STATS_REPLY, STATS_REQUEST } from '../../desktop/rendererStats';

// CSS resolution of the desktop. The height follows the panel's aspect ratio,
// and the CSS plane is scaled to the panel's physical size (mm).
const SCREEN_CSS_WIDTH = 1600;

// Lift the screen layers off the lid's display surface to avoid z-fighting (mm)
const SURFACE_OFFSET = 0.35;
const LCD_OFFSET = 0.6;
const REFLECTION_WHITE = new THREE.Color(0xf5f3ed);

// Same-origin desktop app (src/desktop), emitted at public/desktop/index.html.
// Relative so it stays same-origin on localhost, a LAN IP or a subpath.
const DESKTOP_SRC = 'desktop/';

// Input events the desktop bridge (src/desktop/bridge.ts) may forward.
const BRIDGE_EVENT_TYPES = ['mousemove', 'mousedown', 'mouseup', 'keydown', 'keyup', 'portfolio-leave', STATS_REQUEST];
const MAX_KEY_LENGTH = 32;

type BridgeMessage = {
    type: string;
    clientX?: number;
    clientY?: number;
    key?: string;
};

const isValidKey = (key: unknown): key is string =>
    typeof key === 'string' && key.length <= MAX_KEY_LENGTH;

/**
 * Returns the message if it comes from an allowed sender and has an allowed
 * shape, otherwise null. Everything else is dropped, so other windows/frames
 * cannot replay arbitrary DOM events (e.g. UI event bus names) into the page.
 */
function validateBridgeMessage(
    event: MessageEvent,
    iframe: HTMLIFrameElement
): BridgeMessage | null {
    if (event.origin !== window.location.origin) return null;

    const data = event.data;
    if (!data || typeof data !== 'object' || typeof data.type !== 'string') {
        return null;
    }

    // 1. The desktop inside the screen iframe: whitelisted input events only.
    if (event.source !== null && event.source === iframe.contentWindow) {
        // indexOf rather than includes: tsconfig targets ES6 lib
        if (BRIDGE_EVENT_TYPES.indexOf(data.type) === -1) return null;

        if (data.type === 'keydown' || data.type === 'keyup') {
            return isValidKey(data.key) ? { type: data.type, key: data.key } : null;
        }

        if (data.type === 'mousemove') {
            return Number.isFinite(data.clientX) && Number.isFinite(data.clientY)
                ? { type: data.type, clientX: data.clientX, clientY: data.clientY }
                : null;
        }

        return { type: data.type };
    }

    return null;
}

const LCD_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// This translucent layer sits over the CSS desktop in the browser's compositing order.
const LCD_FRAGMENT = /* glsl */ `
uniform vec2 uPanelSize;
uniform vec3 uView;
uniform vec3 uWindow;
uniform vec3 uGlareColor;
uniform float uSunStrength;
uniform float uEffect;
varying vec2 vUv;

float softPatch(vec2 position) {
    return exp(-dot(position, position));
}

float dustSpeck(vec2 center, float radius, float footprint) {
    return (1.0 - smoothstep(radius * 0.45, radius, length(vUv - center)))
        * (1.0 - smoothstep(radius * 0.5, radius, footprint));
}

void main() {
    vec3 surface = vec3((vUv - 0.5) * uPanelSize, 0.0);
    vec3 view = normalize(uView - surface);
    vec3 lightDir = normalize(uWindow - surface);
    vec3 halfway = normalize(lightDir + view);

    // A broad matte reflection follows the window, with no sharp reflected image.
    vec2 slope = halfway.xy / max(halfway.z, 0.15);
    float reflection = softPatch(slope / vec2(0.38, 0.28))
        * smoothstep(0.0, 0.45, lightDir.z) * uSunStrength;

    // Modest cool wash from the sides and a darker, warmer response from below.
    float oblique = 1.0 - smoothstep(0.30, 0.97, view.z);
    float below = smoothstep(0.05, 0.65, -view.y);
    vec3 wash = mix(vec3(0.30, 0.38, 0.46), vec3(0.23, 0.19, 0.17), below);
    float washAlpha = 0.16 * oblique + 0.08 * below;
    float cornerLift = 0.014 * softPatch((vUv - vec2(0.89, 0.12)) / vec2(0.25, 0.32));
    float cornerShade = 0.015 * softPatch((vUv - vec2(0.16, 0.82)) / vec2(0.30, 0.36));

    // The neutral pixel seams disappear as soon as the raster can no longer resolve them.
    vec2 cells = vUv * vec2(1366.0, 768.0);
    vec2 cellWidth = fwidth(cells);
    float resolved = 1.0 - smoothstep(0.34, 0.72, max(cellWidth.x, cellWidth.y));
    vec2 cellEdge = abs(fract(cells) - 0.5);
    float seams = resolved * smoothstep(0.38, 0.49, max(cellEdge.x, cellEdge.y));

    vec2 smudge = vUv - vec2(0.87, 0.20);
    smudge.x += smudge.y * 0.55;
    float marks = 0.018 * softPatch(smudge / vec2(0.055, 0.10))
        + 0.009 * softPatch((vUv - vec2(0.15, 0.86)) / vec2(0.08, 0.048));
    vec2 uvWidth = fwidth(vUv);
    float footprint = max(uvWidth.x, uvWidth.y);
    marks += 0.012 * (dustSpeck(vec2(0.79, 0.13), 0.0018, footprint)
        + dustSpeck(vec2(0.12, 0.76), 0.0015, footprint)
        + dustSpeck(vec2(0.66, 0.87), 0.0016, footprint));

    vec2 edgeMM = min(vUv, 1.0 - vUv) * uPanelSize;
    float lip = 0.22 * (1.0 - smoothstep(0.0, 2.0, min(edgeMM.x, edgeMM.y)));
    float shade = lip + uEffect * (0.045 * oblique + 0.05 * below + cornerShade + 0.022 * seams);
    washAlpha *= uEffect;
    float glareAlpha = uEffect * (cornerLift + 0.155 * reflection + marks * (0.2 + reflection));

    float alpha = shade + washAlpha + glareAlpha;
    vec3 color = wash * washAlpha + uGlareColor * glareAlpha;
    gl_FragColor = vec4(color / max(alpha, 0.0001), alpha);
}
`;

/**
 * The laptop display: the same-origin desktop in a CSS3D iframe, placed
 * exactly on the model's "Screen" frame, with a WebGL occluder (so the
 * laptop correctly hides it) and a camera-dependent matte LCD finish.
 */
export default class MonitorScreen extends EventEmitter {
    application: Application;
    scene: THREE.Scene;
    cssScene: THREE.Scene;
    camera: Camera;
    frame: ScreenFrame;
    cssSize: { w: number; h: number };
    private iframe: HTMLIFrameElement;
    private screenContainer: HTMLDivElement;
    group: THREE.Group;
    prevInComputer = false;
    monitorActive = false;
    shouldLeaveMonitor: boolean;
    inComputer: boolean;
    mouseClickInProgress: boolean;
    private readonly inverseFrame = new THREE.Quaternion();
    private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    private readonly lcdUniforms = {
        uPanelSize: { value: new THREE.Vector2() },
        uView: { value: new THREE.Vector3() },
        uWindow: { value: new THREE.Vector3() },
        uGlareColor: { value: new THREE.Color() },
        uSunStrength: { value: 1 },
        uEffect: { value: 1 },
    };

    constructor(frame: ScreenFrame, private readonly lighting: Lighting) {
        super();
        this.application = new Application();
        this.scene = this.application.scene;
        this.cssScene = this.application.cssScene;
        this.camera = this.application.camera;
        this.frame = frame;
        this.inverseFrame.copy(frame.quaternion).invert();
        this.lcdUniforms.uPanelSize.value.set(frame.width, frame.height);
        this.lcdUniforms.uWindow.value.copy(lighting.window.position).sub(frame.position).applyQuaternion(this.inverseFrame);
        this.mouseClickInProgress = false;
        this.shouldLeaveMonitor = false;

        this.cssSize = {
            w: SCREEN_CSS_WIDTH,
            h: Math.round((SCREEN_CSS_WIDTH * frame.height) / frame.width),
        };

        // All screen layers live in the panel's own frame
        this.group = new THREE.Group();
        this.group.name = 'ScreenLayers';
        this.group.position.copy(frame.position);
        this.group.quaternion.copy(frame.quaternion);
        this.scene.add(this.group);

        this.initializeScreenEvents();
        this.initializeExitControls();
        this.createIframe();
        this.createLCD();

        this.camera.setScreenFrame(frame);
        // Reuse the same iframe (and its state) in a readable phone viewport.
        // Moving a live iframe between parents reloads it in many browsers, so
        // promote its CSS3D wrapper with CSS instead of reparenting the frame.
        const updateSurface = () => this.updateMobileSurface();
        document.addEventListener('enterMonitor', updateSurface);
        document.addEventListener('leftMonitor', updateSurface);
        window.addEventListener('resize', updateSurface);
        window.visualViewport?.addEventListener('resize', updateSurface);
    }

    initializeScreenEvents() {
        document.addEventListener(
            'mousemove',
            (event) => {
                // @ts-ignore
                const id = event.target.id;
                if (id === 'computer-screen') {
                    // @ts-ignore
                    event.inComputer = true;
                }

                // @ts-ignore
                this.inComputer = event.inComputer;

                // Pointer position only: the zoomed-in screen is never left by
                // moving off it (or by finishing a drag outside it). Entering and
                // leaving both need a click; see mousedown.
                this.application.mouse.trigger('mousemove', [event]);

                this.prevInComputer = this.inComputer;
            },
            false
        );
        document.addEventListener(
            'mousedown',
            (event) => {
                // @ts-ignore
                this.inComputer = event.inComputer;
                const isScreen = this.inComputer || (event.target as HTMLElement).id === 'computer-screen';
                // A click anywhere outside the screen (not on the overlay UI, which has
                // its own Back control) steps back to the desk.
                const target = event.target as HTMLElement;
                const onOverlay = !!(target && target.closest && target.closest('#ui, #ui-interactive, #drawer-controls, #cubing-records'));
                if (this.monitorActive && !isScreen && !onOverlay) {
                    this.leaveMonitor();
                    this.application.mouse.trigger('mousedown', [event]);
                    this.mouseClickInProgress = true;
                    this.prevInComputer = this.inComputer;
                    return;
                }
                const key = this.camera.targetKeyframe || this.camera.currentKeyframe;
                // Drawer focus is a scene view too. Allow an explicit screen click
                // during its opening glide, while retaining the intro/Free Camera locks.
                const ready = !this.camera.targetKeyframe || [CameraKey.DRAWER, CameraKey.LOWER_DRAWER].includes(this.camera.targetKeyframe);
                if (isScreen && !this.monitorActive && !this.camera.freeCam && !this.camera.introPlaying && ready &&
                    (key === CameraKey.DESK || key === CameraKey.IDLE || key === CameraKey.DRAWER || key === CameraKey.LOWER_DRAWER)) {
                    const drawer = this.application.world?.deskAndChair?.drawer;
                    if (drawer?.open) drawer.setOpen(false, event, false);
                    if (drawer?.lowerOpen) drawer.setLowerOpen(false, event, false);
                    this.monitorActive = true;
                    this.camera.trigger('enterMonitor');
                }
                this.application.mouse.trigger('mousedown', [event]);

                this.mouseClickInProgress = true;
                this.prevInComputer = this.inComputer;
            },
            false
        );
        document.addEventListener(
            'mouseup',
            (event) => {
                // @ts-ignore
                this.inComputer = event.inComputer;
                this.application.mouse.trigger('mouseup', [event]);

                this.mouseClickInProgress = false;
                this.prevInComputer = this.inComputer;
            },
            false
        );
    }

    /** Steps back from the screen to the desk view (no-op when not zoomed in). */
    leaveMonitor() {
        if (!this.monitorActive) return;
        this.monitorActive = false;
        this.shouldLeaveMonitor = false;
        this.camera.trigger('leftMonitor');
    }

    /**
     * Explicit ways back besides moving the pointer off the screen, which
     * touch screens can't do: the overlay's Back button (a UI event bus
     * message) and Escape pressed outside the desktop. Escape inside the
     * desktop belongs to its apps; those keys arrive as forwarded
     * CustomEvents flagged inComputer and are ignored here.
     */
    initializeExitControls() {
        document.addEventListener('requestLeaveMonitor', () => this.leaveMonitor());
        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            if ((event as KeyboardEvent & { inComputer?: boolean }).inComputer) return;
            this.leaveMonitor();
        });
    }

    /**
     * Re-dispatches validated postMessage input as bubbling events on the
     * iframe element (flagged inComputer), remapping pointer coordinates from
     * the desktop's viewport to the page.
     */
    initializeMessageBridge(iframe: HTMLIFrameElement) {
        let lastStatsRequest = -Infinity;
        window.addEventListener('message', (event) => {
            const message = validateBridgeMessage(event, iframe);
            if (!message) return;
            // Escape inside the desktop with nothing left for it to close
            if (message.type === 'portfolio-leave') { this.leaveMonitor(); return; }
            if (message.type === STATS_REQUEST) {
                const now = performance.now();
                if (now - lastStatsRequest < 500) return;
                lastStatsRequest = now;
                iframe.contentWindow?.postMessage({ type: STATS_REPLY, stats: this.application.renderer.readStats() }, event.origin);
                return;
            }

            const evt = new CustomEvent(message.type, {
                bubbles: true,
                cancelable: false,
            });

            // @ts-ignore
            evt.inComputer = true;
            if (message.type === 'mousemove') {
                const { top, left, width, height } =
                    iframe.getBoundingClientRect();
                const widthRatio = width / iframe.clientWidth;
                const heightRatio = height / iframe.clientHeight;

                // @ts-ignore
                evt.clientX = Math.round(
                    (message.clientX as number) * widthRatio + left
                );
                // @ts-ignore
                evt.clientY = Math.round(
                    (message.clientY as number) * heightRatio + top
                );
            } else if (message.type === 'keydown' || message.type === 'keyup') {
                // @ts-ignore
                evt.key = message.key;
            }

            iframe.dispatchEvent(evt);
        });
    }

    /**
     * Creates the desktop iframe and places it on the screen frame.
     */
    createIframe() {
        const { w, h } = this.cssSize;

        const container = document.createElement('div');
        this.screenContainer = container;
        container.className = 'laptop-desktop-surface';
        container.style.width = w + 'px';
        container.style.height = h + 'px';
        container.style.background = '#000';

        const iframe = document.createElement('iframe');
        this.iframe = iframe;

        // Bubble validated desktop input events into the main application, so
        // we can affect the camera. Registered once; sound uses a separate semantic channel.
        this.initializeMessageBridge(iframe);

        iframe.src = DESKTOP_SRC;
        iframe.style.width = w + 'px';
        iframe.style.height = h + 'px';
        iframe.style.boxSizing = 'border-box';
        iframe.style.border = '0';
        iframe.style.display = 'block';
        iframe.id = 'computer-screen';
        iframe.title = 'Desktop';

        container.appendChild(iframe);
        this.createCssPlane(container);
    }

    /**
     * Places the element on the screen frame (scaled from CSS px to mm) and
     * adds a matching WebGL plane that "punches through" the canvas, so the
     * laptop geometry in front of the screen correctly occludes it.
     */
    createCssPlane(element: HTMLElement) {
        this.group.updateMatrixWorld(true);

        const object = new CSS3DObject(element);
        object.position.copy(
            this.group.localToWorld(new THREE.Vector3(0, 0, SURFACE_OFFSET))
        );
        object.quaternion.copy(this.frame.quaternion);
        object.scale.setScalar(this.frame.width / this.cssSize.w);
        this.cssScene.add(object);

        // NoBlending writes transparent black, revealing the CSS layer below
        const occluder = new THREE.Mesh(
            new THREE.PlaneGeometry(this.frame.width, this.frame.height),
            new THREE.MeshBasicMaterial({
                color: 0x000000,
                transparent: true,
                opacity: 0,
                blending: THREE.NoBlending,
                fog: false,
            })
        );
        occluder.name = 'ScreenOccluder';
        // Clear the canvas over the iframe before drawing the LCD finish.
        occluder.renderOrder = 1;
        occluder.position.z = SURFACE_OFFSET;
        this.group.add(occluder);
    }

    private createLCD() {
        const panel = new THREE.Mesh(
            new THREE.PlaneGeometry(this.frame.width, this.frame.height),
            new THREE.ShaderMaterial({
                vertexShader: LCD_VERTEX,
                fragmentShader: LCD_FRAGMENT,
                uniforms: this.lcdUniforms,
                extensions: { derivatives: true },
                transparent: true,
                depthWrite: false,
            })
        );
        panel.name = 'ScreenLCDFinish';
        panel.renderOrder = 2;
        panel.position.z = LCD_OFFSET;
        panel.raycast = () => {};
        this.group.add(panel);
    }

    private updateMobileSurface() {
        const active = this.monitorActive && window.matchMedia('(max-width: 700px), (max-height: 500px) and (pointer: coarse)').matches;
        document.body.style.setProperty('--mobile-viewport-height', `${window.visualViewport?.height || window.innerHeight}px`);
        document.body.classList.toggle('mobile-desktop-active', active);
        this.screenContainer.classList.toggle('is-mobile-desktop', active);
        this.iframe.style.width = active ? '100%' : this.cssSize.w + 'px';
        this.iframe.style.height = active ? '100%' : this.cssSize.h + 'px';
    }

    update() {
        const { uView, uGlareColor, uSunStrength, uEffect } = this.lcdUniforms;
        uView.value.copy(this.camera.instance.position).sub(this.frame.position).applyQuaternion(this.inverseFrame);
        uGlareColor.value.copy(this.lighting.key.color).lerp(REFLECTION_WHITE, 0.62);
        uSunStrength.value = this.lighting.sunStrength;

        const target = this.monitorActive ? 0.045 : 1;
        const seconds = Math.min(this.application.time.delta, 50) / 1000;
        uEffect.value = this.reducedMotion.matches
            ? target
            : THREE.MathUtils.damp(uEffect.value, target, 6, seconds);
    }
}
