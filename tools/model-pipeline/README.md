# Model pipeline

Scripts that turn downloaded source models into the optimised GLBs under `static/models/`. They use only Node built-ins: no packages and no network.

## Laptop

```bash
# 1. Download the glTF version of "Laptop Dell Latitude 5400" (CC-BY-4.0):
#    https://sketchfab.com/3d-models/laptop-dell-latitude-5400-c3dfc53a600e427c9db9be83aec9860d
#    and unzip it into assets-source/dell-latitude-5400/
# 2. Build:
node tools/model-pipeline/build-laptop.js
```

Output: `static/models/Laptop/laptop.glb`, plus a JSON report covering size, triangle count, dimensions and the screen fit.

What the script does:
- **Removes** the ground plane, the CPU sticker and the screen wallpaper.
- **Converts** `KHR_materials_pbrSpecularGlossiness` to metallic-roughness and consolidates the materials. The `MATERIALS` table in the script maps each source material to its target.
- **Merges** meshes into one per material, with transforms baked in.
- **Orients and scales:** Y-up, screen facing +Z, millimetres (1 source unit = 110 mm, so the width matches the real 321.6 mm), centred footprint, base on y = 0.
- **Quantizes** positions to int16 at 0.02 mm, and normals to int8 (`KHR_mesh_quantization`).
- **Screen node:** replaces the display quad with a node named `Screen`. Its transform is the display frame (+X right, +Y up, +Z out of the screen), and `extras.screen.{width,height}` gives the active area in mm. The site places the CSS3D desktop and frames the monitor camera from this node, so a re-export can't misalign the screen.

The script fails loudly if the source changes shape: an unmapped material, a screen quad that isn't 4 vertices, or a screen normal that doesn't face +Z.

## Checking a build

`rectangleFitErrorMm` in the report is how far the original quad's corners deviate from the fitted rectangle. Anything under about 1 mm is invisible at the closest camera distance.
