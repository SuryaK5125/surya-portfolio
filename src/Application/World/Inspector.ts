import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { prefersReducedMotion } from '../Utils/motion';
import { CameraKey } from '../Camera/Camera';

/**
 * Picking a thing up out of a drawer, video-game style: it lifts out, comes
 * up in front of the camera in a pose of its own and can be turned by
 * dragging. A row of black Courier buttons underneath gives its actions and
 * "Put back"; Esc puts it back too. Put back flies it home to exactly where it
 * was taken from (its own state, say a scrambled cube, is left to it).
 *
 * One thing at a time. The drawer view stays where it is underneath.
 */

export type InspectAction = { label: string | (() => string); run: () => void; disabled?: () => boolean };
export type Inspectable = {
    object: THREE.Object3D;
    /** Size across (mm): sets how close it comes. */
    size: number;
    /** Its pose facing the camera, in camera space. */
    pose: THREE.Quaternion;
    /** Where its centre is in its own frame (it turns about this point). */
    centre?: THREE.Vector3;
    actions: InspectAction[];
    /** A line shown above it, if any (say a scramble). */
    caption?: () => string;
    onPick?: () => void;
    onReturn?: () => void;
    /** A click (not a drag) on the held thing, at a point in its own frame. */
    onTap?: (local: THREE.Vector3) => void;
    /** Whether a point in its own frame is something to click (shows the hand). */
    tappable?: (local: THREE.Vector3 | null) => boolean;
};

const FLY = 0.85; // seconds
const LIFT = 0.75; // of its size: how far it rises straight out of (or into) the drawer
const FILL = 0.42; // of the view's height

