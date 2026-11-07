# M0 Baseline

A snapshot of the inherited site **before** any redesign work. Later milestones are measured against it.
Recorded 2026-11-08. Every figure here comes from a command that was actually run, except those marked *(manual)*, which still need to be measured in a browser.

---

## 1. Environment

| Item | Value |
|---|---|
| OS | Windows 11 Home 10.0.26200 |
| Node / npm | v24.21.0 / 11.19.0 |
| Branch / HEAD | `surya-redesign` @ `c53c5a5` ("add MIT license") |
| Upstream | Local clone of `github.com/henryjeff/portfolio-website`. The remote is still named `origin` (see §7). |
| Working tree | ` M package.json` (only change) |
| Dev server | Already running: PID 7564 (`webpack serve --config ./bundler/webpack.dev.js`) on `:8080`. No second instance was started. |

**Your TypeScript compatibility fix (keep it):** `package.json` devDependencies gained `"@types/node": "16.18.11"` (exact pin, not committed yet).
- TypeScript here is 4.9.5. The most likely reason for the pin (inferred, not reproduced): recent `@types/node` releases, which would otherwise be pulled in transitively, use TS 5-only syntax that TS 4.9 can't parse.
- With the pin in place, the type check is green.
- **Result:** `npx tsc --noEmit -p src/tsconfig.json` gives **0 errors**.

## 2. Build result

`npm run build` (`webpack --config ./bundler/webpack.prod.js`): **succeeded**, exit 0, 60.7 s, **0 errors and 3 warnings**. All three warnings are webpack's performance hints:
1. `asset size limit`: 28 assets exceed 244 KiB.
2. `entrypoint size limit`: `main` = 912 KiB (`bundle.[hash].js` 908 KiB + `main.css` 4.6 KiB).
3. `webpack performance recommendations` (generic follow-on to the two above).

| Output (`public/`) | Files | Size |
|---|---|---|
| **Total** | 79 | **96.82 MiB** |
| Requested by the app at runtime | 29 | **12.18 MiB** |
| Source maps (`.js.map`, `.css.map`) | 2 | 3.23 MiB |
| Copied but **never requested** | 48 | **81.41 MiB** |

**Why so much goes unused:**
- `CopyWebpackPlugin` copies **all of `static/`**.
- `html-loader` *also* emits hashed copies of the two `<video>` files and the favicon. As a result, `base-static.mp4` and `static-texture-layer.mp4` (7.0 MiB together) ship twice, and the UI SVGs and favicon ship twice too.

**Biggest unused files:**

| File | Size |
|---|---|
| `textures/monitor/video/real.mp4` | 37.1 MiB |
| `audio/radio/{1,2,3}.mp3` | 15.5 MiB |
| `textures/monitor/layers/png/{dust,smudges,shadow,reflection}.png` | 10.7 MiB |
| `audio/computer/idle*.wav` | 4.8 MiB |
| Duplicate un-hashed videos | 7.0 MiB |
| `draco/**` (no `DRACOLoader` is wired up) | 3.1 MiB |
| `textures/environmentMap/*` | 1.3 MiB |
| `models/Decor/baked_decor.jpg` (superseded by `_modified`) | 1.0 MiB |

Two more things to note:
- **Production ships source maps** (`devtool: 'source-map'` in `webpack.common.js`).
- `bundle.*.js.LICENSE.txt` is not requested at runtime, but it carries the bundled libraries' license notices. **It must keep shipping.**

### Initial-load payload (estimated)

This is the sum of every file the app requests: the bundle, CSS, HTML, favicon, the 19 `sources.ts` entries, the two `<video>` files and four SVG icons. It comes to **≈ 12.2 MiB from the same origin**. That does **not** include:
- the Google Analytics script;
- the remote iframe `os.henryheffernan.com` and everything it loads.

The two static videos (7.0 MiB) are **57 %** of the first-party payload. Measure the real transfer in DevTools *(manual)*, because video may stream in part.

## 3. Dependencies (installed versions, nothing upgraded)

**Runtime code that is actually imported:**

| Package | Version |
|---|---|
| three | 0.137.5 |
| react / react-dom | 17.0.2 |
| framer-motion | 6.5.1 |
| @tweenjs/tween.js | 18.6.4 |
| bezier-easing | 2.1.0 |
| lil-gui | 0.16.1 |
| stats.js | 0.17.0 |

**Build tooling (listed under `dependencies`):**

