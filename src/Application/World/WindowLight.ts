import * as THREE from 'three';

/**
 * An unseen window between the sun and the desk. It is a real shadow caster
 * (a wall with pane-shaped holes), so the window light on the wall, desk and
 * props is genuine shadow-map light: it bends over objects, is occluded by
 * them, and never floats as a painted patch. The caster itself writes no
 * colour or depth, so it is invisible from every camera, including free cam.
 *
 * Three tall casement panes of slightly different widths, separated by
 * vertical mullions only: an old, hand-built frame rather than a symbol.
 */

export type WindowPanes = {
    /** Overall opening height, millimetres (local Y). */
    height: number;
    /** Clear widths of each pane, left to right (local X). */
    widths: number[];
    /** Mullion (vertical bar) widths between panes. */
    mullions: number[];
    /** The panes sit slightly staggered, as in an old, settled frame (mm, per pane). */
    lift: number[];
};

export const PANES: WindowPanes = {
    height: 1120,
    widths: [196, 158, 214],
    mullions: [30, 38],
    lift: [0, 14, -6],
};

/** Rectangles of each glass pane in local caster coordinates, centred on the opening. */
export function paneRects(p: WindowPanes = PANES) {
    const total = p.widths.reduce((a, b) => a + b, 0) + p.mullions.reduce((a, b) => a + b, 0);
    const rects: { x0: number; y0: number; x1: number; y1: number }[] = [];
    let x = -total / 2;
    p.widths.forEach((width, i) => {
        const lift = p.lift[i] || 0;
        rects.push({ x0: x, y0: -p.height / 2 + lift, x1: x + width, y1: p.height / 2 + lift });
        x += width + (p.mullions[i] || 0);
    });
    return rects;
}

export function createWindowCaster(p: WindowPanes = PANES) {
    const outer = 4200;
    const shape = new THREE.Shape();
    shape.moveTo(-outer, -outer);
    shape.lineTo(outer, -outer);
    shape.lineTo(outer, outer);
    shape.lineTo(-outer, outer);
    shape.lineTo(-outer, -outer);
    for (const { x0, y0, x1, y1 } of paneRects(p)) {
        const hole = new THREE.Path();
        // Holes wind opposite to the outline
        hole.moveTo(x0, y0);
        hole.lineTo(x0, y1);
        hole.lineTo(x1, y1);
        hole.lineTo(x1, y0);
        hole.lineTo(x0, y0);
        shape.holes.push(hole);
    }
    const material = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
    });
    material.shadowSide = THREE.DoubleSide;
    const caster = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
    caster.name = 'WindowShadowCaster';
    caster.castShadow = true;
    caster.receiveShadow = false;
    caster.frustumCulled = false;
    caster.raycast = () => {};
    return caster;
}
