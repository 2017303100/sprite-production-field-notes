extends Node2D

var attacking := false
var requested_axis := 0.0
var finished_count := 0
var sprite: AnimatedSprite2D
var readout: Label

func _ready() -> void:
	sprite = AnimatedSprite2D.new()
	sprite.name = "AnimatedSprite2D"
	sprite.sprite_frames = load("res://fixture.gd").new().make_frames()
	sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	sprite.scale = Vector2(6, 6)
	add_child(sprite)
	sprite.animation_finished.connect(_on_animation_finished)
	sprite.play(&"idle")
	position = Vector2(450, 300)
	var layer := CanvasLayer.new()
	add_child(layer)
	var title := Label.new()
	title.text = "ATTACK ANIMATION HANDOFF LAB\nLeft / Right: move     Space / Enter: attack"
	title.position = Vector2(28, 25)
	title.add_theme_font_size_override("font_size", 24)
	layer.add_child(title)
	readout = Label.new()
	readout.position = Vector2(28, 402)
	readout.add_theme_font_size_override("font_size", 21)
	layer.add_child(readout)
	if "--capture" in OS.get_cmdline_user_args():
		set_physics_process(false)
		step(1.0, true, 0.0)
		await get_tree().create_timer(0.29).timeout
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("res://../capture.png")
		get_tree().quit()

func _physics_process(delta: float) -> void:
	step(Input.get_axis("ui_left", "ui_right"),
		Input.is_action_just_pressed("ui_accept"), delta)

func step(axis: float, attack_pressed: bool, delta: float) -> void:
	requested_axis = axis
	if attack_pressed and not attacking:
		attacking = true
		sprite.play(&"attack")
	if attacking:
		return
	if axis != 0.0:
		sprite.flip_h = axis < 0.0
	position.x = clampf(position.x + axis * 180.0 * delta, 120.0, 780.0)
	play_locomotion()

func play_locomotion() -> void:
	var next: StringName = &"run" if requested_axis != 0.0 else &"idle"
	sprite.play(next)

func _on_animation_finished() -> void:
	if sprite.animation == &"attack" and attacking:
		finished_count += 1
		attacking = false
		play_locomotion()

func _process(_delta: float) -> void:
	readout.text = "Clip: %s   Frame: %d / %d\nAttack lock: %s   Completed attacks: %d" % [
		sprite.animation, sprite.frame + 1,
		sprite.sprite_frames.get_frame_count(sprite.animation), attacking, finished_count]
