extends Node
## Raíz del juego: alterna entre la pantalla de INICIO (StartMenu) y el Sector.
## Argumentos de depuración (tras "--"): --sector[=bioma] entra directo a un sector con autopiloto de demo
## (admite --level=N, --objective=tipo y --asc=N). --menu=pagina[:pestaña] abre una página del menú.

var current: Node = null
var autotest := false


func _ready() -> void:
	UiTheme.apply_root(get_tree().root)
	_shot()
	var demo_biome := ""
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--sector"):
			demo_biome = arg.get_slice("=", 1) if "=" in arg else "ferron"
	autotest = demo_biome != ""
	var showcase_biome := ""
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--showcase"):
			showcase_biome = arg.get_slice("=", 1) if "=" in arg else "ferron"
	if OS.get_cmdline_user_args().has("--playtest"):
		add_child(PlaytestRunner.new())
		return
	if OS.get_cmdline_user_args().has("--orbit"):
		add_child(OrbitShow.new())
		return
	if OS.get_cmdline_user_args().has("--viewtest"):
		add_child(ViewTest.new())
		return
	if OS.get_cmdline_user_args().has("--aimtest"):
		goto_sector({"level": 1, "seed": 7, "aimtest": true, "biome": "ferron"})
		return
	if showcase_biome != "":
		goto_sector({"level": 1, "seed": 7, "showcase": true, "biome": showcase_biome})
	elif autotest:
		var p := {"level": 1, "seed": 12345, "demo": true, "biome": demo_biome}
		for arg in OS.get_cmdline_user_args():
			for k in ["level", "objective", "asc", "ammo"]:
				if arg.begins_with("--%s=" % k):
					var v := arg.get_slice("=", 1)
					p[k] = v if k in ["objective", "ammo"] else int(v)
		goto_sector(p)
	else:
		goto_menu()


func _swap(node: Node) -> void:
	if current:
		current.queue_free()
	current = node
	add_child(node)


func goto_menu() -> void:
	var h := StartMenu.new()
	h.launch_requested.connect(goto_sector)
	_swap(h)
	# Depuración: --menu=pagina[:pestaña] abre directamente esa página (p. ej. equip:pet, shop:drone_laser).
	for arg in OS.get_cmdline_user_args():
		# Depuración: --ship=id muestra esa nave en el hangar (sólo la vista; no cambia la partida guardada).
		if arg.begins_with("--ship="):
			h.state["ship"] = arg.get_slice("=", 1)
		if arg.begins_with("--menu="):
			var parts := arg.get_slice("=", 1).split(":")
			if parts.size() > 1:
				h.state[parts[0] + "_tab"] = parts[1]
			h.call_deferred("show_page", parts[0])


func goto_sector(params: Dictionary) -> void:
	var s := Sector.new()
	s.params = params
	s.finished.connect(_on_sector_finished)
	_swap(s)


func _on_sector_finished(result: Dictionary) -> void:
	GameState.apply_run_result(result)
	goto_menu()


## Depuración: --shot=ruta.png [--shot-t=segundos] guarda una captura y cierra el juego.
func _shot() -> void:
	var path := ""
	var t := 6.0
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--shot="):
			path = arg.get_slice("=", 1)
		elif arg.begins_with("--shot-t="):
			t = float(arg.get_slice("=", 1))
	if path == "":
		return
	await get_tree().create_timer(t).timeout
	get_viewport().get_texture().get_image().save_png(path)
	get_tree().quit()
