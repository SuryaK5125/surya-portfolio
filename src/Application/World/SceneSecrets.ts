import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { showSceneToast } from '../UI/SceneToast';
import { prefersReducedMotion } from '../Utils/motion';
import Seasons from './Seasons';
import { GLOBE_LAYER } from './MoonLamp';
import { createPosterGlow } from './PosterGlow';
import { CAMERA } from './SceneLayout';

/**
 * Small things in the room, listed (behind a spoiler toggle) in the scene's
 * ? panel:
 *
 * - Six posters answer the pointer from any camera mode or angle (objects in
 *   front of them block it): they lift off the wall, grow a little and
 *   brighten, so it reads even in full sun.
 * - Resident Evil 4: click it to save your progress at the typewriter.
 * - Star Destroyer: click it, or rest the pointer on it for a moment, and one
 *   passes slowly outside the window; its shadow crosses the room.
 * - Ghost of Tsushima: click it and a gust carries leaves across the sunbeam.
 * - The two Japanese posters: each toggles the season it portrays.
 * - The coffee mug: click it for a puff of steam; double-click to drink a
 *   third, and on an empty mug to brew a fresh one.
 * - The 911 poster: click it and it rolls up on a hidden kyber crystal.
 * - The moon lamp: click to switch it on or off; double-click to spin it.
 * - The cables: they sway when the pointer passes over them.
 * - The LEGO Porsche: double-click to switch its headlights on or off.
 * - In the drawers: the camera and the 2x2 and 3x3 can be picked up
 *   (see Inspector, CameraGallery and DrawerCubes).
 * - Keyboard and touch: the ? panel's spoiler list has a Try button for each
 *   (a `sceneSecret` event, handled in onSecret); a quick second tap counts
 *   as a double-click on touch screens.
 *
 * - When the room opens, the six posters glow round their edges for about
 *   three seconds, left to right, so visitors see that they can be clicked.
 *
 * Pointer work, at most every 80 ms: a cheap test of the ray against the
 * prints, the mug, the niche, the cables and the props' bounding boxes; the
 * full-scene occlusion raycast runs only when one of them is under the
 * pointer. Nothing is stored between visits.
 */

const ZOOM = 1.045; // grows towards the viewer
const LIFT = 9; // mm off the wall: the contact shadow deepens around it
const GLOW = 0.42; // emissive lift of the print, visible even in the sun
const EASE = 10; // per second
const SHIP_HOVER = 2.5; // seconds resting on the poster
const SHIP_COOLDOWN = 12; // seconds
const OCCLUSION_INTERVAL = 80; // ms
// The opening glow: each poster in turn, a short fade in, a hold and a fade out
const INTRO_GLOW = { delay: 0.35, stagger: 0.12, fadeIn: 0.5, length: 3, fadeOut: 0.9 };
// Props warm up a little under the pointer, so they read as clickable
const PROP_GLOW = { colour: new THREE.Color(0xffcf98).convertSRGBToLinear(), intensity: 0.035 };
type PropGlow = { materials: THREE.MeshStandardMaterial[]; level: number };

type PosterId = 'resident-evil-4' | 'star-destroyer' | 'gos-game' | 'blue-orchid' | 'tsubaki' | 'porsche-911';
type Poster = {
    id: PosterId;
    print: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
    parts: { mesh: THREE.Object3D; position: THREE.Vector3; scale: THREE.Vector3 }[];
    centre: THREE.Vector3;
    level: number;
    hovered: boolean;
    glow: ReturnType<typeof createPosterGlow> | null;
};
type Prop = 'mug' | 'lamp' | 'camera' | 'cube' | 'porsche' | 'notepad';
type Target = Poster | Prop;
const LAMP_DOUBLE_CLICK = 260; // ms to wait for a second click before toggling

export default class SceneSecrets {
    application: Application;
    private posters: Poster[] = [];
    /** An invisible stand-in for the mug (its own meshes never take raycasts). */
    private mugProxy: THREE.Mesh | null = null;
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private inLaptop = false;
    private ready = false;
    private hoverSeconds = 0;
    private shipReadyAt = 0;
    private lastTime = 0;
    private lastOcclusion = 0;
    private lastHit: Target | null = null;
    private ownsCursor = false;
    private lampTimer: number | undefined;
    private mugTimer: number | undefined;
    private lastCube: THREE.Object3D | null = null;
    private lastTap: { target: Target | null; at: number } = { target: null, at: 0 };
    private touchDouble = -Infinity;
    /** Seconds since the opening glow started; null before it, and once it is over. */
    private glowClock: number | null = null;
    private glowDone = false;
    private hoveredProp: Prop | null = null;
    private propGlows = new Map<Prop, PropGlow>();

