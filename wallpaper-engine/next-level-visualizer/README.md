# Next Level · Spectrum Visualizer (Wallpaper Engine)

Fondo animado para **Wallpaper Engine** con un espectro de audio que sigue la silueta del logo NEXT LEVEL
y reacciona a la música que suena en el PC (Spotify, YouTube, juegos, lo que sea).

![Vista previa](preview.jpg)

- Barras que siguen el contorno real de la mancuerna (discos, escalones y texto), calculado a partir de la
  transparencia del logo. También hay rectángulo redondeado, elipse y círculo.
- **Colores que cambian poco a poco**: el espectro recorre una paleta en bucle con un degradado suave (se
  mezcla en el espacio de color OKLab para que no haya saltos ni tonos grisáceos). Cinco paletas: espectro,
  azules Next Level, neón, fuego y hielo. O colores fijos si lo prefieres.
- Espejo en 4 cuadrantes: los **graves salen de los discos** y los agudos van arriba y abajo. La mitad
  izquierda usa el canal izquierdo y la derecha el derecho.
- El logo **late con el bajo** y tiene un aura del color de las barras.
- Chispas en cada golpe de bajo, polvo flotante, resplandor (bloom) y luz de fondo reactiva.
- En silencio queda una onda suave en vez de quedarse muerto (se puede desactivar).
- Respeta el límite de FPS de Wallpaper Engine y se pausa cuando Wallpaper Engine lo pausa.

## Instalación

1. Copia la carpeta `next-level-visualizer` completa (con `project.json` dentro) en
   `...\Steam\steamapps\common\wallpaper_engine\projects\myprojects\`
   Para encontrar la carpeta de Steam: en Steam, clic derecho en Wallpaper Engine →
   *Administrar → Ver archivos locales*.
2. Abre Wallpaper Engine (o reinícialo si ya estaba abierto). El fondo aparece en la pestaña
   **Instalado** como *Next Level · Spectrum Visualizer*.
3. Selecciónalo y ajusta las opciones en el panel de la derecha.

### Actualizar a una versión nueva

Copia la carpeta nueva encima de la que ya tenías en `myprojects` (reemplazando los archivos) y vuelve a
seleccionar el fondo. Si no ves los cambios o las opciones nuevas, reinicia Wallpaper Engine.

### Si las barras no se mueven

- Pon música y comprueba en Wallpaper Engine → **Ajustes → Audio** que el dispositivo de grabación sea
  la salida que estás usando (normalmente *Predeterminado*).
- Sube **Sensibilidad al audio** si las barras se mueven poco, o bájala si llegan siempre al máximo.

## Opciones

| Opción | Qué hace |
|---|---|
| Modo de color | Ciclo de colores (cambia solo, poco a poco) o colores fijos |
| Paleta del ciclo | Espectro (arcoíris suave), azules Next Level, neón, fuego o hielo |
| Velocidad del cambio de color | 20 = una vuelta completa a la paleta en ~1 minuto; 0 = se queda quieta |
| Degradado entre los lados y arriba/abajo | Cuánto cambia el color a lo largo del contorno (0 = todo del mismo color) |
| Color fijo de las barras / de las puntas | Solo en el modo de colores fijos: base y punta de cada barra |
| Forma del espectro | Silueta del logo, rectángulo redondeado, elipse o círculo |
| Suavizado de la silueta | 0 = pegado al contorno exacto; más alto = curva más suave |
| Estilo | Barras, onda rellena o ambas |
| Posición de los graves | A los lados (salen de los discos) o arriba y abajo |
| Cantidad / grosor / altura de las barras | Densidad y tamaño del espectro |
| Separación del logo | Distancia entre el logo y la base de las barras |
| Mostrar picos | Puntos que marcan el último máximo de cada barra y caen despacio |
| Barras también hacia dentro | Reflejo corto de cada barra hacia el logo |
| Giro del espectro | Hace girar el espectro alrededor del logo (negativo = al otro lado) |
| Sensibilidad / suavizado / realce de agudos | Cómo responde a la música |
| Tamaño, pulso y aura del logo | El logo se reduce solo si el espectro no cabe en la pantalla |
| Resplandor, partículas, sacudida | Efectos |
| Color de fondo, luz reactiva, imagen de fondo | Fondo liso o una imagen tuya, con ajuste de oscurecido |

## Probarlo en el navegador

Abre `index.html` en Chrome o Edge: arranca con audio simulado. Haz clic o arrastra un archivo de audio
para probarlo con una canción. También acepta opciones en la URL, por ejemplo
`index.html?shape=ellipse&palette=neon&style=both`.

## Archivos

| Archivo | Uso |
|---|---|
| `project.json` | Definición del fondo y de sus opciones para Wallpaper Engine |
| `index.html`, `js/visualizer.js` | El visualizador (canvas 2D, sin dependencias) |
| `js/silhouette.js` | Contorno de la silueta del logo a 11 separaciones (lo genera `../tools/silhouette_contours.py`) |
| `assets/logo.png` | Logo con el fondo negro quitado (transparente, conserva el brillo exterior) |
| `preview.jpg` | Miniatura que muestra Wallpaper Engine |

El contorno sale de la transparencia de `assets/logo.png` (píxeles con alfa > 50 %). Si cambias el logo,
vuelve a generar `js/silhouette.js` con `python3 ../tools/silhouette_contours.py` (necesita numpy, scipy,
scikit-image y Pillow) y revisa las constantes `LOGO_*` del principio de `js/visualizer.js`.
