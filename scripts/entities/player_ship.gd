class_name PlayerShip
extends Entity
## Nave del jugador. Movimiento con clic derecho; objetivo con clic izquierdo; ataque automático:
## una andanada con todos los láseres cada VOLLEY_INTERVAL mientras haya objetivo en alcance.
## Con objetivo fijado la nave siempre apunta a él (no gira "sin sentido" al moverse).

signal died

var ship_id := ""
# Rodeo de obstáculos: lado elegido (se mantiene un momento para no oscilar) y desatasco.
var avoid_side := 0.0
var avoid_t := 0.0
var unstick_t := 0.0
var unstick_dir := Vector2.ZERO
var progress_t := 0.0
var progress_pos := Vector2.ZERO
var ship_class := ""
var stats: Dictionary = {}
var hull := 1.0
var hull_max := 1.0
var shield := 1.0
var shield_max := 1.0
var since_damage := 99.0
var heading := 0.0
var move_target := Vector2.ZERO
var has_move_target := false
var target: Entity = null
var firing := false

var lasers: Array = []          # [{id, def, level, count, stack, last_target}]
var volley_timer := 0.4
var energy := 100.0             # para impulso
var boost_time := 0.0
var boost_cd := 0.0
var ability_id := ""
var ability_cd := 0.0
var buffs: Dictionary = {}      # nombre -> segundos restantes
var invulnerable := false
var thrust_anim := 0.0
var external_pull := Vector2.ZERO  # tirón de pozos gravitatorios enemigos
var warn_timer := 0.0           # aviso de voz de casco crítico
var shield_was_up := true
var marked: Entity = null       # objetivo marcado por el dron (Pet-Marker)
var marked_time := 0.0


func setup(p_sector: Sector) -> void:
	sector = p_sector
	ship_id = GameState.data["current_ship"]
	var def: Dictionary = GameData.SHIPS[ship_id]
	ship_class = def["class"]
	stats = GameState.ship_stats(ship_id)
	hull_max = stats["hull"]
	hull = hull_max
	shield_max = stats["shield"]
	shield = shield_max
	radius = 34.0 + (10.0 if ship_class in ["tanque", "batalla"] else 0.0)
	height = 22.0
	ability_id = def.get("ability", GameData.SHIP_CLASSES[ship_class]["ability"])
	for l in GameState.equipped_lasers(ship_id):
		lasers.append({"id": l["id"], "def": l["def"], "level": l["level"], "count": 0, "stack": 0, "last_target": null})


func max_speed() -> float:
	var s: float = stats["speed"] * GameData.SPEED_UNIT
	if buffs.has("afterburner"):
		s *= 1.6
	if buffs.has("boost_item"):
		s *= 1.4
	if buffs.has("anchor"):
		s *= 0.65
	if buffs.has("overdrive"):
		s *= 1.06
	if buffs.has("horizon"):
		s *= 1.12
	if buffs.has("slowed"):
		s *= 0.6
	return s


func _process(delta: float) -> void:
	if not alive:
		return
	_tick_buffs(delta)
	_move(delta)
	_shield(delta)
	_fire(delta)
	_warnings(delta)
	energy = minf(100.0, energy + 14.0 * delta)
	boost_cd = maxf(0.0, boost_cd - delta)
	ability_cd = maxf(0.0, ability_cd - delta)
	marked_time = maxf(0.0, marked_time - delta)
	since_damage += delta
	thrust_anim += delta
	sync_screen()
	queue_redraw()


func _tick_buffs(delta: float) -> void:
	for k in buffs.keys():
		buffs[k] -= delta
		if buffs[k] <= 0.0:
			buffs.erase(k)
	invulnerable = buffs.has("phase")