    constructor() {
        this.application = new Application();
        // The moon globe sits on its own layer (see MoonLamp)
        this.raycaster.layers.enable(GLOBE_LAYER);
        const scene = this.application.scene;
        for (const id of ['resident-evil-4', 'star-destroyer', 'gos-game', 'blue-orchid', 'tsubaki', 'porsche-911'] as const) {
            const print = scene.getObjectByName(`Poster ${id}: print`) as THREE.Mesh | undefined;
            const sheet = scene.getObjectByName(`Poster ${id}: paper`);
            if (!print || !sheet) continue;
            // Its own material, so the glow can use the print as its light
            const material = (print.material as THREE.MeshStandardMaterial).clone();
            material.emissive = new THREE.Color(0xffffff);
            material.emissiveMap = material.map;
            material.emissiveIntensity = 0;
            print.material = material;
            const parts: Poster['parts'] = [];
            sheet.parent?.children.forEach(child => {
                if (child.name.startsWith(`Poster ${id}:`)) parts.push({ mesh: child, position: child.position.clone(), scale: child.scale.clone() });
            });
            // Its opening glow sits between the wall and the sheet and moves with it
            const size = (sheet as THREE.Mesh).geometry as THREE.PlaneGeometry;
            let glow: Poster['glow'] = null;
            if (size.parameters?.width && sheet.parent) {
                glow = createPosterGlow(size.parameters.width, size.parameters.height);
                glow.mesh.name = `Poster ${id}: glow`;
                glow.mesh.position.copy(sheet.position).setZ(sheet.position.z - 1);
                sheet.parent.add(glow.mesh);
                parts.push({ mesh: glow.mesh, position: glow.mesh.position.clone(), scale: glow.mesh.scale.clone() });
            }
            this.posters.push({ id, print, material, parts, centre: sheet.position.clone(), level: 0, hovered: false, glow });
        }

        const mug = scene.getObjectByName('CoffeeMug');
        if (mug) {
            const bounds = new THREE.Box3().setFromObject(mug);
            const size = bounds.getSize(new THREE.Vector3());
            const proxy = new THREE.Mesh(new THREE.CylinderGeometry(size.x / 2, size.x / 2, size.y, 16));
            bounds.getCenter(proxy.position);
            proxy.updateMatrixWorld(true);
            this.mugProxy = proxy;
        }

        // Everywhere except inside the laptop (the pointer belongs to its desktop)
        UIEventBus.on('introDone', () => { this.ready = true; });
        // Starts as the camera settles, so the glow is seen from the desk view
        UIEventBus.on('introStart', () => this.startGlow(1.6));
        UIEventBus.on('introDone', () => this.startGlow(0));
        UIEventBus.on('enterMonitor', () => { this.inLaptop = true; this.setHover(null); });
        UIEventBus.on('leftMonitor', () => { this.inLaptop = false; });

        document.addEventListener('mousemove', this.onMove);
        // Capture: a press on one of these is theirs, not a camera move
        document.addEventListener('mousedown', this.onPress, true);
        document.addEventListener('click', this.onClick);
        document.addEventListener('dblclick', this.onDoubleClick);
        document.addEventListener('sceneSecret', this.onSecret);
    }

    /** Which of the room's props (if any) a mesh belongs to. */
    private propOf(object: THREE.Object3D): Prop | null {
        const world = this.application.world;
        const drawer = world.deskAndChair?.drawer;
        const lowerReady = !!drawer && drawer.lowerOpen && drawer.lowerProgress === 1;
        const topReady = !!drawer && drawer.open && drawer.progress === 1;
        if (topReady && world.cubes?.cubeOf(object)) return 'cube';
        for (let p: THREE.Object3D | null = object; p; p = p.parent) {
            if (p === world.lamp?.group) return 'lamp';
            if (p === world.porsche?.model) return 'porsche';
            if (lowerReady && p.name === 'DigitalCamera' && world.gallery?.hasPhotos) return 'camera';
            if (lowerReady && p.name === 'Notepad' && !world.notepad?.flying) return 'notepad';
        }
        return null;
    }

