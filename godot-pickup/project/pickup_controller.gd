extends Node2D
## Constructed local lab. Visuals are authored placeholders, not generated art.
## One item can award once in this in-memory session; cancellation is not undo.

signal reward_committed(token: int, item: String)
signal collection_completed(token: int, item: String)

var player: AnimationPlayer
var coin: Sprite2D
var library := AnimationLibrary.new()
var generation := 0
var active := false
var current_item := ""
var current_clip := StringName()
var claimed: Dictionary = {}
var rewards := 0
var completions := 0
var cancellations := 0
var reward_callback_calls := 0
var native_finished_signals := 0
var rejected_events := 0
var events: Array[Dictionary] = []
var unsafe_rewards := false
var finished_callback := Callable()

func _ready() -> void:
	coin = Sprite2D.new()
	coin.name = "Coin"
	coin.texture = load("res://coin-strip.png")
	coin.hframes = 6
	coin.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_child(coin)
	player = AnimationPlayer.new()
	player.name = "AnimationPlayer"
	add_child(player)
	player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	player.callback_mode_method = AnimationMixer.ANIMATION_CALLBACK_MODE_METHOD_DEFERRED
	player.add_animation_library(&"", library)
	player.animation_finished.connect(_record_native_finished)

func begin(item: String, with_reward_keys := true, loop := false) -> int:
	if claimed.has(item):
		_log("start_rejected_claimed_item", generation, item)
		return -1
	if active:
		cancel("replaced")
	_disconnect_finish()
	player.stop()
	if library.has_animation(current_clip):
		library.remove_animation(current_clip)
	generation += 1
	var token := generation
	current_item = item
	current_clip = StringName("collect_%d" % token)
	active = true
	var animation := Animation.new()
	animation.length = 0.6
	animation.loop_mode = Animation.LOOP_LINEAR if loop else Animation.LOOP_NONE
	var frame_track := animation.add_track(Animation.TYPE_VALUE)
	animation.track_set_path(frame_track, NodePath("Coin:frame"))
	animation.value_track_set_update_mode(frame_track, Animation.UPDATE_DISCRETE)
	for frame_index in range(6):
		animation.track_insert_key(frame_track, float(frame_index) / 10.0, frame_index)
	if with_reward_keys:
		var method_track := animation.add_track(Animation.TYPE_METHOD)
		animation.track_set_path(method_track, NodePath("."))
		# Deliberate duplicate authoring: two real native method-track keys.
		for key_time in [0.20, 0.22]:
			animation.track_insert_key(method_track, key_time, {
				"method": &"_on_reward_key", "args": [token, item]
			})
	library.add_animation(current_clip, animation)
	# Capture THIS playback's identity; never replace it with generation at delivery.
	finished_callback = _finish_owned.bind(token, item, current_clip)
	player.animation_finished.connect(finished_callback, CONNECT_DEFERRED)
	player.play(current_clip)
	player.advance(0)
	_log("begin", token, item)
	return token

func cancel(reason := "user") -> void:
	var token := generation
	var item := current_item
	generation += 1 # Invalidate queued work before stopping or changing visuals.
	active = false
	current_item = ""
	_disconnect_finish()
	player.stop()
	cancellations += 1
	_log("cancel_" + reason, token, item)

func _on_reward_key(token: int, item: String) -> void:
	reward_callback_calls += 1
	if unsafe_rewards:
		rewards += 1 # Negative control: reward every delivery, without a ledger.
		_log("unsafe_reward", token, item)
		return
	if not active or token != generation or item != current_item or claimed.has(item):
		rejected_events += 1
		_log("reward_rejected", token, item)
		return
	# Write both the item ledger and count BEFORE notifying any reentrant listener.
	claimed[item] = token
	rewards += 1
	_log("reward_committed", token, item)
	reward_committed.emit(token, item)
	# Do not mutate the current action after emit: a listener may have replaced it.

func _finish_owned(emitted_clip: StringName, token: int, item: String, expected_clip: StringName) -> void:
	if not active or token != generation or item != current_item or emitted_clip != expected_clip:
		rejected_events += 1
		_log("completion_rejected", token, item)
		return
	active = false
	current_item = ""
	completions += 1
	_disconnect_finish()
	_log("completed", token, item)
	collection_completed.emit(token, item) # Completion never awards a coin.

func _record_native_finished(clip: StringName) -> void:
	native_finished_signals += 1
	_log("native_animation_finished", generation, str(clip))

func _disconnect_finish() -> void:
	if finished_callback.is_valid() and player.animation_finished.is_connected(finished_callback):
		player.animation_finished.disconnect(finished_callback)
	finished_callback = Callable()

func _log(kind: String, token: int, item: String) -> void:
	events.append({"event": kind, "token": token, "item": item,
		"rewards": rewards, "completions": completions})

func snapshot() -> Dictionary:
	return {"rewards": rewards, "completions": completions,
		"cancellations": cancellations, "reward_callback_calls": reward_callback_calls,
		"native_finished_signals": native_finished_signals, "rejected_events": rejected_events,
		"active": active, "generation": generation, "claimed": claimed.duplicate(),
		"visual_frame": coin.frame, "events": events.duplicate(true)}
