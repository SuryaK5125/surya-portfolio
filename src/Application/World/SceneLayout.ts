import * as THREE from 'three';

/**
 * Scene composition. World units are millimetres; the desk surface is y = 0
 * and the camera looks towards −Z (the wall).
 *
 * The laptop's screen frame comes from its GLB ("Screen" node), so only the
 * placement of the laptop itself is set here.
 */

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const deg = THREE.MathUtils.degToRad;

export const LAPTOP = {
    position: v(0, 0, 0),
    rotationY: 0,
};

// Temporary placeholder geometry (replaced by authored models in M5–M8)
export const DESK = { width: 1900, depth: 760, thickness: 32, centerZ: -20 };
export const WALL_Z = -420;
export const FLOOR_Y = -740;

export const SPEAKERS = {
    size: v(190, 320, 240),
    left: { position: v(-740, 0, -230), rotationY: deg(14) },
    right: { position: v(740, 0, -230), rotationY: deg(-14) },
};

export const AMPLIFIER = {
    size: v(435, 110, 290),
    position: v(-440, 0, -185),
    rotationY: deg(4),
};

export const FRAGRANCE_DISPLAY = {
    position: v(330, 0, -285),
    rotationY: deg(-8),
};

export const LEGO_CAR = {
    // LEGO 10295 is about 350 × 150 × 100 mm
    size: v(350, 100, 150),
    position: v(445, 0, -55),
    rotationY: deg(-24),
};

// Camera framing
export const CAMERA = {
    fov: 35,
    near: 5,
    far: 20000,
    desk: {
        position: v(0, 520, 1380),
        focalPoint: v(0, 130, -110),
        // Parallax (mm) at the edges of the viewport
        parallax: { position: v(90, 45, 0), focalPoint: v(45, 25, 0) },
        // Dolly back on narrow viewports so the desk still fits
        referenceAspect: 16 / 9,
    },
    idle: {
        focalPoint: v(0, 140, -120),
        radius: 1950,
        height: 720,
        heightBob: 140,
        sweep: deg(38),
    },
    loading: {
        position: v(-2600, 2600, 3600),
        focalPoint: v(0, 0, 0),
    },
    orbitStart: {
        position: v(-1300, 900, 1500),
        focalPoint: v(0, 140, -120),
    },
    orbit: {
        minDistance: 350,
        maxDistance: 3500,
        maxAzimuth: deg(100),
    },
    monitor: {
        // Distance multiplier beyond an exact fit, so a sliver of bezel shows
        margin: 1.05,
    },
};
