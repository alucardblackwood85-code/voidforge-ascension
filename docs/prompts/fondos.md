# Prompts de fondos (ChatGPT) — correcciones de diciembre

Origen: la tabla de correcciones de fondos. Pasan tal cual: Menú principal y Mapa estelar.
El Hangar no necesita imagen nueva: sus luces vivas se hacen en el juego (`scripts/menu/hangar_lights.gd`).

- **F-01 a F-05 (con mejoras):** se editan sobre la imagen actual. En ChatGPT, **adjuntar la imagen** que corresponde
  (`F-01_ferron.png`…) y pegar su prompt en el mismo mensaje.
- **F-06 a F-10 (rediseño):** imagen nueva desde cero.
- Una conversación nueva por fondo funciona mejor (ChatGPT tiende a copiar el anterior). Imagen y prompt en el mismo mensaje.
- Si la edición se aleja del original, responder: *«Too different from the attached image. Keep the original composition and only add the requested changes.»*
- Pedir siempre formato **horizontal 1536×1024**; después se amplían a 4K con Real-ESRGAN.

## Reglas comunes (ya van dentro de cada prompt)
Fondo para un juego de naves 2D visto desde arriba: espacio profundo sin horizonte ni suelo; contraste medio-bajo
para que naves y láseres se lean encima; el centro más tranquilo y oscuro (zona de juego) y los elementos grandes
hacia los bordes y esquinas; sin texto, sin interfaz, sin naves ni personajes en primer plano.

## Con mejoras (editar la imagen adjunta)
| Código | Fondo | Prompt |
|---|---|---|
| F-01 | Cinturón Ferron | ver abajo |
| F-02 | Nebulosa Vesper | ver abajo |
| F-03 | Colmena Vesper | ver abajo |
| F-04 | Campos Prismáticos | ver abajo |
| F-05 | Jardín Leviatán | ver abajo |

## Rediseño (imagen nueva)
| Código | Fondo | Idea |
|---|---|---|
| F-06 | Forja Ferron | Dentro de una máquina-fundición colosal: engranajes, bronce con toques plateados |
| F-07 | Catedral de Cristal | Cristales que brotan entre roca oscura, arcos de catedral, luz refractada |
| F-08 | Fractura del Vacío | Grieta gigante en el espacio que se traga lo que hay alrededor; borde luminoso, interior oscuro con detalle |
| F-09 | Abismo Nadir | Templo del Culto: gravedad rota, fragmentos flotando, campanas, pozo en espiral (libertad creativa) |
| F-10 | Corazón Leviatán | Dentro del Leviatán Génesis (ballena cósmica azul de aletas blancas): costillas, órganos bioluminiscentes |

Los prompts completos, listos para copiar, están en la conversación de diciembre y se repiten aquí:

### F-01 · Cinturón Ferron (editar)
```
Use the attached image as the base and edit it; do not create a new scene. Keep the same composition, framing, brightness and the rusty orange nebula band. It is the deep-space background of a 2D top-down space shooter, so keep it as a background: no horizon, no ground, no ships, no text. Only make these changes: make the nebula more visible and richer, adding subtle steel-blue and teal tones and a little violet into the dust so it is not only brown; add more small stars of different sizes; and add, small and far away in the top-left or top-right corner, a dim ringed gas giant with a wide asteroid belt around it, like Saturn, slightly hazy so it reads as very distant. No crystals. Keep the center calm and dark for gameplay. Landscape 1536x1024.
```

### F-02 · Nebulosa Vesper (editar)
```
Use the attached image as the base and edit it; do not create a new scene. Keep the same composition, the purple nebula and the current brightness and colors. It is the deep-space background of a 2D top-down space shooter, so keep it as a background with no horizon, no ships and no text. Only make these changes: add more depth and detail in the distance, with fainter secondary nebula wisps behind the main one, a few distant star clusters, small drifting clouds of glowing spores, and more small stars. No crystals. Keep the center calmer and darker for gameplay. Landscape 1536x1024.
```

### F-03 · Colmena Vesper (editar)
```
Use the attached image as the base and edit it; do not create a new scene. Keep the same composition, framing, organic hive structures and magenta-violet colors. It is the background of a 2D top-down space shooter set inside an organic alien hive, so keep it as a background with no ships and no text. Only make these changes: make it slightly brighter and much higher quality, with sharper, more detailed organic hive walls, chitin and membranes; and add, scattered toward the edges, the drifting remains of dead hive creatures: empty chitin shells, broken carapaces and husks, partly dissolved, clearly dead and decaying. No crystals. Keep the center calmer and darker for gameplay. Landscape 1536x1024.
```