func _move(delta: float) -> void:
	var desired := Vector2.ZERO
	if has_move_target:
		var to := move_target - plane_pos
		var dist := to.length()
		if dist < 8.0:
			has_move_target = false
		else:
			# Como en DarkOrbit: velocidad constante y frenada seca al llegar.
			var dir := to / dist
			avoid_t = maxf(0.0, avoid_t - delta)
			if avoid_t <= 0.0:
				avoid_side = 0.0
			var steer: Vector2 = sector.steer_around(plane_pos, dir, radius, dist, avoid_side)
			if steer != dir and avoid_side == 0.0:
				avoid_side = signf(steer.dot(dir.orthogonal()))
				avoid_t = 1.0
			# Desatasco: si en 1.5 s apenas se ha movido (empujando contra un obstáculo), se aparta en perpendicular.
			progress_t += delta
			if progress_t >= 1.5:
				if dist > 100.0 and plane_pos.distance_to(progress_pos) < 40.0 and unstick_t <= 0.0:
					unstick_t = 0.8
					unstick_dir = dir.orthogonal() * (1.0 if randf() < 0.5 else -1.0)
				progress_t = 0.0
				progress_pos = plane_pos
			if unstick_t > 0.0:
				unstick_t -= delta
				steer = unstick_dir
			desired = steer * clampf(dist / 40.0, 0.35, 1.0)
	var top := max_speed()
	if boost_time > 0.0:
		boost_time -= delta
		top *= 2.6
		if desired == Vector2.ZERO:
			desired = Vector2.from_angle(heading)
	var accel: float = 1800.0 * stats["accel"] * (1.3 if ship_class == "caza" else 1.0)
	velocity = velocity.move_toward(desired * top, accel * delta)
	plane_pos += (velocity + external_pull) * delta
	external_pull = external_pull.move_toward(Vector2.ZERO, 500.0 * delta)
	plane_pos = sector.constrain(plane_pos, radius)
	# Con objetivo fijado la proa apunta siempre a él; si no, hacia donde se mueve.
	var face_dir := velocity
	if target_valid():
		face_dir = target.plane_pos - plane_pos
	if face_dir.length() > 5.0:
		var turn: float = 9.0 * stats["turn"]
		heading = lerp_angle(heading, face_dir.angle(), clampf(turn * delta, 0.0, 1.0))


func _shield(delta: float) -> void:
	var regen: float = stats["shield_regen"]
	if since_damage > float(stats["recharge_delay"]):
		shield = minf(shield_max_now(), shield + shield_max * GameData.SHIELD_RECHARGE_RATE * float(stats["recharge"]) * delta)
		if float(stats["hull_regen"]) > 0.0:
			hull = minf(hull_max, hull + hull_max * float(stats["hull_regen"]) * delta)
	elif regen > 0.0 and since_damage > 1.5:
		shield = minf(shield_max_now(), shield + shield_max * regen * delta)
	# v2: robot de reparación (DarkOrbit): con el escudo absorbiendo sólo una parte, el casco se repara solo
	# tras unos segundos sin recibir daño.
	if since_damage > GameData.REPAIR_BOT_DELAY and hull < hull_max:
		hull = minf(hull_max, hull + hull_max * GameData.REPAIR_BOT_RATE * (1.0 + float(stats["repair_bonus"])) * delta)


func _warnings(delta: float) -> void:
	# Voz robótica: casco crítico (se repite mientras siga bajo) y escudos agotados.
	warn_timer = maxf(0.0, warn_timer - delta)
	if hull / hull_max < 0.3 and warn_timer <= 0.0:
		warn_timer = 7.0
		Sfx.voice("low_hull", true)
	if shield <= 1.0 and shield_was_up:
		shield_was_up = false
		if hull / hull_max >= 0.3:
			Sfx.voice("shield_down")
	elif shield > shield_max * 0.5:
		shield_was_up = true


func shield_max_now() -> float:
	# Ancla defensiva y refinado de escudo (Inventario/Refinado) aumentan el escudo máximo.
	return shield_max * (1.35 if buffs.has("anchor") else 1.0) * (1.0 + sector.shield_bonus())


func target_valid() -> bool:
	return target != null and is_instance_valid(target) and target.alive


func volley_interval() -> float:
	var mult := 1.0
	if buffs.has("overcharge"):
		mult = 1.4
	if buffs.has("prismatic"):
		mult = 1.6
	return GameData.VOLLEY_INTERVAL / mult


