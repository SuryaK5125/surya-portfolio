import * as THREE from 'three';
import Application from '../Application';
import CoffeeSteam from './CoffeeSteam';

/**
 * A hand-thrown stoneware mug of black coffee beside the laptop.
 *
 * - Body: a lathed profile resampled densely, then given the marks of the
 *   wheel: faint throwing ripples up the wall and a slightly out-of-round,
 *   leaning form. Original geometry, written here.
 * - Glaze: a charcoal glaze with an espresso undertone, dipped, so it stops in
 *   a wavy line above a raw, speckled clay foot. It thins to brown on the rim
 *   and pools darker and glossier near its edge. All in the fragment shader
 *   from object-space noise: no image textures.
 * - Coffee: a dark, wet surface a finger's width below the lip, with a faint
 *   warm meniscus where it meets the wall.
 *
 * Millimetres; base on y = 0.
 */

export const MUG = {
    // Between the laptop (about 7 cm to its right) and the Porsche's tail (about
    // 14 cm), in front of the left speaker. Sunlit on most visits (checked against
    // the window geometry), so the glaze takes the sun and the steam catches it.
    position: new THREE.Vector3(-272, 0, 178),
    // Handle towards the front left, clear of the laptop
    rotationY: THREE.MathUtils.degToRad(200),
    /** Height of the coffee surface. */
    coffeeY: 80,
};

// Outer silhouette (radius, height): trimmed foot, soft belly, slight
// inward turn below a rolled lip.
const OUTER: [number, number][] = [
    [36.2, 0], [38.9, 0.5], [40.3, 2.1], [40.9, 6], [41.3, 14], [41.9, 30],
    [42.1, 48], [41.8, 66], [41.2, 80], [40.9, 89], [41.1, 93.4],
];
// Lip and inner wall (radius, height), from the outer lip edge inwards and down
const LIP: [number, number][] = [[40.6, 95.2], [39.6, 95.9], [38.3, 95.6], [37.5, 94.2]];
const INNER: [number, number][] = [[37.2, 90], [37.4, 72], [37.3, 48], [36.7, 24], [35.2, 13], [32.5, 9.6], [24, 8.8], [0, 8.6]];

/** Catmull-Rom resample of a polyline, so ripples and shading have rows to live on. */
function resample(points: [number, number][], perSegment: number) {
    const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return curve.getPoints((points.length - 1) * perSegment);
}

/** Inner wall radius at a height, from the inner profile (for the coffee surface). */
function innerRadiusAt(y: number) {
    for (let i = 0; i < INNER.length - 1; i++) {
        const [r0, y0] = INNER[i];
        const [r1, y1] = INNER[i + 1];
        if ((y <= y0 && y >= y1) || (y >= y0 && y <= y1)) return r0 + (r1 - r0) * ((y - y0) / (y1 - y0 || 1));
    }
    return INNER[0][0];
}

const NOISE_GLSL = /* glsl */ `
float mugHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float mugNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mugHash(i), mugHash(i + vec3(1, 0, 0)), f.x),
                   mix(mugHash(i + vec3(0, 1, 0)), mugHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(mugHash(i + vec3(0, 0, 1)), mugHash(i + vec3(1, 0, 1)), f.x),
                   mix(mugHash(i + vec3(0, 1, 1)), mugHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

function linear(hex: number) {
    const c = new THREE.Color(hex).convertSRGBToLinear();
    return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`;
}

