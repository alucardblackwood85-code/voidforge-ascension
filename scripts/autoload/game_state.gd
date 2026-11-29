extends Node
## Perfil persistente del jugador: monedas, inventario, loadouts, experiencia y progreso.
## Prototipo: guardado local en user://. El GDD exige servidor autoritativo en producción (20.2).

signal changed
signal leveled_up(level: int)

const SAVE_PATH := "user://voidforge_save.json"
const PLAYTEST_SAVE_PATH := "user://voidforge_playtest.json"   # el playtest nunca toca la partida real
## Modo pruebas (?dev=1 en la web o -- --dev en escritorio): todo desbloqueado y recursos infinitos,
## en un guardado aparte que nunca toca la partida real. Quitar o desactivar antes de la versión de salida.
const DEV_SAVE_PATH := "user://voidforge_dev.json"
const DEV_AMOUNT := 999_999_999
var dev_mode := false
var save_path := SAVE_PATH
const SAVE_VERSION := 2
const HOTBAR_SIZE := 10

var data: Dictionary = {}
## Parámetros de la siguiente incursión elegidos en el mapa estelar.
var pending_sector: Dictionary = {}
## Resultado de la última incursión, para mostrarlo en el inicio.
var last_result: Dictionary = {}


func _ready() -> void:
	if OS.get_cmdline_user_args().has("--playtest"):
		save_path = PLAYTEST_SAVE_PATH.replace(".json", "_%d.json" % OS.get_process_id())
	elif _dev_requested():
		dev_mode = true
		save_path = DEV_SAVE_PATH
	load_game()
	if dev_mode:
		apply_dev_profile()
		_add_dev_banner()


func _dev_requested() -> bool:
	if OS.get_cmdline_user_args().has("--dev"):
		return true
	if OS.has_feature("web"):
		var q = JavaScriptBridge.eval("new URLSearchParams(window.location.search).get('dev') || ''", true)
		return str(q) in ["1", "true", "si", "on"]
	return false


## Perfil de pruebas: todas las naves, el pet y los módulos desbloqueados, todos los mapas abiertos,
## nivel máximo, un ejemplar de cada láser, generador y láser de pet, y recursos sin fin (pay no descuenta).
func apply_dev_profile() -> void:
	for k in ["credits", "nexo", "seals"]:
		data[k] = DEV_AMOUNT
	for id in GameData.MATERIALS.keys():
		data["materials"][id] = 999_999
	for id in GameData.AMMO.keys():
		data["ammo"][id] = 9_999_999
	for id in GameData.MISSILES.keys():
		data["missiles"][id] = 99_999
	for id in GameData.ITEMS.keys():
		data["items"][id] = 9_999
	for id in GameData.SHIPS.keys():
		if not data["ships"].has(id):
			data["ships"].append(id)
		ensure_loadout(id)
	for k in data["unlocks"].keys():
		data["unlocks"][k] = true
	data["unlocks"]["pet"] = true
	data["unlocks"]["modules"] = true
	data["xp"] = maxi(int(data["xp"]), GameData.xp_for_level(GameData.MAX_LEVEL))
	data["pet"]["xp"] = maxi(int(data["pet"]["xp"]), GameData.pet_xp_for_level(GameData.PET_MAX_LEVEL))
	data["sector_max"] = 99
	data["asc_max"] = GameData.ASC_MAX
	data["tutorial_done"] = true
	var owned := {}
	for list_key in ["lasers", "gens", "drone_lasers"]:
		for it in data[list_key]:
			owned[list_key + ":" + str(it["id"])] = true
	for id in GameData.LASERS.keys():
		if not owned.has("lasers:" + id):
			add_laser(id)
	for id in GameData.GENERATORS.keys():
		if not owned.has("gens:" + id):
			add_generator(id)
	for id in GameData.DRONE_LASERS.keys():
		if not owned.has("drone_lasers:" + id):
			add_drone_laser(id)
	rank_claimed_silent()
	save_game()
	changed.emit()


## En modo pruebas no se reparten de golpe las 21 recompensas de rango (llenarían el inicio de avisos).
func rank_claimed_silent() -> void:
	data["rank_claimed"] = maxi(int(data["rank_claimed"]), level())
	data["rank_log"] = []


func _add_dev_banner() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 128
	var lbl := Label.new()
	lbl.text = "MODO PRUEBAS · todo desbloqueado · recursos infinitos"
	lbl.add_theme_font_size_override("font_size", 13)
	lbl.add_theme_color_override("font_color", Color(1.0, 0.85, 0.3, 0.9))
	lbl.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	lbl.add_theme_constant_override("outline_size", 4)
	lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lbl.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	lbl.position.y -= 6
	layer.add_child(lbl)
	add_child(layer)


