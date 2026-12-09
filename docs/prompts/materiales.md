# Prompts de iconos: materiales y monedas (ChatGPT)

Mismo método que el equipamiento: **conversación nueva**, primero el mensaje de estilo y después un prompt
por mensaje. Códigos M-01…M-31 (correspondencia abajo). Cada material conserva su color de siempre para que
se reconozca en el inventario; lo que cambia es el acabado, que pasa de «gema de caramelo» a muestra real.

**Idea de la serie:** cuanto más raro es el material, más ingeniería tiene su presentación.
- Común y poco común: mineral en bruto, pepita o placa, sin brillo propio.
- Raro: lingote, barra o cristal natural con inclusiones; brillo solo si el material es energético.
- Épico, reliquia y exótico: la sustancia montada o encerrada en un contenedor de laboratorio.

## 1. Mensaje de estilo
```
I'm making inventory icons for raw materials and resources in my sci-fi space game. I will ask for 31 icons, one per message. Use EXACTLY this style for all of them:

- Subject: a single material sample: a raw ore chunk, a refined ingot or bar, a natural crystal specimen, or, for the rarest substances, the substance held in a small engineered containment device. Realistic, like a museum mineral specimen or a high-end 3D product render.
- Materials: realistic PBR. Real rock texture, natural crystals with inclusions and fractures, cast or machined metal with tool marks, thick glass, worn painted metal on containers. Not glossy candy, not cartoon gems.
- IMPORTANT: no text, no letters, no numbers and no codes anywhere on the object.
- Glow: only when I say the material glows; small and contained inside the material or its container, ONE accent color. No effects outside the object.
- Color: natural and slightly desaturated; the color comes from the material itself.
- Camera: three-quarter view, slightly from above. Same angle, same scale and same lighting in every icon.
- Lighting: soft studio key light from top-left, cool fill, subtle rim light outlining the silhouette.
- Background: transparent PNG. If transparency is not possible, a perfectly flat uniform mid-gray background (#808080) with no gradient, no floor, no pedestal and no shadow.
- Framing: square 1024x1024, object centered, occupying about 80% of the canvas, nothing cut off.
- Label: in the TOP-LEFT corner of the image only (not on the object), small plain white text with the code I give you (for example "M-01"), well separated from the object.

Reply "ok" and wait for my first item.
```