function createStoneware() {
    const material = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 1,
        metalness: 0,
        // A satin-gloss glaze: the studio environment is bright, so full clearcoat
        // made the charcoal body read as glass. Keep the sun's highlight, lose the haze.
        clearcoat: 0.5,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.14,
    });
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vMugPosition;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMugPosition = position;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\nvarying vec3 vMugPosition;\nfloat mugGlaze;\n${NOISE_GLSL}`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
    vec3 p = vMugPosition;
    float theta = atan(p.z, p.x);
    float radius = length(p.xz);
    bool inner = radius < 38.0 && p.y > 7.0;

    // Dipped glaze edge: a wavy, slightly sagging line above the foot
    float line = 17.0 + 1.9 * sin(3.0 * theta + 1.1) + 0.9 * sin(7.0 * theta + 0.4) + (mugNoise(p * 0.18) - 0.5) * 2.2;
    float glazed = inner ? 1.0 : smoothstep(line - 0.35, line + 0.35, p.y);
    mugGlaze = glazed;

    float grain = mugNoise(p * 0.9);
    float fine = mugNoise(p * 3.1);
    float broad = mugNoise(p * 0.07 + 3.0);

    // Glaze: charcoal with an espresso undertone, breaking brown where it thins
    vec3 glaze = mix(${linear(0x1d1512)}, ${linear(0x2c2019)}, broad * 0.8);
    float rim = smoothstep(92.0, 95.6, p.y) * (0.8 + 0.2 * broad);
    glaze = mix(glaze, ${linear(0x5a3d2a)}, rim * 0.5);
    // Pooling: thicker, darker band just above the glaze edge (outside only)
    float pool = inner ? 0.0 : (1.0 - smoothstep(line, line + 5.0, p.y)) * glazed;
    glaze = mix(glaze, ${linear(0x0f0c0b)}, pool * 0.7);
    // Iron spots breaking through the glaze
    float spots = smoothstep(0.86, 0.93, fine) * (0.6 + 0.4 * grain);
    glaze = mix(glaze, ${linear(0x5c4636)}, spots * 0.55);

    // Raw stoneware foot: warm sand clay with dark iron speckle and a faint flash
    vec3 clay = mix(${linear(0xb9a387)}, ${linear(0xa48b6e)}, grain * 0.7);
    clay = mix(clay, ${linear(0x4a3a2e)}, smoothstep(0.8, 0.9, fine));
    clay = mix(clay, ${linear(0x9c7558)}, (1.0 - smoothstep(line - 4.0, line, p.y)) * 0.0 + smoothstep(line - 3.0, line, p.y) * 0.35);

    diffuseColor.rgb = mix(clay, glaze, glazed);
    // Orange-peel glaze sheen varies a little; bare clay is matte and dry
    roughnessFactor = mix(0.86 + grain * 0.08, 0.2 + broad * 0.12 + spots * 0.15 - pool * 0.06, glazed);
}`)
            .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.clearcoat *= mugGlaze * (0.82 + 0.18 * mugNoise(vMugPosition * 0.5));`);
    };
    return material;
}

function createCoffeeMaterial() {
    // Radial meniscus: near-black centre, a thin warm ring where coffee climbs the wall
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, '#0d0604');
    gradient.addColorStop(0.86, '#120805');
    gradient.addColorStop(0.95, '#2a1509');
    gradient.addColorStop(1, '#3a200f');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshPhysicalMaterial({
        map,
        roughness: 0.05,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        reflectivity: 0.6,
        envMapIntensity: 0.32,
    });
}

/** Displaces a lathed body: throwing ripples and a gentle out-of-round, leaning form. */
function throwByHand(geometry: THREE.BufferGeometry, rippleOn: (radius: number, y: number) => number) {
    const position = geometry.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i);
        const radius = Math.hypot(v.x, v.z);
        if (radius < 0.01) continue;
        const theta = Math.atan2(v.z, v.x);
        const h = v.y / 95;
        const ripple = Math.sin(v.y * 0.62 + Math.sin(theta * 2 + 0.7) * 0.8) * 0.17 * rippleOn(radius, v.y);
        const round = 1 + 0.006 * Math.sin(theta * 2 + 0.9 + h * 1.2) + 0.003 * Math.sin(theta * 3 - 1.4);
        const scale = (radius * round + ripple) / radius;
        // A whisper of lean, more at the lip
        v.set(v.x * scale + h * h * 0.9, v.y, v.z * scale + h * h * 0.35);
        position.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals();
}

/** Lathe seams have duplicate columns; average their normals so no line shows. */
function weldSeam(geometry: THREE.BufferGeometry, segments: number, rows: number) {
    const normal = geometry.getAttribute('normal');
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let row = 0; row < rows; row++) {
        const first = row;
        const last = segments * rows + row;
        a.fromBufferAttribute(normal, first);
        b.fromBufferAttribute(normal, last);
        a.add(b).normalize();
        normal.setXYZ(first, a.x, a.y, a.z);
        normal.setXYZ(last, a.x, a.y, a.z);
    }
}

/** Coffee heights for 0, 1, 2 and 3 thirds (equal volumes: the mug is near-cylindrical). */
const LEVELS = [0, 1, 2, 3].map(third => 12 + (MUG.coffeeY - 12) * third / 3);
const BREW_POURS = [0.55, 1.75, 2.95]; // seconds into the brew sound when each third lands
const POUR_SECONDS = 0.9;

export default class CoffeeMug {
    group: THREE.Group;
    steam: CoffeeSteam;
    /** Thirds of coffee left: 3 full, 0 empty. */
    thirds = 3;
    private surface!: THREE.Mesh;
    private fullRadius = 1;
    private shownY = MUG.coffeeY;
    private brewStartedAt = -1;
    private application!: Application;

    constructor() {
        const application = new Application();
        this.application = application;
        const stoneware = createStoneware();

        // Inner floor -> inner wall -> lip -> outer wall -> foot -> underside to axis
        const profile = [
            ...resample([...INNER].reverse(), 4),
            ...resample([...LIP].reverse(), 3),
            ...resample([...OUTER].reverse(), 6).slice(1),
            new THREE.Vector2(0, 0.4),
        ];
        // Wound so faces point out of the clay: underside, outer wall, lip, inner
        // wall, floor. (The opposite order culls the outside and reads as glass.)
        const ordered = profile.reverse();
        const segments = 96;
        const body = new THREE.LatheGeometry(ordered, segments);
        throwByHand(body, (radius, y) => (radius > 39 && y > 3 && y < 92 ? 1 : radius < 38 && y > 12 && y < 90 ? 0.35 : 0));
        weldSeam(body, segments, ordered.length);

        this.group = new THREE.Group();
        this.group.name = 'CoffeeMug';

        const mug = new THREE.Mesh(body, stoneware);
        mug.castShadow = true;
        mug.receiveShadow = true;
        this.group.add(mug);

        // Handle: a pulled strap, flattened and slightly tapered, rooted in the wall
        const handlePath = new THREE.CatmullRomCurve3([
            new THREE.Vector3(39.6, 79, 0),
            new THREE.Vector3(55, 82.5, 0.4),
            new THREE.Vector3(66.5, 70, 0.6),
            new THREE.Vector3(66, 46, 0.3),
            new THREE.Vector3(55.5, 31, -0.2),
            new THREE.Vector3(40.4, 26, 0),
        ]);
        const handleGeometry = new THREE.TubeGeometry(handlePath, 72, 5.4, 18, false);
        // Flatten into a strap and taper towards the lower root
        const hp = handleGeometry.getAttribute('position');
        const centre = new THREE.Vector3();
        for (let i = 0; i < hp.count; i++) {
            const ring = Math.floor(i / 19);
            const t = ring / 72;
            handlePath.getPointAt(Math.min(t, 1), centre);
            const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
            const taper = 1 - 0.18 * t;
            hp.setXYZ(i, centre.x + (x - centre.x) * taper, centre.y + (y - centre.y) * taper, centre.z + (z - centre.z) * 0.62 * taper);
        }
        handleGeometry.computeVertexNormals();
        const handle = new THREE.Mesh(handleGeometry, stoneware);
        handle.castShadow = true;
        handle.receiveShadow = true;
        this.group.add(handle);

        // Coffee: a wet disc slightly larger than the inner wall, so its edge is
        // buried in the stoneware (no gap, no coplanar faces)
        const coffeeRadius = innerRadiusAt(MUG.coffeeY) + 0.9;
        const surface = new THREE.Mesh(new THREE.CircleGeometry(coffeeRadius, 96), createCoffeeMaterial());
        surface.rotation.x = -Math.PI / 2;
        surface.position.y = MUG.coffeeY;
        surface.receiveShadow = true;
        this.group.add(surface);
        this.surface = surface;
        this.fullRadius = coffeeRadius;

        this.group.position.copy(MUG.position);
        this.group.rotation.y = MUG.rotationY;
        this.group.traverse(object => { object.raycast = () => {}; });
        application.scene.add(this.group);

        // Steam lives in world space beside the mug, not in its group, so the
        // mug's contact shadow is measured from the stoneware alone.
        this.steam = new CoffeeSteam(new THREE.Vector3(MUG.position.x, MUG.coffeeY, MUG.position.z), coffeeRadius);
    }

    /** Double-click: a sip (a third down); on an empty mug, a fresh brew. Returns what happened. */
    drink(): 'sip' | 'brew' | null {
        if (this.brewStartedAt >= 0) return null;
        if (this.thirds > 0) {
            this.thirds -= 1;
            return 'sip';
        }
        this.brewStartedAt = this.application.time.elapsed / 1000;
        return 'brew';
    }

    get brewing() { return this.brewStartedAt >= 0; }

    update() {
        // A brew fills it a third at a time, in step with the machine's sound
        if (this.brewStartedAt >= 0) {
            const t = this.application.time.elapsed / 1000 - this.brewStartedAt;
            this.thirds = BREW_POURS.filter(at => t >= at + POUR_SECONDS * 0.5).length;
            if (t > BREW_POURS[2] + POUR_SECONDS) { this.thirds = 3; this.brewStartedAt = -1; }
        }
        // The surface eases to its level, narrowing with the wall towards the floor
        const goal = LEVELS[this.thirds];
        const ease = this.brewStartedAt >= 0 ? 2.2 : 4;
        this.shownY += (goal - this.shownY) * Math.min(1, ease * Math.min(0.1, this.application.time.delta / 1000));
        if (Math.abs(goal - this.shownY) < 0.05) this.shownY = goal;
        this.surface.position.y = this.shownY;
        this.surface.scale.setScalar((innerRadiusAt(Math.max(this.shownY, 9.6)) + 0.9) / this.fullRadius);
        this.surface.visible = this.shownY > 12.5;
        // Steam rises from the coffee, thinner as it cools down the mug; none when empty
        const heat = (this.shownY - 12) / (MUG.coffeeY - 12);
        this.steam.setSource(this.shownY, THREE.MathUtils.clamp(heat * 1.15, 0, 1));
        this.steam.update();
    }
}
