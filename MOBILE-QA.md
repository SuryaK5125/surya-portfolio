# Mobile readiness pass — local verification

Branch: `codex/mobile-readiness`. Base: `surya-redesign` at `59eba49718eda4fc604aa93d55a348bd562f768c`. The shared checkout and its uncommitted license files were not edited. No merge, push, deployment, dependency changes or model/poster/theme asset replacement.

## Issues and fixes

- The physical laptop iframe was always 1600 px wide, making phone controls unreadable after CSS3D scaling. At viewport widths up to 700 px (or a short coarse-pointer phone in landscape), entering the laptop now promotes the **same iframe** to a full-viewport surface below a 52 px Desk strip. CSS overrides the existing CSS3D ancestors; the iframe is not reparented/reloaded. Returning restores the physical display, preserving open apps. Orientation and visual-viewport changes update the surface height; the latter accommodates a mobile keyboard.
- Phone scene framing was too tight and the identification labels crowded utilities. The phone desk dolly is modestly widened; labels and utilities occupy separate rows with safe-area offsets. Explicit 44 px Laptop / Top drawer shortcuts complement physical object picking. The redundant drawer shortcut disappears during drawer inspection.
- Touch selections now occur on pointer-up. Drags, secondary touches, cancellations and UI input are excluded; scene compatibility mouse events cannot activate a second time. Laptop focus closes an open drawer without a competing camera transition. Phone Free Camera zoom stops outside the furniture; its existing orbit/drag path and desktop range remain. Escape also exits Free Camera and resets the control.
- Windows retain the existing compact full-surface layout. Phone title-bar buttons are 46 × 44 px in **both** Aero and Minecraft, taskbar targets are enlarged, desktop icons use three columns, Start uses a scrollable single-column list, and Explorer search uses a separate full-width row. App scroll regions contain overscroll; text inputs use 16 px type to avoid automatic iOS focus zoom. Resume retains its existing PDF download/new-tab fallback on compact layouts.
- About retains its content, visual design, photos and natural proportions. Only phone navigation hit areas, footer wrapping and the Minecraft sidebar junction are adjusted.
- The `?` button opens a compact, nonmodal help panel covering exploration, zoom, laptop/drawer entry, return controls, local preferences, theme persistence and Steve discovery. It dismisses with its close button, Escape, or an outside tap. Bottom scene shortcuts remain reachable.
- The first-app automatic theme notification and hook are removed. An original seated SVG pixel character sits behind app windows above the bottom-right taskbar. Selecting Steve deliberately opens a dismissible notification. Keyboard users receive the original Konami sequence; phones/coarse-pointer users receive a theme-switch button. The selected theme still persists through the existing localStorage hook. App windows and text fields cannot contribute to the sequence.
- No texture/shadow resolution was increased. Phone render pixel ratio is capped at 1.5 instead of 2. The room's WebGL/CSS3D renders pause while covered by the full-viewport phone desktop and resume on return. Lighting, geometry, shadows and artwork remain unchanged.

## Browser QA

Tested local Chromium browser viewport overrides at **375×812, 390×844 and 430×932**, plus 1280×800 desktop. These are responsive browser checks, not physical iOS/Android device tests.

- All seven requested apps opened at every phone size: Projects, Experience, Contact, File Explorer, Command Prompt, Resume and Who Am I. Projects case-study and Experience/Terminal output scrolling checked. Explorer single-tap folder navigation checked. Resume PDF route returns 200 and its mobile alternatives remain visible.
- The 390 px pass also exercises the persisted Minecraft theme. App window/body `scrollWidth` equals `clientWidth` at 390 and 430 px; title-bar targets retain 44 px height in Minecraft. About sidebar reflow, anchor navigation and photograph proportions reviewed.
- Start filtering and Escape dismissal, help close/Escape, records/Ao5 tooltip/Escape, drawer → laptop → desktop → Desk, and app state after returning checked. Desktop Konami activation and ignored app keystrokes checked; touch theme switching and reload persistence checked.
- Free Camera drag does not activate objects; keyboard exit and framed views reviewed. Real geometry raycast tests additionally cover desktop/portrait taps, drags, multi-touch, cancellation, occlusion and drawer-to-laptop handoff.
- Existing debug FPS monitor showed about 101 FPS after scene loading on this preview host at 390×844 (intro/loading minimum recorded 26 FPS). This is **host GPU performance**, not a phone frame-rate claim. Browser console had no error entries during the interactive pass.
- Production root, desktop, About and resume PDF routes return HTTP 200. TypeScript and production webpack build pass; the existing three asset/entry performance warnings remain.

Screenshots and measured layout JSON are local review artifacts under:
`C:/Users/surya/.codex/visualizations/2026/11/07/01a1b845-ffeb-77e2-ba73-de3caf68c927/mobile-readiness/`

The folder includes before/after 375 px scene/laptop captures, all requested apps at each size, Start, records, help, Steve, Minecraft, Free Camera and desktop keyboard discovery. Production smoke captures are labelled `production-*`.

## Checks

- `node node_modules/typescript/bin/tsc --project src/tsconfig.json --noEmit`
- `npm run build`
- `node tools/check-mobile-ui.js` — actual keyboard hook, iframe reuse across phone/desktop/keyboard resize, DPR budget, hidden-render pause/resume.
- `node tools/model-pipeline/check-free-camera-picking.js` — normal touch and Free Camera selection, gesture rejection and navigation.
- `node tools/model-pipeline/check-scene-input.js`
- `node tools/model-pipeline/check-drawer-runtime.js`
- `node tools/model-pipeline/check-camera-detail.js`
- `node tools/model-pipeline/check-studio.js`
- `node tools/model-pipeline/check-intro-reveal.js`
- `node tools/model-pipeline/check-texture-filtering.js`
- `node tools/check-audio.js`
- `git diff --check`

## Remaining verification limits

The responsive UI is ready based on the tested browser sizes. Physical Safari/Chrome touch, two-finger pinch, browser chrome/safe-area behavior and software keyboard behavior still need a short real iPhone/Android smoke test; viewport emulation cannot certify those or low-end phone frame rate. Existing 3D/model loading weight and webpack warnings remain. Existing asset publication/licensing flags in `ASSETS.md` are unchanged, so this mobile pass is not full asset clearance or deployment approval.
