import * as THREE from 'three';
import Application from '../Application';
import { MOON_LAMP, FLOOR_Y, HENRY_DESK, LAPTOP, MOUSE, SPEAKERS, WALL_Z } from './SceneLayout';

/**
 * Wiring for the desk's wired electronics, built once from procedural tubes.
 *
 * - Mouse (wired gaming mouse): braided lead from its nose, over the felt pad,
 *   into the laptop's right-hand USB-A port.
 * - Laptop: USB-C charger from the left rear port, past the mug and the left
 *   speaker, over the back edge and down to a floor power strip.
 * - Speakers: the right one is the powered unit. Figure-8 mains lead to the
 *   strip, a 3.5 mm lead to the laptop's headset jack, and speaker wire along
 *   the back of the desk to the passive left speaker.
 * - Moon lamp: USB power lead from its base, round the right speaker, down to the strip.
 * - The headphones already carry a modelled cable; the LEGO car and mug have none.
 *
 * Cables rest on real surfaces (desk slab top y = 0.3, pad top, floor) at their
 * own radius, wrap the slab's rounded back edge, hang in the 75 mm gap behind
 * the desk and run along the floor. Static geometry: no physics, no per-frame
 * work. Every part casts and receives shadows. Millimetres throughout.
 */

const DESK_Y = 0.3; // walnut slab top (DeskFinish)
const BACK_Z = HENRY_DESK.top.minZ - 0.6; // slab's back face
const PAD_TOP = 4.0;
const STRIP = { x: 150, z: -597, length: 300, width: 44, height: 27 };

type V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const deg = THREE.MathUtils.degToRad;

/** Deterministic jitter, so cables look hand-laid but never change between visits. */
let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const jitter = (p: V, amount: number) => p.add(v((random() - 0.5) * amount, 0, (random() - 0.5) * amount));

/** World position of a point given in an object's local frame (yaw only). */
function local(origin: V, yaw: number, x: number, y: number, z: number) {
    return v(x, y, z).applyAxisAngle(v(0, 1, 0), yaw).add(origin);
}

// ---------------------------------------------------------------- materials

function braidTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 16;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    c.fillStyle = '#808080'; c.fillRect(0, 0, 64, 16);
    // Two opposing helical weaves
    for (let i = -16; i < 80; i += 8) {
        c.strokeStyle = '#b4b4b4'; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 16, 16); c.stroke();
        c.strokeStyle = '#4c4c4c'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(i + 16, 0); c.lineTo(i, 16); c.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

const colour = (hex: number) => new THREE.Color(hex).convertSRGBToLinear();

function materials() {
    return {
        rubber: new THREE.MeshStandardMaterial({ color: colour(0x171615), roughness: 0.56, metalness: 0, envMapIntensity: 0.22 }),
        softRubber: new THREE.MeshStandardMaterial({ color: colour(0x1c1b1a), roughness: 0.68, metalness: 0, envMapIntensity: 0.18 }),
        plug: new THREE.MeshStandardMaterial({ color: colour(0x1e1d1c), roughness: 0.62, metalness: 0, envMapIntensity: 0.26 }),
        speakerWire: new THREE.MeshStandardMaterial({ color: colour(0x24201d), roughness: 0.5, metalness: 0, envMapIntensity: 0.22 }),
        metal: new THREE.MeshStandardMaterial({ color: colour(0xa9a8a4), roughness: 0.32, metalness: 1, envMapIntensity: 0.32 }),
        brass: new THREE.MeshStandardMaterial({ color: colour(0xb2925a), roughness: 0.36, metalness: 1, envMapIntensity: 0.32 }),
        strip: new THREE.MeshStandardMaterial({ color: colour(0x2a2a29), roughness: 0.62, metalness: 0, envMapIntensity: 0.2 }),
    };
}
type Materials = ReturnType<typeof materials>;

// ---------------------------------------------------------------- geometry helpers

