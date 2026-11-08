# Asset provenance ledger

Every visual and audio asset the site ships must appear here with its origin and license.

**Rules:**
- No AI-generated images, textures, photographs, audio or 3D models.
- Only original work, or files with a clear license that allows redistribution.
- Personal files (photos, the resume PDF) are stripped of metadata before they are added.

## New assets

| Asset | Path | Author / tool | Source | License | Reviewed |
|---|---|---|---|---|---|
| Laptop model (Dell Latitude 5400) | `static/models/Laptop/laptop.glb` | Yolala1232; converted by `tools/model-pipeline/build-laptop.js` | [Sketchfab](https://sketchfab.com/3d-models/laptop-dell-latitude-5400-c3dfc53a600e427c9db9be83aec9860d) | CC-BY-4.0. Credit is on the site, in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and in the GLB metadata. Shows Dell logos (trademark). | Yes |
| Bookshelf speaker (used twice) | `static/models/Speaker/speaker.glb` | rendysix; converted by `tools/model-pipeline/build-speaker.js` | [Sketchfab](https://sketchfab.com/3d-models/speaker-bookshelf-v2-optimized-cbb87dee55e84a389cbccb4ddc0036e0) | CC-BY-4.0. Credit is on the site, in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and in the GLB metadata. | Yes |
| LEGO 10295 Porsche 911 model | `static/models/Porsche/porsche.glb` | Sleepy Sea Otter; optimised by `tools/model-pipeline/blender/optimize_porsche.py` + `build-porsche.js` (see [PORSCHE.md](tools/model-pipeline/PORSCHE.md)) | [Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52) | CC-BY-4.0. Credit is on the site, in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and in the GLB metadata. Depicts LEGO and Porsche products and the Porsche crest (trademarks). | Yes |
| Wall and floor (temporary) | `src/Application/World/Stage.ts` | Primitive geometry in code | Original | Project (MIT) | Yes |
| Scene lighting and reflections | `src/Application/World/Lighting.ts` | three.js lights + procedural `RoomEnvironment` | Original code | Project (MIT) | Yes |
| Screen glass sheen | `src/Application/World/MonitorScreen.ts` | GLSL in code | Original | Project (MIT) | Yes |
| Desktop icons (line SVGs) | `src/desktop/icons.tsx` | Hand-written SVG paths in code | Original | Project (MIT) | Yes |
| Desktop styling (colours, layout) | `src/desktop/desktop.css` | Hand-written CSS | Original | Project (MIT) | Yes |
| Photo for "Who Am I?" | `static/desktop/photo.jpg` | *Pending: provided by Surya K* | Own photograph | — | — |
| Public resume | `static/desktop/resume.pdf` | *Pending: provided by Surya K* | Own document | — | — |
| Pasha De Cartier Edition Noire (archived; excluded from build) | `static/models/Props/cartier.glb` | TURBO TURBO; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/pasha-de-cartier-edition-noire-ff699cd06f0d40c99554b425fe9c6a30) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Tom Ford Perfume Bottle – High-Quality 3D Model (archived; excluded from build) | `static/models/Props/tom-ford.glb` | ProductViz; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/tom-ford-perfume-bottle-high-quality-3d-model-e1b05151b98643488c1436f65859e024) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Headphone with stand | `static/models/Props/headphones.glb` | Halil Kantarci; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/headphone-with-stand-4ffedc9bffad4a549f6e0a46b0f92b05) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Cherry Tree (archived; excluded from build) | `static/models/Props/cherry-tree.glb` | local.yany; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/cherry-tree-2e8111f87c2b4c06826406accccfbdc2) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Sliding cubing drawer, plain liner, mousepad and room trim | `CubingDrawer.ts`, `DeskProps.ts`, `Stage.ts` | Original geometry and code | Original; drawer reuses Henry's original front/handle UVs | Project MIT; inherited desk license flag below remains applicable | Yes |
| Computer mouse A4Tech bloody V7 | `static/models/Props/mouse.glb` | Prokyovec; `tools/model-pipeline/blender/build_mouse.py` | [Sketchfab](https://sketchfab.com/3d-models/computer-mouse-a4tech-bloody-v7-69e3f3ec5cc44b14afaa85c53db09c1f) | CC BY 4.0; original license retained, attribution in credits, notices and GLB metadata. | Yes |
| Solved 2x2, 3x3 and 4x4 cubes | `static/models/Props/cube-{2x2,3x3,4x4}.glb` | Default Digital; `tools/model-pipeline/build-cubes.js` | [Sketchfab](https://sketchfab.com/3d-models/rubiks-cubes-solved-and-unsolved-4906dda419924335b02332c69adb3d38) | CC BY 4.0; source license, runtime credits, notices and GLB metadata retained. | Yes |
| Original unbranded speedcubing timer | `src/Application/World/CubingTimer.ts` | Original code geometry; user-approved replacement for restricted QiYi download | Original | Project MIT. No downloaded scan geometry, textures or logos. | Yes |

See [cubing asset pipeline, records configuration and license review](tools/model-pipeline/CUBING.md).

See [desk prop pipeline and drawer inspection](tools/model-pipeline/DESK-PROPS.md) for budgets, measured geometry, clearances and verification.

## Downloaded sources (not shipped)

Kept under `assets-source/`, which is gitignored except for each `license.txt`.

| Source | License | Status |
|---|---|---|
| `assets-source/dell-latitude-5400/`: "Laptop Dell Latitude 5400" by Yolala1232 | CC-BY-4.0 | Built into `laptop.glb` |
| `assets-source/speaker_bookshelf_v2_-_optimized/`: "Speaker Bookshelf V2 - Optimized" by rendysix | CC-BY-4.0 | Built into `speaker.glb` |
| `assets-source/lego-porsche/`: "LEGO 10295 Porsche 911 (Turbo)" by Sleepy Sea Otter ([Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52)) | CC-BY-4.0 | Built into `porsche.glb` (15M → 100k triangles). LEGO and Porsche trademarks apply. |
| `assets-source/pasha_de_cartier_edition_noire/`: "Pasha De Cartier Edition Noire" by TURBO TURBO | CC BY 4.0 | Optimized into `cartier.glb`; source remains unmodified |
| `assets-source/tom_ford_perfume_bottle__high-quality_3d_model/`: "Tom Ford Perfume Bottle – High-Quality 3D Model" by ProductViz | CC BY 4.0 | Optimized into `tom-ford.glb`; source remains unmodified |
| `assets-source/headphone_with_stand/`: "Headphone with stand" by Halil Kantarci | CC BY 4.0 | Optimized into `headphones.glb`; source remains unmodified |
| `assets-source/computer_mouse_a4tech_bloody_v7/`: "Computer mouse A4Tech bloody V7" by Prokyovec | CC BY 4.0 | Built from the user-downloaded archive; transforms baked, simplified and grounded in mm; no textures |
| `assets-source/cherry_tree/`: "Cherry Tree" by local.yany | CC BY 4.0 | Optimized into `cherry-tree.glb`; source remains unmodified |

## Cubing download review

`assets-source/rubiks_cubes_solved_and_unsolved/` is CC BY 4.0 by Default Digital. Only its three solved variants are shipped; source files remain unchanged.

`assets-source/qiyi_timer_scanned/` is **Sketchfab Standard**, not CC BY. The bundled license and glTF metadata agree. [Sketchfab license restrictions](https://sketchfab.com/licenses) prohibit providing an extractable standalone model file; no additional author permission was available. **The scan is not loaded, converted into a shipped GLB, or included in the build.** The user selected an original unbranded code timer instead. The downloaded license is retained for the review record only. Inspection renders and raw downloads remain ignored local files.

## Inherited assets: temporary, do not deploy publicly

These files under `static/` came from the original project, and their provenance or redistribution rights are unknown. The full inventory is in [BASELINE.md §5](BASELINE.md).

> **Licensing flag: Henry Heffernan's desk and chair.** They're back in the scene as temporary assets, at your request. The repository is MIT-licensed (Copyright 2024 Henry Heffernan), and that covers "the Software and associated documentation files". Whether it also covers the 3D models and baked textures isn't stated, and there is no separate asset licence. Before any public deployment, either get Henry's confirmation that the models are covered (or his permission), or replace them. Until then they're credited on the site and here.

| Group | Status |
|---|---|
| `static/models/World/environment.glb` (desk, chair; the `Background` mesh is hidden) | **Shipped, temporary.** See the licensing flag above |
| `static/models/World/baked_environment_desk.jpg` | **Shipped, temporary.** Derived from `baked_environment.jpg` by `tools/model-pipeline/clean-desk-texture.js`, which removes the old desk objects' footprints. Same flag |
| `static/models/World/baked_environment.jpg` | Original texture, kept unmodified; excluded from the build |
| `static/models/{Computer,Decor}/**` | No longer used by the scene, and excluded from the build |
| `static/textures/monitor/**` (screen layers, static videos) | No longer used by the scene, and excluded from the build |
| `static/audio/**` | **Still shipped.** Replace in M10 (CC0 or self-recorded) |
| `static/textures/UI/*.svg` | **Still shipped.** Replace in M11 |
| `static/images/favicon.ico` | **Still shipped.** Replace in M13 |
