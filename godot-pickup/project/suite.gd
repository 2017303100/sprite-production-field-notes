extends RefCounted

const Controller = preload("res://pickup_controller.gd")
var host: Node
var cases: Array[Dictionary] = []

func flush() -> void:
	# Drain native deferred method keys and deferred finished-signal callables.
	await host.get_tree().process_frame
	await host.get_tree().process_frame

func make_controller() -> Node2D:
	var c := Controller.new()
	host.add_child(c)
	return c

func record(id: String, c: Node2D, expected: Dictionary, note: String) -> void:
	var observed: Dictionary = c.snapshot()
	var passed := true
	for key in expected:
		passed = passed and observed.get(key) == expected[key]
	cases.append({"id": id, "passed": passed, "expected": expected,
		"observed": observed, "scope": note})
	c.free()

func run(parent: Node) -> Dictionary:
	host = parent
	cases.clear()
	var c := make_controller()
	c.begin("coin-A")
	c.player.advance(0.30)
	await flush()
	c.player.advance(0.40)
	await flush()
	record("duplicate_native_keys_guarded", c,
		{"rewards": 1, "completions": 1, "reward_callback_calls": 2,
		"native_finished_signals": 1, "active": false, "visual_frame": 5},
		"Two native method keys; one committed item; a native completion; real frame-property track.")

	c = make_controller()
	c.unsafe_rewards = true
	c.begin("coin-A")
	c.player.advance(0.30)
	await flush()
	c.player.advance(0.40)
	await flush()
	record("negative_control_without_dedup", c,
		{"rewards": 2, "reward_callback_calls": 2, "completions": 1},
		"Intentional bad branch rewards both native method-key deliveries.")

	c = make_controller()
	c.begin("coin-A")
	c.player.advance(0.10)
	await flush()
	c.cancel()
	c.player.advance(0.80)
	await flush()
	record("cancel_before_commit", c,
		{"rewards": 0, "completions": 0, "native_finished_signals": 0,
		"reward_callback_calls": 0, "active": false, "cancellations": 1},
		"Actual AnimationPlayer.stop before the keys; stop is not counted as completion.")

	c = make_controller()
	c.begin("coin-A")
	c.player.advance(0.30)
	await flush()
	c.cancel()
	var retry: int = c.begin("coin-A")
	c.player.advance(0.80)
	await flush()
	var after_commit: Dictionary = c.snapshot()
	assert(retry == -1 and after_commit.claimed.has("coin-A"))
	record("cancel_after_commit_keeps_reward", c,
		{"rewards": 1, "completions": 0, "native_finished_signals": 0, "active": false},
		"The declared policy keeps an already committed reward; replaying this item is rejected.")

	c = make_controller()
	var old_token: int = c.begin("coin-old")
	var old_clip: StringName = c.current_clip
	c.player.advance(0.10)
	# Intentionally force a late order using Godot's deferred queue. This is a
	# race-injection witness, not a claim that stop itself emits either callback.
	c._on_reward_key.call_deferred(old_token, "coin-old")
	c._finish_owned.call_deferred(old_clip, old_token, "coin-old", old_clip)
	c.cancel()
	var new_token: int = c.begin("coin-new")
	await flush()
	assert(c.active and c.generation == new_token and c.rewards == 0 and c.completions == 0)
	c.player.advance(0.70)
	await flush()
	record("cancel_reenter_rejects_old_callbacks", c,
		{"rewards": 1, "completions": 1, "native_finished_signals": 1,
		"reward_callback_calls": 3, "rejected_events": 3, "active": false},
		"Two deliberately queued old deliveries are rejected after replacement; new coin completes natively.")

	c = make_controller()
	var replay_attempts: Array[int] = []
	c.reward_committed.connect(func(_token: int, item: String):
		replay_attempts.append(c.begin(item)))
	c.begin("coin-A")
	c.player.advance(0.70)
	await flush()
	assert(replay_attempts == [-1])
	record("synchronous_reward_listener_reentry", c,
		{"rewards": 1, "completions": 1, "reward_callback_calls": 2},
		"A listener immediately tries the same item; the ledger was written before emit.")

	c = make_controller()
	c.begin("coin-no-key", false)
	c.player.advance(0.70)
	await flush()
	record("completion_does_not_grant_reward", c,
		{"rewards": 0, "completions": 1, "reward_callback_calls": 0, "native_finished_signals": 1},
		"A native animation finish without a reward key cannot grant inventory.")

	c = make_controller()
	c.begin("coin-A")
	c.player.advance(0.70)
	await flush()
	record("single_large_advance", c,
		{"rewards": 1, "completions": 1, "reward_callback_calls": 2, "native_finished_signals": 1},
		"One deterministic native advance crosses both keys and the endpoint; deferred reward precedes accepted finish.")

	c = make_controller()
	c.begin("coin-A", true, true)
	c.player.advance(0.30)
	await flush()
	c.player.advance(0.31)
	await flush()
	c.player.advance(0.30)
	await flush()
	c.player.advance(0.31)
	await flush()
	assert(c.active)
	c.cancel()
	record("loop_does_not_finish_or_reward_twice", c,
		{"rewards": 1, "completions": 0, "reward_callback_calls": 4,
		"native_finished_signals": 0, "active": false},
		"Two loop passes in bounded 0.30/0.31-second advances revisit keys; this is not an arbitrary loop catch-up guarantee.")

	c = make_controller()
	c.begin("coin-A")
	c.player.advance(0.70)
	await flush()
	c.begin("coin-B")
	c.player.advance(0.70)
	await flush()
	record("distinct_items_remain_collectible", c,
		{"rewards": 2, "completions": 2, "reward_callback_calls": 4, "native_finished_signals": 2},
		"The ledger is item-specific; collecting A does not permanently disable B.")

	var passed := true
	for entry in cases:
		passed = passed and entry.passed
	return {"schema_version": 1, "passed": passed, "engine": Engine.get_version_info(),
		"executed_at_utc": Time.get_datetime_string_from_system(true) + "Z",
		"cases": cases, "case_count": cases.size(),
		"policy": "Reward at contact, at most once per unique item in this in-memory session. Cancellation before contact gives none; after commit does not roll it back.",
		"native_scope": "Godot AnimationPlayer method/value tracks, native animation_finished, manual advance, deferred callbacks and synchronous signal reentry.",
		"injected_scope": "Old reward and completion deliveries are deliberately queued to force a race order; not claimed as automatic stop behavior.",
		"limits": "Constructed local coin test only. No FrameSprite generation, product export, collision, persistence, multiplayer or art-quality test."}
