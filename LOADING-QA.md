# Production-loading verification

Branch: `codex/production-loading`, isolated checkout. Base: `surya-redesign` at `121a6f3`. No merge, push or deployment.

## Scope and critical path

Before this pass, all 11 resources gated the world, including the three hidden drawer cubes. The headphone request preceded the desk and laptop. Posters started through a separate TextureLoader after world construction; their completion was absent from the loader count. The desktop shell bundled every application implementation, including hidden Music.

Now the first-view set consists of the existing environment/desk, baked desk map, laptop, chair, headphones, mouse, Porsche, speakers and eight visible posters. Desk, baked map and laptop are requested first. All major foreground objects remain critical: they never pop into an already usable desk view. Visible posters are preloaded and reused by Stage rather than added late. Missing optional local artwork retains the existing blank-paper fallback; a failed essential model presents Retry.

The three drawer cubes (259,724 bytes total) load during the intro, immediately after real first-frame preparation finishes. The original procedural timer and contents are assembled with them. On the final cold trace this starts at approximately 4.3 seconds, after the first-view set, and finishes before the full intro lands. An early drawer request promotes the same promise, leaves the drawer closed while preparing, and supports cancellation/retry. A later laptop selection supersedes that request. No empty drawer is exposed.

Application implementations load on first open, retaining their existing window/component state boundaries and content. An optional chunk failure is contained inside its app window, with a manual desktop reload action. About imagery, the Resume PDF and alternative wallpaper images already loaded on demand and retain their quality. The default wallpaper and desktop shell stay available for the first view. Debug GUI/FPS code loads only when requested. React is shared between the room, desktop iframe and About entry; no new runtime dependency is added.

Loading progress remains a count of completed real first-view resources, now including posters; background completions do not inflate it. There is no minimum-duration timer. On a cached navigation, positive ResourceTiming evidence for every successful essential resource selects the existing direct-to-desk path under the loader fade. It waits for the actual desktop iframe load, preventing a blank-screen flash. Cold visits retain the existing full 5.6-second camera flight; typing still replays, and reduced-motion behavior is unchanged.

## Deterministic asset results

Decimal MB, uncompressed asset-body sizes, excluding instrumentation/HTML/HTTP headers. Shared URLs count once across the parent and iframe. These are payload sizes, not a claim about a particular deployment server's gzip/Brotli configuration.

| Metric | Before | After |
| --- | ---: | ---: |
| Assets required for first usable desk view | 15.16 MB | 11.10 MB (-26.8%) |
| All requested startup asset bodies, including background cubes | 15.16 MB | 11.36 MB |
| Total shipped GLBs | 10,971,116 B | 7,365,056 B (-32.9%) |
| GLBs on first-view loading gate | 10,971,116 B | 7,105,332 B |
| Combined initial JS, parent + desktop, shared code counted once | 1,101,389 B | about 914,000 B (-17%) |
| Main entry JS including its runtime/shared React | 871,943 B | about 866,000 B |

The smaller standalone main file is not the whole entry payload: React moved into a shared vendor file. The cross-frame JS reduction comes primarily from removing the duplicate React download and deferring app implementations. Exact observed per-file bytes, request start order and timings are in `tools/loading/measured-summary.json`; source/delivery hashes are in `tools/loading/model-sizes.json`.

| Model | Before bytes | Delivery bytes | Modification |
| --- | ---: | ---: | --- |
| Headphones | 3,635,616 | 3,046,928 | Lossless Meshopt + lossless WebP |
| Porsche | 2,224,924 | 1,302,812 | Lossless Meshopt |
| Mouse | 1,541,480 | 825,868 | Lossless Meshopt |
| Laptop | 1,484,084 | 549,868 | Lossless Meshopt + lossless WebP |
| Speakers | 1,278,008 | 886,000 | Lossless Meshopt + lossless WebP |
| Chair | 451,828 | 398,404 | Lossless Meshopt + lossless WebP |
| Desk environment | 95,452 | 95,452 | Unchanged |
| Three solved cubes | 259,724 | 259,724 | Unchanged, background loaded |

The largest remaining assets are the headphones (3.05 MB), Porsche (1.30 MB), speakers (0.89 MB), mouse (0.83 MB), desk JPEG (0.79 MB) and largest poster (0.70 MB). The headphones are texture-dominated; their existing 512/1024px maps remain useful in close-ups. Posters, close-up base maps and JPEGs were not resized or recompressed. Every converted PNG has identical decoded RGBA pixels. Every compressed geometry stream round-trips byte-for-byte using the exact Three.js runtime decoder. No silhouette, triangle count, material, transform or layout compromise was made.

