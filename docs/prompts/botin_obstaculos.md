# Prompts: cajas de botín y obstáculos (ChatGPT)

Un solo mensaje: ChatGPT genera C-01 y, cada vez que se escribe **next**, el siguiente. Códigos C-01…C-05.

- **Cajas de botín** (C-01, C-02): en combate se dibujan de pie y pequeñas (~44 px), así que necesitan una
  silueta clara y una sola luz de color. La rara se tiñe de dorado en los niveles oro y legendario.
- **Obstáculos** (C-03…C-05): giran sobre sí mismos en el mapa, así que se ven desde arriba, como las rocas.

```
I'm making 5 sprites for my sci-fi space game: 2 loot containers and 3 space obstacles. You will generate them ONE AT A TIME, in the order of the list below. Generate C-01 now. After that, every time I write "next", generate the next item (C-02, then C-03, and so on). One image per reply, never combine items, never skip one. Before each image, write only its code and name.

STYLE (same for all 5):
- Realistic hard-surface and natural materials, like a high-end 3D render: worn painted metal with chipped edges, gunmetal, bolts, clamps, rough rock, natural crystal with fractures. Not toy-like, not cartoon, no glossy candy colors, no wood.
- IMPORTANT: no text, no letters, no numbers and no codes anywhere on the object.
- Glow: small and contained on lights, seams or inside the material, ONE accent color per item. No effects outside the object.
- Palette: desaturated base (gunmetal, gray, off-white, dark rock) plus the single accent color given.
- Lighting: soft studio key light from top-left, cool fill, subtle rim light outlining the silhouette.
- Background: transparent PNG. If transparency is not possible, a perfectly flat uniform mid-gray background (#808080) with no gradient, no floor and no shadow.
- Framing: square 1024x1024, object centered, occupying about 80% of the canvas, nothing cut off. Strong, simple silhouette that still reads when shown very small.
- Label: in the TOP-LEFT corner of the image only (not on the object), small plain white text with the item code (for example "C-01"), well separated from the object.
- Camera: C-01 and C-02 in three-quarter view, slightly from above. C-03, C-04 and C-05 seen from above (top-down, slightly angled), as objects floating in space viewed by a camera above them.

LIST:
C-01 Cargo container. A compact rugged cargo container jettisoned in space: an armored cube with reinforced corners, recessed panels, side handles and heavy latches, worn gunmetal and off-white paint with small yellow-black hazard stripes. One small cyan status light on top and thin cyan light along the lid seam. Accent: cyan.
C-02 Rare cargo container. A heavier, more valuable cargo container from the same family: armored body with aged bronze and copper plates, engraved panel patterns, heavy locking clamps and a reinforced lid. Warm orange-gold light glowing from the lid seam and a small status light. Accent: warm orange-gold.
C-03 Container debris cluster. A floating cluster of jettisoned metal cargo containers, some dented and broken open, tangled together with loose cables, torn panels and small debris, gunmetal and faded off-white paint with worn hazard stripes. No glow. Seen from above.
C-04 Crystal shard on rock. A large elongated pale cyan crystal shard, cracked in two, lying across a dark rough asteroid rock slab, with smaller crystal fragments around it, internal fractures and cloudy inclusions. Faint cyan inner glow. Seen from above.
C-05 Void-cracked rock. A dark obsidian-like asteroid chunk split by thin cracks with violet light glowing from deep inside, a few small rock fragments floating close to it. Violet glow only inside the cracks. Seen from above.
```

## Correspondencia
C-01 → `assets/sprites/loot/cargo_box` · C-02 → `loot/cargo_box_rare` · C-03 → `obstacles/junk_3` ·
C-04 → `obstacles/prismaticos_2` · C-05 → `obstacles/vacio_2`
