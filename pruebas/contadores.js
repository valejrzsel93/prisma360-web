// Pruebas de los indicadores de confianza. Uso: BASE=https://… node contadores.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3100'; const res = [];
const ok = (n, c, x = '') => { res.push(!!c); console.log((c ? 'OK   ' : 'FALLA') + ' ' + n + (x ? ' — ' + x : '')); };
const leer = (p) => p.evaluate(() => [...document.querySelectorAll('#confianza-h ~ div p span[aria-hidden]')].map((s) => s.textContent));
(async () => {
  const b = await chromium.launch(); const anio = new Date().getFullYear() - 2018;
  for (const [nombre, o] of [['escritorio', { viewport: { width: 1280, height: 800 } }], ['móvil', { viewport: { width: 375, height: 800 }, hasTouch: true }]]) {
    const ctx = await b.newContext(o); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    const antes = await leer(p); ok(`[${nombre}] antes de llegar, ningún número está en cero`, antes.every((t) => !/^0\+?$/.test(t)), antes.join(' | '));
    const h = p.locator('#confianza-h'); await h.scrollIntoViewIfNeeded();
    const t0 = Date.now(); const muestras = [];
    for (let i = 0; i < 24; i++) { muestras.push([Date.now() - t0, await leer(p)]); await p.waitForTimeout(100); }
    const prod = (m) => parseInt(m[1][0].replace(/\D/g, ''), 10); const fin = muestras[muestras.length - 1]; const meta = prod(fin);
    const i0 = muestras.findIndex((m) => prod(m) < meta * 0.95); const iF = muestras.findIndex((m, i) => i > i0 && prod(m) === meta);
    const sub = muestras.slice(i0, iF + 1).map(prod); const creciente = sub.every((v, i) => i === 0 || v >= sub[i - 1]);
    ok(`[${nombre}] el conteo es ascendente y progresivo`, i0 >= 0 && iF > i0 && creciente && sub.length >= 4, sub.join(' → '));
    const dur = muestras[iF][0] - muestras[i0][0]; ok(`[${nombre}] dura ~1,5 s`, dur >= 1000 && dur <= 2200, `${dur} ms`);
    const v = fin[1]; ok(`[${nombre}] valores finales: productos reales, 10+ y ${anio}+`, /^\d+$/.test(v[0].replace(/\./g, '')) && parseInt(v[0].replace(/\./g, '')) > 100 && v[1] === '10+' && v[2] === `${anio}+`, v.join(' | '));
    const cajas = await p.locator('#confianza-h ~ div > div').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top)]; }));
    const w = o.viewport.width;
    if (nombre === 'escritorio') ok(`[${nombre}] tres columnas simétricas y centradas`, cajas.length === 3 && Math.abs(cajas[1][0] - w / 2) <= 2 && Math.abs((cajas[1][0] - cajas[0][0]) - (cajas[2][0] - cajas[1][0])) <= 2 && cajas[0][1] === cajas[2][1], JSON.stringify(cajas));
    else ok(`[${nombre}] una columna centrada`, cajas.length === 3 && cajas.every((c) => Math.abs(c[0] - w / 2) <= 2), JSON.stringify(cajas));
    ok(`[${nombre}] sin desbordamiento horizontal`, (await p.evaluate(() => document.documentElement.scrollWidth)) <= w + 1);
    await p.locator('section[aria-labelledby=confianza-h]').screenshot({ path: `capturas-funcionales/confianza-${nombre}.png` });
    ok(`[${nombre}] sin errores de JavaScript`, errs.length === 0, errs[0] || ''); await ctx.close();
  }
  // sin movimiento reducido / sin JavaScript: el valor real ya está en el HTML
  const c2 = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } }); const q = await c2.newPage(); await q.goto(BASE + '/', { waitUntil: 'networkidle' }); await q.locator('#confianza-h').scrollIntoViewIfNeeded(); await q.waitForTimeout(300);
  ok('con «reducir movimiento» muestra el valor final de inmediato', (await leer(q))[1] === '10+', (await leer(q)).join(' | ')); await c2.close();
  const c3 = await b.newContext({ javaScriptEnabled: false }); const r = await c3.newPage(); await r.goto(BASE + '/'); const t = await r.locator('#confianza-h ~ div').innerText();
  ok('con JavaScript desactivado muestra los valores reales (no ceros)', /10\+/.test(t) && !/(^|\s)0\+?(\s|$)/.test(t), t.replace(/\n+/g, ' | ').slice(0, 120)); await c3.close();
  await b.close(); console.log(`\n${res.filter(Boolean).length}/${res.length} pruebas correctas`); process.exit(res.every(Boolean) ? 0 : 1);
})();