| Package | Version |
|---|---|
| webpack | 5.112.2 |
| webpack-cli | 4.10.0 |
| webpack-dev-server | 4.15.2 |
| webpack-merge | 5.10.0 |
| typescript | 4.9.5 |
| ts-loader | 9.6.2 |
| @babel/core | 7.29.13 |
| @babel/preset-env | 7.29.7 |
| @babel/preset-react | 7.29.7 |
| babel-loader | 8.4.1 |
| css-loader | 6.11.0 |
| style-loader | 3.3.4 |
| mini-css-extract-plugin | 2.10.2 |
| html-loader | 3.1.2 |
| html-webpack-plugin | 5.6.8 |
| copy-webpack-plugin | 10.2.4 |
| clean-webpack-plugin | 4.0.0 |
| file-loader | 6.2.0 |
| raw-loader | 4.0.2 |
| glslify | 7.1.1 |
| glslify-loader | 2.0.0 |
| glslify-import-loader | 0.1.2 |
| ip | 1.1.9 |
| portfinder-sync | 0.0.2 |

**devDependencies:**

| Package | Version |
|---|---|
| @babel/preset-typescript | 7.29.7 |
| @types/node | 16.18.11 |
| @types/react | 17.0.93 |
| @types/react-dom | 17.0.26 |
| @types/stats.js | 0.17.4 |
| @types/three | 0.138.0 |
| @types/tweenjs | 1.0.8 |

**Flagged. No action in M0; any removal needs your approval later:**
- **Never imported:** `gsap` 3.15.1, `camera-controls` 1.38.2.
- **Used only by `server/index.ts`:** `express` 4.22.3, `cors` 2.8.6, `body-parser` 1.20.9, `compression` 1.8.2, `nodemailer` 6.10.1.
- **`ip` 1.1.9** has a published advisory (`isPublic` SSRF). It is used only by the dev server banner, so the exposure is low.

## 4. `package-lock.json` assessment

| Check | Result |
|---|---|
| Exists | Yes, 362 KB, `lockfileVersion: 3` |
| Tracked by git | **No.** `.gitignore` line 2 ignores it. |
| Matches installed tree | Yes. `npm ls --all` shows 0 invalid, missing or extraneous packages. |
| Sources | All 647 entries resolve from `https://registry.npmjs.org/`. No git, file or tarball URLs. |
| Includes your TS fix | Yes, `node_modules/@types/node` = 16.18.11. |

**Verdict:** safe to commit as-is for reproducible installs (`npm ci`), with no version changes.

**Proposed change (needs your approval):**
1. Commit the `@types/node` pin in `package.json`.
2. Remove `package-lock.json` from `.gitignore` and commit the lockfile in the same or the next commit, so the two always agree.

**Caveat:** future `npm install` runs on another OS may add platform-optional entries. That is normal with lockfile v3 and not an upgrade.

## 5. Asset inventory (`static/`, 87 MB)

Status key:
- **⛔ Do not deploy:** created by the original author, or provenance and redistribution rights unknown. Fine for local development. **Replace before any public deployment.**
- **✅ Licensed:** a clear license is present.

| Path | Size | Used at runtime? | Suspected origin | Status |
|---|---|---|---|---|
| `models/Computer/computer_setup.glb` + `baked_computer.jpg` | 0.1 + 1.0 MB | Yes | Original author (Blender 2.x export, 4,256 tris) | ⛔ |
| `models/World/environment.glb` + `baked_environment.jpg` | 0.1 + 0.75 MB | Yes | Original author (3,624 tris) | ⛔ |
| `models/Decor/decor.glb` + `baked_decor_modified.jpg` | 0.08 + 0.87 MB | Yes | Original author (3,132 tris) | ⛔ |
| `models/Decor/baked_decor.jpg` | 1.0 MB | No | Original author | ⛔ |
| `textures/monitor/layers/compressed/smudges.jpg`, `shadow-compressed.png` | 0.35 MB | Yes | Unknown | ⛔ |
| `textures/monitor/layers/compressed/reflection-compressed.png`, `layers/png/*` | 10.8 MB | No | Unknown | ⛔ |
| `textures/monitor/video/base-static.mp4`, `static-texture-layer.mp4` | 7.0 MB | Yes (`<video>` in `index.html`) | Unknown | ⛔ |
| `textures/monitor/video/real.mp4` | 37.1 MB | No | Unknown | ⛔ |
| `textures/environmentMap/{px,nx,py,ny,pz,nz}.jpg` | 1.3 MB | No | Unknown | ⛔ |
| `textures/monitor/cursors/cursor.{png,svg}` | 2 KB | No | Unknown | ⛔ |
| `textures/UI/{camera,mouse,volume_on,volume_off}.svg` | 4 KB | Yes (imported by UI) | Unknown | ⛔ |
| `audio/keyboard/key_1..6.mp3`, `audio/mouse/mouse_{down,up}.mp3`, `audio/cc/type.mp3` | 0.1 MB | Yes | Unknown | ⛔ |
| `audio/startup/startup.mp3` | 0.43 MB | Yes | Unknown | ⛔ |
| `audio/atmosphere/office.mp3` | 0.54 MB | Yes | Unknown | ⛔ |
| `audio/atmosphere/office.ogg`, `audio/computer/idle*.wav` | 5.1 MB | No | Unknown | ⛔ |
| `audio/radio/{1,2,3}.mp3` | 15.5 MB | No | Unknown, likely commercial music | ⛔ (highest risk) |
| `images/favicon.ico` | 15 KB | Yes | Original author's identity | ⛔ |
| `images/android-chrome-*`, `apple-touch-icon.png`, `favicon-*.png` | 0.23 MB | No | Original author's identity | ⛔ |
| `images/preview*.jpg` | 0.23 MB | Only via absolute `henryheffernan.com` URLs in meta tags | Original author's identity | ⛔ |
| `draco/**` | 3.7 MB | No (no `DRACOLoader` wired) | Google Draco | ✅ Apache-2.0 (keep the README/notice) |

