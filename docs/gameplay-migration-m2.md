# Gameplay migration M2 — MOVE / PLAY camera

## Source of truth

- Pythonista `core/gameplay_3d.py`: touch start anchored MOVE; 14 px / 1.25 gesture gate, 0.30 MOVE smoothing, ±8.8 arena clamp, no tap reposition.
- Pythonista `core/camera_controller.py`: CLASSIC ball-trajectory directional follow (max ±4, response 7.5/s), LOW_CITY MOVE-target follow (max ±8, response 12/s, yaw ±5°).
- Web `js/city/play-control.js` isolates this logic from `js/city/gameplay.js`.

## Implemented in M2

- Frozen screen-to-world gesture mapping on touch begin, with different left/right scaling and horizontal direction gate.
- Only drag changes the paddle. Tap doesn't relocate it. After finger release, paddle holds position.
- 0.30 per 60-Hz-step follow, adjusted for the existing fixed 120-Hz simulation step using `1-(1-0.30)^(dt*60)`.
- CLASSIC camera approximates Pythonista's ball projected direction and horizontal tracking.
- LOW camera follows the MOVE target and adds a small yaw. No feedback loop from paddle position to target.
- READY touch-to-launch and HUD remain functional; camera presets can be switched.

## Still not parity

- Pythonista's CHARGE and special-shot gestures are deliberately not yet enabled (downward gestures classified but have no effect).
- CLASSIC target centering uses a projection-derived approximate displacement instead of the Pythonista 28-iteration solve.
- Full bounce/physics, spin and U-curved paddle collision remain a later milestone.
- No FPS or touch-response measurement on iPhone yet.

## iPhone acceptance tests

1. Holding a finger still must not move the paddle.
2. Drag right→left→right in one touch; movement should be reversible, with no autonomous sliding after lift.
3. Check MOVE near both screen edges without a sudden jump.
4. CLASSIC tracks outgoing ball movement horizontally without fighting the paddle.
5. LOW camera smoothly follows horizontal gesture; after release it holds, not continues chasing.
6. READY/START/PAUSE/RESTART/Stage switch still work.
7. Log and compare FPS/draw calls with the M1 gameplay prototype. Regression target: ~60 FPS where M1 was stable.

Working branch: `feature/b01-viewer`. Neither repository's `main` was edited.
