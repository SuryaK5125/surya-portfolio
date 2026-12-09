import * as THREE from 'three';

/**
 * Imported first, before any module creates a THREE.Color: keeps three r137's
 * colour handling after the upgrade to r164. Every colour and light level in
 * the room was tuned with hex/RGB values taken as-is, not converted from sRGB
 * to linear, so colour management stays off. Light intensities likewise keep
 * the legacy (non-physical) units: see Renderer.setInstance.
 */
THREE.ColorManagement.enabled = false;

/**
 * The room's reflections, as r137 applied them. Since r163, a standard
 * material lit by scene.environment has its own envMapIntensity replaced by
 * scene.environmentIntensity, which would undo every per-material level here
 * (the mug 0.14, cables 0.2, ...) and the weather's dimming (0.12 at night).
 * So scene.environment stays unset; instead a standard material without its
 * own envMap falls back to the room environment, exactly as r137 did, and
 * keeps its envMapIntensity.
 */
let roomEnvironment: THREE.Texture | null = null;
const ownEnvMap = new WeakMap<THREE.MeshStandardMaterial, THREE.Texture | null>();
Object.defineProperty(THREE.MeshStandardMaterial.prototype, 'envMap', {
    configurable: true,
    get(this: THREE.MeshStandardMaterial) {
        return ownEnvMap.get(this) ?? roomEnvironment;
    },
    set(this: THREE.MeshStandardMaterial, value: THREE.Texture | null) {
        ownEnvMap.set(this, value);
    },
});

/** Set once by Lighting, before any room material is first drawn. */
export function setRoomEnvironment(texture: THREE.Texture) {
    roomEnvironment = texture;
}
