import * as THREE from 'three';
import Application from '../Application';
import { paneRects } from './WindowLight';
import { WALL_Z } from './SceneLayout';
import type Lighting from './Lighting';
import UIEventBus from '../UI/EventBus';
import { prefersReducedMotion } from '../Utils/motion';

const PANE_COUNT = paneRects().length;
/** Recent pointer rays through the room, oldest replaced first. */
const TRAIL = 6;

/**
 * Dust drifting in the sunbeams. Each mote traces a ray back to the sun and
 * only shows when that ray passes through a pane of the (unseen) window, so
 * the dust is visible exactly inside the real window light and nowhere else.
 * Tiny additive points with no depth writes: no surfaces to fight with.
 *
 * Sweeping the pointer through a beam stirs it: the last few pointer rays
 * each carry an energy that swirls nearby motes around the ray and pushes
 * them aside, then fades, so the dust eddies and settles back on its path.
 */

const COUNT = 420;
// Volume the beams cross in front of the wall, over and beside the desk (mm).
// Kept close to the wall and desk, where the beams land: motes lit far out
// in the room show against shaded wall and read as stray white specks.
const VOLUME = { minX: -1500, maxX: 1100, minY: 40, maxY: 1500, minZ: -560, maxZ: 250 };

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform vec3 uSun;
uniform mat4 uWindowInverse;
uniform vec4 uPanes[${PANE_COUNT}];
uniform vec3 uRayOrigin[${TRAIL}];
uniform vec3 uRayDir[${TRAIL}];
uniform float uStir[${TRAIL}];
attribute vec4 aSeed;
varying float vLight;

vec3 stir(vec3 p) {
    for (int i = 0; i < ${TRAIL}; i++) {
        float energy = uStir[i];
        if (energy < 0.002) continue;
        vec3 axis = uRayDir[i];
        float along = dot(p - uRayOrigin[i], axis);
        vec3 centre = uRayOrigin[i] + axis * along;
        vec3 off = p - centre;
        float d = length(off);
        float near = energy * (1.0 - smoothstep(25.0, 210.0, d)) * step(0.0, along);
        float angle = near * (1.6 + aSeed.y * 1.8);
        // Rotate about the ray (Rodrigues), then push outward a little
        off = off * cos(angle) + cross(axis, off) * sin(angle);
        off *= 1.0 + near * 0.55;
        p = centre + off + axis * near * (aSeed.w - 0.5) * 60.0;
    }
    return p;
}

float paneMask(vec2 p) {
    float m = 0.0;
    for (int i = 0; i < ${PANE_COUNT}; i++) {
        vec4 r = uPanes[i];
        vec2 inside = smoothstep(r.xy, r.xy + 18.0, p) * (1.0 - smoothstep(r.zw - 18.0, r.zw, p));
        m = max(m, inside.x * inside.y);
    }
    return m;
}