    /** Events re-dispatched from inside the laptop's desktop carry inComputer. */
    private fromDesktop = (event: Event) => !!(event as Event & { inComputer?: boolean }).inComputer;

    /** The poster or prop under the pointer, if nothing in the room is in front of it. */
    private hit(event: MouseEvent, fresh = false): Target | null {
        if (!this.ready || this.inLaptop || this.fromDesktop(event)) return null;
        const inspector = this.application.world.inspector;
        const holding = !!inspector?.busy;
        const target = event.target as HTMLElement | null;
        // Interface elements sit over the room
        if (target?.closest?.('#ui button, #ui-interactive button, #ui [role="dialog"], .scene-hotspot, #drawer-controls, #cubing-records, .scene-introduction-plate')) return null;
        const now = performance.now();
        if (!fresh && now - this.lastOcclusion < OCCLUSION_INTERVAL) return this.lastHit;
        this.lastOcclusion = now;
        this.pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        if (!this.nearSomething()) { this.lastHit = null; return null; }

        // The first surface the pointer actually sees
        const first = this.raycaster.intersectObjects(this.application.scene.children, true).find(h => {
            if (!(h.object as THREE.Mesh).isMesh) return false;
            // Look past whatever is in hand
            if (holding && inspector.holds(h.object)) return false;
            for (let p: THREE.Object3D | null = h.object; p; p = p.parent) if (!p.visible) return false;
            return true;
        });
        const nearest = first ? first.distance : Infinity;
        let found: Target | null = first ? this.propOf(first.object) : null;
        if (found === 'cube') this.lastCube = first ? first.object : null;
        // While holding something, only the other drawer things can be picked
        if (holding) {
            const pickable = found === 'cube' || found === 'camera';
            this.lastHit = pickable ? found : null;
            return this.lastHit;
        }

        if (!found) {
            const candidates: THREE.Object3D[] = this.posters.map(p => p.print);
            if (this.mugProxy) candidates.push(this.mugProxy);
            // With the 911 poster rolled away, its open niche brings it back
            const niche = this.application.world.niche;
            if (niche?.open) candidates.push(niche.target);
            const direct = this.raycaster.intersectObjects(candidates, false)[0];
            if (direct) {
                const target: Target | null = direct.object === this.mugProxy
                    ? 'mug'
                    : direct.object === niche?.target
                        ? this.posters.find(p => p.id === 'porsche-911') || null
                        : this.posters.find(p => p.print === direct.object) || null;
                // Nothing well in front of it (the mug's own meshes take no
                // raycasts, so allow for its depth)
                const slack = target === 'mug' ? 45 : 12;
                if (nearest >= direct.distance - slack) found = target;
            }
        }

        // Cables: hovering one sets it swaying (no click of its own)
        const cables = this.application.world.cables;
        if (!found && cables && !prefersReducedMotion()) {
            const cable = cables.pick(this.raycaster.ray);
            if (cable && cable.distance <= nearest + 10) cables.nudge(cable.lead);
        }
        this.lastHit = found;
        return found;
    }

    private staticBoxes = new Map<THREE.Object3D, THREE.Box3>();
    private liveBox = new THREE.Box3();
    private digitalCamera: THREE.Object3D | null = null;
    private notepadModel: THREE.Object3D | null = null;

    /** Cheap pre-test: does the ray pass anything that could answer it? */
    private nearSomething(): boolean {
        const ray = this.raycaster.ray;
        const world = this.application.world;
        const flat: THREE.Object3D[] = this.posters.map(p => p.print);
        if (this.mugProxy) flat.push(this.mugProxy);
        if (world.niche?.open) flat.push(world.niche.target);
        if (this.raycaster.intersectObjects(flat, false).length) return true;
        // Props that never move: their boxes are measured once
        for (const object of [world.lamp?.group, world.porsche?.model]) {
            if (!object) continue;
            let box = this.staticBoxes.get(object);
            if (!box) { box = new THREE.Box3().setFromObject(object); this.staticBoxes.set(object, box); }
            if (ray.intersectsBox(box)) return true;
        }
        // Drawer things move with the drawer or the hand
        const drawer = world.deskAndChair?.drawer;
        const live: THREE.Object3D[] = [];
        if (drawer?.open && world.cubes) live.push(...world.cubes.groups);
        if (drawer?.lowerOpen && world.gallery?.hasPhotos) {
            this.digitalCamera ??= this.application.scene.getObjectByName('DigitalCamera') || null;
            if (this.digitalCamera) live.push(this.digitalCamera);
        }
        if (drawer?.lowerOpen) {
            this.notepadModel ??= this.application.scene.getObjectByName('Notepad') || null;
            if (this.notepadModel) live.push(this.notepadModel);
        }
        for (const object of live) if (ray.intersectsBox(this.liveBox.setFromObject(object))) return true;
        return !!world.cables && !prefersReducedMotion() && !!world.cables.pick(ray);
    }

