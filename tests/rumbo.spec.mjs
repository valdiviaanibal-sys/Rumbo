// Pruebas automáticas de Rumbo. Se ejecutan en GitHub en cada cambio: si alguna falla, no se publica.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const AXE = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');

async function entrar(page, u = 'C89', p = 'C89') {
  await page.goto('/index.html');
  await page.getByLabel('Usuario').fill(u);
  await page.getByLabel('Contraseña', { exact: true }).fill(p);
  await page.getByRole('button', { name: 'Entrar' }).click();
  const despues = page.getByRole('button', { name: 'Después' });
  if (await despues.count()) await despues.first().click();
  await expect(page.locator('#view')).toBeVisible();
}
function sinErrores(page) { const e = []; page.on('pageerror', x => e.push(String(x))); return e; }


/* Check List Flota de la semana hecho (obligatorio desde 2.138 para abrir la ruta) */
async function checklistHecho(page){
  await page.evaluate(() => { const D = RutaApp._test.db(); D.ck.historial.push({ id:'ck-prueba', vendedorId:D.actual, fecha:new Date().toISOString(), respuestas:{} }); RutaApp._test.guardar(); });
}

test('abre e inicia sesión como vendedor', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page);
  await expect(page.locator('h1').first()).toContainText(/Buen|Hola|Inicio/);
  expect(e).toEqual([]);
});

const VISTAS = ['inicio','clientes','pedido','cobranza','caja','abastecimiento','stock','cierre','checklist','traspasos','documentos','jornada','perfil','ayuda'];
test('las pantallas principales abren sin errores', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page);
  for (const v of VISTAS) {
    await page.evaluate(h => { location.hash = '#' + h; }, v);
    await expect(page.locator('#view h1').first()).toBeVisible();
  }
  expect(e).toEqual([]);
});

test('arma un pedido y muestra el total', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page);
  await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#jornada'; });
  await page.getByText('Abrir jornada').last().click();
  for (const n of ['Abrir', 'Confirmar', 'Aceptar', 'Sí']) { const b = page.getByRole('button', { name: n, exact: true }); if (await b.count()) await b.first().click(); }
  await page.evaluate(() => { location.hash = '#pedido'; });
  await page.getByText('Kiosco El Faro').first().click();
  const mas = page.locator('button[aria-label^="Agregar uno"]');
  await mas.nth(0).click(); await mas.nth(1).click();
  await expect(page.locator('.cartbar')).toContainText('2 productos');
  expect(e).toEqual([]);
});

test('los datos se guardan en IndexedDB y sobreviven a recargar, incluso sobre 5 MB', async ({ page }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  await page.evaluate(() => { const DB = RutaApp._test.db(); DB.trazas = DB.trazas || {}; DB.trazas['2099-01-01'] = { x: [['A'.repeat(7 * 1024 * 1024)]] }; DB.empresa.razon = 'Prueba 7MB'; RutaApp._test.guardar(); });
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => RutaApp._test.fallo())).toBe(false);
  await page.reload();
  await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  expect(await page.evaluate(() => RutaApp._test.db().empresa.razon)).toBe('Prueba 7MB');
});

test('administrador: productos y dashboard', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234');
  for (const v of ['dashboard', 'productos', 'vendedores']) {
    await page.evaluate(h => { location.hash = '#' + h; }, v);
    await expect(page.locator('#view h1').first()).toBeVisible();
  }
  expect(e).toEqual([]);
});

test('accesibilidad: sin errores graves (axe, WCAG AA)', async ({ page }) => {
  await entrar(page);
  const graves = [];
  for (const v of ['inicio', 'clientes', 'pedido', 'cobranza', 'cierre', 'traspasos']) {
    await page.evaluate(h => { location.hash = '#' + h; }, v);
    await page.waitForTimeout(500);
    await page.evaluate(AXE);
    const r = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical').map(x => x.id)));
    graves.push(...r.map(id => v + ': ' + id));
  }
  expect(graves).toEqual([]);
});

/* sin internet recién cuando la app terminó de guardarse (waitForFunction no espera funciones async) */
const guardada = page => expect.poll(() => page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match('index.html'))), { timeout: 20000 }).toBe(true);
test('funciona sin internet después de la primera apertura', async ({ page, context }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  await expect.poll(() => page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active); }), { timeout: 20000 }).toBe(true);
  await page.reload(); await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  /* esperar a que el service worker controle la página y tenga la app guardada (como un teléfono real tras la 1ª apertura) */
  await guardada(page);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo, null, { timeout: 15000 });
  await expect(page.getByLabel('Usuario')).toBeVisible();
  await context.setOffline(false);
});

test('conteo: el historial no monta la fecha con el monto', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { const DB = RutaApp._test.db(); const P = DB.productos[0]; DB.uiGrande = true;
    DB.conteos = [{ id: 'k2', fecha: '2026-12-13T21:05:00Z', vendedorId: DB.actual, lineas: [{ sku: P.sku, desc: P.desc, sistema: 0, contado: 720, dif: 720, vu: 1908, valor: 1373760 }], noContados: [] }]; RutaApp._test.guardar(); });
  await page.evaluate(() => { location.hash = '#merma'; });
  await page.getByRole('button', { name: 'Conteo de stock' }).first().click();
  await page.getByRole('button', { name: 'Historial' }).first().click();
  const fila = page.locator('.ct-h-l button').first();
  const [a, b] = await Promise.all([fila.locator('div').first().locator('b').boundingBox(), fila.locator('.r b').boundingBox()]);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x);
});

test('lista para Android: manifest con accesos directos, capturas e íconos que existen', async ({ page, request }) => {
  const m = await (await request.get('/manifest.webmanifest')).json();
  expect(m.shortcuts.length).toBeGreaterThanOrEqual(4);
  expect(m.screenshots.some(s => s.form_factor === 'narrow') && m.screenshots.some(s => s.form_factor === 'wide')).toBe(true);
  for (const f of [...m.icons.map(i => i.src), ...m.screenshots.map(s => s.src)]) expect((await request.get('/' + f)).status(), f).toBe(200);
  await entrar(page);
  await page.goto('/index.html#cobranza');
  await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  await expect(page.locator('#view h1').first()).toContainText('Cobranza');
});

test('administrador: «Efectividad y corte por ruta» se puede ocultar y queda oculta', async ({ page }) => {
  await entrar(page, 'admin', '1234');
  await page.evaluate(() => { location.hash = '#dashboard'; });
  const sec = page.locator('details[data-k="bono-rutas"]');
  if (!(await sec.count())) test.skip(true, 'sin rutas en los datos de ejemplo');
  await expect(sec).toHaveAttribute('open', '');
  await sec.locator('summary').click();
  await expect(sec).not.toHaveAttribute('open', '');
  await page.reload(); await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#dashboard'; });
  await expect(page.locator('details[data-k="bono-rutas"]')).not.toHaveAttribute('open', '');
});

test('cierre: al rendir el efectivo, la caja queda en $0 para el día siguiente', async ({ page, context }) => {
  await context.grantPermissions([], {});
  await entrar(page);
  await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#jornada'; });
  await page.getByText('Abrir jornada').last().click();
  for (const n of ['Abrir', 'Confirmar', 'Aceptar', 'Sí']) { const b = page.getByRole('button', { name: n, exact: true }); if (await b.count()) await b.first().click(); }
  await page.evaluate(() => { const DB = RutaApp._test.db(); const otro = DB.vendedores.find(v => v.id !== DB.actual);
    DB.caja.push({ id: 'prueba-ent', fecha: new Date(Date.now() - 864e5).toISOString(), vendedorId: otro.id, tipo: 'traspaso', destinoId: DB.actual, monto: 12000, numero: '', nota: 'saldo de ayer' });
    DB.caja.push({ id: 'prueba-hoy', fecha: new Date().toISOString(), vendedorId: otro.id, tipo: 'traspaso', destinoId: DB.actual, monto: 5000, numero: '', nota: 'hoy' }); RutaApp._test.guardar(); });
  const antes = await page.evaluate(() => RutaApp._test.saldo());
  await page.evaluate(() => { location.hash = '#cierre'; });
  await expect(page.getByText('Saldo que venía de días anteriores')).toBeVisible();
  await page.locator('#cierre-efectivo').fill(String(antes));
  await expect(page.getByRole('button', { name: 'Lo rindo hoy' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Confirmar cierre de jornada' }).click();
  await page.waitForFunction(() => !RutaApp._test.db().jornadas?.some?.(j => !j.fin) || true);
  await expect.poll(() => page.evaluate(() => RutaApp._test.saldo()), { timeout: 15000 }).toBe(0);
});

test('venta perdida: el título va primero y «Llegó lo que pidieron» se puede abrir', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { location.hash = '#perdidas'; });
  const h1 = page.locator('#view h1').first();
  await expect(h1).toHaveText('Venta perdida');
  const lg = page.locator('details[data-k="llego"]');
  if (await lg.count()) { const [a, b] = await Promise.all([h1.boundingBox(), lg.boundingBox()]); expect(a.y).toBeLessThan(b.y); }
});

test('catálogo: la otra opción, QR de WhatsApp, sigue funcionando', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { location.hash = '#catalogo'; });
  await page.locator('#cat-wa').fill('+56 9 1234 5678'); await page.locator('#cat-wa').blur();
  await expect(page.getByRole('button', { name: 'Descargar archivo para la web' })).toBeEnabled();
  await page.locator('.cw-wa summary').click();
  const b = page.getByRole('button', { name: 'Mostrar QR de WhatsApp' });
  await expect(b).toBeEnabled();
  await b.click();
  await expect(page.locator('#qx svg').first()).toBeVisible();
  await expect(page.locator('#qx')).toContainText('Escanea y pide el catálogo');
});

test('catálogo web: descarga index.html, QR fijo apunta a /catalogo/ y el catálogo funciona publicado', async ({ page, context }) => {
  await entrar(page);
  await page.evaluate(() => { location.hash = '#catalogo'; });
  await page.locator('#cat-wa').fill('+56 9 1234 5678'); await page.locator('#cat-wa').blur();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar archivo para la web' }).click()]);
  expect(dl.suggestedFilename()).toBe('index.html');
  const html = await (await import('node:fs')).promises.readFile(await dl.path(), 'utf8');
  expect(html).toContain('id="datos"');
  await page.getByRole('button', { name: 'Mostrar QR', exact: true }).click();
  await expect(page.locator('#qx')).toContainText('Escanea y mira el catálogo');
  // simula el catálogo publicado en la dirección fija
  await context.route('**/catalogo/', r => r.fulfill({ contentType: 'text/html', body: html }));
  const c = await context.newPage(); await c.goto('/catalogo/');
  await expect(c.locator('.card').first()).toBeVisible();
  await expect(c.locator('#q')).toBeVisible();
});

test('catálogo para clientes: las secciones 1, 2 y 3 se pueden ocultar y quedan ocultas', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { location.hash = '#catalogo'; });
  for (const k of ['cat-1', 'cat-2', 'cat-3']) {
    const d = page.locator(`details[data-k="${k}"]`);
    await expect(d).toHaveAttribute('open', '');
    await d.locator(':scope > summary').click();
    await expect(d).not.toHaveAttribute('open', '');
  }
  await page.reload(); await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#catalogo'; });
  await expect(page.locator('details[data-k="cat-2"]')).not.toHaveAttribute('open', '');
  await expect(page.locator('details[data-k="cat-2"] .cs-r')).toContainText('producto');
});

test('nube: crear cuenta respalda solo, y se puede restaurar el respaldo', async ({ page, context }) => {
  const store = {}; let subidas = 0;
  await context.route('https://oefyzfggniaqpxyftbyh.supabase.co/**', async r => {
    const u = new URL(r.request().url()), m = r.request().method(), p = u.pathname;
    const tok = { access_token: 'at', refresh_token: 'rt', expires_in: 3600, user: { id: 'u1', email: 'v@x.cl' } };
    if (p === '/auth/v1/signup' || p === '/auth/v1/token') return r.fulfill({ json: tok });
    if (p === '/storage/v1/object/list/respaldos') return r.fulfill({ json: Object.keys(store).map(k => ({ name: k.split('/')[1], updated_at: new Date().toISOString(), metadata: { size: store[k].length } })) });
    if (p.startsWith('/storage/v1/object/authenticated/respaldos/')) return r.fulfill({ body: store[p.replace('/storage/v1/object/authenticated/respaldos/', '')], contentType: 'application/json' });
    if (m === 'POST' && p.startsWith('/storage/v1/object/respaldos/')) { expect(r.request().headers()['authorization']).toBe('Bearer at'); store[p.replace('/storage/v1/object/respaldos/', '')] = r.request().postData(); subidas++; return r.fulfill({ json: { Key: p } }); }
    if (m === 'DELETE') return r.fulfill({ json: [] });
    return r.fulfill({ status: 404, json: {} });
  });
  await entrar(page, 'admin', '1234');
  await page.evaluate(() => { location.hash = '#perfil'; });
  await expect(page.getByText('Buscando copias automáticas')).toHaveCount(0);
  await page.locator('#nb-mail').fill('v@x.cl'); await page.locator('#nb-clave').fill('clave-segura-1');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.locator('.nb-st')).toContainText('Último respaldo', { timeout: 10000 });
  expect(subidas).toBe(1);
  const k = Object.keys(store)[0]; expect(k).toMatch(/^u1\/\d{4}-\d{2}-\d{2}_C89-[a-z0-9]{6}\.json$/);
  const nCli = await page.evaluate(() => RutaApp._test.db().clientes.length);
  expect(JSON.parse(store[k]).clientes.length).toBe(nCli);
  // se pierde un cliente y se recupera desde la nube
  await page.evaluate(() => { const D = RutaApp._test.db(); D.clientes.pop(); RutaApp._test.guardar(); });
  await page.locator('.nb-lista > summary').click();
  await page.getByRole('button', { name: 'Restaurar', exact: true }).first().click();
  await page.locator('#modal').getByRole('button', { name: 'Restaurar' }).click();
  await expect.poll(() => page.evaluate(() => RutaApp._test.db().clientes.length)).toBe(nCli);
});