func new_profile() -> Dictionary:
	data = {
		"version": SAVE_VERSION,
		"next_uid": 1,
		"credits": 15000,   # v2: para un L-01 y un SG-Aegis I
		"nexo": 0,
		"seals": 0,
		"xp": 0,
		"materials": {"ferrita": 40, "plata": 30, "nanoespuma": 12, "resina_plasma": 8},
		"ammo": {"mk1": 4000, "mk2": 300},
		"missiles": {"r1": 60},
		"items": {"repair": 3, "boost": 2, "mine": 0, "shield_cell": 0},
		"ships": ["kestrel_a1"],
		"current_ship": "kestrel_a1",
		"lasers": [],
		"gens": [],
		"modules": [],
		"drone_lasers": [],
		"drone": {"role": "asalto", "lasers": [-1, -1, -1, -1, -1], "gens": [-1, -1, -1]},
		"pet": {"xp": 0},
		"perma": {"dmg": 0.0, "hull": 0.0, "shield": 0.0},
		"rank_claimed": 1,
		"rank_log": [],
		"unlocks": {"modules": false, "pet": false},
		"loadouts": {},
		"sector_max": 1,
		"asc_max": 0,
		"sector_cleared": [],
		"kills_by": {},
		"pity": {"since_relic": 0, "since_exotic": 0, "opened": 0},
		"stats": {"kills": 0, "runs": 0, "deaths": 0, "extractions": 0, "time": 0, "credits_earned": 0, "boxes": 0},
		"settings": {"auto_fire_touch": true, "audio": default_audio(), "missile_mode": "elite"},
	}
	# La Kestrel inicial sale con todos sus slots de láser llenos.
	var n_lasers := int(GameData.SHIPS["kestrel_a1"]["lasers"])
	for i in n_lasers:
		add_laser("l01")
	add_generator("sg_aegis1")
	add_generator("vg_thrust1")
	var dl := add_drone_laser("pet_pulse")
	data["drone"]["lasers"][0] = dl["uid"]
	var lo := ensure_loadout("kestrel_a1")
	for i in n_lasers:
		lo["lasers"][i] = data["lasers"][i]["uid"]
	lo["gens"][0] = data["gens"][0]["uid"]
	lo["gens"][1] = data["gens"][1]["uid"]
	lo["hotbar"] = default_hotbar()
	Prog.ensure()
	return data


func default_audio() -> Dictionary:
	return {"master": 0.8, "music": 0.55, "sfx": 0.8, "lasers": 0.6, "voice": 0.9}


func default_hotbar() -> Array:
	var hb: Array = []
	hb.resize(HOTBAR_SIZE)
	hb[0] = {"type": "ammo", "id": "mk1"}
	hb[1] = {"type": "ammo", "id": "mk2"}
	hb[2] = {"type": "item", "id": "repair"}
	hb[3] = {"type": "item", "id": "boost"}
	hb[4] = {"type": "missile", "id": "r1"}
	return hb


# --- Guardado ----------------------------------------------------------------
func save_game() -> void:
	var f := FileAccess.open(save_path, FileAccess.WRITE)
	if f == null:
		push_warning("No se pudo guardar: %s" % FileAccess.get_open_error())
		return
	f.store_string(JSON.stringify(data))


func load_game() -> void:
	if not FileAccess.file_exists(save_path):
		new_profile()
		save_game()
		return
	var f := FileAccess.open(save_path, FileAccess.READ)
	var parsed = JSON.parse_string(f.get_as_text()) if f else null
	if typeof(parsed) != TYPE_DICTIONARY:
		new_profile()
		save_game()
		return
	data = parsed
	_migrate()
	_fix_json_types()
	claim_rank_rewards()
	Prog.ensure()
	save_game()


## Actualiza perfiles antiguos añadiendo los campos nuevos sin perder el progreso.
func _migrate() -> void:
	var defaults := {
		"xp": 0, "modules": [], "drone_lasers": [], "kills_by": {}, "asc_max": 0, "records": {},
		"tutorial_done": int(data.get("stats", {}).get("runs", 0)) >= 1,
		"pet": {"xp": 0}, "perma": {"dmg": 0.0, "hull": 0.0, "shield": 0.0}, "rank_claimed": 1, "rank_log": [],
		"unlocks": {"modules": int(data.get("xp", 0)) >= GameData.xp_for_level(5), "pet": int(data.get("stats", {}).get("runs", 0)) >= 2},
		"pity": {"since_relic": 0, "since_exotic": 0, "opened": 0},
		"drone": {"role": data.get("drone_role", "asalto"), "lasers": [-1, -1]},
	}
	for k in defaults.keys():
		if not data.has(k):
			data[k] = defaults[k]
	for k in ["time", "credits_earned", "boxes"]:
		if not data["stats"].has(k):
			data["stats"][k] = 0
	if not data["settings"].has("audio"):
		data["settings"]["audio"] = default_audio()
	data["settings"].erase("wasd")
	while data["drone"]["lasers"].size() < GameData.PET_MAX_LASERS:
		data["drone"]["lasers"].append(-1)
	if not data.has("missiles"):
		data["missiles"] = {"r1": 60}
		# Partidas anteriores a los misiles: R-1 en la tecla 5 si está libre.
		for lo in data["loadouts"].values():
			var hb: Array = lo.get("hotbar", [])
			if hb.size() > 4 and hb[4] == null:
				hb[4] = {"type": "missile", "id": "r1"}
	if not data.has("ascent"):
		data["ascent"] = {"points": 0, "alloc": {}}
	if not data["drone"].has("gens"):
		data["drone"]["gens"] = [-1, -1, -1]
	if data["drone_lasers"].is_empty():
		var dl := add_drone_laser("pet_pulse")
		data["drone"]["lasers"][0] = dl["uid"]
	for ship_id in data["loadouts"].keys():
		var lo: Dictionary = data["loadouts"][ship_id]
		if not lo.has("mods"):
			var mods: Array = []
			mods.resize(int(GameData.SHIPS[ship_id]["mods"]))
			mods.fill(-1)
			lo["mods"] = mods
	# Las naves ganaron un 75% de ranuras de láser: una sola vez, llena las vacías de la nave actual con L-01.
	if not data.get("laser_fill_v2", false):
		data["laser_fill_v2"] = true
		var cur_lo := ensure_loadout(data["current_ship"])
		for i in cur_lo["lasers"].size():
			if int(cur_lo["lasers"][i]) < 0:
				cur_lo["lasers"][i] = int(add_laser("l01")["uid"])
	data["version"] = SAVE_VERSION