    /** The lit materials of a desk prop (its own glows and lamps left alone), gathered on first hover. */
    private propGlow(prop: Prop): PropGlow | null {
        const known = this.propGlows.get(prop);
        if (known) return known;
        const world = this.application.world;
        const root = prop === 'mug' ? this.application.scene.getObjectByName('CoffeeMug')
            : prop === 'lamp' ? world.lamp?.group
            : prop === 'porsche' ? world.porsche?.model
            : null;
        if (!root) return null;
        const materials: PropGlow['materials'] = [];
        const seen = new Set<THREE.Material>();
        root.traverse((object) => {
            const material = (object as THREE.Mesh).material;
            for (const entry of Array.isArray(material) ? material : material ? [material] : []) {
                const standard = entry as THREE.MeshStandardMaterial;
                if (seen.has(entry) || !standard.isMeshStandardMaterial) continue;
                seen.add(entry);
                // Headlights, the moon's face and the like keep their own light
                if (standard.emissiveMap || standard.emissive.getHex() !== 0) continue;
                standard.emissive.copy(PROP_GLOW.colour);
                materials.push(standard);
                standard.emissiveIntensity = 0;
            }
        });
        const glow = { materials, level: 0 };
        this.propGlows.set(prop, glow);
        return glow;
    }

    private setHover(found: Target | null) {
        for (const p of this.posters) p.hovered = p === found;
        this.hoveredProp = typeof found === 'string' && found !== 'camera' && found !== 'cube' ? found : null;
        if (this.hoveredProp) this.propGlow(this.hoveredProp);
        if (!found || typeof found === 'string' || found.id !== 'star-destroyer') this.hoverSeconds = 0;
        // A hand over the secrets; only ever undo a cursor set here
        if (found && !this.ownsCursor) {
            document.body.style.cursor = 'pointer';
            this.ownsCursor = true;
        } else if (!found && this.ownsCursor) {
            document.body.style.cursor = '';
            this.ownsCursor = false;
        }
    }

    private onMove = (event: MouseEvent) => {
        if (this.fromDesktop(event)) return;
        this.setHover(this.hit(event));
    };

    private launch() {
        const now = this.application.time.elapsed / 1000;
        if (now < this.shipReadyAt) return;
        this.hoverSeconds = 0;
        this.shipReadyAt = now + SHIP_COOLDOWN;
        this.application.world.lighting.flyover();
        // No gesture needed: plays only if sound is already on and running
        UIEventBus.dispatch('sceneSound', { cue: 'flyover', ambient: true });
    }

    private onPress = (event: MouseEvent) => {
        if (event.button !== 0 || !this.hit(event, true)) return;
        event.stopImmediatePropagation();
    };

    /** Is the laptop's desktop in its Minecraft theme? (same-origin frame) */
    private minecraft() {
        const screen = document.getElementById('computer-screen') as HTMLIFrameElement | null;
        try { return screen?.contentDocument?.documentElement.dataset.theme === 'minecraft'; } catch (_) { return false; }
    }

    private onDoubleClick = (event: MouseEvent) => {
        // A touch double-tap was already handled as one (see onClick)
        if (performance.now() - this.touchDouble < 600) return;
        const found = this.hit(event, true);
        if (found === 'porsche' || found === 'mug' || found === 'lamp') this.double(found, event);
        else if (found === 'notepad') this.paperPlane(event);
    };

    /** The notepad's double-click: its top page folds into a dart and flies out. */
    private paperPlane(input?: Event) {
        if (this.application.world.notepad?.fly(input)) this.setHover(null);
    }

