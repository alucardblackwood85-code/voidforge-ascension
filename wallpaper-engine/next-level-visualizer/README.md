# Next Level · Spectrum Visualizer (Wallpaper Engine)

Fondo animado para **Wallpaper Engine** con el logo NEXT LEVEL y un visualizador de audio que reacciona a
la música que suena en el PC (Spotify, YouTube, juegos, lo que sea). Incluye reloj, frases motivadoras que
cambian solas y fondos animados.

![Vista previa](preview.jpg)

- **10 estilos de visualizador** (se cambian en la opción *Estilo del visualizador*):
  1. **Barras en la silueta**: barras que siguen el contorno real de la mancuerna.
  2. **Ondas en la silueta**: tres ondas (graves, medios y agudos) alrededor del logo.
  3. **Ecualizador inferior**: barras desde abajo con reflejo; el logo queda arriba.
  4. **LED desde los laterales**: medidores de segmentos LED que crecen desde los bordes hacia el logo.
  5. **Ondas de lado a lado**: ondas que cruzan la pantalla a la altura del logo.
  6. **Ondas desde arriba y abajo**: cortinas de onda que bajan del borde superior y suben del inferior.
  7. **Rayos de luz**: haces de luz que salen de detrás del logo y giran despacio.
  8. **Pulsos con la forma del logo**: ondas expansivas con la silueta del logo en cada golpe de bajo.
  9. **Cordillera**: el historial del espectro en perspectiva, como montañas que avanzan.
  10. **Órbita de partículas**: partículas que giran alrededor del logo en cuatro órbitas.
- **Fondos animados**: nebulosa de colores, luces de escenario, rejilla retro o luces desenfocadas (bokeh),
  todos reaccionan a la música. También puedes dejarlo liso o poner una imagen tuya.
- **Reloj** arriba al centro con tipografía Michroma: la hora grande y, al lado, el día y la fecha en
  español separados por una línea de color. Formato 12 o 24 horas, con o sin segundos, 5 posiciones y
  tamaño ajustable (130 % por defecto).
- **Frases motivadoras de gimnasio**: 152 frases sobre entrenamiento (disciplina, pesas y repeticiones,
  sudor, mentalidad, progreso, descanso y comida, y Next Level) que rotan solas cada 5 minutos por defecto
  (configurable de 1 a 30) con una transición suave, en orden aleatorio y sin repetirse hasta haberlas
  mostrado todas (con 5 minutos, una vuelta completa dura unas 12 horas y 40 minutos). Van en letra grande y en una sola
  línea: si una frase es larga, la letra se reduce un poco para que quepa.
- **Listo para 4K**: dibuja a la resolución nativa de la pantalla (hasta 3840×2160, también con el
  escalado de Windows activado) y el logo es una imagen de 3375×1848 ampliada con IA (Real-ESRGAN), de
  modo que se ve nítido en 4K. Grosores de línea, partículas, reloj y frases escalan con la resolución,
  así que en 1080p y en 4K se ve igual de proporcionado.
- **Colores que cambian poco a poco** en un degradado suave (mezclados en OKLab para que no haya saltos ni
  tonos grisáceos). Cinco paletas: espectro, azules Next Level, neón, fuego y hielo. O colores fijos.
- El logo **late con el bajo** y tiene un aura del color actual; chispas en cada golpe de bajo, polvo
  flotante y resplandor.
- El reloj, la frase y el logo se colocan solos para no taparse entre sí, también con la pantalla en vertical.
- Respeta el límite de FPS de Wallpaper Engine y se pausa cuando Wallpaper Engine lo pausa.

## Instalación

