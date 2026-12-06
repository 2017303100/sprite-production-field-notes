extends Control

const Controller = preload("res://pickup_controller.gd")
const Suite = preload("res://suite.gd")
var controller
var counts: Label
var log_view: RichTextLabel
var test_status: Label
var serial := 1
var previous_token := -1
var previous_item := ""
var previous_clip := StringName()
var item := "coin-1"
var stage: Control

func _ready() -> void:
	var background := ColorRect.new()
	background.color = Color("111522")
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(background)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for side in ["left", "top", "right", "bottom"]:
		margin.add_theme_constant_override("margin_" + side, 24)
	add_child(margin)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 12)
	margin.add_child(column)
	var title := Label.new()
	title.text = "One coin. One reward. A separate finish."
	title.add_theme_font_size_override("font_size", 27)
	column.add_child(title)
	var description := Label.new()
	description.text = "Constructed Godot lab | duplicate keys at 0.20 / 0.22 s | finish at 0.60 s\nCancel before contact: no reward. Cancel after commit: keep it."
	column.add_child(description)
	var actions := HFlowContainer.new()
	column.add_child(actions)
	_button(actions, "Collect current coin", func(): controller.begin(item))
	_button(actions, "Cancel", func():
		_remember()
		controller.cancel())
	_button(actions, "Reenter with next coin", func():
		_remember()
		serial += 1
		item = "coin-%d" % serial
		controller.begin(item))
	_button(actions, "Deliver old callbacks", _inject_old)
	_button(actions, "Reset lab", _reset)
	stage = Control.new()
	stage.custom_minimum_size = Vector2(0, 175)
	column.add_child(stage)
	counts = Label.new()
	counts.add_theme_font_size_override("font_size", 20)
	column.add_child(counts)
	var checks := HBoxContainer.new()
	column.add_child(checks)
	_button(checks, "Run 10 native checks", _run_checks)
	test_status = Label.new()
	test_status.text = "The test runner uses the same controller."
	checks.add_child(test_status)
	log_view = RichTextLabel.new()
	log_view.size_flags_vertical = Control.SIZE_EXPAND_FILL
	log_view.custom_minimum_size = Vector2(0, 170)
	column.add_child(log_view)
	_reset()

func _button(parent: Node, text: String, action: Callable) -> void:
	var button := Button.new()
	button.text = text
	button.pressed.connect(action)
	parent.add_child(button)

func _reset() -> void:
	if is_instance_valid(controller):
		controller.free()
	controller = Controller.new()
	stage.add_child(controller)
	controller.position = Vector2(110, 110)
	serial = 1
	item = "coin-1"
	previous_token = -1

func _remember() -> void:
	previous_token = controller.generation
	previous_item = controller.current_item
	previous_clip = controller.current_clip

func _inject_old() -> void:
	if previous_token < 0 or previous_item.is_empty():
		test_status.text = "Collect, then Cancel / Reenter before injecting an old callback."
		return
	controller._on_reward_key.call_deferred(previous_token, previous_item)
	controller._finish_owned.call_deferred(previous_clip, previous_token, previous_item, previous_clip)
	test_status.text = "Queued old events deliberately; inspect reward/completion rejection below."

func _process(delta: float) -> void:
	if not is_instance_valid(controller):
		return
	if controller.active:
		controller.player.advance(delta)
	counts.text = "%s  |  rewards %d  |  completions %d  |  rejected %d" % [
		item, controller.rewards, controller.completions, controller.rejected_events]
	var lines := PackedStringArray()
	var first: int = maxi(0, controller.events.size() - 10)
	for index in range(first, controller.events.size()):
		var event: Dictionary = controller.events[index]
		lines.append("%s  token=%d  %s  reward=%d finish=%d" % [
			event.event, event.token, event.item, event.rewards, event.completions])
	log_view.text = "\n".join(lines)

func _run_checks() -> void:
	test_status.text = "Running native checks..."
	var result: Dictionary = await Suite.new().run(self)
	test_status.text = "%s: %d cases (see Output for case names)" % [
		"PASS" if result.passed else "FAIL", result.case_count]
	for entry in result.cases:
		print("PASS " if entry.passed else "FAIL ", entry.id)
	var file := FileAccess.open("user://pickup-results.json", FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify(result, "\t") + "\n")
		file.close()