    /** The double-click actions: headlights, a drink, a spin. */
    private double(found: 'porsche' | 'mug' | 'lamp', input?: Event) {
        if (found === 'porsche') {
            // The start-up plays each time the lights come on, never when they go off
            if (this.application.world.porsche.toggleLights()) UIEventBus.dispatch('sceneSound', { cue: 'engine', input });
            return;
        }
        if (found === 'mug') {
            // The two clicks were a drink, not two puffs
            window.clearTimeout(this.mugTimer);
            this.mugTimer = undefined;
            const mug = this.application.world.mug;
            const result = mug?.drink();
            if (result === 'brew') UIEventBus.dispatch('sceneSound', { cue: 'brew', input });
            // With the laptop in its Minecraft theme, the mug is a potion: a sip
            // is a swig, with the drinking sound and a swirl of potion-pink steam
            else if (result === 'sip' && this.minecraft()) {
                mug?.steam.potionPuff();
                UIEventBus.dispatch('sceneSound', { cue: 'drink', input });
            }
            return;
        }
        // The two clicks were a spin, not an off-and-on
        window.clearTimeout(this.lampTimer);
        this.lampTimer = undefined;
        this.application.world.lamp?.spin();
    }

    /** From the ? panel's Try buttons: the same actions, without a pointer. */
    private onSecret = (event: Event) => {
        const { id, input } = ((event as CustomEvent).detail || {}) as { id?: string; input?: Event };
        if (!this.ready || this.inLaptop || !id) return;
        const world = this.application.world;
        if (id === 'mug') { world.mug?.steam.puff(); return; }
        if (id === 'lamp') { world.lamp?.toggle(); UIEventBus.dispatch('sceneSound', { cue: 'tap', input }); return; }
        if (id === 'mug-drink') { this.double('mug', input); return; }
        if (id === 'lamp-spin') { this.double('lamp', input); return; }
        if (id === 'porsche') { this.double('porsche', input); return; }
        if (id === 'notepad') {
            // Opens the lower drawer first if needed, then sends the page off
            const drawer = world.deskAndChair?.drawer;
            if (drawer && !(drawer.lowerOpen && drawer.lowerProgress === 1)) {
                drawer.setLowerOpen(true, input);
                const started = performance.now();
                const wait = () => {
                    if (drawer.lowerOpen && drawer.lowerProgress === 1) { window.setTimeout(() => this.paperPlane(input), 350); return; }
                    if (performance.now() - started < 8000) requestAnimationFrame(wait);
                };
                requestAnimationFrame(wait);
            } else this.paperPlane(input);
            return;
        }
        const poster = this.posters.find(p => p.id === id);
        if (poster) this.press(poster, input);
    };

    private onClick = (event: MouseEvent) => {
        if (this.application.world.inspector?.consumeDrag()) return;
        const found = this.hit(event, true);
        if (!found) return;
        const world = this.application.world;
        // A touch's second tap comes a little later than a mouse's second click
        const wait = (event as PointerEvent).pointerType === 'touch' ? 360 : LAMP_DOUBLE_CLICK;
        // Touch screens: a quick second tap on the same thing is its double-click
        if ((event as PointerEvent).pointerType === 'touch') {
            const now = performance.now();
            const again = found === this.lastTap.target && now - this.lastTap.at < 360;
            this.lastTap = again ? { target: null, at: 0 } : { target: found, at: now };
            if (again && (found === 'mug' || found === 'lamp' || found === 'porsche')) {
                this.touchDouble = now;
                this.double(found, event);
                return;
            }
            if (again && found === 'notepad') {
                this.touchDouble = now;
                this.paperPlane(event);
                return;
            }
        }
        if (found === 'mug') {
            // Wait a moment: a second click makes it a drink instead
            if (event.detail > 1) return;
            window.clearTimeout(this.mugTimer);
            this.mugTimer = window.setTimeout(() => {
                this.mugTimer = undefined;
                world.mug?.steam.puff();
            }, wait);
        } else if (found === 'lamp') {
            if (event.detail > 1) return;
            window.clearTimeout(this.lampTimer);
            this.lampTimer = window.setTimeout(() => {
                this.lampTimer = undefined;
                world.lamp?.toggle();
            }, wait);
            UIEventBus.dispatch('sceneSound', { cue: 'tap', input: event });
        } else if (found === 'camera') {
            // Holding something else: it goes back first
            world.inspector?.swap(() => world.gallery?.pick());
            this.setHover(null);
        } else if (found === 'cube') {
            const cube = this.lastCube;
            if (cube) world.inspector?.swap(() => world.cubes?.pick(cube));
            this.setHover(null);
        } else if (found === 'porsche' || found === 'notepad') {
            // Their own thing is the double-click
        } else {
            this.press(found, event);
        }
    };

