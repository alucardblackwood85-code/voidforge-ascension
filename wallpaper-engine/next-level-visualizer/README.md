# Next Level · Spectrum Visualizer (Wallpaper Engine)

Fondo animado para **Wallpaper Engine** con un espectro de audio que rodea el logo NEXT LEVEL y reacciona
a la música que suena en el PC (Spotify, YouTube, juegos, lo que sea).

![Vista previa](preview.jpg)

- Barras alrededor de la silueta de la mancuerna (o en elipse o en círculo), con espejo en 4 cuadrantes:
  los **graves salen de los discos** y los agudos van arriba y abajo. La mitad izquierda usa el canal
  izquierdo y la derecha el derecho.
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

### Si las barras no se mueven

- Pon música y comprueba en Wallpaper Engine → **Ajustes → Audio** que el dispositivo de grabación sea
  la salida que estás usando (normalmente *Predeterminado*).
- Sube **Sensibilidad al audio** si las barras se mueven poco, o bájala si llegan siempre al máximo.

## Opciones

| Opción | Qué hace |
|---|---|
| Color de las barras / de las puntas | Las barras van del primer color en la base al segundo en la punta (por defecto, el azul y el plateado del logo) |
| Modo arcoíris | Colores que recorren el contorno |
| Forma del espectro | Contorno del logo, elipse o círculo |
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
`index.html?shape=ellipse&rainbow=true&style=both`.

## Archivos

| Archivo | Uso |
|---|---|
| `project.json` | Definición del fondo y de sus opciones para Wallpaper Engine |
| `index.html`, `js/visualizer.js` | El visualizador (canvas 2D, sin dependencias) |
| `assets/logo.png` | Logo con el fondo negro quitado (transparente, conserva el brillo exterior) |
| `preview.jpg` | Miniatura que muestra Wallpaper Engine |

El contorno de las barras está ajustado a la silueta de este logo (constantes `SHAPES` y `LOGO_*` al
principio de `js/visualizer.js`). Si cambias `assets/logo.png` por otro logo con otras proporciones, hay
que recalcularlas.
