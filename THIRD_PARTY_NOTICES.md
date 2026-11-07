# Third-party notices

## Original project

- **henryjeff/portfolio-website** by Henry Heffernan. MIT License, Copyright 2024 Henry Heffernan. The rendering, camera, screen and audio systems in `src/Application` derive from it. Notice kept in [LICENSE.md](LICENSE.md).
- *To verify:* `Utils/EventEmitter.ts` and the `Application` singleton with `Sizes`/`Time`/`Resources` follow the structure taught in Bruno Simon's Three.js Journey course. Confirm where this code came from and credit it here if required.

## 3D models

### Laptop: `static/models/Laptop/laptop.glb`

This work is based on "Laptop Dell Latitude 5400" (https://sketchfab.com/3d-models/laptop-dell-latitude-5400-c3dfc53a600e427c9db9be83aec9860d) by Yolala1232 (https://sketchfab.com/Yolala1232), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).

**Changes made** (by `tools/model-pipeline/build-laptop.js`):
- removed the ground plane, the CPU-brand sticker and the screen wallpaper image
- converted materials to metallic-roughness and consolidated them
- merged meshes, re-oriented the model, and scaled it to millimetres
- downsampled the lid logo texture
- replaced the display quad with a reference node for the live desktop

The same credit is shown on the site under *About this site*, and is embedded in the GLB's `asset` metadata.

Dell and the Dell logo are trademarks of Dell Inc. This project is not affiliated with or endorsed by Dell.

### Speakers: `static/models/Speaker/speaker.glb`

This work is based on "Speaker Bookshelf V2 - Optimized" (https://sketchfab.com/3d-models/speaker-bookshelf-v2-optimized-cbb87dee55e84a389cbccb4ddc0036e0) by rendysix (https://sketchfab.com/ironmenleader), licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).

**Changes made** (by `tools/model-pipeline/build-speaker.js`):
- adjusted material roughness and metalness
- dropped unused attributes and `KHR_materials_specular`
- merged meshes, re-oriented the model, and scaled it to millimetres
- downsampled textures

### Desk and chair (temporary): `static/models/World/environment.glb`

From Henry Heffernan's portfolio (henryjeff/portfolio-website, MIT License, Copyright 2024 Henry Heffernan). The baked texture's desk top has been cleaned of the original desk objects' footprints (`baked_environment_desk.jpg`). Whether the MIT grant covers these 3D assets is unconfirmed; see [ASSETS.md](ASSETS.md) before deploying.

## Bundled libraries

The production JavaScript bundles include these libraries. Webpack also extracts their license comments into `*.LICENSE.txt` next to each bundle.

| Library | License |
|---|---|
| three.js (including the CSS3DRenderer, GLTFLoader and OrbitControls examples) | MIT |
| React, React DOM | MIT |
| framer-motion | MIT |
| @tweenjs/tween.js | MIT |
| bezier-easing | MIT |
| lil-gui | MIT |
| stats.js | MIT |

## Files in the repository

| Path | License |
|---|---|
| `static/draco/` (Google Draco decoders) | Apache-2.0. See `static/draco/README.md`. |
