import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { paneRects } from './WindowLight';
import { STUDIO } from './StudioEnvironment';
import { prefersReducedMotion } from '../Utils/motion';
import { WEATHER_SET, WEATHER_STATE, WeatherMode, isWeatherMode } from '../../desktop/weatherBridge';

/**
 * The room's weather, chosen in the laptop's Weather app. Golden hour is the
 * room as art-directed and is where every visit starts; nothing is stored.
 *
 * - Morning: a higher, whiter sun and a brighter, bluer sky.
 * - Night: the window gives cool moonlight; the room falls dark but for the
 *   moon lamp (switched on for you, and off again after), the laptop's own
 *   glow and the Porsche's headlights if they are on.
 * - Rain: soft overcast light, drops beading and running down the glass (real
 *   shadows, cast by small invisible drops on the window), and the sound of
 *   rain if sound is on.
 *
 * Every value blends over a couple of seconds.
 */

type Look = {
    sun: number; colour: number; colourMix: number; elevation: number;
    sky: [number, number, number]; skyIntensity: number;
    fill: number; rim: number; env: number; exposure: number;
    /** background: the far backdrop's colour. */
    desk: number; background: number; screen: number; rain: number;
};

const LOOKS: { [mode in WeatherMode]: Look } = {
    golden: {
        sun: 1, colour: 0xffffff, colourMix: 0, elevation: 0, sky: [1, 1, 1], skyIntensity: 0.34,
        fill: 0.26, rim: 0.16, env: 1, exposure: 0.9, desk: 1, background: STUDIO.background, screen: 0.42, rain: 0,
    },
    morning: {
        sun: 1.12, colour: 0xfff2df, colourMix: 0.82, elevation: 2.5, sky: [0.98, 1.03, 1.1], skyIntensity: 0.48,
        fill: 0.36, rim: 0.2, env: 1.05, exposure: 0.95, desk: 1.02, background: 0x4a5451, screen: 0.3, rain: 0,
    },
    night: {
        sun: 0.2, colour: 0x8ea8ff, colourMix: 1, elevation: 2, sky: [0.5, 0.6, 1], skyIntensity: 0.035,
        fill: 0.015, rim: 0.018, env: 0.12, exposure: 0.88, desk: 0.11, background: 0x06080d, screen: 1.5, rain: 0,
    },
    rain: {
        sun: 0.5, colour: 0xd3dce5, colourMix: 0.9, elevation: 1, sky: [0.92, 0.98, 1.05], skyIntensity: 0.5,
        fill: 0.36, rim: 0.08, env: 0.8, exposure: 0.92, desk: 0.82, background: 0x5b6266, screen: 0.5, rain: 1,
    },
};
const BLEND = 2.2; // seconds
const DROPS = 140;

type Drop = { x: number; y: number; w: number; h: number; speed: number; pause: number; pane: number; grow: number; runner: boolean };

export default class Weather {
    application: Application;
    mode: WeatherMode = 'golden';
    private from: Look = { ...LOOKS.golden };
    private now: Look = { ...LOOKS.golden };
    private startedAt = -1;
    private envBase = new WeakMap<THREE.Material, number>();
    private deskMaterial: THREE.MeshBasicMaterial | null = null;
    private deskBase = new THREE.Color();
    private lampByWeather = false;
    private drops: Drop[] = [];
    private dropMesh: THREE.InstancedMesh;
    private dummy = new THREE.Object3D();
    private lastTime = 0;

    constructor() {
        this.application = new Application();
        const scene = this.application.scene;
        const desk = scene.getObjectByName('desk') as THREE.Mesh | undefined;
        if (desk && (desk.material as THREE.Material).type === 'MeshBasicMaterial') {
            this.deskMaterial = desk.material as THREE.MeshBasicMaterial;
            this.deskBase.copy(this.deskMaterial.color);
        }

        // Raindrops on the glass: invisible to the eye, they only cast shadows
        // in the window light (in the window's own frame, inside its panes)
        const lighting = this.application.world.lighting;
        this.dropMesh = new THREE.InstancedMesh(
            new THREE.CircleGeometry(0.5, 10),
            new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
            DROPS
        );
        this.dropMesh.name = 'Raindrops (shadow only)';
        this.dropMesh.castShadow = true;
        this.dropMesh.frustumCulled = false;
        this.dropMesh.visible = false;
        this.dropMesh.raycast = () => {};
        lighting.window.add(this.dropMesh);
        const panes = paneRects();
        let seed = 5;
        const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        for (let i = 0; i < DROPS; i++) {
            const pane = Math.floor(random() * panes.length);
            const r = panes[pane];
            this.drops.push({
                pane,
                x: r.x0 + random() * (r.x1 - r.x0),
                y: r.y0 + random() * (r.y1 - r.y0),
                w: 7 + random() * 12,
                h: 0,
                grow: 1,
                runner: false,
                speed: 0,
                pause: random() * 1.5,
            });
            this.respeed(this.drops[i]);
            this.drops[i].h = this.drops[i].w * (1.2 + random() * 1.4);
        }

        window.addEventListener('message', this.onMessage);
    }

    /** Messages from the laptop's Weather app (same origin, from its frame only). */
    private onMessage = (event: MessageEvent) => {
        const screen = document.getElementById('computer-screen') as HTMLIFrameElement | null;
        if (!screen?.contentWindow || event.source !== screen.contentWindow || event.origin !== window.location.origin) return;
        const data = event.data;
        if (!data || data.type !== WEATHER_SET) return;
        if (isWeatherMode(data.mode)) this.set(data.mode);
        this.reply();
    };

