// Pruebas del carrusel de portada. Uso: BASE=https://… node banners.js
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3100'; const res = [];
const ok = (n, c, x = '') => { res.push(!!c); console.log((c ? 'OK   ' : 'FALLA') + ' ' + n + (x ? ' — ' + x : '')); };
const idx = (p) => p.evaluate(() => { const g = [...document.querySelectorAll('[aria-roledescription=diapositiva]')]; return g.findIndex((s) => s.getAttribute('aria-hidden') === 'false'); });
(async () => {
  const b = await chromium.launch();
  for (const [nombre, ctxOpts] of [['escritorio', { viewport: { width: 1440, height: 900 } }], ['tablet', { viewport: { width: 820, height: 1000 }, hasTouch: true }], ['móvil', { ...devices['iPhone 13'] }]]) {
    const ctx = await b.newContext(ctxOpts); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    const sec = p.locator('section[aria-roledescription=carrusel]');
    const top = await sec.evaluate((e) => Math.round(e.getBoundingClientRect().top)); const hh = await p.locator('header').evaluate((e) => Math.round(e.getBoundingClientRect().height));
    ok(`[${nombre}] el carrusel está justo bajo el menú`, Math.abs(top - hh) <= 2, `top=${top} menú=${hh}`);
    ok(`[${nombre}] empieza en el banner 1 (EPP)`, (await idx(p)) === 0);
    await p.screenshot({ path: `capturas-funcionales/banner-${nombre}-1.png` });
    const sinCorte = await p.locator('[aria-roledescription=diapositiva] img').first().evaluate((i) => i.naturalWidth > 0 && Math.abs(i.clientWidth / i.clientHeight - 1600 / 667) < 0.02);
    ok(`[${nombre}] la imagen conserva su proporción (sin recortes)`, sinCorte);
    ok(`[${nombre}] sin desbordamiento horizontal`, (await p.evaluate(() => document.documentElement.scrollWidth)) <= (ctxOpts.viewport?.width ?? 390) + 1);
    const t0 = Date.now(); await p.waitForFunction(() => document.querySelector('[aria-roledescription=diapositiva][aria-hidden=false]')?.getAttribute('aria-label') === '2 de 2', null, { timeout: 9000 }).catch(() => {});
    const dt = Date.now() - t0; ok(`[${nombre}] rota automáticamente (~6 s)`, (await idx(p)) === 1 && dt > 4500 && dt < 8500, `${(dt / 1000).toFixed(1)} s`);
    await p.waitForTimeout(900); await p.screenshot({ path: `capturas-funcionales/banner-${nombre}-2.png` });
    await p.getByRole('button', { name: 'Banner anterior' }).locator('visible=true').first().click(); await p.waitForTimeout(300); ok(`[${nombre}] flecha anterior`, (await idx(p)) === 0);
    await p.getByRole('button', { name: 'Banner siguiente' }).locator('visible=true').first().click(); await p.waitForTimeout(300); ok(`[${nombre}] flecha siguiente`, (await idx(p)) === 1);
    await p.getByRole('tab', { name: 'Banner 1' }).click(); await p.waitForTimeout(300); ok(`[${nombre}] indicador inferior`, (await idx(p)) === 0);
    const box = await p.locator('[aria-roledescription=diapositiva] img').first().boundingBox(); const y = box.y + box.height / 2;
    await p.mouse.move(box.x + box.width * 0.7, y); await p.mouse.down(); await p.mouse.move(box.x + box.width * 0.3, y, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
    ok(`[${nombre}] gesto de deslizar (izquierda)`, (await idx(p)) === 1);
    // botones: el del banner visible apunta a su categoría
    for (const [n, texto, url, tit] of [[0, 'Cotiza tus EPP aquí', /seccion=epp/, 'Elementos de Protección Personal (EPP)'], [1, 'Cotiza soluciones sanitarias aquí', /seccion=sanitarias/, 'Soluciones sanitarias']]) {
      await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.getByRole('tab', { name: `Banner ${n + 1}` }).click(); await p.waitForTimeout(900);
      const btn = p.locator('[aria-roledescription=diapositiva]').nth(n).getByRole('link', { name: texto }).locator('visible=true').first();
      ok(`[${nombre}] botón «${texto}» visible`, await btn.isVisible());
      const bb = await btn.boundingBox(); const im = await p.locator('[aria-roledescription=diapositiva] img').nth(n).boundingBox();
      if (nombre === 'escritorio') ok(`[${nombre}] el botón queda dentro del banner, sobre la zona izquierda (no tapa productos)`, bb.x + bb.width < im.x + im.width * 0.42 && bb.y > im.y + im.height * 0.55);
      await btn.click(); await p.waitForURL(url); ok(`[${nombre}] «${texto}» redirige a ${p.url().replace(BASE, '')}`, true);
      ok(`[${nombre}] la sección muestra «${tit}»`, (await p.locator('h1').innerText()).includes(tit));
    }
    ok(`[${nombre}] sin errores de JavaScript`, errs.length === 0, errs[0] || '');
    await ctx.close();
  }
  await b.close(); console.log(`\n${res.filter(Boolean).length}/${res.length} pruebas correctas`); process.exit(res.every(Boolean) ? 0 : 1);
})();
