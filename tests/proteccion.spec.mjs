// 2.182: una prueba por cada falla de la auditoría de protección de datos.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const NUBE = 'https://oefyzfggniaqpxyftbyh.supabase.co/**';
const URL_G = 'https://script.google.com/macros/s/prueba/exec';
const listo = p => p.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
async function login(page, u = 'C89', k = 'C89') {
  await page.getByLabel('Usuario').fill(u); await page.getByLabel('Contraseña', { exact: true }).fill(k);
  await page.getByRole('button', { name: 'Entrar' }).click();
  const d = page.getByRole('button', { name: 'Después' }); if (await d.count()) await d.first().click();
}
async function entrar(page, u, k) { await page.goto('/index.html'); await listo(page); await login(page, u, k); }
const ruta = (page, sinJornada) => page.evaluate(sj => { const D = RutaApp._test.db(); D.ck.historial.push({ id: 'ck', vendedorId: D.actual, fecha: new Date().toISOString(), respuestas: {} }); if (!sj) D.jornadas.push({ id: 'j1', vendedorId: D.actual, inicio: new Date().toISOString() }); RutaApp._test.guardar(); }, sinJornada);
const ir = (page, h) => page.evaluate(x => { location.hash = '#' + x; }, h);
const db = (page, f) => page.evaluate(`(()=>{const D=RutaApp._test.db();return (${f})(D)})()`);
const poner = (page, k, v, copia) => page.evaluate(([k, v, copia]) => new Promise(ok => { const r = indexedDB.open(copia ? 'rumbo_copias' : 'rumbo_datos', 1); r.onsuccess = () => { const s = copia ? 'c' : 'kv', t = r.result.transaction(s, 'readwrite'); if (v === null) t.objectStore(s).delete(k); else t.objectStore(s).put(v, k); t.oncomplete = () => { r.result.close(); ok(); }; }; }), [k, v, copia]);
async function reabrir(page) { await page.goto('about:blank'); await page.goto('/index.html'); await listo(page); }
const real = page => page.evaluate(() => { const D = RutaApp._test.db(); D.empresa.razon = 'MI EMPRESA'; D.ejemplo = false; RutaApp._test.guardar(); return JSON.stringify(D); });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
const HOY = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Punta_Arenas' });
const bueno = n => JSON.stringify({ v: 2, ventaFix1: true, ventaFix2: true, ventaFix3: true, ventaFix4: true, rutas: ['C89'], actual: 'z1', ejemplo: false, empresa: { razon: 'REAL' }, productos: [], pedidos: [], clientes: Array.from({ length: n }, (_, i) => ({ id: 'x' + i, nombre: 'Cliente real ' + i, dias: [1], ruta: 'C89' })), vendedores: [{ id: 'z1', nombre: 'Jefe Real', usuario: 'jefe', rol: 'admin', ruta: 'C89', activo: true, salt: 's', pinHash: 'x', permisos: {} }, { id: 'z2', nombre: 'Ruta', rol: 'vendedor', ruta: 'C88', activo: true, permisos: {} }] });
async function nube(context, store) {
  await context.route(NUBE, async r => { const u = new URL(r.request().url()), m = r.request().method(), p = u.pathname;
    if (p.startsWith('/auth/v1/')) return r.fulfill({ json: { access_token: 'at', refresh_token: 'rt', expires_in: 3600, user: { id: 'u1', email: 'v@x.cl' } } });
    if (p === '/storage/v1/object/list/respaldos') return r.fulfill({ json: Object.keys(store).map(k => ({ name: k.split('/')[1], updated_at: new Date().toISOString(), metadata: { size: store[k].length } })) });
    if (p.includes('/object/authenticated/respaldos/')) return r.fulfill({ body: store[p.split('/respaldos/')[1]] });
    if (m === 'POST' && p.startsWith('/storage/v1/object/respaldos/')) { store[p.split('/respaldos/')[1]] = r.request().postData(); return r.fulfill({ json: {} }); }
    return r.fulfill({ json: [] }); });
}
const cuenta = async page => { await page.locator('#nb-mail').fill('v@x.cl'); await page.locator('#nb-clave').fill('clave-segura-1'); };

