import * as THREE from 'three';
import Application from '../Application';
import UIEventBus from '../UI/EventBus';
import { FLOOR_PLANTS } from './SceneLayout';
import { prefersReducedMotion } from '../Utils/motion';

/**
 * The floor plants answer the pointer: pass over one and its leaves sway,
 * more towards the tips, then settle over a couple of seconds (silently).
 * A barely-there idle breeze keeps them from looking frozen.
 *
 * Done in the vertex shader of each plant mesh (and its shadow), in world
 * space, so the motion is the same however the model is scaled. Hovering is
 * a ray against each plant's bounds, cut short by anything in front of it.
 */

const IDLE = 0.12; // share of the hover sway that always plays
const SWAY_MM = 26; // at the tips, at full strength
const SETTLE = 1.6; // per second, how fast a sway dies away

type Plant = { name: string; box: THREE.Box3; amp: { value: number }; hovered: boolean };

export default class PlantSway {
    application: Application;
    private plants: Plant[] = [];
    private time = { value: 0 };
    private raycaster = new THREE.Raycaster();
    private pointer = new THREE.Vector2();
    private lastCheck = 0;
    private lastTime = 0;
    private inLaptop = false;

    constructor(model: THREE.Object3D) {
        this.application = new Application();
        model.updateMatrixWorld(true);
        for (const name of Object.keys(FLOOR_PLANTS)) {
            const group = model.getObjectByName(name);
            if (!group) continue;
            const box = new THREE.Box3().setFromObject(group);
            const amp = { value: 0 };
            const base = { value: box.min.y };
            const top = { value: box.max.y };
            group.traverse(object => {
                const mesh = object as THREE.Mesh;
                if (!mesh.isMesh) return;
                // Its own material, so each plant sways on its own
                mesh.material = (mesh.material as THREE.Material).clone();
                const patch = (material: THREE.Material, key: string) => {
                    material.onBeforeCompile = shader => {
                        Object.assign(shader.uniforms, { uSwayTime: this.time, uSwayAmp: amp, uSwayBase: base, uSwayTop: top });
                        shader.vertexShader = shader.vertexShader
                            .replace('#include <common>', `#include <common>
                                uniform float uSwayTime, uSwayAmp, uSwayBase, uSwayTop;`)
                            .replace('#include <begin_vertex>', `#include <begin_vertex>
                                {
                                    vec4 swayWorld = modelMatrix * vec4(transformed, 1.0);
                                    float swayH = smoothstep(uSwayBase, uSwayTop, swayWorld.y);
                                    float swayK = swayH * swayH;
                                    float swayPhase = uSwayTime * 2.3 + swayWorld.x * 0.012 + swayWorld.z * 0.009;
                                    vec3 swayOffset = vec3(sin(swayPhase), 0.0, cos(swayPhase * 0.8 + 1.3) * 0.6)
                                        * ${SWAY_MM.toFixed(1)} * swayK * uSwayAmp;
                                    // Back from world to the mesh's own frame
                                    transformed += inverse(mat3(modelMatrix)) * swayOffset;
                                }`);
                    };
                    material.customProgramCacheKey = () => `plant-sway-${key}`;
                };
                patch(mesh.material as THREE.Material, 'colour');
                if (mesh.customDepthMaterial) patch(mesh.customDepthMaterial, 'depth');
            });
            this.plants.push({ name, box, amp, hovered: false });
        }
        UIEventBus.on('enterMonitor', () => { this.inLaptop = true; });
        UIEventBus.on('leftMonitor', () => { this.inLaptop = false; });
        document.addEventListener('mousemove', this.onMove);
    }

    private onMove = (event: MouseEvent) => {
        if (this.inLaptop || (event as MouseEvent & { inComputer?: boolean }).inComputer) return;
        if ((event.target as HTMLElement).closest?.('#ui button, .scene-inspect, #drawer-controls')) return;
        const now = performance.now();
        if (now - this.lastCheck < 80) return;
        this.lastCheck = now;
        this.pointer.set(event.clientX / window.innerWidth * 2 - 1, 1 - event.clientY / window.innerHeight * 2);
        this.raycaster.setFromCamera(this.pointer, this.application.camera.instance);
        // The first real surface the pointer meets (the plants themselves take no rays)
        const first = this.raycaster.intersectObjects(this.application.scene.children, true)
            .find(h => (h.object as THREE.Mesh).isMesh && h.object.visible);
        const entry = new THREE.Vector3();
        for (const plant of this.plants) {
            const hit = this.raycaster.ray.intersectBox(plant.box, entry);
            const over = !!hit && (!first || entry.distanceTo(this.raycaster.ray.origin) < first.distance + 40);
            if (over && !plant.hovered && !prefersReducedMotion()) {
                plant.amp.value = 1;
            }
            plant.hovered = over;
        }
    };

    update() {
        const now = this.application.time.elapsed / 1000;
        const dt = Math.min(0.1, Math.max(0, now - this.lastTime));
        this.lastTime = now;
        if (prefersReducedMotion()) {
            for (const plant of this.plants) plant.amp.value = 0;
            return;
        }
        this.time.value = now;
        for (const plant of this.plants) {
            // Hovered plants keep moving a little; all settle back to the idle breeze
            const floor = plant.hovered ? 0.35 : IDLE;
            plant.amp.value = Math.max(floor, plant.amp.value * Math.exp(-SETTLE * dt));
        }
    }
}
