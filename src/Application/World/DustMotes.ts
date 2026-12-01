import * as THREE from 'three';
import Application from '../Application';
import { paneRects } from './WindowLight';
import type Lighting from './Lighting';

const PANE_COUNT = paneRects().length;
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Dust drifting in the sunbeams. Each mote traces a ray back to the sun and
 * only shows when that ray passes through a pane of the (unseen) window, so
 * the dust is visible exactly inside the real window light and nowhere else.
 * Tiny additive points with no depth writes: no surfaces to fight with.
 */

const COUNT = 520;
// Volume the beams cross in front of the wall, over and beside the desk (mm).
const VOLUME = { minX: -1500, maxX: 1100, minY: 40, maxY: 1500, minZ: -560, maxZ: 900 };

const VERTEX = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform vec3 uSun;
uniform mat4 uWindowInverse;
uniform vec4 uPanes[${PANE_COUNT}];
attribute vec4 aSeed;
varying float vLight;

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

    // Through which part of the window does the sun reach this mote?
    vec3 sun = (uWindowInverse * vec4(uSun, 1.0)).xyz;
    vec3 mote = (uWindowInverse * vec4(p, 1.0)).xyz;
    float k = sun.z / (sun.z - mote.z);
    vec2 hit = mix(sun.xy, mote.xy, k);
    float lit = (k > 0.0 && k < 1.0) ? paneMask(hit) : 0.0;

    // Glints as motes turn in the light
    float glint = 0.55 + 0.45 * sin(t * (0.6 + aSeed.w * 1.4) + aSeed.x * 40.0);
    vLight = lit * ends * glint;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.0 + aSeed.z * 1.6) * uPixelRatio * 2100.0 / -mv.z;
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
    float a = 1.0 - smoothstep(0.05, 0.5, d);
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
            uOpacity: { value: 0.9 },
            uStrength: { value: 1 },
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
        this.update();
    }

    update() {
        this.window.updateMatrixWorld();
        (this.uniforms.uWindowInverse.value as THREE.Matrix4).copy(this.window.matrixWorld).invert();
        this.uniforms.uPixelRatio.value = this.application.renderer.instance.getPixelRatio();
        if (!prefersReducedMotion()) this.uniforms.uTime.value = this.application.time.elapsed / 1000;
        // Dust follows the sun: its position, its colour and passing cloud
        (this.uniforms.uSun.value as THREE.Vector3).copy(this.lighting.key.position);
        this.uniforms.uStrength.value = this.lighting.sunStrength;
        (this.uniforms.uColour.value as THREE.Color).copy(this.tint.copy(this.lighting.key.color).lerp(new THREE.Color(0xffffff), 0.35));
    }
}
