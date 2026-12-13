/* ================= Merma, devoluciones y conteo de stock ================= */
const MERMA_TIPOS = {vencido:'Vencido', quebrado:'Quebrado o dañado', devolucion:'Devolución de cliente', otro:'Otro'};
let mermaTab = 'registro', mermaPer = 'hoy', conteoVals = {}, conteoQ = '', dashProdV = 'venta';
const mermasVis = () => (DB.mermas||[]).filter(m=>!m.anulada && (esAdmin() || m.vendedorId===DB.actual));
function mermaEnPer(m, per){ const d = fechaLocal(m.fecha), h = hoy(); if (per==='hoy') return d===h; if (per==='semana') return d >= fechaLocal(new Date(Date.now()-6*DIA_MS).toISOString()); if (per==='mes') return d.slice(0,7)===h.slice(0,7); return true; }
const valorMerma = m => m.uds * (m.costo>0 ? m.costo : (m.precio||0));
function opcionesMerma(q){
  const mio = DB.stock[DB.actual] || {}, n = norm(q||'');
  const L = DB.productos.filter(p=>!n || norm(textoBusq(p)).includes(n)).slice(0,150);
  return '<option value="">Elige el producto…</option>' + L.map(p=>`<option value="${esc(p.sku)}">${esc(p.desc)} · stock ${(mio[p.sku]?.fisico||0).toLocaleString('es-CL')} un</option>`).join('');
}
function vMermaRegistro(){
  const hoyM = (DB.mermas||[]).filter(m=>!m.anulada && m.vendedorId===DB.actual && fechaLocal(m.fecha)===hoy());
  const clis = DB.clientes.filter(c=>!yo()?.ruta || c.ruta===yo().ruta).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre)));
  return `<section class="card"><h2>Registrar merma o devolución</h2>
    <p class="small muted">Rebaja el producto de tu stock y queda anotado en el cierre del día.</p>
    <form id="f-merma" class="grid2" autocomplete="off">
      <div class="field" style="grid-column:1/-1"><label for="mer-q">Buscar producto</label><input class="input" id="mer-q" type="search" placeholder="Nombre o SKU"></div>
      <div class="field" style="grid-column:1/-1"><label for="mer-sku">Producto</label><select class="input" id="mer-sku">${opcionesMerma('')}</select></div>
      <div class="field"><label for="mer-tipo">Motivo</label><select class="input" id="mer-tipo">${Object.entries(MERMA_TIPOS).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select></div>
      <div class="field"><label for="mer-cant">Cantidad</label><input class="input num" id="mer-cant" inputmode="numeric" placeholder="Ej: 3"></div>
      <div class="field"><label for="mer-modo">En</label><select class="input" id="mer-modo"><option value="unidad">Unidades</option><option value="display">Display o caja</option></select></div>
      <div class="field"><label for="mer-cli">Cliente (si aplica)</label><select class="input" id="mer-cli"><option value="">—</option>${clis.map(c=>`<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></div>
      <div class="field" style="grid-column:1/-1"><label for="mer-nota">Nota (opcional)</label><input class="input" id="mer-nota" placeholder="Ej: vencido el 10/11, lote 4"></div>
      <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Registrar y rebajar stock</button></div>
    </form></section>
    ${hoyM.length?`<section class="card"><h2>Registrado hoy</h2>${hoyM.slice().reverse().map(m=>`<div class="total-line"><span>${esc(m.desc)}<br><span class="xs muted">${m.uds.toLocaleString('es-CL')} un · ${esc(MERMA_TIPOS[m.tipo]||m.tipo)}${m.clienteId&&cli(m.clienteId)?' · '+esc(cli(m.clienteId).nombre):''}${m.nota?' · '+esc(m.nota):''}</span></span><button class="btn sm ghost" type="button" data-a="mer-anular" data-id="${esc(m.id)}">Anular</button></div>`).join('')}</section>`:''}`;
}
function vMermaReporte(){
  const L = mermasVis().filter(m=>mermaEnPer(m, mermaPer));
  const tot = L.reduce((a,m)=>a+valorMerma(m),0), uds = L.reduce((a,m)=>a+m.uds,0);
  const porTipo = {}, porProd = {};
  L.forEach(m=>{ (porTipo[m.tipo] ||= {u:0,v:0}); porTipo[m.tipo].u += m.uds; porTipo[m.tipo].v += valorMerma(m); (porProd[m.sku] ||= {t:m.desc,u:0,v:0}); porProd[m.sku].u += m.uds; porProd[m.sku].v += valorMerma(m); });
  const top = Object.values(porProd).sort((a,b)=>b.v-a.v).slice(0,15);
  return `<section class="card"><div class="row between"><h2>Reporte de merma</h2><div class="seg" role="group" aria-label="Período">${[['hoy','Hoy'],['semana','7 días'],['mes','Mes'],['todo','Todo']].map(([k,t])=>`<button type="button" data-a="mer-per" data-v="${k}" aria-pressed="${mermaPer===k}">${t}</button>`).join('')}</div></div>
    <div class="mes-big"><b class="tnum">${clp(tot)}</b><span>${uds.toLocaleString('es-CL')} un perdidas o devueltas${esAdmin()?' · todas las rutas':''}</span></div>
    ${L.length?`<h3 style="margin:14px 0 6px">Por motivo</h3>${Object.entries(porTipo).sort((a,b)=>b[1].v-a[1].v).map(([k,x])=>`<div class="total-line"><span>${esc(MERMA_TIPOS[k]||k)} <span class="xs muted">${x.u.toLocaleString('es-CL')} un</span></span><span class="num">${clp(x.v)}</span></div>`).join('')}
    <h3 style="margin:14px 0 6px">Productos con más merma</h3>${top.map(x=>`<div class="total-line"><span>${esc(nomProd(x.t))} <span class="xs muted">${x.u.toLocaleString('es-CL')} un</span></span><span class="num">${clp(x.v)}</span></div>`).join('')}`:'<p class="small muted">Sin mermas en este período.</p>'}
    <p class="xs muted">Valor a costo si el producto tiene costo cargado; si no, a precio de venta (con las mismas reglas de IVA de los precios).</p></section>`;
}
