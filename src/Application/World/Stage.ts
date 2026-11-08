import * as THREE from 'three';
import Application from '../Application';
import createWallPosters from './WallPosters';
import { createStudioSweep } from './StudioEnvironment';

/** A lightweight, open cyclorama; the desk and its baked materials stay intact. */
export default class Stage {
    group: THREE.Group;
    constructor() {
        const application = new Application();
        this.group = new THREE.Group();
        this.group.name = 'Stage';
        this.group.add(createStudioSweep(), createWallPosters());
        application.scene.add(this.group);
    }
}
