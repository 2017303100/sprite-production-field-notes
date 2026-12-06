extends SceneTree

var failures := 0

func _initialize() -> void:
	call_deferred("run_tests")

func check(ok: bool, message: String) -> void:
	print(("PASS: " if ok else "FAIL: ") + message)
	if not ok:
		failures += 1

func run_tests() -> void:
	print("Engine: ", Engine.get_version_info().string)
	var player = load("res://main.tscn").instantiate()
	root.add_child(player)
	player.set_physics_process(false)
	player.step(1.0, true, 0.0)
	var start_x: float = player.position.x
	await create_timer(0.18).timeout
	player.step(-1.0, true, 0.1)
	check(player.attacking and player.sprite.animation == &"attack", "movement and a second press cannot replace attack")
	check(player.position.x == start_x and not player.sprite.flip_h, "attack locks travel and facing")
	check(player.sprite.frame >= 1, "second press does not rewind attack")
	await create_timer(0.45).timeout
	check(not player.attacking and player.finished_count == 1 and player.sprite.animation == &"run", "one finish signal hands back to held movement")
	player.step(1.0, true, 0.0)
	await create_timer(0.15).timeout
	player.step(0.0, false, 0.0)
	check(player.attacking and player.sprite.animation == &"attack", "releasing movement cannot replace attack")
	await create_timer(0.5).timeout
	check(not player.attacking and player.finished_count == 2 and player.sprite.animation == &"idle", "a new attack can finish into idle")
	player.sprite.sprite_frames.set_animation_loop(&"attack", true)
	player.step(0.0, true, 0.0)
	await create_timer(0.65).timeout
	check(player.attacking and player.finished_count == 2, "negative control: looping attack emits no finished signal")
	player.sprite.sprite_frames.set_animation_loop(&"attack", false)
	player.sprite.stop()
	player.attacking = false
	player.sprite.speed_scale = 0.0
	player.step(0.0, true, 0.0)
	await create_timer(0.65).timeout
	check(player.attacking and player.finished_count == 2, "negative control: speed zero cannot complete")
	player.sprite.speed_scale = 1.0
	player.attacking = false
	player.sprite.play(&"run")
	for repeat in range(10):
		player.sprite.play(&"run")
		await create_timer(0.02).timeout
	check(player.sprite.frame > 0, "repeating play with the same name does not rewind the clip")
	player.queue_free()
	await process_frame
	print("RESULT: ", "PASS" if failures == 0 else "FAIL", " (", failures, " failures)")
	quit(0 if failures == 0 else 1)
