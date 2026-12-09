/**
 * The 2x2 and 3x3 in the top drawer can be picked up, scrambled and solved.
 * Each has two solves; picking Scramble uses them in turn.
 *
 * - scramble: WCA notation, held white on top and green in front.
 * - solution: the solve that is played. It starts with z2 (white to the
 *   bottom, green still in front) and may use x, y and z rotations. Leave it
 *   out and the cube solves by undoing the scramble. Each solution is checked
 *   when the page loads; a wrong one falls back to undoing the scramble and
 *   logs a warning in the console.
 */
export type CubeSolve = { scramble: string; solution?: string };

export const cubeSolves: { '2x2': CubeSolve[]; '3x3': CubeSolve[] } = {
    '2x2': [
        {
            // Layer by layer: first layer, OLL (T), PLL (Aa)
            scramble: "R U2 F' R' U R2 F2 U' R F'",
            solution: "z2 U2 B2 U L R U R' U' R' F R F' U R2 F2 R' B' R F2 R' B R' U2",
        },
        {
            // Layer by layer: first layer, OLL (T), PLL (Ab)
            scramble: "F2 U' R F R2 U F' U2 R' U",
            solution: "z2 U R F' R' F2 L2 U R U R' U' R' F R F' U2 R B' R F2 R' B R F2 R2",
        },
    ],
    '3x3': [
        {
            // CFOP: cross, F2L x4, OLL 14, Y perm + AUF
            scramble: "R' U2 F L2 D' B2 R F' U L2 D2 F2 R2 B' U2 L' D R2 F U'",
            solution: "z2 U' D L' F' D2 L U L U' L' R U2 R' F U2 F' U R' U2 R F' U F B U B' U2 R' F R U R' F' R F U' F' U' F R U' R' U' R U R' F' R U R' U' R' F R F' U",
        },
        {
            // CFOP: cross, F2L x4, OLL 49, Z perm
            scramble: "D2 B' L2 U R' F2 D L' B2 U2 R2 F' D2 L B' R U' F2 D' L2",
            solution: "z2 L2 B R L F' U' L U' L' F' U' F B U2 B' L' U' L B' U' B U' L U L' U B U2 B' R' U2 R U2 R B' R2 F R2 B R2 F' R U R' U' R U' R U R U' R' U R U R2 U' R'",
        },
    ],
};
