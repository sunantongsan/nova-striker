# Sculpted maps

`python3 land2.py <bay|pass|canyon|paddy> 9.6 8 preview.png` builds a map in Blender (`pip install bpy==5.1.2`), works out which
tiles are open ground, camps, beaches and high ground from that same model, and writes `out_<map>.json`. The full picture is
`python3 land2.py <map> 46.15384615 14 F_<map>.png pic`, then `python3 cut.py F <map>` cuts it into the seven game files.
`ground`, `camps`, `high`, `points`, `poles`, `posts` and `main` go into `FIELDS` in `features/duck-base/game.js`; the raid server needs
the same data first (`scripts/field-engine.cjs`). Render the picture and the data from the same code: the trees are random but seeded.
A duck patch may hold 512 files; each map uses seven.
