# Surya K — 3D portfolio

An interactive portfolio: a 3D desk scene rendered with Three.js, with a working desktop on the in-scene screen. The desktop is a separate same-origin page (`src/desktop`) shown through a CSS3D iframe.

> **Work in progress.** The 3D models, textures, videos and audio in `static/` are still inherited from the original project. They are being replaced, and must not be deployed publicly until then. See [ASSETS.md](ASSETS.md).

## Credits

This project is built on Henry Heffernan's open-source 3D portfolio ([henryjeff/portfolio-website](https://github.com/henryjeff/portfolio-website)), used under the MIT License. The original copyright notice is kept in [LICENSE.md](LICENSE.md). Third-party libraries are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Development

```bash
npm ci            # install the exact versions in package-lock.json
npm run dev       # dev server with live reload (prints its URL)
```

- 3D scene: `/`. Append `?debug` for an FPS panel and `#debug` for lil-gui.
- Desktop on its own: `/desktop/`. Append `?mode=compact` to force the phone layout.

## Production build

```bash
npm run build     # writes the static site to public/
npm run preview   # serves public/ at http://127.0.0.1:4173
```

The output is fully static. Any static host can serve `public/`, and there is no backend.

## Editing the desktop content

All portfolio text lives in `src/desktop/content/`. See [src/desktop/content/README.md](src/desktop/content/README.md).