## JSON convierte enteros en float; los normalizamos.
func _fix_json_types() -> void:
	data["rank_claimed"] = int(data.get("rank_claimed", 1))
	data["pet"]["xp"] = int(data["pet"].get("xp", 0))
	for k in ["next_uid", "credits", "nexo", "seals", "sector_max", "xp", "asc_max"]:
		data[k] = int(data[k])
	for dict_key in ["materials", "ammo", "items", "stats", "kills_by", "pity"]:
		var d: Dictionary = data[dict_key]
		for k in d.keys():
			d[k] = int(d[k])
	for list_key in ["lasers", "gens", "drone_lasers"]:
		for it in data[list_key]:
			it["uid"] = int(it["uid"])
			it["level"] = int(it.get("level", 0))
	for m in data["modules"]:
		m["uid"] = int(m["uid"])
		m["rarity"] = int(m["rarity"])
	for lo in data["loadouts"].values():
		for list_key in ["lasers", "gens", "mods"]:
			var arr: Array = lo[list_key]
			for i in arr.size():
				arr[i] = int(arr[i])
	var dls: Array = data["drone"]["lasers"]
	for i in dls.size():
		dls[i] = int(dls[i])
	var cleared: Array = data["sector_cleared"]
	for i in cleared.size():
		cleared[i] = int(cleared[i])


func reset_profile() -> void:
	var audio: Dictionary = data["settings"]["audio"]
	new_profile()
	data["settings"]["audio"] = audio
	save_game()
	changed.emit()


# --- Recursos ------------------------------------------------------------------
func get_amount(id: String) -> int:
	match id:
		"credits", "nexo", "seals":
			return int(data[id])
	return int(data["materials"].get(id, 0))


func add_amount(id: String, qty: int) -> void:
	match id:
		"credits", "nexo", "seals":
			data[id] = int(data[id]) + qty
		_:
			data["materials"][id] = int(data["materials"].get(id, 0)) + qty


func can_afford(cost: Dictionary, times: int = 1) -> bool:
	if dev_mode:
		return true
	for k in cost.keys():
		if get_amount(k) < int(cost[k]) * times:
			return false
	return true


func pay(cost: Dictionary, times: int = 1) -> bool:
	if not can_afford(cost, times):
		return false
	if dev_mode:
		return true   # recursos infinitos
	for k in cost.keys():
		add_amount(k, -int(cost[k]) * times)
	return true


func add_loot(loot: Dictionary) -> void:
	for k in loot.keys():
		add_amount(k, int(loot[k]))


# --- Experiencia y rango ----------------------------------------------------------
func level() -> int:
	return GameData.level_from_xp(int(data["xp"]))


func rank_name(lvl: int = -1) -> String:
	if lvl < 0:
		lvl = level()
	return GameData.RANKS[clampi(lvl, 1, GameData.MAX_LEVEL) - 1]


## Suma experiencia (y el 25% al pet) y entrega las recompensas de cada rango alcanzado (M3).
## Devuelve cuántos niveles se ganaron.
func add_xp(amount: int) -> int:
	var before := level()
	data["xp"] = int(data["xp"]) + amount
	data["pet"]["xp"] = int(data["pet"]["xp"]) + int(amount * GameData.PET_XP_SHARE * (1.0 + ascent_bonus("pet")))
	var after := level()
	claim_rank_rewards()
	if after > before:
		leveled_up.emit(after)
	return after - before


func pet_level() -> int:
	return GameData.pet_level_from_xp(int(data["pet"]["xp"]))


## Entrega las recompensas pendientes hasta el rango actual y las anota en rank_log para mostrarlas.
func claim_rank_rewards() -> void:
	var lvl := level()
	while int(data["rank_claimed"]) < lvl:
		var r_lvl := int(data["rank_claimed"]) + 1
		data["rank_claimed"] = r_lvl
		var texts: Array = []
		for r in GameData.RANK_REWARDS.get(r_lvl, []):
			texts.append(_grant(r))
		data["rank_log"].append({"level": r_lvl, "rewards": texts})


func _grant(r: Dictionary) -> String:
	match r["kind"]:
		"nexo", "credits":
			add_amount(r["kind"], int(r["amount"]))
		"item":
			data["items"][r["id"]] = int(data["items"].get(r["id"], 0)) + int(r["amount"])
		"ammo":
			data["ammo"][r["id"]] = int(data["ammo"].get(r["id"], 0)) + int(r["amount"])
		"module":
			data["modules"].append(roll_module(int(r["rarity"])))
		"perma":
			data["perma"][r["stat"]] = float(data["perma"].get(r["stat"], 0.0)) + float(r["amount"])
		"ship":
			if data["ships"].has(r["id"]):
				add_amount("nexo", 200)
				return GameData.reward_text(r) + " (ya la tenías: +200 Nexo)"
			data["ships"].append(r["id"])
			ensure_loadout(r["id"])
		"unlock":
			data["unlocks"][r["id"]] = true
	return GameData.reward_text(r)


# --- Inventario de componentes ---------------------------------------------------
func _uid() -> int:
	var u: int = data["next_uid"]
	data["next_uid"] = u + 1
	return u


func add_laser(id: String) -> Dictionary:
	var it := {"uid": _uid(), "id": id, "level": 0}
	data["lasers"].append(it)
	return it


func add_generator(id: String) -> Dictionary:
	var it := {"uid": _uid(), "id": id, "level": 0}
	data["gens"].append(it)
	return it


