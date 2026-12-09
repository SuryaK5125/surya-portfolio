# Asset provenance ledger

Every visual and audio asset the site ships must appear here with its origin and license.

**Rules:**
- No AI-generated images, textures, photographs, audio or 3D models.
- Only original work, or files with a clear license that allows redistribution.
- Personal files (photos, the resume PDF) are stripped of metadata before they are added.

## Inspiration & foundations

The original inspiration for this interactive workspace and its technical foundations. This portfolio builds upon that concept with its own environment, visual identity, Windows 7-inspired desktop, personal interests and interactions.

The application scaffold, resource loading, rendering, camera controls and mixed WebGL/CSS3D screen adapt code from Henry Heffernan’s portfolio. The original copyright and MIT permission notice are preserved in [LICENSE.md](LICENSE.md) and shipped at `licenses/portfolio-MIT.txt`. The inherited desk model and baked texture have a separate provenance note below. [Original website](https://henryheffernan.com/) · [Source repository](https://github.com/henryjeff/portfolio-website) · [Upstream MIT licence](https://github.com/henryjeff/portfolio-website/blob/master/LICENSE.md)

## Scene and desktop assets

| Asset | Path | Author / tool | Source | License | Reviewed |
|---|---|---|---|---|---|
| Laptop model (Dell Latitude 5400) | `static/models/Laptop/laptop.meshopt.glb` | Yolala1232. `build-laptop.js` converts materials, merges and rescales meshes, removes stickers and screen art. `Laptop.ts` adjusts casing and key roughness. | [Sketchfab](https://sketchfab.com/3d-models/laptop-dell-latitude-5400-c3dfc53a600e427c9db9be83aec9860d) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Shows Dell trademarks. | Yes |
| Bookshelf speaker (used twice) | `static/models/Speaker/speaker.meshopt.glb` | rendysix. `build-speaker.js` adjusts materials, merges and rescales geometry, and downsamples textures. | [Sketchfab](https://sketchfab.com/3d-models/speaker-bookshelf-v2-optimized-cbb87dee55e84a389cbccb4ddc0036e0) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Yes |
| LEGO 10295 Porsche 911 model | `static/models/Porsche/porsche.meshopt.glb` | Sleepy Sea Otter. Hidden parts and stud logos removed, simplified, materials merged, and rescaled. [Pipeline details](tools/model-pipeline/PORSCHE.md) | [Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Depicts LEGO and Porsche products and the Porsche crest (trademarks). | Yes |
| Seamless studio cyclorama | `src/Application/World/Stage.ts`, `StudioEnvironment.ts` | One original floor/cove/backdrop mesh, analytic smooth normals, subtle vertex tint; no image textures, side walls or fog | Original code | Project (MIT) | Yes |
| Contact shadows (soft footprints under objects, wall/floor occlusion) | `src/Application/World/ContactShadows.ts` | Alpha falloffs generated on a canvas in code; seam band removed for the studio sweep | Original | Project (MIT) | Yes |
| Interaction sounds (laptop controls, drawer slide) | `src/Application/Audio/AudioSources.ts` | Original Web Audio oscillator, seeded noise and envelope recipes; no recordings, system sounds or external assets | Original code | Project (MIT) | Yes |
| Golden-hour lighting and window shadows | `src/Application/World/Lighting.ts`, `WindowLight.ts`, `src/Application/Utils/SoftShadows.ts` | Original lighting setup and pane-shaped shadow caster, using Three.js lights and `RoomEnvironment` | Original scene implementation | Project (MIT) | Yes |
| Matte LCD finish | `src/Application/World/MonitorScreen.ts` | Custom shader for camera-dependent glare, colour and contrast, pixel detail, backlight variation and surface marks, applied over the inherited mixed-rendering screen architecture | Original shader | Project (MIT) | Yes |
| Desktop icons (Aero-style object icons and line SVGs) | `src/desktop/icons.tsx` | Hand-written SVG paths and gradients in code | Original | Project (MIT) | Yes |
| Desktop shell and Aero Arcs wallpaper | `src/desktop/desktop.css`, `src/desktop/wallpaper.svg`, `src/desktop/Desktop.tsx` | Custom Aero-inspired styling, window manager, taskbar, Start menu and SVG wallpaper. Windows 7 stock wallpaper artwork is credited separately. | Original | Project (MIT) | Yes |
| Desktop applications | `src/desktop/apps/`, `src/desktop/registry.tsx`, `src/desktop/rendererStats.ts` | File Explorer and virtual filesystem, Command Prompt, Projects, Experience, Who Am I?, Resume, Contact, Wallpaper Studio, Credits, and System Monitor with live Three.js renderer data | Original application code | Project (MIT) | Yes |
| Wallpapers "Deep Water", "Warm Dusk", "Graphite" | `src/desktop/content/wallpapers.ts` | CSS gradients written in code | Original | Project (MIT) | Yes |
| About page (`/about/`), including the placeholder portrait silhouette | `src/about/*` | Hand-written code, CSS and SVG | Original | Project (MIT) | Yes |
| Minecraft-inspired theme (Konami code): pixel landscape wallpaper and stone/inventory styling | `src/desktop/minecraft-wallpaper.svg`, `src/desktop/minecraft.css` | Landscape generated by a script as plain SVG rectangles; UI styled in CSS. No Mojang/Microsoft textures, fonts, logos or sounds | Original | Project (MIT) | Yes |
| Minecraft-theme item icons (chest, crafting table, name tag, book, paper, disc, sun and cloud, painting, clock, sign, map, command block), advancement toasts and XP bar | `src/desktop/pixelIcons.tsx`, `src/desktop/Desktop.tsx`, `src/desktop/minecraft.css` | Drawn for this project as 16×16 rectangle grids in code; advancement titles are original. No game textures, sprites or text copied | Original | Project (MIT) | Yes |
| Tiny5 (pixel lettering in the Minecraft theme) | `src/desktop/fonts/tiny5-latin.woff2` | The Tiny5 Project Authors. Self-hosted Google Fonts Latin-subset WOFF2. Not the game's font | [Tiny5](https://github.com/Gissio/font_tiny5) | [OFL 1.1](static/licenses/tiny5-OFL.txt) | Yes |
| Poster frames (paper sheets, layout) | `src/Application/World/WallPosters.ts` | Geometry in code | Original | Project (MIT) | Yes |
| Photos for "Who Am I?" (present-day, childhood) | `static/desktop/photo.jpeg`, `static/desktop/childhood.jpg` | Surya K's own photographs; childhood photo resized and re-encoded without EXIF | Own photographs | Own work | Yes |
| Public resume and phone preview | `static/desktop/resume.pdf`, `resume-page-1.png` | Surya K’s resume. Public copy redacted with PyMuPDF and rasterized at 200 dpi for phones. | Own document | Own work | Yes |
| Site icon | `static/images/favicon.png` | Added in this project in commit `8777e6a`. Original artwork source and author are unverified. | Project history | Unconfirmed | No |
| Headphone with stand | `static/models/Props/headphones.meshopt.glb` | Halil Kantarci. Geometry simplified and grouped, optional layers removed, textures reduced, and scaled to 300 mm. | [Sketchfab](https://sketchfab.com/3d-models/headphone-with-stand-4ffedc9bffad4a549f6e0a46b0f92b05) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Yes |
| Sliding drawers, liners, mousepad and room trim | `CubingDrawer.ts`, `DrawerGeometry.ts`, `DeskProps.ts`, `StudioEnvironment.ts` | Original mechanism, interactions and geometry. The drawer fronts and pulls reuse the desk’s baked finish. | Original code and inherited desk texture | Project MIT for original code. Desk texture rights are unconfirmed. | Yes |
| Office Chair Modern | `static/models/Props/chair.meshopt.glb` | thethieme. Transforms baked, geometry grounded and rotated, textures reduced. | [Sketchfab](https://sketchfab.com/3d-models/office-chair-modern-675f34f7304e4d92812a41e9750539aa) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Yes |
| Computer mouse A4Tech bloody V7 | `static/models/Props/mouse.meshopt.glb` | Prokyovec. Transforms baked, geometry simplified and resized, similar materials consolidated. | [Sketchfab](https://sketchfab.com/3d-models/computer-mouse-a4tech-bloody-v7-69e3f3ec5cc44b14afaa85c53db09c1f) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Yes |
| Solved 2x2, 3x3 and 4x4 cubes | `static/models/Props/cube-{2x2,3x3,4x4}.glb` | Default Digital; `tools/model-pipeline/build-cubes.js`. Only the 4x4 is loaded now: the 2x2 and 3x3 in the drawer are built in code (`PuzzleCube.ts`) so they can turn; their GLBs stay in the repo but aren't downloaded. | [Sketchfab](https://sketchfab.com/3d-models/rubiks-cubes-solved-and-unsolved-4906dda419924335b02332c69adb3d38) | CC BY 4.0; source license, runtime credits, notices and GLB metadata retained. | Yes |
| Dust particles, coffee mug and steam, hotspot markers and vignette | `DustMotes.ts`, `CoffeeMug.ts`, `CoffeeSteam.ts`, `SceneHotspots.ts`, `src/index.html`, `src/Application/UI/design-pass.css` | Original geometry, shaders, animation and CSS | Original | Project (MIT) | Yes |
| Coffee machine brewing (double-click the empty mug) | `static/sounds/coffee-brew.mp3` | Pixabay upload `pwlpl-coffee-machine-sound-effect-521084` (original in `assets-source/sounds/`), trimmed to 4.45 s, mono, loudness-normalised, metadata removed. | [Pixabay](https://pixabay.com/sound-effects/) | Pixabay Content License (free to use, no attribution required) | Yes |
| Minecraft XP pickup (Minecraft theme switched on) | `static/sounds/mc-xp.mp3` | Mojang's in-game sound, from a YouTube re-upload ("SFX Central"); trimmed, mono, metadata removed. Original in `assets-source/sounds/`. | Minecraft (Mojang Studios) | **© Mojang. Not licensed: local use only, replace before any public deploy** | No |
| Minecraft potion drinking (mug, in the Minecraft theme) | `static/sounds/mc-drink.mp3` | Mojang's in-game sound, from a YouTube re-upload ("Gaming Sound FX"); trimmed, mono, metadata removed. Originals in `assets-source/sounds/`. | Minecraft (Mojang Studios) | **© Mojang. Not licensed: local use only, replace before any public deploy** | No |
| Porsche start-up sound (double-click the LEGO Porsche) | `static/sounds/porsche-start.mp3` | Supplied by the site owner as copyright-free; original source not recorded in the file (ID3 tag holds only the encoder). About 3 s; loudness-normalised to about −20 LUFS like the other recordings, mono 96 kbps, metadata removed (the owner's original is in `assets-source/sounds/pre-normalize/`). | Owner-supplied | Copyright-free per owner; **add the source link and licence here** | Yes |
| Caveat (handwriting on the notepad pages) | `static/fonts/caveat-latin-500-normal.woff2` | The Caveat Project Authors. Self-hosted Latin-subset WOFF2 (weight 500) from the @fontsource/caveat 5.0.8 package. | [Caveat](https://github.com/googlefonts/caveat) | [OFL 1.1](static/licenses/caveat-OFL.txt) | Yes |
| Inter Tight and JetBrains Mono | `static/fonts/` | The Inter Project Authors and the JetBrains Mono Project Authors. Self-hosted Google Fonts Latin-subset WOFF2 files. | [Inter Tight](https://github.com/rsms/inter-tight), [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | [Inter Tight OFL 1.1](https://github.com/google/fonts/blob/main/ofl/intertight/OFL.txt), [JetBrains Mono OFL 1.1](https://github.com/google/fonts/blob/main/ofl/jetbrainsmono/OFL.txt) | Yes |
| Desk wiring (mouse, charger, speaker, moon lamp, plugs, floor power strip) | `src/Application/World/Cables.ts` | Procedural tubes and boxes, braid bump drawn on a canvas in code | Original | Project (MIT) | Yes |
| Magnetic levitating moon lamp | `src/Application/World/MoonLamp.ts` | Original geometry, finish, ivory emission and reduced-motion-aware levitation and rotation | Original code | Project (MIT) | Yes |
| CGI Moon Kit lunar maps | `static/textures/moon-lamp/lunar-color.jpg`, `lunar-normal.jpg` | NASA’s Scientific Visualization Studio. Visualization by Ernie Wright, science by Noah Petro. LROC colour map and a tangent-space normal map derived from LOLA elevation by `build-moon-normal.js`. | [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) | [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) | Yes |
| Original speedcubing timer and personal-best panel | `src/Application/World/CubingTimer.ts`, `TimerRecordsPanel.ts` | Original unbranded geometry and records interface | Original code | Project (MIT) | Yes |

See [cubing asset pipeline, records configuration and license review](tools/model-pipeline/CUBING.md).

See [desk prop pipeline and drawer inspection](tools/model-pipeline/DESK-PROPS.md) for budgets, measured geometry, clearances and verification.

## Downloaded sources (not shipped)

Kept under `assets-source/`, which is gitignored except for each `license.txt`.

| Source | License | Status |
|---|---|---|
| `assets-source/dell-latitude-5400/`: "Laptop Dell Latitude 5400" by Yolala1232 | CC-BY-4.0 | Built into `laptop.glb` |
| `assets-source/speaker_bookshelf_v2_-_optimized/`: "Speaker Bookshelf V2 - Optimized" by rendysix | CC-BY-4.0 | Built into `speaker.glb` |
| `assets-source/lego-porsche/`: "LEGO 10295 Porsche 911 (Turbo)" by Sleepy Sea Otter ([Sketchfab](https://sketchfab.com/3d-models/lego-10295-porsche-911-turbo-73d0cef548c04c3f9b6cef9871ea8d52)) | CC-BY-4.0 | Built into `porsche.glb` (15M → 100k triangles). LEGO and Porsche trademarks apply. |
| `assets-source/headphone_with_stand/`: "Headphone with stand" by Halil Kantarci | CC BY 4.0 | Optimized into `headphones.glb`; source remains unmodified |
| `assets-source/computer_mouse_a4tech_bloody_v7/`: "Computer mouse A4Tech bloody V7" by Prokyovec | CC BY 4.0 | Built from the user-downloaded archive; transforms baked, simplified and grounded in mm; no textures |
| `assets-source/office_chair_modern/`: "Office Chair Modern" by thethieme | CC BY 4.0 | Built into `chair.glb`: transforms baked, true size in mm, turned to face the desk, grounded; geometry unchanged (1,234 triangles); textures 2048 px → 1024/512 px |

Archived sources and their licence notices are retained separately. [Third-party notices](THIRD_PARTY_NOTICES.md)

## Third-party wall posters (credited in the Credits app)

The eight wall prints in `static/textures/posters/local/` were supplied by Surya K. The reference links below help identify the images. Original creators and redistribution permissions remain unverified.

| File | Artwork | Reference |
|---|---|---|
| `f40.jpg` | Ferrari F40 | [Pinterest](https://in.pinterest.com/pin/1003176885757825280/) |
| `porsche-911.jpg` | Porsche 911 | [Pinterest](https://in.pinterest.com/pin/1003247254494803816/) |
| `m3-e30.jpg` | BMW E30 M3 | [Pinterest](https://in.pinterest.com/pin/899312619346044827/) |
| `star-destroyer.jpg` | Imperial Star Destroyer | [Pinterest](https://www.pinterest.com/pin/559853797398470802/) |
| `blue-orchid.jpg` | Blue Orchid | [Pinterest](https://in.pinterest.com/pin/1108096683334616913/) |
| `tsubaki.jpg` | Tsubaki | [Pinterest](https://in.pinterest.com/pin/909304981044055269/) |
| `gos-game.jpg` | Ghost of Tsushima | [Pinterest reference](https://www.pinterest.com/ideas/ghost-of-tsushima-logo-no-background/946215481571/) |
| `resident-evil-4.jpg` | Resident Evil 4 | [Pinterest](https://in.pinterest.com/pin/1031535489645022539/) |

## Windows 7 wallpapers

The three stock images were supplied by Surya K. Redistribution permission is unconfirmed.

| File under `static/desktop/wallpapers/` | Artwork | Creator and source |
|---|---|---|
| `img0.jpg` | Windows 7 Default (Img0), including the Windows logo | Chuck Anderson and Erik Attkisson, for Microsoft. [NoPattern Studio](https://nopattern.com/Microsoft-Windows-7) · [Image metadata reference](https://exiftools.com/results/15ba20be-b33b-4385-aadb-c04faccf936c) |
| `img6.jpg` | Autumn Leaves (Img6) | Will Austin. [Photographer’s Windows 7 collection](https://willaustinphoto.com/microsoft-windows-7-wallpaper/) |
| `img1.jpg` | Sky Turtle (Img19 in Windows 7) | Yuko Kondo, for Microsoft. [Illustrator’s portfolio](https://yukokondo.com/) |

## Drawer models

`build-drawer-props.js` packages the Notepad, Mirror Cube and Digital Camera. `build-megaminx.js` packages the Megaminx. Full-quality source GLBs remain under `assets-source/`.

The original Sketchfab GLBs record each title, creator, source URL and licence in `asset.extras`. The packaged models retain that attribution.

| Source model | Shipped file under `static/models/Props/` | Creator and licence | Packaging changes |
|---|---|---|---|
| [Notepad](https://sketchfab.com/3d-models/notepad-ece41dfea050460d962b09a2c2596147) | `notepad.glb` | [FractalSpace](https://sketchfab.com/fractalspace), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Scaled to millimetres, grounded and batched by material, preserving texture resolution |
| [Standard Mirror Rubik’s Cube (Silver)](https://sketchfab.com/3d-models/standard-mirror-rubiks-cube-silver-7d3e55b0dbc84a50bc6449f05a1f34e3) | `mirror-cube.glb` | [SonnyG1](https://sketchfab.com/SonnyG1), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | Scaled, grounded and batched by material, with two maps resized |
| [Megaminx](https://sketchfab.com/3d-models/megaminx-d73b5fe48c4d481da66cdf24ee02708d) | `megaminx.glb` | [SonnyG1](https://sketchfab.com/SonnyG1), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) | Preserved original geometry and materials, converted to millimetres, omitted unused UVs and consolidated 195 meshes into 13 material batches with `build-megaminx.js` |
| [Digital Camera](https://sketchfab.com/3d-models/digital-camera-1fc28e2367594229a9f1f2e586a8cff3) | `digital-camera.glb` | [xxseany](https://sketchfab.com/xxseany), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Scaled, rotated lens-up and batched, with three maps resized and LCD emission removed |

The adapted Mirror Cube and Megaminx GLBs retain CC BY-NC-SA 4.0. Use and redistribution are subject to its NonCommercial and ShareAlike terms. [Creative Commons licence](https://creativecommons.org/licenses/by-nc-sa/4.0/)

`assets-source/rubiks_cubes_solved_and_unsolved/` is CC BY 4.0 by Default Digital. Only its three solved variants are shipped; source files remain unchanged.


## Seamless studio environment

`StudioEnvironment.ts` builds one original indexed floor/backdrop: 2,560 triangles and 1,365 vertices, one material/draw call with no image maps or per-frame geometry work. The continuous backdrop still spans 160 m across, extends 28 m forward and rises 24 m. A small 12 mm floor fillet fits beneath an original 84 × 14 mm matte baseboard (12 triangles, one extra draw call), rather than intersecting a large floor curve. Its endpoints remain outside supported views. The requested coordinated palette is wall `#A8BDB0`, floor `#555957`, baseboard `#E5E3DC` and side atmosphere `#899D94`; broad surface variation remains below 1.3%, with no screen grain or fog.

The floor remains y = -743 mm and the display plane z = -630 mm, approximately 75 mm behind the desktop. The current desk, chair, scattered cubes and tabletop objects retain their transforms. All current poster images, paper dimensions, authored layout, spacing, proportions, putty mounts and print-depth fix remain intact; the prints sit within 3 mm of the wall.

Free Camera retains its zoom range, floor clearance, target and entry/exit behavior. Its yaw is bounded by the viewport's horizontal field of view with a 10-degree margin (about ±51 degrees at 16:9, ±44 degrees at 21:9 and up to ±65 degrees in portrait). Bounds update on resize. This prevents wide views from looking past the open sweep; there are no added side walls to hide those angles.

The old wall/floor occlusion band remains removed; the current ivory baseboard is original simple code geometry. Existing object contact footprints now read their actual alpha falloff, with lighter opacity; floor footprints fade fully before the cove instead of being cut off by its raised geometry. The key light keeps soft real-time shadows, supported by neutral bounce/fill and the original reflection environment.

Verification: `node tools/model-pipeline/check-studio.js` checks geometry budget, smooth normals, tint range, desk clearance, poster mounting, contact alpha/floor clipping and 14,625 frustum rays across intro, desk, drawer, idle and orbit extremes at five viewport ratios. Run alongside the camera, drawer, input, audio and intro checks, TypeScript and production build. No source model, baked texture or poster image is modified by this environment change. The prior studio revision was checked in the browser. For this clearance/controller-removal revision, fresh front/side/Free Camera screenshots could not be captured: the in-app browser repeatedly timed out attaching a localhost tab (visible and background modes). Automated coverage, collision, mount-depth and drawer interaction checks passed; fresh visual review remains required.


## Floor plants

The palm and fern are extracted from [Loft (13) Living Room Interior by dasy444](https://sketchfab.com/3d-models/loft-13-living-room-interior-cfc0e5806d14415d9e9adaa08a59ddcf). The local 12,652,252-byte source remains under `assets-source/`. Run `node tools/model-pipeline/build-floor-plants.js` to regenerate `static/models/Props/floor-plants.glb`.

The extraction keeps both matching pots, the original foliage cutout geometry, alpha thresholds, normals, UVs and three full-resolution textures. It groups each plant around its pot base and batches cutouts by material. The result is 893,008 bytes, 641 vertices and 710 triangles across four draw calls before shadows.

The GLB identifies the download as Sketchfab Standard. Confirm permission before serving the extractable GLB from a public deployment. [Sketchfab License Agreement](https://sketchfab.com/licenses)

## Inherited assets: temporary, do not deploy publicly

These files under `static/` came from the original project, and their provenance or redistribution rights are unknown.

> **Licensing flag: Henry Heffernan's desk** (its chair is no longer shown; it was replaced by "Office Chair Modern"). The desk is back in the scene as temporary assets, at your request. The repository is MIT-licensed (Copyright 2024 Henry Heffernan), and that covers "the Software and associated documentation files". Whether it also covers the 3D models and baked textures isn't stated, and there is no separate asset licence. Before any public deployment, either get Henry's confirmation that the models are covered (or his permission), or replace them. Until then they're credited on the site and here.

| Group | Status |
|---|---|
| `static/models/World/environment.glb` (desk; the `chair_base`/`chair_seat` and `Background` meshes are hidden) | **Shipped, temporary.** See the licensing flag above |
| `static/models/World/baked_environment_desk.jpg` | **Shipped, temporary.** Derived from `baked_environment.jpg` by `tools/model-pipeline/clean-desk-texture.js`, which removes footprints from the old desk objects. The runtime also grades the baked finish and overlays a procedural walnut top. |

## Mobile discovery character (original UI artwork)

The seated 2D pixel character in `src/desktop/components/ThemeDiscovery.tsx` is an original rectangle-based SVG interpretation requested for the Minecraft-theme discovery flow. No game sprite, texture, logo, font, external image, AI-generated visual or 3D model is used. Project-original source, MIT. Existing model/poster licensing statuses above are unchanged. It sits behind app windows, just above the taskbar; its notification is opened deliberately rather than automatically. Phone/coarse-pointer users get a theme-switch button, while keyboard users get the existing Konami sequence.

## Production delivery packaging (2026-11-09)

Editable GLBs, transforms, materials, poster files and scene layout are retained. Six `.meshopt.glb` delivery variants are generated by `tools/loading/package-models.cjs`: headphones, mouse, chair, laptop, Porsche and speakers. Existing asset authors, licences and attribution above continue to apply to these delivery variants.

Modifications are lossless geometry buffer encoding (`EXT_meshopt_compression`, no extra quantization, reordering or decimation) and lossless PNG-to-WebP encoding (`EXT_texture_webp`, no resizing). The offline pipeline asserts byte-identical decoded buffer views using the exact decoder bundled with the installed Three.js, and identical RGBA pixels for each converted image. Original JPEGs are copied unchanged. Source/delivery hashes and exact sizes are recorded in `tools/loading/model-sizes.json`. Raw versions of these six models are excluded from the production copy, avoiding duplicate downloads/deployment files.

Meshoptimizer encoder 0.22.0 is MIT-licensed, an offline dependency under `tools/loading/` only. The runtime decoder is the MIT-licensed implementation distributed with Three.js (0.164.1 since the upgrade; `three/examples/jsm/libs/meshopt_decoder.module.js`). No new runtime dependencies, textures, artwork, generated visuals or third-party models are introduced. See `tools/loading/README.md` for reproduction.

The decoder copyright and complete MIT permission notice are shipped at `static/licenses/meshoptimizer.txt` (production URL `licenses/meshoptimizer.txt`), since the minifier does not retain its original line comments.

The font copyright and full SIL Open Font License notices ship at `licenses/intertight-OFL.txt` and `licenses/jetbrainsmono-OFL.txt`. [Inter Tight notice](static/licenses/intertight-OFL.txt) · [JetBrains Mono notice](static/licenses/jetbrainsmono-OFL.txt)
