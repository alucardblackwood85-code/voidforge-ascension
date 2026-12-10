/*
 * Next Level · Spectrum Visualizer
 * Fondo web para Wallpaper Engine: espectro de audio alrededor del logo, fondo animado, reloj y
 * frases motivadoras.
 *
 * - Audio: window.wallpaperRegisterAudioListener (128 valores: 0-63 canal izq., 64-127 canal der.).
 * - Opciones: window.wallpaperPropertyListener (ver project.json).
 * - Forma "Silueta del logo": js/silhouette.js (generado por wallpaper-engine/tools/silhouette_contours.py).
 * - Frases: js/quotes.js.
 * - Fuera de Wallpaper Engine (abriendo index.html en un navegador) arranca en modo vista previa
 *   con audio simulado; haz clic o arrastra un archivo de audio para probar con música real.
 */
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Logo: assets/logo.png (logo opaco centrado y fondo transparente). Sus medidas vienen en
  // js/silhouette.js, generado junto con el contorno; cada versión puede llevar otro logo.
  // ---------------------------------------------------------------------------
  // Logos de esta versión. js/logos.js (lo escribe build_variants.py) dice la imagen y la silueta de
  // cada uno; el primero es el de arranque. Sin ese archivo: assets/logo.png con js/silhouette.js.
  const LOGO_SETS = {};
  for (const [name, set] of Object.entries(window.NL_LOGO_SETS || {})) {
    if (set && window[set.sil]) LOGO_SETS[name] = { src: set.src, sil: window[set.sil] };
  }
  if (!Object.keys(LOGO_SETS).length) LOGO_SETS.main = { src: 'assets/logo.png', sil: window.NL_SILHOUETTE };
  let logoSet = Object.keys(LOGO_SETS)[0];
  let LOGO_ASPECT = 616 / 1125;   // alto / ancho de la imagen
  let LOGO_SOLID_W = 1083 / 1125; // fracción del ancho ocupada por el logo opaco
  let LOGO_SOLID_H = 0.364;       // medio alto del logo opaco, en unidades de medio ancho

  // Formas geométricas alternativas, en unidades de medio ancho del logo opaco
  const SHAPES = {
    rounded: { rx: 1.001, ry: 0.388, n: 4 }, // superelipse: rectángulo redondeado
    ellipse: { rx: 1.138, ry: 0.463, n: 2 },
    circle: { rx: 1.001, ry: 1.001, n: 2 },
  };

  // Paletas cíclicas del modo "Ciclo de colores" (interpoladas en OKLab: degradado suave, sin grises)
  const PALETTES = {
    spectrum: ['#ff2d55', '#ff8a00', '#ffd60a', '#34e36b', '#00d4ff', '#2d6bff', '#a64dff'],
    nextlevel: ['#1e8fff', '#00d9ff', '#4f6bff', '#9d4dff', '#2bb5ff'],
    neon: ['#ff2bd6', '#8a2bff', '#2b6bff', '#00f0ff', '#2bffc8', '#6a6bff'],
    fire: ['#ff1f1f', '#ff6a00', '#ffc400', '#ff3d7f'],
    ice: ['#00c2ff', '#0066ff', '#00ffd5', '#7ab8ff'],
  };

  // Estilos del visualizador. ring: usa el contorno alrededor del logo. area: franja vertical
  // (fracción de la pantalla) donde va el logo. quote: dónde va la frase en modo automático.
  // fit: [medio ancho, medio alto] que ocupa el estilo alrededor del centro, en medios anchos del
  // logo (para dimensionar el logo). sym: se queda centrado y se reduce si hay reloj o frase.
  // qext: distancia del centro a la frase cuando va debajo (en medios anchos del logo).
  const MODES = {
    ringbars: { ring: true, area: [0, 1], quote: 'ring' },
    ringwaves: { ring: true, area: [0, 1], quote: 'ring' },
    bottombars: { ring: false, area: [0.12, 0.66], quote: 'top' },
    sideled: { ring: false, area: [0, 1], quote: 'bottom' },
    horizon: { ring: false, area: [0, 1], quote: 'bottom' },
    curtains: { ring: false, area: [0.2, 0.8], quote: 'logo' },
    rays: { ring: false, area: [0, 1], quote: 'bottom' },
    pulses: { ring: true, area: [0, 1], quote: 'ring', len: 0.3 },
    ridges: { ring: false, area: [0.1, 0.66], quote: 'top' },
    orbit: { ring: true, area: [0, 1], quote: 'ring' },
    vinyl: { ring: false, sym: true, area: [0, 1], quote: 'logo', fit: [1.3, 0.98], qext: 0.86 },
    tunnel: { ring: false, area: [0, 1], quote: 'bottom' },
    fireworks: { ring: false, area: [0.12, 0.88], quote: 'logo' },
    lightning: { ring: false, area: [0, 1], quote: 'bottom' },
    reactor: { ring: false, sym: true, area: [0, 1], quote: 'logo', fit: [1.62, 0.8], qext: 0.76 },
    dotmatrix: { ring: false, area: [0, 1], quote: 'bottom' },
    blocks3d: { ring: false, area: [0.1, 0.58], quote: 'top' },
    flames: { ring: false, area: [0.24, 0.96], quote: 'logo', qext: 0.48 },
    spiral: { ring: false, sym: true, area: [0, 1], quote: 'bottom' },
    rain: { ring: false, area: [0, 1], quote: 'bottom' },
  };

  // ---------------------------------------------------------------------------
  // Configuración (valores por defecto = los de project.json)
  // ---------------------------------------------------------------------------
  const cfg = {
    vizmode: 'ringbars',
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
    bgmode: 'nebula',
    bgintensity: 60,
    bgcolor: [0.008, 0.016, 0.035],
    bgspot: true,
    bgimage: '',
    bgdim: 60,
    clock: true,
    clockformat: '12',
    clockseconds: false,
    clockdate: true,
    clockpos: 'topcenter',
    clocksize: 130,
    quotes: true,
    quoteinterval: 5,
    quotepos: 'auto',
    quotesize: 100,
    rotate: false,
    rotateminutes: 30,
    rotatelooks: true,
    media: false,
    mediapos: 'auto',
    mediasize: 100,
  };

  // tipo de cada opción → cómo se interpreta y qué hay que reconstruir
  const PROPS = {
    vizmode: ['str', 'geo'], colormode: ['str', ''], palette: ['str', 'pal'], colorspeed: ['num', ''],
    colorspread: ['num', ''], color1: ['color', ''], color2: ['color', ''],
    shape: ['str', 'geo'], contoursmooth: ['num', 'geo'], bassat: ['str', ''],
    barcount: ['int', 'geo'], barwidth: ['num', 'geo'], barlength: ['num', 'geo'], gap: ['num', 'geo'],
    peaks: ['bool', ''], inward: ['bool', ''], spin: ['num', ''],
    sensitivity: ['num', ''], smoothing: ['num', ''], trebleboost: ['num', ''],
    logosize: ['num', 'geo'], logopulse: ['num', 'geo'], logoglow: ['num', ''], bloom: ['num', ''],
    particles: ['bool', 'dust'], particleamount: ['num', 'dust'], shake: ['bool', ''], idle: ['bool', ''],
    bgmode: ['str', ''], bgintensity: ['num', ''], bgcolor: ['color', 'bg'], bgspot: ['bool', ''],
    bgimage: ['file', 'bg'], bgdim: ['num', 'bg'],
    clock: ['bool', 'overlay'], clockformat: ['str', 'overlay'], clockseconds: ['bool', 'overlay'],
    clockdate: ['bool', 'overlay'], clockpos: ['str', 'overlay'], clocksize: ['num', 'overlay'],
    quotes: ['bool', 'overlay'], quoteinterval: ['num', ''], quotepos: ['str', 'overlay'], quotesize: ['num', 'overlay'],
    rotate: ['bool', ''], rotateminutes: ['num', ''], rotatelooks: ['bool', ''],
    media: ['bool', 'media'], mediapos: ['str', 'media'], mediasize: ['num', 'media'],
  };

  // ---------------------------------------------------------------------------
  // Lienzos
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const mk = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [fx, fctx] = mk();          // capa del visualizador (recibe el resplandor)
  const bloomLevels = [mk(), mk(), mk()]; // resplandor: reducciones a 1/4, 1/8 y 1/16
  const [bgBase, bgctx] = mk();     // fondo estático: color + imagen
  const [vig, vigctx] = mk();       // viñeta estática
  const [bgLow, lowctx] = mk();     // fondo animado a 1/4 de resolución (suave y barato)
  const [bgNeb, nebctx] = mk();     // nebulosa a 1/8 de resolución (es solo un degradado difuso)
  const [auraMask, amctx] = mk();   // silueta difuminada del logo
  const [auraTint, atctx] = mk();   // silueta coloreada (cada fotograma)
  const [logoCache, lcctx] = mk();  // logo ya reducido a su tamaño en pantalla
  const supportsFilter = typeof ctx.filter === 'string';

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------
  // dpr: píxeles de lienzo por píxel CSS (para medidas del DOM).
  // ps: escala visual respecto a 1080p, para que grosores y partículas se vean igual en 4K.
  let W = 0, H = 0, dpr = 1, ps = 1, cx = 0, cy = 0;
  const logoImgs = {};
  let logoImg = null;
  let logoReady = false;
  let bgImg = null;
  let SIL = null;
  setLogoShape(logoSet);

  let mode = MODES.ringbars;
  let logoW = 0, logoH = 0, sw = 0, unit = 1, pulseK = 1.08, ringEy = 0.4, lenK = 0.5;
  let N = 0, barW = 4, minLen = 2, maxLen = 100;
  // contorno alrededor del logo: base, normal y posición en cuadrantes (u: 0 der., 1 abajo, 2 izq., 3 arriba)
  let baseX, baseY, normX, normY, arcU;
  const dirty = { geo: true, bg: true, aura: true, dust: true, pal: true, overlay: true, clock: true, media: true };

  const audio = new Float32Array(128);
  const stL = new Float32Array(64), stR = new Float32Array(64);     // espectro suavizado en el tiempo
  const specL = new Float32Array(64), specR = new Float32Array(64); // + suavizado entre bandas
  let bassEnv = 0, bassAvg = 0.1, energyEnv = 0, shakeAmp = 0, lastBeat = 0, beatFlash = 0;
  let silentFor = 10, idleMix = 1, spinOffset = 0, time = 0, curS = 1;
  let colorPhase = 0, cycleMode = true, accent = [0.12, 0.56, 1.0];
  let paused = false, fpsLimit = 0, lastFrame = 0;
  let modeReady = ''; // estilo ya inicializado (evita chispas antes del primer fotograma)
  let clockBox = null;       // rectángulo del reloj (px del lienzo) para no taparlo
  let quoteForceTop = false; // la frase no cabe junto al reloj: pasa arriba
  let quoteBand = null;      // franja vertical de la frase (px del lienzo) para no taparla
  const sparks = [];
  let dust = [];

  // ---------------------------------------------------------------------------
  // Utilidades de color
  // ---------------------------------------------------------------------------
  const WHITE = [1, 1, 1];
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const to255 = (v) => Math.round(clamp01(v) * 255);
  const rgba = (c, a = 1) => `rgba(${to255(c[0])},${to255(c[1])},${to255(c[2])},${a < 0 ? 0 : a > 1 ? 1 : a})`;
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
  // Color base para un desplazamiento p dentro de la paleta (en colores fijos: el color de las barras)
  const tone = (p) => (cycleMode ? paletteColor(colorPhase + p) : cfg.color1);
  // Color de punta: se aclara con t (0-1) sin perder el tono
  const toneTip = (p, t) => (cycleMode ? mix(paletteColor(colorPhase + p), WHITE, t * 0.6) : mix(cfg.color1, cfg.color2, t));
  const spreadK = () => (cfg.colorspread / 100) * 0.5;
  const ringP = (u) => { const g = Math.sin((u * Math.PI) / 2); return spreadK() * g * g; }; // lados → arriba/abajo
  const posP = (t) => spreadK() * t; // 0-1 a lo largo de una línea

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
    if (key === 'vizmode' && !MODES[cfg.vizmode]) cfg.vizmode = 'ringbars';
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
      if (rot.active) {
        for (const k of ROT_KEYS) if (props[k] && 'value' in props[k]) rot.saved[k] = cfg[k];
        if (props.rotate) applyPreset(rot.current); // carga inicial: mantiene el aspecto del estilo que está sonando
        else if (props.vizmode) { // el usuario eligió un estilo a mano: se queda el tiempo completo
          if (rot.phase === 'out') rot.target = cfg.vizmode;
          else applyPreset(cfg.vizmode);
          rot.since = performance.now();
        }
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

  // Permite probar opciones desde la URL: index.html?vizmode=rays&palette=neon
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
    beatFlash = Math.max(beatFlash, strength);
    const m = MODE_IMPL[cfg.vizmode];
    const count = cfg.particles ? Math.round((4 + 34 * cfg.particleamount / 100) * strength) : 0;
    if (m && m.beat && N && !dirty.geo && modeReady === cfg.vizmode) m.beat(strength, count);
  }

  // Espectro suavizado (en el tiempo y entre bandas), con realce de agudos y animación en silencio
  function analyze(dt) {
    const boost = Math.max(0, cfg.trebleboost) / 100;
    const kDown = 18 - 15.5 * clamp01(cfg.smoothing / 100);
    const aUp = 1 - Math.exp(-32 * dt), aDown = 1 - Math.exp(-kDown * dt);
    for (let ch = 0; ch < 2; ch++) {
      const st = ch ? stR : stL, out = ch ? specR : specL;
      for (let i = 0; i < 64; i++) {
        const f = i / 63;
        let v = audio[ch * 64 + i] * (1 + boost * 1.6 * Math.pow(f, 1.3));
        v = 1 - Math.exp(-2.1 * v);
        if (idleMix > 0.002) {
          const w = 0.09 + 0.06 * Math.sin(f * Math.PI * 4 + time * 1.4 + ch * 1.3) + 0.035 * Math.sin(f * Math.PI * 3 - time * 0.9);
          v = Math.max(v, w * idleMix);
        }
        const d = st[i];
        st[i] = d + (v - d) * (v > d ? aUp : aDown);
      }
      for (let i = 0; i < 64; i++) out[i] = (st[i > 0 ? i - 1 : 0] + 2 * st[i] + st[i < 63 ? i + 1 : 63]) * 0.25;
    }
  }

  // f: 0 = graves … 1 = agudos. ch: 0 izquierdo, 1 derecho, 2 mezcla
  function spec(f, ch) {
    const x = (f < 0 ? 0 : f > 1 ? 1 : f) * 63, i = x | 0, fr = x - i, j = i < 63 ? i + 1 : 63;
    if (ch === 0) return specL[i] + (specL[j] - specL[i]) * fr;
    if (ch === 1) return specR[i] + (specR[j] - specR[i]) * fr;
    return (specL[i] + specR[i] + (specL[j] + specR[j] - specL[i] - specR[i]) * fr) * 0.5;
  }
  // espejo en 4 cuadrantes del contorno: graves en los lados (o arriba/abajo), agudos en el centro
  function ringF(u) {
    u -= Math.floor(u / 4) * 4;
    const q = u % 2, f = q < 1 ? q : 2 - q;
    return cfg.bassat === 'topbottom' ? 1 - f : f;
  }
  const ringCh = (u) => { u -= Math.floor(u / 4) * 4; return u > 1 && u < 3 ? 0 : 1; };

  // ---------------------------------------------------------------------------
  // Geometría
  // ---------------------------------------------------------------------------
  // medidas y silueta de un logo (las imágenes se cargan en init)
  function setLogoShape(name) {
    const sil = LOGO_SETS[name].sil, info = sil && sil.logo;
    if (info) { LOGO_ASPECT = info.aspect; LOGO_SOLID_W = info.solidW; LOGO_SOLID_H = info.solidH; }
    SIL = decodeSilhouette(sil);
  }

  // cambia de logo (rotación automática): imagen, silueta y todo lo que depende de ellas
  function useLogo(name) {
    if (!LOGO_SETS[name] || name === logoSet) return;
    logoSet = name;
    setLogoShape(name);
    logoImg = logoImgs[name] || null;
    logoReady = !!(logoImg && logoImg.complete && logoImg.naturalWidth);
    logoCache.width = 1; // fuerza a reducir de nuevo la imagen
    dirty.geo = dirty.aura = true;
  }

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
    // resolución nativa hasta 4K, aunque Windows use escalado de pantalla
    const cssArea = Math.max(1, window.innerWidth * window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 3, Math.max(1, Math.sqrt(3840 * 2400 / cssArea)));
    W = Math.max(1, Math.round(window.innerWidth * dpr));
    H = Math.max(1, Math.round(window.innerHeight * dpr));
    ps = Math.max(dpr, Math.min(W, H * 16 / 9) / 1920);
    canvas.width = fx.width = bgBase.width = vig.width = W;
    canvas.height = fx.height = bgBase.height = vig.height = H;
    bloomLevels.forEach(([c], i) => {
      const d = 4 << i;
      c.width = Math.max(1, Math.round(W / d));
      c.height = Math.max(1, Math.round(H / d));
    });
    bgLow.width = Math.max(1, Math.round(W / 4));
    bgLow.height = Math.max(1, Math.round(H / 4));
    bgNeb.width = Math.max(1, Math.round(W / 8));
    bgNeb.height = Math.max(1, Math.round(H / 8));
    dirty.geo = dirty.bg = dirty.dust = dirty.overlay = true;
    BACKGROUNDS.bokeh.reset();
    BACKGROUNDS.stars.reset();
  }

  function buildGeometry() {
    mode = MODES[cfg.vizmode] || MODES.ringbars;
    pulseK = 1 + Math.max(0, cfg.logopulse) / 100;
    const gapK = Math.max(0, Math.min(100, cfg.gap)) / 100 * 0.3;
    lenK = Math.max(0.05, cfg.barlength / 100 * 0.75);
    const { x, y, normalSigma } = outline(gapK);
    const M = x.length;

    // posición y tamaño del logo, reducido si no cabe en su franja de pantalla
    let ex = 0, ey = 0;
    for (let i = 0; i < M; i++) { ex = Math.max(ex, Math.abs(x[i])); ey = Math.max(ey, Math.abs(y[i])); }
    ringEy = ey;
    const roomK = mode.ring ? (mode.len !== undefined ? mode.len : lenK) : 0.03;
    const fitX = Math.max(ex * pulseK + roomK, mode.fit ? mode.fit[0] : 0);
    const fitY = Math.max(ey * pulseK + roomK, mode.fit ? mode.fit[1] : 0);
    const base = Math.min(W, H * 16 / 9);
    const margin = 4 * dpr;
    cx = W / 2;
    const place = (at, ab) => {
      cy = H * (at + ab) / 2;
      const fitH = (H * (ab - at) / 2 - margin) / fitY;
      const fitW = (W / 2 - margin) / fitX;
      sw = Math.max(10, Math.min(base * cfg.logosize / 100 * LOGO_SOLID_W / 2, fitH, fitW));
      const e = fitY * sw;
      return [cy - e, cy + e];
    };
    let [at, ab] = mode.area;
    const [y0, y1] = place(at, ab);
    const res = reservedBands();
    if (y0 < res.top || y1 > H - res.bottom) {
      if (mode.ring || mode.sym) { // el anillo se queda centrado y se reduce
        const t = Math.max(at, res.top / H, res.bottom / H);
        at = t; ab = Math.min(ab, 1 - t);
      } else {
        at = Math.max(at, res.top / H); ab = Math.min(ab, 1 - res.bottom / H);
      }
      if (ab - at > 0.15) place(at, ab); else { [at, ab] = mode.area; place(at, ab); }
    }
    // la frase va debajo del anillo: si no cabe en la pantalla, el anillo sube y se reduce un poco
    const qpos = cfg.quotes ? quotePos() : '';
    if ((mode.ring && qpos === 'ring') || (mode.sym && qpos === 'logo')) {
      const qh = quoteHeightCss() * dpr;
      for (let k = 0; k < 16 && ab - at > 0.3 && cy + quoteExt(qpos) + H * 0.03 + qh > H * 0.975; k++) {
        ab -= 0.015;
        place(at, ab);
      }
    }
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
      const at2 = (fr) => (cum[i] + (cum[i + 1] - cum[i]) * fr) / perimeter;
      if (x0 > 0 && x1 <= 0 && y0 > 0) anchors[1] = at2(x0 / (x0 - x1));
      if (y0 > 0 && y1 <= 0 && x0 < 0) anchors[2] = at2(y0 / (y0 - y1));
      if (x0 < 0 && x1 >= 0 && y0 < 0) anchors[3] = at2(-x0 / (x1 - x0));
    }

    // puntos repartidos a la misma distancia a lo largo del contorno
    const n = Math.max(16, Math.min(720, Math.round(cfg.barcount)));
    if (n !== N) {
      N = n;
      const f = () => new Float32Array(N);
      baseX = f(); baseY = f(); normX = f(); normY = f(); arcU = f();
    }
    let j = 0;
    for (let k = 0; k < N; k++) {
      const s = (k + 0.5) / N, target = s * perimeter;
      while (j < M - 1 && cum[j + 1] < target) j++;
      const fr = (target - cum[j]) / (cum[j + 1] - cum[j] || 1);
      const j1 = (j + 1) % M;
      const nx = nX[j] + (nX[j1] - nX[j]) * fr, ny = nY[j] + (nY[j1] - nY[j]) * fr;
      const nl = Math.hypot(nx, ny) || 1;
      baseX[k] = px[j] + (px[j + 1] - px[j]) * fr;
      baseY[k] = py[j] + (py[j + 1] - py[j]) * fr;
      normX[k] = nx / nl; normY[k] = ny / nl;
      let q = 0;
      while (q < 3 && s >= anchors[q + 1]) q++;
      arcU[k] = q + (s - anchors[q]) / (anchors[q + 1] - anchors[q]);
    }

    const spacing = perimeter / N;
    barW = Math.max(1, Math.min(48 * ps, spacing * Math.max(5, cfg.barwidth) / 100));
    minLen = barW * 0.35 + 1.5 * ps;
    for (const key in MODE_IMPL) if (MODE_IMPL[key].reset) MODE_IMPL[key].reset();
    modeReady = '';
    dirty.geo = false;
  }

  function buildBackground() {
    bgctx.globalCompositeOperation = 'source-over';
    bgctx.globalAlpha = 1;
    bgctx.fillStyle = rgba(cfg.bgcolor);
    bgctx.fillRect(0, 0, W, H);
    if (bgImg && bgImg.naturalWidth) {
      const s = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
      const iw = bgImg.naturalWidth * s, ih = bgImg.naturalHeight * s;
      bgctx.drawImage(bgImg, (W - iw) / 2, (H - ih) / 2, iw, ih);
      bgctx.fillStyle = `rgba(0,0,0,${clamp01(cfg.bgdim / 100)})`;
      bgctx.fillRect(0, 0, W, H);
    }
    const r = Math.hypot(W, H) / 2;
    const lift = bgctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, r);
    lift.addColorStop(0, 'rgba(150,180,255,0.05)');
    lift.addColorStop(0.55, 'rgba(150,180,255,0.012)');
    lift.addColorStop(1, 'rgba(0,0,0,0)');
    bgctx.fillStyle = lift;
    bgctx.fillRect(0, 0, W, H);

    vigctx.clearRect(0, 0, W, H);
    const vg = vigctx.createRadialGradient(W / 2, H / 2, r * 0.35, W / 2, H / 2, r * 1.05);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.78)');
    vigctx.fillStyle = vg;
    vigctx.fillRect(0, 0, W, H);
    dirty.bg = false;
  }

  // El logo es una imagen grande (lista para 4K). Se reduce una sola vez, por mitades y en alta
  // calidad, al tamaño máximo con que se dibuja (con el pulso), en vez de reescalarlo cada fotograma.
  function buildLogoCache() {
    const tw = Math.max(1, Math.ceil(logoW * pulseK)), th = Math.max(1, Math.ceil(tw * LOGO_ASPECT));
    let src = logoImg, w = logoImg.naturalWidth, h = logoImg.naturalHeight;
    while (w / 2 >= tw) {
      const [c, g] = mk();
      c.width = Math.ceil(w / 2); c.height = Math.ceil(h / 2);
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, c.width, c.height);
      src = c; w = c.width; h = c.height;
    }
    logoCache.width = tw; logoCache.height = th;
    lcctx.imageSmoothingQuality = 'high';
    lcctx.drawImage(src, 0, 0, tw, th);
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

  // ---------------------------------------------------------------------------
  // Partículas: chispas (con resplandor) y polvo flotante con profundidad
  // ---------------------------------------------------------------------------
  function spark(x, y, dx, dy, power, p) {
    if (sparks.length > 700) return;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const sp = (110 + Math.random() * 330 * power) * unit;
    const jitter = (Math.random() - 0.5) * 0.7;
    sparks.push({
      x, y, vx: (dx - dy * jitter) * sp, vy: (dy + dx * jitter) * sp,
      life: 0, max: 0.45 + Math.random() * 0.9,
      w: (0.8 + Math.random() * 1.6) * unit, tint: Math.random(), p,
    });
  }

  function updateSparks(dt) {
    const drag = Math.exp(-1.6 * dt);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life += dt;
      if (p.life >= p.max) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
      p.vx *= drag; p.vy *= drag;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
  }

  function drawSparks(g) {
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (const p of sparks) {
      const t = 1 - p.life / p.max;
      const c = cycleMode ? mix(tone(p.p), WHITE, 0.15 + 0.35 * p.tint) : mix(cfg.color1, cfg.color2, p.tint);
      g.strokeStyle = rgba(c, t * t);
      g.lineWidth = p.w;
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }

  function buildDust() {
    dust = [];
    if (cfg.particles) {
      const count = Math.round((30 + 130 * cfg.particleamount / 100) * Math.min(2, (W * H) / (1920 * 1080 * ps * ps) + 0.4));
      for (let i = 0; i < count; i++) dust.push(newDust(true));
    }
    dirty.dust = false;
  }

  function newDust(anywhere) {
    const z = Math.random(); // profundidad: 0 lejos, 1 cerca
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 20 * ps,
      z,
      r: (0.5 + z * z * 2.6) * ps,
      vy: -(4 + z * 26) * ps,
      ph: Math.random() * Math.PI * 2,
      tint: Math.random(),
    };
  }

  function updateDust(dt) {
    const speed = 1 + Math.min(4, energyEnv * 5);
    for (const d of dust) {
      d.y += d.vy * dt * speed;
      d.x += Math.sin(time * 0.3 + d.ph) * (3 + d.z * 8) * ps * dt;
      if (d.y < -20 * ps) Object.assign(d, newDust(false));
    }
  }

  function drawDust(g) {
    if (!dust.length) return;
    const c2 = cycleMode ? WHITE : cfg.color2;
    const boost = 0.6 + Math.min(1, energyEnv * 2);
    for (const d of dust) {
      const a = (0.06 + 0.2 * (0.5 + 0.5 * Math.sin(time * 1.7 + d.ph))) * boost * (0.5 + d.z * 0.7);
      g.fillStyle = rgba(mix(cycleMode ? tone(d.tint * 0.3) : cfg.color1, c2, d.tint * 0.7), a);
      g.beginPath();
      g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      g.fill();
    }
  }

  // ---------------------------------------------------------------------------
  // Fondos animados
  // ---------------------------------------------------------------------------
  const BACKGROUNDS = {
    // Nebulosa: nubes de color que flotan despacio
    nebula: {
      blobs: [
        { ax: 0.32, ay: 0.22, fx: 0.031, fy: 0.023, ph: 0.0, r: 0.55, p: 0.0, a: 1.0 },
        { ax: 0.38, ay: 0.3, fx: 0.019, fy: 0.027, ph: 2.1, r: 0.48, p: 0.12, a: 0.9 },
        { ax: 0.25, ay: 0.34, fx: 0.026, fy: 0.017, ph: 4.2, r: 0.42, p: 0.24, a: 0.8 },
        { ax: 0.42, ay: 0.2, fx: 0.014, fy: 0.033, ph: 1.3, r: 0.38, p: 0.36, a: 0.7 },
        { ax: 0.3, ay: 0.36, fx: 0.022, fy: 0.012, ph: 3.4, r: 0.6, p: 0.5, a: 0.6 },
        { ax: 0.45, ay: 0.28, fx: 0.011, fy: 0.021, ph: 5.1, r: 0.34, p: 0.62, a: 0.7 },
      ],
      draw(I) {
        const w = bgNeb.width, h = bgNeb.height, g = nebctx, bassN = Math.min(1, bassEnv * 1.25);
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        for (const b of this.blobs) {
          const x = w * (0.5 + b.ax * Math.sin(time * b.fx * 6 + b.ph));
          const y = h * (0.5 + b.ay * Math.cos(time * b.fy * 6 + b.ph * 1.7));
          const r = Math.max(w, h) * b.r * (1 + 0.06 * bassN);
          const c = cycleMode ? paletteColor(colorPhase + b.p) : mix(cfg.color1, cfg.color2, b.p * 0.6);
          const gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, rgba(c, 0.42 * b.a));
          gr.addColorStop(0.45, rgba(c, 0.16 * b.a));
          gr.addColorStop(1, rgba(c, 0));
          g.fillStyle = gr;
          g.fillRect(0, 0, w, h);
        }
        g.globalCompositeOperation = 'source-over';
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp01(I * (0.5 + 0.35 * Math.min(1, energyEnv * 3)));
        ctx.drawImage(bgNeb, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      },
    },

    // Luces de escenario: haces que barren desde arriba y niebla abajo
    stage: {
      draw(I) {
        const w = bgLow.width, h = bgLow.height, g = lowctx;
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        const flash = 0.65 + 0.6 * beatFlash;
        for (let i = 0; i < 4; i++) {
          const ox = w * (0.12 + i * 0.253), oy = -h * 0.08;
          const ang = Math.PI / 2 + Math.sin(time * 0.23 + i * 1.7) * 0.45 + (i < 2 ? 0.12 : -0.12);
          const len = h * 1.35, spread = h * (0.16 + 0.04 * Math.sin(time * 0.5 + i));
          const ex = ox + Math.cos(ang) * len, ey = oy + Math.sin(ang) * len;
          const px = -Math.sin(ang) * spread, py = Math.cos(ang) * spread;
          const c = cycleMode ? paletteColor(colorPhase + i * 0.14) : (i % 2 ? cfg.color2 : cfg.color1);
          const gr = g.createLinearGradient(ox, oy, ex, ey);
          gr.addColorStop(0, rgba(c, 0.5 * flash));
          gr.addColorStop(0.55, rgba(c, 0.16 * flash));
          gr.addColorStop(1, rgba(c, 0));
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(ox, oy);
          g.lineTo(ex + px, ey + py);
          g.lineTo(ex - px, ey - py);
          g.closePath();
          g.fill();
        }
        const fog = g.createLinearGradient(0, h, 0, h * 0.5);
        fog.addColorStop(0, rgba(accent, 0.22));
        fog.addColorStop(1, rgba(accent, 0));
        g.fillStyle = fog;
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp01(I);
        ctx.drawImage(bgLow, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      },
    },

    // Rejilla retro: suelo y techo en perspectiva que avanzan con la música
    grid: {
      scroll: 0,
      draw(I, dt) {
        this.scroll = (this.scroll + dt * (0.18 + Math.min(1.5, energyEnv * 2.5))) % 1;
        const hyB = H * 0.66, hyT = H * 0.34, x0 = W / 2;
        const c = accent, a = 0.42 * I;
        ctx.lineWidth = Math.max(1, 1.2 * ps);
        for (const floor of [true, false]) {
          const hy = floor ? hyB : hyT, edge = floor ? H : 0, k = floor ? 1 : 0.55;
          const gr = ctx.createLinearGradient(0, hy, 0, edge);
          gr.addColorStop(0, rgba(c, 0));
          gr.addColorStop(1, rgba(c, a * k));
          ctx.strokeStyle = gr;
          ctx.beginPath();
          const n = 16, far = W * 0.06, near = W * 0.16;
          for (let i = -n; i <= n; i++) {
            ctx.moveTo(x0 + i * far * 0.5, hy);
            ctx.lineTo(x0 + i * near * 1.4, edge);
          }
          const J = 12;
          for (let j = 0; j < J; j++) {
            const z = (j + this.scroll) / J;
            const y = hy + (edge - hy) * Math.pow(z, 2.3);
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
          }
          ctx.stroke();
          const glow = ctx.createLinearGradient(0, hy - H * 0.04, 0, hy + H * 0.04);
          glow.addColorStop(0, rgba(c, 0));
          glow.addColorStop(0.5, rgba(c, 0.22 * I * k * (0.7 + 0.6 * beatFlash)));
          glow.addColorStop(1, rgba(c, 0));
          ctx.fillStyle = glow;
          ctx.fillRect(0, hy - H * 0.04, W, H * 0.08);
        }
      },
    },

    // Luces desenfocadas (bokeh) que flotan
    bokeh: {
      items: [],
      reset() { this.items = []; },
      draw(I, dt) {
        const w = bgLow.width, h = bgLow.height, g = lowctx, m = Math.min(w, h);
        if (!this.items.length) {
          for (let i = 0; i < 30; i++) {
            this.items.push({
              x: Math.random() * w, y: Math.random() * h, r: m * (0.03 + Math.random() * 0.1),
              vx: (Math.random() - 0.5) * m * 0.012, vy: (Math.random() - 0.5) * m * 0.01 - m * 0.004,
              p: Math.random() * 0.5, ph: Math.random() * Math.PI * 2,
            });
          }
        }
        const bassN = Math.min(1, bassEnv * 1.25);
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        for (const b of this.items) {
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < -b.r) b.x = w + b.r; else if (b.x > w + b.r) b.x = -b.r;
          if (b.y < -b.r) b.y = h + b.r; else if (b.y > h + b.r) b.y = -b.r;
          const c = cycleMode ? paletteColor(colorPhase + b.p) : mix(cfg.color1, cfg.color2, b.p);
          const a = 0.2 * (0.6 + 0.4 * Math.sin(time * 0.7 + b.ph)) * (1 + 0.6 * bassN);
          const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
          gr.addColorStop(0, rgba(c, a * 0.8));
          gr.addColorStop(0.72, rgba(c, a));
          gr.addColorStop(0.86, rgba(c, a * 0.5));
          gr.addColorStop(1, rgba(c, 0));
          g.fillStyle = gr;
          g.beginPath();
          g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          g.fill();
        }
        g.globalCompositeOperation = 'source-over';
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp01(I);
        ctx.drawImage(bgLow, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      },
    },

    // Estrellas: viaje por el espacio; aceleran con la música y dan un salto en cada golpe
    stars: {
      items: [], speed: 0,
      reset() { this.items = []; },
      spawn(s, far) {
        s.x = (Math.random() * 2 - 1) * 1.2; s.y = (Math.random() * 2 - 1) * 0.8;
        s.z = far ? 1 : 0.05 + Math.random() * 0.95; s.pz = s.z; s.t = Math.random();
      },
      draw(I, dt) {
        if (!this.items.length) for (let i = 0; i < 420; i++) { const s = {}; this.spawn(s, false); this.items.push(s); }
        const target = 0.05 + Math.min(0.9, energyEnv * 1.3) + beatFlash * 0.7;
        this.speed += (target - this.speed) * Math.min(1, dt * 3);
        const F = Math.max(W, H) * 0.5, X = W / 2, Y = H / 2, paths = [];
        for (let a = 0; a < 5; a++) paths.push(new Path2D());
        for (const s of this.items) {
          s.pz = s.z;
          s.z -= dt * this.speed * 0.5;
          if (s.z <= 0.02) { this.spawn(s, true); continue; }
          const x = X + (s.x / s.z) * F, y = Y + (s.y / s.z) * F;
          if (x < -50 || x > W + 50 || y < -50 || y > H + 50) { this.spawn(s, true); continue; }
          const px = X + (s.x / s.pz) * F, py = Y + (s.y / s.pz) * F;
          const a = Math.min(4, Math.floor((1 - s.z) * 5));
          paths[a].moveTo(px, py);
          paths[a].lineTo(x + 0.01, y);
        }
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        for (let a = 0; a < 5; a++) {
          ctx.strokeStyle = rgba(mix(accent, WHITE, 0.55 + a * 0.08), clamp01(I * (0.15 + a * 0.2)));
          ctx.lineWidth = Math.max(1, (0.6 + a * 0.45) * ps);
          ctx.stroke(paths[a]);
        }
        ctx.globalCompositeOperation = 'source-over';
      },
    },

    // Panal hexagonal: rejilla de hexágonos; cada golpe lanza una onda que enciende las celdas
    hex: {
      grid: null, key: '', waves: [], last: 0,
      build() {
        const key = W + 'x' + H;
        if (key === this.key) return;
        this.key = key;
        if (!this.grid) this.grid = mk();
        const [c, g] = this.grid, R = Math.max(W, H) / 30, hw = R * Math.sqrt(3) / 2;
        c.width = W; c.height = H;
        this.cells = [];
        for (let row = -1, y = 0; y < H + R * 2; row++, y = row * R * 1.5) {
          for (let x = (row & 1) ? hw : 0; x < W + hw * 2; x += hw * 2) this.cells.push([x, y]);
        }
        this.R = R;
        g.strokeStyle = '#fff';
        g.lineWidth = Math.max(1, ps);
        g.beginPath();
        for (const [x, y] of this.cells) this.hexPath(g, x, y, R * 0.94);
        g.stroke();
      },
      hexPath(g, x, y, r) {
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + i * (Math.PI / 3), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.closePath();
      },
      draw(I, dt) {
        this.build();
        if (lastBeat !== this.last) { this.last = lastBeat; if (this.waves.length < 4) this.waves.push({ r: 0, s: 0.6 + beatFlash * 0.4 }); }
        const reach = Math.hypot(W, H) * 0.55, speed = reach * 0.7;
        for (const w of this.waves) w.r += speed * dt;
        this.waves = this.waves.filter((w) => w.r < reach + this.R * 2);
        ctx.globalAlpha = clamp01(I * (0.1 + 0.08 * Math.min(1, energyEnv * 2)));
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(this.grid[0], 0, 0);
        ctx.globalAlpha = 1;
        if (this.waves.length) {
          const X = W / 2, Y = H / 2, band = this.R * 2.2, paths = [];
          for (let a = 0; a < 5; a++) paths.push(new Path2D());
          for (const [x, y] of this.cells) {
            const d = Math.hypot(x - X, y - Y);
            let v = 0;
            for (const w of this.waves) { const q = 1 - Math.abs(d - w.r) / band; if (q > v) v = q * w.s * (1 - w.r / (reach + this.R * 2)); }
            if (v <= 0.05) continue;
            this.hexPath(paths[Math.min(4, Math.floor(v * 5))], x, y, this.R * 0.86);
          }
          for (let a = 0; a < 5; a++) {
            ctx.fillStyle = rgba(accent, clamp01(I * (a + 1) * 0.07));
            ctx.fill(paths[a]);
          }
        }
        ctx.globalCompositeOperation = 'source-over';
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Utilidades de dibujo
  // ---------------------------------------------------------------------------
  function traceSmooth(g, xs, ys, n) {
    let mx = (xs[n - 1] + xs[0]) / 2, my = (ys[n - 1] + ys[0]) / 2;
    g.moveTo(mx, my);
    for (let k = 0; k < n; k++) {
      const j = k === n - 1 ? 0 : k + 1;
      mx = (xs[k] + xs[j]) / 2; my = (ys[k] + ys[j]) / 2;
      g.quadraticCurveTo(xs[k], ys[k], mx, my);
    }
    g.closePath();
  }

  function traceSmoothOpen(g, xs, ys, n) {
    g.lineTo(xs[0], ys[0]);
    for (let k = 1; k < n - 1; k++) g.quadraticCurveTo(xs[k], ys[k], (xs[k] + xs[k + 1]) / 2, (ys[k] + ys[k + 1]) / 2);
    g.lineTo(xs[n - 1], ys[n - 1]);
  }

  // degradado angular con el color de cada zona del contorno
  function ringGradient(g, p0, alpha, whiten, ox, oy) {
    if (!cycleMode) return rgba(mix(cfg.color1, cfg.color2, whiten), alpha);
    if (!g.createConicGradient) return rgba(mix(tone(p0 + spreadK() * 0.5), WHITE, whiten * 0.6), alpha);
    const gr = g.createConicGradient(0, cx + ox, cy + oy);
    for (let i = 0; i <= 32; i++) gr.addColorStop(i / 32, rgba(mix(tone(p0 + ringP((i / 32) * 4)), WHITE, whiten * 0.6), alpha));
    return gr;
  }

  // degradado horizontal: centro de la pantalla → bordes (t = 0 → 1)
  function sideGradient(g, p0, alpha, whiten, x0 = 0, x1 = W) {
    if (!cycleMode) return rgba(mix(cfg.color1, cfg.color2, whiten), alpha);
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 12; i++) {
      const x = x0 + (x1 - x0) * (i / 12), t = Math.min(1, Math.abs(x - cx) / (W / 2));
      gr.addColorStop(i / 12, rgba(mix(tone(p0 + posP(t)), WHITE, whiten * 0.6), alpha));
    }
    return gr;
  }

  const blurRow = (src, dst, n, r, wrap) => {
    for (let i = 0; i < n; i++) {
      let s = 0, c = 0;
      for (let k = -r; k <= r; k++) {
        let j = i + k;
        if (wrap) j = (j + n) % n; else if (j < 0 || j >= n) continue;
        s += src[j]; c++;
      }
      dst[i] = s / c;
    }
  };

  // ---------------------------------------------------------------------------
  // Estilos del visualizador
  // ---------------------------------------------------------------------------
  const MODE_IMPL = {};

  // 1 · Barras en la silueta ---------------------------------------------------
  MODE_IMPL.ringbars = {
    reset() { this.val = new Float32Array(N); this.peak = new Float32Array(N); this.hold = new Float32Array(N); },
    update(dt) {
      if (!this.val || this.val.length !== N) this.reset();
      for (let k = 0; k < N; k++) {
        const u = arcU[k] + spinOffset * 4;
        const v = spec(ringF(u), ringCh(u));
        this.val[k] = v;
        if (v >= this.peak[k]) { this.peak[k] = v; this.hold[k] = 0.22; }
        else if ((this.hold[k] -= dt) <= 0) this.peak[k] = Math.max(v, this.peak[k] - dt * 0.55);
      }
      if (cfg.particles) {
        const rate = 5 * cfg.particleamount / 100;
        for (let k = 0; k < N; k++) {
          if (this.val[k] > 0.78 && Math.random() < rate * dt * (this.val[k] - 0.7) * 3) this.emit(k, 0.4);
        }
      }
    },
    emit(k, power) {
      const len = barW * 0.5 + minLen + this.val[k] * maxLen;
      spark(cx + baseX[k] * curS + normX[k] * len, cy + baseY[k] * curS + normY[k] * len, normX[k], normY[k], power, ringP(arcU[k]));
    },
    beat(strength, count) {
      for (let i = 0; i < count; i++) {
        let k = (Math.random() * N) | 0;
        for (let j = 0; j < 2; j++) { const c = (Math.random() * N) | 0; if (this.val[c] > this.val[k]) k = c; }
        this.emit(k, 0.5 + strength);
      }
    },
    draw(g, S, ox, oy) {
      g.lineCap = 'round';
      if (cfg.inward) {
        g.lineWidth = barW;
        g.globalAlpha = 0.5;
        g.strokeStyle = rgba(accent);
        g.beginPath();
        for (let k = 0; k < N; k++) {
          const bx = cx + ox + baseX[k] * S, by = cy + oy + baseY[k] * S;
          const len = minLen * 0.5 + this.val[k] * maxLen * 0.3;
          g.moveTo(bx - normX[k] * barW * 0.5, by - normY[k] * barW * 0.5);
          g.lineTo(bx - normX[k] * (barW * 0.5 + len), by - normY[k] * (barW * 0.5 + len));
        }
        g.stroke();
        g.globalAlpha = 1;
      }
      g.lineWidth = barW;
      for (let k = 0; k < N; k++) {
        const v = this.val[k];
        const bx = cx + ox + baseX[k] * S + normX[k] * barW * 0.5;
        const by = cy + oy + baseY[k] * S + normY[k] * barW * 0.5;
        const len = minLen + v * maxLen;
        const tx = bx + normX[k] * len, ty = by + normY[k] * len;
        const p = ringP(arcU[k]), t = Math.min(1, Math.pow(v, 0.7) * 1.3);
        const c1 = tone(p);
        if (len < barW * 1.2) {
          g.strokeStyle = rgba(c1);
        } else {
          const gr = g.createLinearGradient(bx, by, tx, ty);
          gr.addColorStop(0, rgba(c1));
          gr.addColorStop(1, rgba(toneTip(p, t)));
          g.strokeStyle = gr;
        }
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(tx, ty);
        g.stroke();
      }
      if (cfg.peaks) {
        g.lineWidth = barW * 0.8;
        g.strokeStyle = rgba(cycleMode ? mix(accent, WHITE, 0.6) : cfg.color2, 0.85);
        g.beginPath();
        for (let k = 0; k < N; k++) {
          if (this.peak[k] - this.val[k] < 0.02) continue;
          const d = barW * 0.5 + minLen + this.peak[k] * maxLen + barW * 1.1;
          const x = cx + ox + baseX[k] * S + normX[k] * d, y = cy + oy + baseY[k] * S + normY[k] * d;
          g.moveTo(x, y);
          g.lineTo(x + normX[k] * barW * 0.15, y + normY[k] * barW * 0.15);
        }
        g.stroke();
      }
    },
  };

  // 2 · Ondas en la silueta: tres capas (graves, medios, agudos) ----------------
  MODE_IMPL.ringwaves = {
    layers: [
      { lo: 0, hi: 0.45, amp: 1.0, blur: 3, fill: 0.2, width: 2.8, p: 0, rip: 0.2, spd: 1.2 },
      { lo: 0.15, hi: 0.75, amp: 0.75, blur: 2, fill: 0.08, width: 1.9, p: 0.12, rip: 0.28, spd: -1.7 },
      { lo: 0.45, hi: 1.0, amp: 0.55, blur: 1, fill: 0, width: 1.3, p: 0.24, rip: 0.35, spd: 2.4 },
    ],
    reset() { this.tmp = new Float32Array(N); this.d = new Float32Array(N); this.xs = new Float32Array(N); this.ys = new Float32Array(N); this.bx = new Float32Array(N); this.by = new Float32Array(N); },
    update() { if (!this.tmp || this.tmp.length !== N) this.reset(); },
    tips(li, S, ox, oy) {
      const L = this.layers[li];
      for (let k = 0; k < N; k++) {
        const u = arcU[k] + spinOffset * 4;
        const v = spec(L.lo + ringF(u) * (L.hi - L.lo), ringCh(u));
        this.tmp[k] = v * (1 - L.rip + L.rip * Math.sin(arcU[k] * Math.PI * 3 + time * L.spd + li * 2));
      }
      blurRow(this.tmp, this.d, N, L.blur, true);
      for (let k = 0; k < N; k++) {
        const len = barW * 0.4 + li * barW * 0.5 + this.d[k] * maxLen * L.amp;
        this.xs[k] = cx + ox + baseX[k] * S + normX[k] * len;
        this.ys[k] = cy + oy + baseY[k] * S + normY[k] * len;
      }
    },
    beat(strength, count) {
      this.tips(0, curS, 0, 0);
      for (let i = 0; i < count; i++) {
        const k = (Math.random() * N) | 0;
        spark(this.xs[k], this.ys[k], normX[k], normY[k], 0.5 + strength, ringP(arcU[k]));
      }
    },
    draw(g, S, ox, oy) {
      g.lineJoin = 'round';
      for (let k = 0; k < N; k++) { this.bx[k] = cx + ox + baseX[k] * S; this.by[k] = cy + oy + baseY[k] * S; }
      g.beginPath();
      traceSmooth(g, this.bx, this.by, N);
      g.lineWidth = 1.5 * ps;
      g.strokeStyle = ringGradient(g, 0, 0.45, 0.2, ox, oy);
      g.stroke();
      for (let li = 0; li < this.layers.length; li++) {
        const L = this.layers[li];
        this.tips(li, S, ox, oy);
        if (L.fill > 0) {
          g.beginPath();
          traceSmooth(g, this.xs, this.ys, N);
          for (let k = N - 1; k >= 0; k--) { if (k === N - 1) g.moveTo(this.bx[k], this.by[k]); else g.lineTo(this.bx[k], this.by[k]); }
          g.closePath();
          g.fillStyle = ringGradient(g, L.p, L.fill, 0, ox, oy);
          g.fill('evenodd');
        }
        g.beginPath();
        traceSmooth(g, this.xs, this.ys, N);
        g.lineWidth = L.width * Math.sqrt(ps * unit);
        g.strokeStyle = ringGradient(g, L.p, 0.95, 0.35, ox, oy);
        g.stroke();
      }
    },
  };

  // 3 · Ecualizador inferior con reflejo ---------------------------------------
  MODE_IMPL.bottombars = {
    layout() {
      this.M = Math.max(24, Math.min(200, Math.round(cfg.barcount / 2)));
      this.x0 = W * 0.035; this.x1 = W * 0.965;
      this.sp = (this.x1 - this.x0) / this.M;
      this.bw = Math.max(2 * ps, this.sp * Math.max(10, cfg.barwidth) / 100);
      this.base = H * 0.885;
      this.maxH = H * 0.28 * (cfg.barlength / 65);
      if (!this.val || this.val.length !== this.M) { this.val = new Float32Array(this.M); this.peak = new Float32Array(this.M); this.hold = new Float32Array(this.M); }
    },
    reset() { this.layout(); },
    xAt(i) { return this.x0 + (i + 0.5) * this.sp; },
    update(dt) {
      if (!this.val) this.layout();
      const half = (this.x1 - this.x0) / 2;
      for (let i = 0; i < this.M; i++) {
        const x = this.xAt(i), t = Math.abs(x - cx) / half;
        const v = spec(t * 0.95, x < cx ? 0 : 1);
        this.val[i] = v;
        if (v >= this.peak[i]) { this.peak[i] = v; this.hold[i] = 0.25; }
        else if ((this.hold[i] -= dt) <= 0) this.peak[i] = Math.max(v, this.peak[i] - dt * 0.5);
      }
    },
    beat(strength, count) {
      for (let n = 0; n < count; n++) {
        let i = (Math.random() * this.M) | 0;
        for (let j = 0; j < 2; j++) { const c = (Math.random() * this.M) | 0; if (this.val[c] > this.val[i]) i = c; }
        const x = this.xAt(i);
        spark(x, this.base - this.bw - this.val[i] * this.maxH, 0, -1, 0.5 + strength, posP(Math.abs(x - cx) / (W / 2)));
      }
    },
    draw(g, S, ox, oy) {
      const base = this.base + oy;
      g.lineCap = 'round';
      // línea de suelo
      g.fillStyle = sideGradient(g, 0, 0.55, 0.3, this.x0, this.x1);
      g.fillRect(this.x0, base + this.bw * 0.7, this.x1 - this.x0, Math.max(1, 1.5 * ps));
      // reflejo
      g.globalAlpha = 0.22;
      g.lineWidth = this.bw;
      g.strokeStyle = sideGradient(g, 0, 1, 0, this.x0, this.x1);
      g.beginPath();
      for (let i = 0; i < this.M; i++) {
        const x = this.xAt(i) + ox, len = (this.bw * 0.6 + this.val[i] * this.maxH) * 0.32;
        g.moveTo(x, base + this.bw * 1.6);
        g.lineTo(x, base + this.bw * 1.6 + len);
      }
      g.stroke();
      g.globalAlpha = 1;
      // barras
      for (let i = 0; i < this.M; i++) {
        const x = this.xAt(i) + ox, v = this.val[i];
        const top = base - this.bw * 0.3 - v * this.maxH;
        const p = posP(Math.abs(x - cx) / (W / 2)), t = Math.min(1, Math.pow(v, 0.7) * 1.3);
        const gr = g.createLinearGradient(0, base, 0, top);
        gr.addColorStop(0, rgba(tone(p)));
        gr.addColorStop(1, rgba(toneTip(p, t)));
        g.strokeStyle = gr;
        g.beginPath();
        g.moveTo(x, base);
        g.lineTo(x, Math.min(base - 0.5, top));
        g.stroke();
      }
      if (cfg.peaks) {
        g.strokeStyle = rgba(cycleMode ? mix(accent, WHITE, 0.6) : cfg.color2, 0.85);
        g.lineWidth = Math.max(1, this.bw * 0.45);
        g.lineCap = 'butt';
        g.beginPath();
        for (let i = 0; i < this.M; i++) {
          if (this.peak[i] - this.val[i] < 0.02) continue;
          const x = this.xAt(i) + ox, y = base - this.bw * 1.2 - this.peak[i] * this.maxH - this.bw;
          g.moveTo(x - this.bw * 0.5, y);
          g.lineTo(x + this.bw * 0.5, y);
        }
        g.stroke();
        g.lineCap = 'round';
      }
    },
  };

  // 4 · LED desde los laterales ------------------------------------------------
  MODE_IMPL.sideled = {
    reset() { this.R = 0; },
    update(dt) {
      const R = Math.max(10, Math.min(40, Math.round(cfg.barcount / 8)));
      if (R !== this.R) { this.R = R; this.val = [new Float32Array(R), new Float32Array(R)]; this.peak = [new Float32Array(R), new Float32Array(R)]; this.hold = [new Float32Array(R), new Float32Array(R)]; }
      for (let s = 0; s < 2; s++) {
        for (let r = 0; r < R; r++) {
          const t = Math.abs(r - (R - 1) / 2) / ((R - 1) / 2);
          const v = spec(t, s);
          this.val[s][r] = v;
          if (v >= this.peak[s][r]) { this.peak[s][r] = v; this.hold[s][r] = 0.35; }
          else if ((this.hold[s][r] -= dt) <= 0) this.peak[s][r] = Math.max(v, this.peak[s][r] - dt * 0.45);
        }
      }
    },
    geom(S) {
      // si el reloj queda encima o debajo de las columnas, se acortan para no taparlo
      let top = 0, bot = 0;
      const reach = sw * pulseK + W * 0.02;
      if (clockBox && (clockBox.x0 < cx - reach || clockBox.x1 > cx + reach)) {
        if (clockBox.y1 < cy) top = clockBox.y1; else bot = H - clockBox.y0;
      }
      // la frase ocupa casi todo el ancho: las columnas terminan antes de llegar a ella
      if (quoteBand) {
        if (quoteBand.y0 > cy) bot = Math.max(bot, H - quoteBand.y0);
        else top = Math.max(top, quoteBand.y1);
      }
      const half = Math.max(H * 0.18, Math.min(H * 0.37, cy - top - H * 0.03, H - bot - H * 0.03 - cy));
      const R = this.R, span = half * 2, rowH = span / R, bh = rowH * 0.62;
      const outer = W * 0.025, inner = sw * S + W * 0.02, L = Math.max(10, cx - inner - outer);
      const segW = Math.max(4 * ps, bh * 1.35), gap = Math.max(2 * ps, bh * 0.38);
      const count = Math.max(4, Math.floor(L / (segW + gap)));
      return { R, rowH, bh, outer, segW, gap, count, top: cy - span / 2 };
    },
    beat(strength, count) {
      const G = this.geom(curS);
      for (let n = 0; n < count; n++) {
        const s = Math.random() < 0.5 ? 0 : 1, r = (Math.random() * G.R) | 0;
        const lit = this.val[s][r] * G.count, d = G.outer + lit * (G.segW + G.gap);
        spark(s ? W - d : d, G.top + (r + 0.5) * G.rowH, s ? -1 : 1, 0, 0.4 + strength, posP(lit / G.count));
      }
    },
    draw(g, S, ox, oy) {
      const G = this.geom(S);
      const rect = (s, r, j) => {
        const x = s ? W - G.outer - (j + 1) * G.segW - j * G.gap : G.outer + j * (G.segW + G.gap);
        g.rect(x + ox, G.top + r * G.rowH + (G.rowH - G.bh) / 2 + oy, G.segW, G.bh);
      };
      // rejilla apagada
      g.fillStyle = rgba(accent, 0.07);
      g.beginPath();
      for (let s = 0; s < 2; s++) for (let r = 0; r < G.R; r++) for (let j = 0; j < G.count; j++) rect(s, r, j);
      g.fill();
      // segmentos encendidos, agrupados por columna (mismo color)
      for (let j = 0; j < G.count; j++) {
        const t = j / (G.count - 1);
        g.fillStyle = rgba(toneTip(posP(t), t * 0.55));
        g.beginPath();
        let any = false;
        for (let s = 0; s < 2; s++) {
          for (let r = 0; r < G.R; r++) {
            if (this.val[s][r] * G.count > j + 0.15) { rect(s, r, j); any = true; }
          }
        }
        if (any) g.fill();
      }
      // pico
      g.fillStyle = rgba(cycleMode ? mix(accent, WHITE, 0.7) : cfg.color2, 0.9);
      g.beginPath();
      for (let s = 0; s < 2; s++) {
        for (let r = 0; r < G.R; r++) {
          const j = Math.min(G.count - 1, Math.round(this.peak[s][r] * G.count));
          if (j > 0 && this.peak[s][r] - this.val[s][r] > 0.02) rect(s, r, j);
        }
      }
      g.fill();
    },
  };

  // 5 · Ondas de lado a lado ---------------------------------------------------
  MODE_IMPL.horizon = {
    lines: [
      { cyc: 3.2, spd: 1.1, amp: 1.0, p: 0, w: 2.8 },
      { cyc: 5.1, spd: -1.5, amp: 0.8, p: 0.08, w: 1.9 },
      { cyc: 2.3, spd: 0.7, amp: 0.66, p: 0.16, w: 1.7 },
      { cyc: 7.4, spd: 2.2, amp: 0.45, p: 0.24, w: 1.2 },
      { cyc: 4.2, spd: -0.9, amp: 0.36, p: 0.32, w: 1.0 },
    ],
    reset() { this.n = 0; },
    prep(S) {
      const step = 5 * ps, n = Math.ceil(W / step) + 1;
      if (n !== this.n) { this.n = n; this.v = new Float32Array(n); this.env = new Float32Array(n); this.xs = new Float32Array(n); this.ys = new Float32Array(n); }
      const inner = sw * S * 0.5;
      for (let i = 0; i < n; i++) {
        const x = Math.min(W, i * step), d = Math.abs(x - cx);
        const t = clamp01((d - inner) / (W / 2 - inner));
        this.xs[i] = x;
        this.v[i] = spec(t * 0.92, x < cx ? 0 : 1);
        this.env[i] = Math.pow(Math.sin((Math.PI * x) / W), 0.8);
      }
    },
    line(li, oy) {
      const L = this.lines[li], A = H * 0.3 * (cfg.barlength / 65) * L.amp;
      for (let i = 0; i < this.n; i++) {
        const ph = (this.xs[i] / W) * Math.PI * 2 * L.cyc - time * L.spd + li * 1.3;
        this.ys[i] = cy + oy + A * (0.08 + this.v[i]) * this.env[i] * Math.sin(ph);
      }
    },
    beat(strength, count) {
      this.prep(curS);
      this.line(0, 0);
      for (let k = 0; k < count; k++) {
        const i = (Math.random() * this.n) | 0;
        spark(this.xs[i], this.ys[i], (Math.random() - 0.5) * 0.6, this.ys[i] < cy ? -1 : 1, 0.4 + strength, posP(Math.abs(this.xs[i] - cx) / (W / 2)));
      }
    },
    draw(g, S, ox, oy) {
      this.prep(S);
      g.lineJoin = 'round';
      g.lineCap = 'round';
      for (let li = this.lines.length - 1; li >= 0; li--) {
        const L = this.lines[li];
        this.line(li, oy);
        if (li === 0) {
          // cinta: la onda y su reflejo rellenos con poca opacidad
          g.beginPath();
          g.moveTo(this.xs[0], this.ys[0]);
          traceSmoothOpen(g, this.xs, this.ys, this.n);
          for (let i = this.n - 1; i >= 0; i--) g.lineTo(this.xs[i], 2 * (cy + oy) - this.ys[i]);
          g.closePath();
          g.fillStyle = sideGradient(g, L.p, 0.12, 0);
          g.fill();
        }
        g.beginPath();
        g.moveTo(this.xs[0], this.ys[0]);
        traceSmoothOpen(g, this.xs, this.ys, this.n);
        g.lineWidth = L.w * Math.sqrt(ps * unit);
        g.strokeStyle = sideGradient(g, L.p, 0.95, 0.3);
        g.stroke();
      }
    },
  };

  // 6 · Ondas desde arriba y abajo ---------------------------------------------
  MODE_IMPL.curtains = {
    layers: [
      { amp: 1.0, blur: 6, alpha: 0.07, p: 0.2, ph: 0 },
      { amp: 0.74, blur: 3, alpha: 0.11, p: 0.1, ph: 2 },
      { amp: 0.5, blur: 1, alpha: 0.17, p: 0, ph: 4 },
    ],
    reset() { this.n = 0; },
    update() { this.prep(); },
    prep() {
      const step = 8 * ps, n = Math.ceil(W / step) + 1;
      if (n !== this.n) { this.n = n; this.raw = [new Float32Array(n), new Float32Array(n)]; this.b = new Float32Array(n); this.xs = new Float32Array(n); this.ys = new Float32Array(n); }
      for (let i = 0; i < n; i++) {
        const x = Math.min(W, i * step), t = Math.abs(x - cx) / (W / 2), ch = x < cx ? 0 : 1;
        this.xs[i] = x;
        this.raw[0][i] = spec(0.06 + t * 0.9, ch); // arriba
        this.raw[1][i] = spec(t * 0.95, ch);       // abajo
      }
    },
    heights(side, li) {
      const L = this.layers[li], maxH = H * 0.2 * (cfg.barlength / 65);
      blurRow(this.raw[side], this.b, this.n, L.blur, false);
      for (let i = 0; i < this.n; i++) {
        const wob = 0.85 + 0.15 * Math.sin((this.xs[i] / W) * Math.PI * 6 + time * 1.3 + L.ph + side);
        const h = H * 0.012 + this.b[i] * maxH * L.amp * wob;
        this.ys[i] = side ? H - h : h;
      }
    },
    beat(strength, count) {
      for (let k = 0; k < count; k++) {
        const side = Math.random() < 0.5 ? 0 : 1;
        this.heights(side, 2);
        const i = (Math.random() * this.n) | 0;
        spark(this.xs[i], this.ys[i], 0, side ? -1 : 1, 0.4 + strength, posP(Math.abs(this.xs[i] - cx) / (W / 2)));
      }
    },
    draw(g, S, ox, oy) {
      g.lineJoin = 'round';
      for (let side = 0; side < 2; side++) {
        const edge = side ? H : 0;
        for (let li = 0; li < this.layers.length; li++) {
          const L = this.layers[li];
          this.heights(side, li);
          for (let i = 0; i < this.n; i++) this.ys[i] += oy;
          g.beginPath();
          g.moveTo(0, edge);
          traceSmoothOpen(g, this.xs, this.ys, this.n);
          g.lineTo(W, edge);
          g.closePath();
          g.fillStyle = sideGradient(g, L.p, L.alpha, 0);
          g.fill();
          g.beginPath();
          g.moveTo(this.xs[0], this.ys[0]);
          traceSmoothOpen(g, this.xs, this.ys, this.n);
          g.lineWidth = (1 + li * 0.6) * Math.sqrt(ps * unit);
          g.strokeStyle = sideGradient(g, L.p, 0.45 + li * 0.25, 0.35);
          g.stroke();
        }
      }
    },
  };

  // 7 · Rayos de luz desde detrás del logo -------------------------------------
  MODE_IMPL.rays = {
    rot: 0,
    update(dt) { this.rot += dt * 0.035 * (1 + Math.min(2, energyEnv * 3)) * (cfg.spin < 0 ? -1 : 1); },
    ray(k, K, S) {
      const th = ((k + 0.5) / K) * Math.PI * 2 + this.rot;
      let a = th % (Math.PI * 2); if (a < 0) a += Math.PI * 2;
      const u = a / (Math.PI / 2);
      const v = spec(ringF(u), Math.cos(th) < 0 ? 0 : 1);
      const R0 = sw * S * 0.2, Rmax = Math.hypot(W, H) * 0.5 * 0.85 * (cfg.barlength / 65);
      return { th, v, u, R0, L: R0 + (0.12 + v) * Rmax * 0.85 };
    },
    beat(strength, count) {
      const K = Math.max(24, Math.min(140, Math.round(cfg.barcount / 3)));
      for (let n = 0; n < count; n++) {
        const r = this.ray((Math.random() * K) | 0, K, curS), d = r.L * (0.5 + Math.random() * 0.4);
        spark(cx + Math.cos(r.th) * d, cy + Math.sin(r.th) * d, Math.cos(r.th), Math.sin(r.th), 0.6 + strength, ringP(r.u));
      }
    },
    draw(g, S, ox, oy) {
      const K = Math.max(24, Math.min(140, Math.round(cfg.barcount / 3)));
      const ha = (Math.PI / K) * 0.55 * (cfg.barwidth / 55);
      const X = cx + ox, Y = cy + oy;
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < K; k++) {
        const r = this.ray(k, K, S), p = ringP(r.u), c = mix(tone(p), WHITE, 0.15 * r.v);
        const gr = g.createRadialGradient(X, Y, r.R0, X, Y, r.L);
        gr.addColorStop(0, rgba(c, 0.26 + 0.4 * r.v));
        gr.addColorStop(0.45, rgba(c, 0.06 + 0.14 * r.v));
        gr.addColorStop(1, rgba(c, 0));
        g.fillStyle = gr;
        const a0 = r.th - ha, a1 = r.th + ha;
        g.beginPath();
        g.moveTo(X + Math.cos(a0) * r.R0, Y + Math.sin(a0) * r.R0);
        g.lineTo(X + Math.cos(a0) * r.L, Y + Math.sin(a0) * r.L);
        g.lineTo(X + Math.cos(a1) * r.L, Y + Math.sin(a1) * r.L);
        g.lineTo(X + Math.cos(a1) * r.R0, Y + Math.sin(a1) * r.R0);
        g.closePath();
        g.fill();
      }
      const core = g.createRadialGradient(X, Y, 0, X, Y, sw * S * 1.3);
      core.addColorStop(0, rgba(accent, 0.25 + 0.35 * beatFlash));
      core.addColorStop(1, rgba(accent, 0));
      g.fillStyle = core;
      g.fillRect(X - sw * 2, Y - sw * 2, sw * 4, sw * 4);
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 8 · Pulsos expansivos con la forma del logo --------------------------------
  MODE_IMPL.pulses = {
    rings: [], since: 0,
    reset() { this.n = 0; },
    spawn(strength) {
      if (this.rings.length < 10) this.rings.push({ t: 0, dur: 1.7 + strength * 0.9, s: strength, p: Math.random() * 0.15 });
      this.since = 0;
    },
    update(dt) {
      if (this.n !== N) { this.n = N; this.xs = new Float32Array(N); this.ys = new Float32Array(N); this.tmp = new Float32Array(N); this.d = new Float32Array(N); }
      this.since += dt;
      if (this.since > 1.6 && energyEnv > 0.06) this.spawn(0.35);
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.t += dt;
        if (r.t >= r.dur) this.rings.splice(i, 1);
      }
    },
    beat(strength, count) {
      this.spawn(strength);
      for (let i = 0; i < count; i++) {
        const k = (Math.random() * N) | 0;
        spark(cx + baseX[k] * curS, cy + baseY[k] * curS, normX[k], normY[k], 0.5 + strength, ringP(arcU[k]));
      }
    },
    draw(g, S, ox, oy) {
      const Dmax = Math.hypot(W, H) * 0.55;
      g.lineJoin = 'round';
      for (const r of this.rings) {
        const x = r.t / r.dur, d = barW + Dmax * Math.pow(x, 0.75);
        const c = clamp01(d / (sw * 1.2)); // de la silueta a un óvalo según se aleja
        for (let k = 0; k < N; k++) {
          const bl = Math.hypot(baseX[k], baseY[k]) || 1;
          const dx = normX[k] * (1 - c) + (baseX[k] / bl) * c, dy = normY[k] * (1 - c) + (baseY[k] / bl) * c;
          this.xs[k] = cx + ox + baseX[k] * S + dx * d;
          this.ys[k] = cy + oy + baseY[k] * S + dy * d;
        }
        g.beginPath();
        traceSmooth(g, this.xs, this.ys, N);
        g.lineWidth = Math.max(1, barW * (0.4 + 1.6 * (1 - x)) * (0.6 + 0.6 * r.s));
        g.strokeStyle = ringGradient(g, r.p, Math.pow(1 - x, 1.6) * (0.35 + 0.65 * r.s), 0.25, ox, oy);
        g.stroke();
      }
      // contorno vivo: ondula con el espectro
      for (let pass = 0; pass < 2; pass++) {
        for (let k = 0; k < N; k++) {
          const u = arcU[k] + spinOffset * 4;
          this.tmp[k] = spec(ringF(u), ringCh(u));
        }
        blurRow(this.tmp, this.d, N, 2, true);
        for (let k = 0; k < N; k++) {
          const len = barW * 0.5 + this.d[k] * maxLen * (pass ? 0.8 : 0.4);
          this.xs[k] = cx + ox + baseX[k] * S + normX[k] * len;
          this.ys[k] = cy + oy + baseY[k] * S + normY[k] * len;
        }
        g.beginPath();
        traceSmooth(g, this.xs, this.ys, N);
        const bassN = Math.min(1, bassEnv * 1.25);
        g.lineWidth = (pass ? 1.2 : 2 + 3 * bassN) * Math.sqrt(ps * unit);
        g.strokeStyle = ringGradient(g, pass * 0.1, pass ? 0.45 : 0.95, 0.35, ox, oy);
        g.stroke();
      }
    },
  };

  // 9 · Cordillera: historial del espectro en perspectiva ----------------------
  MODE_IMPL.ridges = {
    rows: [], acc: 0, P: 96, ROWS: 34,
    reset() { this.rows = []; },
    snapshot() {
      const P = this.P, raw = new Float32Array(P), out = new Float32Array(P);
      for (let i = 0; i < P; i++) {
        const t = Math.abs(i - (P - 1) / 2) / ((P - 1) / 2);
        raw[i] = spec(t * 0.95, i < P / 2 ? 0 : 1) * Math.pow(Math.sin((Math.PI * (i + 0.5)) / P), 0.7);
      }
      blurRow(raw, out, P, 1, false);
      return out;
    },
    update(dt) {
      this.acc += dt;
      while (this.acc >= 1 / 24) {
        this.acc -= 1 / 24;
        this.rows.unshift(this.snapshot());
        if (this.rows.length > this.ROWS) this.rows.pop();
      }
    },
    row(r, ox, oy) {
      const z = r / (this.ROWS - 1), P = this.P;
      const yb = H * 0.6 + (H * 0.94 - H * 0.6) * Math.pow(1 - z, 1.6) + oy;
      const sc = 1 - 0.5 * z, a = H * 0.17 * (cfg.barlength / 65) * (1 - 0.55 * z);
      return { z, yb, x: (i) => cx + ox + (i / (P - 1) - 0.5) * W * 1.04 * sc, a };
    },
    beat(strength, count) {
      if (!this.rows.length) return;
      const R = this.row(0, 0, 0), vals = this.rows[0];
      for (let n = 0; n < count; n++) {
        const i = (Math.random() * this.P) | 0;
        spark(R.x(i), R.yb - vals[i] * R.a, 0, -1, 0.4 + strength, 0);
      }
    },
    draw(g, S, ox, oy) {
      const P = this.P, fillC = rgba(cfg.bgcolor, 0.9);
      g.lineJoin = 'round';
      for (let r = this.rows.length - 1; r >= 0; r--) {
        const vals = this.rows[r], R = this.row(r, ox, oy);
        g.beginPath();
        g.moveTo(R.x(0), R.yb);
        for (let i = 0; i < P; i++) g.lineTo(R.x(i), R.yb - vals[i] * R.a);
        g.lineTo(R.x(P - 1), R.yb);
        g.closePath();
        g.fillStyle = fillC;
        g.fill();
        g.beginPath();
        for (let i = 0; i < P; i++) { if (i) g.lineTo(R.x(i), R.yb - vals[i] * R.a); else g.moveTo(R.x(i), R.yb - vals[i] * R.a); }
        g.lineWidth = (2.2 - 1.4 * R.z) * Math.sqrt(ps * unit);
        g.strokeStyle = rgba(mix(tone(posP(R.z) * 2), WHITE, 0.25 * (1 - R.z)), 1 - 0.8 * R.z);
        g.stroke();
      }
    },
  };

  // 10 · Órbita de partículas alrededor de la silueta --------------------------
  MODE_IMPL.orbit = {
    parts: [], count: 0,
    reset() { this.parts = []; },
    build() {
      const count = Math.max(200, Math.min(1400, Math.round(cfg.barcount * 4)));
      this.parts = [];
      for (let i = 0; i < count; i++) {
        const shell = i % 4; // cuatro órbitas con la forma del logo
        this.parts.push({
          s: Math.random(), l: shell / 3 + (Math.random() - 0.5) * 0.07,
          spd: (0.05 - shell * 0.009 + Math.random() * 0.012) * (shell % 2 ? -1 : 1),
          r: (0.8 + Math.random() * 1.8) * ps, ph: Math.random() * Math.PI * 2, px: NaN, py: NaN,
        });
      }
      this.count = count;
    },
    update(dt) {
      if (!this.parts.length || this.count !== Math.max(200, Math.min(1400, Math.round(cfg.barcount * 4)))) this.build();
      const speed = 1 + Math.min(3, energyEnv * 4);
      for (const p of this.parts) { p.s += p.spd * dt * speed; p.s -= Math.floor(p.s); }
    },
    draw(g, S, ox, oy) {
      const bassN = Math.min(1, bassEnv * 1.25);
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      for (const p of this.parts) {
        const x0 = p.s * N, k0 = Math.floor(x0) % N, k1 = (k0 + 1) % N, fr = x0 - Math.floor(x0);
        const bx = baseX[k0] + (baseX[k1] - baseX[k0]) * fr, by = baseY[k0] + (baseY[k1] - baseY[k0]) * fr;
        let nx = normX[k0] + (normX[k1] - normX[k0]) * fr, ny = normY[k0] + (normY[k1] - normY[k0]) * fr;
        const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        let u1 = arcU[k1]; if (u1 < arcU[k0]) u1 += 4;
        const u = arcU[k0] + (u1 - arcU[k0]) * fr;
        const uu = u + spinOffset * 4;
        const v = spec(ringF(uu), ringCh(uu));
        const d = barW * 0.5 + p.l * maxLen * 0.6 + v * maxLen * (0.25 + 0.45 * p.l) + bassN * maxLen * 0.1 * p.l + Math.sin(time * 2 + p.ph) * maxLen * 0.015;
        const x = cx + ox + bx * S + nx * d, y = cy + oy + by * S + ny * d;
        const a = (0.25 + 0.75 * Math.min(1, v * 1.4)) * (1 - 0.45 * p.l);
        g.strokeStyle = rgba(mix(tone(ringP(u) + p.l * 0.08), WHITE, 0.25 * v), a);
        g.lineWidth = p.r * (0.8 + v);
        g.beginPath();
        const far = Number.isNaN(p.px) || Math.abs(p.px - x) + Math.abs(p.py - y) > maxLen * 0.5;
        g.moveTo(far ? x : p.px, far ? y : p.py);
        g.lineTo(x + 0.01, y);
        g.stroke();
        p.px = x; p.py = y;
      }
      g.globalCompositeOperation = 'source-over';
    },
  };

  // ===========================================================================
  // Estilos 11-20 (pensados para el logo plano; funcionan con cualquier logo)
  // ===========================================================================

  // franja vertical libre (px del lienzo) que dejan el reloj y la frase, para estilos de lado a lado
  function freeBand(reach) {
    let top = 0, bot = H;
    if (clockBox && (clockBox.x0 < cx - reach || clockBox.x1 > cx + reach)) {
      if (clockBox.y1 < cy) top = clockBox.y1; else if (clockBox.y0 > cy) bot = clockBox.y0;
    }
    if (quoteBand) {
      if (quoteBand.y0 > cy) bot = Math.min(bot, quoteBand.y0); else top = Math.max(top, quoteBand.y1);
    }
    return { top, bot };
  }

  // espectro en espejo para columnas: c de 0 a C-1; graves en el centro, agudos en los bordes
  const colT = (c, C) => Math.abs(c - (C - 1) / 2) / ((C - 1) / 2 || 1);
  const colSpec = (c, C) => spec(colT(c, C), c < C / 2 ? 0 : 1);
  // media de una zona del espectro (f0-f1), ambos canales
  function bandAvg(f0, f1) {
    let s = 0;
    for (let i = 0; i < 8; i++) s += spec(f0 + (f1 - f0) * (i / 7), 2);
    return s / 8;
  }
  // punto de una elipse en el ángulo th y su normal hacia fuera
  function ellPt(X, Y, rx, ry, th) {
    const c = Math.cos(th), s = Math.sin(th);
    let nx = c / rx, ny = s / ry;
    const l = Math.hypot(nx, ny) || 1;
    return [X + c * rx, Y + s * ry, nx / l, ny / l];
  }
  // círculo difuminado (sprite) de un color, para fuego y destellos
  function paintSoft(g, size, col, core, a) {
    g.clearRect(0, 0, size, size);
    const r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, rgba(mix(col, WHITE, core), a));
    gr.addColorStop(0.4, rgba(col, a * 0.5));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
  }
  // borra con suavidad lo dibujado detrás del reloj y de la frase (para estilos que llenan la pantalla)
  function clearTextAreas(g, strength) {
    const boxes = [];
    if (clockBox) boxes.push(clockBox);
    if (quoteBand && quoteBand.x1 > quoteBand.x0) boxes.push(quoteBand);
    if (mediaBox) boxes.push(mediaBox);
    if (!boxes.length) return;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const b of boxes) {
      const bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2;
      const rx = (b.x1 - b.x0) / 2 + H * 0.05, ry = (b.y1 - b.y0) / 2 + H * 0.05;
      g.setTransform(rx, 0, 0, ry, bx, by);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1.414);
      gr.addColorStop(0, `rgba(0,0,0,${strength})`);
      gr.addColorStop(0.62, `rgba(0,0,0,${strength})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(-1.5, -1.5, 3, 3);
    }
    g.restore();
  }
  const ALPHA_STEPS = 6; // los trazos con transparencia parecida se dibujan juntos (más rápido)

  // 11 · Disco de vinilo: un plato que gira detrás del logo, en perspectiva, con barras en el borde
  MODE_IMPL.vinyl = {
    rot: 0, K: 0,
    reset() { this.K = 0; },
    update(dt) {
      const K = Math.max(48, Math.min(240, Math.round(cfg.barcount / 1.4)));
      if (K !== this.K) { this.K = K; this.val = new Float32Array(K); this.peak = new Float32Array(K); this.hold = new Float32Array(K); }
      this.rot += dt * (0.6 + Math.min(2.5, energyEnv * 3)) * (cfg.spin < 0 ? -1 : 1);
      for (let k = 0; k < K; k++) {
        const u = ((k + 0.5) / K) * 4 + spinOffset * 4;
        const v = spec(ringF(u), ringCh(u));
        this.val[k] = v;
        if (v >= this.peak[k]) { this.peak[k] = v; this.hold[k] = 0.25; }
        else if ((this.hold[k] -= dt) <= 0) this.peak[k] = Math.max(v, this.peak[k] - dt * 0.5);
      }
    },
    geo(S) { const rx = sw * S * 1.18; return { rx, ry: rx * 0.44, len: maxLen * 0.85 }; },
    bar(k, G, X, Y) {
      const th = ((k + 0.5) / this.K) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      let dx = c * 0.35, dy = s;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l; dy /= l;
      return { x: X + c * G.rx, y: Y + s * G.ry, dx, dy, u: ((k + 0.5) / this.K) * 4 };
    },
    beat(strength, count) {
      if (!this.K) return;
      const G = this.geo(curS);
      for (let n = 0; n < count; n++) {
        let k = (Math.random() * this.K) | 0;
        for (let j = 0; j < 2; j++) { const c = (Math.random() * this.K) | 0; if (this.val[c] > this.val[k]) k = c; }
        const b = this.bar(k, G, cx, cy), d = minLen + this.val[k] * G.len;
        spark(b.x + b.dx * d, b.y + b.dy * d, b.dx, b.dy, 0.5 + strength, ringP(b.u));
      }
    },
    draw(g, S, ox, oy) {
      if (!this.K) return;
      const X = cx + ox, Y = cy + oy, G = this.geo(S), bassN = Math.min(1, bassEnv * 1.25), k = G.ry / G.rx;
      // disco negro con surcos
      const disc = g.createRadialGradient(X, Y, G.rx * 0.1, X, Y, G.rx);
      disc.addColorStop(0, '#1a1c24'); disc.addColorStop(0.75, '#0c0d12'); disc.addColorStop(1, '#040506');
      g.save();
      g.translate(X, Y); g.scale(1, k); g.translate(-X, -Y);
      g.fillStyle = disc;
      g.beginPath(); g.arc(X, Y, G.rx, 0, Math.PI * 2); g.fill();
      // reflejo que gira (se ve el giro del disco)
      if (g.createConicGradient) {
        const sh = g.createConicGradient(this.rot, X, Y), a = 0.09 + 0.1 * bassN;
        for (const o of [0, 0.5]) {
          sh.addColorStop(o, 'rgba(255,255,255,0)');
          sh.addColorStop(o + 0.06, `rgba(255,255,255,${a})`);
          sh.addColorStop(o + 0.13, 'rgba(255,255,255,0)');
        }
        sh.addColorStop(1, 'rgba(255,255,255,0)');
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = sh;
        g.beginPath(); g.arc(X, Y, G.rx * 0.985, 0, Math.PI * 2); g.fill();
        g.globalCompositeOperation = 'source-over';
      }
      g.restore();
      g.lineWidth = Math.max(1, 0.9 * ps);
      g.strokeStyle = 'rgba(255,255,255,0.05)';
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const r = G.rx * (0.34 + 0.62 * (i / 15));
        g.moveTo(X + r, Y);
        g.ellipse(X, Y, r, r * k, 0, 0, Math.PI * 2);
      }
      g.stroke();
      // borde iluminado
      g.globalCompositeOperation = 'lighter';
      g.lineWidth = (1.5 + 2.5 * bassN) * Math.sqrt(ps * unit);
      g.strokeStyle = ringGradient(g, 0, 0.55 + 0.45 * bassN, 0.2, ox, oy);
      g.beginPath(); g.ellipse(X, Y, G.rx, G.ry, 0, 0, Math.PI * 2); g.stroke();
      g.globalCompositeOperation = 'source-over';
      // barras de pie sobre el borde
      const per = Math.PI * (3 * (G.rx + G.ry) - Math.sqrt((3 * G.rx + G.ry) * (G.rx + 3 * G.ry)));
      const bw = Math.max(1, Math.min(40 * ps, (per / this.K) * Math.max(5, cfg.barwidth) / 100));
      g.lineWidth = bw;
      g.lineCap = 'round';
      for (let i = 0; i < this.K; i++) {
        const b = this.bar(i, G, X, Y), v = this.val[i];
        const x0 = b.x + b.dx * bw * 0.6, y0 = b.y + b.dy * bw * 0.6, len = minLen + v * G.len;
        const p = ringP(b.u), t = Math.min(1, Math.pow(v, 0.7) * 1.3);
        if (len < bw * 1.2) g.strokeStyle = rgba(tone(p));
        else {
          const gr = g.createLinearGradient(x0, y0, x0 + b.dx * len, y0 + b.dy * len);
          gr.addColorStop(0, rgba(tone(p)));
          gr.addColorStop(1, rgba(toneTip(p, t)));
          g.strokeStyle = gr;
        }
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + b.dx * len, y0 + b.dy * len); g.stroke();
      }
      if (cfg.peaks) {
        g.strokeStyle = rgba(cycleMode ? mix(accent, WHITE, 0.6) : cfg.color2, 0.85);
        g.lineWidth = bw * 0.8;
        g.beginPath();
        for (let i = 0; i < this.K; i++) {
          if (this.peak[i] - this.val[i] < 0.02) continue;
          const b = this.bar(i, G, X, Y), d = bw * 0.6 + minLen + this.peak[i] * G.len + bw * 1.1;
          g.moveTo(b.x + b.dx * d, b.y + b.dy * d);
          g.lineTo(b.x + b.dx * (d + bw * 0.15), b.y + b.dy * (d + bw * 0.15));
        }
        g.stroke();
      }
    },
  };

  // 12 · Túnel hexagonal: hexágonos que vienen hacia la pantalla; los cercanos siguen a los graves
  MODE_IMPL.tunnel = {
    rings: [], since: 0, rot: 0, boost: 0, gap: 0.22,
    reset() { this.rings = []; this.since = 0; },
    r0() { return Math.max(8, sw * 0.1); },
    smax() { return Math.log((Math.hypot(W, H) * 0.62) / this.r0()); },
    update(dt) {
      const smax = this.smax();
      if (!this.rings.length) for (let s = smax - 0.05; s > 0; s -= this.gap) this.rings.push({ s, flash: 0 });
      const speed = 0.3 + Math.min(1.6, energyEnv * 2.4) + this.boost;
      this.boost *= Math.exp(-2.5 * dt);
      this.rot += dt * 0.06 * (1 + Math.min(2, energyEnv * 3)) * (cfg.spin < 0 ? -1 : 1);
      for (const r of this.rings) { r.s += dt * speed; r.flash *= Math.exp(-4 * dt); }
      this.since += dt * speed;
      while (this.since >= this.gap) { this.since -= this.gap; this.rings.push({ s: this.since, flash: 0 }); }
      this.rings = this.rings.filter((r) => r.s < smax);
    },
    vertex(R, a, X, Y) { return [X + Math.cos(a) * R * 1.3, Y + Math.sin(a) * R]; },
    beat(strength, count) {
      this.boost = Math.min(1.6, this.boost + strength * 0.9);
      let best = null;
      for (const r of this.rings) if (r.s > 1.2 && (!best || r.s < best.s)) best = r;
      if (best) best.flash = Math.max(best.flash, strength);
      const R = this.r0() * Math.exp(Math.min(this.smax() * 0.6, 2.2));
      for (let n = 0; n < count; n++) {
        const a = this.rot + ((Math.random() * 6) | 0) * (Math.PI / 3);
        const [x, y] = this.vertex(R, a, cx, cy);
        spark(x, y, Math.cos(a) * 1.3, Math.sin(a), 0.6 + strength, Math.random() * spreadK());
      }
    },
    draw(g, S, ox, oy) {
      const X = cx + ox, Y = cy + oy, r0 = this.r0(), smax = this.smax(), lw0 = Math.sqrt(ps * unit);
      const bassN = Math.min(1, bassEnv * 1.25);
      g.globalCompositeOperation = 'lighter';
      g.lineJoin = 'round';
      g.lineCap = 'round';
      // brillo del fondo del túnel
      const core = g.createRadialGradient(X, Y, 0, X, Y, sw * S * 1.5);
      core.addColorStop(0, rgba(accent, 0.22 + 0.3 * bassN));
      core.addColorStop(1, rgba(accent, 0));
      g.fillStyle = core;
      g.fillRect(X - sw * 3, Y - sw * 3, sw * 6, sw * 6);
      // aristas del túnel
      g.strokeStyle = rgba(accent, 0.1);
      g.lineWidth = lw0;
      g.beginPath();
      const Rf = r0 * Math.exp(smax);
      for (let i = 0; i < 6; i++) {
        const a = this.rot + i * (Math.PI / 3);
        const [x0, y0] = this.vertex(r0 * 2, a, X, Y), [x1, y1] = this.vertex(Rf, a + smax * 0.12, X, Y);
        g.moveTo(x0, y0); g.lineTo(x1, y1);
      }
      g.stroke();
      // anillos: cerca (grandes) = graves, lejos (pequeños) = agudos
      for (const ring of this.rings) {
        const R = r0 * Math.exp(ring.s), q = ring.s / smax, f = 1 - q;
        const fade = Math.min(1, ring.s / 0.7) * Math.min(1, (smax - ring.s) / 0.45);
        if (fade <= 0.01) continue;
        const a0 = this.rot + ring.s * 0.12;
        const vL = spec(f, 0), vR = spec(f, 1);
        const pts = [];
        for (let i = 0; i < 6; i++) pts.push(this.vertex(R, a0 + i * (Math.PI / 3), X, Y));
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6, mxx = (pts[i][0] + pts[j][0]) / 2;
          const v = Math.min(1, (mxx < X ? vL : vR) * (0.85 + 0.3 * Math.abs(Math.sin(a0 + (i + 0.5) * (Math.PI / 3)))));
          const c = mix(tone(posP(f) + i * 0.008), WHITE, 0.25 * v + 0.5 * ring.flash);
          g.strokeStyle = rgba(c, fade * (0.12 + 0.88 * v + ring.flash));
          g.lineWidth = lw0 * (0.6 + q * q * 7) * (0.5 + 0.9 * v + ring.flash);
          g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[j][0], pts[j][1]); g.stroke();
        }
      }
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 13 · Fuegos artificiales: cohetes que estallan con los golpes de bajo
  MODE_IMPL.fireworks = {
    rockets: [], bursts: [], acc: 0,
    reset() { this.rockets = []; this.bursts = []; this.acc = 0; },
    launch(strength) {
      if (this.rockets.length > 6 || this.bursts.length > 9) return;
      const apex = H * (0.08 + Math.random() * 0.4), gy = H * 0.9;
      this.rockets.push({
        x: W * (0.06 + Math.random() * 0.88), y: H + 10 * ps, vx: (Math.random() - 0.5) * W * 0.05,
        vy: -Math.sqrt(2 * gy * (H - apex)), gy, s: strength, p: Math.random(),
      });
    },
    explode(r) {
      const s = r.s, kind = Math.random(), K = Math.round((75 + 90 * s) * (0.55 + cfg.particleamount / 100 * 0.9));
      const ring = kind < 0.3, willow = kind > 0.82;
      const v0 = H * (0.24 + 0.26 * s) * (willow ? 0.7 : 1);
      const parts = [];
      for (let i = 0; i < K; i++) {
        const a = ring ? (i / K) * Math.PI * 2 : Math.random() * Math.PI * 2;
        const sp = v0 * (ring ? 0.95 + Math.random() * 0.1 : Math.sqrt(Math.random()) * (0.4 + Math.random() * 0.6));
        parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ph: Math.random() * 6.28 });
      }
      this.bursts.push({
        parts, x: r.x, y: r.y, age: 0, life: (willow ? 2.6 : 1.5) + Math.random() * 0.6, willow,
        p: r.p, two: Math.random() < 0.4, w: (2.6 + s * 2.2) * Math.sqrt(ps * unit),
      });
    },
    update(dt) {
      this.acc += dt * (0.18 + Math.min(2, energyEnv * 3)) * (1 - 0.7 * idleMix);
      while (this.acc >= 1) { this.acc -= 1; this.launch(0.35 + Math.random() * 0.3); }
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.vy += r.gy * dt; r.x += r.vx * dt; r.y += r.vy * dt;
        if (Math.random() < 0.6 && cfg.particles) spark(r.x, r.y, -r.vx * 0.2, 1, 0.05, r.p * spreadK());
        if (r.vy >= -H * 0.05) { this.explode(r); this.rockets.splice(i, 1); }
      }
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.age += dt;
        if (b.age >= b.life) { this.bursts.splice(i, 1); continue; }
        const drag = Math.exp(-(b.willow ? 2.2 : 1.5) * dt), gy = H * (b.willow ? 0.32 : 0.2);
        for (const p of b.parts) { p.vx *= drag; p.vy = p.vy * drag + gy * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      }
    },
    beat(strength) {
      this.launch(strength);
      if (strength > 0.75) this.launch(strength * 0.8);
    },
    draw(g, S, ox, oy) {
      const treb = bandAvg(0.55, 1), energy = Math.min(1, energyEnv * 2.5);
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      // cohetes subiendo
      g.lineWidth = 2 * Math.sqrt(ps * unit);
      for (const r of this.rockets) {
        g.strokeStyle = rgba(mix(tone(r.p * spreadK()), WHITE, 0.6), 0.9);
        g.beginPath(); g.moveTo(r.x + ox, r.y + oy); g.lineTo(r.x - r.vx * 0.05 + ox, r.y - r.vy * 0.05 + oy); g.stroke();
      }
      for (const b of this.bursts) {
        const t = b.age / b.life;
        // destello del estallido
        if (b.age < 0.25) {
          const fr = H * 0.12, fl = g.createRadialGradient(b.x + ox, b.y + oy, 0, b.x + ox, b.y + oy, fr), fa = 0.4 * Math.pow(1 - b.age / 0.25, 2);
          fl.addColorStop(0, rgba(mix(tone(b.p * spreadK()), WHITE, 0.7), fa));
          fl.addColorStop(0.3, rgba(tone(b.p * spreadK()), fa * 0.3));
          fl.addColorStop(1, rgba(tone(b.p * spreadK()), 0));
          g.fillStyle = fl;
          g.fillRect(b.x + ox - fr, b.y + oy - fr, fr * 2, fr * 2);
        }
        const base = Math.pow(1 - t, b.willow ? 0.8 : 1.1) * (1 + 0.3 * energy);
        const c1 = b.willow ? mix(tone(b.p * spreadK()), [1, 0.82, 0.45], 0.6) : mix(tone(b.p * spreadK()), WHITE, 0.2);
        const c2 = b.two ? mix(tone(b.p * spreadK() + 0.33), WHITE, 0.3) : c1;
        const k = b.willow ? 0.1 : 0.06;
        for (let half = 0; half < 2; half++) {
          const paths = [];
          for (let a = 0; a < ALPHA_STEPS; a++) paths.push(new Path2D());
          for (let i = half; i < b.parts.length; i += 2) {
            const p = b.parts[i];
            const tw = 0.6 + 0.4 * Math.sin(p.ph + time * 23) * Math.min(1, treb * 1.6 + t * 0.6);
            const a = Math.min(ALPHA_STEPS - 1, Math.floor(base * tw * ALPHA_STEPS));
            if (a < 0) continue;
            paths[a].moveTo(p.x + ox, p.y + oy);
            paths[a].lineTo(p.x - p.vx * k + ox, p.y - p.vy * k + oy);
          }
          g.strokeStyle = rgba(half ? c2 : c1);
          // halo ancho y tenue + trazo central
          g.lineWidth = b.w * (1 - 0.5 * t) * 2.8;
          for (let a = 0; a < ALPHA_STEPS; a++) { g.globalAlpha = 0.2 * (a + 1) / ALPHA_STEPS; g.stroke(paths[a]); }
          g.lineWidth = b.w * (1 - 0.5 * t);
          for (let a = 0; a < ALPHA_STEPS; a++) { g.globalAlpha = (a + 1) / ALPHA_STEPS; g.stroke(paths[a]); }
        }
        g.globalAlpha = 1;
      }
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 14 · Tormenta eléctrica: rayos que salen del contorno del logo con los graves y arcos que lo recorren
  MODE_IMPL.lightning = {
    bolts: [], acc: 0, val: null,
    reset() { this.bolts = []; this.val = null; this.acc = 0; },
    update(dt) {
      if (!this.val || this.val.length !== N) this.val = new Float32Array(N);
      let mid = 0;
      for (let k = 0; k < N; k++) {
        const u = arcU[k] + spinOffset * 4;
        this.val[k] = spec(ringF(u), ringCh(u));
        mid += this.val[k];
      }
      mid /= N;
      for (const b of this.bolts) b.age += dt;
      this.bolts = this.bolts.filter((b) => b.age < b.life);
      this.acc += dt * (2 + mid * mid * 60);
      while (this.acc >= 1) { this.acc -= 1; if (this.bolts.length < 40) this.crawl(); }
    },
    pick() {
      let k = (Math.random() * N) | 0;
      for (let j = 0; j < 3; j++) { const c = (Math.random() * N) | 0; if (this.val[c] > this.val[k]) k = c; }
      return k;
    },
    // desplazamiento del punto medio: devuelve [x0, y0, x1, y1, ...]
    path(x0, y0, x1, y1, rough, depth) {
      let pts = [x0, y0, x1, y1], amp = Math.hypot(x1 - x0, y1 - y0) * rough;
      for (let d = 0; d < depth; d++) {
        const np = [pts[0], pts[1]];
        for (let i = 0; i < pts.length - 2; i += 2) {
          const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3];
          const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, off = (Math.random() * 2 - 1) * amp;
          np.push((ax + bx) / 2 - (dy / l) * off, (ay + by) / 2 + (dx / l) * off, bx, by);
        }
        pts = np;
        amp *= 0.55;
      }
      return pts;
    },
    strike(k, strength) {
      const bx = cx + baseX[k] * curS + normX[k] * barW, by = cy + baseY[k] * curS + normY[k] * barW;
      let dx = normX[k] + (Math.random() - 0.5) * 0.7, dy = normY[k] + (Math.random() - 0.5) * 0.7;
      const l = Math.hypot(dx, dy) || 1;
      dx /= l; dy /= l;
      const tx = dx > 0.01 ? (W - bx) / dx : dx < -0.01 ? bx / -dx : 1e9;
      const ty = dy > 0.01 ? (H - by) / dy : dy < -0.01 ? by / -dy : 1e9;
      const L = Math.min(tx, ty) * (0.45 + 0.5 * Math.random()) * (0.8 + 0.2 * strength);
      const main = this.path(bx, by, bx + dx * L, by + dy * L, 0.17, 7), br = [];
      const nb = 1 + Math.floor(strength * 3 * Math.random() + strength);
      for (let b = 0; b < nb; b++) {
        const i = 2 * (4 + ((Math.random() * (main.length / 2 - 8)) | 0));
        const a = Math.atan2(dy, dx) + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.6), bl = L * (0.15 + Math.random() * 0.3);
        br.push(this.path(main[i], main[i + 1], main[i] + Math.cos(a) * bl, main[i + 1] + Math.sin(a) * bl, 0.22, 5));
      }
      this.bolts.push({ pts: main, br, age: 0, life: 0.24 + 0.24 * strength, w: 1.5 + strength, p: ringP(arcU[k]), big: true });
    },
    // arco corto que salta entre dos puntos cercanos del contorno, por fuera del logo
    crawl() {
      const k = this.pick(), j = (k + 2 + ((Math.random() * N * 0.05) | 0)) % N;
      const o1 = barW * 0.5 + 2 * ps + this.val[k] * maxLen * 0.3, o2 = barW * 0.5 + 2 * ps + this.val[j] * maxLen * 0.3;
      const pts = this.path(cx + baseX[k] * curS + normX[k] * o1, cy + baseY[k] * curS + normY[k] * o1,
        cx + baseX[j] * curS + normX[j] * o2, cy + baseY[j] * curS + normY[j] * o2, 0.35, 4);
      this.bolts.push({ pts, br: [], age: 0, life: 0.05 + Math.random() * 0.12, w: 0.35 + this.val[k] * 0.8, p: ringP(arcU[k]), big: false });
    },
    beat(strength, count) {
      if (!this.val) return;
      const n = 1 + Math.round(strength * 2.5);
      for (let i = 0; i < n; i++) this.strike(this.pick(), strength);
      for (let i = 0; i < count; i++) {
        const b = this.bolts[this.bolts.length - 1 - (i % n)];
        if (!b || !b.big) continue;
        const e = b.pts.length - 2;
        spark(b.pts[e], b.pts[e + 1], b.pts[e] - b.pts[e - 2], b.pts[e + 1] - b.pts[e - 1], 0.5 + strength, b.p);
      }
    },
    stroke(g, pts, w, c, a) {
      g.strokeStyle = rgba(c, a);
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.stroke();
    },
    draw(g, S, ox, oy) {
      if (!this.val) return;
      const lw = Math.sqrt(ps * unit);
      g.save();
      g.translate(ox, oy);
      g.globalCompositeOperation = 'lighter';
      g.lineJoin = 'round';
      g.lineCap = 'round';
      // aura eléctrica: el contorno tiembla con el espectro
      const xs = new Float32Array(N), ys = new Float32Array(N);
      for (let k = 0; k < N; k++) {
        const o = barW * 0.5 + 2 * ps + this.val[k] * maxLen * (0.22 + 0.12 * Math.random());
        xs[k] = cx + baseX[k] * S + normX[k] * o; ys[k] = cy + baseY[k] * S + normY[k] * o;
      }
      for (const [w, a, wh] of [[7, 0.12, 0], [1.6, 0.6, 0.5]]) {
        g.strokeStyle = ringGradient(g, 0, a, wh, ox, oy);
        g.lineWidth = w * lw;
        g.beginPath();
        g.moveTo(xs[0], ys[0]);
        for (let k = 1; k < N; k++) g.lineTo(xs[k], ys[k]);
        g.closePath();
        g.stroke();
      }
      let flash = 0;
      for (const b of this.bolts) {
        const t = b.age / b.life, fl = (0.6 + 0.4 * Math.random()) * Math.pow(1 - t, 0.6);
        const c = tone(b.p), core = mix(c, WHITE, 0.8);
        if (b.big && b.age < 0.07) flash = Math.max(flash, b.w * 0.5);
        this.stroke(g, b.pts, (b.big ? 9 : 4) * b.w * lw, c, 0.3 * fl);
        this.stroke(g, b.pts, (b.big ? 1.8 : 1.1) * b.w * lw, core, 0.95 * fl);
        for (const p of b.br) {
          this.stroke(g, p, 5 * b.w * lw, c, 0.16 * fl);
          this.stroke(g, p, 1.1 * b.w * lw, core, 0.75 * fl);
        }
      }
      g.restore();
      if (flash > 0) {
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = rgba(accent, 0.05 * flash);
        g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = 'source-over';
      }
    },
  };

  // 15 · Reactor futurista: anillos de interfaz que giran alrededor del logo
  MODE_IMPL.reactor = {
    rot: [0, 0, 0, 0, 0], sweep: 0, blink: 0,
    reset() {},
    update(dt) {
      const e = 1 + Math.min(3, energyEnv * 4), dir = cfg.spin < 0 ? -1 : 1;
      const sp = [0.05, -0.12, 0.2, -0.06, 0.03];
      for (let i = 0; i < 5; i++) this.rot[i] += sp[i] * e * dt * dir;
      this.sweep += dt * (0.7 + Math.min(3, energyEnv * 4)) * dir;
      this.blink *= Math.exp(-3 * dt);
    },
    ring(i, S) { const rx = sw * S * (1.1 + 0.13 * i); return [rx, rx * 0.46]; },
    beat(strength, count) {
      this.blink = Math.max(this.blink, strength);
      const [rx, ry] = this.ring(3, curS);
      for (let n = 0; n < count; n++) {
        const th = this.rot[3] + Math.random() * Math.PI * 2;
        const [x, y, nx, ny] = ellPt(cx, cy, rx, ry, th);
        spark(x, y, nx, ny, 0.5 + strength, ringP((th / (Math.PI / 2)) % 4));
      }
    },
    draw(g, S, ox, oy) {
      const X = cx + ox, Y = cy + oy, lw = Math.sqrt(ps * unit), bassN = Math.min(1, bassEnv * 1.25), TAU = Math.PI * 2;
      g.globalCompositeOperation = 'lighter';
      // núcleo
      const core = g.createRadialGradient(X, Y, 0, X, Y, sw * S * 1.25);
      core.addColorStop(0, rgba(accent, 0.2 + 0.35 * bassN));
      core.addColorStop(1, rgba(accent, 0));
      g.fillStyle = core;
      g.fillRect(X - sw * 2.5, Y - sw * 2.5, sw * 5, sw * 5);
      // anillo 0: marcas de medición que siguen al espectro
      let [rx, ry] = this.ring(0, S);
      g.lineCap = 'butt';
      g.strokeStyle = ringGradient(g, 0, 0.35, 0.2, ox, oy);
      g.lineWidth = lw;
      g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, TAU); g.stroke();
      const T = Math.max(72, Math.min(240, Math.round(cfg.barcount * 0.9)));
      g.lineWidth = Math.max(1, ((Math.PI * (rx + ry)) / T) * 0.5 * Math.max(0.3, cfg.barwidth / 55));
      g.strokeStyle = ringGradient(g, 0, 0.95, 0.35, ox, oy);
      g.beginPath();
      for (let t = 0; t < T; t++) {
        const th = this.rot[0] + (t / T) * TAU, u = ((t + 0.5) / T) * 4 + spinOffset * 4;
        const v = spec(ringF(u), ringCh(u)), len = 2 * ps + v * sw * S * 0.24 * (cfg.barlength / 65);
        const [x, y, nx, ny] = ellPt(X, Y, rx, ry, th);
        g.moveTo(x, y); g.lineTo(x + nx * len, y + ny * len);
      }
      g.stroke();
      // anillo 1: 24 segmentos que se encienden con su banda
      [rx, ry] = this.ring(1, S);
      const SEG = 24, gap = 0.035;
      for (let s = 0; s < SEG; s++) {
        const a0 = this.rot[1] + (s / SEG) * TAU + gap, a1 = a0 + TAU / SEG - 2 * gap;
        let m = ((a0 + a1) / 2) % TAU; if (m < 0) m += TAU;
        const u = m / (Math.PI / 2), v = spec(ringF(u), ringCh(u));
        g.strokeStyle = rgba(mix(tone(ringP(u)), WHITE, 0.4 * v), 0.1 + 0.85 * v);
        g.lineWidth = (2 + 6 * v) * lw;
        g.beginPath(); g.ellipse(X, Y, rx, ry, 0, a0, a1); g.stroke();
      }
      // anillo 2: línea discontinua y tres cometas que corren con la energía
      [rx, ry] = this.ring(2, S);
      g.setLineDash([3 * lw, 9 * lw]);
      g.strokeStyle = rgba(accent, 0.3);
      g.lineWidth = 1.5 * lw;
      g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, TAU); g.stroke();
      g.setLineDash([]);
      g.lineCap = 'round';
      const tail = 0.25 + 0.7 * bassN;
      for (let c = 0; c < 3; c++) {
        const head = this.sweep + (c * TAU) / 3;
        for (let i = 0; i < 8; i++) {
          const a1 = head - (i / 8) * tail, a0 = head - ((i + 1) / 8) * tail;
          g.strokeStyle = rgba(mix(accent, WHITE, i ? 0.2 : 0.7), (1 - i / 8) * 0.9);
          g.lineWidth = (3.5 - i * 0.3) * lw;
          g.beginPath(); g.ellipse(X, Y, rx, ry, 0, a0, a1); g.stroke();
        }
      }
      // anillo 3: cuatro arcos gruesos que crecen con el bajo
      [rx, ry] = this.ring(3, S);
      g.lineCap = 'butt';
      for (let q = 0; q < 4; q++) {
        const mid = this.rot[3] + q * (Math.PI / 2) + Math.PI / 4, half = 0.1 + 0.42 * bassN;
        g.strokeStyle = rgba(mix(tone(spreadK() * (q % 2 ? 0.8 : 0.2)), WHITE, 0.25 * bassN), 0.45 + 0.45 * bassN);
        g.lineWidth = (5 + 4 * bassN) * lw;
        g.beginPath(); g.ellipse(X, Y, rx, ry, 0, mid - half, mid + half); g.stroke();
      }
      // anillo 4: marcadores que parpadean con cada golpe
      [rx, ry] = this.ring(4, S);
      g.strokeStyle = rgba(accent, 0.14);
      g.lineWidth = lw;
      g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, TAU); g.stroke();
      g.fillStyle = rgba(mix(accent, WHITE, 0.5), 0.35 + 0.6 * this.blink);
      g.beginPath();
      for (let i = 0; i < 12; i++) {
        const [x, y, nx, ny] = ellPt(X, Y, rx, ry, this.rot[4] + (i / 12) * TAU), s = (4 + 3 * this.blink) * lw;
        g.moveTo(x + nx * s * 1.6, y + ny * s * 1.6);
        g.lineTo(x - ny * s, y + nx * s);
        g.lineTo(x + ny * s, y - nx * s);
        g.closePath();
      }
      g.fill();
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 16 · Muro de puntos LED: columnas de lado a lado que crecen desde el centro hacia arriba y abajo
  MODE_IMPL.dotmatrix = {
    key: '', grid: null, C: 0,
    reset() { this.key = ''; },
    layout() {
      const C = Math.max(32, Math.min(120, Math.round(cfg.barcount / 2.5)));
      const pitch = (W * 0.97) / C, band = freeBand(0);
      const half = Math.max(H * 0.12, Math.min(cy - band.top, band.bot - cy) - H * 0.015);
      const R = Math.max(4, Math.floor(half / pitch));
      const r = pitch * 0.5 * Math.min(0.9, Math.max(0.3, cfg.barwidth / 100 + 0.25));
      return { C, R, pitch, r, x0: (W - pitch * C) / 2 + pitch / 2 };
    },
    update(dt) {
      const L = this.layout();
      if (L.C !== this.C) { this.C = L.C; this.val = new Float32Array(L.C); this.peak = new Float32Array(L.C); this.hold = new Float32Array(L.C); }
      for (let c = 0; c < L.C; c++) {
        const v = colSpec(c, L.C);
        this.val[c] = v;
        if (v >= this.peak[c]) { this.peak[c] = v; this.hold[c] = 0.3; }
        else if ((this.hold[c] -= dt) <= 0) this.peak[c] = Math.max(v, this.peak[c] - dt * 0.45);
      }
    },
    // rejilla de puntos apagados (se dibuja una vez y se reutiliza)
    buildGrid(L) {
      const key = [W, H, Math.round(cy), L.C, L.R, L.r.toFixed(2)].join(':');
      if (key === this.key) return;
      this.key = key;
      if (!this.grid) this.grid = mk();
      const [c, g] = this.grid;
      c.width = W; c.height = H;
      g.fillStyle = '#fff';
      g.beginPath();
      for (let j = 0; j < L.R; j++) {
        const dy = (j + 0.5) * L.pitch;
        for (let i = 0; i < L.C; i++) {
          const x = L.x0 + i * L.pitch;
          g.moveTo(x + L.r, cy - dy); g.arc(x, cy - dy, L.r, 0, Math.PI * 2);
          g.moveTo(x + L.r, cy + dy); g.arc(x, cy + dy, L.r, 0, Math.PI * 2);
        }
      }
      g.fill();
    },
    beat(strength, count) {
      if (!this.C) return;
      const L = this.layout();
      for (let n = 0; n < count; n++) {
        let c = (Math.random() * L.C) | 0;
        for (let j = 0; j < 2; j++) { const d = (Math.random() * L.C) | 0; if (this.val[d] > this.val[c]) c = d; }
        const up = Math.random() < 0.5, d = (Math.round(this.val[c] * L.R) + 0.5) * L.pitch;
        spark(L.x0 + c * L.pitch, cy + (up ? -d : d), 0, up ? -1 : 1, 0.4 + strength, posP(colT(c, L.C)));
      }
    },
    draw(g, S, ox, oy) {
      if (!this.C) return;
      const L = this.layout();
      this.buildGrid(L);
      g.globalAlpha = 0.08;
      g.drawImage(this.grid[0], ox, oy);
      g.globalAlpha = 1;
      const lit = new Int16Array(L.C);
      for (let c = 0; c < L.C; c++) lit[c] = Math.round(this.val[c] * L.R);
      for (let j = 0; j < L.R; j++) {
        const q = j / Math.max(1, L.R - 1), dy = (j + 0.5) * L.pitch;
        g.fillStyle = rgba(toneTip(posP(q), q));
        g.beginPath();
        let any = false;
        for (let c = 0; c < L.C; c++) {
          if (lit[c] <= j) continue;
          const x = L.x0 + c * L.pitch + ox;
          g.moveTo(x + L.r, cy + oy - dy); g.arc(x, cy + oy - dy, L.r, 0, Math.PI * 2);
          g.moveTo(x + L.r, cy + oy + dy); g.arc(x, cy + oy + dy, L.r, 0, Math.PI * 2);
          any = true;
        }
        if (any) g.fill();
      }
      if (cfg.peaks) {
        g.fillStyle = rgba(cycleMode ? mix(accent, WHITE, 0.75) : cfg.color2, 0.95);
        g.beginPath();
        for (let c = 0; c < L.C; c++) {
          const j = Math.min(L.R - 1, Math.round(this.peak[c] * L.R));
          if (j < lit[c] || j < 1) continue;
          const x = L.x0 + c * L.pitch + ox, dy = (j + 0.5) * L.pitch;
          g.moveTo(x + L.r, cy + oy - dy); g.arc(x, cy + oy - dy, L.r, 0, Math.PI * 2);
          g.moveTo(x + L.r, cy + oy + dy); g.arc(x, cy + oy + dy, L.r, 0, Math.PI * 2);
        }
        g.fill();
      }
    },
  };

  // 17 · Ciudad de bloques 3D: la fila de delante es el espectro actual y las anteriores retroceden
  MODE_IMPL.blocks3d = {
    hist: [], acc: 0, C: 0,
    reset() { this.hist = []; this.C = 0; },
    sample(row) { const C = row.length; for (let c = 0; c < C; c++) row[c] = colSpec(c, C); },
    update(dt) {
      const C = Math.max(12, Math.min(36, Math.round(cfg.barcount / 7))), R = 13;
      if (C !== this.C || this.hist.length !== R) { this.C = C; this.hist = []; for (let i = 0; i < R; i++) this.hist.push(new Float32Array(C)); }
      this.acc += dt;
      if (this.acc >= 0.09) { this.acc %= 0.09; this.hist.unshift(this.hist.pop()); }
      this.sample(this.hist[0]);
    },
    proj(S) {
      const band = freeBand(0), Z = 3;
      const yFront = Math.min(H * 0.985, band.bot - H * 0.01);
      const yBack = Math.min(yFront - H * 0.12, cy + LOGO_SOLID_H * sw * pulseK + H * 0.02);
      const hz = (yBack - yFront / Z) / (1 - 1 / Z);
      return { Z, yFront, hz, F: W * 0.47, Hs: (yFront - hz) * 0.42 * (cfg.barlength / 65) };
    },
    beat(strength, count) {
      if (!this.C) return;
      const P = this.proj(curS), row = this.hist[0];
      for (let n = 0; n < count; n++) {
        let c = (Math.random() * this.C) | 0;
        for (let j = 0; j < 2; j++) { const d = (Math.random() * this.C) | 0; if (row[d] > row[c]) c = d; }
        const xw = -1 + (2 * (c + 0.5)) / this.C, z = 1.05;
        const x = cx + (xw * P.F) / z, y = P.hz + (P.yFront - P.hz) / z - (row[c] * P.Hs) / z;
        spark(x, y, (Math.random() - 0.5) * 0.6, -1, 0.4 + strength, posP(colT(c, this.C)));
      }
    },
    draw(g, S, ox, oy) {
      const C = this.C, R = this.hist.length;
      if (!C) return;
      const P = this.proj(S), dz = (P.Z - 1) / (R - 1), pitch = 2 / C;
      const X = (xw, z) => cx + ox + (xw * P.F) / z, Yf = (z) => oy + P.hz + (P.yFront - P.hz) / z;
      // suelo: líneas de la rejilla
      g.strokeStyle = rgba(accent, 0.12);
      g.lineWidth = Math.max(1, ps);
      g.beginPath();
      for (let c = 0; c <= C; c += 2) { const xw = -1 + c * pitch; g.moveTo(X(xw, 0.95), Yf(0.95)); g.lineTo(X(xw, P.Z + dz), Yf(P.Z + dz)); }
      for (let r = 0; r <= R; r += 2) { const z = 0.95 + r * dz; g.moveTo(X(-1, z), Yf(z)); g.lineTo(X(1, z), Yf(z)); }
      g.stroke();
      const quad = (a, b, c, d) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
      const order = [];
      for (let i = 0; i < C / 2; i++) { order.push(i); if (C - 1 - i !== i) order.push(C - 1 - i); }
      for (let r = R - 1; r >= 0; r--) {
        const row = this.hist[r], z = 1 + r * dz, zf = z - dz * 0.36, zb = z + dz * 0.36;
        const fog = 1 - (r / R) * 0.8;
        for (const c of order) {
          const v = row[c], t = colT(c, C), col = tone(posP(t));
          const xl = -1 + c * pitch + pitch * 0.14, xr = xl + pitch * 0.72;
          const h = Math.max(0.012, v) * P.Hs;
          const fbl = [X(xl, zf), Yf(zf)], fbr = [X(xr, zf), Yf(zf)];
          const ftl = [fbl[0], fbl[1] - h / zf], ftr = [fbr[0], fbr[1] - h / zf];
          const btl = [X(xl, zb), Yf(zb) - h / zb], btr = [X(xr, zb), Yf(zb) - h / zb];
          const bbl = [X(xl, zb), Yf(zb)], bbr = [X(xr, zb), Yf(zb)];
          g.fillStyle = rgba(mix(col, [0, 0, 0], 0.62), fog);
          if (xr < 0) quad(fbr, bbr, btr, ftr); else if (xl > 0) quad(fbl, bbl, btl, ftl);
          g.fillStyle = rgba(mix(col, [0, 0, 0], 0.35), fog);
          quad(fbl, fbr, ftr, ftl);
          g.fillStyle = rgba(toneTip(posP(t), Math.min(1, v * 1.2)), fog);
          quad(ftl, ftr, btr, btl);
        }
      }
      // brillo en el borde superior de la fila de delante
      const row = this.hist[0], zf = 1 - dz * 0.36;
      g.globalCompositeOperation = 'lighter';
      g.lineWidth = 2 * Math.sqrt(ps * unit);
      g.lineCap = 'round';
      for (let c = 0; c < C; c++) {
        const xl = -1 + c * pitch + pitch * 0.14, xr = xl + pitch * 0.72, y = Yf(zf) - (Math.max(0.012, row[c]) * P.Hs) / zf;
        g.strokeStyle = rgba(mix(tone(posP(colT(c, C))), WHITE, 0.6), 0.35 + 0.65 * row[c]);
        g.beginPath(); g.moveTo(X(xl, zf), y); g.lineTo(X(xr, zf), y); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 18 · Logo en llamas: fuego que sube desde el contorno; cada zona arde con su banda
  MODE_IMPL.flames = {
    parts: [], acc: null, sprites: null, SPR: 12,
    reset() { this.parts = []; this.acc = null; },
    update(dt) {
      if (!this.acc || this.acc.length !== N) this.acc = new Float32Array(N);
      const amt = (0.55 + cfg.particleamount / 100 * 0.9) * (180 / N);
      for (let k = 0; k < N; k++) {
        if (normY[k] > 0.6) continue; // por debajo del logo no salen llamas
        const u = arcU[k] + spinOffset * 4, v = spec(ringF(u), ringCh(u));
        this.acc[k] = Math.min(2, this.acc[k] + dt * (0.35 + v * v * 13) * amt);
        while (this.acc[k] >= 1 && this.parts.length < 1400) {
          this.acc[k] -= 1;
          const sp = sw * (0.12 + v * 0.5), o = Math.random() * barW, j = (k + 1) % N, fr = Math.random();
          this.parts.push({
            x: cx + (baseX[k] + (baseX[j] - baseX[k]) * fr) * curS + normX[k] * o, y: cy + (baseY[k] + (baseY[j] - baseY[k]) * fr) * curS + normY[k] * o,
            vx: normX[k] * sp * 0.25 + (Math.random() - 0.5) * sw * 0.06, vy: normY[k] * sp * 0.25 - sw * (0.2 + v * 0.5),
            age: 0, life: 0.4 + Math.random() * 0.4 + v * 0.5, r: sw * (0.045 + 0.06 * v) * (0.7 + Math.random() * 0.6), ph: Math.random() * 6.28,
          });
        }
      }
      const drag = Math.exp(-1.3 * dt);
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i];
        p.age += dt;
        if (p.age >= p.life) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
        p.vy -= sw * 1.0 * dt;
        p.vx += (Math.sin((p.x / sw) * 9 + time * 2.7) + 0.7 * Math.sin((p.y / sw) * 13 - time * 5.3 + (p.x / sw) * 4)) * sw * 0.9 * dt;
        p.vx *= drag; p.vy *= drag;
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    },
    beat(strength, count) {
      for (let n = 0; n < count; n++) {
        let k = (Math.random() * N) | 0;
        if (normY[k] > 0.3) k = (k + (N >> 1)) % N;
        spark(cx + baseX[k] * curS, cy + baseY[k] * curS, normX[k] * 0.4, -1, 0.5 + strength, ringP(arcU[k]));
      }
    },
    draw(g, S, ox, oy) {
      if (!this.sprites) { this.sprites = []; for (let i = 0; i < this.SPR; i++) { const sp = mk(); sp[0].width = sp[0].height = 64; this.sprites.push(sp); } }
      // colores según la edad: casi blanco → color de la paleta → rojo oscuro que se apaga
      const p0 = spreadK() * 0.3;
      for (let i = 0; i < this.SPR; i++) {
        const t = i / (this.SPR - 1);
        const hot = mix(tone(p0), [1, 0.95, 0.75], 0.65), mid = tone(p0), cool = mix(tone(p0 + spreadK() * 0.6 + 0.08), [0, 0, 0], 0.35);
        const col = t < 0.35 ? mix(hot, mid, t / 0.35) : mix(mid, cool, (t - 0.35) / 0.65);
        paintSoft(this.sprites[i][1], 64, col, t < 0.2 ? 0.35 : 0.1, 1);
      }
      g.globalCompositeOperation = 'lighter';
      for (const p of this.parts) {
        const t = p.age / p.life, i = Math.min(this.SPR - 1, Math.floor(t * this.SPR));
        const size = p.r * (1.25 - 0.95 * t), tall = size * (1.3 + 0.9 * t);
        g.globalAlpha = Math.pow(1 - t, 1.2) * 0.5;
        g.drawImage(this.sprites[i][0], p.x + ox - size, p.y + oy - tall * 1.3, size * 2, tall * 2);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 19 · Espiral galáctica: brazos de luz que giran; del centro (graves) a las puntas (agudos)
  MODE_IMPL.spiral = {
    rot: 0, waves: [], stars: null, A: 3,
    reset() { this.waves = []; },
    update(dt) {
      this.rot += dt * (0.08 + Math.min(1.1, energyEnv * 1.5)) * (cfg.spin < 0 ? -1 : 1);
      for (const w of this.waves) w.t += dt;
      this.waves = this.waves.filter((w) => w.t < 1.8);
      if (!this.stars) {
        this.stars = [];
        for (let i = 0; i < 650; i++) this.stars.push({ f: Math.pow(Math.random(), 0.8), arm: (Math.random() * this.A) | 0, off: (Math.random() - 0.5) * 2, ph: Math.random() * 6.28 });
      }
    },
    pos(arm, f, S, X, Y) {
      const R0 = sw * S * 0.8, R1 = Math.hypot(W, H) * 0.62;
      const r = R0 + (R1 - R0) * Math.pow(f, 0.9), th = this.rot + arm * ((Math.PI * 2) / this.A) + f * Math.PI * 2.3;
      return [X + Math.cos(th) * r, Y + Math.sin(th) * r * 0.6, r, th];
    },
    beat(strength, count) {
      this.waves.push({ t: 0, s: strength });
      for (let n = 0; n < count; n++) {
        const f = 0.15 + Math.random() * 0.6, [x, y, , th] = this.pos((Math.random() * this.A) | 0, f, curS, cx, cy);
        spark(x, y, Math.cos(th), Math.sin(th) * 0.6, 0.4 + strength, posP(f));
      }
    },
    draw(g, S, ox, oy) {
      if (!this.stars) return;
      const X = cx + ox, Y = cy + oy, lw = Math.sqrt(ps * unit), bassN = Math.min(1, bassEnv * 1.25), treb = bandAvg(0.5, 1);
      const R1 = Math.hypot(W, H) * 0.62;
      g.globalCompositeOperation = 'lighter';
      const core = g.createRadialGradient(X, Y, 0, X, Y, sw * S * 1.6);
      core.addColorStop(0, rgba(mix(accent, WHITE, 0.2), 0.3 + 0.35 * bassN));
      core.addColorStop(1, rgba(accent, 0));
      g.fillStyle = core;
      g.fillRect(X - sw * 3, Y - sw * 3, sw * 6, sw * 6);
      // ondas en cada golpe
      for (const w of this.waves) {
        const t = w.t / 1.8, r = sw * S * 0.6 + t * R1;
        g.strokeStyle = rgba(accent, (1 - t) * 0.4 * w.s);
        g.lineWidth = (2 + 6 * (1 - t)) * lw;
        g.beginPath(); g.ellipse(X, Y, r, r * 0.6, 0, 0, Math.PI * 2); g.stroke();
      }
      // polvo de estrellas alrededor de los brazos (brilla con los agudos)
      g.fillStyle = rgba(cycleMode ? mix(accent, WHITE, 0.7) : cfg.color2, 1);
      g.globalAlpha = 0.25 + 0.6 * Math.min(1, treb * 1.5);
      g.beginPath();
      for (const s of this.stars) {
        const [x, y, r] = this.pos(s.arm, s.f, S, X, Y), spread = r * 0.16 * s.off;
        const px = x + Math.cos(s.ph) * spread, py = y + Math.sin(s.ph) * spread * 0.6;
        const rad = (0.7 + 1.5 * Math.abs(Math.sin(time * 2.3 + s.ph))) * ps * (0.6 + s.f);
        g.moveTo(px + rad, py); g.arc(px, py, rad, 0, Math.PI * 2);
      }
      g.fill();
      g.globalAlpha = 1;
      // brazos: trazos de luz cuyo grosor y brillo siguen al espectro (centro = graves, puntas = agudos)
      const P = Math.max(90, Math.min(260, Math.round(cfg.barcount)));
      g.lineCap = 'round';
      for (let arm = 0; arm < this.A; arm++) {
        const ch = arm % 2, xs = new Float32Array(P), ys = new Float32Array(P), vs = new Float32Array(P);
        for (let i = 0; i < P; i++) {
          const f = i / (P - 1), [x, y] = this.pos(arm, f, S, X, Y);
          xs[i] = x; ys[i] = y; vs[i] = spec(f, ch);
        }
        for (const [wk, ak, wh] of [[3.2, 0.13, 0], [1, 0.85, 0.35]]) {
          for (let i = 1; i < P; i++) {
            const f = i / (P - 1), v = (vs[i] + vs[i - 1]) / 2;
            g.strokeStyle = rgba(mix(tone(posP(f) + arm * 0.06), WHITE, wh * v), ak * (0.18 + 0.82 * v) * (1 - f * 0.35));
            g.lineWidth = (2.2 + v * 15) * lw * (0.6 + f * 0.8) * wk;
            g.beginPath(); g.moveTo(xs[i - 1], ys[i - 1]); g.lineTo(xs[i], ys[i]); g.stroke();
          }
        }
      }
      g.globalCompositeOperation = 'source-over';
    },
  };

  // 20 · Lluvia digital: gotas que caen en columnas; cada columna es una banda del espectro
  MODE_IMPL.rain = {
    drops: [], acc: null, val: null,
    reset() { this.drops = []; this.acc = null; },
    cols() { return Math.max(40, Math.min(160, Math.round(cfg.barcount / 1.6))); },
    update(dt) {
      const C = this.cols();
      if (!this.acc || this.acc.length !== C) { this.acc = new Float32Array(C); this.val = new Float32Array(C); this.drops = []; }
      for (let c = 0; c < C; c++) {
        const v = colSpec(c, C);
        this.val[c] = v;
        this.acc[c] = Math.min(1.5, this.acc[c] + dt * (0.06 + v * v * 6));
        if (this.acc[c] >= 1 && this.drops.length < 900) {
          this.acc[c] -= 1;
          const len = H * (0.05 + v * 0.22);
          this.drops.push({ c, y: -Math.random() * H * 0.05, len, speed: H * (0.3 + v * 1.25), v, k: Math.min(5, Math.floor(colT(c, C) * 6)) });
        }
      }
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.y += d.speed * dt;
        if (d.y - d.len > H) { this.drops[i] = this.drops[this.drops.length - 1]; this.drops.pop(); }
      }
    },
    beat(strength, count) {
      if (!this.val) return;
      const C = this.val.length;
      for (let n = 0; n < count; n++) {
        let c = (Math.random() * C) | 0;
        for (let j = 0; j < 2; j++) { const d = (Math.random() * C) | 0; if (this.val[d] > this.val[c]) c = d; }
        if (this.drops.length < 900) this.drops.push({ c, y: 0, len: H * 0.3, speed: H * (1.2 + strength), v: 1, k: Math.min(5, Math.floor(colT(c, C) * 6)) });
      }
    },
    draw(g, S, ox, oy) {
      if (!this.val) return;
      const C = this.val.length, pitch = W / C, seg = Math.max(3 * ps, H * 0.011);
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'butt';
      g.lineWidth = Math.max(1, pitch * 0.32 * Math.max(0.4, cfg.barwidth / 55));
      g.setLineDash([seg, seg * 0.45]);
      // cada gota: cabeza brillante y cola que se apaga (3 tramos), agrupadas por color
      const SEGS = [[0, 0.22, 1], [0.22, 0.55, 0.55], [0.55, 1, 0.2]];
      for (let k = 0; k < 6; k++) {
        const col = mix(tone(posP(k / 5)), WHITE, 0.15);
        for (const [a, b, al] of SEGS) {
          g.strokeStyle = rgba(col, al);
          g.beginPath();
          for (const d of this.drops) {
            if (d.k !== k) continue;
            const x = (d.c + 0.5) * pitch + ox, y0 = d.y - d.len * a + oy, y1 = d.y - d.len * b + oy;
            g.moveTo(x, y0); g.lineTo(x, y1);
          }
          g.stroke();
        }
      }
      g.setLineDash([]);
      g.fillStyle = rgba(cycleMode ? mix(accent, WHITE, 0.8) : cfg.color2, 0.95);
      g.beginPath();
      const hw = g.lineWidth * 0.9;
      for (const d of this.drops) { const x = (d.c + 0.5) * pitch + ox; g.rect(x - hw, d.y + oy - seg * 0.9, hw * 2, seg * 0.9); }
      g.fill();
      // reflejo del espectro en el borde inferior
      for (let k = 0; k < 6; k++) {
        g.fillStyle = rgba(tone(posP(k / 5)), 0.55);
        g.beginPath();
        for (let c = 0; c < C; c++) {
          if (Math.min(5, Math.floor(colT(c, C) * 6)) !== k) continue;
          const h = H * 0.035 * this.val[c];
          g.rect(c * pitch + pitch * 0.18 + ox, H - h + oy, pitch * 0.64, h);
        }
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      clearTextAreas(g, 0.85);
    },
  };

  // ---------------------------------------------------------------------------
  // Rotación automática de estilos
  // ---------------------------------------------------------------------------
  // Cada cfg.rotateminutes pasa a otro estilo, en orden aleatorio y sin repetir hasta haber mostrado
  // todos, con un fundido a negro (el reloj y la frase se quedan). Con cfg.rotatelooks cada estilo
  // llega con la paleta, el fondo y el logo de su versión (los mismos que en tools/variants.json).
  const PRESETS = {
    ringbars: { palette: 'spectrum', bgmode: 'nebula', logo: 'clasico' }, // 01 · Barras en la silueta
    ringwaves: { palette: 'nextlevel', bgmode: 'bokeh', logo: 'clasico' }, // 02 · Ondas en la silueta
    bottombars: { palette: 'fire', bgmode: 'stage', logo: 'clasico' }, // 03 · Ecualizador inferior
    sideled: { palette: 'neon', bgmode: 'grid', logo: 'clasico' }, // 04 · LED desde los laterales
    horizon: { palette: 'ice', bgmode: 'nebula', logo: 'clasico' }, // 05 · Ondas de lado a lado
    curtains: { palette: 'spectrum', bgmode: 'bokeh', logo: 'clasico' }, // 06 · Ondas desde arriba y abajo
    rays: { palette: 'fire', bgmode: 'nebula', bgintensity: 35, logo: 'clasico' }, // 07 · Rayos de luz
    pulses: { palette: 'neon', bgmode: 'grid', logo: 'clasico' }, // 08 · Pulsos con la forma del logo
    ridges: { palette: 'nextlevel', bgmode: 'bokeh', logo: 'clasico' }, // 09 · Cordillera
    orbit: { palette: 'spectrum', bgmode: 'nebula', logo: 'clasico' }, // 10 · Órbita de partículas
    vinyl: { palette: 'nextlevel', bgmode: 'nebula', logo: 'plano' }, // 11 · Disco de vinilo
    tunnel: { palette: 'neon', bgmode: 'nebula', bgintensity: 40, logo: 'plano' }, // 12 · Túnel hexagonal
    fireworks: { palette: 'spectrum', bgmode: 'stars', logo: 'plano' }, // 13 · Fuegos artificiales
    lightning: { palette: 'ice', bgmode: 'nebula', logo: 'plano' }, // 14 · Tormenta eléctrica
    reactor: { palette: 'nextlevel', bgmode: 'hex', logo: 'plano' }, // 15 · Reactor futurista
    dotmatrix: { palette: 'neon', bgmode: 'bokeh', logo: 'plano' }, // 16 · Muro de puntos LED
    blocks3d: { palette: 'spectrum', bgmode: 'stars', logo: 'plano' }, // 17 · Ciudad de bloques 3D
    flames: { palette: 'fire', bgmode: 'plain', logo: 'plano' }, // 18 · Logo en llamas
    spiral: { palette: 'neon', bgmode: 'stars', logo: 'plano' }, // 19 · Espiral galáctica
    rain: { palette: 'ice', bgmode: 'grid', logo: 'plano' }, // 20 · Lluvia digital
  };
  const ROT_FADE = 900; // ms de cada mitad del fundido
  const rot = { active: false, bag: [], since: 0, phase: '', t0: 0, target: '', current: '', saved: null };
  const ROT_KEYS = ['vizmode', 'palette', 'bgmode', 'bgintensity'];

  function rotPick() {
    if (!rot.bag.length) {
      rot.bag = Object.keys(PRESETS);
      for (let i = rot.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rot.bag[i], rot.bag[j]] = [rot.bag[j], rot.bag[i]]; }
      // al empezar una vuelta nueva, que no se repita el estilo que acaba de verse
      if (rot.bag.length > 1 && rot.bag[rot.bag.length - 1] === cfg.vizmode) [rot.bag[0], rot.bag[rot.bag.length - 1]] = [rot.bag[rot.bag.length - 1], rot.bag[0]];
    }
    return rot.bag.pop();
  }

  function applyPreset(name) {
    rot.current = name;
    applyProp('vizmode', name);
    const p = PRESETS[name];
    if (!cfg.rotatelooks || !p) return;
    applyProp('palette', p.palette);
    applyProp('bgmode', p.bgmode);
    applyProp('bgintensity', p.bgintensity !== undefined ? p.bgintensity : 60);
    if (LOGO_SETS[p.logo]) useLogo(p.logo);
  }

  function setSceneOpacity(a) {
    const v = a >= 1 ? '' : String(Math.max(0, a).toFixed(3));
    if (canvas.style.opacity !== v) canvas.style.opacity = v;
  }

  function updateRotation(now) {
    if (!cfg.rotate) {
      if (rot.active) { // al apagarla vuelve el estilo, colores, fondo y logo que había elegido el usuario
        rot.active = false; rot.phase = ''; setSceneOpacity(1);
        for (const k of ROT_KEYS) applyProp(k, rot.saved[k]);
        if (LOGO_SETS[rot.saved.logo]) useLogo(rot.saved.logo);
      }
      return;
    }
    if (!rot.active) { // al activarla arranca ya con un estilo al azar
      rot.saved = { logo: logoSet };
      for (const k of ROT_KEYS) rot.saved[k] = cfg[k];
      rot.active = true;
      applyPreset(rotPick());
      rot.since = now;
      rot.phase = '';
      return;
    }
    if (!rot.phase && now - rot.since >= Math.max(0.05, cfg.rotateminutes) * 60000) {
      rot.phase = 'out'; rot.t0 = now; rot.target = rotPick();
    }
    if (rot.phase === 'out') {
      const k = (now - rot.t0) / ROT_FADE;
      setSceneOpacity(1 - k);
      if (k >= 1) { applyPreset(rot.target); rot.phase = 'in'; rot.t0 = now; }
    } else if (rot.phase === 'in') {
      const k = (now - rot.t0) / ROT_FADE;
      setSceneOpacity(k);
      if (k >= 1) { rot.phase = ''; rot.since = now; setSceneOpacity(1); }
    }
  }

  // ---------------------------------------------------------------------------
  // Reloj y frases (capa HTML encima del lienzo)
  // ---------------------------------------------------------------------------
  const clockEl = document.getElementById('clock');
  const clockHM = clockEl.querySelector('.hm'), clockSec = clockEl.querySelector('.sec');
  const clockAmPm = clockEl.querySelector('.ampm'), clockDate = clockEl.querySelector('.date');
  const clockDay = clockDate.querySelector('.day'), clockDM = clockDate.querySelector('.dm');
  const quoteEl = document.getElementById('quote'), quoteText = quoteEl.querySelector('.qtext');
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const QUOTES = Array.isArray(window.NL_QUOTES) && window.NL_QUOTES.length ? window.NL_QUOTES : ['Hoy toca subir de nivel.'];
  let clockKey = '', quoteBag = [], quoteShownAt = 0, quoteTimer = 0, accentKey = '', accentAt = 0;

  function updateClock(force) {
    if (!cfg.clock) return false;
    const d = new Date();
    let h = d.getHours();
    const m = d.getMinutes(), s = d.getSeconds();
    let ampm = '';
    if (cfg.clockformat === '12') { ampm = h < 12 ? 'a. m.' : 'p. m.'; h = h % 12 || 12; }
    const hm = (cfg.clockformat === '12' ? String(h) : String(h).padStart(2, '0')) + ':' + String(m).padStart(2, '0');
    const sec = cfg.clockseconds ? String(s).padStart(2, '0') : '';
    const day = cfg.clockdate ? DAYS[d.getDay()] : '';
    const date = cfg.clockdate ? `${d.getDate()} de ${MONTHS[d.getMonth()]}` : '';
    const key = hm + '|' + sec + '|' + ampm + '|' + day + '|' + date;
    if (key === clockKey && !force) return false;
    clockKey = key;
    clockHM.textContent = hm;
    clockSec.textContent = sec;
    clockAmPm.textContent = ampm;
    clockDay.textContent = day;
    clockDM.textContent = date;
    clockDate.style.display = date ? '' : 'none';
    dirty.clock = false;
    return true;
  }

  function nextQuote() {
    if (!quoteBag.length) {
      quoteBag = QUOTES.map((_, i) => i);
      for (let i = quoteBag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [quoteBag[i], quoteBag[j]] = [quoteBag[j], quoteBag[i]]; }
    }
    return QUOTES[quoteBag.pop()];
  }

  function showQuote(first) {
    quoteShownAt = Date.now();
    clearTimeout(quoteTimer);
    quoteEl.classList.add('hidden');
    quoteTimer = setTimeout(() => {
      quoteText.textContent = nextQuote();
      fitQuote();
      quoteBandX();
      quoteEl.classList.remove('hidden');
    }, first ? 400 : 1300);
  }

  function updateQuote() {
    if (!cfg.quotes) return;
    if (!quoteShownAt) { showQuote(true); return; }
    if (Date.now() - quoteShownAt >= Math.max(0.5, cfg.quoteinterval) * 60000) showQuote(false);
  }

  // posición de la frase según la opción y el estilo: top, bottom, ring (bajo el anillo) o logo (bajo el logo)
  function quotePos() {
    if (quoteForceTop) return 'top';
    let pos = cfg.quotepos;
    if (pos === 'auto' || !['below', 'top', 'bottom'].includes(pos)) pos = mode.quote;
    if (pos === 'below') pos = mode.ring ? 'ring' : 'logo';
    return pos;
  }

  // alto de la frase (px CSS): una línea (dos en pantallas verticales) más las líneas de adorno.
  // Es fijo para que el logo no se mueva al cambiar de frase.
  function quoteHeightCss() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const font = Math.min(vh * 0.056, vw * 0.0315) * Math.max(0.3, cfg.quotesize / 100);
    return font * (1.25 * (vw < vh ? 2 : 1) + 1.1) + 2 * Math.max(2, vh * 0.00185);
  }

  // Frase arriba: a la altura del reloj si cabe a su lado (estrechándola), si no, debajo de él
  function topQuoteSlot(c) {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (!c || !cfg.clockpos.startsWith('top')) return { top: vh * 0.06, width: 0 };
    if (cfg.clockpos === 'topcenter') return { top: c.bottom + vh * 0.025, width: 0 };
    const side = cfg.clockpos.endsWith('right') ? vw - c.left : c.right;
    const avail = vw - 2 * (side + vw * 0.025);
    if (avail >= Math.min(vw * 0.84, vh * 1.5)) return { top: vh * 0.06, width: 0 };
    if (avail >= vw * 0.4) return { top: vh * 0.06, width: avail };
    return { top: c.bottom + vh * 0.025, width: 0 };
  }

  // franjas (px del lienzo) que el logo debe dejar libres: reloj centrado y frase arriba/abajo
  function reservedBands() {
    const res = { top: 0, bottom: 0 };
    const c = cfg.clock ? clockEl.getBoundingClientRect() : null;
    if (c && cfg.clockpos === 'topcenter') res.top = c.bottom * dpr;
    if (cfg.quotes) {
      const qp = quotePos(), qh = quoteHeightCss();
      if (qp === 'top') res.top = Math.max(res.top, (topQuoteSlot(c).top + qh) * dpr);
      else if (qp === 'bottom') res.bottom = (window.innerHeight * 0.07 + qh) * dpr;
    }
    if (res.top) res.top += H * 0.015;
    if (res.bottom) res.bottom += H * 0.015;
    return res;
  }

  function fitQuote() {
    fitQuoteText();
    fitQuoteBox();
    if (quoteEl.style.width) fitQuoteText();
  }

  // La frase va en una línea: si no cabe, la letra se reduce (hasta un 62 %); si ni así, se parte en dos
  function fitQuoteText() {
    const t = quoteText;
    t.style.fontSize = '';
    t.style.whiteSpace = '';
    const avail = quoteEl.clientWidth, need = t.offsetWidth;
    if (!need || need <= avail) return;
    const k = avail / need;
    const minK = window.innerWidth < window.innerHeight ? 0.85 : 0.62; // en vertical se prefiere partirla
    if (k >= minK) t.style.fontSize = `${Math.floor(k * 1000) / 1000}em`;
    else { t.style.fontSize = '0.9em'; t.style.whiteSpace = 'normal'; }
  }

  // La frase se estrecha si coincide en altura con un reloj en una esquina; si ni así cabe, pasa arriba
  function fitQuoteBox() {
    quoteEl.style.width = '';
    const c = cfg.clock ? clockEl.getBoundingClientRect() : null;
    clockBox = c ? { x0: c.left * dpr, x1: c.right * dpr, y0: c.top * dpr, y1: c.bottom * dpr } : null;
    if (!cfg.quotes) return;
    if (quoteEl.dataset.pos === 'top') {
      const slot = topQuoteSlot(c);
      quoteEl.style.top = `${slot.top}px`;
      if (slot.width) quoteEl.style.width = `${slot.width}px`;
      return;
    }
    if (!c || cfg.clockpos === 'topcenter') return;
    const q = quoteEl.getBoundingClientRect();
    if (q.bottom < c.top - 8 || q.top > c.bottom + 8) return;
    const vw = window.innerWidth;
    const side = cfg.clockpos.endsWith('right') ? vw - c.left : c.right;
    const avail = vw - 2 * (side + vw * 0.025);
    if (avail >= q.width) return;
    if (avail >= vw * 0.4) quoteEl.style.width = `${avail}px`;
    else if (!quoteForceTop) { quoteForceTop = true; dirty.geo = true; }
  }

  // Reloj: tamaño, posición y franja ocupada (antes de calcular la geometría)
  function layoutClock() {
    const root = document.documentElement.style;
    root.setProperty('--clock-scale', String(Math.max(0.3, cfg.clocksize / 100)));
    root.setProperty('--quote-scale', String(Math.max(0.3, cfg.quotesize / 100)));
    clockEl.className = 'pos-' + (['topright', 'topleft', 'topcenter', 'bottomright', 'bottomleft'].includes(cfg.clockpos) ? cfg.clockpos : 'topcenter');
    clockEl.classList.toggle('off', !cfg.clock);
    quoteEl.classList.toggle('off', !cfg.quotes);
    updateClock(true);
    const c = cfg.clock ? clockEl.getBoundingClientRect() : null;
    clockBox = c ? { x0: c.left * dpr, x1: c.right * dpr, y0: c.top * dpr, y1: c.bottom * dpr } : null;
    quoteForceTop = false;
    dirty.overlay = false;
  }

  // Frase: se coloca después de calcular la geometría (depende del tamaño del logo)
  // distancia (px del lienzo) del centro del logo al borde superior de la frase cuando va debajo
  function quoteExt(pos) {
    if (pos === 'ring') return (ringEy * pulseK + lenK * 0.6) * sw;
    return (mode.qext !== undefined ? mode.qext : LOGO_SOLID_H * pulseK) * sw;
  }

  function layoutQuote() {
    let pos = quotePos(), top = 0;
    if (pos === 'ring' || pos === 'logo') {
      top = cy + quoteExt(pos) + H * 0.03;
      if (top + quoteHeightCss() * dpr > H * 0.985) pos = 'bottom';
    }
    quoteEl.dataset.pos = pos;
    quoteEl.style.top = '';
    quoteEl.style.bottom = '';
    if (pos === 'bottom') quoteEl.style.bottom = '7vh';
    else if (pos !== 'top') quoteEl.style.top = `${top / dpr}px`;
    fitQuote();
    const qh = quoteHeightCss() * dpr;
    if (!cfg.quotes) quoteBand = null;
    else if (pos === 'bottom') quoteBand = { y0: H - window.innerHeight * 0.07 * dpr - qh, y1: H - window.innerHeight * 0.07 * dpr };
    else if (pos === 'top') { const y0 = (parseFloat(quoteEl.style.top) || window.innerHeight * 0.06) * dpr; quoteBand = { y0, y1: y0 + qh }; }
    else quoteBand = { y0: top, y1: top + qh };
    quoteBandX();
  }

  // ancho real del texto de la frase (para el hueco de la lluvia y para colocar el panel de música)
  function quoteBandX() {
    dirty.media = true;
    if (!quoteBand) return;
    // la frase va siempre centrada; offsetWidth no cambia con la animación de entrada (escala 0.97)
    const tw = Math.min(window.innerWidth, quoteText.offsetWidth);
    quoteBand.x0 = tw ? ((window.innerWidth - tw) / 2) * dpr : W * 0.1;
    quoteBand.x1 = tw ? ((window.innerWidth + tw) / 2) * dpr : W * 0.9;
  }

  function updateAccentCss(now) {
    if (now - accentAt < 100) return;
    accentAt = now;
    const key = `${to255(accent[0])}, ${to255(accent[1])}, ${to255(accent[2])}`;
    if (key !== accentKey) { accentKey = key; document.documentElement.style.setProperty('--accent', key); }
  }

  // ---------------------------------------------------------------------------
  // Canción en reproducción: integración multimedia de Wallpaper Engine (Spotify y cualquier
  // reproductor que aparezca en el control multimedia de Windows). Sin cuenta ni contraseña.
  // ---------------------------------------------------------------------------
  const mediaEl = document.getElementById('media');
  const mediaImg = mediaEl.querySelector('.art img'), mediaLabel = mediaEl.querySelector('.label');
  const mediaTitle = mediaEl.querySelector('.title'), mediaArtist = mediaEl.querySelector('.artist');
  const mediaAlbum = mediaEl.querySelector('.album'), mediaFill = mediaEl.querySelector('.fill');
  const mediaTime = mediaEl.querySelector('.time');
  const MEDIA_STOPPED = 0, MEDIA_PLAYING = 1, MEDIA_PAUSED = 2; // window.wallpaperMediaIntegration.PLAYBACK_*
  const media = { enabled: true, state: MEDIA_STOPPED, title: '', artist: '', album: '', thumb: '', pos: 0, dur: 0, at: 0 };
  let mediaBox = null; // rectángulo del panel (px del lienzo) mientras se ve

  const mediaVisible = () => cfg.media && media.enabled && media.state !== MEDIA_STOPPED && !!(media.title || media.artist);
  const mediaNow = () => (media.dur > 0 ? Math.min(media.dur, media.pos + (media.state === MEDIA_PLAYING ? (performance.now() - media.at) / 1000 : 0)) : 0);
  const fmtTime = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

  function setMediaState(state) {
    const st = Number(state) || 0;
    if (media.state === MEDIA_PLAYING && st !== MEDIA_PLAYING) media.pos = mediaNow(); // congela la barra
    media.at = performance.now();
    media.state = st;
    dirty.media = true;
  }

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function renderMedia() {
    const show = mediaVisible();
    mediaEl.classList.toggle('off', !cfg.media);
    mediaEl.style.setProperty('--media-scale', String(Math.max(0.4, Math.min(2.5, cfg.mediasize / 100))));
    if (show) {
      setText(mediaTitle, media.title || media.artist);
      setText(mediaArtist, media.title ? media.artist : '');
      setText(mediaAlbum, media.album);
      const paused = media.state === MEDIA_PAUSED;
      setText(mediaLabel, paused ? 'En pausa' : 'Sonando ahora');
      mediaEl.classList.toggle('paused', paused);
      mediaEl.classList.toggle('no-timeline', !(media.dur > 0));
      if (media.thumb) { if (mediaImg.getAttribute('src') !== media.thumb) mediaImg.src = media.thumb; }
      mediaEl.classList.toggle('has-art', !!media.thumb);
      updateMediaProgress();
    }
    mediaEl.classList.toggle('show', show);
    layoutMedia(show);
  }

  function updateMediaProgress() {
    if (!(media.dur > 0) || !mediaVisible()) return;
    const p = mediaNow(), w = `${((p / media.dur) * 100).toFixed(2)}%`;
    if (mediaFill.style.width !== w) mediaFill.style.width = w;
    setText(mediaTime, `${fmtTime(p)} / ${fmtTime(media.dur)}`);
  }

  // En automático busca el sitio libre más cercano a la esquina inferior derecha sin tapar el reloj, la
  // frase ni el logo: primero las esquinas de abajo, luego subiendo por los bordes, luego las de arriba.
  function layoutMedia(show) {
    if (!cfg.media) { mediaBox = null; return; }
    const vw = window.innerWidth, vh = window.innerHeight, m = Math.min(vh, vw * 0.75) * 0.03;
    const w = mediaEl.offsetWidth, h = mediaEl.offsetHeight;
    const xl = m, xr = vw - m - w, yt = m, yb = vh - m - h;
    const fixed = { topleft: [xl, yt], topright: [xr, yt], bottomleft: [xl, yb], bottomright: [xr, yb] }[cfg.mediapos];
    let x, y;
    if (fixed) [x, y] = fixed;
    else {
      const avoid = [];
      const add = (x0, y0, x1, y1) => avoid.push([x0 / dpr - m / 2, y0 / dpr - m / 2, x1 / dpr + m / 2, y1 / dpr + m / 2]);
      if (clockBox) add(clockBox.x0, clockBox.y0, clockBox.x1, clockBox.y1);
      if (quoteBand && quoteBand.x1 > quoteBand.x0) add(quoteBand.x0, quoteBand.y0, quoteBand.x1, quoteBand.y1);
      if (logoW) add(cx - (logoW * pulseK) / 2, cy - (logoH * pulseK) / 2, cx + (logoW * pulseK) / 2, cy + (logoH * pulseK) / 2);
      const overlap = (px, py) => {
        let a = 0;
        for (const [a0, b0, a1, b1] of avoid) a += Math.max(0, Math.min(px + w, a1) - Math.max(px, a0)) * Math.max(0, Math.min(py + h, b1) - Math.max(py, b0));
        return a;
      };
      const step = Math.max(4, h / 10);
      let best = Infinity;
      for (const [px, side] of [[xr, 0], [xl, 20]]) {
        for (let d = 0; yb - d >= yt - 0.5; d += step) {
          for (const [py, pen] of [[yb - d, side + d], [yt + d, side + 250 + d]]) {
            const score = overlap(px, py) * 1e3 + pen;
            if (score < best) { best = score; x = px; y = py; }
          }
        }
      }
    }
    const left = `${Math.round(x)}px`, top = `${Math.round(y)}px`;
    if (mediaEl.style.left !== left) mediaEl.style.left = left;
    if (mediaEl.style.top !== top) mediaEl.style.top = top;
    mediaBox = show ? { x0: x * dpr, y0: y * dpr, x1: (x + w) * dpr, y1: (y + h) * dpr } : null;
  }

  // Wallpaper Engine pide registrar estas funciones en cuanto carga la página.
  {
    const reg = (fn, cb) => { if (typeof window[fn] === 'function') window[fn](cb); };
    reg('wallpaperRegisterMediaStatusListener', (e) => { media.enabled = !!e.enabled; dirty.media = true; });
    reg('wallpaperRegisterMediaPropertiesListener', (e) => {
      const title = e.title || '';
      if (title !== media.title) { media.dur = 0; media.pos = 0; } // canción nueva: su tiempo llega aparte
      media.title = title;
      media.artist = e.artist || e.albumArtist || '';
      media.album = e.albumTitle && e.albumTitle !== title ? e.albumTitle : '';
      dirty.media = true;
    });
    reg('wallpaperRegisterMediaThumbnailListener', (e) => {
      const t = String(e.thumbnail || '');
      media.thumb = t && !t.endsWith(',') ? t : '';
      dirty.media = true;
    });
    reg('wallpaperRegisterMediaPlaybackListener', (e) => setMediaState(e.state));
    reg('wallpaperRegisterMediaTimelineListener', (e) => {
      media.pos = Number(e.position) || 0;
      media.dur = Number(e.duration) || 0;
      media.at = performance.now();
      dirty.media = true;
    });
  }

  // ---------------------------------------------------------------------------
  // Fotograma
  // ---------------------------------------------------------------------------
  function update(dt) {
    time += dt;
    if (cfg.spin) spinOffset = (((spinOffset + (cfg.spin / 100) * 0.04 * dt) % 1) + 1) % 1;
    colorPhase = (colorPhase + dt * Math.max(0, cfg.colorspeed) / 100 * 0.08) % 1; // 20 → ~1 vuelta por minuto

    let b = 0, e = 0;
    for (let i = 0; i < 6; i++) b += audio[i] + audio[64 + i];
    for (let i = 0; i < 128; i++) e += audio[i];
    b /= 12; e /= 128;
    bassEnv += (b - bassEnv) * (1 - Math.exp(-(b > bassEnv ? 30 : 6) * dt));
    energyEnv += (e - energyEnv) * (1 - Math.exp(-4 * dt));
    silentFor = e < 0.004 ? silentFor + dt : 0;
    idleMix += ((cfg.idle && silentFor > 1.2 ? 1 : 0) - idleMix) * (1 - Math.exp(-2.5 * dt));
    shakeAmp *= Math.exp(-9 * dt);
    beatFlash *= Math.exp(-4 * dt);

    analyze(dt);
    cycleMode = cfg.colormode !== 'fixed';
    accent = cycleMode ? tone(spreadK() * 0.5) : cfg.color1;
    curS = 1 + (cfg.logopulse / 100) * Math.min(1, bassEnv * 1.25);

    const m = MODE_IMPL[cfg.vizmode];
    if (m && m.update) m.update(dt);
    modeReady = cfg.vizmode;
    updateSparks(dt);
    updateDust(dt);
  }

  function render(dt) {
    if (dirty.pal) buildPalette();
    if (dirty.bg) buildBackground();
    if (dirty.aura) buildAura();
    if (logoReady && logoCache.width !== Math.max(1, Math.ceil(logoW * pulseK))) buildLogoCache();
    if (dirty.dust) buildDust();

    const bassN = Math.min(1, bassEnv * 1.25);
    const S = curS;
    let ox = 0, oy = 0;
    if (cfg.shake && shakeAmp > 0.01) {
      const a = shakeAmp * 7 * unit;
      ox = (Math.random() * 2 - 1) * a;
      oy = (Math.random() * 2 - 1) * a;
    }

    // fondo: base estática, capa animada, polvo y viñeta
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(bgBase, 0, 0);
    const I = clamp01(cfg.bgintensity / 100), bgm = BACKGROUNDS[cfg.bgmode];
    if (bgm && I > 0) bgm.draw(I, dt);
    drawDust(ctx);
    ctx.drawImage(vig, 0, 0);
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

    // visualizador
    fctx.clearRect(0, 0, W, H);
    const m = MODE_IMPL[cfg.vizmode];
    if (m && N) m.draw(fctx, S, ox, oy);
    drawSparks(fctx);

    // resplandor (bloom)
    const bloom = clamp01(cfg.bloom / 100);
    if (bloom > 0) {
      let src = fx;
      bloomLevels.forEach(([c, g], i) => {
        g.clearRect(0, 0, c.width, c.height);
        if (i > 0 && supportsFilter) g.filter = 'blur(1.5px)';
        g.drawImage(src, 0, 0, c.width, c.height);
        g.filter = 'none';
        src = c;
      });
      for (let i = bloomLevels.length - 1; i > 0; i--) {
        const [small] = bloomLevels[i], [big, g] = bloomLevels[i - 1];
        g.globalCompositeOperation = 'lighter';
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
      ctx.drawImage(logoCache, cx + ox - lw / 2, cy + oy - lh / 2, lw, lh);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (paused) return;
    if (fpsLimit > 0 && now - lastFrame < 1000 / fpsLimit - 1.5) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    updateRotation(now);
    if (dirty.overlay) { layoutClock(); dirty.geo = true; }
    if (dirty.geo) { buildGeometry(); layoutQuote(); }
    if (dirty.clock) { updateClock(true); fitQuote(); quoteBandX(); }
    update(dt);
    render(dt);
    if (updateClock(false)) { fitQuote(); quoteBandX(); }
    updateQuote();
    updateAccentCss(now);
    if (dirty.media) { dirty.media = false; renderMedia(); } else updateMediaProgress();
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
      media.title = file.name.replace(/\.[^.]+$/, '');
      media.artist = 'Archivo de audio';
      media.album = ''; media.thumb = ''; media.dur = 0; media.pos = 0;
      setMediaState(MEDIA_PLAYING);
      const el = audioEl;
      el.addEventListener('timeupdate', () => {
        if (el !== audioEl || !isFinite(el.duration)) return;
        const hadDur = media.dur > 0;
        media.pos = el.currentTime; media.dur = el.duration; media.at = performance.now();
        if (!hadDur) dirty.media = true;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Arranque
  // ---------------------------------------------------------------------------
  function init() {
    resize();
    window.addEventListener('resize', resize);
    for (const [name, set] of Object.entries(LOGO_SETS)) {
      const img = new Image();
      img.onload = () => {
        if (name !== logoSet) return;
        logoReady = true; dirty.aura = true; logoCache.width = 1;
      };
      img.src = set.src;
      logoImgs[name] = img;
    }
    logoImg = logoImgs[logoSet];
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty.overlay = true; });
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
