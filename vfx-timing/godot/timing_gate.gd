extends RefCounted
## Asset-free game-time scheduler. All frame numbers here are zero-based.
## Call advance(delta) ONCE from your chosen _process OR _physics_process.
## In the cue handler select a visible feedback pose in your own renderer.
## The hit handler is allowed only on a later update. This is event ordering,
## not confirmation that a monitor has physically presented the frame.
signal feedback_due(frame: int, elapsed_ms: float)
signal hit_due(elapsed_ms: float)

var elapsed := 0.0
var fps := 24.0
var frame_count := 107
var cue_frame := 8
var hit_gap := 0.08
var active := false
var cue_sent := false
var hit_sent := false
var cue_update := -1
var update_id := 0

func start(p_frames: int, p_fps: float, p_cue: int, p_gap_ms: float) -> bool:
	if p_frames < 1 or not is_finite(p_fps) or p_fps <= 0.0 or p_cue < 0 or p_cue >= p_frames or not is_finite(p_gap_ms) or p_gap_ms < 0.0:
		return false
	frame_count = p_frames
	fps = p_fps
	cue_frame = p_cue
	hit_gap = p_gap_ms / 1000.0
	elapsed = 0.0
	update_id = 0
	cue_update = -1
	cue_sent = false
	hit_sent = false
	active = true
	return true

func cancel() -> void:
	active = false

func advance(delta: float) -> void:
	if not active or not is_finite(delta) or delta < 0.0:
		return
	elapsed += delta
	update_id += 1
	var frame := mini(frame_count - 1, int(floor(elapsed * fps + 0.0000001)))
	# Cue and hit cannot occur in the same update, including a stalled frame.
	if not cue_sent and frame >= cue_frame:
		cue_sent = true
		cue_update = update_id
		feedback_due.emit(cue_frame, elapsed * 1000.0)
	if active and not hit_sent and cue_sent and update_id > cue_update and elapsed >= hit_gap:
		hit_sent = true
		active = false
		hit_due.emit(elapsed * 1000.0)
