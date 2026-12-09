import * as THREE from 'three';
import Application from '../Application';
import { showSceneToast } from '../UI/SceneToast';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * Easter egg (the two Japanese posters): each poster brings in the season it
 * portrays, and a second click on it returns the room to its golden hour.
 *
 * - 青い蘭 (blue orchid): winter.  ツバキ (camellia): spring.
 * - The poster's print takes the season's tint, the sunlight and sky fill lean
 *   towards it (still golden hour), the floor plants freshen or fade, and the
 *   next Ghost of Tsushima gust carries the season's petals or snow.
 * - The whole room view (the 3D canvas, never the laptop's own screen) takes
 *   a light colour grade, which eases in and out with the season.
 *
 * Everything blends over about a second and a half. Nothing is stored.
 */

type Look = { print: THREE.Color; sun: THREE.Color; sky: THREE.Color; plants: THREE.Color };
type Season = Look & { name: string; kanji: string; poster: string; leaves: number[]; grade: string };

const rgb = (r: number, g: number, b: number) => new THREE.Color(r, g, b);
const GOLDEN: Look = { print: rgb(1, 1, 1), sun: rgb(1, 1, 1), sky: rgb(1, 1, 1), plants: rgb(1, 1, 1) };
const GOLDEN_LEAVES = [0xa81e1a, 0xc0261d, 0xd23a22, 0x9a1b17, 0xb8301c, 0xe06a2a, 0xe8a23a, 0x7e1d16];
const NO_GRADE = 'saturate(1) brightness(1) contrast(1) hue-rotate(0deg)';

const SEASONS: Season[] = [
    {
        name: 'Winter', kanji: '冬', poster: 'blue-orchid',
        print: rgb(0.8, 0.89, 1.06), sun: rgb(0.86, 0.96, 1.14), sky: rgb(0.94, 1, 1.12), plants: rgb(0.82, 0.9, 0.96),
        leaves: [0xffffff, 0xf2f5f8, 0xe3e9ef, 0xd2dbe4],
        grade: 'saturate(0.72) brightness(1.05) contrast(0.95) hue-rotate(-8deg)',
    },
    {
        name: 'Spring', kanji: '春', poster: 'tsubaki',
        print: rgb(1.08, 0.82, 0.9), sun: rgb(1.03, 0.94, 1.0), sky: rgb(1.02, 0.97, 1.04), plants: rgb(0.95, 1.1, 0.9),
        leaves: [0xf7c6d4, 0xf2a7bd, 0xfbe3ea, 0xe88aa6, 0xfff4f7],
        grade: 'saturate(1.1) brightness(1.04) contrast(0.97) hue-rotate(-6deg)',
    },
];
const BLEND = 1.5; // seconds

export default class Seasons {
    application: Application;
    /** Applied by Lighting on top of the golden-hour sun and sky. */
    readonly sun = new THREE.Color(1, 1, 1);
    readonly sky = new THREE.Color(1, 1, 1);
    private plants = new THREE.Color(1, 1, 1);
    private prints: { [poster: string]: THREE.Color } = {};
    private from = { sun: new THREE.Color(), sky: new THREE.Color(), plants: new THREE.Color(), prints: {} as { [poster: string]: THREE.Color } };
    private active: Season | null = null;
    private startedAt = -1;
    private plantMaterials: { material: THREE.MeshStandardMaterial; base: THREE.Color }[] | null = null;

    constructor() {
        this.application = new Application();
        for (const season of SEASONS) this.prints[season.poster] = new THREE.Color(1, 1, 1);
        const canvas = this.application.renderer.instance.domElement;
        canvas.style.transition = prefersReducedMotion() ? 'none' : `filter ${BLEND}s ease`;
    }

    /**
     * The page-wide colour grade, as a CSS filter on the room's canvas. With no
     * season the filter is removed altogether once the fade back has finished,
     * so golden hour pays no compositing cost.
     */
    private gradeTimer: number | undefined;
    private grade(filter: string | null) {
        const canvas = this.application.renderer.instance.domElement;
        window.clearTimeout(this.gradeTimer);
        if (filter) {
            if (!canvas.style.filter || canvas.style.filter === 'none') {
                // Start the fade from a neutral filter, not from none
                canvas.style.filter = NO_GRADE;
                void canvas.offsetWidth;
            }
            canvas.style.filter = filter;
            return;
        }
        canvas.style.filter = NO_GRADE;
        this.gradeTimer = window.setTimeout(() => { if (!this.active) canvas.style.filter = 'none'; }, prefersReducedMotion() ? 0 : BLEND * 1000 + 100);
    }

    /** Has this poster a season? */
    static owns(poster: string) { return SEASONS.some(s => s.poster === poster); }

    /** Click on a Japanese poster: its season, or back to golden hour if it is already in. */
    toggle(poster: string) {
        const season = SEASONS.find(s => s.poster === poster);
        if (!season) return;
        this.from.sun.copy(this.sun);
        this.from.sky.copy(this.sky);
        this.from.plants.copy(this.plants);
        for (const key in this.prints) this.from.prints[key] = this.prints[key].clone();
        this.active = this.active === season ? null : season;
        this.startedAt = this.application.time.elapsed / 1000;
        this.application.world.leaves?.setPalette(this.active ? this.active.leaves : GOLDEN_LEAVES);
        this.grade(this.active ? this.active.grade : null);
        showSceneToast(this.active ? `${this.active.kanji}  ${this.active.name}` : 'Golden hour', 2400);
        if (prefersReducedMotion()) this.apply(1);
    }

    private materialsOfPlants() {
        if (this.plantMaterials) return this.plantMaterials;
        const list: { material: THREE.MeshStandardMaterial; base: THREE.Color }[] = [];
        const seen = new Set<THREE.Material>();
        this.application.scene.getObjectByName('FloorPlants')?.traverse(object => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            const material = mesh.material as THREE.MeshStandardMaterial;
            if (seen.has(material) || !material.color) return;
            seen.add(material);
            list.push({ material, base: material.color.clone() });
        });
        this.plantMaterials = list;
        return list;
    }

    private apply(t: number) {
        const look: Look = this.active || GOLDEN;
        this.sun.copy(this.from.sun).lerp(look.sun, t);
        this.sky.copy(this.from.sky).lerp(look.sky, t);
        this.plants.copy(this.from.plants).lerp(look.plants, t);
        for (const season of SEASONS) {
            // Only the active season's own poster is tinted
            const goal = this.active === season ? season.print : GOLDEN.print;
            const tint = this.prints[season.poster].copy(this.from.prints[season.poster]).lerp(goal, t);
            const print = this.application.scene.getObjectByName(`Poster ${season.poster}: print`) as THREE.Mesh | undefined;
            (print?.material as THREE.MeshStandardMaterial | undefined)?.color.copy(tint);
        }
        for (const { material, base } of this.materialsOfPlants()) material.color.copy(base).multiply(this.plants);
    }

    update() {
        if (this.startedAt < 0) return;
        const raw = (this.application.time.elapsed / 1000 - this.startedAt) / BLEND;
        const t = Math.min(1, raw);
        this.apply(t * t * (3 - 2 * t));
        if (raw >= 1) this.startedAt = -1;
    }
}
