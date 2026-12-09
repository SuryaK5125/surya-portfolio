# Surya K — 3D portfolio

An interactive portfolio: a 3D desk scene rendered with Three.js, with a working desktop on the in-scene screen. The desktop is a separate same-origin page (`src/desktop`) shown through a CSS3D iframe.

A golden-hour desk to explore: posters and props that react (seasons, a passing Star Destroyer, a
moon lamp, a mug that empties and refills, LEGO Porsche headlights, a hidden crystal behind the 911
poster), drawers with turnable 2x2/3x3 cubes and a working cubing timer, and a Weather app on the
laptop that changes the room's light. The ? button lists them all, with keyboard/touch "Try" buttons.

> **Not cleared for public deployment.** Several assets are temporary or unlicensed: Henry
> Heffernan's desk model and baked texture, the wall posters, the Windows 7 wallpapers, the two
> Minecraft sounds, the favicon, and the Porsche start-up sound (source not yet recorded). The chair
> is "Office Chair Modern" (CC BY 4.0); the old chair meshes are hidden. See [ASSETS.md](ASSETS.md).

## Credits

This project is built on Henry Heffernan's open-source 3D portfolio ([henryjeff/portfolio-website](https://github.com/henryjeff/portfolio-website)), used under the MIT License. The original copyright notice is kept in [LICENSE.md](LICENSE.md).

The laptop is "Laptop Dell Latitude 5400" by [Yolala1232](https://sketchfab.com/Yolala1232), and the speakers are "Speaker Bookshelf V2 - Optimized" by [rendysix](https://sketchfab.com/ironmenleader). Both are licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) and modified. Third-party libraries and models are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## 3D models

Optimised models are built from downloaded sources by dependency-free scripts. See [tools/model-pipeline/README.md](tools/model-pipeline/README.md).

World units are millimetres. Composition and camera framing live in `src/Application/World/SceneLayout.ts`.

## Development

```bash
npm ci            # install the exact versions in package-lock.json
npm run dev       # dev server with live reload (prints its URL)
```

- 3D scene: `/`. Append `?debug` for an FPS panel and `#debug` for lil-gui.
- Desktop on its own: `/desktop/`. Append `?mode=compact` to force the phone layout.
- About page on its own: `/about/`. It's also shown inside the desktop's **Who Am I?** browser.

## Checks

```bash
npm test          # every regression check in tools/ (no browser needed)
npx tsc --noEmit -p src
```

## Performance on other devices

- **Any device:** add `?perf` to the URL. A small readout shows the GPU, load times, frame rate
  (average, 95th percentile, worst), draw calls and where the quality ladder ended up. **Copy** puts
  it on the clipboard so someone can send it back.
- **This machine, simulated devices:** with `npm run preview` running, `npm run perf` cold-loads the
  build in Chrome as `desktop`, `low` (4x slower CPU, slow broadband) and `phone` (390 px, 3x, 4x
  slower CPU, 4G), or `npm run perf -- phone` for one. CPU and network are throttled; the GPU is not,
  so frame rates still reflect this PC. Results are saved in `perf-results/` (ignored by git) to
  compare builds.

## Production build

```bash
npm run build     # writes the static site to public/
npm run preview   # serves public/ at http://127.0.0.1:4173
```

The output is fully static. Any static host can serve `public/`, and there is no backend.

## Editing the desktop content

All portfolio text lives in `src/desktop/content/`. See [src/desktop/content/README.md](src/desktop/content/README.md).
