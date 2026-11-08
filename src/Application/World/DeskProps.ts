import * as THREE from 'three';
import Application from '../Application';
import { CHERRY_TREE, HEADPHONES } from './SceneLayout';

/** CC BY downloaded props, optimized by tools/model-pipeline. See ASSETS.md. */
export default class DeskProps {
    constructor() {
        const application = new Application();
        const { gltfModel } = application.resources.items;
        const tree = gltfModel.cherryTreeModel.scene;
        tree.name = 'CherryTree';
        tree.position.copy(CHERRY_TREE.position);
        tree.rotation.y = CHERRY_TREE.rotationY;
        const headphones = gltfModel.headphoneModel.scene;
        headphones.name = 'HeadphonesAndStand';
        headphones.position.copy(HEADPHONES.position);
        headphones.rotation.y = HEADPHONES.rotationY;
        [tree, headphones].forEach((model) => {
            model.traverse((child) => {
                if (!(child instanceof THREE.Mesh)) return;
                child.castShadow = true; child.receiveShadow = true;
                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach((material) => {
                    if (!(material instanceof THREE.MeshStandardMaterial)) return;
                    if (material.map) material.map.anisotropy = Math.min(8, application.renderer.instance.capabilities.getMaxAnisotropy());
                });
            });
            application.scene.add(model);
        });
        // Original ceramic planter, concealing the outdoor tree's buried roots.
        const planter = new THREE.Group();
        planter.name = 'CherryTreePlanter';
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(80, 67, 34, 40), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x222b2b).convertSRGBToLinear(), roughness: .45 }));
        pot.scale.z = .75; pot.position.y = 17;
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(73, 73, 3, 40), new THREE.MeshStandardMaterial({ color: new THREE.Color(0x30291d).convertSRGBToLinear(), roughness: 1 }));
        soil.scale.z = .75; soil.position.y = 33;
        planter.add(pot, soil); planter.position.copy(CHERRY_TREE.position);
        planter.traverse((child) => { if (child instanceof THREE.Mesh) {child.castShadow = true; child.receiveShadow = true;} });
        application.scene.add(planter);
    }
}
