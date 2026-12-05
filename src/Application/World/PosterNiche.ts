import * as THREE from 'three';
import Application from '../Application';
import { WALL_Z } from './SceneLayout';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Easter egg (the 911 poster, centre of the car row): click it and the
 * poster rolls up from the bottom like a blind, held by its two top pins,
 * into a tube just under them, uncovering a small compartment cut into the
 * wall. Inside, a kyber crystal floats and turns, lighting the recess
 * amber. Click the poster (or the open niche) again and it unrolls.
 *
 * - The roll is done in the vertex shader of the sheet, its back and the
 *   print (and the sheet's shadow), so they curl as one piece of paper, the
 *   white back on the outside.
 * - The wall is one continuous surface, so the recess is a stencil "hole":
 *   an invisible quad marks the opening, the wall is not drawn there, and
 *   the inside of a box set into the wall shows through.
 * - The crystal is built in code: a faceted, elongated hexagonal crystal in
 *   warm amber (the room's golden hour, held in a stone) with a bright core,
 *   a layered glow, a few motes drifting round it and its own light. A soft
 *   aura and a faint warm wash spill out of the opening onto the wall. Nothing is
 *   stored; every visit starts with the poster down.
 */

const POSTER = 'porsche-911';
const OPENING = { width: 150, height: 200, depth: 80 };
// How long the poster takes to roll up (or down)
const ROLL = { seconds: 1.6 };
// The roll: round a core this wide (mm), up to just under the pins
const CURL = { radius: 11, belowTop: 28 };

/** Adds the curl to a material's vertex shader (shared uniforms). */
function curlable(material: THREE.Material, uniforms: { uRollY: { value: number }; uR0: { value: number } }, key: string) {
    material.onBeforeCompile = shader => {
        shader.uniforms.uRollY = uniforms.uRollY;
        shader.uniforms.uR0 = uniforms.uR0;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
                uniform float uRollY;
                uniform float uR0;`)
            .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
                {
                    float curlS = uRollY - position.y;
                    // The front faces the curl's axis once it turns over
                    if (curlS > 0.0) { float curlT = curlS / uR0; objectNormal = vec3(objectNormal.x, sin(curlT), cos(curlT)); }
                }`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                {
                    // Self-contained: depth (shadow) shaders skip the normal chunk
                    float curlS = uRollY - position.y;
                    if (curlS > 0.0) {
                        float curlT = curlS / uR0;
                        // A little wider as it goes round, so paper never meets paper
                        float curlR = uR0 + 0.9 * curlT / 6.2832;
                        transformed.y = uRollY - curlR * sin(curlT);
                        transformed.z = uR0 - curlR * cos(curlT) + transformed.z * cos(curlT);
                    }
                }`);
    };
    material.customProgramCacheKey = () => `poster-curl-${key}`;
}
// Amber suits the sage wall, walnut and brass; 0x5fd3c4 (soft teal) also sits well
const CRYSTAL = { glow: 0xffa53a, body: 0xc9741c, core: 0xfff1cf, scale: 1.35 };
const MOTES = 26;

/** A soft round gradient, for glows and motes. */
function radial(stops: [number, string][]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d') as CanvasRenderingContext2D;
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
}

/** An elongated hexagonal crystal, pointed at both ends, flat-faceted. */
function crystalGeometry(scale = 1) {
    const profile = [[0, -30], [7.5, -17], [8.6, -4], [8.2, 14], [0, 32]].map(([r, y]) => new THREE.Vector2(r * scale, y * scale));
    const geometry = new THREE.LatheGeometry(profile, 6).toNonIndexed();
    geometry.computeVertexNormals();
    return geometry;
}

export default class PosterNiche {
    application: Application;
    open = false;
    /** The poster's parts (not its pins), gathered so they roll as one. */
    private slide = new THREE.Group();
    private uniforms = { uRollY: { value: -1e4 }, uR0: { value: CURL.radius } };
    private bottom = -149;
    /** The opening, as a click target while the niche is open (not drawn). */
    readonly target = new THREE.Mesh(new THREE.PlaneGeometry(OPENING.width, OPENING.height));
    private top = 149;
    private progress = 0;
    private lastTime = 0;
    private crystal = new THREE.Group();
    private glow!: THREE.Sprite;
    private aura!: THREE.Sprite;
    private spill!: THREE.Sprite;
    private light!: THREE.PointLight;
    private wash!: THREE.PointLight;
    private motes!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
    private moteSeeds: { radius: number; speed: number; phase: number; height: number; bob: number }[] = [];
    private core!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    private shell!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    private ready = false;

    constructor() {
        this.application = new Application();
        const scene = this.application.scene;
        const sheet = scene.getObjectByName(`Poster ${POSTER}: paper`) as THREE.Mesh | undefined;
        if (!sheet?.parent) return;
        const back = scene.getObjectByName(`Poster ${POSTER}: paper back`) as THREE.Mesh | undefined;
        const print = scene.getObjectByName(`Poster ${POSTER}: print`) as THREE.Mesh | undefined;
        const height = (sheet.geometry as THREE.PlaneGeometry).parameters.height;
        this.bottom = -height / 2 - 1;
        this.top = height / 2 - CURL.belowTop;
        this.uniforms.uRollY.value = this.bottom;
        curlable(sheet.material as THREE.Material, this.uniforms, 'paper');
        if (back) {
            // Its own copy of the back material (shared by every poster)
            back.material = (back.material as THREE.Material).clone();
            curlable(back.material as THREE.Material, this.uniforms, 'back');
        }
        if (print) curlable(print.material as THREE.Material, this.uniforms, 'print');
        const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
        curlable(depth, this.uniforms, 'depth');
        sheet.customDepthMaterial = depth;
        // Sheet, back, print and pins move together. The group sits at the
        // posters' origin, so each part keeps its own position (the hover lift
        // in SceneSecrets still works on them).
        const parent = sheet.parent;
        this.slide.name = `Poster ${POSTER} (rolling)`;
        parent.add(this.slide);
        // The pins stay in the wall when the rolled poster comes away
        for (const part of parent.children.filter(child => child.name.startsWith(`Poster ${POSTER}:`) && !child.name.endsWith(': pin'))) this.slide.add(part);

        // The opening, centred behind the sheet
        const sheetWorld = sheet.getWorldPosition(new THREE.Vector3());
        const centre = new THREE.Vector3(sheetWorld.x, sheetWorld.y - 12, WALL_Z);
        const portal = new THREE.Mesh(
            new THREE.PlaneGeometry(OPENING.width, OPENING.height),
            new THREE.MeshBasicMaterial({
                colorWrite: false, depthWrite: false,
                stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
            })
        );
        portal.name = 'Niche opening (stencil)';
        portal.position.copy(centre).setZ(WALL_Z + 0.3);
        portal.renderOrder = -10;
        this.target.position.copy(centre).setZ(WALL_Z + 1);
        this.target.updateMatrixWorld();
        portal.raycast = () => {};
        scene.add(portal);
        // The wall is not drawn inside the opening
        const wall = scene.getObjectByName('SeamlessStudioSweep') as THREE.Mesh | undefined;
        if (wall) {
            const material = wall.material as THREE.Material;
            material.stencilWrite = true;
            material.stencilRef = 1;
            material.stencilFunc = THREE.NotEqualStencilFunc;
            material.stencilZPass = THREE.KeepStencilOp;
        }

        // The recess: the inside of a box set into the wall, a little darker than the wall
        const recess = new THREE.Mesh(
            new THREE.BoxGeometry(OPENING.width, OPENING.height, OPENING.depth),
            // Darker than the wall: the wall would shade a real recess from the sun
            new THREE.MeshStandardMaterial({ color: new THREE.Color(0x3c433e).convertSRGBToLinear(), roughness: 0.95, side: THREE.BackSide, envMapIntensity: 0.1 })
        );
        recess.name = 'Wall niche';
        recess.position.copy(centre).setZ(WALL_Z - OPENING.depth / 2);
        recess.receiveShadow = true;
        recess.raycast = () => {};
        scene.add(recess);

        // The crystal
        const k = CRYSTAL.scale;
        this.shell = new THREE.Mesh(crystalGeometry(k), new THREE.MeshStandardMaterial({
            color: new THREE.Color(CRYSTAL.body).convertSRGBToLinear(),
            emissive: new THREE.Color(CRYSTAL.glow).convertSRGBToLinear(),
            emissiveIntensity: 1,
            roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.86, flatShading: true, envMapIntensity: 0.9,
        }));
        this.core = new THREE.Mesh(crystalGeometry(0.55 * k), new THREE.MeshBasicMaterial({
            color: CRYSTAL.core, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
        }));
        const sprite = (texture: THREE.Texture, size: number) => {
            const s = new THREE.Sprite(new THREE.SpriteMaterial({
                map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0,
            }));
            s.scale.set(size, size, 1);
            s.raycast = () => {};
            return s;
        };
        // A tight bright halo and a wide, soft aura inside the recess
        this.glow = sprite(radial([[0, 'rgba(255,240,200,0.95)'], [0.35, 'rgba(255,170,70,0.45)'], [1, 'rgba(255,130,40,0)']]), 100);
        this.aura = sprite(radial([[0, 'rgba(255,200,120,0.5)'], [0.5, 'rgba(255,150,60,0.16)'], [1, 'rgba(255,120,40,0)']]), 260);
        // Motes drifting round the crystal
        const moteGeometry = new THREE.BufferGeometry();
        moteGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
        this.motes = new THREE.Points(moteGeometry, new THREE.PointsMaterial({
            map: radial([[0, 'rgba(255,245,215,1)'], [0.4, 'rgba(255,190,100,0.5)'], [1, 'rgba(255,150,60,0)']]),
            size: 5, sizeAttenuation: true, color: 0xffffff, transparent: true, opacity: 0,
            depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        }));
        this.motes.frustumCulled = false;
        this.motes.raycast = () => {};
        for (let i = 0; i < MOTES; i++) {
            this.moteSeeds.push({ radius: 18 + Math.random() * 30, speed: 0.25 + Math.random() * 0.5, phase: Math.random() * Math.PI * 2, height: (Math.random() - 0.5) * 120, bob: Math.random() * Math.PI * 2 });
        }
        for (const part of [this.shell, this.core]) part.raycast = () => {};
        this.crystal.add(this.aura, this.shell, this.core, this.glow);
        this.crystal.name = 'Kyber crystal';
        this.crystal.position.copy(centre).setZ(WALL_Z - OPENING.depth * 0.45);
        this.crystal.rotation.z = 0.12;
        this.crystal.visible = false;
        scene.add(this.crystal);
        this.motes.position.copy(this.crystal.position);
        this.motes.visible = false;
        scene.add(this.motes);
        // In front of the wall: the glow spilling out of the opening
        this.spill = sprite(radial([[0, 'rgba(255,190,110,0.32)'], [0.45, 'rgba(255,150,60,0.12)'], [1, 'rgba(255,120,40,0)']]), 330);
        this.spill.position.copy(centre).setZ(WALL_Z + 4);
        this.spill.visible = false;
        scene.add(this.spill);
        // Always in the scene at zero when closed: toggling never recompiles.
        // One inside lights the recess; one in front washes the wall around it.
        this.light = new THREE.PointLight(new THREE.Color(CRYSTAL.glow), 0, 380, 2);
        this.light.position.copy(this.crystal.position).setZ(WALL_Z - OPENING.depth * 0.25);
        this.wash = new THREE.PointLight(new THREE.Color(CRYSTAL.glow), 0, 520, 2);
        this.wash.position.copy(centre).setZ(WALL_Z + 90);
        scene.add(this.light, this.wash);
        this.ready = true;
    }

    /** Click on the 911 poster: roll it up (or back down). */
    toggle() {
        if (!this.ready) return false;
        this.open = !this.open;
        return this.open;
    }

    update() {
        if (!this.ready) return;
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        const target = this.open ? 1 : 0;
        if (this.progress !== target) {
            const step = prefersReducedMotion() ? 1 : dt / ROLL.seconds;
            this.progress = this.open ? Math.min(1, this.progress + step) : Math.max(0, this.progress - step);
        }
        // Rolls up under the pins (and down again)
        const p = this.progress;
        this.uniforms.uRollY.value = THREE.MathUtils.lerp(this.bottom, this.top, p * p * (3 - 2 * p));

        // The crystal wakes as the poster clears it
        const lit = THREE.MathUtils.smoothstep(this.progress, 0.35, 1);
        const shown = this.progress > 0.02;
        this.crystal.visible = this.motes.visible = this.spill.visible = shown;
        if (!shown) { this.light.intensity = this.wash.intensity = 0; return; }
        // A slow breath, with a faint shimmer on top
        const still = prefersReducedMotion();
        const pulse = still ? 1 : 0.82 + 0.14 * Math.sin(now * 1.7) + 0.04 * Math.sin(now * 7.3);
        this.light.intensity = 1.9 * lit * pulse;
        this.wash.intensity = 0.55 * lit * pulse;
        // Kept below the point where the stone's facets wash out
        this.glow.material.opacity = 0.5 * lit * pulse;
        this.aura.material.opacity = 0.7 * lit * pulse;
        this.aura.scale.setScalar(260 * (0.94 + 0.08 * pulse));
        this.spill.material.opacity = 0.8 * lit * pulse;
        this.core.material.opacity = 0.55 * lit;
        this.shell.material.emissiveIntensity = 0.2 + 0.65 * lit * pulse;
        this.motes.material.opacity = 0.85 * lit;
        if (!still) {
            this.crystal.rotation.y = now * 0.5;
            this.crystal.position.y = this.light.position.y + Math.sin(now * 1.3) * 4;
        }
        // Motes circle the crystal, rising and falling
        const positions = this.motes.geometry.attributes.position as THREE.BufferAttribute;
        this.moteSeeds.forEach((m, i) => {
            const a = m.phase + (still ? 0 : now * m.speed);
            const depth = Math.sin(a) * Math.min(m.radius, OPENING.depth * 0.4);
            positions.setXYZ(i, Math.cos(a) * m.radius, m.height * 0.8 + Math.sin(now * 0.6 + m.bob) * 10, depth);
        });
        positions.needsUpdate = true;
    }
}