/** One shared hook: every lead's material clone compiles to the same program. */
function addSway(material: THREE.Material) {
    const sway = { value: 0 };
    const phase = { value: 0 };
    const direction = { value: new THREE.Vector3(1, 0, 0) };
    material.onBeforeCompile = shader => {
        shader.uniforms.uSway = sway;
        shader.uniforms.uSwayPhase = phase;
        shader.uniforms.uSwayDir = direction;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
                uniform float uSway;
                uniform float uSwayPhase;
                uniform vec3 uSwayDir;`)
            // uv.x runs along the lead: both plugged ends stay put
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                float along = sin(3.14159 * uv.x);
                transformed += uSwayDir * uSway * along * (0.7 + 0.3 * sin(uv.x * 19.0 - uSwayPhase));`);
    };
    return { sway, phase, direction };
}
export type Sway = ReturnType<typeof addSway>;

function tube(points: V[], radius: number, material: THREE.Material, radial = 8) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const length = curve.getLength();
    const segments = THREE.MathUtils.clamp(Math.round(length / 5), 24, 420);
    const own = material.clone();
    const sway = addSway(own);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radial, false), own);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.length = length;
    mesh.userData.sway = sway;
    // Sideways to the lead's overall run, level with the desk
    const run = points[points.length - 1].clone().sub(points[0]).setY(0);
    sway.direction.value.set(-run.z, 0, run.x).normalize();
    if (sway.direction.value.lengthSq() < .5) sway.direction.value.set(1, 0, 0);
    // Spaced samples along the lead, for the pointer's hover test
    mesh.userData.samples = curve.getSpacedPoints(Math.max(16, Math.round(length / 25)));
    return mesh;
}

/** A part built along +Z from the port face, then aimed along `direction`. */
function aimed(group: THREE.Object3D, at: V, direction: V) {
    group.position.copy(at);
    group.lookAt(at.clone().add(direction));
    return group;
}

function box(w: number, h: number, d: number, material: THREE.Material, z: number) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.z = z;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function cylinder(r0: number, r1: number, length: number, material: THREE.Material, z: number, radial = 14) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, length, radial), material);
    mesh.rotation.x = Math.PI / 2; // +Y axis -> +Z: r0 at the port end, r1 outward
    mesh.position.z = z;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/** Plug body with a strain relief; returns the group and the point where the cable leaves it. */
function plug(kind: 'usbc' | 'usba' | 'jack' | 'fig8' | 'banana' | 'mains', m: Materials, cableRadius: number) {
    const g = new THREE.Group();
    let body = 0;
    if (kind === 'usbc') {
        g.add(box(11.5, 6, 20, m.plug, 10)); body = 20;
    } else if (kind === 'usba') {
        g.add(box(15.5, 7.8, 30, m.plug, 15)); body = 30;
    } else if (kind === 'jack') {
        g.add(cylinder(2.2, 2.2, 3, m.metal, 1.5));
        g.add(cylinder(3.3, 3.1, 17, m.plug, 3 + 8.5)); body = 20;
    } else if (kind === 'fig8') {
        g.add(box(13, 8.4, 22, m.plug, 11)); body = 22;
    } else if (kind === 'banana') {
        g.add(cylinder(2.6, 2.6, 4, m.brass, 2));
        g.add(cylinder(3, 2.8, 12, m.plug, 4 + 6)); body = 16;
    } else {
        // Mains plug seated in the strip, cable leaving its side
        g.add(box(16, 20, 24, m.plug, 12)); body = 24;
    }
    const relief = cylinder(cableRadius * 1.8, cableRadius * 1.15, 11, m.plug, body + 5.5);
    g.add(relief);
    return { group: g, exit: body + 11 };
}

// ---------------------------------------------------------------- routes

/** Points that drape over the slab's rounded back edge and hang behind the desk. */
function overBackEdge(x: number, r: number, drift = 0) {
    return [
        v(x, DESK_Y + r, BACK_Z + 9),
        v(x + drift * 0.2, DESK_Y + r - 1.2, BACK_Z + 1.2),
        v(x + drift * 0.4, DESK_Y - 6, BACK_Z - r - 1.0),
        v(x + drift * 0.6, -40, BACK_Z - r - 2.5),
    ];
}

/** Hang to the floor in the gap behind the desk, then lie along it towards the strip. */
function downToFloor(x: number, r: number, socketX: number) {
    const floor = FLOOR_Y + r;
    const towards = Math.sign(socketX - x) || 1;
    return [
        v(x + 6, -260, BACK_Z - r - 6),
        v(x - 3, -520, BACK_Z - r - 12),
        v(x + towards * 14, floor + 34, -584),
        v(x + towards * 46, floor, -592),
        v((x + socketX) / 2 + 9, floor, -596 + 4),
        v(socketX - towards * 34, floor, STRIP.z + STRIP.width / 2 + 7),
    ];
}