func add_drone_laser(id: String) -> Dictionary:
	var it := {"uid": _uid(), "id": id, "level": 0}
	data["drone_lasers"].append(it)
	return it


func find_item(list_key: String, uid: int) -> Dictionary:
	for it in data[list_key]:
		if int(it["uid"]) == uid:
			return it
	return {}


## Devuelve el id de nave donde está equipado el objeto, o "".
func equipped_on(list_key: String, uid: int) -> String:
	if list_key == "drone_lasers":
		return "drone" if data["drone"]["lasers"].has(uid) else ""
	if list_key == "gens" and data["drone"]["gens"].has(uid):
		return "drone"
	for ship_id in data["loadouts"].keys():
		if data["loadouts"][ship_id][list_key].has(uid):
			return ship_id
	return ""


func ensure_loadout(ship_id: String) -> Dictionary:
	var ship: Dictionary = GameData.SHIPS[ship_id]
	if not data["loadouts"].has(ship_id):
		var mk := func(n: int) -> Array:
			var a: Array = []
			a.resize(n)
			a.fill(-1)
			return a
		data["loadouts"][ship_id] = {"lasers": mk.call(int(ship["lasers"])), "gens": mk.call(GameData.gen_slots_total(ship_id)), "mods": mk.call(int(ship["mods"])), "hotbar": default_hotbar()}
	var lo: Dictionary = data["loadouts"][ship_id]
	# Partidas antiguas: añade los láseres extra (+75%) y los espacios de escudo de las naves pesadas.
	while lo["lasers"].size() < int(ship["lasers"]):
		lo["lasers"].append(-1)
	while lo["gens"].size() < GameData.gen_slots_total(ship_id):
		lo["gens"].append(-1)
	var hb: Array = lo["hotbar"]
	if hb.size() != HOTBAR_SIZE:
		hb.resize(HOTBAR_SIZE)
	return lo


func current_loadout() -> Dictionary:
	return ensure_loadout(data["current_ship"])


## Equipa (o desequipa con uid = -1) en un slot; si el objeto estaba en otra nave/slot lo libera.
## Módulos: una nave nunca puede llevar dos del mismo color (9) — el anterior se desequipa.
func equip(list_key: String, slot: int, uid: int, ship_id: String = "") -> void:
	if list_key == "mods" and uid >= 0 and not data["unlocks"].get("modules", false):
		return
	if ship_id == "":
		ship_id = data["current_ship"]
	if list_key in ["drone_lasers", "drone_gens"]:
		# Ranuras del pet: sólo las abiertas por su forma; sus generadores, sólo de escudo.
		var open := GameData.pet_laser_slots(pet_level()) if list_key == "drone_lasers" else GameData.pet_gen_slots(pet_level())
		if uid >= 0 and slot >= open:
			return
		if list_key == "drone_gens" and uid >= 0 and GameData.GENERATORS[find_item("gens", uid).get("id", "")]["type"] != "shield":
			return
		var arr: Array = data["drone"]["lasers" if list_key == "drone_lasers" else "gens"]
		if uid >= 0:
			var idx := arr.find(uid)
			if idx >= 0:
				arr[idx] = -1
			if list_key == "drone_gens":
				for other in data["loadouts"].values():
					var oi: int = other["gens"].find(uid)
					if oi >= 0:
						other["gens"][oi] = -1
		arr[slot] = uid
		save_game()
		changed.emit()
		return
	var lo := ensure_loadout(ship_id)
	# Espacios extra de las naves pesadas: sólo generadores de escudo.
	if list_key == "gens" and uid >= 0 and slot >= int(GameData.SHIPS[ship_id]["gens"]):
		if GameData.GENERATORS[find_item("gens", uid).get("id", "")]["type"] != "shield":
			return
	if uid >= 0:
		for other in data["loadouts"].values():
			var arr: Array = other[list_key]
			var idx := arr.find(uid)
			if idx >= 0:
				arr[idx] = -1
		if list_key == "gens":
			var pi: int = data["drone"]["gens"].find(uid)
			if pi >= 0:
				data["drone"]["gens"][pi] = -1
		if list_key == "mods":
			var fam: String = find_item("modules", uid).get("family", "")
			var mods: Array = lo["mods"]
			for i in mods.size():
				if i != slot and int(mods[i]) >= 0 and find_item("modules", int(mods[i])).get("family", "") == fam:
					mods[i] = -1
	lo[list_key][slot] = uid
	save_game()
	changed.emit()


## Primer slot libre compatible (para equipar con doble clic).
func first_free_slot(list_key: String, ship_id: String = "", uid: int = -1) -> int:
	if list_key in ["drone_lasers", "drone_gens"]:
		var arr: Array = data["drone"]["lasers" if list_key == "drone_lasers" else "gens"]
		var open := GameData.pet_laser_slots(pet_level()) if list_key == "drone_lasers" else GameData.pet_gen_slots(pet_level())
		if list_key == "drone_gens" and uid >= 0 and GameData.GENERATORS[find_item("gens", uid).get("id", "")]["type"] != "shield":
			return -1
		var idx := arr.find(-1)
		return idx if idx >= 0 and idx < open else -1
	if ship_id == "":
		ship_id = data["current_ship"]
	var arr: Array = ensure_loadout(ship_id)[list_key]
	# Un generador de velocidad no cabe en los espacios de escudo de las naves pesadas.
	if list_key == "gens" and uid >= 0 and GameData.GENERATORS[find_item("gens", uid).get("id", "sg_aegis1")]["type"] != "shield":
		var idx := arr.find(-1)
		return idx if idx >= 0 and idx < int(GameData.SHIPS[ship_id]["gens"]) else -1
	return arr.find(-1)


