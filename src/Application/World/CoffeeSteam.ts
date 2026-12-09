import * as THREE from 'three';
import Application from '../Application';
import { paneRects } from './WindowLight';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Steam from the coffee: thin, curling filaments that rise, lean with the air
 * from the window, thin out and vanish. Drawn as two camera-facing (about the
 * vertical axis) sheets whose wisps come from domain-warped noise advected
 * upwards. Time only ever moves forward through the noise, so the pattern
 * never repeats. Each fragment traces its ray to the sun through the window:
 * inside a beam the steam lights up warm (more when back-lit), in shade it is
 * a faint cool grey. No depth writes, fixed draw order, no textures.
 */

const PANE_COUNT = paneRects().length;
const WHITE = new THREE.Color(0xffffff);
// A healing-potion swirl (Minecraft theme only), lit and in shade
const POTION = new THREE.Color(0xff5fd2);
const POTION_SHADE = new THREE.Color(0x9b4fa6);
const WIDTH = 120; // mm
const HEIGHT = 250;

const VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uSeed;
uniform float uOpacity;
uniform float uSunStrength;
uniform vec3 uSunColour;
uniform vec3 uShadeColour;
uniform vec3 uSun;
uniform mat4 uWindowInverse;
uniform vec4 uPanes[${PANE_COUNT}];
uniform float uRadius;
uniform float uBoost;
varying vec2 vUv;
varying vec3 vWorld;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return v;
}
float paneMask(vec2 p) {
    float m = 0.0;
    for (int i = 0; i < ${PANE_COUNT}; i++) {
        vec4 r = uPanes[i];
        vec2 inside = smoothstep(r.xy, r.xy + 30.0, p) * (1.0 - smoothstep(r.zw - 30.0, r.zw, p));
        m = max(m, inside.x * inside.y);
    }
    return m;
}