test('catálogo web: publicar con un toque en GitHub y aviso cuando cambia el stock', async ({ page, context }) => {
  const llamadas = []; let subido = null;
  await context.route('https://api.github.com/**', async r => {
    const u = new URL(r.request().url()), m = r.request().method(), p = u.pathname.replace('/repos/valdiviaanibal-sys/Rumbo', '');
    llamadas.push(m + ' ' + p);
    expect(r.request().headers()['authorization']).toBe('Bearer github_pat_PRUEBA1234567890abcdefXYZ');
    if (p === '' || p === '/') return r.fulfill({ json: { default_branch: 'main', permissions: { push: true } } });
    if (p === '/git/ref/heads/main') return r.fulfill({ json: { object: { sha: 'c0' } } });
    if (p === '/git/commits/c0') return r.fulfill({ json: { tree: { sha: 't0' } } });
    if (p === '/git/blobs') { subido = Buffer.from(JSON.parse(r.request().postData()).content, 'base64').toString('utf8'); return r.fulfill({ json: { sha: 'b1' } }); }
    if (p === '/git/trees') { expect(JSON.parse(r.request().postData()).tree[0].path).toBe('src/static/catalogo/index.html'); return r.fulfill({ json: { sha: 't1' } }); }
    if (p === '/git/commits') return r.fulfill({ json: { sha: 'c1' } });
    if (p === '/git/refs/heads/main') { expect(JSON.parse(r.request().postData()).sha).toBe('c1'); return r.fulfill({ json: {} }); }
    return r.fulfill({ status: 404, json: {} });
  });
  await entrar(page);
  await page.evaluate(() => { location.hash = '#catalogo'; });
  await page.locator('#cat-wa').fill('+56 9 1234 5678'); await page.locator('#cat-wa').blur();
  await expect(page.getByRole('button', { name: 'Descargar archivo para la web' })).toBeEnabled();
  await page.locator('#gh-token').fill('github_pat_PRUEBA1234567890abcdefXYZ');
  await page.getByRole('button', { name: 'Guardar clave' }).click();
  await expect(page.getByText('Clave guardada')).toBeVisible();
  await page.getByRole('button', { name: 'Publicar catálogo' }).click();
  await expect(page.getByText('Catálogo publicado. En 1 a 3 minutos')).toBeVisible();
  expect(subido).toContain('id="datos"');
  expect(llamadas).toContain('PATCH /git/refs/heads/main');
  await expect(page.getByText('Al día con tu stock y precios')).toBeVisible();
  // se agota un producto → aviso
  await page.evaluate(() => { const D = RutaApp._test.db(), st = D.stock[D.actual] = D.stock[D.actual] || {};
    const p = D.productos.find(x => x.precio > 0 && (st[x.sku] || {}).fisico > 0); st[p.sku] = { ...(st[p.sku] || {}), fisico: 0, transito: 0 }; RutaApp._test.guardar(); });
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.getByText('Tu catálogo web está desactualizado')).toBeVisible();
  await page.evaluate(() => { location.hash = '#catalogo'; });
  await expect(page.locator('.cw-av')).toContainText('se agotó');
});

test('check list: sin el de la semana la ruta queda bloqueada; al hacerlo se puede abrir', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { location.hash = '#jornada'; });
  await expect(page.getByText('Ruta bloqueada').first()).toBeVisible();
  await page.evaluate(() => { location.hash = '#pedido'; });
  await expect(page.getByText('Ruta bloqueada').first()).toBeVisible();
  expect(await page.evaluate(() => (RutaApp._test.db().jornadas || []).filter(j => !j.fin).length)).toBe(0);
  await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#jornada'; });
  await expect(page.getByText('Ruta bloqueada')).toHaveCount(0);
  await page.getByText('Abrir jornada').last().click();
  await expect(page.getByText('Ruta bloqueada')).toHaveCount(0);
});

test('mi stock: «En tránsito para entrega» se puede plegar y los vencimientos se pueden editar', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { const D = RutaApp._test.db(), p = D.productos.find(x => x.precio > 0);
    D.abast.push({ id:'abx', fecha:new Date().toISOString(), envio:new Date().toISOString(), vendedorId:D.actual, estado:'enviado', lineas:[{ sku:p.sku, cant:4, modo:'display' }], recibido:{} });
    (D.venc ||= []).push({ id:'vx1', vid:D.actual, sku:p.sku, fecha:'2027-01-20', cant:12, creado:new Date().toISOString() });
    RutaApp._test.guardar(); location.hash = '#stock'; });
  const tr = page.locator('details[data-pl="transito"]');
  await expect(tr).toHaveAttribute('open', '');
  await expect(tr).toContainText('Confirmar recepción');
  await tr.locator(':scope > summary').click();
  await expect(tr).not.toHaveAttribute('open', '');
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#stock'; });
  await expect(page.locator('details[data-pl="transito"]')).not.toHaveAttribute('open', '');
  // editar vencimiento
  const vc = page.locator('details#venc'); if (!(await vc.getAttribute('open') !== null)) await vc.locator(':scope > summary').click();
  await page.locator('[data-a="venc-ed"][data-id="vx1"]').click();
  await page.locator('#ve-fecha').fill('2027-02-10'); await page.locator('#ve-cant').fill('30'); await page.locator('#ve-nota').fill('pallet 3');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  const v = await page.evaluate(() => RutaApp._test.db().venc.find(x => x.id === 'vx1'));
  expect(v.fecha).toBe('2027-02-10'); expect(v.cant).toBe(30); expect(v.nota).toBe('pallet 3');
  await expect(page.locator('details#venc')).toContainText('pallet 3');
});

test('vencimientos: al editar, sus solicitudes de oferta se actualizan y quedan para reenviar', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { const D = RutaApp._test.db(), p = D.productos.find(x => x.precio > 0), q = D.productos.filter(x => x.precio > 0)[1];
    (D.venc ||= []).push({ id:'v1', vid:D.actual, sku:p.sku, fecha:'2027-01-20', cant:12, creado:new Date().toISOString() },
                         { id:'v2', vid:D.actual, sku:q.sku, fecha:'2027-01-25', cant:8, creado:new Date().toISOString() });
    (D.solOfertas ||= []).push(
      { id:'s1', nro:'SO-C89-0001', fecha:new Date().toISOString(), vid:D.actual, vencId:'v1', sku:p.sku, desc:p.desc, uds:12, vence:'2027-01-20', precio:p.precio, sugerido:0, nota:'', estado:'pendiente', envio:{ wa:new Date().toISOString() } },
      { id:'s2', nro:'SO-C89-0002', fecha:new Date().toISOString(), vid:D.actual, sku:q.sku, desc:q.desc, uds:8, vence:'2027-01-25', precio:q.precio, sugerido:0, nota:'', estado:'pendiente' });
    RutaApp._test.guardar(); location.hash = '#stock'; });
  const vc = page.locator('details#venc'); if (await vc.getAttribute('open') === null) await vc.locator(':scope > summary').click();
  for (const [id, f, c] of [['v1', '2027-02-10', '30'], ['v2', '2027-03-01', '5']]) {
    await page.locator(`[data-a="venc-ed"][data-id="${id}"]`).click();
    await page.locator('#ve-fecha').fill(f); await page.locator('#ve-cant').fill(c);
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
  }
  const S = await page.evaluate(() => RutaApp._test.db().solOfertas.filter(s => s.id === 's1' || s.id === 's2'));
  const s1 = S.find(s => s.id === 's1'), s2 = S.find(s => s.id === 's2');
  expect([s1.vence, s1.uds, s1.reenviar, s1.venceAntes]).toEqual(['2027-02-10', 30, true, '2027-01-20']);
  expect([s2.vence, s2.uds, s2.vencId]).toEqual(['2027-03-01', 5, 'v2']);
  expect(s2.reenviar).toBeFalsy();
  await page.evaluate(() => document.querySelectorAll('#view details').forEach(d => d.open = true));
  await expect(page.getByText('Actualizada · reenviar').first()).toBeVisible();
});

test('vencimientos: al vender parte del lote, la solicitud de oferta baja sola (sin editar)', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { const D = RutaApp._test.db(), p = D.productos.find(x => x.precio > 0);
    (D.venc ||= []).push({ id:'vl', vid:D.actual, sku:p.sku, fecha:'2027-01-20', cant:20, creado:new Date().toISOString() });
    (D.solOfertas ||= []).push({ id:'sl', nro:'SO-C89-0009', fecha:new Date().toISOString(), vid:D.actual, sku:p.sku, desc:p.desc, uds:20, vence:'2027-01-20', precio:p.precio, sugerido:0, nota:'', estado:'pendiente', envio:{ wa:new Date().toISOString(), correo:new Date().toISOString() } });
    RutaApp._test.guardar(); });
  // vende 15 del lote (como lo hace el pedido: FEFO) → quedan 5 en el lote y 5 en la solicitud
  await page.evaluate(() => { const D = RutaApp._test.db(); RutaApp._test.vencConsumir(D.venc.find(x => x.id === 'vl').sku, 15, 'pz'); RutaApp._test.guardar(); });
  let s = await page.evaluate(() => RutaApp._test.db().solOfertas.find(x => x.id === 'sl'));
  expect([s.uds, s.udsAntes, s.reenviar, s.vencId]).toEqual([5, 20, true, 'vl']);
  // vende el resto → lote vendido
  await page.evaluate(() => { const D = RutaApp._test.db(); RutaApp._test.vencConsumir(D.venc.find(x => x.id === 'vl').sku, 5, 'pz2'); RutaApp._test.guardar(); });
  s = await page.evaluate(() => RutaApp._test.db().solOfertas.find(x => x.id === 'sl'));
  expect([s.uds, s.loteVendido]).toEqual([0, true]);
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#stock'; });
  await page.evaluate(() => document.querySelectorAll('#view details').forEach(d => d.open = true));
  await expect(page.getByText('Lote vendido · ya no se necesita').first()).toBeVisible();
});

test('vencimientos: al abrir la app se corrigen solicitudes que quedaron con más unidades que el lote', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { const D = RutaApp._test.db(), p = D.productos.find(x => x.precio > 0);
    (D.venc ||= []).push({ id:'vb', vid:D.actual, sku:p.sku, fecha:'2026-12-15', cant:5, vendidas:15, creado:new Date().toISOString() });
    (D.solOfertas ||= []).push({ id:'sb', nro:'SO-C89-0005', fecha:new Date().toISOString(), vid:D.actual, sku:p.sku, desc:p.desc, uds:20, vence:'2026-12-15', precio:p.precio, sugerido:0, nota:'', estado:'pendiente' });
    RutaApp._test.guardar(); });
  await page.reload(); await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  const s = await page.evaluate(() => RutaApp._test.db().solOfertas.find(x => x.id === 'sb'));
  expect([s.uds, s.udsAntes]).toEqual([5, 20]);
});

test('vencimientos: con fecha de elaboración calcula la vida útil y avisa solo cuándo pedir oferta', async ({ page }) => {
  await entrar(page);
  const f = d => { const x = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Punta_Arenas' })); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }; /* fecha de Chile, igual que la app */
  await page.evaluate(() => { location.hash = '#stock'; });
  const vc = page.locator('details#venc'); if (await vc.getAttribute('open') === null) await vc.locator(':scope > summary').click();
  const add = page.locator('[data-a="venc-add"]'); if (await add.count()) await add.click();
  const sku = await page.evaluate(() => RutaApp._test.db().productos.find(x => x.precio > 0).sku);
  await page.locator('#vc-prod').fill(sku);
  await page.locator('#vc-elab').fill(f(-80));          // 80 días desde elaboración
  await page.locator('#vc-fecha').fill(f(20));          // vida útil 100 días, quedan 20 → 20 %
  await page.locator('#vc-cant').fill('24');
  await page.getByRole('button', { name: 'Agregar vencimiento' }).click();
  const x = await page.evaluate(() => RutaApp._test.db().venc.slice(-1)[0]);
  expect([x.elab, x.cant]).toEqual([f(-80), 24]);
  await expect(page.locator('.vu').first()).toContainText('20%');
  await expect(page.getByText('Pide oferta ya').first()).toBeVisible();
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.getByText('necesita oferta: le queda poca vida útil')).toBeVisible();
  // pide la oferta → el aviso desaparece y la solicitud lleva la elaboración
  await page.evaluate(() => { location.hash = '#stock'; });
  const vc2 = page.locator('details#venc'); if (await vc2.getAttribute('open') === null) await vc2.locator(':scope > summary').click();
  await page.locator(`[data-a="sol-abrir"][data-id="${x.id}"]`).click();
  await page.locator('#f-sol button[type="submit"]').click();
  const s = await page.evaluate(id => RutaApp._test.db().solOfertas.find(o => o.vencId === id), x.id);
  expect(s.elab).toBe(f(-80));
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.getByText('necesita oferta: le queda poca vida útil')).toHaveCount(0);
});

test('productos y precios: cualquier producto puede registrar vencimiento y elaboración', async ({ page }) => {
  await entrar(page, 'admin', '1234');
  const f = d => { const x = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Punta_Arenas' })); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }; /* fecha de Chile, igual que la app */
  await page.evaluate(() => { location.hash = '#productos'; });
  const sku = await page.locator('[data-a="prod-venc"]').nth(5).getAttribute('data-sku');
  await page.locator(`[data-a="prod-venc"][data-sku="${sku}"]`).click();
  await page.locator('#pv-elab').fill(f(-30)); await page.locator('#pv-fecha').fill(f(60)); await page.locator('#pv-cant').fill('18');
  await page.getByRole('button', { name: 'Guardar vencimiento' }).click();
  const x = await page.evaluate(s => RutaApp._test.db().venc.filter(v => v.sku === s).slice(-1)[0], sku);
  expect([x.elab, x.fecha, x.cant]).toEqual([f(-30), f(60), 18]);
  await expect(page.locator(`tr:has([data-sku="${sku}"]) .pv-tag`).first()).toContainText('vence');
});

/* llena todo el Check List (radios, listas, textos) salvo odómetro, patente y mantención */
async function llenarCk(page, { pat, km, mant }) {
  await page.evaluate(({ pat, km, mant }) => {
    const f = document.getElementById('f-ck'), grupos = new Set();
    f.querySelectorAll('input[type=radio]').forEach(r => { if (!grupos.has(r.name)) { grupos.add(r.name); r.checked = true; } });
    f.querySelectorAll('select').forEach(s => { if (!s.value && s.options.length > 1) s.selectedIndex = 1; });
    f.querySelectorAll('.q').forEach(q => { const l = (q.querySelector('.lbl') || {}).textContent || '', i = q.querySelector('input[type=text], textarea');
      if (!i || i.id === 'ck-km-motivo') return;
      if (/patente/i.test(l)) i.value = pat; else if (/mantenci/i.test(l)) i.value = mant; else if (/od[oó]metro|kilometraje/i.test(l)) i.value = km; else if (!i.value) i.value = 'Prueba';
      i.dispatchEvent(new Event('input', { bubbles: true })); });
  }, { pat, km, mant });
}
test('check list: el odómetro por patente no se repite ni baja, el salto pide motivo y la flota avisa la mantención', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { const D = RutaApp._test.db(), hace = new Date(Date.now() - 7 * 864e5).toISOString();
    D.ck.historial.unshift({ id:'ck0', fecha:hace, vendedorId:D.actual, respuestas:[{ id:'1688697648', titulo:'Patente (AAAA00)', valor:'ab-1234' }, { id:'1960008022', titulo:'Odómetro (KM)', valor:'10.000' }, { id:'282096457', titulo:'Próxima mantención (KM)', valor:'12000' }] });
    RutaApp._test.guardar(); location.hash = '#checklist'; });
  const n0 = await page.evaluate(() => RutaApp._test.db().ck.historial.length);
  const enviar = () => page.locator('#f-ck button[type=submit]').click();
  await llenarCk(page, { pat:'AB1234', km:'10000', mant:'12000' });
  await expect(page.locator('#ck-km-info')).toContainText('Es el mismo kilometraje');
  await enviar(); expect(await page.evaluate(() => RutaApp._test.db().ck.historial.length)).toBe(n0);
  await llenarCk(page, { pat:'AB1234', km:'9000', mant:'12000' });
  await expect(page.locator('#ck-km-info')).toContainText('menor que el último');
  await enviar(); expect(await page.evaluate(() => RutaApp._test.db().ck.historial.length)).toBe(n0);
  await llenarCk(page, { pat:'AB1234', km:'25000', mant:'12000' });
  await expect(page.locator('#ck-km-info')).toContainText('más de lo normal');
  await enviar(); expect(await page.evaluate(() => RutaApp._test.db().ck.historial.length)).toBe(n0);
  await page.locator('#ck-km-motivo').fill('Viaje a Puerto Natales');
  await enviar();
  await expect.poll(() => page.evaluate(() => RutaApp._test.db().ck.historial.length)).toBe(n0 + 1);
  const h = await page.evaluate(() => RutaApp._test.db().ck.historial[0]);
  expect([h.patNorm, h.kmMotivo]).toEqual(['AB1234', 'Viaje a Puerto Natales']);
  expect(h.respuestas.find(r => /observaci/i.test(r.titulo)).valor).toContain('Salto de odómetro: Viaje a Puerto Natales');
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#checklist'; });
  await expect(page.locator('.fl-c').first()).toContainText('AB1234');
  await expect(page.locator('.fl-c').first()).toContainText('Mantención atrasada');
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.getByText('Camión AB1234: mantención atrasada')).toBeVisible();
});

