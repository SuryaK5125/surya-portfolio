import * as THREE from 'three';
import { FLOOR_PLANTS, FLOOR_Y } from './SceneLayout';

export function createFloorPlants(model: THREE.Group): THREE.Group {
    for (const [name, placement] of Object.entries(FLOOR_PLANTS)) {
        const plant = model.getObjectByName(name);
        if (!plant) throw new Error(`Missing floor plant group: ${name}`);
        plant.position.set(placement.x, FLOOR_Y, placement.z);
        plant.rotation.y = placement.rotationY;
        plant.scale.copy(placement.scale);
    }

    model.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        const material = object.material as THREE.MeshStandardMaterial;
        object.castShadow = true;
        object.receiveShadow = true;
        object.raycast = () => {};
        if (material.map && material.alphaTest > 0) {
            // Three r137's spot shadow pass does not copy the base-color map.
            // Sample the same alpha mask in depth to avoid rectangular shadows.
            object.customDepthMaterial = new THREE.MeshDepthMaterial({
                depthPacking: THREE.RGBADepthPacking,
                map: material.map,
                alphaTest: material.alphaTest,
            });
        }
    });
    return model;
}