export default class Inspector {
    application: Application;
    held: Inspectable | null = null;
    private home = { parent: null as THREE.Object3D | null, position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), scale: new THREE.Vector3() };
    private from = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
    private to = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
    private spin = new THREE.Quaternion();
    private curve = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
    private startedAt = -1;
    private returning = false;
    private bar: HTMLDivElement;
    private captionLine: HTMLParagraphElement;
    private buttons: HTMLDivElement;
    private drag: { x: number; y: number } | null = null;
    /** Where the held thing's centre sits in front of the camera: it turns about this. */
    private pivot = new THREE.Vector3();
    /** Picks up next, once the current thing is home. */
    private queued: (() => void) | null = null;
    /** How far the pointer travelled in the current press (a drag is not a click). */
    private travelled = 0;
    private dragged = false;
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private ownsCursor = false;

    constructor() {
        this.application = new Application();
        this.bar = document.createElement('div');
        this.bar.className = 'scene-inspect';
        this.bar.hidden = true;
        this.captionLine = document.createElement('p');
        this.captionLine.className = 'scene-inspect-caption';
        this.captionLine.setAttribute('aria-live', 'polite');
        this.buttons = document.createElement('div');
        this.buttons.className = 'scene-inspect-actions';
        this.buttons.setAttribute('role', 'group');
        this.bar.append(this.captionLine, this.buttons);
        document.body.appendChild(this.bar);

        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || !this.held || this.returning) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            this.putBack();
        }, true);
        // Drag to turn it (capture: before the drawer and room handlers)
        document.addEventListener('mousedown', this.onDown, true);
        document.addEventListener('mousemove', this.onMove, true);
        document.addEventListener('mouseup', event => {
            if (this.drag) {
                this.dragged = this.travelled > 4;
                // A press that did not turn it is a tap on it
                if (!this.dragged) this.tap(event);
                else this.render();
            }
            this.drag = null;
        }, true);
        UIEventBus.on('enterMonitor', () => { if (this.held) this.putBack(true); });
    }

    get busy() { return !!this.held; }

    private onDown = (event: MouseEvent) => {
        if (!this.held || this.returning || this.startedAt !== -1 || event.button !== 0) return;
        if ((event.target as HTMLElement).closest?.('.scene-inspect, #drawer-controls, #ui button')) return;
        this.drag = { x: event.clientX, y: event.clientY };
        this.travelled = 0;
        this.dragged = false;
        event.preventDefault();
        event.stopImmediatePropagation();
    };

    /** The point on the held thing under the pointer, in its own frame. */
    private localHit(event: MouseEvent) {
        const item = this.held;
        if (!item) return null;
        this.pointer.set(event.clientX / window.innerWidth * 2 - 1, 1 - event.clientY / window.innerHeight * 2);
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        const hit = this.raycaster.intersectObject(item.object, true)[0];
        return hit ? item.object.worldToLocal(hit.point.clone()) : null;
    }

    private tap(event: MouseEvent) {
        const item = this.held;
        if (!item?.onTap || this.returning) return;
        const local = this.localHit(event);
        if (local) {
            item.onTap(local);
            this.render();
        }
    }

    private setCursor(on: boolean) {
        if (on && !this.ownsCursor) { document.body.style.cursor = 'pointer'; this.ownsCursor = true; }
        else if (!on && this.ownsCursor) { document.body.style.cursor = ''; this.ownsCursor = false; }
    }

    private onMove = (event: MouseEvent) => {
        if (!this.drag && this.held && !this.returning && this.startedAt === -1 && this.held.tappable) {
            const local = this.localHit(event);
            this.setCursor(this.held.tappable(local));
        }
        if (!this.drag || !this.held) return;
        const dx = event.clientX - this.drag.x, dy = event.clientY - this.drag.y;
        this.travelled += Math.hypot(dx, dy);
        this.drag = { x: event.clientX, y: event.clientY };
        const camera = this.application.camera.instance;
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        const turn = new THREE.Quaternion().setFromAxisAngle(up, dx * 0.01)
            .multiply(new THREE.Quaternion().setFromAxisAngle(right, dy * 0.01));
        const { object } = this.held;
        object.quaternion.premultiply(turn);
        this.to.quaternion.copy(object.quaternion);
        // Turn about its own centre, so it never swings out of view
        object.position.copy(this.pivot).sub(this.centreOffset(this.held, object.quaternion));
        this.to.position.copy(object.position);
        event.stopImmediatePropagation();
    };

    /** The held thing's centre, from its origin, in world terms for a given turn. */
    private centreOffset(item: Inspectable, quaternion: THREE.Quaternion) {
        return (item.centre || new THREE.Vector3()).clone().multiply(this.home.scale).applyQuaternion(quaternion);
    }

    /**
     * Brings the held thing back square to you (its pose as picked up), or
     * frames part of it instead: `size` sets how close, `centre` (in its own
     * frame) what sits in the middle.
     */
    frame(size?: number, centre?: THREE.Vector3) {
        const item = this.held;
        if (!item || this.returning) return;
        if (size) item.size = size;
        if (centre) item.centre = centre.clone();
        this.from.position.copy(item.object.position);
        this.from.quaternion.copy(item.object.quaternion);
        this.target(item);
        this.path(this.from.position, this.from.position, this.to.position, this.to.position);
        this.startedAt = this.application.time.elapsed / 1000;
    }

    /** Where it is heading (or resting): its pose once any move lands. */
    get goal() { return this.to.quaternion; }

    /** Mid-move (flying in, framing, or going home). */
    get moving() { return this.startedAt !== -1; }

    /** Its current place, pose and framing, to come back to later. */
    snapshot() {
        const item = this.held as Inspectable;
        return {
            position: item.object.position.clone(), quaternion: item.object.quaternion.clone(),
            size: item.size, centre: (item.centre || new THREE.Vector3()).clone(), pivot: this.pivot.clone(),
        };
    }

    /** Glides back to a snapshot. */
    restore(state: ReturnType<Inspector['snapshot']>) {
        const item = this.held;
        if (!item || this.returning) return;
        item.size = state.size;
        item.centre = state.centre.clone();
        this.pivot.copy(state.pivot);
        this.from.position.copy(item.object.position);
        this.from.quaternion.copy(item.object.quaternion);
        this.to.position.copy(state.position);
        this.to.quaternion.copy(state.quaternion);
        this.path(this.from.position, this.from.position, this.to.position, this.to.position);
        this.startedAt = this.application.time.elapsed / 1000;
    }

    /** Puts the held thing back, then picks up the next one. */
    swap(next: () => void) {
        if (!this.held) { next(); return; }
        this.queued = next;
        this.putBack();
    }

    /** True once, right after a press that turned the held thing (so its click is ignored). */
    consumeDrag() {
        const dragged = this.dragged;
        this.dragged = false;
        return dragged;
    }

    /** Is this mesh part of the held thing? */
    holds(object: THREE.Object3D) {
        for (let p: THREE.Object3D | null = object; p; p = p.parent) if (p === this.held?.object) return true;
        return false;
    }

    /** Picks a thing up and shows its actions. */
    pick(item: Inspectable) {
        if (this.held) return false;
        const { object } = item;
        this.held = item;
        this.returning = false;
        this.home.parent = object.parent;
        this.home.position.copy(object.position);
        this.home.quaternion.copy(object.quaternion);
        this.home.scale.copy(object.scale);
        // Out of the drawer into the room, keeping where it is in the world
        this.application.scene.attach(object);
        this.from.position.copy(object.position);
        this.from.quaternion.copy(object.quaternion);
        this.target(item);
        // Straight up out of the drawer first, then across to you
        this.path(this.from.position, this.from.position.clone().setY(this.from.position.y + item.size * LIFT), this.to.position, this.to.position);
        this.startedAt = this.application.time.elapsed / 1000;
        item.onPick?.();
        this.render();
        this.bar.hidden = false;
        document.body.classList.add('scene-inspecting');
        return true;
    }

    /** In front of the camera, its centre on the view axis, filling a share of the view. */
    private target(item: Inspectable) {
        const camera = this.application.camera.instance;
        camera.updateMatrixWorld();
        const distance = item.size / (FILL * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
        this.to.quaternion.copy(camera.quaternion).multiply(item.pose);
        // A little above the middle: the buttons sit underneath it
        this.pivot.copy(camera.position).addScaledVector(forward, distance).addScaledVector(up, item.size * 0.12);
        this.to.position.copy(this.pivot).sub(this.centreOffset(item, this.to.quaternion));
    }

    putBack(instant = false) {
        const item = this.held;
        if (!item || this.returning) return;
        this.returning = true;
        this.drag = null;
        this.bar.hidden = true;
        document.body.classList.remove('scene-inspecting');
        this.setCursor(false);
        this.from.position.copy(item.object.position);
        this.from.quaternion.copy(item.object.quaternion);
        this.homeInWorld();
        // Across to above its place, then straight down into it
        this.path(this.from.position, this.from.position, this.to.position.clone().setY(this.to.position.y + item.size * LIFT), this.to.position);
        this.startedAt = instant ? -FLY * 10 : this.application.time.elapsed / 1000;
    }

    /** Its place in the drawer, in world terms (the drawer may be moving). */
    private homeInWorld() {
        const item = this.held;
        if (!item) return;
        const parent = this.home.parent;
        parent?.updateMatrixWorld();
        const world = new THREE.Matrix4().compose(this.home.position, this.home.quaternion, this.home.scale);
        if (parent) world.premultiply(parent.matrixWorld);
        world.decompose(this.to.position, this.to.quaternion, new THREE.Vector3());
    }

    private path(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) {
        this.curve.v0.copy(a); this.curve.v1.copy(b); this.curve.v2.copy(c); this.curve.v3.copy(d);
    }

    /** Redraws the buttons and caption (after a state change). */
    render() {
        const item = this.held;
        if (!item) return;
        this.captionLine.textContent = item.caption?.() || '';
        this.captionLine.hidden = !this.captionLine.textContent;
        this.buttons.replaceChildren(...item.actions.map(action => {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = typeof action.label === 'function' ? action.label() : action.label;
            button.disabled = !!action.disabled?.();
            button.addEventListener('click', event => {
                event.stopPropagation();
                action.run();
                this.render();
            });
            return button;
        }), (() => {
            const back = document.createElement('button');
            back.type = 'button';
            back.textContent = 'Put back in drawer';
            back.addEventListener('click', event => { event.stopPropagation(); this.putBack(); });
            return back;
        })());
    }

    update() {
        const item = this.held;
        if (!item) return;
        // Leaving the drawer view (closing it, the desk, free camera, the laptop) puts it back
        if (!this.returning) {
            const camera = this.application.camera;
            const key = camera.targetKeyframe || camera.currentKeyframe;
            if (camera.freeCam || (key !== CameraKey.DRAWER && key !== CameraKey.LOWER_DRAWER)) this.putBack();
        }
        if (this.startedAt === -1) return;
        if (this.returning) {
            // Follow the drawer if it is sliding shut
            this.homeInWorld();
            this.curve.v3.copy(this.to.position);
            this.curve.v2.copy(this.to.position).setY(this.to.position.y + item.size * LIFT);
        }
        const now = this.application.time.elapsed / 1000;
        const raw = prefersReducedMotion() ? 1 : Math.min(1, (now - this.startedAt) / FLY);
        const t = raw * raw * (3 - 2 * raw);
        const { object } = item;
        this.curve.getPoint(t, object.position);
        // Turns only once it is clear of the drawer (and is level again before it drops back in)
        const turn = this.returning ? THREE.MathUtils.smoothstep(t, 0.05, 0.7) : THREE.MathUtils.smoothstep(t, 0.25, 0.95);
        this.spin.slerpQuaternions(this.from.quaternion, this.to.quaternion, turn);
        object.quaternion.copy(this.spin);
        if (raw < 1) return;
        if (this.returning) {
            this.home.parent?.add(object);
            object.position.copy(this.home.position);
            object.quaternion.copy(this.home.quaternion);
            object.scale.copy(this.home.scale);
            this.held = null;
            this.returning = false;
            item.onReturn?.();
            this.startedAt = -1;
            const next = this.queued;
            this.queued = null;
            next?.();
            return;
        }
        this.startedAt = -1;
        this.render();
    }
}
