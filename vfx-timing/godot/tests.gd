extends SceneTree
const Gate = preload("res://timing_gate.gd")
var failures := 0
var checks := 0

func check(ok: bool, label: String) -> void:
	checks += 1
	if not ok:
		failures += 1
		printerr("FAIL ", label)

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	for hz in [30.0, 60.0, 120.0]:
		for fps in [6.0, 12.0, 24.0, 60.0]:
			var gate = Gate.new()
			var events: Array = []
			gate.feedback_due.connect(func(frame, ms): events.append(["cue", ms, frame]))
			gate.hit_due.connect(func(ms): events.append(["hit", ms]))
			check(gate.start(107, fps, 8, 80.0), "valid start")
			for n in range(1000): gate.advance(1.0 / hz)
			check(events.size() == 2, "one cue and one hit")
			check(events[0][0] == "cue" and events[1][0] == "hit", "feedback precedes hit")
			check(events[1][1] > events[0][1], "different update")
			print("SYNTHETIC hz=", hz, " fps=", fps, " cue_ms=", snapped(events[0][1], 0.001), " hit_ms=", snapped(events[1][1], 0.001))
	var stalled = Gate.new()
	var log: Array = []
	stalled.feedback_due.connect(func(_f, _m): log.append("cue"))
	stalled.hit_due.connect(func(_m): log.append("hit"))
	stalled.start(107, 24.0, 8, 80.0)
	stalled.advance(0.9)
	check(log == ["cue"], "stall cannot trigger same-update hit")
	stalled.advance(0.016)
	check(log == ["cue", "hit"], "next update allows hit")
	stalled.start(107, 24.0, 8, 80.0)
	stalled.cancel()
	stalled.advance(10.0)
	check(log.size() == 2, "cancel suppresses callbacks")
	check(not stalled.start(107, 0.0, 8, 80.0), "reject zero fps")
	check(not stalled.start(107, 24.0, 107, 80.0), "reject invalid cue")
	# Real engine callbacks, separately labelled from synthetic delta tests.
	var live = Gate.new()
	var stamps: Array = []
	var started := Time.get_ticks_usec()
	live.feedback_due.connect(func(_f, ms): stamps.append(["cue", ms, (Time.get_ticks_usec() - started) / 1000.0]))
	live.hit_due.connect(func(ms): stamps.append(["hit", ms, (Time.get_ticks_usec() - started) / 1000.0]))
	live.start(107, 24.0, 8, 80.0)
	var previous := Time.get_ticks_usec()
	while live.active:
		await process_frame
		var now := Time.get_ticks_usec()
		live.advance((now - previous) / 1000000.0)
		previous = now
	check(stamps.size() == 2 and stamps[1][2] > stamps[0][2], "native callback ordering")
	print("NATIVE_CALLBACKS ", JSON.stringify(stamps))
	print("RESULT checks=", checks, " failures=", failures)
	quit(0 if failures == 0 else 1)
