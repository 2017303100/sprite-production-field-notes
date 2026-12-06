extends Node2D

const FPS := 60
const TOTAL_FRAMES := 360
var tick := 0
var bad: Node2D
var good: Node2D
var phase_label: Label
var input_label: Label
var bad_status: Label
var good_status: Label
var explanation: Label
var zh := false
var trace: Array = []
var output_dir := "res://"

func words(en: String, cn: String) -> String:
	return cn if zh else en

func label_at(text: String, x: int, y: int, width: int, size: int, color: Color = Color("edf0f5")) -> Label:
	var label := Label.new()
	label.text = text
	label.position = Vector2(x, y)
	label.size = Vector2(width, 0)
	label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	label.add_theme_font_size_override("font_size", size)
	label.add_theme_color_override("font_color", color)
	if zh:
		var font := SystemFont.new()
		font.font_names = PackedStringArray(["Microsoft YaHei", "Noto Sans CJK SC", "Arial"])
		label.add_theme_font_override("font", font)
	add_child(label)
	return label

func _ready() -> void:
	zh = "--zh" in OS.get_cmdline_user_args()
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--output-dir="):
			output_dir = arg.trim_prefix("--output-dir=")
	bad = load("res://broken_controller.gd").new()
	good = load("res://controller.gd").new()
	for player in [bad, good]:
		add_child(player)
		player.set_physics_process(false)
		player.set_process(false)
		for child in player.get_children():
			if child is CanvasLayer:
				for control in child.get_children():
					if control is CanvasItem:
						control.hide()
		player.sprite.scale = Vector2(4, 4)
	label_at(words("ONE ATTACK.\nTWO CONTROLLERS.", "同一次攻击\n两种播放结果"), 32, 32, 660, 42)
	label_at(words("Godot 4.7.2 / native engine playback", "Godot 4.7.2 / 引擎原生播放"), 32, 153, 656, 22, Color("a8bbc6"))
	phase_label = label_at("", 32, 214, 656, 27)
	input_label = label_at("", 32, 266, 656, 22, Color("f7d07a"))
	label_at(words("BUG", "出错"), 32, 341, 290, 30, Color("f5a866"))
	label_at(words("FIXED", "修复"), 392, 341, 290, 30, Color("59d3bf"))
	label_at(words("Run / idle overwrites attack", "跑步 / 待机覆盖攻击"), 32, 393, 280, 20, Color("b6c7ce"))
	label_at(words("Attack owns playback", "攻击暂时独占播放"), 392, 393, 280, 20, Color("b6c7ce"))
	bad_status = label_at("", 32, 710, 296, 25)
	good_status = label_at("", 392, 710, 296, 25)
	explanation = label_at("", 32, 906, 656, 30)
	label_at(words("SCRIPTED INPUTS / IN-PLACE VIEW\nNative Godot capture / 0.5x replay / silent", "脚本输入 / 原地对照\nGodot 引擎录制 / 半速回放 / 无声"), 32, 1142, 660, 19, Color("a8bbc6"))
	queue_redraw()
	print("CAPTURE: ", Engine.get_version_info().string, "; fixed 60 FPS; scripted input; native AnimatedSprite2D; in-place framing")

func _draw() -> void:
	draw_line(Vector2(360, 330), Vector2(360, 847), Color("344752"), 2.0)
	draw_line(Vector2(32, 651), Vector2(328, 651), Color("344752"), 2.0)
	draw_line(Vector2(392, 651), Vector2(688, 651), Color("344752"), 2.0)
	draw_line(Vector2(32, 875), Vector2(688, 875), Color("344752"), 2.0)

