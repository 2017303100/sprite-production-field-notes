Attack Animation Handoff Lab / 攻击动画切换练习

Import project/project.godot; F5 to run. Left/Right moves, Space/Enter attacks.
导入 project/project.godot，F5 运行；左右方向键移动，空格/回车攻击。

Test from this directory / 在本目录运行测试:
godot --headless --path project --script res://tests.gd
Expected / 预期: RESULT: PASS (0 failures)

Tested / 实测: Godot 4.7.2.stable.official.ed1daf0bf, Windows, 2026-12-06.
Four poses at 8 FPS: 0.5 seconds per attack at speed 1.
四帧，8 FPS，速度为 1 时一次攻击约 0.5 秒。

This deliberately locks travel and facing. It has no gravity, collision, damage,
combo buffering or cancellation. Add those policies explicitly for your game.
示例锁定位移和朝向，不含重力、碰撞、伤害、连招缓存和取消逻辑。

fixture.gd draws original geometric diagnostic poses at runtime. No external assets.
fixture.gd 在运行时绘制原创几何诊断角色，不需要外部素材。
Code and art / 代码与图形: MIT, see project/LICENSE.txt.
