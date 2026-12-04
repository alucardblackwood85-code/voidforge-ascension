# Prompts de iconos de generadores (ChatGPT)

Mismo método que los láseres: **conversación nueva**, mensaje de estilo y luego un prompt por mensaje.
Dirección de arte: `docs/GUIA_ARTE.md`. Escudo (SG) = generadores de campo; velocidad (VG) = unidades de
propulsión. Etiquetas G-01…G-20 (tabla de correspondencia abajo).

## 1. Mensaje de estilo
```
I'm making inventory icons for my sci-fi space game. I will ask for 20 icons, one per message. Use EXACTLY this style for all of them:

- Subject: an internal starship equipment module that is installed inside a spaceship's engineering bay. Two families: "field generator units" (energy field generators) and "propulsion units" (engine thruster units). Realistic hard-surface industrial hardware, like a high-end 3D product render of aerospace machinery.
- Shape: a solid, compact machine block (roughly 1.5:1 width to height) with a mounting base or brackets, access panels, connectors and pipes. Propulsion units have one or more engine nozzles pointing to the RIGHT.
- Materials: realistic PBR. Painted metal panels with chipped, worn edges; brushed and dark gunmetal parts; matte and semi-gloss mix; bolts, vents, heat-sink fins, cables and pipes, small warning labels, panel numbers and yellow-black hazard stripes. No readable text on the object.
- Energy: soft glow ONLY on energy parts (field emitters, cells, coils, the inside of nozzles), small and contained, ONE accent color per icon. No flames, beams or effects outside the object.
- Palette: desaturated base (off-white, light gray, gunmetal, navy or olive green) plus the single accent color I specify.
- Camera: three-quarter view, object facing to the RIGHT and slightly toward the viewer, camera slightly above. Same angle, same scale and same lighting in every icon.
- Lighting: soft studio key light from top-left, cool fill, subtle rim light outlining the silhouette.
- Background: transparent PNG. If transparency is not possible, a perfectly flat uniform mid-gray background (#808080) with no gradient, no floor and no shadow.
- Framing: square 1024x1024, object centered, occupying about 80% of the width, nothing cut off.
- Label: in the TOP-LEFT corner only, small plain white text with the code I give you (for example "G-01"), well separated from the object. No other text anywhere.

Reply "ok" and wait for my first item.
```

## 2. Prompts (uno por mensaje)
| Código | Generador | Prompt |
|---|---|---|
| G-01 | SG-Aegis I | `G-01. Basic field generator unit: simple boxy housing with one round field emitter plate on the front, worn light-gray paint, few parts. Accent: cyan. Code "G-01".` |
| G-02 | SG-Aegis II | `G-02. Improved field generator unit: same family as a basic unit but larger, with two round field emitter plates side by side and an extra capacitor bank, off-white and gunmetal. Accent: cyan. Code "G-02".` |
| G-03 | SG-Flux | `G-03. Flux field generator unit: housing with a vertical flux coil column wrapped in copper windings between two emitter plates, navy and gray panels. Accent: sky blue. Code "G-03".` |
| G-04 | SG-Bulwark | `G-04. Heavy reinforced field generator unit: massive thick-walled armored block with a recessed square emitter, heavy bolts and reinforcement ribs, olive green paint with hazard stripes. Accent: blue. Code "G-04".` |
| G-05 | SG-Pulse | `G-05. Pulse field generator unit: housing topped by a ring-shaped emitter with a capacitor discharge stack underneath, gunmetal and light gray. Accent: electric blue. Code "G-05".` |
| G-06 | SG-Reflect | `G-06. Reflector field generator unit: housing with two angled polished mirror-like panels on top forming a V, precision fittings, white and dark gray. Accent: pale cyan. Code "G-06".` |
| G-07 | SG-Repair | `G-07. Self-repair field generator unit: housing with a sealed glass maintenance chamber showing small internal service arms, coolant pipes, off-white and gray. Accent: teal. Code "G-07".` |
| G-08 | SG-Null | `G-08. Null field generator unit: dark matte block with a deep circular dampener chamber and concentric rings, very clean industrial finish, black and gunmetal. Accent: indigo. Code "G-08".` |
| G-09 | SG-Fortress | `G-09. Fortress-class field generator unit: very large stacked machine with three emitter domes on top, heavy cabling and support struts, navy and gray with hazard stripes. Accent: blue. Code "G-09".` |
| G-10 | SG-Quantum | `G-10. Quantum field generator unit: precise compact housing holding a sealed crystal core inside a protective cage, refined white and gunmetal panels. Accent: bright cyan. Code "G-10".` |
| G-11 | VG-Thrust I | `G-11. Basic propulsion unit: simple engine block with one round nozzle pointing right, worn light-gray paint, few parts. Accent: orange glow only inside the nozzle. Code "G-11".` |
| G-12 | VG-Thrust II | `G-12. Improved propulsion unit: engine block with two parallel nozzles pointing right and an extra fuel line, off-white and gunmetal. Accent: orange inside the nozzles. Code "G-12".` |
| G-13 | VG-Vector | `G-13. Vectoring propulsion unit: engine block with one gimbaled nozzle on a visible swivel joint and actuator rods, navy and gray. Accent: amber. Code "G-13".` |
| G-14 | VG-Blink | `G-14. Burst propulsion unit: compact engine block with a capacitor ring around a short nozzle and quick-release charge cells, gunmetal and white. Accent: golden yellow. Code "G-14".` |
| G-15 | VG-Racer | `G-15. Racing propulsion unit: sleek lightweight engine with a long tapered nozzle and exposed lightweight frame, light gray with thin stripes. Accent: orange. Code "G-15".` |
| G-16 | VG-Inertia | `G-16. Inertial control unit: engine block with a visible gyroscope ring assembly on top and small side maneuvering nozzles, gunmetal and olive green. Accent: amber. Code "G-16".` |
| G-17 | VG-Overdrive | `G-17. Overdrive propulsion unit: large engine with a supercharger turbine housing, heat-tinted nozzle rim and thick cooling pipes, dark gunmetal and gray. Accent: red-orange. Code "G-17".` |
| G-18 | VG-Phase | `G-18. Phase propulsion unit: precise engine block with a nozzle wrapped in field rings and sealed energy cells, white and dark gray. Accent: violet. Code "G-18".` |
| G-19 | VG-Comet | `G-19. High-output propulsion unit: long engine with three nozzles in a row and large intake vents, stripped-down frame, gray with hazard stripes. Accent: bright orange. Code "G-19".` |
| G-20 | VG-Horizon | `G-20. Emergency propulsion unit: large engine block with a sealed reserve energy tank and a red emergency release lever housing, navy and gray. Accent: golden amber. Code "G-20".` |

## Correspondencia
G-01 sg_aegis1 · G-02 sg_aegis2 · G-03 sg_flux · G-04 sg_bulwark · G-05 sg_pulse · G-06 sg_reflect ·
G-07 sg_repair · G-08 sg_null · G-09 sg_fortress · G-10 sg_quantum · G-11 vg_thrust1 · G-12 vg_thrust2 ·
G-13 vg_vector · G-14 vg_blink · G-15 vg_racer · G-16 vg_inertia · G-17 vg_overdrive · G-18 vg_phase ·
G-19 vg_comet · G-20 vg_horizon
