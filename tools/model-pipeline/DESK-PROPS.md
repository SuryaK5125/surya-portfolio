# Desk props and top fragrance drawer

All four downloads carry CC BY 4.0 licenses. Authors, source URLs and changes are in ASSETS.md, THIRD_PARTY_NOTICES.md, the desktop credits and each shipped GLB's asset.extras. Source glTFs/textures are never edited. No generated imagery or model substitutions are used.

## Rebuild

Download the glTF sources into their matching assets-source folders, then run from the repository root:

```text
blender -b --factory-startup --python tools/model-pipeline/blender/build_desk_props.py
python tools/model-pipeline/resize-prop-textures.py
node tools/model-pipeline/package-desk-props.js
node tools/model-pipeline/check-drawer.js
node tools/model-pipeline/check-drawer-runtime.js
node tools/model-pipeline/check-scene-input.js
```

The Microsoft Store install uses blender-launcher.exe with the same arguments. Build logs, source/optimized comparison renders and reports are in ignored assets-source/scene-update-build/. Blender 5.2 and Python with Pillow were used. `-- --only cartier` rebuilds one asset. Texture/packager scripts also accept a comma-separated asset argument. For a clean rebuild, regenerate all models before packaging; do not repeatedly JPEG-encode an already packaged output.

| Prop | Output triangles | Draw calls | GLB | Width × height × depth (mm) |
|---|---:|---:|---:|---|
| cartier | 60,666 | 5 | 1.19 MiB | 49.3 × 120 × 49.3 |
| tom-ford | 12,714 | 2 | 0.23 MiB | 55.68 × 105 × 55.84 |
| headphones | 20,635 | 4 | 3.47 MiB | 220.24 × 300.06 × 216.16 |
| cherry-tree | 129,626 | 7 | 4.91 MiB | 290.84 × 330.02 × 223.32 |

The source budgets are Cartier 74,032, Tom Ford 44,288, headphones 58,506 and cherry tree 1,378,407 triangles. Headphones reduce five draw calls to four by sharing the earcup finish; tree primitives merge into seven material groups. The Cartier cap keeps its original geometry and split normals: more aggressive collapse distorted the ribbing. All other surfaces use welded, conservative decimation. Base-colour maps are at most 1024px; normal and packed maps at most 512px. Tree textures are 512px. Opaque colour maps use JPEG; alpha/linear maps remain PNG. Positions are quantized to 0.02mm and normals to int8. These are realistic representative display dimensions, not verified manufacturer measurements. The outdoor cherry tree is intentionally adapted as a miniature.

## Desk inspection and safe mechanism

Henry's GLB contains four mesh nodes: Background, desk, chair_base, chair_seat. `desk` is one indexed mesh with 304 triangles. It has no independent drawer box, rails or interior. The top front is a 2-triangle plane (source x −3.45813…−1.76203, y −1.19290…−0.68804, z 1.60541), and the top handle is a disconnected 68-triangle island. The lower front/handle remain part of the fixed 234 triangles.

`DrawerGeometry.ts` identifies those measured surfaces, validates the expected 70/304 triangle counts and clones their indices/UV attributes at runtime. An unexpected replacement desk fails safely instead of cutting arbitrary geometry. The original environment.glb and baked_environment_desk.jpg remain byte-for-byte unchanged. The selected front/handle reuse the original baked material. All new box/liner/rail geometry is additive; the lower drawer and chair are untouched.

Only the top front/handle pick target toggles. It starts fully closed (progress 0, contents hidden), slides 290mm in 650ms with smoothstep easing, and reverses from its current position. Animation uses its own progress rather than the camera's global tween group. A pointer cursor indicates the actual visible pick surface; the tabletop and scene objects occlude picking. Drawer clicks are consumed before the background-camera toggle.

The moving tray is about 437mm wide and 420mm deep. Its lined floor, 16mm front backing, rear and sides form a solid box; the fixed opaque cavity liner includes a back, ceiling, divider and sides. Metal runners retain overlap at full extension. Two rounded foam slots contain the horizontal bottles with labels up and caps pointing rearward. Bottles are grounded on a 23mm felt foundation, move under the same parent as the drawer and clear the opening by more than 30mm. The raised insert and rearward slot placement keep the labels visible over the original tall front. At full travel both sit beyond the desktop overhang. Runtime bounds assertions and the drawer checks validate these clearances against the actual packaged geometry. check-drawer-runtime.js instantiates the real drawer class, exercises the front/handle click and cursor, rejects lower-drawer clicks, verifies both bottles move with the tray, ray-checks that their upper surfaces are visible over the original front, and checks return to the exact closed state. There is no open portal through the cabinet when closed.

## Placement and input

The cherry tree replaces the removed six-bottle stand at (−770, 0, −360), with an original ceramic planter hiding the source's buried roots. The 300mm headphone/stand sits near the front left at (−790, 0, 85), clear of the laptop, left speaker and tabletop edges. Porsche, posters and laptop placements are retained.

MonitorScreen mousemove updates pointer/audio state only. Explicit screen mousedown after loading/transition completion enters the laptop view. Start/UI input and forwarded iframe input are excluded from background desk/idle toggling. Existing leave/drag behavior is retained after an explicit entry. Desk/overview framing is widened to include the full drawer travel; FOV, orbit sweep, parallax, transitions and exact laptop-screen framing remain unchanged.

## Review limits

The moving front retains baked lighting painted for the closed position; its UVs are deliberately not rebaked. New interior geometry uses real-time lighting. Henry's inherited desk/texture redistribution flag in ASSETS.md remains unresolved for a future public release; this update stays local. Brand marks in the downloaded perfume/headphone models remain their owners' property.
