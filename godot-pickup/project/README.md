# Pickup event counter lab / 金币采集事件计数练习

Constructed Godot example. Original placeholder coin art and code, MIT licensed.
Recorded native run: Godot 4.7.2 stable official, Windows, 2026-12-06.
No plugin, account, API key or paid generation is required.

## Open the interactive project

Import `project.godot` in Godot, allow the PNG to import, and press F6 on
`main.tscn` (or F5 for the project). Collect the current coin, cancel,
reenter with the next coin, then deliberately deliver the old callbacks.
The on-screen reward count and completion count are separate.
Run the native suite with the final button; its fresh result is saved to
`user://pickup-results.json`, and case names appear in Godot's Output panel.

## Reproduce all ten checks from an extracted ZIP

Replace `Godot` below with the path to your Godot executable. Run both commands
from this writable folder; the first imports the PNG in a fresh copy.

```
Godot --headless --path . --editor --import
Godot --headless --path . --script test_runner.gd
```

The runner writes a fresh `results.json` and exits 0 only if all ten cases pass.
It exits 1 for a recorded failing case. The published `observed-results.json`
is the retained run, not a substitute for your own result. If Godot reports a
script error, treat the run as failed even if no new JSON was written.

## Declared policy

The 0.6-second non-looping pickup has two deliberately duplicated reward keys
at 0.20 and 0.22 seconds. Normal completion is independent of reward commit.
One unique item can grant one reward per in-memory session. The controller
writes the claimed-item ledger before emitting the reward signal. Every
accepted playback has an increasing token captured in the method keys and
the completion callable. Cancellation invalidates that token before stopping.
The negative control deliberately removes deduplication and awards twice.

Cancel before commit: no reward. Cancel after commit: retain the reward;
cancellation is not an inventory rollback. A genuinely new coin has a new
item ID. Reuse of a consumed ID is rejected, even in a synchronous listener.

Method calls and completion delivery are deferred. Deterministic tests use
manual native `advance()` and drain the engine's deferred queue. The large
advance case crosses a non-looping clip once; the loop case uses bounded
0.30/0.31-second steps. This does not promise arbitrary loop-event catch-up.

The old reward and finish deliveries are deliberately inserted using
`call_deferred` to force a late delivery after cancellation and reentry.
They are a race-injection witness, not a claim that `stop()` emits completion.
The real native `animation_finished` signal is counted separately.

## What is verified, and what is not

The suite exercises native AnimationPlayer method/value tracks, a six-cell
Sprite2D PNG strip, animation_finished, deferred delivery, cancellation,
item deduplication and synchronous reward-listener reentry in Godot 4.7.2.
It is not a FrameSprite generation test, a product export test, a player
collision test, a save/load or multiplayer test, or a guarantee for all 4.x
versions. The coin is explicitly authored test art, not a product output.
Real games need durable item IDs and their own persistence/authority rules.

Official animation API reference:
https://docs.godotengine.org/en/stable/classes/class_animationmixer.html
https://docs.godotengine.org/en/stable/classes/class_animationplayer.html

Existing product workflow reference (art production, not game logic):
https://www.framesprite.com/guides/ai-sprite-generator-from-image

## 中文使用说明

在 Godot 导入 `project.godot`，等待 PNG 导入后运行 `main.tscn`。
按钮依次演示：采集当前金币、取消、用下一枚金币重入、投递旧回调、重置、
运行十项检查。奖励数与完成数独立显示。完整日志也会写入 JSON。

从全新解压目录运行上面的两条命令：先导入资源，再运行测试脚本。
`results.json` 是本次执行结果；`observed-results.json` 是随包提供的已记录结果。
任何脚本报错都应视作失败，不能把旧结果误当成新结果。

本例规定：接触点提交奖励；一次播放内重复事件只提交一次；同一物品 ID
在本次内存会话中只能领取一次。提交前取消不发奖励；提交后取消保留奖励。
先写领取记录，再发信号，防止奖励监听者同步重入。每次播放捕获自己的编号，
取消时先让编号失效，再停止动画，旧回调不能修改新一轮状态。

本机 Godot 4.7.2 跑通的是构造的金币状态与事件测试，包含原生动画轨道和完成信号。
旧回调顺序是主动注入的；并不是说停止动画会自动发完成事件。
金币为测试绘制，不是 FrameSprite 生成结果；没有验证产品生成、碰撞、联网、
存档或所有 Godot 4.x 版本。生成素材可参考上述官网流程，事件与奖励规则仍需在游戏实现。
