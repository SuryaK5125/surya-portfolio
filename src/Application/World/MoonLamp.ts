import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MOON_LAMP } from './SceneLayout';

const RADIUS = 66;
const BASE_HEIGHT = 23;
const MAGNET_HEIGHT = 1.4;
const GAP = 25;
const MOON_Y = BASE_HEIGHT + MAGNET_HEIGHT + GAP + RADIUS;
const INITIAL_YAW = -Math.PI / 2 + .1;
const TURN_PER_SECOND = 2 * Math.PI / 90; // one turn every 90 s
const colour = (hex: number) => new THREE.Color(hex).convertSRGBToLinear();

export default class MoonLamp {
    readonly group = new THREE.Group();
    private readonly moon: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>;
    private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    private phase = 0;

    constructor(colorMap?: THREE.Texture, normalMap?: THREE.Texture) {
        this.group.name = 'MoonLamp';
        this.group.position.copy(MOON_LAMP.position);
        this.group.rotation.y = MOON_LAMP.rotationY;

        const casing = new THREE.MeshStandardMaterial({ color: colour(0x262728), roughness: .61, envMapIntensity: .24 });
        const top = new THREE.MeshStandardMaterial({ color: colour(0x3a3a38), roughness: .76, envMapIntensity: .20 });
        const accent = new THREE.MeshStandardMaterial({ color: colour(0x78736a), metalness: .72, roughness: .52, envMapIntensity: .24 });
        const base = new THREE.Mesh(new RoundedBoxGeometry(152, BASE_HEIGHT, 142, 2, 4.5), casing);
        base.name = 'MoonLampBase';
        base.position.y = BASE_HEIGHT / 2;
        base.castShadow = true;
        base.receiveShadow = true;
        const magnet = new THREE.Mesh(new THREE.CylinderGeometry(44, 44, MAGNET_HEIGHT, 48), top);
        magnet.position.y = BASE_HEIGHT + MAGNET_HEIGHT / 2;
        magnet.receiveShadow = true;
        const rim = new THREE.Mesh(new THREE.RingGeometry(44, 45.1, 48), accent);
        rim.rotation.x = -Math.PI / 2;
        rim.position.y = BASE_HEIGHT + MAGNET_HEIGHT - .16;
        rim.receiveShadow = true;
        const button = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1.1, 20), accent);
        button.position.set(0, BASE_HEIGHT + .35, 57);
        const indicator = new THREE.MeshStandardMaterial({ color: colour(0x5f5143), roughness: .55 });
        const led = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, .7, 12), indicator);
        led.position.set(0, BASE_HEIGHT + .94, 57);
        this.group.add(base, magnet, rim, button, led);

        for (const map of [colorMap, normalMap]) if (map) map.wrapS = THREE.RepeatWrapping;
        if (normalMap) normalMap.encoding = THREE.LinearEncoding;
        const globe = new THREE.MeshStandardMaterial({
            color: colour(0xd0ccc5), map: colorMap ?? null, normalMap: normalMap ?? null,
            normalScale: new THREE.Vector2(.8, .8), roughness: .88, envMapIntensity: .18,
            emissive: colour(0xffebcf), emissiveMap: colorMap ?? null, emissiveIntensity: colorMap ? .24 : .09,
        });
        globe.onBeforeCompile = shader => {
            // Interior diffusion softens the difference in transmission between maria and highlands.
            shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
                #ifdef USE_EMISSIVEMAP
                    float lunarAlbedo = dot(texture2D(emissiveMap, vUv).rgb, vec3(.2126, .7152, .0722));
                    totalEmissiveRadiance *= .28 + lunarAlbedo * .78;
                #endif
            `);
        };
        this.moon = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 48, 32), globe);
        this.moon.name = 'LunarGlobe';
        this.moon.position.y = MOON_Y;
        this.moon.rotation.y = INITIAL_YAW;
        this.moon.rotation.z = -.10;
        this.moon.castShadow = true;
        this.moon.receiveShadow = true;
        this.group.add(this.moon);
    }

    update(delta: number) {
        if (this.motion.matches) return;
        this.phase += THREE.MathUtils.clamp(delta, 0, 50) / 1000;
        this.moon.position.y = MOON_Y + .85 * Math.sin(this.phase * 2 * Math.PI / 9.5);
        this.moon.rotation.y = INITIAL_YAW + (this.phase * TURN_PER_SECOND) % (2 * Math.PI);
    }
}
