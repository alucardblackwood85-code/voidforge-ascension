"""
Genera next-level-visualizer/js/silhouette.js: el contorno de la silueta del logo, desplazado hacia
fuera a varias distancias (separación del logo), para que el espectro siga la forma de la mancuerna.

  python3 silhouette_contours.py [logo.png salida.js] [--round radio_de_redondeo]

Sin rutas usa el logo clásico (next-level-visualizer/assets/logo.png → js/silhouette.js). Para otro logo,
p. ej.: python3 silhouette_contours.py logos/plano/logo.png logos/plano/silhouette.js

- Silueta = píxeles con alfa > 128 de assets/logo.png (huecos interiores rellenos).
- Para cada separación d: contorno de (silueta dilatada d) cerrada con un disco de radio c, es decir,
  las esquinas cóncavas se redondean con radio c para que las barras no se crucen.
- Coordenadas en unidades de medio ancho del logo opaco, centradas, sentido horario en pantalla,
  empezando en el cruce con el semieje +x. Cada nivel se remuestrea a POINTS puntos por longitud de arco.
- También guarda las medidas del logo (logo.aspect, logo.solidW, logo.solidH) que usa visualizer.js.
  El logo opaco debe estar centrado en la imagen.
Requiere numpy, scipy, scikit-image y Pillow.
"""
import base64
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
WALL = os.path.join(HERE, '..', 'next-level-visualizer')
ARGS = sys.argv[1:]
ROUND = 0.06  # radio de redondeo (unidades de medio ancho)
if '--round' in ARGS:
    i = ARGS.index('--round')
    ROUND = float(ARGS[i + 1])
    del ARGS[i:i + 2]
LOGO = os.path.abspath(ARGS[0]) if len(ARGS) > 0 else os.path.join(WALL, 'assets', 'logo.png')
OUT = os.path.abspath(ARGS[1]) if len(ARGS) > 1 else os.path.join(WALL, 'js', 'silhouette.js')
GAPS = [round(0.03 * j, 2) for j in range(11)]             # 0 … 0.30, igual que el deslizador "Separación"
POINTS = 512
SCALE = 20000  # int16: coordenada * SCALE


def resample_closed(x, y, n):
    seg = np.hypot(np.diff(x, append=x[0]), np.diff(y, append=y[0]))
    cum = np.concatenate([[0], np.cumsum(seg)])
    t = np.arange(n) / n * cum[-1]
    xc, yc = np.append(x, x[0]), np.append(y, y[0])
    return np.interp(t, cum, xc), np.interp(t, cum, yc)


def main():
    alpha = np.array(Image.open(LOGO).getchannel('A'))
    sil = ndi.binary_fill_holes(alpha > 128)
    ys, xs = np.where(sil)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    half = (xs.max() - xs.min()) / 2
    ih, iw = alpha.shape
    logo = {
        'aspect': ih / iw,                                      # alto / ancho de la imagen
        'solidW': (xs.max() - xs.min() + 1) / iw,               # fracción del ancho ocupada por el logo opaco
        'solidH': (ys.max() - ys.min() + 1) / (xs.max() - xs.min() + 1),  # medio alto / medio ancho
    }
    off = (cx - (iw - 1) / 2, cy - (ih - 1) / 2)
    if max(abs(off[0]), abs(off[1])) > 0.01 * iw:
        sys.exit(f'El logo opaco no está centrado en la imagen (desvío {off[0]:.0f}, {off[1]:.0f} px)')
    pad = int(half * (max(GAPS) + ROUND) + 40)
    sil = np.pad(sil, pad)
    cx, cy = cx + pad, cy + pad
    dist_out = ndi.distance_transform_edt(~sil)
    c = ROUND * half

    levels = []
    for d in GAPS:
        region = dist_out <= d * half + c
        inner = ndi.distance_transform_edt(region)
        contours = measure.find_contours(inner, max(c, 0.5))
        cont = max(contours, key=len)
        x = (cont[:, 1] - cx) / half
        y = (cont[:, 0] - cy) / half
        if x[0] == x[-1] and y[0] == y[-1]:
            x, y = x[:-1], y[:-1]
        # sentido horario en pantalla (y hacia abajo) = área de Gauss positiva
        if np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y) < 0:
            x, y = x[::-1], y[::-1]
        # suavizado mínimo del escalonado de píxeles
        x = ndi.gaussian_filter1d(x, 2, mode='wrap')
        y = ndi.gaussian_filter1d(y, 2, mode='wrap')
        # empezar en el cruce con el semieje +x (y pasa de negativo a positivo con x > 0)
        best = None
        for i in range(len(x)):
            j = (i + 1) % len(x)
            if y[i] < 0 <= y[j] and x[i] > 0:
                fr = -y[i] / (y[j] - y[i])
                xi = x[i] + (x[j] - x[i]) * fr
                if best is None or xi > best[1]:
                    best = (j, xi)
        j0, x0 = best
        x = np.concatenate([[x0], np.roll(x, -j0)])
        y = np.concatenate([[0.0], np.roll(y, -j0)])
        rx, ry = resample_closed(x, y, POINTS)
        levels.append((rx, ry))
        print(f'separación {d:.2f}: {len(cont)} px de contorno, extensión x={np.abs(rx).max():.3f} y={np.abs(ry).max():.3f}')

    data = np.empty(len(GAPS) * POINTS * 2, dtype='<i2')
    for li, (rx, ry) in enumerate(levels):
        o = li * POINTS * 2
        data[o:o + POINTS * 2:2] = np.round(rx * SCALE)
        data[o + 1:o + POINTS * 2:2] = np.round(ry * SCALE)
    b64 = base64.b64encode(data.tobytes()).decode()
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// Generado por wallpaper-engine/tools/silhouette_contours.py: no editar a mano.\n')
        f.write('// Contorno de la silueta del logo a distintas separaciones (int16 x,y * %d).\n' % SCALE)
        f.write('window.NL_SILHOUETTE = {\n')
        f.write('  gaps: [%s],\n' % ', '.join('%.2f' % g for g in GAPS))
        f.write('  points: %d,\n  scale: %d,\n  round: %.3f,\n' % (POINTS, SCALE, ROUND))
        f.write('  logo: { aspect: %.5f, solidW: %.5f, solidH: %.5f },\n' % (logo['aspect'], logo['solidW'], logo['solidH']))
        f.write("  data: '%s',\n};\n" % b64)
    print('escrito', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