func _fire(delta: float) -> void:
	if not target_valid():
		target = null
	volley_timer = maxf(0.0, volley_timer - delta)
	firing = target != null and plane_pos.distance_to(target.plane_pos) <= GameData.LASER_RANGE
	if not firing or volley_timer > 0.0 or lasers.is_empty():
		return
	var cost := 0.0
	for l in lasers:
		cost += 1.2 if l["def"]["effect"] == "pull" else 1.0
	if not sector.consume_ammo(cost):
		volley_timer = 0.5
		return
	volley_timer = volley_interval()
	for i in lasers.size():
		_shoot_laser(i, lasers[i])
	if not lasers.is_empty():
		# Como en DarkOrbit, el sonido lo marca la munición; el modelo de láser sólo cambia algo el tono
		# (los más avanzados suenan un poco más graves).
		var li := GameData.LASERS.keys().find(lasers[0]["id"])
		Sfx.play("laser_" + sector.firing_ammo, plane_pos, -2.0, 0.03, 1.06 - 0.012 * maxi(0, li))


func _shoot_laser(i: int, l: Dictionary) -> void:
	var def: Dictionary = l["def"]
	var dmg: float = GameState.laser_volley_damage(def, l["level"])
	dmg *= sector.active_ammo_mult() * float(stats["dmg"])
	if buffs.has("barrage"):
		dmg *= 1.3
	if target is Enemy and (target as Enemy).is_elite:
		dmg *= 1.0 + float(stats["elite_dmg"])
	# M13: maestría del códex (100 bajas de la especie): +2% de daño contra ella.
	if target is Enemy and Prog.has_mastery((target as Enemy).id):
		dmg *= 1.0 + Prog.MASTERY_DMG
	if marked == target and marked_time > 0.0:
		dmg *= 1.03
	# Refinado de láser: cada disparo de cada láser consume una carga con su bonificación.
	dmg *= 1.0 + sector.take_laser_charge()
	l["count"] += 1
	if l["last_target"] != target:
		l["stack"] = 0
		l["last_target"] = target
	var info := {"effect": def["effect"], "color": def["color"]}
	if float(stats["pierce"]) > 0.0:
		info["pierce"] = stats["pierce"]
	if float(stats["shield_break"]) > 0.0:
		info["shield_break"] = stats["shield_break"]
	if randf() < float(stats["crit"]):
		dmg *= 2.0
		info["crit"] = true
	match def["effect"]:
		"cadence":
			if l["count"] % 4 == 0:
				dmg *= 2.0
				info["crit"] = true
		"resonance":
			l["stack"] = mini(l["stack"] + 1, 6)
			dmg *= 1.0 + 0.03 * l["stack"]
		"oblivion":
			if l["count"] % 10 == 0:
				info["explode"] = dmg * 3.0
	# Punto de salida: monturas repartidas a lo largo del casco.
	var n := lasers.size()
	var side := (float(i) - (n - 1) * 0.5) * 10.0
	var origin := plane_pos + Vector2.from_angle(heading) * radius * 0.6 + Vector2.from_angle(heading + PI * 0.5) * side
	var shots: int = def["shots"]
	if def["effect"] == "scatter":
		var base_dir := (target.plane_pos - origin).normalized()
		for s in shots:
			var ang := (float(s) - 2.0) * 0.14
			sector.spawn_player_bolt(origin, null, dmg, info, base_dir.rotated(ang))
	else:
		var dist := origin.distance_to(target.plane_pos)
		for s in shots:
			var off := Vector2.from_angle(heading + PI * 0.5) * (float(s) - (shots - 1) * 0.5) * 9.0
			var shot_dmg := dmg
			# Twin Pulse: peor precisión a distancia (el segundo rayo falla más allá del 60% del alcance).
			if def["effect"] == "twin" and s == 1 and dist > GameData.LASER_RANGE * 0.6:
				shot_dmg = 0.0
			var burst := int(GameData.AMMO[sector.firing_ammo].get("burst", 1))
			if burst <= 1:
				sector.spawn_player_bolt(origin + off, target, shot_dmg, info)
			else:
				# Ráfaga: el daño de la andanada se reparte en varios disparos muy seguidos.
				_burst(i, off, target, shot_dmg / burst, info, burst)
	if def["effect"] == "echo" and randf() < 0.15:
		sector.spawn_player_bolt(origin, target, dmg, info)