func set_hotbar(slot: int, entry) -> void:
	current_loadout()["hotbar"][slot] = entry
	save_game()
	changed.emit()


func select_ship(ship_id: String) -> void:
	if data["ships"].has(ship_id):
		data["current_ship"] = ship_id
		ensure_loadout(ship_id)
		save_game()
		changed.emit()


func set_drone_role(role: String) -> void:
	data["drone"]["role"] = role
	save_game()
	changed.emit()


# --- Puntos de ascenso ---------------------------------------------------------------------------
func _ascent() -> Dictionary:
	if not data.has("ascent"):
		data["ascent"] = {"points": 0, "alloc": {}}
	return data["ascent"]


## Precio en Nexo del siguiente punto (cada uno algo más caro que el anterior).
func ascent_point_cost() -> int:
	return GameData.ASCENT_COST_BASE + GameData.ASCENT_COST_STEP * int(_ascent()["points"])


func ascent_total_points() -> int:
	return GameData.ASCENT_SKILLS.size() * GameData.ASCENT_MAX


func ascent_level(skill: String) -> int:
	return int(_ascent()["alloc"].get(skill, 0))


func ascent_free() -> int:
	var used := 0
	for k in _ascent()["alloc"].keys():
		used += int(_ascent()["alloc"][k])
	return int(_ascent()["points"]) - used


func buy_ascent_point() -> bool:
	if int(_ascent()["points"]) >= ascent_total_points() or not pay({"nexo": ascent_point_cost()}):
		return false
	_ascent()["points"] = int(_ascent()["points"]) + 1
	save_game()
	changed.emit()
	return true


func ascent_add(skill: String) -> bool:
	if ascent_free() <= 0 or ascent_level(skill) >= GameData.ASCENT_MAX:
		return false
	_ascent()["alloc"][skill] = ascent_level(skill) + 1
	save_game()
	changed.emit()
	return true


## Devuelve todos los puntos repartidos a la reserva (cuesta ASCENT_RESET Nexo).
func ascent_reset() -> bool:
	if ascent_free() == int(_ascent()["points"]) or not pay({"nexo": GameData.ASCENT_RESET}):
		return false
	_ascent()["alloc"] = {}
	save_game()
	changed.emit()
	return true


## Bonificación total (fracción) de una mejora de ascenso: 0.06 = +6%.
func ascent_bonus(skill: String) -> float:
	var def: Dictionary = GameData.ASCENT_SKILLS.get(skill, {})
	if def.is_empty():
		return 0.0
	return float(def["per"]) * ascent_level(skill)


# --- Tienda (créditos/Nexo) y fabricación (materiales) ------------------------------------
## kind: ship | laser | gen | drone_laser | ammo (lote de 100) | item | missile (lote de 10) | pet
## Receta de crafteo (créditos + materiales). Naves y armas no piden Nexo al fabricarse; sólo las
## cajas Anómalas y las mejoras 13-16 lo usan (GDD 14).
func recipe_of(kind: String, id: String) -> Dictionary:
	var r := _raw_recipe(kind, id)
	if kind in ["ship", "laser", "gen", "drone_laser"] and r.has("nexo"):
		r = r.duplicate()
		r.erase("nexo")
	return r


func _raw_recipe(kind: String, id: String) -> Dictionary:
	match kind:
		"ship":
			# M1: precio escalado por clase (caza x1 … batalla x8, especiales x10).
			var m := GameData.ship_price_mult(id)
			var c := {}
			for k in GameData.SHIPS[id]["cost"].keys():
				var v = GameData.SHIPS[id]["cost"][k]
				c[k] = int(round(float(v) * (1.0 if k == "nexo" else m)))
			return c
		"laser":
			return GameData.LASERS[id]["cost"]
		"gen":
			return GameData.GENERATORS[id]["cost"]
		"drone_laser":
			return GameData.DRONE_LASERS[id]["cost"]
		"ammo":
			return GameData.AMMO[id]["recipe"]
		"item":
			return GameData.ITEMS[id]["recipe"]
		"box":
			return GameData.MODULE_BOXES[id]["recipe"]
		"pet":
			return GameData.PET_RECIPE
		"missile":
			return GameData.MISSILES[id]["recipe"]
	return {}


func price_of(kind: String, id: String, currency: String = "credits") -> Dictionary:
	var raw := _raw_recipe(kind, id)
	return GameData.nexo_price(raw) if currency == "nexo" else GameData.shop_price(raw)


## La munición Mk-V/VI y las cajas de módulos sólo se fabrican (GDD 18.1 y 14.2).
## v2: la munición x4-x6 y los misiles de gama alta (RT-4, R-5, R-6) sólo se fabrican con materiales
## farmeados; la tienda los vende únicamente con Cristales Nexo, como atajo.
const NEXO_ONLY := {"ammo": ["mk4", "mk5", "mk6"], "missile": ["rt4", "r5", "r6"]}


func nexo_only(kind: String, id: String) -> bool:
	return id in NEXO_ONLY.get(kind, [])


func in_shop(kind: String, id: String) -> bool:
	if kind == "ammo":
		return true
	if kind == "box":
		return false
	if kind == "ship":
		return id != "kestrel_a1"
	return true


func buy(kind: String, id: String, qty: int = 1, currency: String = "credits") -> bool:
	if not in_shop(kind, id) or (currency == "credits" and nexo_only(kind, id)):
		return false
	return _acquire(kind, id, qty, price_of(kind, id, currency))