test('flota: el administrador corrige una lectura equivocada y queda registrado', async ({ page }) => {
  await entrar(page, 'admin', '1234');
  await page.evaluate(() => { const D = RutaApp._test.db(), v = D.vendedores.find(x => x.ruta) || D.vendedores[0];
    D.ck.historial.unshift({ id:'ckx', fecha:new Date(Date.now() - 2 * 864e5).toISOString(), vendedorId:v.id, respuestas:[{ id:'1688697648', titulo:'Patente (AAAA00)', valor:'CD5678' }, { id:'1960008022', titulo:'Odómetro (KM)', valor:'1000000' }] });
    RutaApp._test.guardar(); location.hash = '#checklist'; });
  await page.locator('[data-a="fl-ver"][data-k="CD5678"]').click();
  await page.locator('[data-a="fl-corr"][data-id="ckx"]').click();
  await page.locator('#fl-km').fill('100000'); await page.locator('#fl-mot').fill('Se escribió un cero de más');
  await page.getByRole('button', { name: 'Guardar corrección' }).click();
  const c = await page.evaluate(() => RutaApp._test.db().ck.historial.find(x => x.id === 'ckx').kmCorr);
  expect([c.km, c.motivo]).toEqual([100000, 'Se escribió un cero de más']);
  await expect(page.locator('.fl-corr').first()).toContainText('Se escribió un cero de más');
});

test('editar pedido: si el precio se corrigió después, avisa y permite usar el precio de hoy', async ({ page }) => {
  await entrar(page, 'admin', '1234');
  await checklistHecho(page);
  const sku = await page.evaluate(() => { const D = RutaApp._test.db(), c = D.clientes[0], P = D.productos.filter(x => x.precio > 0).slice(0, 2);
    const its = P.map((p, i) => ({ sku:p.sku, desc:p.desc, cant:2, modo:'unidad', disp:p.disp || 1, precio: i ? p.precio : 99999 }));
    const tot = its.reduce((a, l) => a + l.cant * l.precio, 0);
    D.pedidos.push({ id:'pedx', nro:10, seq:10, fecha:new Date().toISOString(), vendedorId:D.actual, clienteId:c.id, items:its, neto:Math.round(tot / 1.19), iva:tot - Math.round(tot / 1.19), total:tot, pago:'efectivo', doc:'boleta', pagado:true, pagoInfo:{ recibido:tot } });
    D.productos.find(x => x.sku === P[0].sku).precio = 1500;   // corregido en Productos y precios
    RutaApp._test.guardar(); return P[0].sku; });
  await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<button id="zz" data-a="ped-editar" data-id="pedx">x</button>'); });
  await page.click('#zz');
  await expect(page.locator('.pr-hoy')).toContainText('1 producto tiene otro precio hoy');
  await page.locator(`[data-a="ped-precio-hoy"][data-sku="${sku}"]`).click();
  await expect(page.locator('.pr-hoy')).toHaveCount(0);
  await page.locator('[data-a="paso"][data-n="3"]').first().click();
  await page.locator('[data-a="confirmar-pedido"]').first().click();
  await expect.poll(() => page.evaluate(s => RutaApp._test.db().pedidos.find(x => x.id === 'pedx').items.find(l => l.sku === s).precio, sku)).toBe(1500);
});

test('íconos: cada pantalla de «Más» tiene su propio ícono y la interfaz no muestra emojis', async ({ page }) => {
  await entrar(page);
  await page.evaluate(()=>{ location.hash='#mas'; });
  await expect(page.locator('.mas-it').first()).toBeVisible();
  const clases = await page.locator('.mas-ic svg').evaluateAll(l => l.map(s => [...s.classList].find(c => c.startsWith('ri-') && c!=='ri-in')));
  expect(clases.length).toBeGreaterThan(10);
  expect(new Set(clases).size).toBe(clases.length);
  await page.evaluate(()=>{ document.querySelector('#view').insertAdjacentHTML('beforeend','<h3 id="zz">📍 Ubicación ✅</h3>'); });
  await expect(page.locator('#zz svg.ri-in')).toHaveCount(2);
  await expect(page.locator('#zz')).toHaveText(/Ubicación/);
  expect(await page.locator('#zz').innerText()).not.toMatch(/📍|✅/u);
});

test('reparto: con entregas pendientes el ícono muestra el reloj activo y la cantidad de paradas', async ({ page }) => {
  await entrar(page);
  await page.evaluate(()=>{ const D=RutaApp._test.db(); D.pedidos.slice(0,2).forEach(p=>{ p.vendedorId=D.actual; p.entrega={estado:'pendiente',fecha:new Date().toISOString().slice(0,10)}; }); RutaApp._test.guardar(); location.hash='#mas'; });
  const t = page.locator('.mas-it[href="#reparto"]');
  await expect(t).toHaveClass(/viva/);
  await expect(t.locator('svg.ri-reparto')).toHaveCount(1);
  await expect(t.locator('.mas-n')).toHaveText(/^[1-9]/);
});

test('dominio propio: el catálogo en rumbo.avaldiviai.cl publica en el repositorio Rumbo', async ({ page }) => {
  await entrar(page);
  const d = await page.evaluate(() => RutaApp._test.ghDestino('https://rumbo.avaldiviai.cl/catalogo/'));
  expect(d).toEqual({ owner:'valdiviaanibal-sys', repo:'Rumbo', path:'src/static/catalogo/index.html' });
  expect(await page.evaluate(() => RutaApp._test.ghDestino('https://otro.cl/catalogo/'))).toBeNull();
});

test('cierre: el saldo de días anteriores ya rendido se deja en $0 sin tocar lo de hoy', async ({ page }) => {
  await entrar(page);
  await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#jornada'; });
  await page.getByText('Abrir jornada').last().click();
  for (const n of ['Abrir', 'Confirmar', 'Aceptar', 'Sí']) { const b = page.getByRole('button', { name: n, exact: true }); if (await b.count()) await b.first().click(); }
  await page.evaluate(() => { const DB = RutaApp._test.db(); const otro = DB.vendedores.find(v => v.id !== DB.actual);
    DB.caja.push({ id: 'viejo', fecha: new Date(Date.now() - 5*864e5).toISOString(), vendedorId: otro.id, tipo: 'traspaso', destinoId: DB.actual, monto: 2749017, numero: '', nota: 'histórico' });
    DB.caja.push({ id: 'hoy', fecha: new Date().toISOString(), vendedorId: otro.id, tipo: 'traspaso', destinoId: DB.actual, monto: 3000, numero: '', nota: 'hoy' }); RutaApp._test.guardar(); });
  const antes = await page.evaluate(() => RutaApp._test.saldo());
  await page.evaluate(() => { location.hash = '#cierre'; });
  await page.getByRole('button', { name: 'Ya lo rendí · dejar en $0' }).click();
  await page.locator('#modal-si').click();
  await expect.poll(() => page.evaluate(() => RutaApp._test.saldo())).toBe(antes - (antes - 3000 - (antes - 2749017 - 3000)));
  await expect(page.getByText('Saldo que venía de días anteriores')).toHaveCount(0);
});

test('traspaso: Enviar por WhatsApp arma un comprobante en imagen con detalle y QR', async ({ page }) => {
  await entrar(page);
  const r = await page.evaluate(async () => {
    const DB = RutaApp._test.db(); const otro = DB.vendedores.find(v => v.id !== DB.actual); const yo = DB.vendedores.find(v => v.id === DB.actual);
    const t = { id: 'trimg', nro: 'C89-000123', fecha: new Date().toISOString(), origenId: yo.id, destinoId: otro.id, origen: { nombre: yo.nombre, ruta: yo.ruta || 'C89' }, destino: { nombre: otro.nombre, ruta: otro.ruta || 'C88' }, estado: 'enviado', motivo: 'Reposición de stock',
      items: [{ sku: '1001', desc: 'Papas fritas corte americano 180 g', uds: 12, precio: 1290 }, { sku: '1002', desc: 'Pepinillos dill 450 g', uds: 5, precio: 2190 }] };
    DB.traspasos = (DB.traspasos || []).concat([t]); RutaApp._test.guardar();
    const { cv, url } = await RutaApp._test.trImagen(t); const txt = await RutaApp._test.trTextoCorto(t);
    return { w: cv.width, h: cv.height, url, txt, png: cv.toDataURL('image/png').length };
  });
  expect(r.w).toBe(1080); expect(r.h).toBeGreaterThan(1500); expect(r.png).toBeGreaterThan(20000);
  expect(r.url).toMatch(/#q=Z/);
  expect(r.txt).toContain('Cargar en Rumbo'); expect(r.txt).not.toContain('Cargar con un toque');
  await page.evaluate(() => { location.hash = '#traspasos'; });
  await page.getByRole('button', { name: 'Historial', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enviar por WhatsApp' }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar imagen' }).first()).toBeVisible();
});

test('catálogo web: carga la versión de la nube y, si falla, la copia guardada', async ({ page, context }) => {
  let modo = 'ok';
  await context.route('https://oefyzfggniaqpxyftbyh.supabase.co/storage/v1/object/public/catalogos/**', r =>
    modo === 'ok' ? r.fulfill({ status: 200, contentType: 'text/plain', body: '<!DOCTYPE html><html><head><title>Nube</title></head><body><h1 id="nube">Precios de hoy</h1></body></html>' }) : r.fulfill({ status: 404, body: '{}' }));
  await page.goto('/catalogo/');
  await expect(page.locator('#nube')).toHaveText('Precios de hoy');
  modo = 'falla';
  await page.goto('/catalogo/');
  await expect(page).toHaveURL(/respaldo\.html/);
  await expect(page).toHaveTitle(/Catálogo/);
});