type Lead = { mesh: THREE.Mesh; sway: Sway; samples: V[]; radius: number; startedAt: number };
const SWAY_MM = 8;
const SWAY_SECONDS = 2.4;

export default class Cables {
    group = new THREE.Group();
    private leads: Lead[] = [];
    private application: Application;

    constructor() {
        const application = new Application();
        this.application = application;
        const m = materials();
        this.group.name = 'Cables';

        this.buildMouse(m);
        this.buildCharger(m);
        this.buildSpeakers(m);
        this.buildMoonLamp(m);
        this.buildStrip(m);

        this.group.traverse(object => {
            object.raycast = () => {};
            const sway = object.userData.sway as Sway | undefined;
            if (sway) {
                const mesh = object as THREE.Mesh;
                const radius = (mesh.geometry as THREE.TubeGeometry).parameters.radius;
                this.leads.push({ mesh, sway, samples: object.userData.samples, radius, startedAt: -1 });
            }
        });
        application.scene.add(this.group);
    }

    /** The lead passing nearest the ray, within a forgiving reach, and its distance along the ray. */
    pick(ray: THREE.Ray) {
        let best: Lead | null = null;
        let bestDistance = Infinity;
        const closest = new THREE.Vector3();
        for (const lead of this.leads) {
            const reach = lead.radius + 9;
            for (const point of lead.samples) {
                if (ray.distanceSqToPoint(point) > reach * reach) continue;
                ray.closestPointToPoint(point, closest);
                const distance = closest.distanceTo(ray.origin);
                if (distance < bestDistance) { bestDistance = distance; best = lead; }
            }
        }
        return best ? { lead: best, distance: bestDistance } : null;
    }

    /** Hovered: the lead swings a little and settles. Ignored while it is still moving. */
    nudge(lead: Lead) {
        const now = this.application.time.elapsed / 1000;
        if (lead.startedAt >= 0 && now - lead.startedAt < SWAY_SECONDS * 0.6) return;
        lead.startedAt = now;
    }

    update() {
        const now = this.application.time.elapsed / 1000;
        for (const lead of this.leads) {
            if (lead.startedAt < 0) continue;
            const t = now - lead.startedAt;
            if (t > SWAY_SECONDS) {
                lead.startedAt = -1;
                lead.sway.sway.value = 0;
                continue;
            }
            // A damped swing: a quick push, two or three smaller returns
            lead.sway.sway.value = SWAY_MM * Math.sin(t * 7.5) * Math.exp(-t * 2.2) * Math.min(1, t * 12);
            lead.sway.phase.value = t * 9;
        }
    }

    private add(...objects: THREE.Object3D[]) { this.group.add(...objects); }

    /** Braided gaming-mouse lead: nose -> across the pad -> laptop right USB-A. */
    private buildMouse(m: Materials) {
        const r = 1.6;
        const yaw = MOUSE.rotationY;
        // The mouse points towards -Z; its lead leaves the nose just above the pad
        const nose = local(MOUSE.position, yaw, 0, 9, -60);
        const forward = v(0, 0, -1).applyAxisAngle(v(0, 1, 0), yaw);
        // Strain relief entering the nose
        const relief = new THREE.Group();
        relief.add(cylinder(2.9, 1.9, 13, m.softRubber, 6.5));
        this.add(aimed(relief, nose, forward));
        const start = nose.clone().addScaledVector(forward, 13);

        // USB-A plug seated in the laptop model's own blue-tongued port (right side)
        const port = v(LAPTOP.position.x + 161, 6, -33.5);
        const usb = plug('usba', m, r);
        this.add(aimed(usb.group, port, v(1, 0, 0)));
        const plugEnd = port.clone().add(v(usb.exit, 0, 0));

        const braid = braidTexture();
        const material = new THREE.MeshStandardMaterial({ color: colour(0x1b1b1d), roughness: 0.78, bumpMap: braid, bumpScale: 0.35, envMapIntensity: 0.2 });
        const points = [
            start,
            v(start.x + 3, PAD_TOP + r + 3, start.z - 10),
            jitter(v(start.x + 6, PAD_TOP + r, start.z - 34), 4),
            jitter(v(start.x - 8, PAD_TOP + r, -52), 4),
            v(start.x - 20, PAD_TOP + r + 0.4, -63),     // over the pad's back edge
            v(start.x - 30, DESK_Y + r + 0.3, -76),
            jitter(v(278, DESK_Y + r, -92), 5),
            jitter(v(236, DESK_Y + r, -86), 5),
            v(plugEnd.x + 14, DESK_Y + r, -62),
            v(plugEnd.x + 4, port.y - 1.5, -50),
            plugEnd,
        ];
        const lead = tube(points, r, material);
        braid.repeat.set(lead.userData.length / 7, 1);
        this.add(lead);
    }