func craft(kind: String, id: String, qty: int = 1) -> bool:
	return _acquire(kind, id, qty, recipe_of(kind, id))


func _acquire(kind: String, id: String, qty: int, cost: Dictionary) -> bool:
	if kind == "ship" and data["ships"].has(id):
		return false
	if kind == "pet" and data["unlocks"].get("pet", false):
		return false
	if not pay(cost, qty):
		return false
	for i in qty:
		match kind:
			"ship":
				data["ships"].append(id)
				ensure_loadout(id)
			"laser":
				add_laser(id)
			"gen":
				add_generator(id)
			"drone_laser":
				add_drone_laser(id)
			"ammo":
				data["ammo"][id] = int(data["ammo"].get(id, 0)) + 100
			"item":
				data["items"][id] = int(data["items"].get(id, 0)) + 1
			"missile":
				data["missiles"][id] = int(data["missiles"].get(id, 0)) + GameData.MISSILE_LOT
			"pet":
				data["unlocks"]["pet"] = true
				if int(data["drone"]["lasers"][0]) < 0 and not data["drone_lasers"].is_empty():
					data["drone"]["lasers"][0] = int(data["drone_lasers"][0]["uid"])
				data["news"] = data.get("news", []) + ["¡Nuevo! Tu pet se une al escuadrón: equípalo en Equipamiento → Pet."]
	save_game()
	changed.emit()
	return true


func item_base_credits(list_key: String, id: String) -> int:
	var table: Dictionary = GameData.LASERS if list_key == "lasers" else GameData.GENERATORS
	return GameData.upgrade_base(int(table[id]["cost"].get("credits", 10000)))


func upgrade_item(list_key: String, uid: int) -> bool:
	var it := find_item(list_key, uid)
	if it.is_empty() or int(it["level"]) >= GameData.max_item_level(list_key):
		return false
	var cost := GameData.upgrade_cost(int(it["level"]), item_base_credits(list_key, it["id"]))
	if not pay(cost):
		return false
	it["level"] = int(it["level"]) + 1
	save_game()
	changed.emit()
	return true


# --- Módulos y cajas con protección de mala suerte (9.2) -------------------------------------
func open_box(box_id: String) -> Dictionary:
	var box: Dictionary = GameData.MODULE_BOXES[box_id]
	if not pay(box["recipe"]):
		return {}
	var w: Array = box["weights"].duplicate()
	var pity: Dictionary = data["pity"]
	if int(pity["since_exotic"]) >= GameData.PITY_EXOTIC:
		w[4] += 0.05 * (int(pity["since_exotic"]) - GameData.PITY_EXOTIC + 1)
	var rarity := 0
	if int(pity["since_relic"]) + 1 >= GameData.PITY_RELIC:
		rarity = 4 if randf() * (w[3] + w[4]) < w[4] else 3
	else:
		var total := 0.0
		for x in w:
			total += x
		var roll := randf() * total
		for i in w.size():
			roll -= w[i]
			if roll <= 0.0:
				rarity = i
				break
	# La primera caja siempre da un módulo Raro: útil pero no perfecto (GDD 21.1).
	if int(pity["opened"]) == 0:
		rarity = 1
	pity["since_relic"] = 0 if rarity >= 3 else int(pity["since_relic"]) + 1
	pity["since_exotic"] = 0 if rarity == 4 else int(pity["since_exotic"]) + 1
	pity["opened"] = int(pity["opened"]) + 1
	data["stats"]["boxes"] = int(data["stats"]["boxes"]) + 1
	var m := roll_module(rarity)
	data["modules"].append(m)
	save_game()
	changed.emit()
	return m


func roll_module(rarity: int, family: String = "") -> Dictionary:
	if family == "":
		family = GameData.MODULE_FAMILIES.keys()[randi() % 4]
	var fam: Dictionary = GameData.MODULE_FAMILIES[family]
	var band: Array = GameData.MODULE_BANDS[fam["stat"]][rarity]
	var main := randi_range(int(band[0]), int(band[1]))
	var lines_range: Array = GameData.MODULE_LINES[rarity]
	var n_subs := randi_range(int(lines_range[0]), int(lines_range[1])) - 1
	var subs: Array = fam["subs"].duplicate()
	subs.shuffle()
	var lines: Array = []
	for i in n_subs:
		lines.append({"stat": subs[i], "value": snappedf(randf_range(1.0, 3.0) * (rarity + 1), 0.1)})
	return {"uid": _uid(), "family": family, "rarity": rarity, "main": main, "lines": lines}


func module_label(m: Dictionary) -> String:
	var fam: Dictionary = GameData.MODULE_FAMILIES[m["family"]]
	return "%s +%d%% %s" % [GameData.ITEM_RARITY_NAMES[GameData.MODULE_RARITIES[int(m["rarity"])]], int(m["main"]), fam["name"]]


