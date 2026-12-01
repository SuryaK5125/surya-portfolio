export const STATS_REQUEST = 'portfolio-renderer-stats-request';
export const STATS_REPLY = 'portfolio-renderer-stats';

export type RendererStats = {
    paused: boolean;
    fps: number | null;
    frameMs: number | null;
    triangles: number | null;
    calls: number | null;
    width: number;
    height: number;
    pixelRatio: number;
    devicePixelRatio: number;
    textures: number;
    geometries: number;
    uptimeMs: number;
};
