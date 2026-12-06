VFX timing / 游戏特效序列帧时机
EN: index.html; 中文: zh/index.html
Run the model/controller checks: node check-timing.cjs
83 checks use Node and a DOM/canvas stub, not a browser or physical display.
The page uses local classic scripts and 128 px WebP frame cells; no build step.
All four atlas files total 1,573,880 bytes, loaded by selected effect.
The source videos are not included. The previews are not a production asset pack.
The four demos are not confirmed as free-library listings.

Code-only Godot test: extract godot-timing-no-art.zip, then run
godot --headless --path godot --script res://tests.gd
Tested with Godot 4.7.2.stable.official.ed1daf0bf (Windows headless).
54 checks passed; see godot-test-results.txt for synthetic and native timings.
No artwork was rendered by the engine test; it verifies event ordering only.
Use _process(delta) OR _physics_process(delta), once per update, never both.
Choose a readable pose in your own renderer when feedback_due is emitted;
hit_due is permitted on a later update. Cancel on attack interruption.
Game-time, server authority, physical display and collision policies require
integration into your own project. No source media is in the Godot ZIP.

Source frame counts: each original has 107 frames / 24 FPS = 4.458333 seconds.
Portal, flame and aura retain 107 frames. Burst uses a 72-frame video derivative
(3 seconds at 24 FPS), distinct from the procedural amber-flare library item.
Black-background alpha estimation and compression may change dark edges.
See assets/manifest.json for reduced-preview measurements and hashes.

No browser was used to create or verify this release. Browser rendering,
mobile interaction, accessibility and physical presentation remain unmeasured.
Official references:
https://docs.godotengine.org/en/4.7/classes/class_time.html
https://docs.godotengine.org/en/4.7/classes/class_scenetree.html
