// Genera preview.jpg de una carpeta de Wallpaper Engine en modo vista previa (audio simulado fijo).
// Uso: node render_preview.js <carpeta> <salida.jpg> [ancho] [alto] [segundo_de_la_demo]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const [,, dir, out, w = '1024', h = '1024', demotime = '10.3'] = process.argv;
  const props = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')).general.properties;
  const q = new URLSearchParams({ clean: '1', demotime, colorphase: '0.08' });
  for (const [k, p] of Object.entries(props)) {
    if (k === 'schemecolor' || p.type === 'file') continue;
    q.set(k, String(p.value));
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(dir, 'index.html') + '?' + q.toString());
  await page.waitForTimeout(3500);
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
})();