test('nube: un teléfono con datos de ejemplo no toca los respaldos existentes y ofrece recuperarlos', async ({ page, context }) => {
  const k = 'u1/' + HOY() + '.json', store = { [k]: bueno(120) }; await nube(context, store);
  await entrar(page, 'admin', '1234'); await ir(page, 'perfil'); await cuenta(page);
  await page.locator('#f-nube button[data-v=entrar]').click();
  await expect(page.getByText('Tu cuenta tiene respaldos')).toBeVisible();
  await page.waitForTimeout(500); expect(Object.keys(store)).toEqual([k]); expect(JSON.parse(store[k]).clientes.length).toBe(120);
  await page.getByRole('button', { name: 'Restaurar', exact: true }).first().click();
  await page.locator('#modal').getByRole('button', { name: 'Restaurar' }).click();
  await expect.poll(() => db(page, 'D=>D.clientes.length')).toBe(120);
});
test('nube: dos teléfonos de la misma cuenta guardan cada uno su respaldo', async ({ page, context }) => {
  const otro = 'u1/' + HOY() + '_C88-aaaaaa.json', store = { [otro]: bueno(50) }; await nube(context, store);
  await entrar(page, 'admin', '1234'); await real(page); await ir(page, 'perfil'); await cuenta(page);
  await page.locator('#f-nube button[data-v=entrar]').click();
  await expect.poll(() => Object.keys(store).length).toBe(2); expect(JSON.parse(store[otro]).clientes.length).toBe(50);
  await page.locator('.nb-lista > summary').click();
  await expect(page.locator('.nb-l')).toContainText('otro teléfono'); await expect(page.locator('.nb-l')).toContainText('este teléfono');
});
test('datos dañados: usa el espejo si la memoria principal está mala', async ({ page }) => {
  await entrar(page); await real(page); await page.waitForTimeout(400);
  await poner(page, 'rumbo_v1', '{"roto":[1,2,"_ts":99999999999999'); await reabrir(page);
  expect(await db(page, 'D=>[D.empresa.razon,D.ejemplo]')).toEqual(['MI EMPRESA', false]);
  await expect(page.getByText('Recuperamos tus datos')).toBeVisible();
  await page.getByRole('button', { name: 'Ya lo revisé' }).click(); await expect(page.getByText('Recuperamos tus datos')).toHaveCount(0);
});
test('datos dañados en las dos memorias: usa la copia automática', async ({ page }) => {
  await entrar(page); const j = await real(page); await page.waitForTimeout(400);
  await poner(page, 'ultima', { fecha: new Date().toISOString(), datos: j, n: {} }, true);
  await page.evaluate(() => { localStorage.setItem('rumbo_v1', '{"roto":'); }); await poner(page, 'rumbo_v1', '{"roto":'); await reabrir(page);
  expect(await db(page, 'D=>D.empresa.razon')).toBe('MI EMPRESA');
});
test('sin ninguna copia sana: nunca pone datos de ejemplo encima ni guarda; permite recuperar', async ({ page }) => {
  await entrar(page); await real(page); await page.waitForTimeout(400);
  const daniar = async () => { await page.goto('/icon.svg'); await page.evaluate(() => { localStorage.setItem('rumbo_v1', '{"roto":'); }); await poner(page, 'rumbo_v1', '{"roto":'); await page.evaluate(() => new Promise(ok => { const r = indexedDB.open('rumbo_copias', 1); r.onsuccess = () => { const t = r.result.transaction('c', 'readwrite'); t.objectStore('c').clear(); t.oncomplete = ok; }; })); };
  await daniar(); await page.goto('/index.html'); await listo(page);
  await expect(page.getByText('Tus datos no se pudieron abrir')).toBeVisible();
  await page.evaluate(() => RutaApp._test.guardar()); await page.waitForTimeout(300);
  expect(await page.evaluate(() => localStorage.getItem('rumbo_v1'))).toBe('{"roto":');
  await page.locator('#respaldo-subir').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: Buffer.from(bueno(33)) });
  await page.locator('#modal').getByRole('button', { name: 'Restaurar' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await reabrir(page); expect(await db(page, 'D=>D.clientes.length')).toBe(33);
});
test('dos ventanas: solo la última guarda y no se pierde nada', async ({ page, context }) => {
  await entrar(page); const n = await db(page, 'D=>D.clientes.length');
  const add = (p, id) => p.evaluate(id => { RutaApp._test.db().clientes.push({ id, nombre: 'Cliente ' + id, dias: [1] }); RutaApp._test.guardar(); }, id);
  await add(page, 'A'); const q = await context.newPage(); await q.goto('/index.html'); await listo(q);
  await expect(page.getByText('Rumbo está abierto en otra ventana')).toBeVisible();
  await add(q, 'B'); await add(page, 'C'); await q.waitForTimeout(300);
  await page.getByRole('button', { name: 'Usar Rumbo aquí' }).click(); await listo(page); await page.waitForTimeout(200);
  expect(await db(page, 'D=>D.clientes.length')).toBe(n + 2); await expect(q.getByText('Rumbo está abierto en otra ventana')).toBeVisible();
});
test('cierre de jornada: dos toques registran una sola rendición y un solo correo', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await entrar(page); await ruta(page); await ir(page, 'cierre'); await page.locator('#cierre-efectivo').fill('20000');
  await page.evaluate(() => { const b = document.querySelector('[data-a=cierre-confirmar]'); b.click(); b.click(); });
  await expect.poll(() => db(page, 'D=>!!D.jornadas.at(-1).fin'), { timeout: 15000 }).toBe(true); await page.waitForTimeout(1500);
  expect(await db(page, "D=>D.caja.filter(m=>m.tipo==='rendicion').length")).toBe(1);
});
test('caja: dos toques registran un solo depósito con foto', async ({ page }) => {
  await entrar(page); await ruta(page); await ir(page, 'caja'); await page.locator('#caja-monto').fill('5000'); await page.locator('#caja-numero').fill('987');
  await page.locator('#cj-foto').setInputFiles({ name: 'c.png', mimeType: 'image/png', buffer: PNG }); await expect(page.getByText('Foto cargada')).toBeVisible();
  const n = await db(page, 'D=>D.caja.length');
  await page.evaluate(() => { const b = document.querySelector('#f-caja button[type=submit]'); b.click(); b.click(); }); await page.waitForTimeout(900);
  expect(await db(page, 'D=>D.caja.length')).toBe(n + 1);
});
test('pedido con foto: dos toques registran una sola venta y descuentan una vez', async ({ page }) => {
  await entrar(page); await ruta(page); await ir(page, 'pedido'); await page.getByText('Kiosco El Faro').first().click();
  await page.locator('button[aria-label^="Agregar uno"]').first().click(); await page.locator('.cartbar').click(); await page.locator('[data-a=pk-todos]').click();
  await page.locator('[data-a=pago]').nth(3).click(); await page.locator('#p-foto').setInputFiles({ name: 'c.png', mimeType: 'image/png', buffer: PNG }); await expect(page.getByText('Foto cargada')).toBeVisible();
  await page.locator('#p-numero').fill('123456'); await page.locator('#p-rut').fill('12.345.678-5');
  const n = await db(page, 'D=>D.pedidos.length'), m = await db(page, 'D=>D.movStock.length');
  await page.evaluate(() => { const b = document.querySelector('[data-a=confirmar-pedido]'); b.click(); b.click(); }); await page.waitForTimeout(900);
  expect(await db(page, 'D=>D.pedidos.length')).toBe(n + 1); expect(await db(page, 'D=>D.movStock.length')).toBe(m + 1);
});
for (const [caso, resp, enviado, texto] of [
  ['ok', { body: 'ok' }, 1, null], ['clave mala', { body: 'clave incorrecta' }, 0, /clave de Rumbo no es la misma/], ['error 500', { status: 500, body: 'x' }, 0, /respondió con un error/], ['página de error', { body: '<html>Error' }, 0, /respondió con un error/]]) {
  test('correo del cierre: respuesta «' + caso + '»', async ({ page, context }) => {
    let n = 0; await context.route('https://script.google.com/**', r => { n++; return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, ...resp }); });
    await entrar(page, 'admin', '1234'); await page.evaluate(u => { const D = RutaApp._test.db(); D.correoCierre = { para: 'a@b.cl', url: u, clave: 'clave1234' }; RutaApp._test.guardar(); }, URL_G);
    await ir(page, 'perfil'); await page.evaluate(() => { const b = document.querySelector('[data-a=correo-prueba]'); b.click(); b.click(); });
    await expect.poll(() => db(page, "D=>(D.correosEnviados||[]).length*10+(D.colaCorreo||[]).filter(m=>m.intentos).length")).toBe(enviado ? 10 : 1); expect(n).toBe(1);
    if (texto) await expect(page.locator('#correo .nb-err')).toContainText(texto);
  });
}
test('correo sin confirmar: no se reenvía solo', async ({ page, context }) => {
  let n = 0; await context.route('https://script.google.com/**', r => { if (r.request().method() === 'POST') { n++; return r.abort(); } return r.fulfill({ body: 'x' }); });
  await entrar(page, 'admin', '1234'); await page.evaluate(u => { const D = RutaApp._test.db(); D.correoCierre = { para: 'a@b.cl', url: u, clave: 'clave1234' }; RutaApp._test.guardar(); }, URL_G);
  await ir(page, 'perfil'); await page.locator('[data-a=correo-prueba]').click(); await expect(page.locator('#correo .nb-err')).toContainText('No pudimos confirmar');
  await page.evaluate(() => dispatchEvent(new Event('online'))); await page.waitForTimeout(500); expect(n).toBe(1);
  await page.getByRole('button', { name: 'Sí me llegó' }).click(); expect(await db(page, 'D=>D.colaCorreo.length')).toBe(0);
});
test('instalación nueva: no trae correo ni clave de nadie', async ({ page }) => { await entrar(page); expect(await db(page, 'D=>D.correoCierre||null')).toBe(null); });
test('restaurar: rechaza archivos de otra app y permite deshacer uno bueno', async ({ page }) => {
  await entrar(page, 'admin', '1234'); await ir(page, 'perfil'); const n = await db(page, 'D=>D.clientes.length');
  const sube = t => page.locator('#respaldo-subir').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: Buffer.from(t) });
  for (const t of ['{"app":"AGROSCAN","claves":{}}', '[]', '{"mal', '{"vendedores":[],"clientes":[],"productos":[]}']) { await sube(t); await expect(page.locator('#toast')).toBeVisible(); await page.waitForTimeout(150); await expect(page.locator('#modal')).toBeHidden(); }
  expect(await db(page, 'D=>D.clientes.length')).toBe(n);
  await sube(bueno(9)); await page.locator('#modal').getByRole('button', { name: 'Restaurar' }).click(); await expect.poll(() => db(page, 'D=>D.clientes.length')).toBe(9);
  const ks = await page.evaluate(() => new Promise(ok => { const r = indexedDB.open('rumbo_copias', 1); r.onsuccess = () => { const g = r.result.transaction('c').objectStore('c').get('deshacer'); g.onsuccess = () => ok(JSON.parse(g.result.datos).clientes.length); }; })); expect(ks).toBe(n);
});
test('primer uso: empezar de cero, ejemplo y recuperar desde la nube', async ({ browser }) => {
  const nuevo = async () => { const c = await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: { width: 360, height: 740 } }); const p = await c.newPage(); const e = []; p.on('pageerror', x => e.push(String(x))); return { c, p, e }; };
  let { c, p, e } = await nuevo(); await p.goto('/index.html'); await listo(p);
  await expect(p.getByRole('heading', { name: '¿Cómo quieres empezar?' })).toBeVisible(); await reabrir(p); await expect(p.getByRole('heading', { name: '¿Cómo quieres empezar?' })).toBeVisible();
  await p.getByRole('button', { name: /Empezar de cero/ }).click(); await expect(p.getByRole('heading', { name: 'Crear administrador' })).toBeVisible();
  await p.locator('#s-nombre').fill('Ana Soto'); await p.locator('#s-usuario').fill('ana'); await p.locator('#s-pin').fill('4321'); await p.locator('#s-pin2').fill('4321'); await p.getByRole('button', { name: 'Crear y entrar' }).click();
  await expect(p.locator('#view')).toBeVisible(); expect(await db(p, 'D=>[D.clientes.length,D.ejemplo,D.vendedores.length]')).toEqual([0, false, 1]); await reabrir(p); expect(await db(p, 'D=>D.vendedores[0].nombre')).toBe('Ana Soto'); expect(e).toEqual([]); await c.close();
  ({ c, p, e } = await nuevo()); await p.goto('/index.html'); await listo(p); await p.getByRole('button', { name: /datos de ejemplo/ }).click(); await login(p); await expect(p.locator('#view h1').first()).toBeVisible(); expect(e).toEqual([]); await c.close();
  ({ c, p, e } = await nuevo()); const k = 'u1/2026-12-24_C89-bbbbbb.json', store = { [k]: bueno(77) }; await nube(c, store); await p.goto('/index.html'); await listo(p);
  await p.getByRole('button', { name: /Recuperar mis datos/ }).click(); await cuenta(p); await p.getByRole('button', { name: 'Ver mis respaldos' }).click();
  await p.getByRole('button', { name: 'Restaurar', exact: true }).click(); await p.locator('#modal').getByRole('button', { name: 'Restaurar' }).click();
  await expect(p.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible(); expect(await db(p, 'D=>D.clientes.length')).toBe(77); expect(Object.keys(store)).toEqual([k]);
  await reabrir(p); expect(await db(p, 'D=>D.clientes.length')).toBe(77); expect(e).toEqual([]); await c.close();
});
test('recuperar desde «Iniciar sesión» y volver no borra ni guarda nada', async ({ page }) => {
  await page.goto('/index.html'); await listo(page); await page.getByRole('button', { name: 'Recuperar mis datos' }).click(); await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible(); await login(page); await expect(page.locator('#view h1').first()).toBeVisible();
});
test('Inicio muestra el estado del respaldo', async ({ page }) => {
  await entrar(page); await real(page); const chip = page.locator('#view .resp-chip');
  const con = async dias => { await page.evaluate(d => { const D = RutaApp._test.db(); D.ultRespaldo = d === null ? '' : new Date(Date.now() - d * 864e5).toISOString(); RutaApp._test.guardar(); location.hash = '#caja'; }, dias); await ir(page, 'inicio'); };
  await con(null); await expect(chip).toHaveText('Sin respaldo'); await con(0); await expect(chip).toHaveText(/Respaldado hoy \d/); await con(1); await expect(chip).toHaveText('Respaldado ayer'); await con(3); await expect(chip).toHaveText('Sin respaldo hace 3 días');
});
test('Excel viaja con la app: exporta sin internet', async ({ page, context }) => {
  await context.route(/cdnjs|jsdelivr/, r => r.abort()); await entrar(page, 'admin', '1234'); await ir(page, 'productos'); await page.getByRole('heading', { name: 'Cargar productos desde Excel' }).click();
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('[data-a=exp-prod]').first().click()]); expect(d.suggestedFilename()).toContain('productos');
});
test('sin señal: abre de inmediato con señal colgada, con página ajena y sin internet', async ({ browser }) => {
  /* servidor propio: así las respuestas malas llegan de verdad al service worker */
  let modo = 'ok'; const tipos = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', wasm: 'application/wasm' };
  const srv = createServer((q, r) => { const f = q.url.split('?')[0].replace(/\/$/, '/index.html');
    if (modo === 'lento') return; if (modo === 'portal') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<h1>PORTAL WIFI</h1>'); } if (modo === 'error') { r.writeHead(500); return r.end('x'); }
    try { const b = readFileSync('dist' + f); r.writeHead(200, { 'content-type': tipos[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch (_) { r.writeHead(404); r.end(); } });
  await new Promise(x => srv.listen(4191, x)); const c = await browser.newContext({ serviceWorkers: 'allow' }), p = await c.newPage();
  try {
    await p.goto('http://localhost:4191/'); await listo(p); await expect.poll(() => p.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match('index.html'))), { timeout: 20000 }).toBe(true);
    await p.waitForLoadState('networkidle');
    for (const m of ['lento', 'portal', 'error', 'corte']) { modo = m; if (m === 'corte') { srv.closeAllConnections(); srv.close(); }
      await p.goto('about:blank'); const t = Date.now(); await p.goto('http://localhost:4191/', { waitUntil: 'commit' }); await listo(p); expect(Date.now() - t).toBeLessThan(5000);
      await expect(p.getByRole('heading', { name: '¿Cómo quieres empezar?' })).toBeVisible(); }
  } finally { srv.closeAllConnections(); srv.close(); await c.close(); }
});