## 2. Prompts (uno por mensaje)
| Código | Material | Rareza | Prompt |
|---|---|---|---|
| M-01 | Ferrita | común | `M-01. Raw iron-rich ore chunk: a fist-sized dark gray rock with rough fractured faces, rusty brown streaks and small metallic flecks. No glow. Code "M-01".` |
| M-02 | Plata | común | `M-02. Raw silver ore: an irregular chunk of pale gray rock with bright native silver veins and one flat polished face where it was cut. No glow. Code "M-02".` |
| M-03 | Oro | poco común | `M-03. Native gold nugget: a heavy irregular gold nugget with natural rounded lumps, a few embedded quartz bits and a slightly dull worn surface, not shiny like candy. No glow. Code "M-03".` |
| M-04 | Titanio | poco común | `M-04. Refined titanium billet: a thick rectangular plate of brushed titanium with machined beveled edges, mill marks and a small blank stamped plate. Cool cyan reflections on the edges, no glow. Code "M-04".` |
| M-05 | Cobalto | poco común | `M-05. Cobalt ore specimen: a cluster of deep blue natural crystals growing from a dark gray rock base, matte and glassy faces, small fractures. No glow. Code "M-05".` |
| M-06 | Platino | raro | `M-06. Refined platinum ingot: a trapezoid cast ingot of bright white-gray platinum with a slightly rough cast surface, rounded edges and a small blank stamped mark. No glow. Code "M-06".` |
| M-07 | Iridio | raro | `M-07. Iridium bar: a small dense metal bar with a heat-tinted iridescent oxide surface (blue, violet and gold sheen, like anodized metal) and sharp machined edges. No glow. Code "M-07".` |
| M-08 | Osmio | raro | `M-08. Osmium sample: a heavy cube of very dense blue-black metal with a crystalline, slightly faceted surface, one polished face and a small machined lifting lug on top. No glow. Code "M-08".` |
| M-09 | Paladio | raro | `M-09. Palladium pellets: a small cluster of fused silvery-white metal pellets and beads, like refined metal shot, with a soft satin sheen. No glow. Code "M-09".` |
| M-10 | Neutronio | reliquia | `M-10. Neutronium sample: a small perfectly smooth black ultra-dense sphere held inside a heavy reinforced steel cradle with thick clamps and yellow-black warning stripes, the metal slightly bent around it. Faint cold white rim light on the sphere. Code "M-10".` |
| M-11 | Xenocristal | raro | `M-11. Xenocrystal cluster: natural hexagonal crystals in pale cyan-teal growing from a dark rock base, with internal fractures and cloudy inclusions. Faint cyan inner glow. Code "M-11".` |
| M-12 | Vidrio Estelar | raro | `M-12. Starglass shard: a large clear glassy shard with a cold blue tint, sharp conchoidal fracture edges, tiny bubbles and star-like specks inside. Faint pale blue inner glow. Code "M-12".` |
| M-13 | Cristal Helix | épico | `M-13. Helix crystal: a natural violet crystal column that grows in a tight spiral twist, with layered growth lines and cloudy inclusions, its base held in a thin machined metal collar. Violet inner glow. Code "M-13".` |
| M-14 | Aetherium | reliquia | `M-14. Aetherium crystal: a large cut amber-orange crystal with a warm glowing core, held in a precision metal mount with four claw clamps and small cooling fins. Warm orange glow inside the crystal. Code "M-14".` |
| M-15 | Cronita | reliquia | `M-15. Chronite crystal: a deep blue crystal with fine concentric golden ring inclusions inside like growth rings, enclosed in an aged brass cage frame with small adjustment screws. Blue inner glow. Code "M-15".` |
| M-16 | Fragmento del Vacío | reliquia | `M-16. Void shard: a jagged black obsidian-like shard with thin violet light seeping from deep internal fissures, its edges slightly crumbling. Violet glow only inside the fissures. Code "M-16".` |
| M-17 | Quitina Estelar | poco común | `M-17. Star chitin plate: a curved fragment of alien insect shell, layered dark green chitin with natural ridges, a glossy outer side and a fibrous broken edge. No glow. Code "M-17".` |
| M-18 | Resina de Plasma | poco común | `M-18. Plasma resin canister: a short sealed industrial canister with a reinforced glass window showing a thick red-orange resin inside, metal end caps and clamps. Soft red-orange glow from the resin. Code "M-18".` |
| M-19 | Bioaleación | raro | `M-19. Bioalloy lump: a fused chunk of dark purple organic-looking metal alloy with copper-colored vein-like streaks across its surface, partly polished where it was cut. No glow. Code "M-19".` |
| M-20 | Gel Entrópico | raro | `M-20. Entropic gel container: a sealed lab cylinder with thick glass walls holding a viscous green gel with floating crystal flakes, heavy metal end caps and a small pressure valve. Soft green glow from the gel. Code "M-20".` |
| M-21 | Núcleo Biomecánico | épico | `M-21. Biomechanical core: a rounded organic pod of dark red living tissue fused with gunmetal plating, small tubes and connectors, with a small blue light at its center. Blue glow only at the center. Code "M-21".` |
| M-22 | Nanoespuma | común | `M-22. Nanofoam blocks: a few light gray porous foam blocks loosely stacked, like aerospace aerogel insulation, matte with fine pore texture and slightly crumbled corners. No glow. Code "M-22".` |
| M-23 | Polvo Cuántico | raro | `M-23. Quantum dust vial: a sealed glass vial with a metal screw cap and a protective metal frame, half filled with fine glittering violet powder. Faint violet glow from the powder. Code "M-23".` |
| M-24 | Fibra de Fase | reliquia | `M-24. Phase fiber spool: a heavy metal spool wound with fine translucent blue fiber, with side flanges, a locking hub and one loose strand at the end. Faint blue glow along the fiber. Code "M-24".` |
| M-25 | Condensado de Materia Oscura | reliquia | `M-25. Dark matter containment cell: a reinforced cylindrical containment cell with a thick glass window showing a slowly swirling black and deep blue mist, sturdy metal pillars around the glass and small status lights. Deep blue glow inside. Code "M-25".` |
| M-26 | Fragmento de Antimateria | reliquia | `M-26. Antimatter trap: a compact magnetic containment device holding a tiny bright orange particle suspended between two curved emitter arms, with copper cooling coils and yellow-black warning stripes. Orange glow only on the particle. Code "M-26".` |
| M-27 | Núcleo Gravitón | exótico | `M-27. Graviton core: a dense dark sphere suspended in the center of two crossing precision metal gimbal rings, faint violet light bending around the sphere. Code "M-27".` |
| M-28 | Semilla Singular | exótico | `M-28. Singular seed: a small dark seed-shaped core with a glowing blue aperture, encased in a finely engineered gold-plated protective shell that opens like petals. Blue glow only at the aperture. Code "M-28".` |
| M-29 | Créditos | moneda | `M-29. Credit tokens: a small neat stack of thick minted metal tokens in gold-colored alloy, each with a cyan inlaid ring and slightly worn edges. Faint cyan on the inlays. Code "M-29".` |
| M-30 | Sellos | moneda | `M-30. Seal medallion: a heavy bronze medallion with an embossed star emblem and a raised rim, aged patina in the recesses, no text. No glow. Code "M-30".` |
| M-31 | Nexo | moneda | `M-31. Nexus crystal: a faceted magenta crystal growing out of a small dark metal socket engraved with fine circuit lines. Faint magenta inner glow. Code "M-31".` |

## Correspondencia (`assets/ui/mats/<id>.png`)
M-01 ferrita · M-02 plata · M-03 oro · M-04 titanio · M-05 cobalto · M-06 platino · M-07 iridio · M-08 osmio ·
M-09 paladio · M-10 neutronio · M-11 xenocristal · M-12 vidrio_estelar · M-13 cristal_helix · M-14 aetherium ·
M-15 cronita · M-16 fragmento_vacio · M-17 quitina · M-18 resina_plasma · M-19 bioaleacion · M-20 gel_entropico ·
M-21 nucleo_biomecanico · M-22 nanoespuma · M-23 polvo_cuantico · M-24 fibra_fase · M-25 materia_oscura ·
M-26 antimateria · M-27 graviton · M-28 semilla_singular · M-29 credits · M-30 seals · M-31 nexo
