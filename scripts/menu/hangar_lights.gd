class_name HangarLights
extends Control
## Iluminación viva sobre el fondo del hangar (assets/backgrounds/hangar): los anillos del techo respiran,
## las franjas cian de las paredes laten y a veces parpadean, la puerta central enciende sus arcos en
## secuencia, un barrido recorre el anillo de la plataforma y una luz de mantenimiento cruza la pasarela
## del fondo, como si hubiera alguien trabajando dentro.
## Las posiciones van en coordenadas normalizadas de la imagen (0-1) y se convierten igual que el
## TextureRect del fondo (STRETCH_KEEP_ASPECT_COVERED), así las luces caen encima de sus lámparas.

const IMG_ASPECT := 1.5          # el fondo es 3:2
const CYAN := Color(0.35, 0.85, 1.0)
const WHITE := Color(0.85, 0.95, 1.0)
const WARM := Color(1.0, 0.78, 0.45)

## Franjas de pared: [x0, x1, y, fase].
const STRIPS := [[0.0, 0.26, 0.385, 0.0], [0.02, 0.24, 0.575, 1.7], [0.76, 1.0, 0.425, 3.1], [0.77, 0.99, 0.62, 4.4], [0.13, 0.26, 0.69, 2.2], [0.74, 0.86, 0.71, 5.3]]

var t := 0.0
var _glow: Texture2D
var _flicker := {}    # índice de franja -> segundos de parpadeo restantes
var _rng := RandomNumberGenerator.new()


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var mat := CanvasItemMaterial.new()
	mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	material = mat
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	g.add_point(0.35, Color(1, 1, 1, 0.45))
	var gt := GradientTexture2D.new()
	gt.gradient = g
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.5)
	gt.fill_to = Vector2(1.0, 0.5)
	gt.width = 128
	gt.height = 128
	_glow = gt
	_rng.randomize()


func _process(delta: float) -> void:
	t += delta
	for k in _flicker.keys():
		_flicker[k] -= delta
		if _flicker[k] <= 0.0:
			_flicker.erase(k)
	if _rng.randf() < delta * 0.25:
		_flicker[_rng.randi() % STRIPS.size()] = _rng.randf_range(0.25, 0.7)
	queue_redraw()


## Punto normalizado de la imagen -> punto del control (misma cobertura que el fondo).
func _p(u: float, v: float) -> Vector2:
	var sc := maxf(size.x / IMG_ASPECT, size.y)
	var img := Vector2(sc * IMG_ASPECT, sc)
	return (size - img) * 0.5 + Vector2(u, v) * img


func _px() -> float:
	return maxf(size.x / IMG_ASPECT, size.y)


func _blob(c: Vector2, r: Vector2, col: Color) -> void:
	draw_texture_rect(_glow, Rect2(c - r, r * 2.0), false, col)


func _draw() -> void:
	if size.x <= 0.0:
		return
	var h := _px()
	# 1. Anillos del techo: respiración lenta con un pulso que da la vuelta.
	for ring: Array in [[0.5, 0.115, 0.355, 0.115, 0.0], [0.5, 0.2, 0.3, 0.06, 1.3]]:
		var ph: float = ring[4]
		var br: float = 0.10 + 0.05 * sin(t * 0.7 + ph)
		for i in 48:
			var a := TAU * i / 48.0
			if sin(a) < -0.15:
				continue    # sólo la mitad visible del anillo
			var wave: float = 0.5 + 0.5 * cos(a - t * 0.9 - ph)
			var pt: Vector2 = _p(ring[0] + cos(a) * ring[2], ring[1] + sin(a) * ring[3])
			_blob(pt, Vector2(h * 0.05, h * 0.03), Color(WHITE, br * (0.5 + wave * wave)))
	# 2. Franjas de pared: latido lento, parpadeo ocasional como un tubo que falla.
	for k in STRIPS.size():
		var s: Array = STRIPS[k]
		var sph: float = s[3]
		var b: float = 0.16 + 0.07 * sin(t * 1.1 + sph)
		if _flicker.has(k):
			b *= 0.15 if fmod(t * 23.0 + sph, 1.0) < 0.5 else 1.3
		var n := 7
		for i in n:
			var u: float = lerpf(s[0], s[1], (i + 0.5) / n)
			_blob(_p(u, s[2]), Vector2(h * 0.07, h * 0.022), Color(CYAN, b))
	# 3. Puerta central: los arcos se encienden de abajo arriba en secuencia.
	for side: float in [-1.0, 1.0]:
		for i in 5:
			var v := 0.66 - i * 0.045
			var on := 0.5 + 0.5 * sin(t * 2.2 - i * 0.9)
			var u := 0.5 + side * (0.085 - 0.012 * absf(i - 2))
			_blob(_p(u, v), Vector2(h * 0.03, h * 0.04), Color(WHITE, 0.10 * on * on))
	# 4. Plataforma: un barrido brillante da la vuelta al anillo y su reflejo pulsa en el suelo.
	var head := fmod(t * 0.55, 1.0) * TAU
	for i in 64:
		var a := TAU * i / 64.0
		var d := fposmod(head - a, TAU)
		var trail := exp(-d * 2.2)
		var pt := _p(0.5 + cos(a) * 0.215, 0.765 + sin(a) * 0.037)
		_blob(pt, Vector2(h * 0.045, h * 0.02), Color(WHITE, 0.05 + 0.32 * trail))
	_blob(_p(0.5, 0.79), Vector2(h * 0.35, h * 0.06), Color(CYAN, 0.04 + 0.02 * sin(t * 1.6)))
	# 5. Luz de mantenimiento: cruza la pasarela del fondo, se detiene a trabajar y sigue.
	var cycle := fmod(t, 26.0) / 26.0
	var u := lerpf(-0.05, 1.05, smoothstep(0.0, 1.0, cycle))
	var stop := absf(cycle - 0.45) < 0.06
	var flick := 1.0 if not stop else 0.7 + 0.3 * sin(t * 30.0)
	var lamp := _p(u, 0.47)
	_blob(lamp, Vector2(h * 0.025, h * 0.025), Color(WARM, 0.55 * flick))
	_blob(lamp + Vector2(0, h * 0.06), Vector2(h * 0.06, h * 0.08), Color(WARM, 0.10 * flick))
	_blob(_p(u, 0.82), Vector2(h * 0.05, h * 0.015), Color(WARM, 0.08 * flick))   # reflejo en el suelo
	if stop and fmod(t * 7.0, 1.0) < 0.25:
		_blob(lamp + Vector2(h * 0.012, h * 0.03), Vector2(h * 0.03, h * 0.03), Color(0.7, 0.85, 1.0, 0.5))   # chispas de soldadura