# --- Estadísticas calculadas -----------------------------------------------------------
## Estadísticas finales de una nave con su loadout (base, bonos y total por separado: 17.2).
func ship_stats(ship_id: String = "") -> Dictionary:
	if ship_id == "":
		ship_id = data["current_ship"]
	var ship: Dictionary = GameData.SHIPS[ship_id]
	var lo := ensure_loadout(ship_id)
	var bonus := {"hull": 0.0, "shield": 0.0, "speed": 0.0, "dmg": 0.0, "recharge": 0.0, "shield_regen": 0.0, "boost_cd": 0.0,
		"accel": 0.0, "turn": 0.0, "crit": 0.0, "elite_dmg": 0.0, "hull_regen": 0.0, "recharge_delay": 0.0,
		"repair_bonus": 0.0, "collision_res": 0.0, "shield_break": 0.0, "pierce": 0.0}
	var traits: Array = []
	# v2 (DarkOrbit): el escudo es la suma de los puntos de los generadores de escudo y la absorción, su media.
	var shield_pts := 0.0
	var absorb_sum := 0.0
	var absorb_n := 0
	for uid in lo["gens"]:
		if int(uid) < 0:
			continue
		var it := find_item("gens", int(uid))
		if it.is_empty():
			continue
		var g: Dictionary = GameData.GENERATORS[it["id"]]
		if not traits.has(it["id"]):
			traits.append(it["id"])
		var mult := GameData.component_mult(int(it["level"]))
		if g["type"] == "shield":
			shield_pts += float(g.get("shield_pts", 0)) * mult
			absorb_sum += float(g.get("absorb", 0.0))
			absorb_n += 1
		for k in g["stats"].keys():
			var v: float = g["stats"][k]
			# Las penalizaciones no escalan con el nivel; sólo los beneficios.
			bonus[k] = float(bonus.get(k, 0.0)) + (v * mult if v > 0.0 else v)
	if data["unlocks"].get("pet", false):
		var pet_gens: Array = data["drone"]["gens"]
		for i in mini(pet_gens.size(), GameData.pet_gen_slots(pet_level())):
			var pit := find_item("gens", int(pet_gens[i])) if int(pet_gens[i]) >= 0 else {}
			if not pit.is_empty():
				var pg: Dictionary = GameData.GENERATORS[pit["id"]]
				shield_pts += float(pg.get("shield_pts", 0)) * GameData.component_mult(int(pit["level"])) * GameData.PET_GEN_SHARE
	for uid in lo["mods"]:
		if int(uid) < 0:
			continue
		var m := find_item("modules", int(uid))
		if m.is_empty():
			continue
		var stat: String = GameData.MODULE_FAMILIES[m["family"]]["stat"]
		bonus[stat] += float(m["main"]) / 100.0
		for line in m["lines"]:
			var key: String = line["stat"]
			var v: float = float(line["value"]) / 100.0
			match key:
				"boost_cd":
					bonus["boost_cd"] -= v
				"hull_regen":
					bonus["hull_regen"] += v * 0.1
				_:
					if bonus.has(key):
						bonus[key] += v
	# M3: bonificaciones permanentes de rango.
	var perma: Dictionary = data.get("perma", {})
	bonus["hull"] += float(perma.get("hull", 0.0))
	bonus["shield"] += float(perma.get("shield", 0.0))
	bonus["dmg"] += float(perma.get("dmg", 0.0))
	# Puntos de ascenso.
	bonus["hull"] += ascent_bonus("hull")
	bonus["shield"] += ascent_bonus("shield")
	bonus["speed"] += ascent_bonus("speed")
	bonus["dmg"] += ascent_bonus("firepower")
	bonus["elite_dmg"] += ascent_bonus("elite")
	bonus["repair_bonus"] += ascent_bonus("repair")
	var hull_base := float(ship["hull"])
	var shield_base := hull_base * GameData.SHIELD_FROM_HULL + shield_pts
	var speed_base := float(ship["speed"])
	return {
		"name": ship["name"],
		"hull_base": hull_base, "hull": hull_base * (1.0 + bonus["hull"]),
		"shield_base": shield_base, "shield": shield_base * (1.0 + bonus["shield"]),
		"absorb": absorb_sum / absorb_n if absorb_n > 0 else 0.0,
		"speed_base": speed_base, "speed": speed_base * (1.0 + bonus["speed"]),
		"dmg_base": float(ship["dmg"]), "dmg": float(ship["dmg"]) * (1.0 + bonus["dmg"]),
		"cargo": int(int(ship["cargo"]) * GameData.CARGO_UNIT * (1.0 + ascent_bonus("cargo"))),
		"recharge": 1.0 + bonus["recharge"],
		"recharge_delay": maxf(1.0, GameData.SHIELD_RECHARGE_DELAY * (1.0 - bonus["recharge_delay"])),
		"shield_regen": bonus["shield_regen"],
		"hull_regen": bonus["hull_regen"],
		"boost_cd": maxf(0.3, 1.0 + bonus["boost_cd"]),
		"accel": 1.0 + bonus["accel"],
		"turn": 1.0 + bonus["turn"],
		"crit": bonus["crit"],
		"elite_dmg": bonus["elite_dmg"],
		"dr": GameData.special_dr(ship_id),
		"repair_bonus": bonus["repair_bonus"],
		"collision_res": minf(0.5, bonus["collision_res"]),
		"shield_break": bonus["shield_break"],
		"pierce": minf(0.9, bonus["pierce"] * 3.0),
		"traits": traits,
		"bonus": bonus,
	}


## Lista de láseres equipados como diccionarios {id, level, def}.
func equipped_lasers(ship_id: String = "") -> Array:
	if ship_id == "":
		ship_id = data["current_ship"]
	var out: Array = []
	for uid in ensure_loadout(ship_id)["lasers"]:
		if int(uid) < 0:
			continue
		var it := find_item("lasers", int(uid))
		if not it.is_empty():
			out.append({"id": it["id"], "level": int(it["level"]), "def": GameData.LASERS[it["id"]]})
	return out