test('catálogo: con cuenta de nube se publica sin clave de GitHub', async ({ page, context }) => {
  let subido = null;
  await context.route('https://oefyzfggniaqpxyftbyh.supabase.co/**', async r => {
    const u = r.request().url();
    if (u.includes('/rest/v1/catalogo_publico?select=slug')) return r.fulfill({ status: 200, contentType: 'application/json', body: '[{"slug":"avaldivia"}]' });
    if (u.includes('/storage/v1/object/catalogos/avaldivia/catalogo.txt')) { subido = r.request().postData(); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"catalogos/avaldivia/catalogo.txt"}' }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await entrar(page);
  await page.evaluate(() => localStorage.setItem('rumbo_nube', JSON.stringify({ email: 'prueba@rumbo.cl', uid: 'u1', at: 'tok', rt: 'r', exp: Date.now() + 3600e3 })));
  await page.evaluate(() => { location.hash = '#catalogo'; });
  await page.locator('#cat-wa').fill('+56 9 1234 5678'); await page.locator('#cat-wa').blur();
  const pub = page.getByRole('button', { name: 'Publicar catálogo' });
  await expect(pub).toBeEnabled();
  await pub.click();
  await expect(page.getByText('Catálogo publicado. Tus clientes ya ven la versión nueva')).toBeVisible();
  expect(subido).toMatch(/^\s*<!DOCTYPE html/i);
  expect(await page.evaluate(() => RutaApp._test.db().catWeb.slug)).toBe('avaldivia');
});

test('catálogo: las ofertas se destacan (chip con cantidad, vitrina y tarjetas de oferta)', async ({ page }) => {
  await entrar(page);
  const html = await page.evaluate(() => {
    const DB = RutaApp._test.db(); const p = DB.productos.find(x => x.precio > 0);
    p.oferta = Math.round(p.precio * 0.7); p.ofertaHasta = new Date(Date.now() + 5*864e5).toISOString().slice(0,10);
    (DB.stock[DB.actual] ||= {})[p.sku] = { fisico: 50 };
    return RutaApp._test.htmlCatalogo({ ...RutaApp._test.catDefaults(), wa: '56912345678', clienteId: null });
  });
  await page.setContent(html);
  await expect(page.locator('.chip.chof .n')).toHaveText(/^[1-9]/);
  await expect(page.locator('.vit')).toBeVisible();
  await expect(page.locator('.card.of').first()).toBeVisible();
  await page.locator('.vc .add').first().click();
  await expect(page.locator('#ver .vb-n')).toHaveText('1');
  await page.locator('.chip.chof').click();
  await expect(page.locator('.vit')).toHaveCount(0);
});

test('catálogo: tocar la foto abre el visor con zoom, agregar y cierre con «atrás»', async ({ page }) => {
  await entrar(page);
  const html = await page.evaluate(() => RutaApp._test.htmlCatalogo({ ...RutaApp._test.catDefaults(), wa: '56912345678', clienteId: null }));
  await page.setContent(html);
  const img = page.locator('#grid > .card .ph img').first();
  if (!(await img.count())) test.skip(true, 'datos de ejemplo sin fotos');
  await img.click();
  await expect(page.locator('#vz')).toBeVisible();
  const vi = page.locator('#vz .vz-st img'); const bb = await vi.boundingBox();
  await page.mouse.dblclick(bb.x + bb.width/2, bb.y + bb.height/2);
  await expect(vi).toHaveAttribute('style', /scale\(2\.5\)/);
  await page.locator('#vz [data-vq="1"]').click();
  await expect(page.locator('#ver .vb-n')).toHaveText('1');
  await page.keyboard.press('Escape');
  await expect(page.locator('#vz')).toHaveCount(0);
});

test('buscar en Mi stock no mueve la pantalla ni pierde el foco', async ({ page }) => {
  await entrar(page); await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#stock'; });
  const inp = page.locator('#stk-q'); await expect(inp).toBeVisible();
  await page.evaluate(() => { const e = document.querySelector('#stk-q'); let y = 0, n = e; while (n) { y += n.offsetTop; n = n.offsetParent; } window.scrollTo(0, y - 140); });
  await inp.focus(); await page.waitForTimeout(700);
  const antes = await inp.evaluate(e => Math.round(e.getBoundingClientRect().top));
  for (const ch of 'pap') { await page.keyboard.type(ch); await page.waitForTimeout(120); expect(await inp.evaluate(e => Math.round(e.getBoundingClientRect().top))).toBe(antes); }
  await expect(inp).toBeFocused(); await expect(inp).toHaveValue('pap');
  await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace');
  expect(await inp.evaluate(e => Math.round(e.getBoundingClientRect().top))).toBe(antes);
});

test('lector de barras: dígito verificador, UPC/EAN equivalentes y ZXing lee un código chico', async ({ page }) => {
  await entrar(page); await checklistHecho(page);
  const r = await page.evaluate(async () => {
    const T = RutaApp._test;
    const ok = [T.gtinOk('7802820005455'), T.gtinOk('7802820005454'), T.gtinOk('036000291452'), T.gtinOk('96385074')];
    const p = T.db().productos[0]; const ean0 = p.ean; p.ean = '0036000291452';
    const mismo = T.prodPorEan('036000291452')?.sku === p.sku; p.ean = ean0;
    /* EAN-13 dibujado a 1,5 px por barra (código de ~140 px de ancho) y algo borroso */
    const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'], G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'], R=['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'], P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
    const c = '7802820005455'; let b = '101'; for (let i=1;i<7;i++) b += (P[+c[0]][i-1]==='L'?L:G)[+c[i]]; b += '01010'; for (let i=7;i<13;i++) b += R[+c[i]]; b += '101';
    const m = 1.5, cv = document.createElement('canvas'); cv.width = 640; cv.height = 240; const x = cv.getContext('2d');
    x.fillStyle = '#ccc'; x.fillRect(0,0,640,240); x.fillStyle = '#fff'; x.fillRect(250,80,b.length*m+40,80); x.fillStyle = '#000';
    [...b].forEach((k,i)=>{ if (k==='1') x.fillRect(270+i*m, 88, m, 64); });
    const c2 = document.createElement('canvas'); c2.width = 640; c2.height = 240; const y = c2.getContext('2d'); y.filter = 'blur(0.5px)'; y.drawImage(cv,0,0);
    const res = await T.zxLeer(y.getImageData(0,0,640,240), true);
    return {ok, mismo, code: res && res.code};
  });
  expect(r.ok).toEqual([true, false, true, true]);
  expect(r.mismo).toBe(true);
  expect(r.code).toBe('7802820005455');
});

test('catálogo: WhatsApp manda solo detalle y cliente (sin enlace ni #RA) y Rumbo lo carga igual', async ({ page, context }) => {
  await entrar(page);
  const html = await page.evaluate(() => RutaApp._test.htmlCatalogo({ ...RutaApp._test.catDefaults(), wa: '56912345678', clienteId: null }));
  const cat = await context.newPage(); let wa = '';
  await cat.route('https://wa.me/**', r => { wa = r.request().url(); r.fulfill({ body: 'ok' }); });
  await cat.setContent(html);
  const cards = cat.locator('#grid > .card'); 
  for (const i of [0, 1, 2]) { await cards.nth(i).locator('button').last().click(); }
  await cards.nth(0).locator('[data-q="1"]').click();
  await cat.locator('#ver').click(); await cat.locator('.cx-go').click();
  await cat.locator('#f-n').fill('Vibemarket'); await cat.locator('#f-r').fill('78.071.616-9'); await cat.locator('#f-d').fill('Hornillas #96');
  await cat.locator('#enviar').click();
  await expect.poll(() => wa).toContain('wa.me');
  const msg = decodeURIComponent(new URL(wa).searchParams.get('text'));
  expect(msg).toContain('*Cliente:* Vibemarket'); expect(msg).toContain('*RUT:* 78.071.616-9'); expect(msg).toContain('*DETALLE*');
  expect(msg).not.toContain('#RA'); expect(msg).not.toMatch(/https?:\/\//); expect(msg).not.toContain('#ra=');
  const r = await page.evaluate(t => RutaApp._test.detalleARa(t), msg);
  expect(r).toMatch(/^#RA:[^~]+\*\d+[du],[^~]+~[A-Za-z0-9_-]+$/);
  expect(r.split('~')[0].split(',').length).toBe(3);
  const ide = JSON.parse(Buffer.from(r.split('~')[1].replace(/-/g,'+').replace(/_/g,'/'), 'base64').toString());
  expect(ide.n).toBe('Vibemarket'); expect(ide.r).toBe('78.071.616-9'); expect(ide.d).toBe('Hornillas #96'); expect(ide.id).toMatch(/^C/);
});

test('catálogo: «Enviar QR» comparte solo la imagen del QR, sin texto, y el QR apunta al dominio oficial', async ({ page, context }) => {
  await entrar(page);
  const html = await page.evaluate(() => RutaApp._test.htmlCatalogo({ ...RutaApp._test.catDefaults(), wa: '56912345678', clienteId: null }));
  expect(html).toContain('https://rumbo.avaldiviai.cl/'); expect(html).not.toContain('valdiviaanibal-sys.github.io/"');
  const cat = await context.newPage();
  await cat.setContent(html);
  await cat.evaluate(() => { window.__sh = null; navigator.canShare = () => true; navigator.share = o => { window.__sh = { files: (o.files||[]).map(f => f.name + ':' + f.type), text: o.text || '', url: o.url || '' }; return Promise.resolve(); }; });
  await cat.locator('#grid > .card').nth(0).locator('button').last().click();
  await cat.locator('#ver').click(); await cat.locator('.cx-go').click();
  await cat.locator('#f-n').fill('Vibemarket'); await cat.locator('#f-r').fill('78.071.616-9'); await cat.locator('#f-d').fill('Hornillas #96');
  await cat.locator('#enviarqr').click();
  await expect.poll(() => cat.evaluate(() => window.__sh)).not.toBeNull();
  const sh = await cat.evaluate(() => window.__sh);
  expect(sh.files).toEqual(['pedido-qr.png:image/png']); expect(sh.text).toBe(''); expect(sh.url).toBe('');
});

test('catálogo: carrito profesional — cantidad escrita, quitar y deshacer, ofertas sugeridas, pasos y datos guardados', async ({ page, context }) => {
  await entrar(page);
  const html = await page.evaluate(() => RutaApp._test.htmlCatalogo({ ...RutaApp._test.catDefaults(), wa: '56912345678', clienteId: null }));
  const cat = await context.newPage(); await cat.route('https://wa.me/**', r => r.fulfill({ body: 'ok' }));
  await cat.route('https://catalogo.prueba/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await cat.goto('https://catalogo.prueba/');
  const cards = cat.locator('#grid > .card');
  await cards.nth(0).locator('button').last().click(); await cards.nth(1).locator('button').last().click();
  await expect(cat.locator('#ver .vb-n')).toHaveText('2');
  await cat.locator('#ver').click();
  await expect(cat.locator('.cx')).toBeVisible(); await expect(cat.locator('.cl')).toHaveCount(2);
  await expect(cat.locator('.cx-st li.on')).toContainText('Pedido');
  /* cantidad escrita a mano */
  const qn = cat.locator('.cl').first().locator('.qn'); await qn.fill('7'); await qn.press('Enter');
  await expect(cat.locator('.cl').first().locator('.qn')).toHaveValue('7');
  /* quitar y deshacer */
  await cat.locator('.cl').nth(1).locator('.cl-x').click();
  await expect(cat.locator('.cl')).toHaveCount(1); await expect(cat.locator('.cx-undo')).toBeVisible();
  await cat.locator('[data-cx="deshacer"]').click(); await expect(cat.locator('.cl')).toHaveCount(2);
  /* ofertas sugeridas (si hay) */
  const sg = cat.locator('[data-sa]'); if (await sg.count()) { await sg.first().click(); await expect(cat.locator('.cl')).toHaveCount(3); }
  /* paso 2, datos y regreso */
  await cat.locator('.cx-go').click(); await expect(cat.locator('.cx-st li.on')).toContainText('Entrega');
  await cat.locator('#f-n').fill('Vibemarket'); await cat.locator('#f-r').fill('78.071.616-9'); await cat.locator('#f-d').fill('Hornillas #96');
  await cat.locator('#enviar').click(); await cat.waitForURL(/wa\.me/);
  await cat.goto('https://catalogo.prueba/');
  await cat.locator('#ver').click(); await cat.locator('.cx-go').click();
  await expect(cat.locator('.cx-dg')).toContainText('Vibemarket'); await expect(cat.locator('#cx-datos')).toBeHidden();
  /* atrás del teléfono cierra el carrito */
  await cat.goBack().catch(()=>{}); await cat.evaluate(() => history.back()); await expect(cat.locator('#sheet')).toBeHidden();
});

test('facturas pagadas: aviso al completar el pago, sello, bandeja en Inicio y bloqueo de cobro doble', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page); await checklistHecho(page);
  await page.evaluate(() => {
    const D = RutaApp._test.db(), c = D.clientes.find(x => x.ruta === RutaApp._test.db().vendedores.find(v=>v.id===D.actual).ruta) || D.clientes[0];
    const f = new Date(Date.now() - 10*864e5).toISOString();
    D.pedidos.push({ id: 'fp1', nro: 9901, fecha: f, vendedorId: D.actual, clienteId: c.id, items: [], neto: 84034, iva: 15966, total: 100000, pago: 'credito', doc: 'factura', pagado: false });
    RutaApp._test.guardar();
  });
  await page.evaluate(() => { location.hash = '#documentos'; });
  await page.locator('tr', { hasText: 'C89-009901' }).locator('[data-a="doc-ver"]').click();
  await page.locator('[data-a="cobrar"][data-id="fp1"]').first().click();
  await expect(page.locator('#panel')).toBeVisible();
  const rec = page.locator('#cb-recibido, #panel input[data-monto="cbr"]'); if (await rec.count()) await rec.first().fill('100000');
  await page.locator('#cb-ok').click();
  await expect(page.locator('.fp-av')).toBeVisible();
  await expect(page.locator('.fp-av h2')).toContainText('Pago completo');
  await expect(page.locator('.fp-deuda')).toBeVisible();
  await expect(page.locator('.fp-av .fp-wa-nota a')).toHaveAttribute('href', /wa\.me\/.*text=.*PAGADA/);
  /* 2.175: el botón comparte el PDF con franja PAGADA + el mensaje */
  await page.evaluate(() => { window.__sh = null; navigator.canShare = () => true; navigator.share = async d => { window.__sh = { n: d.files.length, nom: d.files[0].name, tipo: d.files[0].type, pdf: await d.files[0].text(), txt: d.text }; }; });
  await page.locator('.fp-av [data-a="fp-wa-pdf"]').click();
  await expect.poll(() => page.evaluate(() => window.__sh && window.__sh.n)).toBe(1);
  const sh = await page.evaluate(() => window.__sh);
  expect(sh.tipo).toBe('application/pdf'); expect(sh.nom).toMatch(/_PAGADA\.pdf$/);
  expect(sh.pdf).toContain('(PAGADA)'); expect(sh.pdf).toContain('Pago recibido el');
  expect(sh.txt).toContain('adjunto el comprobante'); expect(sh.txt).toContain('*PAGADA*');
  expect(await page.evaluate(() => !!RutaApp._test.db().pedidos.find(p => p.id === 'fp1').fpEnviado)).toBe(true);
  await page.locator('.fp-av [data-a="panel-cerrar"]').click();
  await expect(page.locator('.fp-card')).toBeVisible();
  await expect(page.locator('.fp-card [data-a="fp-wa-pdf"]').first()).toContainText('comprobante PAGADO');
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#documentos'; });
  /* sello y filtro en Documentos */
  await expect(page.locator('.fp-sello.sm').first()).toBeVisible();
  await page.locator('[data-a="doc-pag"]').click();
  await expect(page.locator('#doc-lista tbody tr')).toHaveCount(1);
  /* intentar cobrarla otra vez */
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'cobrar'; b.dataset.id = 'fp1'; document.body.appendChild(b); b.click(); });
  await expect(page.locator('.fp-ya h2')).toContainText('ya está pagada');
  await page.locator('.fp-ya [data-a="panel-cerrar"]').click();
  /* bandeja en Inicio */
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.locator('.fp-in')).toBeVisible(); await expect(page.locator('.fp-nv')).toContainText('1 nueva');
  await page.locator('[data-a="fp-visto"]').click(); await expect(page.locator('.fp-nv')).toHaveCount(0);
  await page.locator('.fp-in [data-a="fp-ver"]').first().click();
  await expect(page.locator('.fp-card')).toBeVisible();
  expect(e).toEqual([]);
});

test('traspasos: historial por día plegable, filas minimizadas, filtros y meses', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page); await checklistHecho(page);
  await page.evaluate(() => {
    const D = RutaApp._test.db(), yo = D.vendedores.find(v => v.id === D.actual), otro = D.vendedores.find(v => v.id !== D.actual && v.ruta);
    const p = D.productos[0], mk = (id, dias, sale, estado) => ({ id, nro: 'TR-' + id, fecha: new Date(Date.now() - dias*864e5).toISOString(),
      origenId: sale ? yo.id : otro.id, destinoId: sale ? otro.id : yo.id, origen: { nombre: sale ? yo.nombre : otro.nombre, ruta: sale ? yo.ruta : otro.ruta },
      destino: { nombre: sale ? otro.nombre : yo.nombre, ruta: sale ? otro.ruta : yo.ruta }, items: [{ sku: p.sku, desc: p.desc, uds: 12, precio: 1000 }], estado, motivo: 'Préstamo' });
    D.traspasos = [mk('h1', 0, true, 'recibido'), mk('h2', 0, false, 'recibido'), mk('a1', 1, true, 'recibido'), mk('a2', 1, true, 'anulado'), mk('d3', 3, false, 'recibido'), mk('m1', 45, true, 'recibido')];
    RutaApp._test.guardar();
  });
  await page.evaluate(() => { location.hash = '#traspasos'; });
  await page.locator('[data-a="tr-tab"][data-v="historial"]').click();
  await page.locator('[data-a="trh-per"][data-v="30"]').click();
  const dias = page.locator('.trh-ls > details.trd');
  await expect(dias).toHaveCount(3);
  await expect(dias.nth(0)).toHaveAttribute('open', ''); await expect(dias.nth(1)).not.toHaveAttribute('open', '');
  await expect(dias.nth(0).locator('.trmini')).toHaveCount(2);
  await expect(dias.nth(1).locator('.trd-o')).toContainText('1 anulado');
  /* expandir y minimizar una fila */
  await dias.nth(0).locator('.trmini-b').first().click();
  await expect(page.locator('.trx-min')).toHaveCount(1);
  await page.locator('.trx-min').click(); await expect(page.locator('.trx-min')).toHaveCount(0);
  /* abrir un día queda guardado */
  await dias.nth(1).locator('summary').click(); await expect(dias.nth(1)).toHaveAttribute('open', '');
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#traspasos'; });
  await page.locator('[data-a="tr-tab"][data-v="historial"]').click();
  await expect(page.locator('.trh-ls > details.trd').nth(1)).toHaveAttribute('open', '');
  /* contraer todo */
  await page.locator('[data-a="trh-todo"][data-v="0"]').click();
  await expect(page.locator('.trh-ls > details.trd[open]')).toHaveCount(0);
  /* filtro enviados y período todo con mes agrupado */
  await page.locator('[data-a="trh-f"][data-v="sal"]').click();
  await page.locator('[data-a="trh-per"][data-v="todo"]').click();
  await expect(page.locator('details.trmes')).toHaveCount(1);
  await expect(page.locator('.trmini')).toHaveCount(4);
  /* búsqueda */
  await page.locator('#trh-q').fill('TR-m1');
  await expect(page.locator('.trmini')).toHaveCount(1);
  await expect(page.locator('#trh-q')).toBeFocused();
  expect(e).toEqual([]);
});