    private reply() {
        const screen = document.getElementById('computer-screen') as HTMLIFrameElement | null;
        screen?.contentWindow?.postMessage({ type: WEATHER_STATE, mode: this.mode }, window.location.origin);
    }

    set(mode: WeatherMode) {
        if (mode === this.mode) return;
        this.from = { ...this.now };
        this.mode = mode;
        this.startedAt = this.application.time.elapsed / 1000;
        // The lamp comes on for the night, and goes off after if it was ours
        const lamp = this.application.world.lamp;
        if (lamp) {
            if (mode === 'night' && !lamp.on) { lamp.toggle(); this.lampByWeather = true; }
            else if (mode !== 'night' && this.lampByWeather) { if (lamp.on) lamp.toggle(); this.lampByWeather = false; }
        }
        document.documentElement.dataset.weather = mode;
        UIEventBus.dispatch('weatherChange', mode);
    }

    private apply(look: Look) {
        const lighting = this.application.world.lighting;
        const w = lighting.weather;
        w.sun = look.sun;
        w.colour.set(look.colour);
        w.colourMix = look.colourMix;
        w.elevation = look.elevation;
        w.sky.setRGB(...look.sky);
        w.skyIntensity = look.skyIntensity;
        lighting.fill.intensity = look.fill;
        lighting.rim.intensity = look.rim;
        if (lighting.screenLight) lighting.screenLight.intensity = look.screen;
        this.application.renderer.instance.toneMappingExposure = look.exposure;
        if (this.deskMaterial) this.deskMaterial.color.copy(this.deskBase).multiplyScalar(look.desk);
        (this.application.scene.background as THREE.Color).set(look.background);
        // Reflections of the (daylit) room environment dim with the light
        this.application.scene.traverse(object => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            for (const material of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[]) {
                if (!material.isMeshStandardMaterial) continue;
                if (!this.envBase.has(material)) this.envBase.set(material, material.envMapIntensity);
                material.envMapIntensity = (this.envBase.get(material) as number) * look.env;
            }
        });
    }

    /** About half the drops run down the glass, the rest creep. */
    private respeed(drop: Drop) {
        drop.runner = Math.random() < 0.5;
        drop.speed = drop.runner ? 220 + Math.random() * 300 : 15 + Math.random() * 30;
    }

    /** A new drop lands somewhere on the glass and swells in. */
    private land(drop: Drop, top: boolean) {
        const r = paneRects()[drop.pane];
        drop.x = r.x0 + Math.random() * (r.x1 - r.x0);
        drop.y = top ? r.y1 - Math.random() * 60 : r.y0 + Math.random() * (r.y1 - r.y0);
        drop.w = 7 + Math.random() * 12;
        drop.h = drop.w * (1.2 + Math.random() * 1.4);
        drop.grow = 0;
        drop.pause = Math.random() * 0.4;
        this.respeed(drop);
    }

    private updateDrops(dt: number, strength: number) {
        this.dropMesh.visible = strength > 0.01;
        if (!this.dropMesh.visible) return;
        const panes = paneRects();
        const still = prefersReducedMotion();
        this.drops.forEach((drop, i) => {
            const r = panes[drop.pane];
            if (!still) {
                drop.grow = Math.min(1, drop.grow + dt * 7);
                if (drop.pause > 0) drop.pause -= dt;
                else {
                    drop.y -= drop.speed * dt;
                    // Running drops stop and start; a running drop stretches a little
                    if (drop.runner && Math.random() < dt * 1.2) drop.pause = 0.1 + Math.random() * 0.35;
                }
                // Off the bottom, or a bead merging away: a fresh one lands
                if (drop.y < r.y0 + drop.h / 2) this.land(drop, true);
                else if (!drop.runner && Math.random() < dt * 0.25) this.land(drop, false);
            }
            const stretch = drop.runner && drop.pause <= 0 ? 1.5 : 1;
            this.dummy.position.set(drop.x, drop.y, 2);
            this.dummy.scale.set(drop.w * strength * drop.grow, drop.h * strength * drop.grow * stretch, 1);
            this.dummy.updateMatrix();
            this.dropMesh.setMatrixAt(i, this.dummy.matrix);
        });
        this.dropMesh.instanceMatrix.needsUpdate = true;
    }

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        if (this.startedAt >= 0) {
            const raw = prefersReducedMotion() ? 1 : Math.min(1, (now - this.startedAt) / BLEND);
            const t = raw * raw * (3 - 2 * raw);
            const to = LOOKS[this.mode];
            const mix = (a: number, b: number) => a + (b - a) * t;
            const colour = new THREE.Color(this.from.colour).lerp(new THREE.Color(to.colour), t);
            const background = new THREE.Color(this.from.background).lerp(new THREE.Color(to.background), t);
            this.now = {
                sun: mix(this.from.sun, to.sun), colour: colour.getHex(), colourMix: mix(this.from.colourMix, to.colourMix),
                elevation: mix(this.from.elevation, to.elevation),
                sky: [0, 1, 2].map(k => mix(this.from.sky[k], to.sky[k])) as [number, number, number],
                skyIntensity: mix(this.from.skyIntensity, to.skyIntensity), fill: mix(this.from.fill, to.fill), rim: mix(this.from.rim, to.rim),
                env: mix(this.from.env, to.env), exposure: mix(this.from.exposure, to.exposure), desk: mix(this.from.desk, to.desk),
                background: background.getHex(), screen: mix(this.from.screen, to.screen), rain: mix(this.from.rain, to.rain),
            };
            this.apply(this.now);
            if (raw >= 1) this.startedAt = -1;
        }
        this.updateDrops(dt, this.now.rain);
    }
}