## Timing and FPS

| Same-viewport production sample | Before | After |
| --- | ---: | ---: |
| Cold: real first-frame loader release | 1.17 s | 1.67 s |
| Cold: desk interaction enabled, full intro retained | 6.77 s | 7.28 s |
| Cached: desk interaction enabled | 7.40 s | 2.62 s |
| Cold: frame median / p95 | 8.3 / 8.4 ms | 8.3 / 8.9 ms |
| Cold: approximate average over the short frame sample | 120 FPS | 115 FPS |

The final cold sample is **0.50 seconds slower on localhost**, not a demonstrated cold-time improvement. It transfers 26.8% less required data but includes complete poster preparation and lossless decoder startup; local transfer time is small. Cached entry is about 65% sooner because it no longer replays the full flight, and its desktop load event precedes reveal (desktop 2608 ms; entry 2616.6 ms). No sustained FPS improvement is claimed: median frame time is unchanged, with small short-sample variance. The final cache-detection rule also recognizes validated cached-body responses; the measured zero-body cache path is unchanged. Actual hosting must allow asset caching to obtain cache benefits.

Method: unmodified production baseline preserved before editing; final production build; same in-app browser/native 643 x 779 viewport, default motion, fresh localhost origins for HTTP-cold samples, then cached navigation to those origins. No build/encoder runs during the final samples. No network throttling. The benchmark records source completion, first-frame loader release, intro completion, both documents' resource timing and a 3.5-second animation-frame sample. Browser driver/shader caches and unrelated host workload cannot be controlled here. The user's approximately 29.5-second figure was not reproduced and is not used as a before benchmark.

Earlier runs varied markedly: the first unmodified baseline was interactive at 9.63 seconds, while another unmodified cold run took 16.54 seconds; a candidate cold run took 9.91 seconds. Do not present the best pair as a guaranteed cold-load improvement. The asset reduction is deterministic; the cached-entry improvement is primarily removal of the full replay flight, after real visual readiness. First-render shader work and the intentionally retained cold intro remain significant local startup costs.

No new mobile quality cuts were made. Existing mobile pixel-ratio limits and render suspension while the desktop covers the scene remain intact. Real phone/network battery, sustained FPS and thermal measurements are still a manual review item; desktop browser samples are not phone benchmarks.

## Verification and preservation

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit -p src/tsconfig.json` passed.
- Production: `npm run build` passed; only the two existing asset/entry size warnings remain. Raw copies of the six converted GLBs are absent from the production output.
- Actual Resources regression: critical readiness, optional artwork, cache evidence, deferred start, deduplication, retry, essential failure and progress isolation passed.
- Actual drawer regression: dimensions/contact/clearance, solved cubes/timer, default closure, top-only interaction, hover/focus/touch records, early-load cancellation, laptop supersession, smooth closure and Escape/Back navigation passed.
- Actual camera/raycast regressions: normal/touch and Free Camera picking, orbit drag exclusion, drawer focus/return and drawer-to-laptop transitions passed.
- Existing texture-filtering check and offline lossless byte/pixel assertions passed.
- Browser: matching default-view screenshots before/after; compressed headphones/Porsche/speakers/laptop inspected in the drawer and Free Camera views; records display verified. Desk -> drawer -> laptop -> Projects -> Resume -> back tested, with minimized app state retained. Free Camera -> laptop tested. The lazy browser app and About document rendered successfully. No browser script errors observed.
- Final cached entry additionally waits for the desktop document's real load event; cold flight and camera handlers are not changed.

No app content, About styling/content, Minecraft files, poster files/layout, lighting, scene materials, model placements or camera implementation were edited. Changes to desktop files are limited to the application loading boundary/registry and a failure boundary.

## Integration precaution

The shared `surya-redesign` advanced to `d5f4ce9` during this work. Compared with base `121a6f3`, its newer credits/menu files remain untouched. Two files overlap by name: `src/desktop/registry.tsx` (our import/component types versus its Credits title/window dimensions) and `ASSETS.md` (our appended packaging note versus its wallpaper attribution row). The inspected hunks do not overlap; no textual conflict was found by inspection. No newer changes were merged, reset, copied over, or committed from the shared checkout. Its uncommitted licence files and `tatus` remain untouched. Integration onto the newer branch should retain its Credits and attribution edits.