test('precio por display y unitario en documentos + asistente para corregir display x1', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  const r = await page.evaluate(() => {
    const T = RutaApp._test, D = T.db(), c = D.clientes[0];
    D.productos.push({ sku: '990023', desc: 'Tic Tac Diversion Frutas 12 Uds. 16 G', disp: 1, precio: 6248, oferta: 5188, ofertaHasta: '2099-12-31', env: 'caja', venta: 'ambos', cat: 'Ferrero' });
    D.productos.push({ sku: '900002', desc: 'Galletas surtidas 200 g', disp: 12, precio: 500, env: 'display', venta: 'ambos' });
    (D.stock[D.actual] ||= {})['990023'] = { fisico: 10, transito: 0 };
    c.precios = Object.assign(c.precios || {}, { '990023': 6000 });
    D.pedidos.push({ id: 'pd1', nro: 9950, fecha: new Date().toISOString(), vendedorId: D.actual, clienteId: c.id, doc: 'factura', pago: 'efectivo', pagado: true,
      items: [{ sku: '990023', desc: 'Tic Tac Diversion Frutas 12 Uds. 16 G', cant: 3, modo: 'display', disp: 1, precio: 3526, precioLista: 6248 },
              { sku: '900002', desc: 'Galletas surtidas 200 g', cant: 2, modo: 'display', disp: 12, precio: 500 }], neto: 0, iva: 0, total: 22578 });
    T.guardar();
    return { tic: T.preciosLinea(D.pedidos.at(-1).items[0]), gal: T.preciosLinea(D.pedidos.at(-1).items[1]), txt: T.textoTicket(D.pedidos.at(-1)) };
  });
  expect(r.tic).toMatchObject({ disp: 12, pDisp: 3526, inferido: true }); expect(Math.round(r.tic.pUnit)).toBe(294);
  expect(r.gal).toMatchObject({ disp: 12, pDisp: 6000, pUnit: 500, inferido: false });
  expect(r.txt).toContain('Valor unitario: $294'); expect(r.txt).toMatch(/x12: \$3\.526/); expect(r.txt).toContain('Valor unitario: $500');
  /* asistente en Productos */
  await page.evaluate(() => { location.hash = '#productos'; });
  await page.locator('[data-a="dc-abrir"]').first().click();
  const it = page.locator('.dc-it', { hasText: 'Tic Tac' });
  await expect(it).toContainText('$521 c/u'); await expect(it).toContainText('quedará en');
  await it.locator('[data-a="dc-aplicar"]').click();
  const p = await page.evaluate(() => { const D = RutaApp._test.db(); const p = D.productos.find(x => x.sku === '990023'); return { disp: p.disp, precio: p.precio, oferta: p.oferta, st: D.stock[D.actual]['990023'].fisico, esp: D.clientes[0].precios['990023'] }; });
  expect(p).toEqual({ disp: 12, precio: 521, oferta: 432, st: 120, esp: 500 });
  await expect(page.locator('.dc-it', { hasText: 'Tic Tac' })).toHaveCount(0);
  expect(e).toEqual([]);
});

test('corrección de traspasos por el administrador: ruta, producto, diferencias, negativo y anular', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  const ids = await page.evaluate(() => {
    const T = RutaApp._test, D = T.db(), V = D.vendedores.filter(v => v.ruta && v.activo !== false);
    const [a, b, c] = V, P = D.productos.slice(0, 2).map(p => p.sku);
    const set = (vid, sku, n) => { (D.stock[vid] ||= {})[sku] = { fisico: n, transito: 0 }; };
    [a, b, c].forEach(v => P.forEach(s => set(v.id, s, 100)));
    /* lo que ya hizo el traspaso: a → b, 12 un de P0 (recibido) */
    D.stock[a.id][P[0]].fisico = 88; D.stock[b.id][P[0]].fisico = 112;
    const mk = (id, extra) => Object.assign({ id, nro: 'TR-' + id, fecha: new Date().toISOString(), origenId: a.id, origen: { nombre: a.nombre, ruta: a.ruta }, destinoId: b.id, destino: { nombre: b.nombre, ruta: b.ruta },
      items: [{ sku: P[0], desc: D.productos[0].desc, uds: 12, precio: 1000 }], estado: 'recibido', motivo: 'Préstamo' }, extra);
    D.traspasos = [mk('t1'), mk('t2', { recibido: { [P[0]]: 8 }, dif: 1 })];
    T.guardar();
    return { a: a.id, b: b.id, c: c.id, P };
  });
  const st = () => page.evaluate(({ a, b, c, P }) => { const D = RutaApp._test.db(), f = (v, s) => D.stock[v][s].fisico; return [f(a, P[0]), f(b, P[0]), f(c, P[0]), f(a, P[1]), f(b, P[1]), f(c, P[1])]; }, ids);
  const abrir = async id => { await page.evaluate(() => { location.hash = '#traspasos'; }); await page.locator('[data-a="tr-tab"][data-v="historial"]').click();
    await page.evaluate(i => { const b = document.createElement('button'); b.dataset.a = 'trc-abrir'; b.dataset.id = i; document.body.appendChild(b); b.click(); b.remove(); }, id);
    await expect(page.locator('.trc')).toBeVisible(); };
  /* 1. ruta equivocada: el destino real era c */
  await abrir('t1');
  await page.locator('#trc-d').selectOption(ids.c);
  await expect(page.locator('.trc-imp li')).toHaveCount(2);
  await expect(page.locator('[data-a="trc-ok"]')).toBeEnabled();
  await page.locator('[data-a="trc-ok"]').click();
  await expect(page.locator('.trc')).toBeVisible(); /* falta el motivo */
  await page.locator('[data-a="trc-mot"][data-v="Ruta equivocada"]').click();
  await page.locator('[data-a="trc-ok"]').click();
  await expect(page.locator('.fp-av h2')).toContainText('Traspaso corregido');
  await expect(page.locator('.fp-av a.btn.wa')).toHaveCount(2);
  expect(await st()).toEqual([88, 100, 112, 100, 100, 100]);
  await page.locator('.fp-av [data-a="panel-cerrar"]').click();
  /* 2. producto equivocado: era P1, no P0 */
  await abrir('t1');
  await page.locator('[data-a="trc-cambiar"][data-i="0"]').click();
  await page.locator('#trc-q').fill(ids.P[1]);
  await page.locator(`[data-a="trc-pick"][data-sku="${ids.P[1]}"]`).click();
  await page.locator('[data-a="trc-mot"][data-v="Producto equivocado"]').click();
  await page.locator('[data-a="trc-ok"]').click();
  await expect(page.locator('.fp-av h2')).toContainText('Traspaso corregido');
  expect(await st()).toEqual([100, 100, 100, 88, 100, 112]);
  await page.locator('.fp-av [data-a="panel-cerrar"]').click();
  /* historial de correcciones */
  const reg = await page.evaluate(() => RutaApp._test.db().traspasos.find(t => t.id === 't1').correcciones.map(r => r.motivo));
  expect(reg).toEqual(['Ruta equivocada', 'Producto equivocado']);
  /* 3. recepción con diferencias: dejar 8 no mueve nada; 10 suma 2 más al destino */
  await abrir('t2');
  await expect(page.locator('.trc-it input').first()).toHaveValue('8');
  await expect(page.locator('[data-a="trc-ok"]')).toBeDisabled();
  await page.locator('[data-a="trc-mas"][data-i="0"]').click(); await page.locator('[data-a="trc-mas"][data-i="0"]').click();
  await expect(page.locator('.trc-imp li')).toHaveCount(2);
  /* 4. negativo: pedir 150 deja al origen bajo cero */
  await page.locator('.trc-it input').first().fill('150'); await page.locator('.trc-it input').first().press('Tab');
  await expect(page.locator('.trc-err')).toBeVisible(); await expect(page.locator('[data-a="trc-ok"]')).toBeDisabled();
  await page.locator('.trc-it input').first().fill('10'); await page.locator('.trc-it input').first().press('Tab');
  await page.locator('[data-a="trc-mot"][data-v="Cantidad equivocada"]').click();
  await page.locator('[data-a="trc-ok"]').click(); await page.locator('.fp-av [data-a="panel-cerrar"]').click();
  expect(await st()).toEqual([98, 102, 100, 88, 100, 112]);
  /* 5. anular t2: devuelve los 10 */
  await abrir('t2');
  await page.locator('[data-a="trc-anular"]').click();
  await page.locator('[data-a="trc-mot"][data-v="Traspaso duplicado"]').click();
  await page.locator('[data-a="trc-ok"]').click();
  await page.locator('#modal').getByRole('button', { name: 'Anular' }).click();
  await expect(page.locator('.fp-av h2')).toContainText('Traspaso anulado');
  expect(await st()).toEqual([108, 92, 100, 88, 100, 112]);
  expect(await page.evaluate(() => RutaApp._test.db().traspasos.find(t => t.id === 't2').estado)).toBe('anulado');
  expect(e).toEqual([]);
});

test('impresora: diagnóstico y alternativas cuando no hay Bluetooth directo (Samsung Internet)', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'rumbo_bienvenida', value: '1' }] }] }, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36', viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  const id = await page.evaluate(() => RutaApp._test.db().pedidos.slice().sort((a, b) => b.fecha.localeCompare(a.fecha))[0].id);
  await page.evaluate(i => { location.hash = '#documentos'; }, id);
  await page.locator('[data-a="doc-ver"]').first().click();
  await expect(page.locator('a.btn.primary[data-a="imp-via"]')).toHaveText('Imprimir con RawBT');
  await expect(page.locator('[data-a="doc-imprimir"]')).toHaveCount(0);
  await page.locator('[data-a="imp-diag-doc"]').click();
  await expect(page.locator('.impalt')).toBeVisible();
  await expect(page.locator('.impd li.mal')).toContainText(['El navegador no tiene Bluetooth web']);
  await expect(page.locator('.impd')).toContainText('Samsung Internet');
  await expect(page.locator('.impalt a[href^="intent:base64,"]')).toHaveCount(1);
  await page.locator('.impalt [data-a="panel-cerrar"]').click();
  /* en Perfil también */
  await page.evaluate(() => { location.hash = '#perfil'; });
  await expect.poll(() => page.evaluate(() => document.querySelector('main .impd, #app .impd, .impd')?.textContent || '')).toContain('El navegador no tiene Bluetooth web');
  expect(e).toEqual([]);
  await ctx.close();
});

test('impresora: si el Bluetooth falla en Chrome se ofrecen RawBT y el teléfono', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  await page.evaluate(() => { if (navigator.bluetooth){ navigator.bluetooth.requestDevice = () => Promise.reject(Object.assign(new Error('Bluetooth adapter not available.'), { name: 'NotFoundError' })); navigator.bluetooth.getDevices = () => Promise.resolve([]); } });
  await page.evaluate(() => { location.hash = '#documentos'; });
  await page.locator('[data-a="doc-ver"]').first().click();
  const b = page.locator('[data-a="doc-imprimir"]');
  if (await b.count()){
    await b.click();
    await expect(page.locator('.impalt')).toBeVisible();
    await expect(page.locator('.impalt h2')).toContainText('No salió por Bluetooth');
    await expect(page.locator('.impalt [data-a="imp-via-sis"]')).toBeVisible();
  }
  expect(e).toEqual([]);
});

test('impresora: la lista se abre durante el toque y el bloqueo de Chrome se explica con la solución', async ({ page }) => {
  await page.addInitScript(() => { window.__act = []; const bt = { requestDevice: () => { window.__act.push(navigator.userActivation ? navigator.userActivation.isActive : true); return Promise.reject(Object.assign(new Error('User denied the browser permission to scan for Bluetooth devices.'), { name: 'NotFoundError' })); }, getDevices: () => Promise.resolve([]), getAvailability: () => Promise.resolve(true) };
    Object.defineProperty(Navigator.prototype, 'bluetooth', { get: () => bt, configurable: true }); });
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#perfil'; });
  await page.locator('[data-a="imp-conectar"]').click();
  await expect(page.locator('.impalt h2')).toContainText('bloqueado el Bluetooth');
  await expect(page.locator('.impfix')).toContainText('Restablecer permisos');
  await expect(page.locator('.impalt')).toContainText('User denied');
  expect(await page.evaluate(() => window.__act)).toEqual([true]);
  /* documento: la lista también se pide durante el toque */
  await page.locator('.impalt [data-a="panel-cerrar"]').click();
  await page.evaluate(() => { location.hash = '#documentos'; });
  await page.locator('[data-a="doc-ver"]').first().click();
  await page.locator('[data-a="doc-imprimir"]').click();
  await expect(page.locator('.impalt')).toBeVisible();
  expect(await page.evaluate(() => window.__act)).toEqual([true, true]);
  expect(e).toEqual([]);
});

test('impresora: impresión completa con impresora Bluetooth simulada (elegir, conectar, enviar)', async ({ page }) => {
  await page.addInitScript(() => { window.__bytes = 0; window.__act = [];
    const car = { uuid: '00002af1-0000-1000-8000-00805f9b34fb', service: { uuid: '000018f0-0000-1000-8000-00805f9b34fb' }, properties: { writeWithoutResponse: true, write: true }, writeValueWithoutResponse: d => { window.__bytes += d.byteLength; return Promise.resolve(); }, writeValue: d => { window.__bytes += d.byteLength; return Promise.resolve(); } };
    const srv = { getPrimaryServices: () => Promise.resolve([{ uuid: car.service.uuid, getCharacteristics: () => Promise.resolve([car]) }]) };
    const dev = { name: 'PPT305BT', addEventListener(){}, gatt: { connected: false, connect(){ this.connected = true; return Promise.resolve(srv); }, disconnect(){ this.connected = false; } } };
    const bt = { requestDevice: () => { window.__act.push(navigator.userActivation ? navigator.userActivation.isActive : true); return Promise.resolve(dev); }, getDevices: () => Promise.resolve([]), getAvailability: () => Promise.resolve(true) };
    Object.defineProperty(Navigator.prototype, 'bluetooth', { get: () => bt, configurable: true }); });
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  await page.evaluate(() => { location.hash = '#documentos'; });
  await page.locator('[data-a="doc-ver"]').first().click();
  await page.locator('[data-a="doc-imprimir"]').click();
  await expect.poll(() => page.evaluate(() => window.__bytes)).toBeGreaterThan(200);
  expect(await page.evaluate(() => window.__act)).toEqual([true]);
  expect(await page.evaluate(() => RutaApp._test.db().impresora.nombre)).toBe('PPT305BT');
  /* segunda impresión: ya conectada, no vuelve a pedir la lista */
  const antes = await page.evaluate(() => window.__bytes);
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#documentos'; });
  await page.locator('[data-a="doc-ver"]').first().click();
  await page.locator('[data-a="doc-imprimir"]').click();
  await expect.poll(() => page.evaluate(() => window.__bytes)).toBeGreaterThan(antes + 200);
  expect(await page.evaluate(() => window.__act.length)).toBe(1);
  expect(e).toEqual([]);
});

