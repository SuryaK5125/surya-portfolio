import * as THREE from 'three';

/**
 * Contact-hardening sun shadows (percentage-closer soft shadows).
 *
 * The sun is not a point: its disc (about half a degree, widened a little by
 * sky scatter) gives every shadow a penumbra that grows with the distance
 * between the blocker and the surface. So the laptop's feet and the mug's
 * foot stay crisp where they touch the desk, while the window bars, two and a
 * half metres from the wall, land with soft, natural edges.
 *
 * Patches three's shared shadow chunk once, before any material compiles.
 * Only the spot light casts shadows in this scene, so its projection constants
 * are inlined. Samples are rotated by a hash of the shadow-map texel, so the
 * tiny dither is fixed to surfaces and never crawls as the camera moves.
 */

export type SoftShadowOptions = {
    /** Shadow camera near and far (mm). */
    near: number;
    far: number;
    /** Spot cone half-angle (rad); the shadow camera's half field of view. */
    halfAngle: number;
    /** Angular size of the light source (rad). */
    sourceAngle: number;
};

let installed = false;

export function installSoftShadows(options: SoftShadowOptions) {
    if (installed) return;
    installed = true;
    const f = (value: number) => value.toFixed(6);

    const pcss = /* glsl */ `
#define PCSS_NEAR ${f(options.near)}
#define PCSS_FAR ${f(options.far)}
#define PCSS_TAN_HALF_FOV ${f(Math.tan(options.halfAngle))}
#define PCSS_SOURCE_ANGLE ${f(options.sourceAngle)}
#define PCSS_BLOCKER_SAMPLES 12
#define PCSS_FILTER_SAMPLES 20
// Explicit level-0 fetches: the shadow map has no mips, and implicit-derivative
// lookups inside these loops are undefined on some GPUs (D3D warning X3595).
#if __VERSION__ >= 300
#define PCSS_FETCH( map, uv ) textureLod( map, uv, 0.0 )
#else
#define PCSS_FETCH( map, uv ) texture2D( map, uv )
#endif

float pcssLinearDepth( float depth ) {
    return PCSS_NEAR * PCSS_FAR / ( PCSS_FAR - depth * ( PCSS_FAR - PCSS_NEAR ) );
}

vec2 pcssVogel( int index, int count, float phase ) {
    float radius = sqrt( ( float( index ) + 0.5 ) / float( count ) );
    float theta = float( index ) * 2.39996323 + phase;
    return radius * vec2( cos( theta ), sin( theta ) );
}

float pcssShadow( sampler2D shadowMap, vec2 shadowMapSize, vec4 coord ) {
    float receiver = pcssLinearDepth( coord.z );
    // Width of the shadow frustum at the receiver, in world units per UV
    float frustum = 2.0 * receiver * PCSS_TAN_HALF_FOV;
    float texel = 1.0 / shadowMapSize.x;
    float phase = 6.2831853 * fract( sin( dot( floor( coord.xy * shadowMapSize ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );

    // 1. Average depth of the blockers that could shade this point
    float search = clamp( PCSS_SOURCE_ANGLE * ( receiver - PCSS_NEAR ) / frustum, 2.0 * texel, 0.014 );
    float blockerSum = 0.0;
    float blockers = 0.0;
    for ( int i = 0; i < PCSS_BLOCKER_SAMPLES; i ++ ) {
        float depth = unpackRGBAToDepth( PCSS_FETCH( shadowMap, coord.xy + pcssVogel( i, PCSS_BLOCKER_SAMPLES, phase ) * search ) );
        if ( depth < coord.z ) {
            blockerSum += pcssLinearDepth( depth );
            blockers += 1.0;
        }
    }
    if ( blockers < 0.5 ) return 1.0;
    float blocker = blockerSum / blockers;

    // 2. Penumbra from the sun's angular size and the blocker distance
    float penumbra = clamp( ( receiver - blocker ) * PCSS_SOURCE_ANGLE / frustum, 0.9 * texel, 0.012 );

    // 3. Filter over that penumbra
    float lit = 0.0;
    for ( int i = 0; i < PCSS_FILTER_SAMPLES; i ++ ) {
        lit += step( coord.z, unpackRGBAToDepth( PCSS_FETCH( shadowMap, coord.xy + pcssVogel( i, PCSS_FILTER_SAMPLES, phase + 1.7 ) * penumbra ) ) );
    }
    return lit / float( PCSS_FILTER_SAMPLES );
}
`;

    let chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
    const signature = 'float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {';
    if (!chunk.includes(signature)) {
        console.warn('Soft shadows: unexpected three.js shadow chunk; keeping PCF.');
        return;
    }
    // A complete getShadow of our own, with three's frustum test; three's
    // version is renamed and, never called, compiled out. (Returning early from
    // inside three's function made Direct3D warn about its unset result.)
    const getShadow = /* glsl */ `
${signature}
    shadowCoord.xyz /= shadowCoord.w;
    shadowCoord.z += shadowBias;
    bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
    if ( !( inFrustum && shadowCoord.z <= 1.0 ) ) return 1.0;
    return pcssShadow( shadowMap, shadowMapSize, shadowCoord );
}
`;
    chunk = chunk.replace(signature, pcss + getShadow + signature.replace('getShadow(', 'getShadowStockPCF('));
    THREE.ShaderChunk.shadowmap_pars_fragment = chunk;
}
