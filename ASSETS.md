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
| Wall, floor, fragrance display (temporary) | `src/Application/World/Stage.ts` | Primitive geometry in code | Original | Project (MIT) | Yes |
| Scene lighting and reflections | `src/Application/World/Lighting.ts` | three.js lights + procedural `RoomEnvironment` | Original code | Project (MIT) | Yes |
| Screen glass sheen | `src/Application/World/MonitorScreen.ts` | GLSL in code | Original | Project (MIT) | Yes |
| Desktop icons (Aero-style object icons and line SVGs) | `src/desktop/icons.tsx` | Hand-written SVG paths and gradients in code | Original (Codex, 2371dd8) | Project (MIT) | Yes |
| Desktop styling and wallpaper (Aero-inspired glass, arcs) | `src/desktop/desktop.css`, `src/desktop/wallpaper.svg` | Hand-written CSS and SVG; no Microsoft artwork, logos or wallpaper | Original (Codex, 2a21d0c/2371dd8) | Project (MIT) | Yes |
| Poster frames (paper sheets, layout) | `src/Application/World/WallPosters.ts` | Geometry in code | Original | Project (MIT) | Yes |
| Photo for "Who Am I?" | `static/desktop/photo.jpg` | *Pending: provided by Surya K* | Own photograph | — | — |
| Public resume | `static/desktop/resume.pdf` | *Pending: provided by Surya K* | Own document | — | — |

## Downloaded sources (not shipped)

Kept under `assets-source/`, which is gitignored except for each `license.txt`.

| Source | License | Status |
|---|---|---|
| `assets-source/dell-latitude-5400/`: "Laptop Dell Latitude 5400" by Yolala1232 | CC-BY-4.0 | Built into `laptop.glb` |
| `assets-source/speaker_bookshelf_v2_-_optimized/`: "Speaker Bookshelf V2 - Optimized" by rendysix | CC-BY-4.0 | Built into `speaker.glb` |
| `assets-source/lego-porsche/`: "LEGO 10295 Porsche 911 (Turbo)" by Sleepy Sea Otter ([Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52)) | CC-BY-4.0 | Built into `porsche.glb` (15M → 100k triangles). LEGO and Porsche trademarks apply. |

## Unlicensed third-party artwork: local use only, do not deploy publicly

Added with the wall posters (Codex, 2a21d0c). They're fine for private local viewing, but there is no licence to redistribute them. **Replace them before any public deployment** with your own artwork or properly licensed prints.

| File | What it is | Rights holder | Status |
|---|---|---|---|
| `static/textures/posters/house-of-balloons.jpg` | Fan-made typographic poster for The Weeknd's *House of Balloons*, signed "LissKandXO". It also shows the Republic Records and XO marks. | The poster's designer (copyright); The Weeknd / XO / Republic Records (trademarks) | **Unlicensed.** Shipped in the build. Must be replaced |
| `static/textures/posters/xo.jpg` | The Weeknd's "XO" logo on black | XO Records / The Weeknd (trademark and artwork) | **Unlicensed.** Shipped in the build. Must be replaced |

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