    /** A poster's click. */
    private press(found: Poster, input?: Event) {
        const world = this.application.world;
        if (found.id === 'star-destroyer') {
            this.launch();
        } else if (found.id === 'porsche-911') {
            if (world.niche?.toggle()) UIEventBus.dispatch('sceneSound', { cue: 'hum', input });
        } else if (Seasons.owns(found.id)) {
            world.seasons?.toggle(found.id);
            UIEventBus.dispatch('sceneSound', { cue: 'tap', input });
        } else if (found.id === 'gos-game') {
            if (world.leaves?.gust()) {
                world.curtain?.gust();
                UIEventBus.dispatch('sceneSound', { cue: 'wind', input });
            }
        } else {
            UIEventBus.dispatch('sceneSound', { cue: 'typewriter', input });
            window.setTimeout(() => showSceneToast('Your progress has been saved.'), 780);
        }
    }

    /** Starts the opening glow `lead` seconds before the camera lands (once per visit). */
    private startGlow(lead: number) {
        if (this.glowDone) return;
        if (lead) {
            if (this.glowClock === null) this.glowClock = -(CAMERA.intro.duration / 1000 - lead);
        } else if (this.glowClock === null || this.glowClock < 0) {
            // Landed (or skipped the flight): start now if it hasn't yet
            this.glowClock = 0;
        }
    }

    private updateGlow(dt: number, still: boolean) {
        if (this.glowClock === null) return;
        this.glowClock += dt;
        const order = [...this.posters].sort((a, b) => a.centre.x - b.centre.x);
        const { delay, stagger, fadeIn, length, fadeOut } = INTRO_GLOW;
        let running = false;
        order.forEach((poster, i) => {
            if (!poster.glow) return;
            const t = (this.glowClock as number) - delay - (still ? 0 : i * stagger);
            if (t < length) running = true;
            const rise = THREE.MathUtils.smoothstep(t, 0, fadeIn);
            const fall = 1 - THREE.MathUtils.smoothstep(t, length - fadeOut, length);
            // A slow breath while it holds
            const breath = still ? 1 : 0.82 + 0.18 * Math.cos(Math.max(0, t - fadeIn) * 3.2);
            // A hovered poster has its own light; the glow steps aside
            // The rolled-up 911 has its own light in the niche
            const rolled = poster.id === 'porsche-911' && this.application.world.niche?.open;
            poster.glow.level = t <= 0 || rolled ? 0 : rise * fall * breath * (1 - poster.level);
        });
        if (!running) {
            this.glowClock = null;
            this.glowDone = true;
            for (const poster of this.posters) {
                if (!poster.glow) continue;
                const glowMesh = poster.glow.mesh;
                poster.parts = poster.parts.filter(part => part.mesh !== glowMesh);
                poster.glow.dispose();
                poster.glow = null;
            }
        }
    }

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        const still = prefersReducedMotion();
        this.updateGlow(dt, still);
        for (const [prop, glow] of this.propGlows) {
            const target = prop === this.hoveredProp ? 1 : 0;
            if (glow.level === target) continue;
            const level = still ? target : THREE.MathUtils.lerp(glow.level, target, 1 - Math.exp(-EASE * dt));
            glow.level = Math.abs(level - target) < 1e-3 ? target : level;
            for (const material of glow.materials) material.emissiveIntensity = PROP_GLOW.intensity * glow.level;
        }

        for (const poster of this.posters) {
            const target = poster.hovered ? 1 : 0;
            const level = still ? target : THREE.MathUtils.lerp(poster.level, target, 1 - Math.exp(-EASE * dt));
            const next = Math.abs(level - target) < 1e-3 ? target : level;
            if (next === poster.level) continue;
            poster.level = next;
            poster.material.emissiveIntensity = GLOW * next;
            const zoom = 1 + (ZOOM - 1) * next;
            for (const part of poster.parts) {
                // Grows about the sheet's centre and lifts off the wall
                part.mesh.position.set(
                    poster.centre.x + (part.position.x - poster.centre.x) * zoom,
                    poster.centre.y + (part.position.y - poster.centre.y) * zoom,
                    part.position.z + LIFT * next
                );
                part.mesh.scale.set(part.scale.x * zoom, part.scale.y * zoom, part.scale.z);
            }
        }

        const ship = this.posters.find(p => p.id === 'star-destroyer');
        if (ship?.hovered) {
            this.hoverSeconds += dt;
            if (this.hoverSeconds >= SHIP_HOVER) this.launch();
        }
    }
}
