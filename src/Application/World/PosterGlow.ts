import * as THREE from 'three';

// How far the halo reaches past the paper's edge (mm), and how fast it fades
const PAD = 34;
const FALLOFF = 10.0;
// Warm, like the room's late sun, rather than a UI blue
const COLOUR = new THREE.Color(1, 0.84, 0.6);

/**
 * A backlight for a poster sheet: drawn additively between the wall and the
 * paper, so only the wall round the sheet lights up, brightest at the
 * paper's edge, and neighbouring prints are never washed over. `level`
 * (0-1) sets its strength. Used briefly after
 * the room opens, to show which posters answer the pointer.
 */
export function createPosterGlow(width: number, height: number) {
    const material = new THREE.ShaderMaterial({
        uniforms: {
            uHalf: { value: new THREE.Vector2(width / 2, height / 2) },
            uLevel: { value: 0 },
            uColour: { value: COLOUR },
        },
        vertexShader: /* glsl */ `
            varying vec2 vLocal;
            void main() {
                vLocal = position.xy;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform vec2 uHalf;
            uniform float uLevel;
            uniform vec3 uColour;
            varying vec2 vLocal;
            // Signed distance to a rectangle with slightly rounded corners
            float box(vec2 p, vec2 extent, float r) {
                vec2 q = abs(p) - extent + r;
                return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
            }
            void main() {
                float d = box(vLocal, uHalf, 2.5);
                // Behind the sheet only the wall round it shows: a bright edge
                // where it meets the paper, softening out across the wall
                float x = max(d, 0.0);
                float a = (exp(-x / 2.2) * 0.9 + exp(-x / ${FALLOFF.toFixed(1)}) * 0.75) * uLevel;
                if (a < 0.002) discard;
                // Additive: brighter than the colour itself so it still reads on a sunlit wall
                gl_FragColor = vec4(uColour * 1.5, min(a, 1.0));
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width + PAD * 2, height + PAD * 2), material);
    mesh.visible = false;
    mesh.renderOrder = 2;
    mesh.raycast = () => {};
    return {
        mesh,
        set level(value: number) {
            material.uniforms.uLevel.value = value;
            mesh.visible = value > 0.002;
        },
        dispose() {
            mesh.removeFromParent();
            mesh.geometry.dispose();
            material.dispose();
        },
    };
}