const BURST_GAP := 0.075   # segundos entre disparos de una ráfaga (coincide con el sonido de Mk-VI)


func _burst(i: int, off: Vector2, tgt: Entity, dmg: float, info: Dictionary, n: int) -> void:
	_burst_shot(i, off, tgt, dmg, info)
	for k in range(1, n):
		# Temporizador ligado a la nave: si la nave desaparece, la conexión se borra con ella.
		get_tree().create_timer(BURST_GAP * k, false).timeout.connect(_burst_shot.bind(i, off, tgt, dmg, info))


func _burst_shot(i: int, off: Vector2, tgt, dmg: float, info: Dictionary) -> void:
	# Sin tipo: el objetivo puede haber desaparecido entre disparos de la ráfaga.
	if not alive or not is_instance_valid(tgt) or not tgt.alive:
		return
	var side := (float(i) - (lasers.size() - 1) * 0.5) * 10.0
	var origin := plane_pos + Vector2.from_angle(heading) * radius * 0.6 + Vector2.from_angle(heading + PI * 0.5) * side
	sector.spawn_player_bolt(origin + off, tgt, dmg, info)


func try_boost() -> void:
	if boost_cd > 0.0 or energy < 35.0:
		return
	energy -= 35.0
	boost_time = 0.35
	boost_cd = 2.5 * float(stats["boost_cd"])
	if has_trait("vg_overdrive") and not buffs.has("cd_overdrive"):
		buffs["overdrive"] = 2.0
		buffs["cd_overdrive"] = 8.0
	Sfx.play("boost")
	sector.fx_ring(plane_pos, 50.0, Color(0.5, 0.9, 1.0, 0.8))


func try_ability() -> void:
	if ability_cd > 0.0:
		return
	var ab: Dictionary = GameData.ABILITIES[ability_id]
	ability_cd = ab["cd"]
	match ability_id:
		"bulwark":
			shield = minf(shield_max_now(), shield + shield_max * 0.3)
		"magnet", "compressor":
			buffs["magnet"] = ab["dur"]
		"gravity_well":
			sector.gravity_well(plane_pos, 420.0, ab["dur"])
		_:
			buffs[ability_id] = ab["dur"]
	Sfx.play("ability")
	sector.fx_ring(plane_pos, 90.0, UiTheme.ACCENT)
	sector.hud.toast(ab["name"])


func pickup_radius() -> float:
	var drone_bonus := sector.drone.pickup_bonus() if sector.drone else 1.0
	return 110.0 * drone_bonus * (4.0 if buffs.has("magnet") else 1.0)


func take_damage(amount: float) -> void:
	if not alive or invulnerable:
		return
	amount *= 1.0 - float(stats["collision_res"])
	# Blindaje de las naves especiales (reducción proporcional a su precio).
	amount *= 1.0 - float(stats.get("dr", 0.0))
	# SG-Quantum: 10% de reducir el impacto un 35% (CD 5 s).
	if has_trait("sg_quantum") and not buffs.has("cd_quantum") and randf() < 0.1:
		amount *= 0.65
		buffs["cd_quantum"] = 5.0
		sector.fx_ring(plane_pos, radius * 1.3, Color("e0a8ff"))
	sector.stat_damage_taken += amount
	sector.dmg_by[sector.cur_src] = float(sector.dmg_by.get(sector.cur_src, 0.0)) + amount
	sector.cur_src = "?"
	since_damage = 0.0
	# v2 (DarkOrbit): el escudo absorbe sólo su porcentaje de cada impacto; el resto va siempre al casco.
	var s := minf(shield, amount * float(stats.get("absorb", 1.0)))
	shield -= s
	var rest := amount - s
	if s > 0.0 and shield <= 0.0 and has_trait("sg_pulse") and not buffs.has("cd_pulse"):
		_shield_pulse()
	if rest > 0.0:
		hull -= rest
		sector.hud.flash_damage()
		Sfx.play("hit_hull", null, -3.0)
	else:
		Sfx.play("hit_shield", null, -6.0)
	if hull > 0.0 and hull < hull_max * 0.25 and has_trait("vg_horizon") and not buffs.has("cd_horizon"):
		buffs["horizon"] = 4.0
		buffs["cd_horizon"] = 25.0
	if hull <= 0.0:
		hull = 0.0
		alive = false
		visible = false   # la nave desaparece: sólo queda la explosión
		sector.ship_explosion(plane_pos, radius * 1.6)
		died.emit()


