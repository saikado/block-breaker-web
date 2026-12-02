# Mixed City shared renderer — first refactor

## Scope and safety

- Baseline page: `city.html`. It remains unchanged for A/B comparison.
- Refactored page: `city-refactor.html`.
- Branch: `feature/b01-viewer`. No direct changes to `main` or the Pythonista repository.
- Source JSON: `data/B01.json`, `data/B03.json`, `data/B04.json`. All remain unchanged.
- B02 is not part of this benchmark; the legacy `building_defs` directory does not contain `B02.json`.

## Files

| File | Responsibility |
|---|---|
| `js/city/app.js` | Scene/camera/UI, load/validate JSON, scene generation, FPS and renderer statistics |
| `js/city/resources.js` | Shared geometries, CanvasTextures, materials, per-family material-role lookup |
| `js/city/buildings.js` | Procedural B01, B03, B04 shape generation from original JSON with GPU batch commands |
| `js/city/instancing.js` | Group by family/material role, create InstancedMesh per group, dispose/rebuild instances |
| `city-refactor.html` | Stable entry point for the refactored benchmark |

## Compatibility

- The extracted material/geometries code, building generators, and per-group `InstancedMesh` loop match the original `city.html` source, except explicit state access for `lod` and `lights`.
- No new lighting, geometry, textures, camera, density, or coloring behavior is intended.
- This is **code reuse within the city benchmark**, not yet a production-ready rendering SDK. The standalone B01/B03/B04 viewers still own their own rendering code; unifying them comes after the A/B verification.
- Texture counts shown by Three.js are allocated renderer resources, **not MB of iPhone memory**.
- The baseline screenshot is 300 buildings, FULL, 60 FPS, 29 draw calls, 7 geometries, 5 textures, GPU mesh 21. These numbers were measured on an iPhone, for static rendering only.

## Regression checklist

1. Open `city.html` and `city-refactor.html` at the same camera view and compare B01/B03/B04 materials, balconies, glowing windows and roofs.
2. Check 30, 100, and 300 buildings in FULL, LIGHT, SILHOUETTE with window lights on/off.
3. Expected family distribution in 300 mode: B01 100 / B03 100 / B04 100.
4. Compare FPS, draw calls, renderer geometry/texture counters. Near-equal numbers are expected; the initial goal is **no visual regression**, not a claimed speedup.
5. Check iPhone Safari touch orbit, pinch zoom, view reset and buttons after a fresh deployment.
6. Do not merge the PR or replace the baseline until the iPhone A/B check is completed.

## Next steps

- Extract family-specific adjustments for external reuse by the game renderer.
- Add lifecycle tests and live runtime benchmark coverage.
- Import B02 after reviewing its Pythonista renderer specification and preparing a canonical design sheet.
- Integrate stage data, collision, destruction and gameplay in subsequent milestones.