### F-04 · Campos Prismáticos (editar)
```
Use the attached image as the base and edit it; do not create a new scene. Keep the same composition, the giant crystals and the teal-blue colors. It is the deep-space background of a 2D top-down space shooter, so keep it as a background with no ships and no text. Only make these changes: break the symmetry by making some crystals partly shattered with broken fragments drifting; add more crystals at very different distances (a few large ones close to the camera at the edges, slightly blurred, and many small hazy ones far away) so it no longer looks like everything is at the same distance; make it slightly brighter, with a bit more nebula and more stars. Keep the center calmer for gameplay. Landscape 1536x1024.
```

### F-05 · Jardín Leviatán (editar)
```
Use the attached image as the base and edit it; do not create a new scene. Keep the same composition, colors and brightness. It is the deep-space background of a 2D top-down space shooter, so keep it as a background with no ships and no text. Only make these changes: shape some of the nebula clouds like giant drifting kelp, coral and flower forms so it feels like a garden of colossal space life; add more distant detail and stars; and add, far away and toward the edges, the faint silhouettes of a few enormous space creatures (some alive and drifting, one dead and drifting apart). No crystals. Keep the center calm for gameplay. Landscape 1536x1024.
```

### F-06 · Forja Ferron (rediseño)
```
Create a background image for a 2D top-down space shooter. Setting: inside a colossal alien shipyard-foundry floating in space, as if the player is flying inside an enormous machine. Seen from above, deep perspective down into the machinery: giant interlocking gears, rotating rings, pistons, girders and conveyor arms, in aged bronze and brass with silver steel accents, glowing molten metal channels and furnace light in orange, sparks and smoke drifting. Painterly-realistic, cinematic, high detail. Medium-low contrast so ships and lasers stay readable on top; keep the center darker and calmer for gameplay, with the biggest machinery toward the edges and corners. No horizon, no text, no UI, no ships, no characters. Landscape 1536x1024.
```

### F-07 · Catedral de Cristal (rediseño)
```
Create a background image for a 2D top-down space shooter. Setting: the sanctuary of a crystal civilization in deep space, a "cathedral of crystal": huge dark asteroid rock formations with clusters of luminous crystals growing out from between the rocks, crystal spires and arches forming a vast cathedral-like structure, light refracting through the crystals in cold blue and white with a few warm gold glints, faint beams of light crossing the space. Natural, irregular crystal shapes with inner detail, not flat polygons. Painterly-realistic, cinematic, high detail, with depth: large blurred crystals at the edges near the camera, smaller hazy ones far away. Medium-low contrast, center calmer for gameplay. No horizon, no text, no UI, no ships, no characters. Landscape 1536x1024.
```

### F-08 · Fractura del Vacío (rediseño)
```
Create a background image for a 2D top-down space shooter. Setting: a gigantic fracture torn into the fabric of space, like a jagged crack or rift, offset from the center. Everything around it is being pulled and sinking into it: stars stretched into streaks, dust and nebula clouds spiraling and bending toward the crack, small debris falling in. The rift edges glow with intense violet and magenta light and a thin white-hot rim; inside it is very dark but not pure black, with deep indigo depth and faint distant lights. Gravitational lensing distorts the starlight around it. Painterly-realistic, cinematic, high detail. Medium-low contrast so ships stay readable; keep the main gameplay area calm. No horizon, no text, no UI, no ships, no characters. Landscape 1536x1024.
```

### F-09 · Abismo Nadir (rediseño)
```
Create a background image for a 2D top-down space shooter. Setting: the temple of a void-worshipping cult at the bottom of a cosmic abyss, where gravity is broken. Seen from above looking down into a vast spiral well of darkness that descends into a faint violet glow far below. Around the spiral, fragments of an ancient obsidian temple float at different heights and angles: broken arches, pillars and giant dark bronze bells hanging from chains that float upward, some slowly rotating. Faint violet and magenta light, black and obsidian tones, drifting dust. Ominous and grand. Painterly-realistic, cinematic, high detail, with depth. Medium-low contrast, center calmer for gameplay. No horizon, no text, no UI, no ships, no characters. Landscape 1536x1024.
```

### F-10 · Corazón Leviatán (rediseño)
```
Create a background image for a 2D top-down space shooter. Setting: inside the body of a colossal ancient space whale, a cosmic leviathan with a deep blue body and white manta-like fins. We are inside its vast interior: enormous curved ribs forming arches overhead, translucent membranes, glowing bioluminescent organs and veins in cyan, pale blue and soft white, a giant slowly pulsing heart-like core of light far away at one edge, floating spores and drifting particles. Ancient, sacred and alive. Painterly-realistic, cinematic, high detail, with depth. Medium-low contrast, center calmer and darker for gameplay. No horizon, no text, no UI, no ships, no characters. Landscape 1536x1024.
```