test('mercadería por entregar: entrega parcial (camión y faltante), reserva, alarmas, abastecimiento, entrega y anulación', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  const S = await page.evaluate(() => {
    const T = RutaApp._test, D = T.db(), c = D.clientes[0], vid = D.actual;
    D.productos.push({ sku: 'BAU1', desc: 'Pan Bauducco Tradicional 400 g', disp: 1, precio: 1990, env: 'display', venta: 'ambos' });
    D.productos.push({ sku: 'BAU2', desc: 'Pan Bauducco Integral 400 g', disp: 1, precio: 2190, env: 'display', venta: 'ambos' });
    (D.stock[vid] ||= {}).BAU1 = { fisico: 20 - 10, transito: 0 };   /* había 20, se vendieron 10 */
    D.stock[vid].BAU2 = { fisico: 10 - 10, transito: 0 };           /* había 10, se vendieron 10 */
    const mk = (id, sku, desc, precio) => ({ id, nro: id==='pb1'?9971:9972, fecha: new Date().toISOString(), vendedorId: vid, clienteId: c.id, doc: 'factura', pago: 'efectivo', pagado: true,
      items: [{ sku, desc, cant: 10, modo: 'unidad', disp: 1, precio }], total: 10*precio, entrega: { estado: 'entregado', fecha: new Date().toISOString(), por: vid } });
    D.pedidos.push(mk('pb1', 'BAU1', 'Pan Bauducco Tradicional 400 g', 1990), mk('pb2', 'BAU2', 'Pan Bauducco Integral 400 g', 2190));
    T.guardar(); return { vid, cid: c.id };
  });
  const st = sku => page.evaluate(([v, s]) => RutaApp._test.db().stock[v][s].fisico, [S.vid, sku]);
  const venta = sku => page.evaluate(s => RutaApp._test.stkVenta(s).fisico, sku);
  const abrirDoc = async nro => { await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#documentos'; });
    await page.locator('tr', { hasText: '0' + nro }).locator('[data-a="doc-ver"]').click(); };
  /* A. 5 apartadas en el camión */
  await abrirDoc(9971);
  await page.locator('[data-a="pte-abrir"][data-sku="BAU1"]').click();
  await page.locator('#pte-ent').fill('5'); await page.locator('#pte-ent').press('Tab');
  await expect(page.locator('.pte-falta')).toContainText('5');
  await page.locator('input[name="pte-mot"][value="camion"]').check();
  await page.locator('[data-a="pte-guardar"]').click();
  await expect(page.locator('.pte-st')).toContainText('Entregadas 5 de 10');
  expect(await st('BAU1')).toBe(15);           /* las 5 siguen en el camión */
  expect(await venta('BAU1')).toBe(10);        /* pero solo 10 se pueden vender */
  await expect(page.locator('.pte-doc [data-a="pte-wa"]')).toBeVisible();
  /* edición bloqueada */
  expect(await page.evaluate(() => { const p = RutaApp._test.db().pedidos.find(x => x.id === 'pb1'); return p.pte.BAU1.u; })).toBe(5);
  /* B. 5 no había */
  await abrirDoc(9972);
  await page.locator('[data-a="pte-abrir"][data-sku="BAU2"]').click();
  await page.locator('#pte-ent').fill('5'); await page.locator('#pte-ent').press('Tab');
  await page.locator('[data-a="pte-guardar"]').click();
  expect(await st('BAU2')).toBe(0); expect(await venta('BAU2')).toBe(-5);
  /* alarma en Inicio */
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.locator('.pte-card h2')).toContainText('Mercadería por entregar');
  await expect(page.locator('.pte-card')).toContainText('Debes 10 un');
  await expect(page.locator('.pte-card [data-a="pte-entregar"][data-sku="BAU2"]')).toBeDisabled();
  /* aviso al abrir un pedido para ese cliente */
  await page.evaluate(cid => { const b = document.createElement('button'); b.dataset.a = 'ped-cli'; b.dataset.id = cid; document.body.appendChild(b); }, S.cid);
  /* Abastecimiento: falta para cumplir */
  await page.evaluate(() => { location.hash = '#abastecimiento'; });
  await expect(page.locator('.pte-card.alarma')).toContainText('faltan 5 un');
  await page.locator('[data-a="pte-abast"]').click();
  expect(await page.evaluate(v => { const b = RutaApp._test.db().abast.find(a => a.vendedorId === v && a.estado === 'borrador'); return b.lineas.find(l => l.sku === 'BAU2')?.cant; }, S.vid)).toBe(5);
  /* llega stock y se entrega */
  await page.evaluate(v => { RutaApp._test.db().stock[v].BAU2.fisico = 12; RutaApp._test.guardar(); }, S.vid);
  await page.evaluate(() => { location.hash = '#inicio'; });
  await page.locator('.pte-card [data-a="pte-entregar"][data-sku="BAU2"]').click();
  expect(await st('BAU2')).toBe(7);
  await page.locator('.pte-card [data-a="pte-entregar"][data-sku="BAU1"]').click();
  expect(await st('BAU1')).toBe(10); expect(await venta('BAU1')).toBe(10);
  await expect(page.locator('.pte-card')).toHaveCount(0);
  expect(await page.evaluate(() => RutaApp._test.db().pedidos.filter(p => p.id === 'pb1' || p.id === 'pb2').map(p => p.entrega.estado))).toEqual(['entregado', 'entregado']);
  expect(e).toEqual([]);
});

test('mercadería por entregar: anular un pedido con unidades apartadas deja el stock exacto', async ({ page }) => {
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  const vid = await page.evaluate(() => { const T = RutaApp._test, D = T.db(), c = D.clientes[0], vid = D.actual;
    D.productos.push({ sku: 'BAU3', desc: 'Pan Bauducco Chocolate', disp: 1, precio: 2000, env: 'display', venta: 'ambos' });
    (D.stock[vid] ||= {}).BAU3 = { fisico: 10, transito: 0 };
    D.pedidos.push({ id: 'pb3', nro: 9973, fecha: new Date().toISOString(), vendedorId: vid, clienteId: c.id, doc: 'factura', pago: 'efectivo', pagado: true, items: [{ sku: 'BAU3', desc: 'Pan Bauducco Chocolate', cant: 10, modo: 'unidad', disp: 1, precio: 2000 }], total: 20000 });
    T.guardar(); return vid; });
  await page.evaluate(() => { location.hash = '#documentos'; });
  await page.locator('tr', { hasText: '09973' }).locator('[data-a="doc-ver"]').click();
  await page.locator('[data-a="pte-abrir"][data-sku="BAU3"]').click();
  await page.locator('#pte-ent').fill('4'); await page.locator('#pte-ent').press('Tab');
  await page.locator('input[name="pte-mot"][value="camion"]').check();
  await page.locator('[data-a="pte-guardar"]').click();
  expect(await page.evaluate(v => RutaApp._test.db().stock[v].BAU3.fisico, vid)).toBe(16);
  await page.locator('[data-a="ped-anular"]').first().click();
  await page.locator('[data-a="ped-anular-ok"]').click();
  await expect.poll(() => page.evaluate(v => RutaApp._test.db().stock[v].BAU3.fisico, vid)).toBe(20);
});

test('encargos por WhatsApp: no es venta hasta facturar, alarma el día de ruta y se entrega facturando', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234'); await checklistHecho(page);
  const S = await page.evaluate(() => { const T = RutaApp._test, D = T.db(), vid = D.actual, c = D.clientes[0];
    const dow = new Date().getDay() || 7, man = dow % 7 + 1;
    c.dias = [man]; c.rut = c.rut || '76.123.456-0';
    D.productos.push({ sku: 'ENC1', desc: 'Galleta Encargo 120 g', disp: 1, precio: 1000, env: 'display', venta: 'ambos' });
    (D.stock[vid] ||= {}).ENC1 = { fisico: 20, transito: 0 };
    D.jornadas.push({ id: 'jenc', vendedorId: vid, inicio: new Date().toISOString() });
    const h = new Date(), k = h.getFullYear()+'-'+String(h.getMonth()+1).padStart(2,'0')+'-'+String(h.getDate()).padStart(2,'0');
    T.guardar(); return { vid, cid: c.id, nom: c.nombre, ped: D.pedidos.length, dow, vis: JSON.stringify((D.visitas[k] || {})[c.id] || null) }; });
  /* 1. tomar el pedido por WhatsApp como encargo */
  await page.evaluate(cid => { location.hash = '#pedido'; document.body.insertAdjacentHTML('beforeend', `<button id="zz" data-a="elegir-cliente" data-id="${cid}">x</button>`); }, S.cid);
  await page.click('#zz');
  await page.evaluate(() => { document.querySelector('#zz').remove(); document.querySelector('#buscar').value = 'ENC1'; document.querySelector('#buscar').dispatchEvent(new Event('input', { bubbles: true })); });
  const mas = page.locator('button[aria-label^="Agregar uno"]').first();
  await mas.click(); await mas.click(); await mas.click();
  await page.locator('[data-a="paso"][data-n="3"]').first().click();
  await page.locator('[data-a="ped-dist"][data-k="1"]').click();
  await page.locator('[data-a="enc-modo"][data-k="1"]').click();
  await expect(page.locator('#enc-para')).toHaveValue(/\d{4}-\d{2}-\d{2}/);
  await page.locator('#enc-nota').fill('Dejar en bodega');
  await page.locator('[data-a="confirmar-pedido"]').click();
  /* no es venta: sin pedido, sin stock descontado, sin visita */
  const r1 = await page.evaluate(([v, cid]) => { const D = RutaApp._test.db(); const h = new Date(); const k = h.getFullYear()+'-'+String(h.getMonth()+1).padStart(2,'0')+'-'+String(h.getDate()).padStart(2,'0');
    return { n: D.pedidos.length, st: D.stock[v].ENC1.fisico, enc: D.encargos.map(x => [x.estado, x.total, x.nota, x.items[0].cant]), vis: JSON.stringify((D.visitas[k] || {})[cid] || null) }; }, [S.vid, S.cid]);
  expect(r1).toEqual({ n: S.ped, st: 20, enc: [['pendiente', 3000, 'Dejar en bodega', 3]], vis: S.vis });
  await expect(page.locator('.enc-card')).toContainText('Ninguno para hoy');
  await expect(page.locator('.enc-card')).not.toHaveClass(/alarma/);
  /* 2. llega su día de ruta: alarma */
  await page.evaluate(([cid, dow]) => { const D = RutaApp._test.db(); D.clientes.find(c => c.id === cid).dias.push(dow); RutaApp._test.guardar(); location.hash = '#clientes'; location.hash = '#inicio'; }, [S.cid, S.dow]);
  await expect(page.locator('.enc-card.alarma')).toContainText('Hoy toca entregar 1 encargo');
  await expect(page.locator('.tarea', { hasText: 'encargo' })).toBeVisible();
  await page.evaluate(() => { location.hash = '#clientes'; });
  await expect(page.locator('.tag', { hasText: 'Encargo' }).first()).toContainText('entregar hoy');
  /* 3. entregar y facturar */
  await page.evaluate(() => { location.hash = '#inicio'; });
  await page.locator('.enc-card [data-a="enc-entregar"]').first().click();
  await expect(page.locator('.notice', { hasText: 'Entregando el encargo' })).toBeVisible();
  await expect(page.locator('[data-a="doc"][data-k="factura"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-a="pk-todos"]').first().click();
  await page.locator('[data-a="confirmar-pedido"]').click();
  const r2 = await page.evaluate(v => { const D = RutaApp._test.db(), p = D.pedidos[D.pedidos.length - 1], en = D.encargos[0];
    return { n: D.pedidos.length, total: p.total, doc: p.doc, st: D.stock[v].ENC1.fisico, est: en.estado, link: en.pedidoId === p.id, hoy: new Date(p.fecha).toDateString() === new Date().toDateString() }; }, S.vid);
  expect(r2).toEqual({ n: S.ped + 1, total: 3000, doc: 'factura', st: 17, est: 'entregado', link: true, hoy: true });
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.locator('.enc-card')).toHaveCount(0);
  expect(e).toEqual([]);
});

test('auditoría 2.171: check list con respuestas en formato antiguo no falla', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'C89', 'C89');
  await page.evaluate(() => { const D = RutaApp._test.db(); D.ck = D.ck || {}; D.ck.historial = [{ vendedorId: D.actual, fecha: new Date().toISOString(), respuestas: { a: { id: 'x', valor: 'Malo' } } }]; RutaApp._test.guardar(); location.hash = '#checklist'; });
  await expect(page.locator('main')).toBeVisible();
  await page.waitForTimeout(400);
  expect(e).toEqual([]);
});

test('menú lateral en teléfono: abre, navega, busca y se cierra con «atrás»', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page);
  const menu = page.locator('#side'), abrir = page.getByRole('button', { name: 'Abrir menú' });
  await expect(menu).toBeHidden();
  await abrir.click(); await expect(menu).toBeVisible();
  await page.waitForTimeout(350);
  await page.evaluate(AXE);
  for (const t of ['light', 'dark', 'sol']) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, t); await page.waitForTimeout(250);
    expect(await page.evaluate(() => axe.run('#side', { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.map(x => x.id + ' ' + x.nodes.map(n => n.target).join())))).toEqual([]);
  }
  await page.goBack(); await expect(menu).toBeHidden();
  expect(await page.evaluate(() => document.querySelector('#view').inert)).toBe(false);
  await abrir.click(); await menu.getByRole('button', { name: /Stock y caja/ }).click();
  await menu.getByRole('link', { name: 'Mi stock' }).click();
  await expect(menu).toBeHidden(); expect(new URL(page.url()).hash).toBe('#stock');
  await page.goBack(); await expect(page.locator('#view h1').first()).toContainText(/Buen/);
  await abrir.click(); await page.getByLabel('Buscar pantalla').first().fill('cobr'); await page.keyboard.press('Enter');
  await expect(menu).toBeHidden(); expect(new URL(page.url()).hash).toBe('#cobranza');
  await abrir.click(); await expect(menu.getByText('Administración')).toHaveCount(0);
  await page.mouse.click(400, 500); await expect(menu).toBeHidden();
  expect(e).toEqual([]);
});

