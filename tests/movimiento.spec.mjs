import { test, expect } from '@playwright/test';
async function entrar(page){
  await page.goto('/index.html'); await page.getByLabel('Usuario').fill('C89'); await page.getByLabel('Contraseña', { exact:true }).fill('C89');
  await page.getByRole('button', { name:'Entrar' }).click();
  const d = page.getByRole('button', { name:'Después' }); if (await d.count()) await d.first().click();
  await page.evaluate(() => { const D = RutaApp._test.db(); D.ck.historial.push({ id:'ck', vendedorId:D.actual, fecha:new Date().toISOString(), respuestas:{} }); RutaApp._test.guardar(); location.hash = '#jornada'; });
  await page.getByText('Abrir jornada').last().click();
  for (const n of ['Abrir','Confirmar']) { const b = page.getByRole('button', { name:n, exact:true }); if (await b.count()) await b.first().click(); }
}
const limpio = page => page.evaluate(() => [...document.querySelectorAll('#view > *, .cl-list > .cli')].filter(x => { const s = getComputedStyle(x); return s.opacity !== '1' && !x.classList.contains('hecho') && !x.classList.contains('cli') || s.transform !== 'none' || s.visibility !== 'visible'; }).map(x => x.className + '|' + x.getAttribute('style')));
async function vender(page){
  await page.evaluate(() => { location.hash = '#pedido'; });
  await page.getByText('Kiosco El Faro').first().click();
  const mas = page.locator('button[aria-label^="Agregar uno"]'); await mas.first().waitFor();
  await page.evaluate(() => { for (let i = 0; i < 4; i++) document.querySelectorAll('button[aria-label^="Agregar uno"]')[i % 2].click(); });
  const bar = (await (await page.waitForTimeout(500), page.locator('.cartbar b').first()).textContent()).trim();
  await page.locator('.cartbar').click();
  const total = (await page.locator('.total-big').first().textContent()).trim();
  return { bar, total };
}
async function confirmar(page){
  const t = page.locator('[data-a="pk-todos"]'); if (await t.count()) await t.first().click();
  await page.locator('[data-a="confirmar-pedido"]').click(); await page.waitForTimeout(60);
  const si = page.locator('#modal-si'); if (await si.isVisible()) { console.log(await page.locator('#modal-p').textContent()); await si.click(); }
}
for (const reducido of [false, true]) test('movimiento: venta completa, total exacto, aviso al guardar y nada queda a medias' + (reducido ? ' (reducir movimiento)' : ''), async ({ page }) => {
  const e = []; page.on('pageerror', x => e.push(String(x)));
  if (reducido) await page.emulateMedia({ reducedMotion:'reduce' });
  await entrar(page);
  const { bar, total } = await vender(page); expect(bar).toBe(total);
  const n = await page.evaluate(() => RutaApp._test.db().pedidos.length);
  await confirmar(page);
  await expect(page.locator('.mov-ok')).toContainText('Venta guardada'); await expect(page.locator('.mov-ok')).toContainText(total);
  expect(await page.evaluate(() => RutaApp._test.db().pedidos.length)).toBe(n + 1);
  await page.waitForTimeout(700); expect(await limpio(page)).toEqual([]);
  if (process.env.FOTOS && !reducido) await page.screenshot({ path: process.env.FOTOS + '/venta.png' });
  await page.evaluate(() => { location.hash = '#inicio'; }); await expect(page.locator('.mov-ok')).toHaveCount(0);
  await page.evaluate(async () => { for (const h of ['clientes','pedido','stock','inicio','caja','clientes','mas','inicio','pedido','clientes']) { location.hash = '#' + h; await new Promise(r => setTimeout(r, 45)); } });
  await page.waitForTimeout(700); expect(await limpio(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(e).toEqual([]);
});
test('movimiento: ordenar visitas deja el orden correcto aunque se toque rápido', async ({ page }) => {
  await entrar(page);
  await page.evaluate(() => { location.hash = '#clientes'; });
  await page.evaluate(() => { const D = RutaApp._test.db(); const d = new Date().getDay() || 7; D.clientes.forEach(c => { if (!c.dias.includes(d)) c.dias.push(d); }); });
  await page.evaluate(() => { location.hash = '#inicio'; }); await page.waitForTimeout(100); await page.evaluate(() => { location.hash = '#clientes'; });
  await page.locator('[data-a="ord-modo"]').click();
  const ids = () => page.evaluate(() => [...document.querySelectorAll('.cl-list > .cli')].map(x => x.dataset.flipId));
  const a = await ids(); expect(a.length).toBeGreaterThan(2);
  await page.evaluate(() => { for (let i = 0; i < 2; i++) { const id = document.querySelectorAll('.cl-list > .cli')[i].dataset.flipId; document.querySelector('[data-flip-id="' + id + '"] [data-d="1"]').click(); } });
  await page.waitForTimeout(600);
  expect((await ids()).slice(0, 3)).toEqual([a[1], a[2], a[0]]); expect(await limpio(page)).toEqual([]);
});
test('movimiento: tocar algo en la misma pantalla no vuelve a animarla', async ({ page }) => {
  await entrar(page); await page.evaluate(() => { location.hash = '#clientes'; }); await page.waitForTimeout(500);
  const r = await page.evaluate(async () => { document.querySelector('[data-a="dia"][data-d="todos"]').click(); await new Promise(r => setTimeout(r, 20)); return getComputedStyle(document.querySelector('#view > *')).transform; });
  expect(r).toBe('none');
});
test('movimiento: sin GSAP la app funciona igual', async ({ page }) => {
  const e = []; page.on('pageerror', x => e.push(String(x))); await page.route('**/gsap.*.js', r => r.abort());
  await entrar(page); const { bar, total } = await vender(page); expect(bar).toBe(total); await confirmar(page);
  await expect(page.locator('.mov-ok')).toContainText(total); expect(await limpio(page)).toEqual([]); expect(e).toEqual([]);
});
