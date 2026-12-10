# Next Level · Spectrum Visualizer (Wallpaper Engine)

Fondo animado para **Wallpaper Engine** con el logo NEXT LEVEL y un visualizador de audio que reacciona a
la música que suena en el PC (Spotify, YouTube, juegos, lo que sea). Incluye reloj, frases motivadoras que
cambian solas y fondos animados.

![Vista previa](preview.jpg)

- **20 estilos de visualizador** (se cambian en la opción *Estilo del visualizador*):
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
  11. **Disco de vinilo**: un plato que gira detrás del logo, en perspectiva, con barras en el borde.
  12. **Túnel hexagonal**: hexágonos que vienen hacia la pantalla; los cercanos siguen a los graves y los
      lejanos a los agudos, y aceleran con la música.
  13. **Fuegos artificiales**: cohetes que suben y estallan con los golpes de bajo (palmeras, anillos y
      sauces) y brillan con los agudos.
  14. **Tormenta eléctrica**: rayos que salen del contorno del logo con el bajo y arcos eléctricos que lo
      recorren.
  15. **Reactor futurista**: anillos de interfaz que giran alrededor del logo: medidor de espectro,
      segmentos que se encienden, cometas y arcos que crecen con el bajo.
  16. **Muro de puntos LED**: una pantalla de puntos de lado a lado; las columnas crecen desde el centro
      hacia arriba y hacia abajo.
  17. **Ciudad de bloques 3D**: bloques en perspectiva; la fila de delante es el espectro actual y las
      anteriores se alejan hacia el logo.
  18. **Logo en llamas**: fuego que sube desde el contorno del logo; cada zona arde más con su banda.
  19. **Espiral galáctica**: brazos de luz que giran, del centro (graves) a las puntas (agudos), con polvo de
      estrellas y ondas en cada golpe.
  20. **Lluvia digital**: gotas que caen en columnas; cada columna es una banda del espectro (más fuerte =
      más gotas, más rápidas y más largas). Deja despejados el reloj y la frase.
- **Fondos animados**: nebulosa de colores, luces de escenario, rejilla retro, luces desenfocadas (bokeh),
  estrellas (viaje espacial) o panal hexagonal, todos reaccionan a la música. También puedes dejarlo liso o poner una imagen tuya.
- **Reloj** arriba al centro con tipografía Michroma: la hora grande y, al lado, el día y la fecha en
  español separados por una línea de color. Formato 12 o 24 horas, con o sin segundos, 5 posiciones y
  tamaño ajustable (130 % por defecto).
- **Frases motivadoras de gimnasio**: 152 frases sobre entrenamiento (disciplina, pesas y repeticiones,
  sudor, mentalidad, progreso, descanso y comida, y Next Level) que rotan solas cada 5 minutos por defecto
  (configurable de 1 a 30) con una transición suave, en orden aleatorio y sin repetirse hasta haberlas
  mostrado todas (con 5 minutos, una vuelta completa dura unas 12 horas y 40 minutos). Van en letra grande y en una sola
  línea: si una frase es larga, la letra se reduce un poco para que quepa.
- **Listo para 4K**: dibuja a la resolución nativa de la pantalla (hasta 3840×2160, también con el
  escalado de Windows activado) y el logo está ampliado con IA (Real-ESRGAN), de modo que se ve nítido
  en 4K. Grosores de línea, partículas, reloj y frases escalan con la resolución,
  así que en 1080p y en 4K se ve igual de proporcionado.
- **Colores que cambian poco a poco** en un degradado suave (mezclados en OKLab para que no haya saltos ni
  tonos grisáceos). Cinco paletas: espectro, azules Next Level, neón, fuego y hielo. O colores fijos.
- El logo **late con el bajo** y tiene un aura del color actual; chispas en cada golpe de bajo, polvo
  flotante y resplandor.
- **Rotación automática de estilos (Mix)**: pasa por los 20 estilos en orden aleatorio, cambiando cada
  30 minutos por defecto (configurable de 1 a 120), con un fundido a negro de menos de 2 segundos. No repite
  ningún estilo hasta haber mostrado los 20. Cada estilo llega con sus colores, su fondo y su logo (clásico
  en los estilos 1 a 10 y plano en los 11 a 20), igual que en su versión suelta; las frases siguen su propio
  ritmo (cada 5 minutos) y el reloj no se mueve.
- **Panel con la canción que suena**: portada del álbum, título, artista, álbum y barra de progreso de lo
  que reproduces en Spotify (o en cualquier reproductor que aparezca en los controles multimedia de
  Windows). Se pone solo en la esquina que no tape el reloj, la frase ni el logo; se oculta cuando no hay
  nada sonando y muestra *En pausa* si pausas.
- El reloj, la frase y el logo se colocan solos para no taparse entre sí, también con la pantalla en vertical.
- Respeta el límite de FPS de Wallpaper Engine y se pausa cuando Wallpaper Engine lo pausa.

## Instalación

1. Descomprime el `.zip`. Dentro hay una carpeta con el mismo nombre (por ejemplo `NL-01-Barras-Silueta`
   o `NL-11-Disco-de-Vinilo`).
