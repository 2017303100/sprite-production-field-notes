extends RefCounted

# Original geometric diagnostic art. Each clip has four different poses.
func make_frames() -> SpriteFrames:
	var frames := SpriteFrames.new()
	frames.remove_animation(&"default")
	for clip: String in ["idle", "run", "attack"]:
		frames.add_animation(clip)
		frames.set_animation_speed(clip, 8.0)
		frames.set_animation_loop(clip, clip != "attack")
		for pose in range(4):
			var image := Image.create(64, 48, false, Image.FORMAT_RGBA8)
			image.fill(Color.TRANSPARENT)
			var bob: int = pose % 2 if clip == "idle" else 0
			var shift: int = (pose % 2) * 4 if clip == "run" else 0
			image.fill_rect(Rect2i(21, 11 + bob, 18, 14), Color("59d3bf"))
			image.fill_rect(Rect2i(21, 27, 18, 12), Color("3a9eaa"))
			image.fill_rect(Rect2i(33, 15 + bob, 3, 3), Color("122a39"))
			image.fill_rect(Rect2i(21 - shift, 40, 6, 6), Color("f7d07a"))
			image.fill_rect(Rect2i(33 + shift, 40, 6, 6), Color("f7d07a"))
			if clip == "attack":
				var reach: int = [6, 14, 22, 8][pose]
				image.fill_rect(Rect2i(39, 28, reach, 4), Color("f5a866"))
				image.fill_rect(Rect2i(37 + reach, 19, 3, 20), Color("f7d07a"))
			frames.add_frame(clip, ImageTexture.create_from_image(image))
	return frames
