extends Node
## Miniaturas del menú a partir del modelo 3D del hangar (el mismo que se ve girando): vista cenital,
## proa a la derecha y fondo transparente, guardadas en assets/sprites/ships/<id>.png.
##   godot --path . res://tools/ship_thumbs.tscn -- [--only=id1,id2] [--out=carpeta] [--angle=grados]
## (tools/ queda fuera de la exportación web).

const SIZE := 1024

var ids: Array = []
var out_dir := "res://assets/sprites/ships"
var angle := 0.0
var elev := 89.9
var suffix := ""


func _ready() -> void:
	ids = GameData.SHIPS.keys()
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--only="):
			ids = Array(a.get_slice("=", 1).split(","))
		elif a.begins_with("--out="):
			out_dir = a.get_slice("=", 1)
		elif a.begins_with("--angle="):
			angle = float(a.get_slice("=", 1))
		elif a.begins_with("--elev="):
			elev = float(a.get_slice("=", 1))
		elif a.begins_with("--suffix="):
			suffix = a.get_slice("=", 1)
	get_window().size = Vector2i(SIZE, SIZE)
	for id in ids:
		if not ShipSpin.has_model(id):
			print("sin modelo: ", id)
			continue
		var s := ShipSpin.make(id, Vector2(SIZE, SIZE), 1.0, elev)
		s.show_floor = false
		s.size = Vector2(SIZE, SIZE)
		add_child(s)
		s.set_process(false)   # sin giro automático ni balanceo
		s.pivot.rotation.y = deg_to_rad(angle)
		s.pivot.position.y = 0.0
		for i in 4:
			await RenderingServer.frame_post_draw
		var vp: SubViewport = s.get_child(0).get_child(0)
		var img := vp.get_texture().get_image()
		var r := img.get_used_rect()
		if r.size.x > 0:
			var side := int(maxf(r.size.x, r.size.y) * 1.06)
			var sq := Image.create(side, side, false, Image.FORMAT_RGBA8)
			sq.blit_rect(img, r, Vector2i((side - r.size.x) / 2, (side - r.size.y) / 2))
			sq.resize(256, 256, Image.INTERPOLATE_LANCZOS)   # mismo tamaño que el resto de sprites de nave
			img = sq
		var path := "%s/%s%s.png" % [out_dir, id, suffix]
		img.save_png(path if path.begins_with("/") else ProjectSettings.globalize_path(path))
		print("miniatura: ", path)
		s.queue_free()
	get_tree().quit()
