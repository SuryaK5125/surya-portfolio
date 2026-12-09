import React from 'react';

/**
 * Original 16×16 pixel-art item icons for the Minecraft-inspired theme:
 * a chest, a crafting table, a name tag and so on, drawn here as plain
 * rectangles (no game textures). Each row is 16 characters; each character
 * is a palette key, '.' is transparent. Neighbouring same-colour pixels in a
 * row merge into one rect.
 */

type Art = { palette: Record<string, string>; rows: string[] };

const OUTLINE = '#1c1410';

const artSet = <T extends Record<string, Art>>(set: T) => set;

export const PIXEL_ART = artSet({
    // Projects, folders: a wooden chest with an iron latch
    chest: {
        palette: { K: OUTLINE, B: '#b47a3c', b: '#8a5528', d: '#5e3a1a', g: '#7d7d7d', G: '#e4e4e4' },
        rows: [
            '................',
            '................',
            '.KKKKKKKKKKKKKK.',
            '.KBBBBBBBBBBBBK.',
            '.KBbbbbbbbbbbBK.',
            '.KBBBBBBBBBBBBK.',
            '.KddddddddddddK.',
            '.KKKKKKggKKKKKK.',
            '.KBBBBBgGBBBBBK.',
            '.KBbbbbggbbbbBK.',
            '.KBBBBBBBBBBBBK.',
            '.KBbbbbbbbbbbBK.',
            '.KBBBBBBBBBBBBK.',
            '.KddddddddddddK.',
            '.KKKKKKKKKKKKKK.',
            '................',
        ],
    },
    // Experience: a crafting table, its gridded top and tools on the front
    table: {
        palette: { K: OUTLINE, T: '#c9935a', t: '#7b5130', P: '#9c6b3c', p: '#7a5130', g: '#9a9a9a', r: '#6b4a2a' },
        rows: [
            '................',
            '.KKKKKKKKKKKKKK.',
            '.KTTTTtTTTTtTTK.',
            '.KttttttttttttK.',
            '.KTTTTtTTTTtTTK.',
            '.KTTTTtTTTTtTTK.',
            '.KKKKKKKKKKKKKK.',
            '.KPPPPPPPPPPPPK.',
            '.KPggPPPPPPggPK.',
            '.KPgrPPPPPPrgPK.',
            '.KPPrPPPPPPrPPK.',
            '.KPPrPPPPPPrPPK.',
            '.KppppppppppppK.',
            '.KPPPPPPPPPPPPK.',
            '.KKKKKKKKKKKKKK.',
            '................',
        ],
    },
    // Who Am I?: a name tag on a string
    tag: {
        palette: { K: OUTLINE, W: '#efe6cf', w: '#cbbf9f', s: '#8b8b8b', i: '#3b3b3b' },
        rows: [
            '................',
            '..ss............',
            '.s..s...........',
            '.s...s..........',
            '..s...KKKKKKKK..',
            '...s.KWWWWWWWWK.',
            '....KWWiWWiWWWK.',
            '...KWWWWWWWWWWK.',
            '..KW.WWiiiiWWWK.',
            '...KWWWWWWWWWWK.',
            '....KWWiiWiiWWK.',
            '.....KwwwwwwwwK.',
            '......KKKKKKKK..',
            '................',
            '................',
            '................',
        ],
    },
    // Resume: a leather-bound book with a bookmark
    book: {
        palette: { K: OUTLINE, R: '#8c3b26', r: '#6a2a1a', P: '#efe9d6', p: '#cfc6ab', y: '#e0b33a' },
        rows: [
            '................',
            '...KKKKKKKKKK...',
            '..KRRRRRRRRRRK..',
            '..KRrrrrrrrrRPK.',
            '..KRRRRRRRRRRPK.',
            '..KRRRyyyyRRRPK.',
            '..KRRRyRRyRRRPK.',
            '..KRRRyyyyRRRPK.',
            '..KRRRRRRRRRRPK.',
            '..KRRRRRRRRRRpK.',
            '..KRrrrrrrrrRpK.',
            '..KRRRRRRRRRRpK.',
            '...KKKKKKKKKKKK.',
            '........yy......',
            '........y.......',
            '................',
        ],
    },
    // Contact: a sheet of paper, one corner turned
    paper: {
        palette: { K: OUTLINE, W: '#f4f0e4', w: '#d9d2bd', l: '#9ea8b8' },
        rows: [
            '................',
            '...KKKKKKKK.....',
            '...KWWWWWWwK....',
            '...KWWWWWWwwK...',
            '...KWllllWKKKK..',
            '...KWWWWWWWWWK..',
            '...KWllllllWWK..',
            '...KWWWWWWWWWK..',
            '...KWllllllWWK..',
            '...KWWWWWWWWWK..',
            '...KWlllllWWWK..',
            '...KWWWWWWWWWK..',
            '...KwwwwwwwwwK..',
            '...KKKKKKKKKKK..',
            '................',
            '................',
        ],
    },
    // Music: a record with a green label
    disc: {
        palette: { K: OUTLINE, D: '#2a2a2a', d: '#3d3d3d', g: '#4fb34a', G: '#a5e08a', h: '#6a6a6a' },
        rows: [
            '................',
            '.....KKKKKK.....',
            '...KKDDDDDDKK...',
            '..KDDdDDDDDDDK..',
            '..KDdhDDDDDDDK..',
            '.KDDhDDggDDDDDK.',
            '.KDDDDgGGgDDDDK.',
            '.KDDDgGKKGgDDDK.',
            '.KDDDgGKKGgDDDK.',
            '.KDDDDgGGgDDDDK.',
            '.KDDDDDggDDDdDK.',
            '..KDDDDDDDDdDK..',
            '..KDDDDDDDdDDK..',
            '...KKDDDDDDKK...',
            '.....KKKKKK.....',
            '................',
        ],
    },
    // Weather: a square sun behind a blocky cloud
    weather: {
        palette: { K: OUTLINE, Y: '#ffd83a', y: '#f2a81d', W: '#ffffff', w: '#d6dde6' },
        rows: [
            '................',
            '.......YY.......',
            '...Y..YYYY..Y...',
            '....yYYYYYYy....',
            '....YYYYYYYY....',
            '..YYYYYYYYYYYY..',
            '..YYYYYYKKKKYY..',
            '....YYYKWWWWKK..',
            '....yYKWWWWWWWK.',
            '...KKKWWWWWWWWK.',
            '..KWWWWWWWWWWWK.',
            '.KWWWWWWWWWWWWK.',
            '.KwwwwwwwwwwwwK.',
            '..KKKKKKKKKKKK..',
            '................',
            '................',
        ],
    },
    // Wallpaper Studio: a framed painting of hills under a sky
    painting: {
        palette: { K: OUTLINE, F: '#8a5528', f: '#5e3a1a', S: '#7fb2ef', G: '#5ea83a', g: '#3f7d25', Y: '#ffe066', D: '#7a5a3a' },
        rows: [
            '................',
            '.KKKKKKKKKKKKKK.',
            '.KFFFFFFFFFFFFK.',
            '.KFSSSSSSSSYYFK.',
            '.KFSSSSSSSSYYFK.',
            '.KFSSSSSSSSSSFK.',
            '.KFSSSGGSSSSSFK.',
            '.KFSSGGGGSSGGFK.',
            '.KFSGGGGGGGGGFK.',
            '.KFGGgGGGGgGGFK.',
            '.KFDDDDDDDDDDFK.',
            '.KFffffffffffFK.',
            '.KKKKKKKKKKKKKK.',
            '................',
            '................',
            '................',
        ],
    },
    // System Monitor: a gold pocket clock, half day, half night
    clock: {
        palette: { K: OUTLINE, O: '#e0b33a', o: '#a77a17', S: '#7fc4ff', N: '#1f2a5a', Y: '#ffe066', n: '#3c4c8a' },
        rows: [
            '................',
            '.....KKKKKK.....',
            '...KKOOOOOOKK...',
            '..KOOSSSSSSOOK..',
            '..KOSSYYSSSSOK..',
            '.KOSSSYYSSSSSOK.',
            '.KOSSSSSSSSSSOK.',
            '.KoNNNNNNNNNNoK.',
            '.KoNNnNNNNNNNoK.',
            '.KoNNNNNNNYNNoK.',
            '..KoNNNNNNNNoK..',
            '..KooNNNNNNooK..',
            '...KKooooooKK...',
            '.....KKKKKK.....',
            '................',
            '................',
        ],
    },
    // Credits: a wooden sign on a post
    sign: {
        palette: { K: OUTLINE, B: '#b98a50', b: '#93673a', i: '#3b2a1a', p: '#6b4a2a' },
        rows: [
            '................',
            '.KKKKKKKKKKKKKK.',
            '.KBBBBBBBBBBBBK.',
            '.KBiiiiBiiiiBBK.',
            '.KBBBBBBBBBBBBK.',
            '.KBiiiBiiiiiBBK.',
            '.KBBBBBBBBBBBBK.',
            '.KBiiiiiBiiBBBK.',
            '.KbbbbbbbbbbbbK.',
            '.KKKKKKKKKKKKKK.',
            '.......KpK......',
            '.......KpK......',
            '.......KpK......',
            '.......KpK......',
            '.......KKK......',
            '................',
        ],
    },
    // File Explorer: an unrolled map
    map: {
        palette: { K: OUTLINE, P: '#e8dcb0', p: '#c9b980', G: '#7cb24e', B: '#5d8fd6', r: '#b03a2e' },
        rows: [
            '................',
            '.KKKKKKKKKKKKKK.',
            '.KPPPPPPPPPPPPK.',
            '.KPBBBPPGGGPPPK.',
            '.KPBBPPGGGGGPPK.',
            '.KPBPPGGGrGGPPK.',
            '.KPPPGGGGGGPPPK.',
            '.KPPGGGGPPPBBPK.',
            '.KPPGGPPPPBBBPK.',
            '.KPPPPPPPBBBBPK.',
            '.KPPpPPPPPPPPPK.',
            '.KppppppppppppK.',
            '.KKKKKKKKKKKKKK.',
            '................',
            '................',
            '................',
        ],
    },
    // Command Prompt: an orange command block with a prompt on its face
    command: {
        palette: { K: OUTLINE, O: '#c87a3a', o: '#9a5a26', d: '#5a3416', W: '#f5e6d0', g: '#8a8a8a' },
        rows: [
            '................',
            '.KKKKKKKKKKKKKK.',
            '.KOOOOOOOOOOOOK.',
            '.KOddddddddddOK.',
            '.KOdWddddddddOK.',
            '.KOddWdddddddOK.',
            '.KOdddWddddddOK.',
            '.KOddWdddddddOK.',
            '.KOdWddddWWWdOK.',
            '.KOddddddddddOK.',
            '.KOOOOOOOOOOOOK.',
            '.KoOoOoOoOoOoOK.',
            '.KooooooooooooK.',
            '.KKKKKKKKKKKKKK.',
            '................',
            '................',
        ],
    },
});

