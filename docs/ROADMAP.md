# Hoja de ruta hacia la versión de salida

Juego de escritorio (Windows y macOS, Steam más adelante). Estado: ✅ hecho · 🔧 en curso · ⏳ pendiente.
Los **modelos 3D de naves** quedan fuera hasta el **15 de diciembre** (presupuesto de Tripo); todo lo de
abajo hasta esa fecha no gasta créditos.

---

## Fase 1 · Auditoría de texturas, una por una (3–6 dic)
Al ser de escritorio, el juego se ve a 1080p, 1440p o 4K y con zoom de hasta x1,4: muchas texturas se
estiran más del doble. Inventario actual (sin contar los modelos del hangar):

| Grupo | Archivos | Resolución actual | Se ve en pantalla (1440p, zoom máx.) | Original guardado | Diagnóstico |
|---|---|---|---|---|---|
| Fondos de bioma | 13 | 3840×2560 | pantalla completa (2560×1440 o más) | 1536×1024 | ✅ 4K; 10 corregidos (5 editados, 5 rediseñados) |
| Hojas de combate: enemigos | 50 | 192 px por vista, 32 vistas | ~350–470 px | modelos en el PC (no en el repo) | ⚠️ borrosas: **re-renderizar a 384–512 px** |
| Hojas de combate: dron | 5 | 192 px por vista | ~250 px | modelos en el PC | ⚠️ re-renderizar |
| Iconos de equipamiento (láseres, generadores, munición, misiles, consumibles, cajas, módulos, pet) | 68 | 512×512 | 64–200 px | **1024×1024** | ✅ rehechos con estilo realista |
| Iconos de materiales y monedas | 31 | 512×512 | 64–200 px | **1024×1024** | ✅ rehechos con estilo realista (M-01…M-31) |
| Sprites planos (obstáculos, botín, enemigos, dron) | 79 | 512×512 | 100–300 px | **1024×1024** | ✅ a 512; rediseñar 2 cajas y 3 obstáculos |
| Efectos (fx) | 3 | 512×512 | variable | 1024×1024 | ✅ a 512; revisar con el glow (Fase 4) |
| Naves (sprites, iconos, hojas de combate) | 25 | 192–256 px | — | — | ⏸️ **después del 15 dic**, junto con los modelos nuevos |

Pasos:
1. ✅ **Página de revisión**: cada textura en grande, con su resolución, cuánto se estira en pantalla y botones
   «bien / mejorar / rehacer» y una nota. Las elecciones se guardan y Claude las lee para el lote de mejoras.
2. ✅ **Ajustes de importación** (gratis, sin tocar el arte): mipmaps en iconos, sprites, hojas de combate y
   efectos, filtro con mipmaps por defecto en todo el juego, y hojas de combate y fondos sin pérdida (antes WebP
   al 70 %). Iconos y naves ya no se ven granulados al reducirse. La compilación pasa de ~268 a ~349 MB.
3. 🔧 Decidir, con la revisión, qué se amplía y qué se regenera. Láseres y generadores: rehechos. Faltan por
   revisar materiales, obstáculos, botín, efectos, enemigos planos y dron.

## Fase 2 · Mejora de texturas (6–14 dic)
1. ✅ **Iconos y sprites a 512 px**: los 68 de equipamiento rehechos con estilo realista (ChatGPT + guía de
   arte) y los 113 restantes (materiales, obstáculos, botín, efectos, enemigos planos y dron) ampliados: 67
   desde su original de 1024 con el mismo giro y encuadre, y 46 con Real-ESRGAN donde el original no coincide.
   Después, los 31 materiales y monedas rehechos con estilo realista (`docs/prompts/materiales.md`): mineral en
   bruto los comunes, lingotes y cristales los raros y contenedores de laboratorio los exóticos.
   Siguiente: 2 cajas de botín y 3 obstáculos (junk_3, prismaticos_2, vacio_2).
2. ✅ **Fondos a 4K** (3840×2560): los 13 ampliados con Real-ESRGAN x4plus (IA local, sin grano ni artefactos
   de compresión), en WebP de alta calidad (≈0,2–0,6 MB cada uno); originales de 1536 en
   `assets/source/backgrounds`. El paralaje no cambia de velocidad. Después, 10 corregidos con ChatGPT según tu
   tabla (prompts en `docs/prompts/fondos.md`), brillo por mapa en combate (`bg_dim`: Catedral 60 %, Corazón
   75 %) y luces animadas en el hangar.
3. ⏳ **Enemigos y dron**: re-renderizar las hojas de combate a 384–512 px y 64 vistas (giro más suave),
   con los modelos 3D que hay en el PC (`build/3d_models`, fuera del repositorio): hace falta subirlos o
   lanzar el render allí.
4. ⏳ Comparativa antes/después en el juego (capturas a 1440p) y ajuste del tamaño final de la compilación.

## Fase 3 · Sonido, segunda parte (8–14 dic, en paralelo)
- ⏳ Misiles: lanzamiento e impacto (candidatos ya en la prueba de audio).
- ⏳ Impulso, habilidad de nave, salto de extracción y habilidad del dron.
- ⏳ Disparos enemigos por facción, impactos y explosiones.
- ⏳ Recompensas e interfaz sin arpegios de «nivel superado».
- ⏳ Mezcla final por buses y con la música.

## Fase 4 · Calidad de escritorio (10–14 dic)
- ⏳ Menú de gráficos: resolución, pantalla completa o ventana, vsync, límite de fps y escala de interfaz.
- ⏳ Efectos que permite Forward+: brillo real (glow) en láseres, explosiones y toberas; HDR.
- ⏳ Rendimiento medido en el Mac (M6) y en un PC de gama media.

## Fase 5 · Revisión con el modo pruebas y salud del código (continuo)
- ⏳ Probar las habilidades de las 25 naves, láseres, generadores, módulos, pet y misiles; lista de fallos.
- ⏳ Ritmo del sector con el mapa x4: tiempo por incursión y recompensas.
- ⏳ Dividir `scripts/sector/sector.gd` (más de 2.100 líneas) y añadir pruebas de economía y combate.

---

## Desde el 15 de diciembre
- ⏳ **Naves**: rediseño de las 18 que faltan (sprite → Tripo → sprite de juego, hoja de combate, hangar),
  ya con el estándar nuevo de la Fase 2 (384–512 px y 64 vistas). Unos 50–60 créditos de Tripo por nave.
- ⏳ Jefes con mecánicas propias por bioma y revisión de la variedad de objetivos.
- ⏳ Integración con Steam (GodotSteam: logros, guardado en la nube); Linux/Steam Deck si se quiere.
- ⏳ Alcance final, licencias de arte y audio, y `docs/DEVLOG.md` al día.

---

## Hecho
- ✅ Modo pruebas en compilaciones «de pruebas» (todo desbloqueado, recursos infinitos, guardado aparte).
- ✅ Mapas a la mitad (superficie x4) y minimapa rectangular con coordenadas y ejes.
- ✅ Láseres Mk-I…VI con sonidos CC0 y Mk-VI convertida en Ráfaga (créditos en `docs/CREDITOS_AUDIO.md`).
- ✅ Miniaturas de naves sacadas del modelo 3D actual (`tools/ship_thumbs`).
- ✅ Juego de escritorio: Windows y macOS universal, renderizador Forward+, vsync sin límite de 60 fps.
- ✅ 68 iconos de equipamiento con estilo realista (guía en `docs/GUIA_ARTE.md`).
- ✅ Fondos en 4K, 10 de ellos corregidos o rediseñados, y hangar con iluminación animada.
