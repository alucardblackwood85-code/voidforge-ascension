# Hoja de ruta hacia la versión de salida

Orden por prioridad. Se actualiza en cada entrega (✅ hecho · 🔧 en curso · ⏳ pendiente).

## P0 · Desbloqueos para poder probar y ajustes del último playtest
- ✅ **Modo pruebas**: compilaciones «de pruebas» de Windows y macOS (artefactos de GitHub Actions), o
  `-- --dev` al lanzar desde el editor.
  Las 25 naves, el pet y los módulos desbloqueados, todos los mapas abiertos, nivel máximo, un ejemplar de cada
  láser, generador y láser de pet, y créditos, Nexo, sellos, materiales, munición, misiles y consumibles infinitos
  (comprar y fabricar no descuenta). Usa un guardado aparte: la partida normal no se toca.
  Se ve el aviso «MODO PRUEBAS» abajo en el centro.
- ✅ **Mapas a la mitad**: superficie x4 respecto a la v1 (antes x8). Mismo número de zonas de aliens, así que
  hay menos recorrido vacío entre combates.
- ✅ **Minimapa** estilo MMO de naves: rectangular en vista cenital, con el mapa entero ocupando el recuadro,
  coordenadas de la nave en la cabecera y ejes X/Y que se cruzan en ella.
  El mapa táctico (Tab) usa el mismo estilo.

## P1 · Rediseño del sonido (quitar la sensación arcade de 8/16 bits)
Hoy los 50+ efectos salen de un sintetizador propio (`scripts/tools/gen_sfx.gd`): barridos de tono, arpegios
y ondas de sierra/cuadrada, que es justo lo que suena a consola antigua.
1. ✅ Origen: bibliotecas gratuitas con licencia comercial (Kenney y Theremin Lasers, CC0), con capas
   propias o de IA más adelante si hace falta diferenciarlos. Opciones evaluadas:
   - **Bibliotecas con licencia comercial** (grabaciones y diseño profesional; p. ej. Sonniss GDC, Kenney CC0).
   - **Generación con IA** de efectos de sonido con licencia comercial (necesita clave de API).
   - Mezcla de ambas, con capas propias para que no suenen genéricos.
2. ⏳ Primero lo que más se oye en movimiento: impulso/salto (`boost`), habilidad de nave (`ability`),
   salto de extracción (`warp`), habilidad del dron.
3. ⏳ Recompensas e interfaz: quitar los arpegios tipo «nivel superado» (`objective`, `jackpot`, `pickup_rare`,
   `ui_*`, `craft`) por sonidos de cabina y holograma.
4. 🔧 Combate:
   - ✅ Láseres por munición Mk-I…VI con grabaciones CC0 elegidas en la prueba de audio
     (créditos en `docs/CREDITOS_AUDIO.md`).
   - ✅ Mk-VI pasa a ser **Ráfaga**: tres disparos seguidos con daño x6 y 3 s de enfriamiento; mientras se
     enfría la nave dispara con la munición anterior. Sonido de ráfaga (Hyper 4 repetido 3 veces).
   - ⏳ Misiles: lanzamiento e impacto (candidatos en la prueba de audio).
   - ⏳ Disparos enemigos por facción, impactos y explosiones.
5. ⏳ Revisar mezcla y volúmenes por bus, y que la música (OGG) case con los efectos nuevos.

## P2 · Revisión completa con el modo pruebas
- ⏳ Probar las habilidades de las 25 naves, todos los láseres, generadores, módulos, pet y misiles.
- ⏳ Apuntar fallos y desequilibrios por nave (lista de bugs en este documento o en Issues de GitHub).
- ⏳ Ritmo del sector con el mapa x4: tiempo por incursión, recompensas y si se echa en falta la alerta/oleadas.

## P3 · Arte pendiente
- ⏳ Rediseño de naves: hechas 7 de 25 (Kestrel A1, Raptor V2, Bulwark T1, Event Horizon, Titan B1,
  Prospector IX, Needle S). Faltan 18, con el mismo flujo (sprite → Tripo → sprite de juego y hoja de combate).

## P4 · Contenido del MVP (GDD §22.1)
- ⏳ Jefes con mecánicas propias por bioma.
- ⏳ Revisar la variedad de objetivos con el mapa nuevo.

## P5 · Preparar la versión de salida
- ✅ El modo pruebas solo va en las compilaciones «de pruebas»; las normales (las de Steam) no lo incluyen.
- ✅ Plataforma: juego de escritorio instalable (Windows y macOS universal), sin versión web; renderizador
  Forward+ y sin límite de 60 fps (vsync).
- ⏳ Integración con Steam (GodotSteam: logros, guardado en la nube), Linux/Steam Deck si se quiere.
- ⏳ Alcance final y revisión de licencias de arte y audio.
- ⏳ Actualizar `docs/DEVLOG.md` (se quedó en la v0.4.0).
- ⏳ Servidor online / guardado en la nube (GDD §20.2), si entra en la versión de salida.