1. Descomprime el `.zip`. Dentro hay una carpeta con el mismo nombre (por ejemplo `NL-01-Barras-Silueta`).
2. Copia esa carpeta completa (la que tiene `project.json` dentro) en
   `...\Steam\steamapps\common\wallpaper_engine\projects\myprojects\`
   Para encontrar la carpeta de Steam: en Steam, clic derecho en Wallpaper Engine →
   *Administrar → Ver archivos locales*.
3. Abre Wallpaper Engine (o reinícialo si ya estaba abierto). El fondo aparece en la pestaña **Instalado**.
4. Selecciónalo y ajusta las opciones en el panel de la derecha.

Cada versión tiene un nombre de carpeta y un título distintos, así que puedes instalar las 10 a la vez y
probarlas una por una. Todas tienen todas las opciones: solo cambian los valores con los que arrancan
(estilo, paleta y fondo), así que desde cualquiera puedes pasar a cualquier otro estilo.

### Actualizar a una versión nueva

Copia la carpeta nueva encima de la que ya tenías en `myprojects` (reemplazando los archivos) y vuelve a
seleccionar el fondo. Si no ves los cambios o las opciones nuevas, reinicia Wallpaper Engine.

### Si el visualizador no se mueve

- Pon música y comprueba en Wallpaper Engine → **Ajustes → Audio** que el dispositivo de grabación sea
  la salida que estás usando (normalmente *Predeterminado*).
- Sube **Sensibilidad al audio** si se mueve poco, o bájala si llega siempre al máximo.

## Opciones

| Opción | Qué hace |
|---|---|
| Estilo del visualizador | Uno de los 10 estilos de arriba |
| Modo de color | Ciclo de colores (cambia solo, poco a poco) o colores fijos |
| Paleta del ciclo | Espectro (arcoíris suave), azules Next Level, neón, fuego o hielo |
| Velocidad del cambio de color | 20 = una vuelta completa a la paleta en ~1 minuto; 0 = se queda quieta |
| Degradado entre los lados y arriba/abajo | Cuánto cambia el color a lo largo del espectro (0 = todo del mismo color) |
| Color fijo principal / de las puntas | Solo en el modo de colores fijos |
| Fondo animado / intensidad | Nebulosa, escenario, rejilla retro, bokeh o liso, y cuánto se nota |
| Color de fondo, luz reactiva, imagen de fondo | Color base, luz que late con el bajo detrás del logo, imagen tuya con ajuste de oscurecido |
| Mostrar reloj | Formato 12/24 h, segundos, fecha, posición y tamaño |
| Mostrar frases motivadoras | Cada cuántos minutos cambia (1-30), posición (automática, debajo del logo, arriba o abajo) y tamaño |
| Forma del contorno | Silueta del logo, rectángulo redondeado, elipse o círculo (estilos 1, 2, 8 y 10) |
| Suavizado de la silueta | 0 = pegado al contorno exacto; más alto = curva más suave |
| Posición de los graves | A los lados (salen de los discos) o arriba y abajo |
| Cantidad de barras / grosor / altura | Densidad y tamaño del espectro (en todos los estilos) |
| Separación del logo | Distancia entre el logo y el espectro |
| Mostrar picos | Marcas del último máximo que caen despacio (barras y LED) |
| Barras también hacia dentro | Reflejo corto de cada barra hacia el logo (estilo 1) |
| Giro del espectro | Hace girar el espectro alrededor del logo (negativo = al otro lado) |
| Sensibilidad / suavizado / realce de agudos | Cómo responde a la música |
| Tamaño, pulso y aura del logo | El logo se reduce solo si no cabe |
| Resplandor, partículas, sacudida, animación en silencio | Efectos |

## Cambiar o añadir frases

Las frases están en `js/quotes.js`, agrupadas por tema, una por línea entre comillas y terminada en coma. Puedes editarlas con
el Bloc de notas; guarda el archivo en UTF-8 y vuelve a seleccionar el fondo en Wallpaper Engine.

## Probarlo en el navegador

Abre `index.html` en Chrome o Edge: arranca con audio simulado. Haz clic o arrastra un archivo de audio
para probarlo con una canción. También acepta opciones en la URL, por ejemplo
`index.html?vizmode=rays&palette=neon&bgmode=grid`.

## Archivos

| Archivo | Uso |
|---|---|
| `project.json` | Definición del fondo y de sus opciones para Wallpaper Engine |
| `index.html`, `js/visualizer.js` | El visualizador, el reloj y las frases (canvas 2D, sin dependencias) |
| `js/quotes.js` | Las frases motivadoras |
| `js/silhouette.js` | Contorno de la silueta del logo a 11 separaciones (lo genera `tools/silhouette_contours.py`) |
| `assets/logo.png` | Logo de 3375×1848 ampliado ×4 con Real-ESRGAN y reducido a ×3, con el fondo negro quitado (transparente, conserva el brillo exterior) |
| `fonts/` | Tipografías Michroma (reloj) y Oswald (frases), con licencia SIL Open Font License (`fonts/OFL.txt`) |
| `preview.jpg` | Miniatura que muestra Wallpaper Engine |

Las 10 versiones se generan con `tools/build_variants.py` a partir de `tools/variants.json` (carpeta
`wallpaper-engine/` del repositorio). El contorno sale de la transparencia de `assets/logo.png`; si cambias
el logo, vuelve a generar `js/silhouette.js` con `python3 tools/silhouette_contours.py` (necesita numpy,
scipy, scikit-image y Pillow) y revisa las constantes `LOGO_*` del principio de `js/visualizer.js`.