test('menú lateral en PC: se contrae, lo recuerda y llega a todas las pantallas', async ({ page }) => {
  const e = sinErrores(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await entrar(page, 'admin', '1234');
  const menu = page.locator('#side');
  const rutas = await menu.locator('a').evaluateAll(l => l.map(a => a.getAttribute('href').slice(1)));
  for (const v of ['dashboard','panel','inicio','jornada','clientes','pedido','abastecimiento','stock','merma','caja','cobranza','perdidas','competencia','catalogo','traspasos','cierre','recorrido','mapa','documentos','checklist','productos','vendedores','perfil','ayuda','bono','qr','reparto','coberturas']) expect(rutas).toContain(v);
  await page.getByRole('button', { name: 'Contraer menú' }).click();
  await page.waitForTimeout(400); expect((await menu.boundingBox()).width).toBeLessThan(90);
  await page.reload(); await expect(page.getByRole('button', { name: 'Expandir menú' })).toBeVisible();
  await menu.getByRole('button', { name: 'Administración' }).click();
  await menu.getByRole('link', { name: 'Vendedores' }).click();
  expect(new URL(page.url()).hash).toBe('#vendedores');
  expect(e).toEqual([]);
});

test('dashboard de cuero: cifras, meta y pendientes cuadran con los datos', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234');
  await page.evaluate(() => { location.hash = '#dashboard'; });
  await page.locator('[data-a="dash-demo"]').click();
  const num = t => Number(t.replace(/[^\d]/g, ''));
  for (const k of ['7', 'hoy', '180', '30']) {
    await page.locator(`.cuero [data-k="${k}"]`).click();
    await expect(page.locator(`.cuero [data-k="${k}"]`)).toHaveAttribute('aria-pressed', 'true');
  }
  const esperado = await page.evaluate(() => {
    const D = RutaApp._test.db(), h = new Date(); h.setHours(0,0,0,0); const n = new Date(), M = new Date(n.getFullYear(), n.getMonth(), 1);
    const ok = D.pedidos.filter(p => !p.anulado && !p.anterior), vs = D.vendedores.filter(v => v.activo !== false && v.ruta && (v.metaMes || v.meta)).map(v => v.id);
    return { v30: ok.filter(p => new Date(p.fecha) >= new Date(h.getTime() - 29*864e5) && new Date(p.fecha) < new Date(h.getTime() + 864e5)).reduce((a,p) => a+p.total, 0),
      mes: ok.filter(p => new Date(p.fecha) >= M && vs.includes(p.vendedorId)).reduce((a,p) => a+p.total, 0) };
  });
  expect(num(await page.locator('.cuero .rod .lat-vo').textContent())).toBe(Math.round(esperado.v30));
  expect(num(await page.locator('.co-r b').first().textContent())).toBe(Math.round(esperado.mes));
  await expect(page.locator('.cuero .g-antes')).toHaveCount(1);
  await expect(page.locator('.ho-p a[href="#cobranza"]').first()).toBeVisible();
  await page.addScriptTag({ content: AXE });
  for (const t of ['light', 'dark', 'sol']) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, t); await page.waitForTimeout(300);
    expect(await page.evaluate(() => axe.run('.dz', { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.filter(x => ['serious','critical'].includes(x.impact)).map(x => x.id + ' ' + x.nodes.map(n => n.target).join())))).toEqual([]);
  }
  for (const w of [320, 412, 820, 1280]) { await page.setViewportSize({ width: w, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); }
  await page.locator('#dash-vend').selectOption({ index: 2 }); await expect(page.locator('.cuero')).toBeVisible();
  expect(e).toEqual([]);
});

test('Mi día y Avance: mismo estilo, meta igual en las tres pestañas, sin desbordes y legibles', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'C89', 'C89');
  const metas = [];
  for (const v of ['inicio', 'dashboard', 'panel']) {
    await page.evaluate(v => { location.hash = '#' + v; }, v);
    await expect(page.locator('.dz .cuero')).toHaveCount(1);
    metas.push(await page.locator('.co-r').textContent());
    if (v === 'dashboard') continue;
    await page.addScriptTag({ content: AXE });
    for (const t of ['light', 'dark', 'sol']) {
      await page.evaluate(t => { document.documentElement.dataset.theme = t; }, t); await page.waitForTimeout(300);
      expect(await page.evaluate(() => axe.run('.dz', { runOnly: ['wcag2a', 'wcag2aa'] }).then(r => r.violations.filter(x => ['serious','critical'].includes(x.impact)).map(x => x.id + ' ' + x.nodes.map(n => n.target).join())))).toEqual([]);
    }
    for (const w of [320, 412, 820, 1280]) { await page.setViewportSize({ width: w, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), v + ' ' + w).toBeLessThanOrEqual(0); }
  }
  expect(new Set(metas).size).toBe(1);
  /* con la jornada abierta, la siguiente visita va junto al panel */
  await page.evaluate(() => { const D = RutaApp._test.db(); D.jornadas.push({ id: 'j-p', vendedorId: D.actual, inicio: new Date().toISOString() }); RutaApp._test.guardar(); location.hash = '#inicio'; });
  await expect(page.locator('.dz-dia .sig-card')).toBeVisible();
  expect(e).toEqual([]);
});

test('asistente de WhatsApp (demo): saldo, precio, pedido por aprobar y aprobación a encargo', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page); await checklistHecho(page);
  const cid = await page.evaluate(() => { const D = RutaApp._test.db(), v = D.vendedores.find(x => x.id === D.actual), c = D.clientes.find(x => x.ruta === v.ruta);
    D.pedidos.push({ id: 'wbd1', nro: 9801, fecha: new Date(Date.now() - 40*864e5).toISOString(), vendedorId: D.actual, clienteId: c.id, items: [], neto: 42017, iva: 7983, total: 50000, pago: 'credito', doc: 'factura', pagado: false });
    D.productos.push({ sku: 'WB1', desc: 'Pan Bauducco Molde 500g', precio: 2000, disp: 1 }, { sku: 'WB2', desc: 'Tic Tac Frutas 16g', precio: 500, disp: 12 });
    D.stock[D.actual] = D.stock[D.actual] || {}; D.stock[D.actual].WB1 = { fisico: 50, transito: 0 }; D.stock[D.actual].WB2 = { fisico: 120, transito: 0 };
    RutaApp._test.guardar(); location.hash = '#asistente'; return c.id; });
  await page.selectOption('#wb-cli', cid);
  const decir = async t => { const n = await page.locator('.wb-m.bot').count(); await page.fill('#wb-in', t); await page.press('#wb-in', 'Enter'); await expect.poll(() => page.locator('.wb-m.bot').count()).toBeGreaterThan(n); await expect(page.locator('#wb-typing')).toHaveCount(0); };
  await decir('cuanto debo?');
  await expect(page.locator('.wb-m.bot').filter({ hasText: 'saldo pendiente' }).last()).toContainText('$50.000');
  await expect(page.locator('.wb-docb').last()).toContainText('Estado_de_cuenta');
  await decir('precio del pan bauducco');
  await expect(page.locator('.wb-m.bot').last()).toContainText('Pan Bauducco Molde 500g');
  await expect(page.locator('.wb-pc', { hasText: 'Pan Bauducco Molde 500g' }).locator('.wb-st')).toHaveText(/Disponible/); /* 2.178: antes siempre decía «Consultar» */
  await decir('quiero 10 molde bauducco y 2 cajas de tic tac frutas');
  /* hay dos «tic tac frutas»: pregunta cuál, no adivina */
  await expect(page.locator('.wb-m.bot').last()).toContainText('varias opciones');
  await page.locator('.wb-chip', { hasText: 'Tic Tac Frutas 16g' }).click();
  await expect(page.locator('.wb-m.bot').last()).toContainText('Tu pedido');
  const ult = page.locator('.wb-m.bot').last();
  await expect(ult).toContainText('10 un'); await expect(ult).toContainText('2 displays x12'); await expect(ult).toContainText('$32.000');
  await page.locator('.wb-chip', { hasText: 'Confirmar pedido' }).click();
  await expect(page.locator('.wb-m.bot').last()).toContainText('Pedido recibido');
  expect(await page.evaluate(() => RutaApp._test.db().encargos.filter(x => x.origen === 'bot').length)).toBe(0); /* nunca factura ni encarga solo */
  await decir('quiero hablar con alguien');
  await page.locator('[data-a="wb-tab"][data-k="band"]').click();
  await expect(page.locator('.wb-ped')).toHaveCount(1); await expect(page.locator('.wb-av')).toHaveCount(1);
  await page.locator('[data-a="wb-aprobar"]').click();
  const enc = await page.evaluate(() => RutaApp._test.db().encargos.filter(x => x.origen === 'bot').map(x => [x.estado, x.total, x.items.length]));
  expect(enc).toEqual([['pendiente', 32000, 2]]);
  await expect(page.locator('.wb-ped')).toHaveCount(0);
  expect(e).toEqual([]);
});

test('2.179: display x1 sin unidades en el nombre toma las del producto hermano', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234');
  const r = await page.evaluate(() => { const D = RutaApp._test.db(), T = RutaApp._test;
    D.productos.push({ sku: 'TT1', desc: 'Tic Tac Diversion Frutas 12 Uds. 16 G', precio: 3516, disp: 1 }, { sku: 'TT2', desc: 'Tic Tac Menta 16 G', precio: 3516, disp: 1 },
      { sku: 'TT3', desc: 'Tic Tac Naranja 16 G', precio: 3516, disp: 1 }, { sku: 'TT4', desc: 'Tic Tac Menta 49 G', precio: 9000, disp: 1 });
    T.guardar();
    const L = sku => T.preciosLinea({ sku, desc: D.productos.find(p => p.sku === sku).desc, cant: 1, modo: 'display', disp: 1, precio: 3516 });
    return { a: L('TT1'), b: L('TT2'), c: L('TT3'), d: L('TT4') }; });
  expect(Math.round(r.a.pUnit)).toBe(293); expect(Math.round(r.b.pUnit)).toBe(293); expect(Math.round(r.c.pUnit)).toBe(293);
  expect(r.d).toBeNull(); /* otro gramaje: no adivina */
  await page.evaluate(() => { location.hash = '#productos'; });
  await page.getByRole('button', { name: /Revisar|Corregir/ }).first().click().catch(() => {});
  expect(e).toEqual([]);
});

test('2.180: el precio unitario sale igual en ticket, WhatsApp, confirmación y encargo', async ({ page }) => {
  const e = sinErrores(page);
  await entrar(page, 'admin', '1234');
  const r = await page.evaluate(() => { const T = RutaApp._test, D = T.db();
    D.productos.push({ sku: 'TU1', desc: 'Tic Tac Uva Frutas 12 Uds. 16 G', precio: 3516, disp: 1 }, { sku: 'TU2', desc: 'Tic Tac Uva Menta 16 G', precio: 3516, disp: 1 });
    const c = D.clientes[0], its = ['TU1', 'TU2'].map(s => ({ sku: s, desc: D.productos.find(p => p.sku === s).desc, cant: 1, modo: 'display', disp: 1, precio: 3516 }));
    const p = { id: 'tu', nro: 9601, fecha: new Date().toISOString(), vendedorId: D.actual, clienteId: c.id, items: its, neto: 5909, iva: 1123, total: 7032, pago: 'efectivo', doc: 'boleta', entregado: true };
    const en = { id: 'tue', nro: 961, creado: new Date().toISOString(), vendedorId: D.actual, clienteId: c.id, items: its, neto: 5909, iva: 1123, total: 7032, para: new Date().toISOString().slice(0, 10), estado: 'pendiente' };
    D.pedidos.push(p); (D.encargos ||= []).push(en); T.guardar();
    return { ticket: T.textoTicket(p), wa: T.textoWhatsApp(p), conf: T.textoConfirma(p), enc: T.encTextoCliente(en) }; });
  for (const [k, txt] of Object.entries(r)) { const n = (txt.match(/\$293 c\/u/g) || []).length; expect(n, k).toBe(2); expect(txt, k).not.toMatch(/según el nombre|igual que/); }
  expect(e).toEqual([]);
});

/* ---------- 2.183: camión del pedido, vigencia y aviso de catálogo sin publicar ---------- */
const catCamion = async (page, context, dias = 5) => {
  await entrar(page);
  const html = await page.evaluate(d => { const f = new Date(); f.setDate(f.getDate() + d); const v = f.getFullYear()+'-'+String(f.getMonth()+1).padStart(2,'0')+'-'+String(f.getDate()).padStart(2,'0');
    return RutaApp._test.htmlCatalogo({ ...RutaApp._test.catDefaults(), wa: '56912345678', clienteId: null, vence: v }); }, dias);
  const cat = await context.newPage(); const wa = [], err = [];
  cat.on('pageerror', e => err.push(String(e)));
  await cat.route('https://wa.me/**', r => { wa.push(r.request().url()); r.fulfill({ status: 204 }); });
  await cat.route('https://catalogo.prueba/**', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await cat.goto('https://catalogo.prueba/');
  const paso2 = async () => { const cards = cat.locator('#grid > .card'); for (const i of [0, 1]) await cards.nth(i).locator('button').last().click();
    await cat.locator('#ver').click(); await cat.locator('.cx-go').click();
    await cat.locator('#f-n').fill('Vibemarket'); await cat.locator('#f-r').fill('78.071.616-9'); await cat.locator('#f-d').fill('Hornillas #96'); };
  return { cat, wa, err, paso2 };
};

test('camión: carga una caja por producto, doble toque abre WhatsApp una sola vez y se puede volver', async ({ page, context }) => {
  const { cat, wa, err, paso2 } = await catCamion(page, context); await paso2();
  await cat.evaluate(() => { const b = document.querySelector('#enviar'); b.click(); b.click(); });
  await expect(cat.locator('.kb .k-boxes > g')).toHaveCount(2);
  await expect(cat.locator('.k-fin')).toContainText('Pedido listo');
  await expect.poll(() => wa.length).toBe(1);
  await expect(cat.locator('#k-wa')).toHaveAttribute('href', /wa\.me\/56912345678\?text=/);
  await cat.locator('[data-cx="k-volver"]').click(); await expect(cat.locator('#enviar')).toBeVisible();
  expect(err).toEqual([]);
});

test('camión: sin señal espera sin abrir WhatsApp y sigue solo al volver', async ({ page, context }) => {
  const { cat, wa, paso2 } = await catCamion(page, context); await paso2();
  await context.setOffline(true);
  await cat.locator('#enviar').click();
  await expect(cat.locator('.kb.wait')).toBeVisible(); await expect(cat.locator('.k-fin')).toContainText('sin enviar');
  await expect(cat.locator('#k-wa')).toBeVisible(); expect(wa.length).toBe(0);
  await context.setOffline(false);
  await expect(cat.locator('.k-fin')).toContainText('Pedido listo'); await expect.poll(() => wa.length).toBe(1);
});

test('camión: si cierra el carrito a mitad de camino no se abre WhatsApp', async ({ page, context }) => {
  const { cat, wa, err, paso2 } = await catCamion(page, context); await paso2();
  await cat.locator('#enviar').click(); await cat.locator('.cx-h [data-cerrar], .cx [data-cerrar]').first().click();
  await expect(cat.locator('#sheet')).toBeHidden(); await cat.waitForTimeout(3000);
  expect(wa.length).toBe(0); expect(err).toEqual([]);
});

test('camión: en iPhone se abre con el botón y con movimiento reducido llega directo al final', async ({ page, context }) => {
  const { cat, wa, paso2 } = await catCamion(page, context);
  await cat.emulateMedia({ reducedMotion: 'reduce' });
  await cat.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) Safari' })); await cat.reload();
  await paso2(); await cat.locator('#enviar').click();
  await expect(cat.locator('.k-fin')).toContainText('Pedido listo', { timeout: 1500 });
  await cat.waitForTimeout(400); expect(wa.length).toBe(0);
});