func _process(_delta: float) -> void:
	var t := float(tick) / FPS
	var axis := 1.0 if tick >= 30 and tick < 144 else 0.0
	var attack_pressed := tick == 60 or tick == 180
	if tick == 144:
		# The idle case is independent: explicitly reset the stale broken lock.
		# Keep completion counters so the two case results remain visible.
		bad.attacking = false
		good.attacking = false
	# Only the input schedule is scripted. AnimatedSprite2D advances in Godot.
	# A zero movement delta keeps the two original controllers in-place for framing.
	bad.step(axis, attack_pressed, 0.0)
	good.step(axis, attack_pressed, 0.0)
	bad.sprite.global_position = Vector2(166, 551)
	good.sprite.global_position = Vector2(526, 551)
	var phase := ""
	var note := ""
	if tick < 30:
		phase = words("01 / THE SAME FOUR POSES", "01 / 同样的四帧素材")
		note = words("Same art. Same input.\nOnly the guard changes.", "素材相同，输入相同。\n差别在于是否保护攻击。")
	elif tick < 60:
		phase = words("02 / HOLD RIGHT", "02 / 按住右方向键")
		note = words("Hold Right.\nBoth choose run.", "按住右键。\n两侧都播放跑步。")
	elif tick < 90:
		phase = words("03 / TAP ATTACK WHILE MOVING", "03 / 移动中点按攻击")
		note = words("Attack now.\nLeft loses it on the next tick.", "点按攻击。\n左侧下一次更新就被覆盖。")
	elif tick < 144:
		phase = words("04 / FINISH, THEN RETURN TO RUN", "04 / 播完，再回到跑步")
		note = words("Right finishes all four poses,\nthen returns to run.", "右侧播完全部四帧，\n再恢复跑步。")
	elif tick < 180:
		phase = words("05 / RESET FOR THE IDLE TEST", "05 / 重置后测试原地攻击")
		note = words("Release Right. Reset both locks\nfor a separate idle test.", "松开右键，重置两侧攻击锁。\n独立测试待机分支。")
	elif tick < 210:
		phase = words("06 / ATTACK WITH NO MOVEMENT", "06 / 不移动时再次攻击")
		note = words("Attack again with no movement.\nIdle also needs the guard.", "原地点按攻击。\n待机分支也需要保护。")
	elif tick < 240:
		phase = words("07 / RETURN TO IDLE", "07 / 播完后回到待机")
		note = words("Right returns to idle.\nCompleted attacks: 2 vs 0.", "右侧恢复待机。\n完成次数：右侧 2，左侧 0。")
	else:
		phase = words("08 / PROTECT THE WHOLE ACTION", "08 / 保护整个攻击过程")
		note = words("One owner until completion.\nThen restore run or idle.", "完成前由攻击独占播放。\n结束后恢复跑步或待机。")
	phase_label.text = phase
	input_label.text = words("Engine time %.2f s / Right: %s / Attack: %s", "引擎时间 %.2f 秒 / 右键：%s / 攻击：%s") % [t, "ON" if axis else "OFF", "PRESS" if attack_pressed else "-"]
	for pair in [[bad, bad_status], [good, good_status]]:
		var player = pair[0]
		pair[1].text = words("Clip: %s\nPose: %d / 4\nFinished: %d\nLock: %s", "片段：%s\n帧：%d / 4\n完成：%d 次\n锁：%s") % [player.sprite.animation, player.sprite.frame + 1, player.finished_count, player.attacking]
	explanation.text = note
	trace.append({"capture_frame": tick, "engine_time_s": t, "axis": axis, "attack_pressed": attack_pressed,
		"broken_clip": String(bad.sprite.animation), "broken_pose_1based": bad.sprite.frame + 1, "broken_finished": bad.finished_count,
		"fixed_clip": String(good.sprite.animation), "fixed_pose_1based": good.sprite.frame + 1, "fixed_finished": good.finished_count})
	if tick == TOTAL_FRAMES - 1:
		var file := FileAccess.open(output_dir.path_join("trace-" + ("zh" if zh else "en") + ".json"), FileAccess.WRITE)
		file.store_string(JSON.stringify(trace, "\t"))
		print("CAPTURE RESULT: fixed finished=", good.finished_count, "; broken finished=", bad.finished_count)
		assert(good.finished_count == 2 and bad.finished_count == 0, "Unexpected comparison result")
		get_tree().quit()
	tick += 1