No web fonts are bundled: the UI uses the system `monospace`.

## 6. Baseline architecture (condensed)

- **Boot:**
  - `src/script.ts` creates `new Application()`. `Application` is a singleton: every class calls `new Application()` to reach shared state.
  - Setup order: Debug → Sizes → Mouse → Loading → Time → three scenes (`scene`, `cssScene`, `overlayScene`) → Resources → Camera → Renderer → `camera.createControls()` → World → UI.
  - Each `Time` tick runs `camera.update()` → `world.update()` → `renderer.update()`.
- **Render layers (bottom to top):**
  1. `#css`: `CSS3DRenderer` holding the iframe.
  2. `#webgl`: main `WebGLRenderer` (alpha, sRGB, no tone mapping, DPR ≤ 2, `pointer-events: none`).
  3. `#overlay`: a **second WebGL context** drawing a full-screen noise shader at 12 % `soft-light`.

  There are **no lights**. All lighting is baked into textures.
- **Models:**
  - `Resources` loads GLTF, texture, cube-texture and audio files listed in `sources.ts` (19 items) and reports progress to the React BIOS loading screen.
  - `BakedModel` replaces each mesh's material with `MeshBasicMaterial({ map: baked })` and scales **each mesh** by 900.
- **Screen** (`World/MonitorScreen.ts`):
  - A 1280×1024 iframe (32 px padding) inside a `CSS3DObject` at the hard-coded position `(0, 950, 255)`, tilted −3°.
  - An invisible `NoBlending` GL plane punches a hole through the WebGL canvas so the CSS layer shows through.
  - Stacked in front of it: a smudge plane, an inner-shadow plane, and two `VideoTexture` static planes.
  - Four enclosing planes give the screen depth, and a view-angle dimmer darkens it off-axis.
  - Layer offsets run along **world +Z**, which only works for a near-vertical screen.
- **Input bridge:**
  1. The parent sees `mousemove` on `#computer-screen`, or receives a `postMessage` `{type, clientX, clientY, key}` from the iframe.
  2. It re-dispatches that as a bubbling `CustomEvent` flagged `inComputer`.
  3. That drives the camera's `enterMonitor` / `leftMonitor` and the click/key sounds.

  The message listener does not check the sender's origin and is re-added on every iframe load.
- **Camera:**
  - Keyframe state machine, `loading → idle` (slow orbit) `⇄ desk` (mouse parallax) `→ monitor`.
  - TWEEN drives transitions with Quintic or Bezier easing. Free cam uses `OrbitControls`.
  - A document `mousedown` toggles idle/desk unless the target id is `prevent-click`.
- **Audio:** `AudioManager` pools `Audio` / `PositionalAudio` with random variants, detune and a lowpass filter. The office ambience is filtered by camera distance.
- **UI:**
  - React 17 renders into `#ui` (BIOS loader, "click to begin") and `#ui-interactive` (name, title and clock overlay, mute and free-cam toggles).
  - `UI/EventBus.ts` is a DOM CustomEvent bus.
  - The only mobile handling is a warning below 768 px.
- **Unused code:** `World/Hitboxes.ts`, `World/Cursor.ts`.

## 7. External and original-author integrations found