func repair(frac: float) -> void:
	hull = minf(hull_max, hull + hull_max * frac * (1.0 + float(stats["repair_bonus"])))


func _draw() -> void:
	var col := Color("b8c8e0")
	if invulnerable:
		col.a = 0.4
	var pts: Array = Shapes.PLAYER.get(ship_class, Shapes.PLAYER["caza"])
	# Llama del motor
	var moving := velocity.length() > 20.0
	if moving:
		var flick := 0.8 + 0.2 * sin(thrust_anim * 40.0)
		var boost := boost_time > 0.0 or buffs.has("afterburner")
		var move_ang := velocity.angle()
		draw_set_transform_matrix(Iso.shape_matrix(move_ang, height, radius))
		var fl := (1.6 if boost else 1.1) * flick
		draw_colored_polygon(PackedVector2Array([Vector2(-0.7, 0.18), Vector2(-0.7 - fl * 0.6, 0), Vector2(-0.7, -0.18)]), Color(0.4, 0.9, 1.0, 0.8))
		draw_set_transform_matrix(Transform2D.IDENTITY)
	var tex := SpriteLib.get_tex("ships", ship_id)
	if tex == null:
		tex = SpriteLib.get_tex("ships", ship_class)
	if tex:
		SpriteLib.draw_dir(self, "ships", ship_id, tex, radius, heading, height, Color(1, 1, 1, col.a))
	else:
		Shapes.draw_hull(self, pts, radius, heading, height, col.darkened(0.25), col, Color("4affff"))
	# Burbuja de escudo
	if shield > 1.0:
		var a := 0.08 + 0.25 * clampf(1.0 - since_damage * 2.0, 0.0, 1.0)
		draw_ring(radius * 1.25, Color(0.3, 0.8, 1.0, a + 0.1), 2.0, height)
	if buffs.has("anchor"):
		draw_ring(radius * 1.5, Color(0.4, 0.8, 1.0, 0.7), 3.0, height)


# --- Rasgos de generadores (M8) ----------------------------------------------------------
func has_trait(gen_id: String) -> bool:
	return stats.get("traits", []).has(gen_id)


## SG-Pulse: al romperse el escudo, onda que empuja a los enemigos cercanos (CD 30 s).
func _shield_pulse() -> void:
	buffs["cd_pulse"] = 30.0
	sector.fx_ring(plane_pos, 300.0, Color("3aa0ff"))
	Sfx.play("e_pulse", null, -4.0)
	for e in sector.enemies:
		if e.alive and not e.is_nest and e.plane_pos.distance_to(plane_pos) < 300.0:
			e.pull_vel = (e.plane_pos - plane_pos).normalized() * 420.0


## Ralentización enemiga: SG-Null acorta un 8% y VG-Phase tiene 5% de ignorarla.
func apply_slow(t: float) -> void:
	if has_trait("vg_phase") and randf() < 0.05:
		return
	if has_trait("sg_null"):
		t *= 0.92
	buffs["slowed"] = maxf(float(buffs.get("slowed", 0.0)), t)


## SG-Reflect: 3% de devolver un proyectil ligero.
func try_reflect(dmg_amount: float) -> bool:
	return has_trait("sg_reflect") and dmg_amount < hull_max * 0.08 and randf() < 0.03
