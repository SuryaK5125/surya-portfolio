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
| Xbox 360 controller (lies in the top desk drawer) | `static/models/Props/controller.glb` | Carlos Nava; optimised by `tools/model-pipeline/build-controller.js` | [Sketchfab](https://sketchfab.com/3d-models/xbox-360-controller-31f699500e58427ebf042ff75abd4bec) | **CC-BY-SA-4.0** (ShareAlike). Credit is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the GLB metadata. The modified GLB must stay under CC-BY-SA-4.0 and be marked as changed; this covers that file only, not the rest of the project. Depicts an Xbox 360 pad (trademark). Source files are not committed; only `assets-source/xbox_360_controller/license.txt` is. | Yes |
| LEGO 10295 Porsche 911 model | `static/models/Porsche/porsche.glb` | Sleepy Sea Otter; optimised by `tools/model-pipeline/blender/optimize_porsche.py` + `build-porsche.js` (see [PORSCHE.md](tools/model-pipeline/PORSCHE.md)) | [Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52) | CC-BY-4.0. Credit is on the site, in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and in the GLB metadata. Depicts LEGO and Porsche products and the Porsche crest (trademarks). | Yes |
| Seamless studio cyclorama | `src/Application/World/Stage.ts`, `StudioEnvironment.ts` | One original floor/cove/backdrop mesh, analytic smooth normals, subtle vertex tint; no image textures, side walls or fog | Original code | Project (MIT) | Yes |
| Contact shadows (soft footprints under objects, wall/floor occlusion) | `src/Application/World/ContactShadows.ts` | Alpha falloffs generated on a canvas in code; seam band removed for the studio sweep | Original | Project (MIT) | Yes |
| Interaction sounds (laptop controls, drawer slide) | `src/Application/Audio/AudioSources.ts` | Original Web Audio oscillator, seeded noise and envelope recipes; no recordings, system sounds or external assets | Original code | Project (MIT) | Yes |
| Scene lighting and reflections | `src/Application/World/Lighting.ts` | three.js lights + procedural `RoomEnvironment` | Original code | Project (MIT) | Yes |
| Screen glass sheen | `src/Application/World/MonitorScreen.ts` | GLSL in code | Original | Project (MIT) | Yes |
| Desktop icons (Aero-style object icons and line SVGs) | `src/desktop/icons.tsx` | Hand-written SVG paths and gradients in code | Original (Codex, 2371dd8) | Project (MIT) | Yes |
| Desktop styling and wallpaper (Aero-inspired glass, arcs) | `src/desktop/desktop.css`, `src/desktop/wallpaper.svg` | Hand-written CSS and SVG; no Microsoft artwork, logos or wallpaper | Original (Codex, 2a21d0c/2371dd8) | Project (MIT) | Yes |
| Desktop apps: Music, Wallpaper Studio, Resume viewer, browser (UI, layout, line and object icons) | `src/desktop/apps/*`, `src/desktop/icons.tsx`, `src/desktop/desktop.css` | Hand-written code, CSS and SVG; original designs, no third-party logos or branded UI | Original | Project (MIT) | Yes |
| Wallpapers "Deep Water", "Warm Dusk", "Graphite" | `src/desktop/content/wallpapers.ts` | CSS gradients written in code | Original | Project (MIT) | Yes |
| About page (`/about/`), including the placeholder portrait silhouette | `src/about/*` | Hand-written code, CSS and SVG | Original | Project (MIT) | Yes |
| Music tracks and covers | `static/desktop/music/` | *Pending: your own library* | Must be files you own or are licensed to share; record each one here | — | — |
| Wallpapers "Windows 7 Default" and "Autumn Leaves" | `static/desktop/wallpapers/img0.jpg`, `img6.jpg` | Windows 7 stock wallpapers (Img0 shows the Windows logo), supplied by Surya K | Microsoft Windows 7 | **Not cleared for redistribution.** Microsoft copyright/trademark; confirm rights or replace before publishing. | No |
| Minecraft-inspired theme (Konami code): pixel landscape wallpaper and stone/inventory styling | `src/desktop/minecraft-wallpaper.svg`, `src/desktop/minecraft.css` | Landscape generated by a script as plain SVG rectangles; UI styled in CSS. No Mojang/Microsoft textures, fonts, logos or sounds | Original | Project (MIT) | Yes |
| Wallpaper images | `static/desktop/wallpapers/` | *Pending: provided by Surya K* | Own photos or images licensed for redistribution; record each one here | — | — |
| Poster frames (paper sheets, layout) | `src/Application/World/WallPosters.ts` | Geometry in code | Original | Project (MIT) | Yes |
| Photos for "Who Am I?" (present-day, childhood) | `static/desktop/photo.jpeg`, `static/desktop/childhood.jpg` | Surya K's own photographs; childhood photo resized and re-encoded without EXIF | Own photographs | Own work | Yes |
| Public resume | `static/desktop/resume.pdf` | Surya K's own resume; phone number, email and metadata removed with PyMuPDF (source: Surya_Kalimuthu_SWE.pdf) | Own document | Own work | Yes |
| Pasha De Cartier Edition Noire (archived; excluded from build) | `static/models/Props/cartier.glb` | TURBO TURBO; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/pasha-de-cartier-edition-noire-ff699cd06f0d40c99554b425fe9c6a30) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Tom Ford Perfume Bottle – High-Quality 3D Model (archived; excluded from build) | `static/models/Props/tom-ford.glb` | ProductViz; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/tom-ford-perfume-bottle-high-quality-3d-model-e1b05151b98643488c1436f65859e024) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Headphone with stand | `static/models/Props/headphones.glb` | Halil Kantarci; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/headphone-with-stand-4ffedc9bffad4a549f6e0a46b0f92b05) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Cherry Tree (archived; excluded from build) | `static/models/Props/cherry-tree.glb` | local.yany; `build_desk_props.py` + `package-desk-props.js` | [Sketchfab](https://sketchfab.com/3d-models/cherry-tree-2e8111f87c2b4c06826406accccfbdc2) | CC BY 4.0; attribution in credits, notices and GLB metadata. | Yes |
| Sliding cubing drawer, plain liner, mousepad and room trim | `CubingDrawer.ts`, `DeskProps.ts`, `Stage.ts` | Original geometry and code | Original; drawer reuses Henry's original front/handle UVs | Project MIT; inherited desk license flag below remains applicable | Yes |
| Office Chair Modern | `static/models/Props/chair.glb` | thethieme; `tools/model-pipeline/build-chair.js` (+ `chair-textures.py`) | [Sketchfab](https://sketchfab.com/3d-models/office-chair-modern-675f34f7304e4d92812a41e9750539aa) | CC BY 4.0; original license retained, attribution in credits, notices and GLB metadata. | Yes |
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
| `assets-source/xbox_360_controller/`: "XBox 360 controller" by Carlos Nava | CC-BY-SA-4.0 | Built into `controller.glb` (4096² textures reduced to 1024²/512², emissive and transmission maps dropped) |
| `assets-source/lego-porsche/`: "LEGO 10295 Porsche 911 (Turbo)" by Sleepy Sea Otter ([Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52)) | CC-BY-4.0 | Built into `porsche.glb` (15M → 100k triangles). LEGO and Porsche trademarks apply. |
| `assets-source/pasha_de_cartier_edition_noire/`: "Pasha De Cartier Edition Noire" by TURBO TURBO | CC BY 4.0 | Optimized into `cartier.glb`; source remains unmodified |
| `assets-source/tom_ford_perfume_bottle__high-quality_3d_model/`: "Tom Ford Perfume Bottle – High-Quality 3D Model" by ProductViz | CC BY 4.0 | Optimized into `tom-ford.glb`; source remains unmodified |
| `assets-source/headphone_with_stand/`: "Headphone with stand" by Halil Kantarci | CC BY 4.0 | Optimized into `headphones.glb`; source remains unmodified |
| `assets-source/computer_mouse_a4tech_bloody_v7/`: "Computer mouse A4Tech bloody V7" by Prokyovec | CC BY 4.0 | Built from the user-downloaded archive; transforms baked, simplified and grounded in mm; no textures |
| `assets-source/office_chair_modern/`: "Office Chair Modern" by thethieme | CC BY 4.0 | Built into `chair.glb`: transforms baked, true size in mm, turned to face the desk, grounded; geometry unchanged (1,234 triangles); textures 2048 px → 1024/512 px |
| `assets-source/cherry_tree/`: "Cherry Tree" by local.yany | CC BY 4.0 | Optimized into `cherry-tree.glb`; source remains unmodified |

## Unlicensed third-party artwork: local use only, do not deploy publicly

The House of Balloons and XO posters were removed (their files are deleted). The six wall posters now in `static/textures/posters/local/` (McLaren P1, LaFerrari and 918 "Holy Trinity" posters, Ferrari F40, BMW E30 M3, Porsche 911, Imperial Star Destroyer, Blue Orchid, Tsubaki) are third-party artwork supplied by Surya K, with no redistribution licence. That folder is git-ignored, but `npm run build` still copies it, so keep them to private local viewing and **replace or remove them before any public deployment**. A missing file just leaves blank paper (layout: `src/Application/World/PosterLayout.ts`).

| File | What it is | Rights holder | Status |
|---|---|---|---|
| `static/textures/posters/local/*.jpg` | Six poster images (see above) | Their original artists and brands | **Unlicensed, local/dev only.** Not committed; do not deploy |

## Cubing download review

`assets-source/rubiks_cubes_solved_and_unsolved/` is CC BY 4.0 by Default Digital. Only its three solved variants are shipped; source files remain unchanged.

`assets-source/qiyi_timer_scanned/` is **Sketchfab Standard**, not CC BY. The bundled license and glTF metadata agree. [Sketchfab license restrictions](https://sketchfab.com/licenses) prohibit providing an extractable standalone model file; no additional author permission was available. **The scan is not loaded, converted into a shipped GLB, or included in the build.** The user selected an original unbranded code timer instead. The downloaded license is retained for the review record only. Inspection renders and raw downloads remain ignored local files.

## Seamless studio environment

`StudioEnvironment.ts` builds one original indexed floor/cove/backdrop mesh: 7,808 triangles, 4,030 vertices, one material/draw call, no texture maps or per-frame geometry work. A 650 mm quarter-circle joins the flat floor and vertical display surface with analytic, continuous normals. The sweep spans 160 m across, extends 28 m forward and rises 24 m, with a 120 m camera far plane; its boundaries stay outside supported views. A restrained vertex tint provides material variation without screen grain. The environment adds no side walls, enclosing room, furniture or fog.

The floor remains at y = -743 mm. The poster display plane moves from z = -600 to -1,250 mm, placing the curve's floor tangent at z = -600 mm, behind the desk feet. All six current poster images, physical paper dimensions, authored x/y layout, spacing and proportions remain unchanged; they follow the display plane onto its flat vertical section. The latest poster renderer, its putty mounts and print-depth fix remain unchanged. Only the shared display-plane depth follows the new backdrop.

Free Camera retains its zoom range, floor clearance, target and entry/exit behavior. Its yaw is bounded by the viewport's horizontal field of view with a 10-degree margin (about ±51 degrees at 16:9, ±44 degrees at 21:9 and up to ±65 degrees in portrait). Bounds update on resize. This prevents wide views from looking past the open sweep; there are no added side walls to hide those angles.

The old skirting and wall/floor occlusion band are removed. Existing object contact footprints now read their actual alpha falloff, with lighter opacity; floor footprints fade fully before the cove instead of being cut off by its raised geometry. The key light keeps soft real-time shadows, supported by neutral bounce/fill and the original reflection environment.

Verification: `node tools/model-pipeline/check-studio.js` checks geometry budget, smooth normals, tint range, desk clearance, poster mounting, contact alpha/floor clipping and 14,625 frustum rays across intro, desk, drawer, idle and orbit extremes at five viewport ratios. Run alongside the camera, drawer, input, audio and intro checks, TypeScript and production build. No source model, baked texture or poster image is modified by this environment change. Browser checks also covered the current walnut/brass desk, all six newer posters, normal view, side and overhead Free Camera views, and return to the normal camera.

Integration base: `surya-redesign` at `1db18b8`, on isolated branch `codex/seamless-studio-latest`. `DeskFinish.ts`, `DeskAndChair.ts`, `DrawerGeometry.ts`, `PosterLayout.ts`, `WallPosters.ts` and `SurfaceTextures.ts` retain their current-base content. The stage keeps the new zero-argument poster API. The earlier original-audio work is carried separately in local commit `bea1f9c`; no shared checkout or branch is modified.

## Inherited assets: temporary, do not deploy publicly

These files under `static/` came from the original project, and their provenance or redistribution rights are unknown. The full inventory is in [BASELINE.md §5](BASELINE.md).

> **Licensing flag: Henry Heffernan's desk** (its chair is no longer shown; it was replaced by "Office Chair Modern"). The desk is back in the scene as temporary assets, at your request. The repository is MIT-licensed (Copyright 2024 Henry Heffernan), and that covers "the Software and associated documentation files". Whether it also covers the 3D models and baked textures isn't stated, and there is no separate asset licence. Before any public deployment, either get Henry's confirmation that the models are covered (or his permission), or replace them. Until then they're credited on the site and here.

| Group | Status |
|---|---|
| `static/models/World/environment.glb` (desk; the `chair_base`/`chair_seat` and `Background` meshes are hidden) | **Shipped, temporary.** See the licensing flag above |
| `static/models/World/baked_environment_desk.jpg` | **Shipped, temporary.** Derived from `baked_environment.jpg` by `tools/model-pipeline/clean-desk-texture.js`, which removes the old desk objects' footprints. Same flag |
| `static/models/World/baked_environment.jpg` | Original texture, kept unmodified; excluded from the build |
| `static/models/{Computer,Decor}/**` | No longer used by the scene, and excluded from the build |
| `static/textures/monitor/**` (screen layers, static videos) | No longer used by the scene, and excluded from the build |
| `static/audio/**` | **Removed.** All 17 inherited recordings deleted; no audio files shipped. Replaced by original opt-in synthesis; see [AUDIO.md](AUDIO.md). |
| `static/textures/UI/*.svg` | **Still shipped.** Replace in M11 |
| `static/images/favicon.ico` | **Still shipped.** Replace in M13 |
