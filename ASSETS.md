# Asset provenance ledger

Every visual and audio asset the site ships must appear here with its origin and license.

**Rules:**
- No AI-generated images, textures, photographs, audio or 3D models.
- Only original work, or files with a clear license that allows redistribution.
- Personal files (photos, the resume PDF) are stripped of metadata before they are added.

## New assets

| Asset | Path | Author / tool | Source | License | Reviewed |
|---|---|---|---|---|---|
| Desktop icons (line SVGs) | `src/desktop/icons.tsx` | Hand-written SVG paths in code | Original | Project (MIT) | Yes |
| Desktop styling (colours, layout) | `src/desktop/desktop.css` | Hand-written CSS | Original | Project (MIT) | Yes |
| Photo for "Who Am I?" | `static/desktop/photo.jpg` | *Pending: provided by Surya K* | Own photograph | — | — |
| Public resume | `static/desktop/resume.pdf` | *Pending: provided by Surya K* | Own document | — | — |

## Inherited assets: temporary, do not deploy publicly

All files under `static/` except `static/draco/` came from the original project, and their provenance or redistribution rights are unknown. They are kept only so local development keeps working. The full inventory is in [BASELINE.md §5](BASELINE.md).

| Group | Replaced in |
|---|---|
| `static/models/**` (computer, decor, environment and their baked textures) | M3–M8 |
| `static/textures/monitor/**` (screen layers, static videos) | M9 |
| `static/audio/**` | M10 (CC0 or self-recorded) |
| `static/textures/UI/*.svg` | M11 |
| `static/images/**` (favicons, preview images) | M13 |