    /** USB-C charger: left rear port -> past the mug and left speaker -> over the back edge -> strip. */
    private buildCharger(m: Materials) {
        const r = 2.2;
        // Into the model's metal port on the left side
        const port = v(LAPTOP.position.x - 161, 6.5, -45);
        const c = plug('usbc', m, r);
        this.add(aimed(c.group, port, v(-1, 0, 0)));
        const end = port.clone().add(v(-c.exit, 0, 0));
        const x = -338;
        const points = [
            end,
            v(end.x - 10, DESK_Y + r + 2, end.z - 4),
            v(end.x - 26, DESK_Y + r, end.z - 18),
            jitter(v(-236, DESK_Y + r, -130), 6),
            jitter(v(-282, DESK_Y + r, -228), 6),
            jitter(v(-312, DESK_Y + r, -352), 6),
            v(-330, DESK_Y + r, -470),
            ...overBackEdge(x, r, 4),
            ...downToFloor(x, r, STRIP.x - 105),
        ];
        this.add(tube(points, r, m.rubber));
        this.socket(points[points.length - 1], STRIP.x - 105, r, m);
    }

    /** Powered right speaker: mains lead, 3.5 mm lead to the laptop, speaker wire to the left speaker. */
    private buildSpeakers(m: Materials) {
        const right = SPEAKERS.right, left = SPEAKERS.left;
        const back = (s: typeof right, x: number, y: number) => local(s.position, s.rotationY, x, y, -112);
        const outward = (s: typeof right) => v(0, 0, -1).applyAxisAngle(v(0, 1, 0), s.rotationY);

        // Mains (figure-8) from the right speaker's back panel, low and to the right
        {
            const r = 2.5;
            const port = back(right, 52, 34);
            const p = plug('fig8', m, r);
            this.add(aimed(p.group, port, outward(right)));
            const end = port.clone().addScaledVector(outward(right), p.exit);
            const x = 548;
            const points = [
                end,
                v(end.x + 4, 14, end.z - 14),
                v(end.x + 8, DESK_Y + r, end.z - 30),
                ...overBackEdge(x, r, -3),
                ...downToFloor(x, r, STRIP.x - 35),
            ];
            this.add(tube(points, r, m.rubber));
            this.socket(points[points.length - 1], STRIP.x - 35, r, m);
        }

        // 3.5 mm lead: right speaker AUX in -> round its left side -> laptop headset jack
        {
            const r = 1.35;
            const port = back(right, -40, 58);
            const p = plug('jack', m, r);
            this.add(aimed(p.group, port, outward(right)));
            const end = port.clone().addScaledVector(outward(right), p.exit);
            const jack = v(LAPTOP.position.x + 161, 8, 38);
            const j = plug('jack', m, r);
            this.add(aimed(j.group, jack, v(1, 0, 0)));
            const jackEnd = jack.clone().add(v(j.exit, 0, 0));
            const points = [
                end,
                v(end.x - 3, 26, end.z - 12),
                v(end.x - 14, DESK_Y + r, end.z - 26),
                jitter(v(372, DESK_Y + r, -468), 5),
                jitter(v(318, DESK_Y + r, -392), 6),
                jitter(v(262, DESK_Y + r, -268), 6),
                jitter(v(214, DESK_Y + r, -150), 5),
                v(194, DESK_Y + r, -96),
                v(188, DESK_Y + r, -20),
                v(jackEnd.x + 8, DESK_Y + r + 1, 26),
                v(jackEnd.x + 2, jack.y - 1, 35),
                jackEnd,
            ];
            this.add(tube(points, r, m.softRubber));
        }

        // Speaker wire: right speaker terminals -> along the back of the desk -> left speaker
        {
            const r = 1.3;
            const from = back(right, -62, 28);
            const to = back(left, 62, 28);
            const a = plug('banana', m, r);
            const b = plug('banana', m, r);
            this.add(aimed(a.group, from, outward(right)), aimed(b.group, to, outward(left)));
            const aEnd = from.clone().addScaledVector(outward(right), a.exit);
            const bEnd = to.clone().addScaledVector(outward(left), b.exit);
            const points = [
                aEnd,
                v(aEnd.x - 4, 12, aEnd.z - 16),
                v(aEnd.x - 16, DESK_Y + r, aEnd.z - 40),
                jitter(v(330, DESK_Y + r, -512), 4),
                jitter(v(170, DESK_Y + r, -526), 6),
                jitter(v(-20, DESK_Y + r, -518), 6),
                jitter(v(-190, DESK_Y + r, -530), 6),
                jitter(v(-340, DESK_Y + r, -508), 4),
                v(bEnd.x + 16, DESK_Y + r, bEnd.z - 40),
                v(bEnd.x + 4, 12, bEnd.z - 16),
                bEnd,
            ];
            this.add(tube(points, r, m.speakerWire));
        }
    }