func equipped_drone_lasers() -> Array:
	var out: Array = []
	var slots: Array = data["drone"]["lasers"]
	for i in slots.size():
		var uid := int(slots[i])
		# Sólo cuentan las ranuras abiertas por la forma actual del pet.
		if uid < 0 or i >= GameData.pet_laser_slots(pet_level()):
			continue
		var it := find_item("drone_lasers", int(uid))
		if not it.is_empty():
			out.append({"id": it["id"], "def": GameData.DRONE_LASERS[it["id"]]})
	return out


## Daño por andanada de un láser: la cadencia del GDD se convierte en daño por andanada (VOLLEY_INTERVAL).
static func laser_volley_damage(def: Dictionary, level: int) -> float:
	return GameData.LASER_BASE_DAMAGE * float(def["dmg"]) * float(def["rate"]) * GameData.laser_mult(level) * GameData.VOLLEY_INTERVAL * float(GameData.RARITY_DMG.get(def.get("rarity", "comun"), 1.0))


## DPS teórico con munición x1 contra objetivo sin resistencias (para comparar builds).
func theoretical_dps(ship_id: String = "") -> float:
	var st := ship_stats(ship_id)
	var per_volley := 0.0
	for l in equipped_lasers(ship_id):
		per_volley += laser_volley_damage(l["def"], l["level"]) * int(l["def"]["shots"])
	return per_volley / GameData.VOLLEY_INTERVAL * float(st["dmg"])


# --- Resultado de incursión ---------------------------------------------------------
func apply_run_result(result: Dictionary) -> void:
	var loot: Dictionary = result.get("loot", {})
	add_loot(loot)
	if int(result.get("ammo_used", {}).get("mk2", 0)) > 0:
		data["used_mk2"] = true
	for k in ["ammo", "items", "missiles"]:
		var used: Dictionary = result.get(k + "_used", {})
		for id in used.keys():
			data[k][id] = maxi(0, int(data[k].get(id, 0)) - int(used[id]))
	var stats: Dictionary = data["stats"]
	stats["runs"] = int(stats["runs"]) + 1
	stats["kills"] = int(stats["kills"]) + int(result.get("kills", 0))
	stats["time"] = int(stats["time"]) + int(result.get("time", 0))
	stats["credits_earned"] = int(stats["credits_earned"]) + int(loot.get("credits", 0))
	for m in result.get("modules", []):
		data["modules"].append(m)
	var kb: Dictionary = result.get("kills_by", {})
	for id in kb.keys():
		data["kills_by"][id] = int(data["kills_by"].get(id, 0)) + int(kb[id])
	if result.get("outcome", "") == "death":
		stats["deaths"] = int(stats["deaths"]) + 1
	else:
		stats["extractions"] = int(stats["extractions"]) + 1
	var lvl := int(result.get("level", 1))
	if result.get("objective_done", false):
		if not data["sector_cleared"].has(lvl):
			data["sector_cleared"].append(lvl)
			var first_nexo := 5 + lvl / 2
			add_amount("nexo", first_nexo)
			result["first_clear_nexo"] = first_nexo
			add_xp(GameData.level_kill_xp(lvl) * GameData.FIRST_CLEAR_XP_KILLS)
		data["sector_max"] = maxi(int(data["sector_max"]), lvl + 1)
		# M9: limpiar el nivel 50 abre la Ascensión (y cada Ascensión superada, la siguiente).
		if lvl >= GameData.ASC_UNLOCK_LEVEL:
			data["asc_max"] = mini(GameData.ASC_MAX, maxi(int(data["asc_max"]), int(result.get("asc", 0)) + 1))
	# La experiencia ya se fue sumando durante la incursión (ascensos en tiempo real).
	_update_records(result)
	Prog.on_run(result)
	last_result = result
	save_game()
	changed.emit()
	if dev_mode:
		apply_dev_profile()   # vuelve a llenar lo gastado en la incursión


# --- M17: récords locales y copia de seguridad ----------------------------------------------
func _update_records(result: Dictionary) -> void:
	if not data.has("records"):
		data["records"] = {}
	var r: Dictionary = data["records"]
	var ok: bool = result.get("outcome", "") != "death"
	var lvl := int(result.get("level", 1))
	var t := int(result.get("time", 0))
	var credits := int(result.get("loot", {}).get("credits", 0))
	_rec(r, "kills", int(result.get("kills", 0)))
	_rec(r, "xp", int(result.get("xp", 0)))
	_rec(r, "longest", t)
	if ok:
		_rec(r, "credits", credits)
		_rec(r, "level", lvl)
		_rec(r, "asc", int(result.get("asc", 0)))
		if result.get("objective_done", false):
			_rec(r, "fastest_%d" % lvl, t, false)


const RECORD_NAMES := {"kills": "Más bajas en una incursión", "xp": "Más XP en una incursión", "credits": "Más créditos extraídos",
	"level": "Nivel más alto extraído", "asc": "Ascensión más alta extraída", "longest": "Incursión más larga (s)"}


## Código de exportación (texto en base64) para copiar la partida a otro dispositivo.
func export_code() -> String:
	return "VFA1:" + Marshalls.utf8_to_base64(JSON.stringify(data))


func import_code(code: String) -> bool:
	code = code.strip_edges()
	if not code.begins_with("VFA1:"):
		return false
	var txt := Marshalls.base64_to_utf8(code.substr(5))
	var parsed = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY or not parsed.has("ships") or not parsed.has("xp"):
		return false
	data = parsed
	_migrate()
	_fix_json_types()
	Prog.ensure()
	save_game()
	changed.emit()
	return true


func _rec(r: Dictionary, key: String, v: int, higher: bool = true) -> void:
	if not r.has(key) or (v > int(r[key]) if higher else v < int(r[key])):
		r[key] = v
