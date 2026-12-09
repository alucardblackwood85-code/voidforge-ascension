class_name Backdrop
extends Node2D
## Fondo espacial por bioma con parallax (19.1: alto detalle, contraste reducido).
## Capa 1: imagen del bioma (assets/backgrounds/<bioma>.webp, 4K) repetida en espejo para ocultar costuras.
## Capas 2-3: estrellas a distintas profundidades.

const BG_PARALLAX := 0.04


var sector: Sector
var stars: Array = []
var tex: Texture2D
## Brillo del fondo en combate (1 = tal cual). Los fondos muy luminosos se atenúan con "bg_dim" del
## bioma para que naves, láseres y enemigos se lean encima; menú y mapa estelar los muestran sin tocar.
var dim := 1.0


func _ready() -> void:
	z_index = -20
	texture_repeat = CanvasItem.TEXTURE_REPEAT_MIRROR
	# Fondo propio del mapa si lo tiene; si no, el de su facción.
	var path := SpriteLib.bg_path_for(sector.biome_id, sector.theme_id)
	if path != "":
		tex = load(path)
	dim = float(sector.biome.get("bg_dim", 1.0))
	# Depuración: --bgdim=0.6 fuerza el brillo para comparar.
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--bgdim="):
			dim = float(a.get_slice("=", 1))
	var r := RandomNumberGenerator.new()
	r.seed = 99
	for i in 220:
		stars.append({"p": Vector2(r.randf(), r.randf()), "d": r.randf_range(0.08, 0.35), "s": r.randf_range(0.6, 1.8), "a": r.randf_range(0.2, 0.7)})


func _process(_delta: float) -> void:
	if sector.camera:
		position = sector.camera.get_screen_center_position()
	queue_redraw()


func _draw() -> void:
	var zoom: Vector2 = sector.camera.zoom if sector.camera else Vector2.ONE
	var vp := get_viewport_rect().size / zoom
	var span := vp * 1.2
	var rect := Rect2(-span * 0.5, span)
	draw_rect(rect, sector.biome["bg"])
	var cam := position
	if tex:
		# Región de la textura desplazada por la cámara: el fondo se mueve más lento que el mapa.
		# Se muestra ~85% de la imagen a la vez (respetando la proporción de la pantalla) para que
		# la nebulosa del bioma se aprecie completa; el parallax la desplaza muy despacio.
		var ts := tex.get_size()
		var aspect := span.x / span.y
		var region_size := Vector2(ts.x * 0.85, ts.x * 0.85 / aspect)
		if region_size.y > ts.y * 0.85:
			region_size = Vector2(ts.y * 0.85 * aspect, ts.y * 0.85)
		# El desplazamiento se mide en píxeles de una imagen de 1536 de ancho: igual de lento a cualquier resolución.
		var offset := ts * 0.5 + cam * BG_PARALLAX * 0.25 * (ts.x / 1536.0)
		draw_texture_rect_region(tex, rect, Rect2(offset - region_size * 0.5, region_size), Color(dim, dim, dim, 0.9))
	for s in stars:
		var p: Vector2 = s["p"] * span - cam * s["d"]
		p = Vector2(fposmod(p.x, span.x), fposmod(p.y, span.y)) - span * 0.5
		draw_circle(p, s["s"], Color(0.85, 0.9, 1.0, s["a"]))
