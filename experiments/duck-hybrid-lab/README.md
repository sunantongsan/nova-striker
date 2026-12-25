# Duck Clans • Offline Render Lab
Isolated experiment only — **not an Android release or OTA patch**. No user accounts, rewards, ads, live requests or game progress.
- Original rendering: exact native version 70 / Duck base 172 game's Canvas2D render path. Normal boot/save disabled.
- Live hybrid: real GLB reference duck, HQ, custom turret and five household items per duck. WebGL2 instancing; reduced mesh LOD when zoomed out. Old Canvas2D artwork, AI, map, shots and damage retained. Transparent WebGL layer does not yet fully match 2D building occlusion. Rigid bobbing only, not final skeletal animation.
- Atlas hybrid: the same 3D assets rendered into eight-direction images once, then drawn in the game's original depth order, a fallback for weak devices.
- All modes: 150 buildings (7 experimental turrets, HQ25), 400 wall sections, 100/200/300 actual simulated troops, high health to keep counts fixed. 844×390 landscape, DPR 2 browser with game crowd scaling (1.25). Fixed and moving camera. Fixed 50 ms simulation steps; identical seeded scene for each sample.
- Bench FPS is requestAnimationFrame callback cadence, not physical display FPS. p95 is slow-frame interval. Moving camera retains the original snapshot-reuse strategy; rendered scene frames counted separately. Validates simulated end-state hashes across modes. Software GPU results must not be presented as physical Android FPS.
## Run
Requires Node and Playwright/Chromium. If unpacked assets are missing, run `python3 prepare.py /path/to/Duck-Clans-0.4.32-70.aab` with the signed artifact. Use `node server.cjs` for the interactive offline lab, open http://127.0.0.1:8765 on the same computer. `node benchmark.cjs` generates results/raw.json and phone-sized PNGs. `CHROME` may select installed Chromium.

## LAB 2 — touch and resilient renderer startup
The Android test now starts immediately in original 2D with 100 troops. Drag the transparent input surface, pinch to zoom, or use +/- and reset. Renderer/count/camera dropdowns restart the demo. Auto camera changes to manual when touched. Comparison runs separately and can be cancelled. Atlas PNGs are baked at build time with bake-atlas.cjs; 2.5D no longer needs WebGL. 3D is lazy-loaded and failure returns to 2D. touch-test.cjs exercises browser touch input, pinch and controls with both WebGL and WebGL disabled. Android APK remains offline, not a production patch.
