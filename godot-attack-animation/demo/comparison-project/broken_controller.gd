extends "res://controller.gd"

# Deliberate regression: locomotion always selects a clip, even during attack.
# Attack is selected last on the press tick, then overwritten on the next tick.
func step(axis: float, attack_pressed: bool, _delta: float) -> void:
	requested_axis = axis
	play_locomotion()
	if attack_pressed and not attacking:
		attacking = true
		sprite.play(&"attack")