void main() {
    float t = uTime;
    float h = vUv.y;                       // 0 at the coffee, 1 at the top
    vec2 p = vec2((vUv.x - 0.5) * ${WIDTH.toFixed(1)}, h * ${HEIGHT.toFixed(1)});

    // The plume's spine wanders: slow air from the window, more freedom higher up
    float lean = pow(h, 1.35);
    float sway = (fbm(vec2(t * 0.045 + uSeed, h * 1.6 - t * 0.09)) - 0.5) * 70.0 * lean
               + (fbm(vec2(t * 0.11 + uSeed * 2.0, 3.0)) - 0.5) * 14.0 * lean
               + 9.0 * lean;                // a steady drift away from the window
    float x = p.x - sway;

    // Rising, curling filaments: noise advected upwards with domain warping
    float rise = t * 15.0;
    vec2 q = vec2(x * 0.042, (p.y - rise) * 0.019) + uSeed;
    vec2 warp = vec2(fbm(q * 1.3 + vec2(0.0, t * 0.05)), fbm(q * 1.3 + vec2(5.2, -t * 0.04)));
    float wisps = fbm(q + warp * 1.6);
    float strands = smoothstep(0.44, 0.74, wisps) * (0.55 + 0.45 * smoothstep(0.35, 0.7, fbm(q * 2.7 - warp)));
    // A faint vapour veil beneath the filaments, so the plume has body, not just threads
    float veil = smoothstep(0.38, 0.72, fbm(q * 0.6 + warp * 0.8)) * 0.32;
    strands += veil;

    // Width: born narrow over the coffee, spreading as it rises
    float spread = mix(uRadius * 0.75,${(WIDTH * 0.42).toFixed(1)}, smoothstep(0.0, 0.9, h)) * (1.0 + 0.3 * uBoost);
    float column = exp(-pow(x / spread, 2.0) * 1.6);

    // Breath: puffs of more and less steam travel up the column, irregularly
    float breath = 0.45 + 0.55 * smoothstep(0.25, 0.75, fbm(vec2(t * 0.07 - p.y * 0.004, uSeed * 3.1)));

    // Appear just above the surface, thin out and vanish towards the top
    // (a soft start: no bright stem where the plume leaves the coffee)
    float life = smoothstep(0.015, 0.15, h) *(1.0 - smoothstep(0.3 + 0.2 * uBoost, 0.95 + 0.05 * uBoost, h)) * mix(1.0, 0.45, h);
    // A puff (click on the mug): fuller, taller, a little wider
    float density = strands * column * breath * life * (1.0 + 1.5 * uBoost);

    // Light: through which pane (if any) does the sun reach this point?
    vec3 sun = (uWindowInverse * vec4(uSun, 1.0)).xyz;
    vec3 here = (uWindowInverse * vec4(vWorld, 1.0)).xyz;
    float k = sun.z / (sun.z - here.z);
    float lit = (k > 0.0 && k < 1.0) ? paneMask(mix(sun.xy, here.xy, k)) : 0.0;
    vec3 toEye = normalize(cameraPosition - vWorld);
    vec3 fromSun = normalize(vWorld - uSun);
    float forward = pow(max(dot(toEye, fromSun), 0.0), 3.0);
    float sunlight = lit * uSunStrength * (0.75 + 1.1 * forward);
    vec3 colour = mix(uShadeColour, uSunColour, clamp(sunlight, 0.0, 1.0));

    // Seen from straight above the sheet is edge-on: fade it out there
    float edgeOn = 1.0 - smoothstep(0.7, 0.92, abs(toEye.y));
    float alpha = density * uOpacity * (0.8 + 0.45 * sunlight) * edgeOn;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(colour, alpha);
}
`;

export default class CoffeeSteam {
    application: Application;
    sheets: THREE.Mesh[] = [];
    private origin: THREE.Vector3;
    /** Seconds when the mug was clicked (a quick puff), or -1. */
    private puffedAt = -1;
    private potion = false;

    constructor(origin: THREE.Vector3, radius: number) {
        this.application = new Application();
        this.origin = origin.clone();
        const lighting = this.application.world.lighting;

        const geometry = new THREE.PlaneGeometry(WIDTH, HEIGHT, 1, 1);
        geometry.translate(0, HEIGHT / 2, 0);
        const panes = paneRects().map(r => new THREE.Vector4(r.x0, r.y0, r.x1, r.y1));
        const windowInverse = lighting.window.matrixWorld.clone().invert();

        // Two sheets: a fuller one behind and a fainter, finer one in front
        [[0.0, 1.0, -6], [7.3, 0.65, 6]].forEach(([seed, opacity, depth], index) => {
            const material = new THREE.ShaderMaterial({
                vertexShader: VERTEX,
                fragmentShader: FRAGMENT,
                uniforms: {
                    uTime: { value: 0 },
                    uSeed: { value: seed + Math.random() * 50 },
                    uOpacity: { value: opacity },
                    uSunStrength: { value: 1 },
                    uSunColour: { value: new THREE.Color(0xfff0dc) },
                    uShadeColour: { value: new THREE.Color(0xc3cbd2) },
                    uSun: { value: lighting.key.position.clone() },
                    uWindowInverse: { value: windowInverse },
                    uPanes: { value: panes },
                    uRadius: { value: radius },
                    uBoost: { value: 0 },
                },
                transparent: true,
                depthWrite: false,
                side: THREE.DoubleSide,
            });
            const sheet = new THREE.Mesh(geometry, material);
            sheet.name = 'CoffeeSteam';
            sheet.userData.depth = depth;
            // Fixed order: the back sheet always draws first, so they never swap
            sheet.renderOrder = 7 + index;
            sheet.frustumCulled = false;
            sheet.raycast = () => {};
            this.application.scene.add(sheet);
            this.sheets.push(sheet);
        });
        this.update();
        // ?debug only: lets the scene be inspected from the console
        if (new URLSearchParams(window.location.search).has('debug')) (window as unknown as { __scene: Application }).__scene = this.application;
    }

    private strength = 1;

    /** Where the coffee is (height) and how much it steams (0 none .. 1 a full hot mug). */
    setSource(y: number, strength: number) {
        this.origin.y = y;
        this.strength = strength;
    }

    /** Easter egg: clicking the mug sends up a quick puff of steam. */
    puff() {
        this.puffedAt = this.application.time.elapsed / 1000;
        this.potion = false;
    }

    /** In the laptop's Minecraft theme a sip is a potion: the puff swirls potion-pink. */
    potionPuff() {
        this.puff();
        this.potion = true;
    }

    /** 0..1: the quick puff after a click on the mug. */
    private boost() {
        if (this.puffedAt < 0) return 0;
        const t = this.application.time.elapsed / 1000 - this.puffedAt;
        if (t > 3.2) {
            this.puffedAt = -1;
            return 0;
        }
        return 0.85 * THREE.MathUtils.smoothstep(t, 0, 0.25) * (1 - THREE.MathUtils.smoothstep(t, 0.6, 3.2));
    }

    update() {
        const boost = this.boost();
        const camera = this.application.camera.instance;
        const lighting = this.application.world.lighting;
        const still = prefersReducedMotion();
        // Reduced motion: a single, quiet held frame of steam
        const time = still ? 37 : 37 + this.application.time.elapsed / 1000;
        const toCamera = Math.atan2(camera.position.x - this.origin.x, camera.position.z - this.origin.z);
        const sunColour = lighting.key.color;
        const potion = this.potion ? Math.min(1, boost * 1.25) : 0;
        for (const sheet of this.sheets) {
            sheet.visible = this.strength > 0.01;
            // Turn to face the camera about the vertical axis only
            sheet.rotation.set(0, toCamera, 0);
            sheet.position.copy(this.origin);
            sheet.translateZ(sheet.userData.depth);
            const uniforms = (sheet.material as THREE.ShaderMaterial).uniforms;
            uniforms.uTime.value = time;
            uniforms.uBoost.value = boost;
            // A potion swirl is thicker than steam, so its colour reads
            uniforms.uOpacity.value = (sheet.userData.baseOpacity ??= uniforms.uOpacity.value) * this.strength * (1 + 1.6 * potion);
            uniforms.uSunStrength.value = lighting.sunStrength;
            (uniforms.uSun.value as THREE.Vector3).copy(lighting.key.position);
            (uniforms.uSunColour.value as THREE.Color).copy(sunColour).lerp(WHITE, 0.45).lerp(POTION, potion * 0.85);
            const shade = (sheet.userData.baseShade ??= (uniforms.uShadeColour.value as THREE.Color).clone()) as THREE.Color;
            (uniforms.uShadeColour.value as THREE.Color).copy(shade).lerp(POTION_SHADE, potion * 0.85);
        }
    }
}
