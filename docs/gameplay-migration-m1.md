# Block Breaker Web — gameplay migration milestone 1

## Based on original Pythonista source

- Original files: `stage01.json`–`stage06.json`, `core/stage_loader.py`, `core/stage_data.py`, `core/coordinate_system.py`, `core/gameplay_3d.py`.
- Stage JSON was imported **unchanged** to `data/stages/`.
- `StageData.format_version = 1` and `stage_geometry` coordinate offsets are read by `js/city/stage-adapter.js`.
- Original address conversion: width 20, X margin 0.8, Z near 5.5, depth 18.5; logical row 0 is at the far/back side.
- Per-layer HP split follows the original `Building._build_layer_hp` integer division and remainder distribution.
- Original launch ball: (0,1.15,1.975), radius 0.5; initial velocity (1.15,0,8); paddle base Z=1.10 and width 4.2. Classic/low camera coordinates also match original presets.

## Available on `game.html`

- Load Stage 01 through Stage 06, including per-building design_id and layer-count-driven visual heights.
- Render B01/B03/B04 via shared InstancedMesh batcher, not one mesh per building.
- Start/pause/restart, stage selection and classic/low camera toggle.
- Finger horizontal displacement -> paddle world displacement (no tap-to-dash).
- 120 Hz fixed-step prototype, ball/wall/paddle/ground-footprint collision, simple paddle deflection.
- Temporary top-live-destructible-layer HP hit and visual rebuild after destruction.
- FPS/calls/geometry/texture counters.

## Intentional limitations / NOT parity yet

- **Collision is a 2D X-Z footprint approximation** with a constant Y ball. It is not per-floor 3D collision, not the original physical solver, and not accurate for all building heights.
- No original spin, super shot, charge, special effects (ORB/ARROW/BOMB), pickups, partial damage visuals, or robust scoring system.
- No building assembly visuals for B02; Stage 01–06 use only B01/B03/B04 design_ids.
- Building visual proportions and collision footprint may not be identical to Pythonista. `block_width_scale` affects prototype collider width; the shared visual geometry is not yet scaled equivalently.
- Current HP is reset on stage load, as in Pythonista's StageLoader. All existing stage files remain unchanged.
- The purpose of this first playable slice is to test the architecture and input/collision loop in iPhone Safari. **Do not treat it as a finished game or merge to main without real-device tests.**

## Test checklist

1. `game.html` loads Stage 01, shows 19 buildings, no console errors.
2. START launches ball; finger X motion moves paddle by displacement without tap dash.
3. Ball rebounds from walls and paddle; hits decrement HP and remove destroyed floors/buildings.
4. STAGE button cycles 01–06; Stage 03 and 05 both load 100 layers without validation errors.
5. CLASSIC / LOW toggles camera independent of collision coordinates.
6. Compare 60 FPS, FPS stability, draw calls during hits/rebuilds, and iPhone memory pressure.
7. Verify original `city.html` and `city-refactor.html` unaffected visually.
