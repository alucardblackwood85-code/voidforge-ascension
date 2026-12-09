/*
 * Next Level · Spectrum Visualizer
 * Fondo web para Wallpaper Engine: espectro de audio alrededor del logo.
 *
 * - Audio: window.wallpaperRegisterAudioListener (128 valores: 0-63 canal izq., 64-127 canal der.).
 * - Opciones: window.wallpaperPropertyListener (ver project.json).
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

  // Contornos que envuelven el logo, en unidades de medio ancho del logo opaco.
  // Calculados sobre la silueta real de la mancuerna (área mínima que la encierra).
  const SHAPES = {
    ellipse: { rx: 1.138, ry: 0.463, n: 2 },
    contour: { rx: 1.001, ry: 0.388, n: 4 }, // superelipse: rectángulo redondeado
    circle: { rx: 1.001, ry: 1.001, n: 2 },
  };

  // ---------------------------------------------------------------------------
  // Configuración (valores por defecto = los de project.json)
  // ---------------------------------------------------------------------------
  const cfg = {
    color1: [0.12, 0.56, 1.0],
    color2: [0.92, 0.96, 1.0],
    rainbow: false,
    shape: 'contour',
    bassat: 'sides',
    barcount: 180,
    barwidth: 55,
    barlength: 65,
    gap: 25,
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
    color1: ['color', 'bg aura'], color2: ['color', ''], rainbow: ['bool', ''],
    shape: ['str', 'geo'], bassat: ['str', ''], barcount: ['int', 'geo'], barwidth: ['num', 'geo'],
    barlength: ['num', 'geo'], gap: ['num', 'geo'], style: ['str', ''], peaks: ['bool', ''],
    inward: ['bool', ''], spin: ['num', ''], sensitivity: ['num', ''], smoothing: ['num', ''],
    trebleboost: ['num', ''], logosize: ['num', 'geo'], logopulse: ['num', 'geo'], logoglow: ['num', ''],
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

  let logoW = 0, logoH = 0, sw = 0, unit = 1;
  let N = 0, barW = 4, minLen = 2, maxLen = 100;
  let baseX, baseY, normX, normY, arcS, disp, sm, peak, peakHold, tipX, tipY;
  let dirty = { geo: true, bg: true, aura: true, dust: true };

  const audio = new Float32Array(128);
  let bassEnv = 0, bassAvg = 0.1, energyEnv = 0, shakeAmp = 0, lastBeat = 0;
  let silentFor = 10, idleMix = 1, spinOffset = 0, time = 0;
  let paused = false, fpsLimit = 0, lastFrame = 0;
  const sparks = [];
  let dust = [];

  // ---------------------------------------------------------------------------
  // Utilidades de color
  // ---------------------------------------------------------------------------
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const to255 = (v) => Math.round(clamp01(v) * 255);
  const rgba = (c, a = 1) => `rgba(${to255(c[0])},${to255(c[1])},${to255(c[2])},${a})`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const parseColor = (s) => {
    const p = String(s).trim().split(/[\s,]+/).map(Number);
    return p.length >= 3 && p.every((v) => !Number.isNaN(v)) ? p.slice(0, 3).map(clamp01) : null;
  };
  function hsl(h, s, l) { // → [r,g,b] 0..1
    h = ((h % 360) + 360) % 360 / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => {
      t = (t + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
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

  // Permite probar opciones desde la URL: index.html?shape=contour&rainbow=true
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
    const shape = SHAPES[cfg.shape] || SHAPES.contour;
    const pulseK = 1 + Math.max(0, cfg.logopulse) / 100;
    const gapK = Math.max(0, cfg.gap) / 100 * 0.3;
    const lenK = Math.max(0.05, cfg.barlength / 100 * 0.75);

    // tamaño pedido, reducido si el contorno + barras no caben en pantalla
    const base = Math.min(W, H * 16 / 9);
    sw = base * cfg.logosize / 100 * LOGO_SOLID_W / 2;
    const margin = 4 * dpr;
    const fitH = (H / 2 - margin) / ((shape.ry + gapK) * pulseK + lenK);
    const fitW = (W / 2 - margin) / ((shape.rx + gapK) * pulseK + lenK);
    sw = Math.max(10, Math.min(sw, fitH, fitW));
    logoW = sw * 2 / LOGO_SOLID_W;
    logoH = logoW * LOGO_ASPECT;
    unit = Math.max(0.3, sw / 440);

    const rx = (shape.rx + gapK) * sw, ry = (shape.ry + gapK) * sw, e = 2 / shape.n;
    maxLen = lenK * sw;

    // polilínea densa del contorno y longitud acumulada
    const M = 2048;
    const px = new Float64Array(M + 1), py = new Float64Array(M + 1), cum = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) {
      const t = (i / M) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      px[i] = rx * Math.sign(c) * Math.pow(Math.abs(c), e);
      py[i] = ry * Math.sign(s) * Math.pow(Math.abs(s), e);
      if (i) cum[i] = cum[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]);
    }
    const perimeter = cum[M];

    // barras repartidas a la misma distancia a lo largo del contorno
    const n = Math.max(16, Math.min(720, Math.round(cfg.barcount)));
    if (n !== N) {
      N = n;
      const f = () => new Float32Array(N);
      baseX = f(); baseY = f(); normX = f(); normY = f(); arcS = f();
      disp = f(); sm = f(); peak = f(); peakHold = f(); tipX = f(); tipY = f();
    }
    let j = 0;
    for (let k = 0; k < N; k++) {
      const s = (k + 0.5) / N, target = s * perimeter;
      while (j < M - 1 && cum[j + 1] < target) j++;
      const segLen = cum[j + 1] - cum[j] || 1, fr = (target - cum[j]) / segLen;
      const x = px[j] + (px[j + 1] - px[j]) * fr, y = py[j] + (py[j + 1] - py[j]) * fr;
      // normal a partir de la tangente promediada (suaviza las esquinas de la superelipse)
      const a = Math.max(0, j - 2), b = Math.min(M, j + 3);
      let tx = px[b] - px[a], ty = py[b] - py[a];
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      let nx = ty, ny = -tx;
      if (nx * x + ny * y < 0) { nx = -nx; ny = -ny; }
      baseX[k] = x; baseY[k] = y; normX[k] = nx; normY[k] = ny; arcS[k] = s;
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
    lift.addColorStop(0, rgba(cfg.color1, 0.08));
    lift.addColorStop(0.55, rgba(cfg.color1, 0.02));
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
    auraMask.logoW = w; auraMask.pad = pad;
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
      tint: Math.random(), s: arcS[k],
    });
  }

  // ---------------------------------------------------------------------------
  // Actualización
  // ---------------------------------------------------------------------------
  function update(dt) {
    time += dt;
    if (cfg.spin) spinOffset = (((spinOffset + (cfg.spin / 100) * 0.04 * dt) % 1) + 1) % 1;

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
      let s = arcS[k] + spinOffset; s -= Math.floor(s);
      // espejo en 4 cuadrantes: graves en los extremos del eje horizontal, agudos arriba/abajo
      const q = (s * 4) % 2;
      let f = q < 1 ? q : 2 - q;
      if (bassTopBottom) f = 1 - f;
      const o = s > 0.25 && s < 0.75 ? 0 : 64; // mitad izquierda = canal izquierdo
      const x = f * 63, i = x | 0, fr = x - i;
      let v = audio[o + i] + (audio[o + Math.min(63, i + 1)] - audio[o + i]) * fr;
      v *= 1 + boost * 1.6 * Math.pow(f, 1.3);
      v = 1 - Math.exp(-2.1 * v);
      if (idleMix > 0.002) {
        const w = 0.09 + 0.06 * Math.sin(s * Math.PI * 8 + time * 1.4) + 0.035 * Math.sin(s * Math.PI * 6 - time * 0.9);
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
    if (cfg.rainbow) {
      const h = arcS[k] * 360 + time * 40;
      return [hsl(h, 1, 0.55), hsl(h, 1, 0.55 + 0.35 * Math.min(1, Math.pow(v, 0.7) * 1.3))];
    }
    return [cfg.color1, mix(cfg.color1, cfg.color2, Math.min(1, Math.pow(v, 0.7) * 1.3))];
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
    g.strokeStyle = rgba(cfg.rainbow ? hsl(time * 40, 1, 0.55) : cfg.color1);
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
    if (cfg.rainbow && g.createConicGradient) {
      fill = g.createConicGradient((time * 40 * Math.PI) / 180, cx + ox, cy + oy);
      for (let i = 0; i <= 6; i++) fill.addColorStop(i / 6, rgba(hsl(i * 60, 1, 0.55), 0.35));
      line = g.createConicGradient((time * 40 * Math.PI) / 180, cx + ox, cy + oy);
      for (let i = 0; i <= 6; i++) line.addColorStop(i / 6, rgba(hsl(i * 60, 1, 0.8), 0.95));
    } else {
      fill = rgba(cfg.color1, 0.32);
      line = rgba(mix(cfg.color1, cfg.color2, 0.7), 0.95);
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
    g.strokeStyle = cfg.rainbow ? 'rgba(255,255,255,0.85)' : rgba(cfg.color2, 0.85);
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
      const c = cfg.rainbow ? hsl(p.s * 360 + time * 40, 1, 0.65 + 0.25 * p.tint) : mix(cfg.color1, cfg.color2, p.tint);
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
    const c1 = cfg.rainbow ? hsl(time * 40, 1, 0.6) : cfg.color1, c2 = cfg.color2;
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
    if (dirty.geo) buildGeometry();
    if (dirty.bg) buildBackground();
    if (dirty.aura) buildAura();
    if (dirty.dust) buildDust();

    const bassN = Math.min(1, bassEnv * 1.25);
    const S = 1 + (cfg.logopulse / 100) * bassN;
    let ox = 0, oy = 0;
    if (cfg.shake && shakeAmp > 0.01) {
      const a = shakeAmp * 7 * unit * dpr;
      ox = (Math.random() * 2 - 1) * a;
      oy = (Math.random() * 2 - 1) * a;
    }
    const accent = cfg.rainbow ? hsl(time * 40, 1, 0.55) : cfg.color1;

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
        g.globalAlpha = 1.4;
        g.drawImage(small, 0, 0, big.width, big.height);
        g.globalAlpha = 1;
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
