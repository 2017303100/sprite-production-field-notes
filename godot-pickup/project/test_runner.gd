extends SceneTree

const Suite = preload("res://suite.gd")

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	var host := Node.new()
	root.add_child(host)
	var result: Dictionary = await Suite.new().run(host)
	var output := "res://results.json"
	var args := OS.get_cmdline_user_args()
	if not args.is_empty():
		output = args[0]
	var file := FileAccess.open(output, FileAccess.WRITE)
	if file == null:
		push_error("Cannot write result JSON: " + output)
		quit(2)
		return
	file.store_string(JSON.stringify(result, "\t") + "\n")
	file.close()
	for entry in result.cases:
		print("PASS " if entry.passed else "FAIL ", entry.id,
			" rewards=", entry.observed.rewards, " completions=", entry.observed.completions)
	print("PICKUP_RESULT ", "PASS" if result.passed else "FAIL", " ", result.case_count, " cases; ", output)
	quit(0 if result.passed else 1)
