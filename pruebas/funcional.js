// Pruebas funcionales de extremo a extremo contra el sitio local. Uso: node funcional.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:3100';
const api = (p, data) => p.evaluate(async (d) => { const r = await fetch('/api/solicitud', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); return { status: r.status, body: await r.json().catch(() => ({})) }; }, data);
const res = [];
const ok = (n, c, extra = '') => { res.push([n, !!c, extra]); console.log((c ? 'OK   ' : 'FALLA') + ' ' + n + (extra ? ' — ' + extra : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage(); const errores = [];
  p.on('response', (r) => { if (r.status() >= 400 && !/no-existe-xyz|api\/solicitud|auth\/v1/.test(r.url())) errores.push('HTTP ' + r.status() + ' ' + r.url()); });
  p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });

  // 1. Buscador del encabezado
  await p.goto(BASE + '/'); await p.fill('#q-head', 'proflex 110'); await p.press('#q-head', 'Enter'); await p.waitForURL(/q=proflex/);
  ok('Buscador del encabezado navega a /catalogo?q=…', /catalogo\?q=proflex/.test(p.url()));
  ok('Buscador encuentra el producto', (await p.locator('article').count()) === 1, await p.locator('article h3').first().innerText());

  // 2. Filtros y categorías
  await p.goto(BASE + '/catalogo?categoria=proteccion-manos'); const n1 = await p.locator('article').count();
  ok('Filtro por categoría (Protección de manos)', n1 >= 8, n1 + ' productos');
  await p.goto(BASE + '/catalogo?marca=NORSEG'); ok('Filtro por marca NORSEG', (await p.locator('article').count()) === 12 && /28 productos/.test(await p.locator('main').innerText()));
  await p.goto(BASE + '/catalogo?page=2'); ok('Paginación (página 2)', /Página 2 de/.test(await p.locator('nav[aria-label="Paginación"]').innerText()));

  // 3. Cotizador: agregar desde tarjeta y desde ficha
  await p.goto(BASE + '/catalogo'); await p.locator('article').nth(0).getByRole('button', { name: 'Solicitar cotización' }).click();
  ok('Botón de la tarjeta agrega al cotizador', await p.getByText('Producto agregado a tu lista').first().isVisible());
  await p.goto(BASE + '/catalogo/tapon-oido'); await p.locator('input[type=number]').fill('3'); await p.getByPlaceholder('Ej.: 42').fill('U');
  await p.locator('div.bg-gris-100').getByRole('button', { name: 'Solicitar cotización' }).click();
  ok('Contador del encabezado = 2', /2 productos en tu lista/.test(await p.locator('a[href="/cotizar"]').first().getAttribute('aria-label')));
  await p.goto(BASE + '/cotizar'); ok('Cotizar lista 2 productos', /Productos \(2\)/.test(await p.locator('main').innerText()));
  await p.screenshot({ path: 'capturas-funcionales/cotizar-con-productos.png', fullPage: true });

  // 4. Envío real a Supabase (datos de prueba identificables)
  await p.fill('#nombre', 'PRUEBA RECONSTRUCCION (borrar)'); await p.fill('#empresa', 'PRUEBA RECONSTRUCCION SpA'); await p.fill('#telefono', '+56911112222');
  await p.fill('#email', 'prueba-reconstruccion@example.com'); await p.fill('#comentarios', 'Prueba automática de la reconstrucción. Se borra después.'); await p.check('input[name=c1]');
  await p.getByRole('button', { name: 'Solicitar cotización' }).last().click();
  // Envío real: crea la solicitud en Supabase (datos de prueba "PRUEBA RECONSTRUCCION"; borrar después con SQL).
  await p.getByText('Número de seguimiento').waitFor({ timeout: 25000 });
  const num = ((await p.locator('main').innerText()).match(/PR-\d{4}-\d+/) || [])[0];
  ok('Envío real del cotizador registra la solicitud en Supabase', !!num, num);
  await p.screenshot({ path: 'capturas-funcionales/cotizar-enviado.png' });
  const v1 = await api(p, { idempotency_key: 'abc12345', contacto: { nombre: 'x', email: 'mal', telefono: '1' }, comentarios: '', consentimiento_respuesta: true });
  ok('API rechaza datos inválidos (400)', v1.status === 400);
  const v2 = await api(p, { idempotency_key: 'abc12345', website: 'robot', contacto: {} });
  ok('API ignora robots (campo trampa) sin guardar nada', v2.status === 200 && v2.body.numero === '—');
  const v3 = await api(p, { idempotency_key: 'abc12345', contacto: { nombre: 'Prueba Validación', email: 'a@b.cl', telefono: '+56911112222' }, comentarios: 'hola mundo', consentimiento_respuesta: false });
  ok('API exige aceptar la política de privacidad', v3.status === 400);

  // 5. Formulario de contacto
  await p.goto(BASE + '/contacto'); ok('Contacto muestra el formulario', (await p.locator('main form').count()) === 1);

  // 6. Fichas nuevas (antes 404) y 404 real
  for (const s of ['atrapapolvo-fresh-clean-5l', 'filtro-3m-7093c-hf-p100', 'guantes-antigolpes-protecciones-tpr']) {
    const r = await p.goto(BASE + '/catalogo/' + s); ok('Ficha nueva /catalogo/' + s + ' responde 200', r.status() === 200);
  }
  const r404 = await p.goto(BASE + '/catalogo/no-existe-xyz'); ok('Producto inexistente responde 404', r404.status() === 404);
  await p.screenshot({ path: 'capturas-funcionales/404.png' });

  // 7. Administrador protegido
  await p.goto(BASE + '/admin/productos'); await p.waitForURL(/\/admin\/login/, { timeout: 15000 }); ok('/admin sin sesión redirige al login', /admin\/login/.test(p.url()));
  await p.fill('#email', 'nadie@example.com'); await p.fill('#password', 'incorrecta'); await p.getByRole('button', { name: 'Ingresar' }).click();
  await p.locator('p[role=alert]').waitFor(); ok('Login con credenciales falsas es rechazado', /incorrectos/.test(await p.locator('p[role=alert]').innerText()));

  // 8. Móvil: menú y fichas
  const m = await b.newContext({ viewport: { width: 375, height: 800 } }); const q = await m.newPage();
  await q.goto(BASE + '/'); await q.getByRole('button', { name: 'Abrir menú' }).click(); ok('Menú móvil se abre', await q.locator('#menu-movil').isVisible());
  await q.screenshot({ path: 'capturas-funcionales/movil-menu.png' });
  await q.locator('#menu-movil').getByRole('link', { name: 'Catálogo' }).click(); await q.waitForURL(/\/catalogo/); ok('Navegación móvil al catálogo', true);
  const ancho = await q.evaluate(() => document.documentElement.scrollWidth); ok('Sin desbordamiento horizontal en móvil (375 px)', ancho <= 376, 'scrollWidth=' + ancho);
  ok('Sin errores de JavaScript en consola', errores.filter((e) => !/Failed to load resource|SUPABASE_SERVICE_ROLE_KEY/.test(e)).length === 0, errores.slice(0, 2).join(' | '));
  await b.close();
  console.log(`\n${res.filter((r) => r[1]).length}/${res.length} pruebas correctas`);
  process.exit(res.every((r) => r[1]) ? 0 : 1);
})();