2. Copia esa carpeta completa (la que tiene `project.json` dentro) en
   `...\Steam\steamapps\common\wallpaper_engine\projects\myprojects\`
   Para encontrar la carpeta de Steam: en Steam, clic derecho en Wallpaper Engine →
   *Administrar → Ver archivos locales*.
3. Abre Wallpaper Engine (o reinícialo si ya estaba abierto). El fondo aparece en la pestaña **Instalado**.
4. Selecciónalo y ajusta las opciones en el panel de la derecha.

Cada versión tiene un nombre de carpeta y un título distintos, así que puedes instalar las 20 a la vez y
probarlas una por una. **`NL-00-Mix-20-Estilos`** reúne las 20: trae los dos logos y arranca con la
rotación automática y el panel de la canción encendidos. Las versiones 01 a 10 llevan el logo clásico (con brillo) y las 11 a 20 el logo
plano (NEXT azul, LEVEL blanco y mancuerna con contorno blanco). Todas tienen todas las opciones: solo
cambian el logo y los valores con los que arrancan (estilo, paleta y fondo), así que desde cualquiera
puedes pasar a cualquiera de los 20 estilos.

### Actualizar a una versión nueva

Copia la carpeta nueva encima de la que ya tenías en `myprojects` (reemplazando los archivos) y vuelve a
seleccionar el fondo. Si no ves los cambios o las opciones nuevas, reinicia Wallpaper Engine.

### Panel de la canción (Spotify)

No hace falta iniciar sesión ni dar permisos a Spotify: Wallpaper Engine lee la canción del control
multimedia de Windows (el mismo que aparece al subir el volumen). Requisitos:

- Windows 10 (versión 1809 o posterior) o Windows 11.
- La aplicación de escritorio de Spotify (o Spotify en Chrome/Edge, YouTube Music, etc.).
- En Wallpaper Engine → **Ajustes → General**, *Media integration support* activado (viene activado).
  Si allí pusiste Spotify en la lista de bloqueo (*Media blocklist*), quítalo.

Algunos reproductores no envían la duración: en ese caso el panel se muestra sin barra de progreso.

### Si el visualizador no se mueve

- Pon música y comprueba en Wallpaper Engine → **Ajustes → Audio** que el dispositivo de grabación sea
  la salida que estás usando (normalmente *Predeterminado*).
- Sube **Sensibilidad al audio** si se mueve poco, o bájala si llega siempre al máximo.

## Opciones

| Opción | Qué hace |
|---|---|
| Estilo del visualizador | Uno de los 20 estilos de arriba (con la rotación encendida, elegir uno lo muestra ya y la cuenta vuelve a empezar) |
| Rotación automática de estilos | Mezcla los 20 estilos al azar; *Cambiar de estilo cada* 1-120 minutos (30 por defecto). Con *cambiar también colores, fondo y logo* cada estilo llega con su aspecto original; si lo apagas, solo cambia el estilo. Al apagar la rotación vuelve lo que tenías elegido |
| Modo de color | Ciclo de colores (cambia solo, poco a poco) o colores fijos |
| Paleta del ciclo | Espectro (arcoíris suave), azules Next Level, neón, fuego o hielo |
| Velocidad del cambio de color | 20 = una vuelta completa a la paleta en ~1 minuto; 0 = se queda quieta |
| Degradado entre los lados y arriba/abajo | Cuánto cambia el color a lo largo del espectro (0 = todo del mismo color) |
| Color fijo principal / de las puntas | Solo en el modo de colores fijos |
| Fondo animado / intensidad | Nebulosa, escenario, rejilla retro, bokeh, estrellas, panal hexagonal o liso, y cuánto se nota |
| Color de fondo, luz reactiva, imagen de fondo | Color base, luz que late con el bajo detrás del logo, imagen tuya con ajuste de oscurecido |
| Mostrar reloj | Formato 12/24 h, segundos, fecha, posición y tamaño |
| Mostrar frases motivadoras | Cada cuántos minutos cambia (1-30), posición (automática, debajo del logo, arriba o abajo) y tamaño |
| Mostrar la canción que suena | Panel con portada, título, artista y álbum; posición (automática o una esquina) y tamaño |
| Forma del contorno | Silueta del logo, rectángulo redondeado, elipse o círculo (estilos 1, 2, 8 y 10) |
| Suavizado de la silueta | 0 = pegado al contorno exacto; más alto = curva más suave |
| Posición de los graves | A los lados (salen de los discos) o arriba y abajo |
| Cantidad de barras / grosor / altura | Densidad y tamaño del espectro (en todos los estilos) |
| Separación del logo | Distancia entre el logo y el espectro |
| Mostrar picos | Marcas del último máximo que caen despacio (barras, LED, vinilo y muro de puntos) |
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
| `js/silhouette.js` | Contorno de la silueta del logo a 11 separaciones y medidas del logo (lo genera `tools/silhouette_contours.py`) |
| `js/logos.js` | Qué logos trae la versión; el Mix añade `assets/logo-plano.png` y `js/silhouette-plano.js` |
| `assets/logo.png` | El logo con fondo transparente, ampliado ×4 con Real-ESRGAN: el clásico mide 3375×1848 (conserva el brillo exterior) y el plano 3400×1301 |
| `fonts/` | Tipografías Michroma (reloj) y Oswald (frases), con licencia SIL Open Font License (`fonts/OFL.txt`) |
| `preview.jpg` | Miniatura que muestra Wallpaper Engine |

Las 20 versiones se generan con `tools/build_variants.py` a partir de `tools/variants.json` (carpeta
`wallpaper-engine/` del repositorio); las que llevan `"logo": "plano"` toman `logo.png` y `silhouette.js`
de `logos/plano/`, y el Mix (`"logos": ["clasico", "plano"]`) lleva los dos. El contorno sale de la transparencia del logo; si cambias el logo, vuelve a generar su
silueta con `python3 tools/silhouette_contours.py logo.png silhouette.js` (necesita numpy, scipy,
scikit-image y Pillow). El visualizador lee las medidas del logo (proporción y tamaño de la parte opaca)
de ese mismo archivo, así que no hay que tocar `js/visualizer.js`.