test('catálogo: vigencia — el último día dice «hasta hoy»', async ({ page, context }) => {
  const a = await catCamion(page, context, 0); await expect(a.cat.locator('.venc')).toHaveCount(0); await a.paso2(); await expect(a.cat.locator('.cx-ht')).toContainText('hasta hoy');
});

test('catálogo: vencido avisa y lo escribe en el mensaje, que Rumbo igual lee', async ({ page, context }) => {
  const b = await catCamion(page, context, -1); await expect(b.cat.locator('.venc')).toContainText('Precios por confirmar');
  await b.paso2(); await b.cat.locator('#enviar').click(); await expect.poll(() => b.wa.length).toBe(1);
  const msg = decodeURIComponent(new URL(b.wa[0]).searchParams.get('text')); expect(msg).toContain('Precios por confirmar');
  const r = await page.evaluate(t => RutaApp._test.detalleARa(t), msg); expect(r.split('~')[0].split(',').length).toBe(2);
});

test('inicio: avisa si el catálogo nunca se publicó en la nube', async ({ page, context }) => {
  await context.route('https://oefyzfggniaqpxyftbyh.supabase.co/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await entrar(page);
  await page.evaluate(() => { localStorage.setItem('rumbo_nube', JSON.stringify({ email: 'prueba@rumbo.cl', uid: 'u1', at: 'tok', rt: 'r', exp: Date.now() + 3600e3 })); location.hash = '#catalogo'; });
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.getByText('Tus clientes ven un catálogo antiguo').first()).toBeVisible();
  await page.evaluate(() => { RutaApp._test.db().catWeb = { nube: true }; location.hash = '#catalogo'; });
  await page.evaluate(() => { location.hash = '#inicio'; });
  await expect(page.getByText('Tus clientes ven un catálogo antiguo')).toHaveCount(0);
});

test('perfil: cada tarjeta se minimiza por separado, se recuerda y se pueden cerrar o abrir todas', async ({ page }) => {
  await entrar(page, 'admin', '1234'); await page.evaluate(() => { location.hash = '#perfil'; });
  const T = page.locator('.pf[data-pf]'), nube = page.locator('[data-pf="respaldoenlanube"]'), arch = page.locator('[data-pf="respaldoenarchivo"]');
  await expect(nube.locator('#nb-mail')).toBeVisible();
  await page.getByRole('button', { name: 'Minimizar Respaldo en la nube' }).click();
  await expect(nube.locator('#nb-mail')).toBeHidden(); await expect(nube.locator('.pf-r')).toContainText('Falta entrar'); await expect(arch.locator('[data-a="respaldo-copiar"]')).toBeVisible();
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.evaluate(() => { location.hash = '#perfil'; });
  await expect(nube.locator('#nb-mail')).toBeHidden(); await expect(page.locator('.pf-c')).toHaveCount(1);
  await nube.locator('h2').click(); await expect(nube.locator('#nb-mail')).toBeVisible();
  await page.getByRole('button', { name: 'Minimizar todas' }).click(); await expect(page.locator('.pf-c')).toHaveCount(await T.count());
  await page.getByRole('button', { name: 'Abrir todas' }).click(); await expect(page.locator('.pf-c')).toHaveCount(0);
  /* los interruptores de la cabecera no minimizan la tarjeta */
  await page.locator('[data-a="ui-grande"]').click(); await expect(page.locator('.pf-c')).toHaveCount(0);
});

/* ---------- 2.185 ---------- */
const dejarPendiente = page => page.evaluate(() => { const D = RutaApp._test.db(), p = D.pedidos.find(x => x.clienteId==='c1' && !x.anulado) || D.pedidos.find(x => !x.anulado); p.vendedorId = D.actual; delete p.anterior;
  p.entrega = { estado:'pendiente', prometida:'', por:D.actual, pend:[p.items[0].sku] }; const c = D.clientes.find(x => x.id===p.clienteId), v = D.vendedores.find(x => x.id===D.actual); c.ruta = v.ruta; if (!c.dias.includes(new Date().getDay())) c.dias.push(new Date().getDay()); Object.values(D.visitas).forEach(x => delete x[p.clienteId]); RutaApp._test.guardar(); return { cid:p.clienteId, pid:p.id, desc:p.items[0].desc, nom:c.nombre }; });

test('comprobante: cada tarjeta se minimiza y queda igual en otro comprobante, sin tocar Perfil', async ({ page }) => {
  await entrar(page); const ids = await page.evaluate(() => { const D = RutaApp._test.db(); return D.pedidos.filter(p => p.vendedorId===D.actual || true).slice(0,2).map(p => p.id); });
  const ver = async id => { await page.evaluate(i => { const b = document.createElement('button'); b.dataset.a = 'doc-ver'; b.dataset.id = i; document.querySelector('#view').append(b); b.click(); }, id); await expect(page.locator('[data-pf="imprimir"]')).toBeVisible(); };
  await ver(ids[0]); await expect(page.locator('[data-pf="imprimir"] [data-a="imp-via"]')).toBeVisible();
  await page.locator('[data-pf="imprimir"] > .pf-b').click(); await expect(page.locator('[data-pf="imprimir"] [data-a="imp-via"]')).toBeHidden(); await expect(page.locator('[data-pf="entrega"] .ent-lista')).toBeVisible();
  await page.locator('[data-a="doc-volver"]').click(); await ver(ids[1]); await expect(page.locator('[data-pf="imprimir"] [data-a="imp-via"]')).toBeHidden();
  await page.getByRole('button', { name: 'Abrir todas' }).count(); await page.evaluate(() => { location.hash = '#perfil'; }); await expect(page.locator('.pf').first()).toBeVisible(); await expect(page.locator('.pf-c')).toHaveCount(0);
});

test('volver: reparto y las pantallas secundarias regresan a la pantalla anterior', async ({ page }) => {
  await entrar(page); const ir = v => page.evaluate(x => { location.hash = '#'+x; }, v), en = v => expect.poll(() => page.evaluate(() => location.hash)).toBe('#'+v), b = page.locator('.nav-volver');
  await ir('clientes'); await expect(b).toHaveCount(0); await ir('reparto'); await expect(b).toHaveText(/^← Volver a Clientes/); await b.click(); await en('clientes');
  await ir('mas'); await ir('caja'); await ir('reparto'); await b.click(); await en('caja'); await b.click(); await en('mas');
  for (const v of ['stock','jornada','cobranza','documentos','traspasos','perfil','ayuda','cierre','perdidas']) { await ir(v); await expect(b, v).toHaveCount(1); }
});

test('entrega pendiente: avisa al marcar «No compró», lleva a entregar y al quedar entregado no avisa más', async ({ page }) => {
  await entrar(page); const x = await dejarPendiente(page); await page.evaluate(() => { location.hash = '#clientes'; });
  const fila = page.locator('li.cli').filter({ has: page.locator(`[data-a="cli-det"][data-id="${x.cid}"]`) });
  await expect(fila.getByText('Por entregar')).toBeVisible(); await fila.locator('[data-a="nocompra"]').click(); await fila.locator('[data-a="motivo"]').first().click();
  await expect(page.locator('#modal')).toBeVisible(); await expect(page.locator('#modal-t')).toContainText(x.nom); await expect(page.locator('#modal-p')).toContainText(x.desc);
  await page.locator('#modal-si').click(); await expect(page.locator('.rp-p.ab')).toContainText(x.nom); await page.locator('.rp-p.ab .rp-ck').first().click();
  await page.locator('.nav-volver').click(); await expect(fila.getByText('Por entregar')).toHaveCount(0);
});

test('entrega pendiente: al tomar un pedido nuevo se ve lo que quedó para otro día', async ({ page }) => {
  await entrar(page); const x = await dejarPendiente(page); await page.evaluate(() => { const D = RutaApp._test.db(); D.ck.historial.push({ id: 'ck', vendedorId: D.actual, fecha: new Date().toISOString(), respuestas: {} }); D.jornadas.push({ id: 'j-e', vendedorId: D.actual, inicio: new Date().toISOString() }); RutaApp._test.guardar(); }); await page.evaluate(() => { location.hash = '#clientes'; });
  await page.locator(`[data-a="vender"][data-id="${x.cid}"]`).first().click();
  await expect(page.locator('.pte-ban')).toContainText(x.desc); await expect(page.locator('.pte-ban')).toContainText('no se cobra de nuevo');
});

test('entrega pendiente: al guardar una venta avisa solo por lo anterior; a distancia no avisa', async ({ page }) => {
  await entrar(page); const x = await dejarPendiente(page);
  await page.evaluate(() => { const D = RutaApp._test.db(); D.ck.historial.push({ id: 'ck', vendedorId: D.actual, fecha: new Date().toISOString(), respuestas: {} }); D.jornadas.push({ id: 'j-v', vendedorId: D.actual, inicio: new Date().toISOString() });
    D.productos.push({ sku: 'NVO1', desc: 'Producto Nuevo 100 g', disp: 1, precio: 1000 }); (D.stock[D.actual] ||= {}).NVO1 = { fisico: 20, transito: 0 }; RutaApp._test.guardar(); });
  const vender = async lejos => { await page.evaluate(() => { location.hash = '#clientes'; }); await page.locator(`[data-a="vender"][data-id="${x.cid}"]`).first().click();
    await page.locator('#buscar').fill('NVO1'); await page.locator('button[aria-label^="Agregar uno"]').first().click(); await page.locator('.cartbar').click();
    if (lejos) await page.locator('[data-a="ped-dist"][data-k="1"]').click(); else await page.locator('[data-a="pk-todos"]').first().click();
    if (lejos && await page.locator('[data-a="enc-modo"][data-k="0"]').count()) await page.locator('[data-a="enc-modo"][data-k="0"]').click();
    if (lejos && await page.locator('[data-a="pk-todos"]').count()) await page.locator('[data-a="pk-todos"]').first().click();
    const n = await page.evaluate(() => RutaApp._test.db().pedidos.length); await page.locator('[data-a="confirmar-pedido"]').first().click(); await expect.poll(() => page.evaluate(() => RutaApp._test.db().pedidos.length)).toBe(n + 1); };
  await vender(false); await expect(page.locator('#modal')).toBeVisible(); await expect(page.locator('#modal-p')).toContainText(x.desc); await expect(page.locator('#modal-p')).not.toContainText('Producto Nuevo');
  await page.locator('#modal-no').click(); await expect(page.locator('h1')).toContainText('C89');
  await vender(true); await page.waitForTimeout(800); await expect(page.locator('#modal')).toBeHidden();
});

/* ---------- 2.186: pedido de entrega ---------- */
test('pedido de entrega: se crea solo, en $0, sin tocar ventas ni stock; se cierra y se reabre con el mismo número', async ({ page }) => {
  await entrar(page);
  const foto = () => page.evaluate(() => { const D = RutaApp._test.db(); return { ped: D.pedidos.length, tot: D.pedidos.reduce((a,p) => a+p.total, 0), caja: D.caja.length, st: JSON.stringify(D.stock), mov: D.movStock.length }; });
  const f0 = await foto(), x = await dejarPendiente(page);
  const E = () => page.evaluate(i => { const T = RutaApp._test, p = T.db().pedidos.find(y => y.id===i); return { nro: T.entNro(p), fin: !!p.ent.fin, u: p.ent.items.map(y => y.u), n: T.db().pedidos.filter(y => y.ent).length, tx: T.entTexto(p), tk: T.ticketEntrega(p).L.map(l => l.t).join('\n') }; }, x.pid);
  const e1 = await E(); expect(e1.nro).toMatch(/^ENT-C89-0{5}\d$/); expect(e1.fin).toBe(false); expect(await foto()).toEqual(f0);
  expect(e1.tx).toContain(x.desc); expect(e1.tx).toContain('No tiene costo adicional'); expect(e1.tk).toContain('TOTAL A PAGAR'); expect(e1.tk).toContain('Firma'); expect(e1.tk.split('\n').every(l => l.length <= 48)).toBe(true);
  /* otro guardado no crea otro */
  await page.evaluate(() => RutaApp._test.guardar()); expect((await E()).n).toBe(e1.n);
  await page.evaluate(() => { location.hash = '#reparto'; }); await expect(page.locator('.rp-lista')).toContainText(x.nom);
  await page.evaluate(i => { const b = document.createElement('button'); b.dataset.a = 'doc-ver'; b.dataset.id = i; document.querySelector('#view').append(b); b.click(); }, x.pid);
  const card = page.locator('#ent-ped'); await expect(card).toContainText(e1.nro); await expect(card).toContainText('$0'); await expect(card).toContainText('no se cobra de nuevo');
  await card.getByRole('button', { name: 'Entregar todo' }).click(); await expect(card).toContainText('Entregado'); expect((await E()).fin).toBe(true); expect(await foto()).toEqual(f0);
  await page.locator('[data-a="entrega-pend"]').click(); const e3 = await E(); expect(e3.fin).toBe(false); expect(e3.nro).toBe(e1.nro);
  await page.locator('#ent-ped [data-a="entrega-marcar"]').click(); await page.evaluate(() => { location.hash = '#reparto'; }); await page.locator('.ent-cer summary').click(); await expect(page.locator('.ent-cer')).toContainText(e1.nro);
});

test('pedido de entrega: «Entregué menos…» crea el pedido por la diferencia y descuenta stock una sola vez al entregar', async ({ page }) => {
  await entrar(page);
  const x = await page.evaluate(() => { const D = RutaApp._test.db(), v = D.actual; D.productos.push({ sku:'PEN1', desc:'Pan Prueba 100 g', disp:1, precio:1000 }); (D.stock[v] ||= {}).PEN1 = { fisico:20, transito:0 };
    D.pedidos.push({ id:'pen', nro:77, fecha:new Date().toISOString(), vendedorId:v, clienteId:D.clientes[0].id, items:[{ sku:'PEN1', desc:'Pan Prueba 100 g', cant:10, modo:'unidad', disp:1, precio:1000 }], neto:8403, iva:1597, total:10000, pago:'efectivo', doc:'factura', pagado:true, pagoInfo:{}, entrega:{ estado:'entregado', fecha:new Date().toISOString(), por:v } }); RutaApp._test.guardar(); return v; });
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'doc-ver'; b.dataset.id = 'pen'; document.querySelector('#view').append(b); b.click(); });
  await expect(page.locator('#ent-ped')).toHaveCount(0);
  await page.locator('[data-a="pte-abrir"]').first().click(); await page.locator('#pte-ent').fill('6'); await page.locator('[data-a="pte-guardar"]').click();
  await expect(page.locator('#ent-ped .ent-pl')).toContainText('4 un');
  await page.locator('#ent-ped [data-a="entrega-marcar"]').click(); await expect(page.locator('#ent-ped')).toContainText('Entregado');
  const r = await page.evaluate(v => { const D = RutaApp._test.db(), p = D.pedidos.find(y => y.id==='pen'); return [D.stock[v].PEN1.fisico, p.total, D.pedidos.filter(y => y.id==='pen' || y.origenEnt).length, p.ent.items[0].u, !!p.ent.fin]; }, x);
  expect(r).toEqual([16, 10000, 1, 4, true]);
});