export type PixelArtId = keyof typeof PIXEL_ART;

/** Rows to rects: horizontal runs of one colour become one rect. */
function rects(art: Art) {
    const out: React.ReactElement[] = [];
    art.rows.forEach((row, y) => {
        const cells = row.padEnd(16, '.').slice(0, 16);
        let x = 0;
        while (x < 16) {
            const key = cells[x];
            let end = x + 1;
            while (end < 16 && cells[end] === key) end++;
            const fill = art.palette[key];
            // Inline: the desktop's line-icon CSS (no fill, a stroke) must not reach these
            if (fill) out.push(<rect key={`${x}-${y}`} x={x} y={y} width={end - x} height={1} style={{ fill, stroke: 'none' }} />);
            x = end;
        }
    });
    return out;
}

const cache = new Map<PixelArtId, React.ReactElement[]>();

export const PixelIcon: React.FC<{ art: PixelArtId; size?: number }> = ({ art, size = 24 }) => {
    if (!cache.has(art)) cache.set(art, rects(PIXEL_ART[art]));
    return (
        <svg className="dsk-svg dsk-app-icon dsk-pixel-icon" viewBox="0 0 16 16" width={size} height={size}
            shapeRendering="crispEdges" aria-hidden="true" focusable="false">
            {cache.get(art)}
        </svg>
    );
};
