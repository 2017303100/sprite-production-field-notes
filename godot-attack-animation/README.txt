Attack Animation Handoff Lab / ���������л���ϰ

Import project/project.godot; F5 to run. Left/Right moves, Space/Enter attacks.
���� project/project.godot��F5 ���У����ҷ�����ƶ����ո�/�س�������

Test from this directory / �ڱ�Ŀ¼���в���:
godot --headless --path project --script res://tests.gd
Expected / Ԥ��: RESULT: PASS (0 failures)

Tested / ʵ��: Godot 4.7.2.stable.official.ed1daf0bf, Windows, 2026-12-06.
Four poses at 8 FPS: 0.5 seconds per attack at speed 1.
��֡��8 FPS���ٶ�Ϊ 1 ʱһ�ι���Լ 0.5 �롣

This deliberately locks travel and facing. It has no gravity, collision, damage,
combo buffering or cancellation. Add those policies explicitly for your game.
ʾ������λ�ƺͳ��򣬲�����������ײ���˺������л����ȡ���߼���

fixture.gd draws original geometric diagnostic poses at runtime. No external assets.
fixture.gd ������ʱ����ԭ��������Ͻ�ɫ������Ҫ�ⲿ�زġ�
Code and art / ������ͼ��: MIT, see project/LICENSE.txt.
