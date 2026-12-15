// Compara la web original publicada con la reconstrucción local. Uso: node comparar.js
const { chromium } = require('playwright');
const ORIG = 'https://prisma360-soluciones.netlify.app';
const LOCAL = 'http://localhost:3100';
const PAGES = [['inicio', '/'], ['catalogo', '/catalogo'], ['catalogo-p2', '/catalogo?page=2'], ['catalogo-manos', '/catalogo?categoria=proteccion-manos'],
  ['ficha-nitrilo', '/catalogo/guantes-nitrilo-flocado'], ['ficha-bota', '/catalogo/bota-de-seguridad-climber-anton-con-thinsulate-600g'],
  ['nosotros', '/nosotros'], ['marcas', '/marcas'], ['contacto', '/contacto'], ['cotizar', '/cotizar'], ['privacidad', '/privacidad'], ['terminos', '/terminos']];
(async () => {
  const b = await chromium.launch();
  for (const [vw, w, h] of [['desktop', 1280, 900], ['movil', 375, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    for (const [name, path] of PAGES) {
      for (const [tag, base] of [['orig', ORIG], ['nuevo', LOCAL]]) {
        const p = await ctx.newPage();
        try {
          await p.goto(base + path, { waitUntil: 'networkidle', timeout: 45000 });
          await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
          await p.waitForTimeout(400);
          await p.screenshot({ path: `capturas/${vw}-${name}-${tag}.png`, fullPage: true });
        } catch (e) { console.log('FALLO', vw, name, tag, e.message.slice(0, 80)); }
        await p.close();
      }
    }
    await ctx.close();
  }
  await b.close();
})();