| # | Where | What | Planned fix |
|---|---|---|---|
| 1 | `src/index.html` | Google Analytics `G-4FJBF6WF60` (the original author's property), loaded on every visit | M1a |
| 2 | `src/index.html` | Title, description, OG and Twitter tags with the original author's name, bio and `henryheffernan.com` image URLs | M1a |
| 3 | `World/MonitorScreen.ts` | iframe `src = https://os.henryheffernan.com/`; `?dev` switches it to `http://localhost:3000/` | M1a |
| 4 | git config | `origin` → `github.com/henryjeff/portfolio-website` | M1a (local rename, with your go-ahead) |
| 5 | `server/index.ts` | nodemailer endpoint `/api/send-email` with the original author's Gmail addresses hard-coded | M1c |
| 6 | `buildspec.yaml` | The original author's AWS CodeBuild config | M1c |
| 7 | UI components (`LoadingScreen`, `InfoOverlay`) | The original author's name and "HHBIOS" branding | M1b / M11 |

## 8. Performance: targets to measure (not guarantees)

| Metric | Baseline (measured) | Target for the redesign |
|---|---|---|
| JS + CSS entrypoint | 912 KiB (minified, not gzipped) | Measure; no growth without reason |
| First-party initial payload | ≈ 12.2 MiB (estimated from file sizes) | ≤ 8 MiB desktop; ≤ 1 MiB light/mobile path |
| Build output size | 96.8 MiB | Ship only referenced files |
| Scene triangles | ≈ 11k (4,256 + 3,624 + 3,132) | ≤ 150k |
| WebGL contexts | 2 | 1 |
| Video decoders | 2 (continuous) | 0 |
| Draw calls | *(manual: `renderer.info.render.calls` in the console)* | ≤ 60 |
| FPS, desk view | *(manual: `?debug` stats panel)* | 60 on an integrated GPU at DPR 1.5 |
| Transferred bytes, cold load | *(manual: DevTools Network, cache disabled)* | as above |

## 9. Manual testing checklist

Run these against the **already running** dev server, `http://localhost:8080`. Note the result of each.

1. ☐ The BIOS loading screen counts `LOADING RESOURCES (n/19)` up to 19/19, then a **START** popup appears.
2. ☐ After START, the camera eases into the slow idle orbit, and the startup sound and office ambience play.
3. ☐ Clicking anywhere moves the camera to the desk view and mouse movement pans it slightly. Clicking again returns to idle.
4. ☐ Hovering the screen zooms the camera to the monitor and the desktop inside loads. Moving the cursor off the screen returns to the desk view.
5. ☐ Clicking and typing inside the screen play the mouse and keyboard sounds.
6. ☐ The mute toggle silences everything and turns it back on. The free-cam toggle enables orbiting, and turning it off flies back to idle.
7. ☐ Resizing the window keeps the CSS screen aligned with the 3D monitor.
8. ☐ Below 768 px wide, the START popup shows the "best viewed on desktop" warning.
9. ☐ `?debug` shows the stats panel (record the FPS in idle, desk and monitor views). `#debug` opens lil-gui.
10. ☐ In DevTools Network with the cache disabled, record the total transferred size and request count.
11. ☐ Browsers: note behaviour in Chrome, Firefox and Edge, and Safari if available.

> **Privacy note:** the baseline site contacts `googletagmanager.com` (the original author's analytics) and loads `os.henryheffernan.com` inside the screen. To avoid this while testing, block both domains with DevTools → Network request blocking. Item 4 then shows an empty screen.

---

## 10. Proposed next step: M1a, removing external tracking and original-author integrations

**In scope** (two source files, plus one local git setting):
1. **`src/index.html`:**
   - Delete both Google Analytics `<script>` blocks.
   - Replace the title, description and OG/Twitter tags with neutral placeholders in your name, with **no external URLs**. Leave the OG image out for now.
2. **`src/Application/World/MonitorScreen.ts` → `createIframe()`:**
   - Remove the `os.henryheffernan.com` src and the `?dev` localhost:3000 branch.
   - Set the iframe's `srcdoc` to a minimal local placeholder page ("Desktop coming soon"). It carries an inline bridge of about 10 lines that posts `mousemove`, `mousedown`, `mouseup`, `keydown` and `keyup` to the parent, so the monitor zoom and sounds stay testable.
   - Rename `iframe.title` to something neutral.
   - Geometry, layers and the parent listener stay as they are. Hardening the listener is M1b.
3. **Git (local config only, needs your explicit go-ahead):** `git remote rename origin upstream`.

**Out of scope for M1a:**
- UI name strings → M1b/M11
- `server/index.ts`, `buildspec.yaml`, static-copy pruning, source maps, `package.json` metadata → M1c
- assets → later milestones
- dependency changes → only with approval

**Acceptance criteria:**
- `npm run build` exits 0 and `tsc --noEmit` reports 0 errors.
- Checklist items 1–3 and 5–9 behave as at baseline. Item 4 zooms to the local placeholder and returns.
- DevTools Network shows **zero** requests to `googletagmanager.com` or `henryheffernan.com`.
- `grep -rn "henryheffernan\|G-4FJBF6WF60\|googletagmanager" src` returns nothing.
- `git diff --stat` touches only `src/index.html` and `src/Application/World/MonitorScreen.ts`. Nothing changes under `static/`, and dependencies are unchanged.
