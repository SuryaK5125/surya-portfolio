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
