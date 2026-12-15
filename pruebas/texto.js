const { chromium } = require('playwright');
const [,, path] = process.argv;
(async () => {
  const b = await chromium.launch(); const out = {};
  for (const [t, base] of [['orig', 'https://prisma360-soluciones.netlify.app'], ['nuevo', 'http://localhost:3100']]) {
    const p = await b.newPage(); await p.goto(base + path, { waitUntil: 'networkidle' });
    out[t] = (await p.locator('main').innerText()).split('\n').map(s => s.trim()).filter(Boolean); await p.close();
  }
  await b.close();
  const o = out.orig, n = out.nuevo;
  console.log('líneas', o.length, n.length);
  const so = new Set(o), sn = new Set(n);
  console.log('solo en ORIGINAL:', o.filter(x => !sn.has(x)).slice(0, 15));
  console.log('solo en NUEVO:', n.filter(x => !so.has(x)).slice(0, 15));
})();
