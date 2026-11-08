import { WALL_Z } from './SceneLayout';

/**
 * Wall poster layout. Edit this file to swap or move posters; WallPosters.ts
 * only turns these entries into meshes.
 *
 * Units are millimetres, like the rest of the scene: x runs left to right
 * (the laptop is at x = 0), y is height above the desk surface (y = 0).
 *
 * The image files live in static/textures/posters/local/ and are LOCAL /
 * DEV ONLY: that folder is git-ignored and the artwork is not cleared for
 * publication. A missing file leaves a blank sheet of paper, so a fresh
 * clone still runs. Replace the files (same names, or change `file` below)
 * with your own artwork before any public deployment.
 */

export const POSTER_FOLDER = 'textures/posters/local/';

export const PAPER = {
    A4: { width: 210, height: 297 },
    /** A3 turned sideways */
    A3L: { width: 420, height: 297 },
} as const;

export type PosterDef = {
    id: string;
    /** File name inside POSTER_FOLDER */
    file: string;
    paper: keyof typeof PAPER;
    /** Centre of the sheet, mm */
    x: number;
    /** Bottom edge of the sheet above the desk surface, mm */
    bottom: number;
};

/** Gap between neighbouring sheets in a row or stack */
const SIDE_GAP = 12;
const STACK_GAP = 22;

const A4 = PAPER.A4;
const A3L = PAPER.A3L;

// Centre group, behind the laptop: three A4 car posters in a row with the
// A3 landscape Star Destroyer centred above them. Kept low enough that the
// whole wall stays inside the desk camera's view.
const centreBottom = 175;
const rowStep = A4.width + SIDE_GAP;
const topBottom = centreBottom + A4.height + STACK_GAP;

// Right group: three A4 posters right of the desk, hung between the heights
// of the Star Destroyer and the row below it.
const rightX = 900;
const rightBottom = Math.round((centreBottom + A4.height / 2 + topBottom + A3L.height / 2) / 2 - A4.height / 2);

// Left stack: two A4 flower posters, one above the other, past the headphones.
const leftX = -1060;
const leftTop = centreBottom + A4.height + STACK_GAP;

export const POSTERS: PosterDef[] = [
    { id: 'p1', file: 'p1.jpg', paper: 'A4', x: -rowStep, bottom: centreBottom },
    { id: 'laferrari', file: 'laferrari.jpg', paper: 'A4', x: 0, bottom: centreBottom },
    { id: '918', file: '918.jpg', paper: 'A4', x: rowStep, bottom: centreBottom },
    { id: 'star-destroyer', file: 'star-destroyer.jpg', paper: 'A3L', x: 0, bottom: topBottom },

    { id: 'f40', file: 'f40.jpg', paper: 'A4', x: rightX - rowStep, bottom: rightBottom },
    { id: 'm3-e30', file: 'm3-e30.jpg', paper: 'A4', x: rightX, bottom: rightBottom },
    { id: 'porsche-911', file: 'porsche-911.jpg', paper: 'A4', x: rightX + rowStep, bottom: rightBottom },

    { id: 'blue-orchid', file: 'blue-orchid.jpg', paper: 'A4', x: leftX, bottom: leftTop },
    { id: 'tsubaki', file: 'tsubaki.jpg', paper: 'A4', x: leftX, bottom: centreBottom },
];

/** Gap between paper and wall: lets the key light cast a soft contact shadow */
export const MOUNT_Z = WALL_Z + 2;
