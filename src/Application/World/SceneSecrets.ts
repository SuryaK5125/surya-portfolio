import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { showSceneToast } from '../UI/SceneToast';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Small things in the room, listed (behind a spoiler toggle) in the scene's
 * ? panel:
 *
 * - Three posters answer the pointer from any camera mode or angle (objects
 *   in front of them block it): they lift off the wall, grow a little and
 *   brighten, so it reads even in full sun.
 * - Resident Evil 4: click it to save your progress at the typewriter.
 * - Star Destroyer: click it, or rest the pointer on it for a moment, and one
 *   passes slowly outside the window; its shadow crosses the room.
 * - Ghost of Tsushima: click it and a gust carries leaves across the sunbeam.
 * - The coffee mug: click it for a puff of steam.
 *
 * Pointer work: a cheap test against the three prints and the mug on every
 * move, and a full occlusion raycast at most every 80 ms, only when one of
 * them is under the pointer. Nothing is stored between visits.
 */

const ZOOM = 1.045; // grows towards the viewer
const LIFT = 9; // mm off the wall: the contact shadow deepens around it
const GLOW = 0.42; // emissive lift of the print, visible even in the sun
const EASE = 10; // per second
const SHIP_HOVER = 2.5; // seconds resting on the poster
const SHIP_COOLDOWN = 12; // seconds
const OCCLUSION_INTERVAL = 80; // ms

type PosterId = 'resident-evil-4' | 'star-destroyer' | 'gos-game';
type Poster = {
    id: PosterId;
    print: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
    parts: { mesh: THREE.Object3D; position: THREE.Vector3; scale: THREE.Vector3 }[];
    centre: THREE.Vector3;
    level: number;
    hovered: boolean;
};
type Target = Poster | 'mug';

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

    constructor() {
        this.application = new Application();
        const scene = this.application.scene;
        for (const id of ['resident-evil-4', 'star-destroyer', 'gos-game'] as const) {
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
            this.posters.push({ id, print, material, parts, centre: sheet.position.clone(), level: 0, hovered: false });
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
        UIEventBus.on('enterMonitor', () => { this.inLaptop = true; this.setHover(null); });
        UIEventBus.on('leftMonitor', () => { this.inLaptop = false; });

        document.addEventListener('mousemove', this.onMove);
        document.addEventListener('click', this.onClick);
    }

    /** Events re-dispatched from inside the laptop's desktop carry inComputer. */
    private fromDesktop = (event: Event) => !!(event as Event & { inComputer?: boolean }).inComputer;

    /** The poster or mug under the pointer, if nothing in the room is in front of it. */
    private hit(event: MouseEvent, fresh = false): Target | null {
        if (!this.ready || this.inLaptop || this.fromDesktop(event)) return null;
        const target = event.target as HTMLElement | null;
        // Interface elements sit over the room
        if (target?.closest?.('#ui button, #ui-interactive button, #ui [role="dialog"], .scene-hotspot, #drawer-controls, #cubing-records')) return null;
        this.pointer.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        const candidates: THREE.Object3D[] = this.posters.map(p => p.print);
        if (this.mugProxy) candidates.push(this.mugProxy);
        const direct = this.raycaster.intersectObjects(candidates, false)[0];
        if (!direct) {
            this.lastHit = null;
            return null;
        }
        const found: Target | null = direct.object === this.mugProxy
            ? 'mug'
            : this.posters.find(p => p.print === direct.object) || null;
        // Occlusion: the first visible surface along the ray must not be well in
        // front of it (the mug's own meshes take no raycasts, so allow its depth)
        const now = performance.now();
        if (!fresh && found === this.lastHit && now - this.lastOcclusion < OCCLUSION_INTERVAL) return found;
        this.lastOcclusion = now;
        const first = this.raycaster.intersectObjects(this.application.scene.children, true)
            .find(h => h.object.visible && (h.object as THREE.Mesh).isMesh);
        const slack = found === 'mug' ? 45 : 12;
        const visible = !first || first.distance >= direct.distance - slack;
        this.lastHit = visible ? found : null;
        return this.lastHit;
    }

    private setHover(found: Target | null) {
        for (const p of this.posters) p.hovered = p === found;
        if (!found || found === 'mug' || found.id !== 'star-destroyer') this.hoverSeconds = 0;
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

    private onClick = (event: MouseEvent) => {
        const found = this.hit(event, true);
        if (!found) return;
        const world = this.application.world;
        if (found === 'mug') {
            world.mug?.steam.puff();
        } else if (found.id === 'star-destroyer') {
            this.launch();
        } else if (found.id === 'gos-game') {
            if (world.leaves?.gust()) UIEventBus.dispatch('sceneSound', { cue: 'wind', input: event });
        } else {
            UIEventBus.dispatch('sceneSound', { cue: 'typewriter', input: event });
            window.setTimeout(() => showSceneToast('Your progress has been saved.'), 780);
        }
    };

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        const still = prefersReducedMotion();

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