void main() {
    vec3 range = vec3(${(VOLUME.maxX - VOLUME.minX).toFixed(1)}, ${(VOLUME.maxY - VOLUME.minY).toFixed(1)}, ${(VOLUME.maxZ - VOLUME.minZ).toFixed(1)});
    vec3 p = position;
    float t = uTime;
    // Slow settling with lazy eddies; wraps vertically and fades at the ends.
    float fall = 6.0 + aSeed.x * 10.0;
    float y = mod(p.y - ${VOLUME.minY.toFixed(1)} - t * fall, range.y);
    p.y = ${VOLUME.minY.toFixed(1)} + y;
    p.x += sin(t * (0.07 + aSeed.y * 0.08) + aSeed.z * 6.28) * (40.0 + aSeed.w * 60.0);
    p.z += cos(t * (0.05 + aSeed.x * 0.06) + aSeed.y * 6.28) * (30.0 + aSeed.z * 40.0);
    float ends = smoothstep(0.0, 0.12, y / range.y) * (1.0 - smoothstep(0.85, 1.0, y / range.y));
    p = stir(p);

    // Through which part of the window does the sun reach this mote?
    vec3 sun = (uWindowInverse * vec4(uSun, 1.0)).xyz;
    vec3 mote = (uWindowInverse * vec4(p, 1.0)).xyz;
    float k = sun.z / (sun.z - mote.z);
    vec2 hit = mix(sun.xy, mote.xy, k);
    float lit = (k > 0.0 && k < 1.0) ? paneMask(hit) : 0.0;

    // Seen from the camera, only dust in front of its own pool of light on
    // the wall reads as "dust in the sun"; a lit mote against shaded wall
    // reads as a stray white speck. Compare where this mote's sunbeam lands
    // on the wall with the wall point behind it, and fade the mismatches.
    vec3 beam = normalize(p - uSun);
    vec3 view = normalize(p - cameraPosition);
    float wall = ${WALL_Z.toFixed(1)};
    vec3 lands = p + beam * ((wall - p.z) / min(beam.z, -1e-3));
    vec3 behind = p + view * ((wall - p.z) / min(view.z, -1e-3));
    float inPool = beam.z < 0.0 ? 1.0 - smoothstep(140.0, 420.0, length(lands.xy - behind.xy)) : 0.0;

    // Glints as motes turn in the light
    float glint = 0.5 + 0.5 * sin(t * (0.6 + aSeed.w * 1.4) + aSeed.x * 40.0);
    vLight = lit * ends * glint * inPool;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // Soft, slightly larger points: a glint of dust, never a hard pixel
    gl_PointSize = (1.9 + aSeed.z * 2.6) * uPixelRatio * 2100.0 / -mv.z;
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uOpacity;
uniform float uStrength;
varying float vLight;
void main() {
    if (vLight < 0.01) discard;
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.0, 0.5, d);
    a *= a;
    gl_FragColor = vec4(uColour, a * vLight * uOpacity * uStrength);
}
`;

export default class DustMotes {
    application: Application;
    points: THREE.Points;
    uniforms: { [key: string]: THREE.IUniform };
    private window: THREE.Object3D;
    private lighting: Lighting;
    private tint = new THREE.Color();
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private last = { x: 0, y: 0, at: 0 };
    private next = 0;
    private inLaptop = false;
    private energy = new Array(TRAIL).fill(0);
    private lastUpdate = 0;

    constructor(lighting: Lighting) {
        this.application = new Application();
        this.lighting = lighting;
        this.window = lighting.window;
        const sun = lighting.key.position;

        // Deterministic, so every visit shows the same room
        let seed = 7;
        const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

        const positions = new Float32Array(COUNT * 3);
        const seeds = new Float32Array(COUNT * 4);
        for (let i = 0; i < COUNT; i++) {
            positions[i * 3] = VOLUME.minX + random() * (VOLUME.maxX - VOLUME.minX);
            positions[i * 3 + 1] = VOLUME.minY + random() * (VOLUME.maxY - VOLUME.minY);
            positions[i * 3 + 2] = VOLUME.minZ + random() * (VOLUME.maxZ - VOLUME.minZ);
            for (let j = 0; j < 4; j++) seeds[i * 4 + j] = random();
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
        // Motes move in the shader; keep them from being culled by the static bounds
        geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);

        this.uniforms = {
            uTime: { value: 0 },
            uPixelRatio: { value: this.application.renderer.instance.getPixelRatio() },
            uSun: { value: sun.clone() },
            uWindowInverse: { value: new THREE.Matrix4() },
            uPanes: { value: paneRects().map(r => new THREE.Vector4(r.x0, r.y0, r.x1, r.y1)) },
            uColour: { value: new THREE.Color(0xffe4bd) },
            uOpacity: { value: 0.85 },
            uStrength: { value: 1 },
            uRayOrigin: { value: Array.from({ length: TRAIL }, () => new THREE.Vector3()) },
            uRayDir: { value: Array.from({ length: TRAIL }, () => new THREE.Vector3(0, 0, -1)) },
            uStir: { value: new Array(TRAIL).fill(0) },
        };
        this.points = new THREE.Points(
            geometry,
            new THREE.ShaderMaterial({
                vertexShader: VERTEX,
                fragmentShader: FRAGMENT,
                uniforms: this.uniforms,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            })
        );
        this.points.name = 'DustMotes';
        this.points.renderOrder = 5;
        this.points.raycast = () => {};
        this.application.scene.add(this.points);
        UIEventBus.on('enterMonitor', () => { this.inLaptop = true; });
        UIEventBus.on('leftMonitor', () => { this.inLaptop = false; });
        document.addEventListener('mousemove', this.onMove);
        this.update();
    }

    private onMove = (event: MouseEvent) => {
        if (this.inLaptop || prefersReducedMotion() || (event as MouseEvent & { inComputer?: boolean }).inComputer) return;
        const now = performance.now();
        const dx = event.clientX - this.last.x, dy = event.clientY - this.last.y;
        const moved = Math.hypot(dx, dy);
        // A new trail point every ~40 px of travel or 70 ms, whichever comes later
        if (moved < 40 || now - this.last.at < 70) return;
        const speed = moved / Math.max(16, now - this.last.at); // px per ms
        this.last = { x: event.clientX, y: event.clientY, at: now };
        if (speed > 6) return; // a jump (pointer re-entering the window), not a sweep
        this.pointer.set(event.clientX / window.innerWidth * 2 - 1, 1 - event.clientY / window.innerHeight * 2);
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        const i = this.next;
        this.next = (this.next + 1) % TRAIL;
        (this.uniforms.uRayOrigin.value as THREE.Vector3[])[i].copy(this.raycaster.ray.origin);
        (this.uniforms.uRayDir.value as THREE.Vector3[])[i].copy(this.raycaster.ray.direction);
        this.energy[i] = Math.min(1, 0.25 + speed * 0.5);
    };

    update() {
        this.window.updateMatrixWorld();
        (this.uniforms.uWindowInverse.value as THREE.Matrix4).copy(this.window.matrixWorld).invert();
        this.uniforms.uPixelRatio.value = this.application.renderer.instance.getPixelRatio();
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastUpdate));
        this.lastUpdate = now;
        if (!prefersReducedMotion()) this.uniforms.uTime.value = now;
        // Each stir eases in, then settles over a couple of seconds
        const stirs = this.uniforms.uStir.value as number[];
        for (let i = 0; i < TRAIL; i++) {
            this.energy[i] *= Math.exp(-dt * 0.9);
            stirs[i] = THREE.MathUtils.lerp(stirs[i], this.energy[i], 1 - Math.exp(-dt * 5));
            if (stirs[i] < 0.002 && this.energy[i] < 0.002) stirs[i] = this.energy[i] = 0;
        }
        // Dust follows the sun: its position, its colour and passing cloud
        (this.uniforms.uSun.value as THREE.Vector3).copy(this.lighting.key.position);
        this.uniforms.uStrength.value = this.lighting.sunStrength;
        (this.uniforms.uColour.value as THREE.Color).copy(this.tint.copy(this.lighting.key.color).lerp(new THREE.Color(0xffffff), 0.35));
    }
}