    /** Moon lamp: USB power from the back of its base to the floor strip. */
    private buildMoonLamp(m: Materials) {
        const r = 1.7;
        const { position, rotationY: yaw, rearPort } = MOON_LAMP;
        const port = local(position, yaw, rearPort.x, rearPort.y, rearPort.z);
        const outward = v(0, 0, -1).applyAxisAngle(v(0, 1, 0), yaw);
        const p = plug('usbc', m, r);
        this.add(aimed(p.group, port, outward));
        const end = port.clone().addScaledVector(outward, p.exit);
        const x = 652;
        const points = [
            end,
            v(end.x + 3, DESK_Y + r + 3, end.z - 12),
            v(end.x + 9, DESK_Y + r, end.z - 32),
            jitter(v(650, DESK_Y + r, -168), 6),
            jitter(v(657, DESK_Y + r, -330), 6),
            v(646, DESK_Y + r, -470),
            ...overBackEdge(x, r, -2),
            ...downToFloor(x, r, STRIP.x + 35),
        ];
        const lead = tube(points, r, m.softRubber);
        lead.name = 'MoonLampPowerCable';
        this.add(lead);
        this.socket(points[points.length - 1], STRIP.x + 35, r, m);
    }

    /** A plain power strip lying on the floor behind the desk. */
    private buildStrip(m: Materials) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(STRIP.length, STRIP.height, STRIP.width), m.strip);
        strip.name = 'PowerStrip';
        strip.position.set(STRIP.x, FLOOR_Y + STRIP.height / 2, STRIP.z);
        strip.castShadow = true;
        strip.receiveShadow = true;
        this.add(strip);
        // Its own lead runs off along the wall to an outlet out of view
        const r = 2.6;
        const from = v(STRIP.x + STRIP.length / 2, FLOOR_Y + 9, STRIP.z);
        this.add(tube([
            from,
            v(from.x + 30, FLOOR_Y + r, STRIP.z - 4),
            v(from.x + 260, FLOOR_Y + r, WALL_Z + 30),
            v(from.x + 900, FLOOR_Y + r, WALL_Z + 26),
        ], r, m.rubber));
    }

    /** A mains plug sitting in the strip at `socketX`, joined to the end of a cable. */
    private socket(cableEnd: V, socketX: number, r: number, m: Materials) {
        const top = FLOOR_Y + STRIP.height;
        const body = new THREE.Mesh(new THREE.BoxGeometry(18, 22, 26), m.plug);
        body.position.set(socketX, top + 11, STRIP.z);
        body.castShadow = true;
        body.receiveShadow = true;
        this.add(body);
        // Short tail from the plug's front face down to where the floor run ends
        this.add(tube([
            v(socketX, top + 8, STRIP.z + 13),
            v(socketX, top + 2, STRIP.z + 22),
            v(socketX + (cableEnd.x - socketX) * 0.4, FLOOR_Y + r + 4, cableEnd.z + 2),
            cableEnd,
        ], r, m.rubber));
    }
}
