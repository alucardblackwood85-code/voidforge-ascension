/*
 * Next Level · Spectrum Visualizer
 * Fondo web para Wallpaper Engine: espectro de audio alrededor del logo.
 *
 * - Audio: window.wallpaperRegisterAudioListener (128 valores: 0-63 canal izq., 64-127 canal der.).
 * - Opciones: window.wallpaperPropertyListener (ver project.json).
 * - Forma "Silueta del logo": js/silhouette.js (generado por wallpaper-engine/tools/silhouette_contours.py).
 * - Fuera de Wallpaper Engine (abriendo index.html en un navegador) arranca en modo vista previa
 *   con audio simulado; haz clic o arrastra un archivo de audio para probar con música real.
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Logo (assets/logo.png mide 1125x616, logo opaco centrado y fondo transparente)
  // ---------------------------------------------------------------------------
  const LOGO_SRC = 'assets/logo.png';
  const LOGO_ASPECT = 616 / 1125;   // alto / ancho de la imagen
  const LOGO_SOLID_W = 1083 / 1125; // fracción del ancho ocupada por el logo opaco

  // Formas geométricas alternativas, en unidades de medio ancho del logo opaco
  // (ajustadas para encerrar la silueta de la mancuerna con el área mínima).
  const SHAPES = {
    rounded: { rx: 1.001, ry: 0.388, n: 4 }, // superelipse: rectángulo redondeado
    ellipse: { rx: 1.138, ry: 0.463, n: 2 },
    circle: { rx: 1.001, ry: 1.001, n: 2 },
  };

  // Paletas del modo "Ciclo de colores". Son cíclicas (el último color enlaza con el primero) y
  // se interpolan en el espacio OKLab, así el paso de un color al siguiente es un degradado suave.
  const PALETTES = {
    spectrum: ['#ff2d55', '#ff8a00', '#ffd60a', '#34e36b', '#00d4ff', '#2d6bff', '#a64dff'],
    nextlevel: ['#1e8fff', '#00d9ff', '#4f6bff', '#9d4dff', '#2bb5ff'],
    neon: ['#ff2bd6', '#8a2bff', '#2b6bff', '#00f0ff', '#2bffc8', '#6a6bff'],
    fire: ['#ff1f1f', '#ff6a00', '#ffc400', '#ff3d7f'],
    ice: ['#00c2ff', '#0066ff', '#00ffd5', '#7ab8ff'],
  };

  // ---------------------------------------------------------------------------
  // Configuración (valores por defecto = los de project.json)
  // ---------------------------------------------------------------------------
  const cfg = {
    colormode: 'cycle',
    palette: 'spectrum',
    colorspeed: 20,
    colorspread: 40,
    color1: [0.12, 0.56, 1.0],
    color2: [0.92, 0.96, 1.0],
    shape: 'logo',
    contoursmooth: 25,
    bassat: 'sides',
    barcount: 180,
    barwidth: 55,
    barlength: 65,
    gap: 15,
    style: 'bars',
    peaks: true,
    inward: false,
    spin: 0,
    sensitivity: 100,
    smoothing: 55,
    trebleboost: 100,
    logosize: 48,
    logopulse: 8,
    logoglow: 70,
    bloom: 60,
    particles: true,
    particleamount: 50,
    shake: false,
    idle: true,
    bgcolor: [0.008, 0.016, 0.035],
    bgimage: '',
    bgdim: 60,
    bgspot: true,
  };

  // tipo de cada opción → cómo se interpreta y qué hay que reconstruir
  const PROPS = {
    colormode: ['str', ''], palette: ['str', 'pal'], colorspeed: ['num', ''], colorspread: ['num', ''],
    color1: ['color', ''], color2: ['color', ''],
    shape: ['str', 'geo'], contoursmooth: ['num', 'geo'], bassat: ['str', ''],
    barcount: ['int', 'geo'], barwidth: ['num', 'geo'], barlength: ['num', 'geo'], gap: ['num', 'geo'],
    style: ['str', ''], peaks: ['bool', ''], inward: ['bool', ''], spin: ['num', ''],
    sensitivity: ['num', ''], smoothing: ['num', ''], trebleboost: ['num', ''],
    logosize: ['num', 'geo'], logopulse: ['num', 'geo'], logoglow: ['num', ''],
    bloom: ['num', ''], particles: ['bool', 'dust'], particleamount: ['num', 'dust'], shake: ['bool', ''],
    idle: ['bool', ''], bgcolor: ['color', 'bg'], bgimage: ['file', 'bg'], bgdim: ['num', 'bg'],
    bgspot: ['bool', ''],
  };

  // ---------------------------------------------------------------------------
  // Lienzos
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const mk = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [fx, fctx] = mk();         // capa de barras / onda / chispas
  // resplandor (bloom): cadena de reducciones a 1/4, 1/8 y 1/16 de resolución
  const bloomLevels = [mk(), mk(), mk()];
  const [bg, bgctx] = mk();        // fondo estático
  const [auraMask, amctx] = mk();  // silueta difuminada del logo
  const [auraTint, atctx] = mk();  // silueta coloreada (cada fotograma)
  const supportsFilter = typeof ctx.filter === 'string';

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0;
  const logoImg = new Image();
  let logoReady = false;
  let bgImg = null;
  const SIL = decodeSilhouette(window.NL_SILHOUETTE);

  let logoW = 0, logoH = 0, sw = 0, unit = 1;
  let N = 0, barW = 4, minLen = 2, maxLen = 100;
  // por barra: base, normal, posición en cuadrantes (0-4: 0 = derecha, 1 = abajo, 2 = izquierda, 3 = arriba)
  let baseX, baseY, normX, normY, arcU, disp, sm, peak, peakHold, tipX, tipY;
  const dirty = { geo: true, bg: true, aura: true, dust: true, pal: true };

  const audio = new Float32Array(128);
  let bassEnv = 0, bassAvg = 0.1, energyEnv = 0, shakeAmp = 0, lastBeat = 0;
  let silentFor = 10, idleMix = 1, spinOffset = 0, time = 0;
  let colorPhase = 0, cycleMode = true, accent = [0.12, 0.56, 1.0];
  let paused = false, fpsLimit = 0, lastFrame = 0;
  const sparks = [];
  let dust = [];

  // ---------------------------------------------------------------------------
  // Utilidades de color
  // ---------------------------------------------------------------------------
  const WHITE = [1, 1, 1];
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const to255 = (v) => Math.round(clamp01(v) * 255);
  const rgba = (c, a = 1) => `rgba(${to255(c[0])},${to255(c[1])},${to255(c[2])},${a})`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const parseColor = (s) => {
    const p = String(s).trim().split(/[\s,]+/).map(Number);
    return p.length >= 3 && p.every((v) => !Number.isNaN(v)) ? p.slice(0, 3).map(clamp01) : null;
  };
  const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function rgbToOklab(rgb) {
    const [r, g, b] = rgb.map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    ];
  }
  function oklabToRgb([L, A, B]) {
    const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
    const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
    const s = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3);
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ].map((c) => clamp01(toGamma(c)));
  }

  // Tabla de la paleta activa: 1024 colores de un degradado cíclico (Catmull-Rom en OKLab)
  const LUT_N = 1024;
  const lut = new Float32Array(LUT_N * 3);
  const catmull = (a, b, c, d, t) =>
    0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function buildPalette() {
    const keys = (PALETTES[cfg.palette] || PALETTES.spectrum).map((h) => rgbToOklab(hexToRgb(h)));
    const K = keys.length;
    for (let i = 0; i < LUT_N; i++) {
      const t = (i / LUT_N) * K, j = Math.floor(t), u = t - j;
      const p0 = keys[(j - 1 + K) % K], p1 = keys[j % K], p2 = keys[(j + 1) % K], p3 = keys[(j + 2) % K];
      const rgb = oklabToRgb([0, 1, 2].map((d) => catmull(p0[d], p1[d], p2[d], p3[d], u)));
      lut[i * 3] = rgb[0]; lut[i * 3 + 1] = rgb[1]; lut[i * 3 + 2] = rgb[2];
    }
    dirty.pal = false;
  }
  function paletteColor(p) {
    p -= Math.floor(p);
    const x = p * LUT_N, i = x | 0, f = x - i, a = i * 3, b = ((i + 1) % LUT_N) * 3;
    return [lut[a] + (lut[b] - lut[a]) * f, lut[a + 1] + (lut[b + 1] - lut[a + 1]) * f, lut[a + 2] + (lut[b + 2] - lut[a + 2]) * f];
  }
  // color del ciclo en un punto del contorno (u: 0 = lados … 1 = arriba/abajo, simétrico)
  function cycleColorAt(u) {
    const g = Math.sin((u * Math.PI) / 2);
    return paletteColor(colorPhase + (cfg.colorspread / 100) * 0.5 * g * g);
  }

  // ---------------------------------------------------------------------------
  // Opciones de usuario
  // ---------------------------------------------------------------------------
  function applyProp(key, value) {
    const def = PROPS[key];
    if (!def) return;
    const [type, rebuild] = def;
    switch (type) {
      case 'color': { const c = parseColor(value); if (c) cfg[key] = c; break; }
      case 'bool': cfg[key] = value === true || value === 'true' || value === '1'; break;
      case 'int': { const n = parseInt(value, 10); if (!Number.isNaN(n)) cfg[key] = n; break; }
      case 'num': { const n = parseFloat(value); if (!Number.isNaN(n)) cfg[key] = n; break; }
      case 'file': cfg[key] = value ? String(value) : ''; loadBackgroundImage(); break;
      default: cfg[key] = String(value);
    }
    if (key === 'shape' && cfg.shape === 'contour') cfg.shape = 'logo'; // valor de la versión 1
    for (const r of rebuild.split(' ')) if (r) dirty[r] = true;
  }

  function loadBackgroundImage() {
    if (!cfg.bgimage) { bgImg = null; dirty.bg = true; return; }
    let src = cfg.bgimage;
    // Wallpaper Engine entrega una ruta local (se antepone file:///); también se acepta una URL.
    if (!/^(file|https?|data|blob):/i.test(src)) {
      src = 'file:///' + src.replace(/\\/g, '/').replace(/^\/+/, '');
    }
    const img = new Image();
    img.onload = () => { if (cfg.bgimage) { bgImg = img; dirty.bg = true; } };
    img.onerror = () => { bgImg = null; dirty.bg = true; };
    img.src = src;
  }

  window.wallpaperPropertyListener = {
    applyUserProperties(props) {
      for (const key in props) {
        if (props[key] && 'value' in props[key]) applyProp(key, props[key].value);
      }
    },
    applyGeneralProperties(props) {
      if (props.fps !== undefined) fpsLimit = Math.max(0, Number(props.fps) || 0);
    },
    setPaused(isPaused) {
      paused = !!isPaused;
      if (!paused) lastFrame = performance.now();
    },
  };

  // Permite probar opciones desde la URL: index.html?shape=ellipse&palette=neon
  new URLSearchParams(location.search).forEach((v, k) => applyProp(k.toLowerCase(), v));

  // ---------------------------------------------------------------------------
  // Audio
  // ---------------------------------------------------------------------------
  function onAudio(arr) {
    const sens = cfg.sensitivity / 100;
    for (let i = 0; i < 128; i++) {
      const v = arr[i];
      audio[i] = (v > 0 ? Math.min(v, 1.5) : 0) * sens;
    }
    // Detección de golpes de bajo con los datos nuevos (~30 veces por segundo)
    let b = 0;
    for (let i = 0; i < 6; i++) b += audio[i] + audio[64 + i];
    b /= 12;
    bassAvg += (b - bassAvg) * 0.05;
    const now = performance.now();
    if (b > bassAvg * 1.3 + 0.04 && b > 0.18 && now - lastBeat > 170) {
      lastBeat = now;
      onBeat(Math.max(0.35, Math.min(1, (b - bassAvg) / Math.max(0.15, bassAvg))));
    }
  }

  function onBeat(strength) {
    if (cfg.shake) shakeAmp = Math.max(shakeAmp, strength);
    if (!cfg.particles || !N) return;
    const amt = cfg.particleamount / 100;
    const count = Math.round((4 + 34 * amt) * strength);
    for (let i = 0; i < count; i++) {
      // de tres barras al azar, la chispa sale de la más alta
      let k = (Math.random() * N) | 0;
      for (let j = 0; j < 2; j++) { const c = (Math.random() * N) | 0; if (sm[c] > sm[k]) k = c; }
      spawnSpark(k, 0.5 + strength);
    }
  }

  // ---------------------------------------------------------------------------
  // Geometría
  // ---------------------------------------------------------------------------
  function decodeSilhouette(d) {
    if (!d || !d.data) return null;
    const bin = atob(d.data), n = bin.length >> 1, data = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8);
      if (v & 0x8000) v -= 0x10000;
      data[i] = v / d.scale;
    }
    return { gaps: d.gaps, P: d.points, data };
  }

  // suavizado gaussiano de una curva cerrada (sigma en número de puntos)
  function smoothClosed(a, sigma) {
    const n = a.length, r = Math.min(n >> 1, Math.ceil(sigma * 3)), out = new Float64Array(n);
    const w = [];
    let sum = 0;
    for (let k = -r; k <= r; k++) { const v = Math.exp(-(k * k) / (2 * sigma * sigma)); w.push(v); sum += v; }
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += a[(i + k + n) % n] * w[k + r];
      out[i] = acc / sum;
    }
    return out;
  }

  // Contorno base (sin cerrar) en unidades de medio ancho del logo, sentido horario en pantalla,
  // empezando en el semieje +x. Devuelve también el suavizado con el que se calculan las normales.
  function outline(gapK) {
    if (cfg.shape === 'logo' && SIL) {
      const { gaps, P, data } = SIL;
      const li = Math.max(0, Math.min(gaps.length - 1, gapK / (gaps[1] - gaps[0])));
      const l0 = Math.min(gaps.length - 2, Math.floor(li)), fr = li - l0;
      let x = new Float64Array(P), y = new Float64Array(P);
      for (let i = 0; i < P; i++) {
        const a = (l0 * P + i) * 2, b = a + P * 2;
        x[i] = data[a] + (data[b] - data[a]) * fr;
        y[i] = data[a + 1] + (data[b + 1] - data[a + 1]) * fr;
      }
      const sigma = clamp01(cfg.contoursmooth / 100) * 24;
      if (sigma > 0.3) { x = smoothClosed(x, sigma); y = smoothClosed(y, sigma); }
      return { x, y, normalSigma: 7 + sigma * 0.5 };
    }
    const shape = SHAPES[cfg.shape] || SHAPES.rounded;
    const M = 2048, e = 2 / shape.n;
    const rx = shape.rx + gapK, ry = shape.ry + gapK;
    const x = new Float64Array(M), y = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      const t = (i / M) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      x[i] = rx * Math.sign(c) * Math.pow(Math.abs(c), e);
      y[i] = ry * Math.sign(s) * Math.pow(Math.abs(s), e);
    }
    return { x, y, normalSigma: 3 };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(window.innerWidth * dpr));
    H = Math.max(1, Math.round(window.innerHeight * dpr));
    cx = W / 2; cy = H / 2;
    canvas.width = fx.width = bg.width = W;
    canvas.height = fx.height = bg.height = H;
    bloomLevels.forEach(([c], i) => {
      const d = 4 << i;
      c.width = Math.max(1, Math.round(W / d));
      c.height = Math.max(1, Math.round(H / d));
    });
    dirty.geo = dirty.bg = dirty.dust = true;
  }

  function buildGeometry() {
    const pulseK = 1 + Math.max(0, cfg.logopulse) / 100;
    const gapK = Math.max(0, Math.min(100, cfg.gap)) / 100 * 0.3;
    const lenK = Math.max(0.05, cfg.barlength / 100 * 0.75);
    const { x, y, normalSigma } = outline(gapK);
    const M = x.length;

    // tamaño pedido, reducido si el contorno + barras no caben en pantalla
    let ex = 0, ey = 0;
    for (let i = 0; i < M; i++) { ex = Math.max(ex, Math.abs(x[i])); ey = Math.max(ey, Math.abs(y[i])); }
    const base = Math.min(W, H * 16 / 9);
    sw = base * cfg.logosize / 100 * LOGO_SOLID_W / 2;
    const margin = 4 * dpr;
    const fitH = (H / 2 - margin) / (ey * pulseK + lenK);
    const fitW = (W / 2 - margin) / (ex * pulseK + lenK);
    sw = Math.max(10, Math.min(sw, fitH, fitW));
    logoW = sw * 2 / LOGO_SOLID_W;
    logoH = logoW * LOGO_ASPECT;
    unit = Math.max(0.3, sw / 440);
    maxLen = lenK * sw;

    // normales del contorno suavizado (evita que las barras se crucen en las esquinas hacia dentro)
    const sx = smoothClosed(x, normalSigma), sy = smoothClosed(y, normalSigma);
    const nX = new Float64Array(M), nY = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      const a = (i - 1 + M) % M, b = (i + 1) % M;
      let tx = sx[b] - sx[a], ty = sy[b] - sy[a];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      nX[i] = ty; nY[i] = -tx; // sentido horario en pantalla → normal hacia fuera
    }

    // polilínea cerrada en píxeles y longitud acumulada
    const px = new Float64Array(M + 1), py = new Float64Array(M + 1), cum = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) {
      px[i] = x[i % M] * sw; py[i] = y[i % M] * sw;
      if (i) cum[i] = cum[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
    }
    const perimeter = cum[M];

    // dónde cruza el contorno los ejes: abajo (u=1), izquierda (u=2), arriba (u=3)
    const anchors = [0, 0.25, 0.5, 0.75, 1];
    for (let i = 0; i < M; i++) {
      const x0 = px[i], x1 = px[i + 1], y0 = py[i], y1 = py[i + 1];
      const at = (fr) => (cum[i] + (cum[i + 1] - cum[i]) * fr) / perimeter;
      if (x0 > 0 && x1 <= 0 && y0 > 0) anchors[1] = at(x0 / (x0 - x1));
      if (y0 > 0 && y1 <= 0 && x0 < 0) anchors[2] = at(y0 / (y0 - y1));
      if (x0 < 0 && x1 >= 0 && y0 < 0) anchors[3] = at(-x0 / (x1 - x0));
    }

    // barras repartidas a la misma distancia a lo largo del contorno
    const n = Math.max(16, Math.min(720, Math.round(cfg.barcount)));
    if (n !== N) {
      N = n;
      const f = () => new Float32Array(N);
      baseX = f(); baseY = f(); normX = f(); normY = f(); arcU = f();
      disp = f(); sm = f(); peak = f(); peakHold = f(); tipX = f(); tipY = f();
    }
    let j = 0;
    for (let k = 0; k < N; k++) {
      const s = (k + 0.5) / N, target = s * perimeter;
      while (j < M - 1 && cum[j + 1] < target) j++;
      const fr = (target - cum[j]) / (cum[j + 1] - cum[j] || 1);
      const j1 = (j + 1) % M;
      let nx = nX[j] + (nX[j1] - nX[j]) * fr, ny = nY[j] + (nY[j1] - nY[j]) * fr;
      const nl = Math.hypot(nx, ny) || 1;
      baseX[k] = px[j] + (px[j + 1] - px[j]) * fr;
      baseY[k] = py[j] + (py[j + 1] - py[j]) * fr;
      normX[k] = nx / nl; normY[k] = ny / nl;
      let q = 0;
      while (q < 3 && s >= anchors[q + 1]) q++;
      arcU[k] = q + (s - anchors[q]) / (anchors[q + 1] - anchors[q]);
    }

    const spacing = perimeter / N;
    barW = Math.max(1, Math.min(48 * dpr, spacing * Math.max(5, cfg.barwidth) / 100));
    minLen = barW * 0.35 + 1.5 * dpr;
    dirty.geo = false;
  }

  function buildBackground() {
    const g = bgctx;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = rgba(cfg.bgcolor);
    g.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      const s = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
      const iw = bgImg.naturalWidth * s, ih = bgImg.naturalHeight * s;
      g.drawImage(bgImg, (W - iw) / 2, (H - ih) / 2, iw, ih);
      g.fillStyle = `rgba(0,0,0,${clamp01(cfg.bgdim / 100)})`;
      g.fillRect(0, 0, W, H);
    }
    const r = Math.hypot(W, H) / 2;
    const lift = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    lift.addColorStop(0, 'rgba(150,180,255,0.05)');
    lift.addColorStop(0.55, 'rgba(150,180,255,0.012)');
    lift.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lift;
    g.fillRect(0, 0, W, H);
    const vig = g.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.05);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.78)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
    dirty.bg = false;
  }

  function buildAura() {
    if (!logoReady) return;
    const w = 420, h = Math.round(w * LOGO_ASPECT), pad = 70;
    auraMask.width = auraTint.width = w + pad * 2;
    auraMask.height = auraTint.height = h + pad * 2;
    amctx.clearRect(0, 0, auraMask.width, auraMask.height);
    if (supportsFilter) amctx.filter = 'blur(16px)';
    amctx.drawImage(logoImg, pad, pad, w, h);
    amctx.filter = 'none';
    amctx.globalCompositeOperation = 'source-in';
    amctx.fillStyle = '#fff';
    amctx.fillRect(0, 0, auraMask.width, auraMask.height);
    amctx.globalCompositeOperation = 'source-over';
    auraMask.logoW = w;
    dirty.aura = false;
  }

  function buildDust() {
    dust = [];
    if (!cfg.particles) { dirty.dust = false; return; }
    const count = Math.round((30 + 130 * cfg.particleamount / 100) * Math.min(2, (W * H) / (1920 * 1080 * dpr * dpr) + 0.4));
    for (let i = 0; i < count; i++) dust.push(newDust(true));
    dirty.dust = false;
  }

  function newDust(anywhere) {
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 10 * dpr,
      r: (0.6 + Math.random() * 1.8) * dpr,
      vy: -(5 + Math.random() * 20) * dpr,
      ph: Math.random() * Math.PI * 2,
      tint: Math.random(),
    };
  }

  // ---------------------------------------------------------------------------
  // Partículas
  // ---------------------------------------------------------------------------
  function spawnSpark(k, power, S = 1) {
    if (sparks.length > 700) return;
    const len = minLen + sm[k] * maxLen;
    const sp = (110 + Math.random() * 330 * power) * unit;
    const jitter = (Math.random() - 0.5) * 0.7;
    const dx = normX[k] - normY[k] * jitter, dy = normY[k] + normX[k] * jitter;
    sparks.push({
      x: cx + baseX[k] * S + normX[k] * len,
      y: cy + baseY[k] * S + normY[k] * len,
      vx: dx * sp, vy: dy * sp,
      life: 0, max: 0.45 + Math.random() * 0.9,
      w: (0.8 + Math.random() * 1.6) * unit * dpr,
      tint: Math.random(), u: arcU[k],
    });
  }

  // ---------------------------------------------------------------------------
  // Actualización
  // ---------------------------------------------------------------------------
  function update(dt) {
    time += dt;
    if (cfg.spin) spinOffset = (((spinOffset + (cfg.spin / 100) * 0.04 * dt) % 1) + 1) % 1;
    // velocidad 20 → una vuelta completa a la paleta en ~1 minuto
    colorPhase = (colorPhase + dt * Math.max(0, cfg.colorspeed) / 100 * 0.08) % 1;

    let b = 0, e = 0;
    for (let i = 0; i < 6; i++) b += audio[i] + audio[64 + i];
    for (let i = 0; i < 128; i++) e += audio[i];
    b /= 12; e /= 128;
    bassEnv += (b - bassEnv) * (1 - Math.exp(-(b > bassEnv ? 30 : 6) * dt));
    energyEnv += (e - energyEnv) * (1 - Math.exp(-4 * dt));

    silentFor = e < 0.004 ? silentFor + dt : 0;
    const idleTarget = cfg.idle && silentFor > 1.2 ? 1 : 0;
    idleMix += (idleTarget - idleMix) * (1 - Math.exp(-2.5 * dt));

    const boost = Math.max(0, cfg.trebleboost) / 100;
    const kDown = 18 - 15.5 * clamp01(cfg.smoothing / 100);
    const aUp = 1 - Math.exp(-32 * dt), aDown = 1 - Math.exp(-kDown * dt);
    const bassTopBottom = cfg.bassat === 'topbottom';

    for (let k = 0; k < N; k++) {
      let u = arcU[k] + spinOffset * 4;
      u -= Math.floor(u / 4) * 4;
      // espejo en 4 cuadrantes: graves en los extremos del eje horizontal, agudos arriba/abajo
      const q = u % 2;
      let f = q < 1 ? q : 2 - q;
      if (bassTopBottom) f = 1 - f;
      const o = u > 1 && u < 3 ? 0 : 64; // mitad izquierda = canal izquierdo
      const x = f * 63, i = x | 0, fr = x - i;
      let v = audio[o + i] + (audio[o + Math.min(63, i + 1)] - audio[o + i]) * fr;
      v *= 1 + boost * 1.6 * Math.pow(f, 1.3);
      v = 1 - Math.exp(-2.1 * v);
      if (idleMix > 0.002) {
        const w = 0.09 + 0.06 * Math.sin(u * Math.PI * 2 + time * 1.4) + 0.035 * Math.sin(u * Math.PI * 1.5 - time * 0.9);
        v = Math.max(v, w * idleMix);
      }
      const d = disp[k];
      disp[k] = d + (v - d) * (v > d ? aUp : aDown);
    }
    for (let k = 0; k < N; k++) {
      const p = disp[k === 0 ? N - 1 : k - 1], nx = disp[k === N - 1 ? 0 : k + 1];
      sm[k] = (p + 2 * disp[k] + nx) * 0.25;
      if (sm[k] >= peak[k]) { peak[k] = sm[k]; peakHold[k] = 0.22; }
      else if ((peakHold[k] -= dt) <= 0) peak[k] = Math.max(sm[k], peak[k] - dt * 0.55);
    }

    shakeAmp *= Math.exp(-9 * dt);

    // chispas continuas en las barras más altas
    const bassN = Math.min(1, bassEnv * 1.25);
    const S = 1 + (cfg.logopulse / 100) * bassN;
    if (cfg.particles) {
      const rate = 5 * cfg.particleamount / 100;
      for (let k = 0; k < N; k++) {
        if (sm[k] > 0.78 && Math.random() < rate * dt * (sm[k] - 0.7) * 3) spawnSpark(k, 0.4, S);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.max) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
      const drag = Math.exp(-1.6 * dt);
      p.vx *= drag; p.vy *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    const speed = 1 + Math.min(4, energyEnv * 5);
    for (const d of dust) {
      d.y += d.vy * dt * speed;
      d.x += Math.sin(time * 0.3 + d.ph) * 6 * dpr * dt;
      if (d.y < -10 * dpr) Object.assign(d, newDust(false));
    }
  }

  // ---------------------------------------------------------------------------
  // Dibujo
  // ---------------------------------------------------------------------------
  function barColors(k, v) {
    const t = Math.min(1, Math.pow(v, 0.7) * 1.3);
    if (cycleMode) {
      const c = cycleColorAt(arcU[k]);
      return [c, mix(c, WHITE, t * 0.6)]; // la punta se aclara con la altura, sin perder el tono
    }
    return [cfg.color1, mix(cfg.color1, cfg.color2, t)];
  }

  function computeTips(S, ox, oy, scale) {
    for (let k = 0; k < N; k++) {
      const len = barW * 0.5 + (minLen + sm[k] * maxLen) * scale;
      tipX[k] = cx + ox + baseX[k] * S + normX[k] * len;
      tipY[k] = cy + oy + baseY[k] * S + normY[k] * len;
    }
  }

  function traceSmooth(g, xs, ys) {
    let mx = (xs[N - 1] + xs[0]) / 2, my = (ys[N - 1] + ys[0]) / 2;
    g.moveTo(mx, my);
    for (let k = 0; k < N; k++) {
      const n = k === N - 1 ? 0 : k + 1;
      mx = (xs[k] + xs[n]) / 2; my = (ys[k] + ys[n]) / 2;
      g.quadraticCurveTo(xs[k], ys[k], mx, my);
    }
    g.closePath();
  }

  function drawInward(g, S, ox, oy) {
    g.lineCap = 'round';
    g.lineWidth = barW;
    g.globalAlpha = 0.5;
    g.strokeStyle = rgba(accent);
    g.beginPath();
    for (let k = 0; k < N; k++) {
      const bx = cx + ox + baseX[k] * S, by = cy + oy + baseY[k] * S;
      const len = minLen * 0.5 + sm[k] * maxLen * 0.3;
      g.moveTo(bx - normX[k] * barW * 0.5, by - normY[k] * barW * 0.5);
      g.lineTo(bx - normX[k] * (barW * 0.5 + len), by - normY[k] * (barW * 0.5 + len));
    }
    g.stroke();
    g.globalAlpha = 1;
  }

  function drawWave(g, S, ox, oy) {
    computeTips(S, ox, oy, 1);
    let fill, line;
    if (cycleMode && g.createConicGradient) {
      // degradado angular que reproduce el color de cada zona del contorno
      fill = g.createConicGradient(0, cx + ox, cy + oy);
      line = g.createConicGradient(0, cx + ox, cy + oy);
      for (let i = 0; i <= 32; i++) {
        const c = cycleColorAt((i / 32) * 4);
        fill.addColorStop(i / 32, rgba(c, 0.32));
        line.addColorStop(i / 32, rgba(mix(c, WHITE, 0.45), 0.95));
      }
    } else {
      const c1 = cycleMode ? accent : cfg.color1, c2 = cycleMode ? WHITE : cfg.color2;
      fill = rgba(c1, 0.32);
      line = rgba(mix(c1, c2, cycleMode ? 0.45 : 0.7), 0.95);
    }
    g.beginPath();
    traceSmooth(g, tipX, tipY);
    for (let k = N - 1; k >= 0; k--) {
      const x = cx + ox + baseX[k] * S, y = cy + oy + baseY[k] * S;
      if (k === N - 1) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    g.fillStyle = fill;
    g.fill('evenodd');
    g.beginPath();
    traceSmooth(g, tipX, tipY);
    g.lineWidth = Math.max(1.5 * dpr, barW * 0.35);
    g.lineJoin = 'round';
    g.strokeStyle = line;
    g.stroke();
  }

  function drawBars(g, S, ox, oy) {
    g.lineCap = 'round';
    g.lineWidth = barW;
    for (let k = 0; k < N; k++) {
      const v = sm[k];
      const bx = cx + ox + baseX[k] * S + normX[k] * barW * 0.5;
      const by = cy + oy + baseY[k] * S + normY[k] * barW * 0.5;
      const len = minLen + v * maxLen;
      const tx = bx + normX[k] * len, ty = by + normY[k] * len;
      const [c1, c2] = barColors(k, v);
      if (len < barW * 1.2) {
        g.strokeStyle = rgba(c1);
      } else {
        const gr = g.createLinearGradient(bx, by, tx, ty);
        gr.addColorStop(0, rgba(c1));
        gr.addColorStop(1, rgba(c2));
        g.strokeStyle = gr;
      }
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(tx, ty);
      g.stroke();
    }
  }

  function drawPeaks(g, S, ox, oy) {
    g.lineCap = 'round';
    g.lineWidth = barW * 0.8;
    g.strokeStyle = rgba(cycleMode ? mix(accent, WHITE, 0.6) : cfg.color2, 0.85);
    g.beginPath();
    for (let k = 0; k < N; k++) {
      if (peak[k] - sm[k] < 0.02) continue;
      const d = barW * 0.5 + minLen + peak[k] * maxLen + barW * 1.1;
      const x = cx + ox + baseX[k] * S + normX[k] * d, y = cy + oy + baseY[k] * S + normY[k] * d;
      g.moveTo(x, y);
      g.lineTo(x + normX[k] * barW * 0.15, y + normY[k] * barW * 0.15);
    }
    g.stroke();
  }

  function drawSparks(g) {
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const p of sparks) {
      const t = 1 - p.life / p.max;
      const c = cycleMode ? mix(cycleColorAt(p.u), WHITE, 0.15 + 0.35 * p.tint) : mix(cfg.color1, cfg.color2, p.tint);
      g.strokeStyle = rgba(c, t * t);
      g.lineWidth = p.w;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }

  function drawDust(g) {
    if (!dust.length) return;
    const c1 = accent, c2 = cycleMode ? WHITE : cfg.color2;
    const boost = 0.6 + Math.min(1, energyEnv * 2);
    for (const d of dust) {
      const a = (0.08 + 0.22 * (0.5 + 0.5 * Math.sin(time * 1.7 + d.ph))) * boost;
      g.fillStyle = rgba(mix(c1, c2, d.tint), clamp01(a));
      g.beginPath();
      g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      g.fill();
    }
  }

  function render() {
    if (dirty.pal) buildPalette();
    if (dirty.geo) buildGeometry();
    if (dirty.bg) buildBackground();
    if (dirty.aura) buildAura();
    if (dirty.dust) buildDust();

    cycleMode = cfg.colormode !== 'fixed';
    accent = cycleMode ? cycleColorAt(0.5) : cfg.color1;

    const bassN = Math.min(1, bassEnv * 1.25);
    const S = 1 + (cfg.logopulse / 100) * bassN;
    let ox = 0, oy = 0;
    if (cfg.shake && shakeAmp > 0.01) {
      const a = shakeAmp * 7 * unit * dpr;
      ox = (Math.random() * 2 - 1) * a;
      oy = (Math.random() * 2 - 1) * a;
    }

    // fondo
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0);
    if (cfg.bgspot) {
      const r = Math.max(W, H) * 0.6;
      const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      spot.addColorStop(0, rgba(accent, 0.55));
      spot.addColorStop(0.45, rgba(accent, 0.12));
      spot.addColorStop(1, rgba(accent, 0));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp01(0.06 + 0.42 * bassN);
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    drawDust(ctx);

    // espectro
    fctx.clearRect(0, 0, W, H);
    if (cfg.inward) drawInward(fctx, S, ox, oy);
    if (cfg.style !== 'bars') drawWave(fctx, S, ox, oy);
    if (cfg.style !== 'wave') {
      drawBars(fctx, S, ox, oy);
      if (cfg.peaks) drawPeaks(fctx, S, ox, oy);
    }
    drawSparks(fctx);

    // resplandor (bloom)
    const bloom = clamp01(cfg.bloom / 100);
    if (bloom > 0) {
      // cada nivel se reduce del anterior (barato) y solo los pequeños se difuminan
      let src = fx;
      bloomLevels.forEach(([c, g], i) => {
        g.clearRect(0, 0, c.width, c.height);
        if (i > 0 && supportsFilter) g.filter = 'blur(1.5px)';
        g.drawImage(src, 0, 0, c.width, c.height);
        g.filter = 'none';
        src = c;
      });
      // se suman de menor a mayor para pintar a pantalla completa una sola vez
      for (let i = bloomLevels.length - 1; i > 0; i--) {
        const [small] = bloomLevels[i], [big, g] = bloomLevels[i - 1];
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 1;
        g.drawImage(small, 0, 0, big.width, big.height);
        g.globalCompositeOperation = 'source-over';
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp01(bloom * 0.75);
      ctx.drawImage(bloomLevels[0][0], 0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(fx, 0, 0);

    // logo con aura reactiva
    if (logoReady) {
      const lw = logoW * S, lh = logoH * S;
      const lx = cx + ox - lw / 2, ly = cy + oy - lh / 2;
      const glow = clamp01(cfg.logoglow / 100);
      if (glow > 0 && auraMask.width > 1) {
        atctx.globalCompositeOperation = 'source-over';
        atctx.clearRect(0, 0, auraTint.width, auraTint.height);
        atctx.drawImage(auraMask, 0, 0);
        atctx.globalCompositeOperation = 'source-in';
        atctx.fillStyle = rgba(accent);
        atctx.fillRect(0, 0, auraTint.width, auraTint.height);
        atctx.globalCompositeOperation = 'source-over';
        const k = (lw / auraMask.logoW) * 1.04;
        const aw = auraTint.width * k, ah = auraTint.height * k;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp01(glow * (0.25 + 0.95 * bassN));
        ctx.drawImage(auraTint, cx + ox - aw / 2, cy + oy - ah / 2, aw, ah);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(logoImg, lx, ly, lw, lh);
    }
  }

  // ---------------------------------------------------------------------------
  // Bucle
  // ---------------------------------------------------------------------------
  function frame(now) {
    requestAnimationFrame(frame);
    if (paused) return;
    if (fpsLimit > 0 && now - lastFrame < 1000 / fpsLimit - 1.5) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (dirty.geo) buildGeometry();
    update(dt);
    render();
  }

  // ---------------------------------------------------------------------------
  // Modo vista previa (navegador): audio simulado o archivo del usuario
  // ---------------------------------------------------------------------------
  let demoTimer = 0;

  function demoSpectrum(t, out) {
    const beat = 60 / 124, ph = (t % beat) / beat, n = Math.floor(t / beat);
    const kick = Math.exp(-ph * 6.5);
    const snare = n % 2 === 1 ? Math.exp(-ph * 8) : 0;
    const hat = Math.exp(-((t % (beat / 2)) / (beat / 2)) * 10);
    const swell = 0.6 + 0.4 * Math.sin(t * 0.45);
    for (let ch = 0; ch < 2; ch++) {
      for (let i = 0; i < 64; i++) {
        const f = i / 63;
        let v = kick * 1.15 * Math.exp(-f * 9);
        v += snare * 0.55 * Math.exp(-Math.pow((f - 0.32) / 0.16, 2));
        v += hat * 0.3 * Math.exp(-Math.pow((f - 0.78) / 0.14, 2));
        v += 0.32 * swell * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 0.37 + ch * 0.8)) * Math.exp(-f * 2.2);
        v += 0.12 * (0.5 + 0.5 * Math.sin(t * 5.3 + i * 1.7 + ch)) * Math.exp(-f * 1.2);
        v += Math.random() * 0.04;
        out[ch * 64 + i] = v * (1 - f * 0.55);
      }
    }
    return out;
  }

  function startPreviewMode() {
    const params = new URLSearchParams(location.search);
    const hint = document.getElementById('hint');
    const input = document.getElementById('file');
    const buf = new Float32Array(128);
    const t0 = performance.now() - (parseFloat(params.get('demotime')) || 0) * 1000;
    demoTimer = setInterval(() => onAudio(demoSpectrum((performance.now() - t0) / 1000, buf)), 1000 / 30);
    if (params.has('colorphase')) colorPhase = parseFloat(params.get('colorphase')) || 0;
    if (!params.has('clean')) {
      hint.classList.add('show');
      setTimeout(() => hint.classList.remove('show'), 9000);
    }

    document.addEventListener('click', () => input.click());
    input.addEventListener('change', () => input.files[0] && playFile(input.files[0]));
    document.addEventListener('dragover', (e) => { e.preventDefault(); document.body.classList.add('dragover'); });
    document.addEventListener('dragleave', () => document.body.classList.remove('dragover'));
    document.addEventListener('drop', (e) => {
      e.preventDefault();
      document.body.classList.remove('dragover');
      const f = e.dataTransfer.files[0];
      if (f) playFile(f);
    });

    let audioEl = null, ac = null, fileTimer = 0;
    function playFile(file) {
      clearInterval(demoTimer);
      clearInterval(fileTimer);
      hint.classList.remove('show');
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (audioEl) { audioEl.pause(); URL.revokeObjectURL(audioEl.src); }
      audioEl = new Audio(URL.createObjectURL(file));
      audioEl.loop = true;
      const src = ac.createMediaElementSource(audioEl);
      const split = ac.createChannelSplitter(2);
      const an = [ac.createAnalyser(), ac.createAnalyser()];
      src.connect(ac.destination);
      src.connect(split);
      an.forEach((a, i) => {
        a.fftSize = 4096;
        a.smoothingTimeConstant = 0.35;
        a.minDecibels = -85;
        a.maxDecibels = -22;
        split.connect(a, i);
      });
      // 64 bandas logarítmicas entre 35 Hz y 16 kHz (parecido a lo que entrega Wallpaper Engine)
      const hz = ac.sampleRate / an[0].fftSize, bins = new Uint8Array(an[0].frequencyBinCount);
      const edges = [];
      for (let i = 0; i <= 64; i++) edges.push(Math.round((35 * Math.pow(16000 / 35, i / 64)) / hz));
      const out = new Float32Array(128);
      fileTimer = setInterval(() => {
        for (let ch = 0; ch < 2; ch++) {
          an[ch].getByteFrequencyData(bins);
          for (let i = 0; i < 64; i++) {
            const a = edges[i], b = Math.max(a + 1, edges[i + 1]);
            let s = 0;
            for (let j = a; j < b; j++) s += bins[j];
            const v = s / (b - a) / 255;
            out[ch * 64 + i] = v * v * 1.25;
          }
        }
        onAudio(out);
      }, 1000 / 30);
      ac.resume();
      audioEl.play();
    }
  }

  // ---------------------------------------------------------------------------
  // Arranque
  // ---------------------------------------------------------------------------
  function init() {
    resize();
    window.addEventListener('resize', resize);
    logoImg.onload = () => { logoReady = true; dirty.aura = true; };
    logoImg.src = LOGO_SRC;
    lastFrame = performance.now();
    requestAnimationFrame(frame);

    const register = () => {
      if (typeof window.wallpaperRegisterAudioListener === 'function') {
        window.wallpaperRegisterAudioListener(onAudio);
        return true;
      }
      return false;
    };
    if (!register()) setTimeout(() => { if (!register()) startPreviewMode(); }, 600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
