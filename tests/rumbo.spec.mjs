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

test('funciona sin internet después de la primera apertura', async ({ page, context }) => {
  await page.goto('/index.html');
  await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
  await page.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active); }, null, { timeout: 20000 });
  await page.reload(); await page.waitForFunction(() => window.RutaApp && window.RutaApp._listo);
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
