# Third-party notices

## Original project

- **henryjeff/portfolio-website** by Henry Heffernan. MIT License, Copyright 2024 Henry Heffernan. The rendering, camera, screen and audio systems in `src/Application` derive from it. Notice kept in [LICENSE.md](LICENSE.md).
- *To verify:* `Utils/EventEmitter.ts` and the `Application` singleton with `Sizes`/`Time`/`Resources` follow the structure taught in Bruno Simon's Three.js Journey course. Confirm where this code came from and credit it here if required.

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
