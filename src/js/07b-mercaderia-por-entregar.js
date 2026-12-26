/* ================= Mercadería por entregar (2.168) =================
   Caso: el cliente compra 10 Pan Bauducco, se entregan 5 y se cobran las 10. Quedan 5 «por entregar».
   Dato: p.pte = { sku: {u, total, mot, desde, prometida, log:[...]} }
     mot 'camion' → las 5 están en el camión, apartadas para el cliente (vuelven al stock físico, reservadas)
     mot 'falta'  → no había: se entregan cuando llegue stock
   Stock: la venta ya descontó las 10. Al registrar:
     · 'camion': +5 al físico (siguen en el camión, apartadas)  · 'falta': sin movimiento (no estaban)
   Al entregar después, se descuentan del stock (en ambos casos). Las unidades por entregar quedan reservadas:
   no se pueden vender a otro cliente.
   Alarmas: Inicio (atrasadas en rojo, «ya hay stock» en verde), al abrir un pedido para ese cliente, Mi stock,
   Abastecimiento (lo que falta pedir a la central), documentos y mensaje al cliente. */
const pteDe = (p, sku) => (p && p.pte && p.pte[sku] && p.pte[sku].u>0) ? p.pte[sku] : null;
const pteU = (p, sku) => pteDe(p, sku)?.u || 0;
const tienePte = p => !!p && vigente(p) && !!p.pte && Object.values(p.pte).some(x=>x.u>0);
/* unidades que faltan por entregar de una línea (parcial o completa) */
const udsPendLinea = (p, l) => { const x = pteDe(p, l.sku); if (x) return x.u; return lineaPend(p, l) ? unidadesItem(l.cant, l.modo, l.disp) : 0; };
function pteLista(vid){
  const L = [];
  DB.pedidos.forEach(p=>{ if (!tienePte(p) || (vid && p.vendedorId!==vid)) return;
    Object.entries(p.pte).forEach(([sku, x])=>{ if (x.u>0) L.push({p, sku, x, c:cli(p.clienteId), l:p.items.find(i=>i.sku===sku)}); }); });
  return L.sort((a,b)=>(a.x.prometida||a.x.desde).localeCompare(b.x.prometida||b.x.desde));
}
const pteReservado = (vid, sku) => pteLista(vid).filter(r=>r.sku===sku).reduce((a,r)=>a+r.x.u, 0);
const pteDias = x => Math.floor((Date.now() - new Date(x.desde).getTime())/864e5);
const pteAtrasada = x => x.prometida ? x.prometida < hoy() : pteDias(x) >= 2;
const pteListo = r => (stkVer(r.p.vendedorId, r.sku).fisico||0) >= r.x.u;
const pteMotTx = m => m==='camion' ? 'apartadas en el camión' : 'no había en el camión';

/* ---------- registrar entrega parcial ---------- */
let pteForm = null;   // {pid, sku, ent, mot, prom}
function pteFormHtml(p, l){
  const f = pteForm, tot = unidadesItem(l.cant, l.modo, l.disp), ent = Math.max(0, Math.min(tot-1, Number(f.ent)||0)), falta = tot - ent;
  return `<div class="pte-f" role="group" aria-label="Entrega parcial de ${esc(l.desc)}">
    <label class="field"><span><b>¿Cuántas unidades entregaste?</b> (de ${tot.toLocaleString('es-CL')} vendidas)</span>
      <div class="pte-q"><button type="button" data-a="pte-menos" aria-label="Una menos">−</button><input class="input num" id="pte-ent" type="number" inputmode="numeric" min="0" max="${tot-1}" value="${ent}"><button type="button" data-a="pte-mas" aria-label="Una más">+</button></div></label>
    <div class="pte-res"><span>Se cobran <b>${tot.toLocaleString('es-CL')}</b></span><span>Entregadas <b>${ent.toLocaleString('es-CL')}</b></span><span class="pte-falta">Por entregar <b>${falta.toLocaleString('es-CL')}</b></span></div>
    <fieldset class="pte-mot"><legend class="small"><b>Las ${falta.toLocaleString('es-CL')} que faltan…</b></legend>
      <label><input type="radio" name="pte-mot" value="falta" ${f.mot!=='camion'?'checked':''}><span><b>No había en el camión</b><small>Se entregan cuando llegue stock. Quedan reservadas apenas llegue.</small></span></label>
      <label><input type="radio" name="pte-mot" value="camion" ${f.mot==='camion'?'checked':''}><span><b>Están en el camión, se entregan después</b><small>Vuelven a tu stock apartadas para este cliente: no se pueden vender a otro.</small></span></label></fieldset>
    <label class="field"><span>¿Cuándo se las entregas? (opcional)</span><input class="input" id="pte-prom" type="date" min="${hoy()}" value="${esc(f.prom||'')}"></label>
    <div class="row"><button class="btn primary" type="button" data-a="pte-guardar">Guardar entrega parcial</button><button class="btn ghost" type="button" data-a="pte-cancelar">Cancelar</button></div></div>`;
}
function pteRegistrar(p, sku, ent, mot, prom){
  const l = p.items.find(i=>i.sku===sku); if (!l) return;
  const tot = unidadesItem(l.cant, l.modo, l.disp); ent = Math.max(0, Math.min(tot-1, Math.floor(ent)));
  const falta = tot - ent, ahora = new Date().toISOString(), c = cli(p.clienteId);
  /* si ya había un registro, se deshace primero su efecto en el stock */
  const prev = pteDe(p, sku); if (prev && prev.mot==='camion') movStock(p.vendedorId, sku, 'por-entregar', -prev.u, 0, p.id, 'ajuste de entrega parcial');
  if (mot==='camion') movStock(p.vendedorId, sku, 'por-entregar', falta, 0, p.id, 'apartado para '+(c?.nombre||'cliente'));
  (p.pte ||= {})[sku] = {u:falta, total:tot, mot, desde: prev?.desde || ahora, prometida: prom||'', log:(prev?.log||[]).concat([{fecha:ahora, por:DB.actual, acc:'parcial', ent, falta, mot}])};
  /* la línea cuenta como pendiente mientras falten unidades */
  const e = entregaDe(p), todos = p.items.map(i=>i.sku);
  let pend = e.estado==='pendiente' ? (Array.isArray(e.pend) ? e.pend.slice() : todos.slice()) : [];
  if (!pend.includes(sku)) pend.push(sku);
  p.entrega = {estado:'pendiente', prometida: prom || e.prometida || '', por:e.por||DB.actual, pend, log:e.log};
  guardar();
}
/* entregar lo que falta (todo o una parte); descuenta del stock */
function pteEntregar(p, sku, u){
  const x = pteDe(p, sku); if (!x) return 'No hay unidades por entregar.';
  u = Math.min(x.u, Math.max(1, Math.floor(u || x.u)));
  const fis = stkVer(p.vendedorId, sku).fisico||0;
  if (fis < u) return 'No alcanza el stock: tienes '+fis.toLocaleString('es-CL')+' de '+(prod(sku)?.desc||sku)+' y faltan '+u.toLocaleString('es-CL')+'. Recíbelo en Abastecimiento o con un traspaso.';
  const ahora = new Date().toISOString();
  movStock(p.vendedorId, sku, 'entrega-pendiente', -u, 0, p.id, 'entrega pendiente a '+(cli(p.clienteId)?.nombre||'cliente'));
  x.u -= u; x.log.push({fecha:ahora, por:DB.actual, acc:'entrega', u});
  if (x.u<=0){ x.entregado = ahora; }
  if (!pteDe(p, sku)){
    const e = entregaDe(p), pend = (Array.isArray(e.pend) ? e.pend : p.items.map(i=>i.sku)).filter(s=>s!==sku);
    p.entrega = pend.length ? {estado:'pendiente', prometida:e.prometida||'', por:e.por||DB.actual, pend, log:e.log} : {estado:'entregado', fecha:ahora, por:DB.actual, log:e.log};
  }
  guardar(); return '';
}
/* entregar todo lo pendiente de un pedido (Marcar todo entregado / Reparto). Devuelve texto de error o '' */
function pteEntregarTodo(p){
  if (!tienePte(p)) return '';
  const falta = Object.entries(p.pte).filter(([s,x])=>x.u>0 && (stkVer(p.vendedorId, s).fisico||0) < x.u);
  if (falta.length) return 'No alcanza el stock para entregar '+falta.map(([s,x])=>x.u+' '+(prod(s)?.desc||s)).join(', ')+'.';
  Object.keys(p.pte).forEach(s=>{ if (pteU(p, s)) pteEntregar(p, s); }); return '';
}
/* anular un pedido con unidades por entregar: corrige lo que la anulación devolverá de más */
function pteAntesDeAnular(p){
  if (!p.pte) return;
  Object.entries(p.pte).forEach(([s,x])=>{ if (x.u>0) movStock(p.vendedorId, s, 'por-entregar', -x.u, 0, p.id, 'anulación: no entregadas'); x.u = 0; });
}

/* ---------- textos ---------- */
function pteTextoCliente(p){
  const c = cli(p.clienteId) || {}, L = pteLista().filter(r=>r.p.id===p.id), e = DB.empresa || {};
  const R = ['Hola '+(c.nombre||'')+', te escribimos por tu pedido *'+nroDoc(p)+'* del '+fechaDMA(fechaLocal(p.fecha))+'.', '', 'Te quedamos debiendo:'];
  L.forEach(r=>R.push('• *'+r.x.u.toLocaleString('es-CL')+' un* de '+(r.l?.desc||prod(r.sku)?.desc||r.sku)+' (entregamos '+(r.x.total-r.x.u).toLocaleString('es-CL')+' de '+r.x.total.toLocaleString('es-CL')+')'));
  const pr = L.map(r=>r.x.prometida).filter(Boolean).sort()[0];
  R.push('', (p.pagado?'Ya están pagadas. ':'Están incluidas en tu factura. ')+(pr?'Te las entregamos el *'+fechaDMA(pr)+'*.':'Te avisamos apenas las tengamos.'), '', 'Gracias por tu paciencia.'+(e.nombre?' · '+e.nombre:'')+(yo()?.nombre?' · '+yo().nombre:''));
  return R.join('\n');
}
const pteUrlWa = p => { const c = cli(p.clienteId) || {}; const f = c.fono && esCelular(c.fono) ? fonoDig(c.fono) : ''; return 'https://wa.me/'+f+'?text='+encodeURIComponent(pteTextoCliente(p)); };

/* ---------- alarmas ---------- */
function ptePuedeVer(r){ const u = yo(); return esAdmin() || r.p.vendedorId===DB.actual || (u?.ruta && r.c?.ruta===u.ruta); }
function ptePill(r){ return pteAtrasada(r.x) ? `<span class="pill bad">${r.x.prometida?'Atrasada desde '+fechaDMA(r.x.prometida).slice(0,5):'Hace '+plural(pteDias(r.x),'día')}</span>` : pteListo(r) ? '<span class="pill ok">Ya hay stock</span>' : `<span class="pill warn">${r.x.prometida?'Para el '+fechaDMA(r.x.prometida).slice(0,5):'Esperando stock'}</span>`; }
function pteFila(r, conCli){
  const sin = !pteListo(r), fis = stkVer(r.p.vendedorId, r.sku).fisico||0;
  return `<li class="pte-it ${pteAtrasada(r.x)?'tarde':''} ${pteListo(r)?'listo':''}"><div class="pte-in">${conCli?`<b>${esc(r.c?.nombre||'—')}</b>`:''}<span class="pte-pd"><b class="tnum">${r.x.u.toLocaleString('es-CL')} un</b> · ${esc(r.l?.desc||prod(r.sku)?.desc||r.sku)}</span>
    <span class="xs muted">${esc(nroDoc(r.p))} · ${fechaCorta(r.p.fecha)} · ${r.p.pagado?'cobrado':'facturado'} · ${esc(pteMotTx(r.x.mot))}${sin?' · stock '+fis.toLocaleString('es-CL'):''}</span></div>
    <div class="pte-ac">${ptePill(r)}<button class="btn sm ${pteListo(r)?'primary':''}" type="button" data-a="pte-entregar" data-id="${esc(r.p.id)}" data-sku="${esc(r.sku)}" ${pteListo(r)?'':'disabled title="Sin stock suficiente"'}>Entregar</button></div></li>`;
}
function cardPorEntregar(){
  if (!yo()) return '';
  const L = pteLista().filter(ptePuedeVer); if (!L.length) return '';
  const tarde = L.filter(r=>pteAtrasada(r.x)), listos = L.filter(pteListo), clis = new Set(L.map(r=>r.p.clienteId)).size, uds = L.reduce((a,r)=>a+r.x.u,0);
  const val = L.reduce((a,r)=>a + (r.l ? r.x.u * (r.l.precio||0) : 0), 0);
  return `<section class="card pte-card ${tarde.length?'alarma':''}" aria-labelledby="pte-t"><div class="row between"><h2 id="pte-t"><span class="pte-bell" aria-hidden="true">🔔</span>Mercadería por entregar</h2>${tarde.length?`<span class="pill bad">${tarde.length} atrasada${tarde.length>1?'s':''}</span>`:''}</div>
    <p class="small" style="margin:0">Debes <b>${uds.toLocaleString('es-CL')} un</b> a <b>${plural(clis,'cliente')}</b> (≈ ${clp(val)} ya facturados).${listos.length?` <b class="ok-t">${plural(listos.length,'entrega lista','entregas listas')}</b>: ya tienes el stock.`:''}</p>
    <ul class="pte-ls">${L.slice(0,6).map(r=>pteFila(r, true)).join('')}</ul>
    ${L.length>6?`<a class="small" href="#stock">Ver las ${L.length} en Mi stock →</a>`:''}</section>`;
}
/* 2.185: todo lo que se le debe a un cliente: entregas parciales y productos marcados para «otro día».
   menosPid: pedido recién guardado (lo que quedó pendiente ahí ya lo sabe el vendedor) */
function pteDeudaCliente(cid, menosPid){
  const L = []; DB.pedidos.forEach(p=>{ if (p.clienteId!==cid || p.id===menosPid || !pendEntrega(p) || !ptePuedeVer({p, c:cli(cid)})) return;
    p.items.filter(l=>lineaPend(p,l)).forEach(l=>{ const u = udsPendLinea(p,l); if (u>0) L.push({p, l, u}); }); });
  return L;
}
function pteTagCli(cid){
  const L = pteDeudaCliente(cid); if (!L.length) return '';
  return `<span class="tag venc" title="Mercadería vendida que falta entregar">🚚 Por entregar ${L.reduce((a,x)=>a+x.u,0).toLocaleString('es-CL')} un</span>`;
}
/* Alerta al marcar la atención (vendiste o «No compró»): estás en el local y hay productos que entregar */
function pteAvisoVisita(cid, menosPid){
  const L = pteDeudaCliente(cid, menosPid); if (!L.length) return;
  try { navigator.vibrate && navigator.vibrate([200,100,200]); } catch(_){}
  const tx = L.slice(0,5).map(x=>'• '+x.u.toLocaleString('es-CL')+' un de '+x.l.desc).join('\n')+(L.length>5?'\n• y '+plural(L.length-5,'producto')+' más':'');
  setTimeout(()=>confirmar('🔔 Falta entregar a '+(cli(cid)?.nombre||'este cliente'), 'Ya está vendido y sigue pendiente:\n'+tx+'\n\n¿Lo entregas ahora que estás en el local?', ()=>{
    const p = L[0].p; if (repParadas().some(r=>r.c.id===cid)){ repAbierta = cid; irA('reparto'); setTimeout(()=>document.querySelector('.rp-p.ab')?.scrollIntoView({block:'center'}), 80); }
    else { docSel = p.id; docVolver = vistaActual(); docAbrir = true; irA('documentos'); } }, 'Ver y entregar', 'Ahora no'), 350);
}
/* aviso al abrir un pedido para un cliente al que se le debe mercadería */
function bannerPteCliente(cid){
  const L = pteLista().filter(r=>r.p.clienteId===cid), O = pteDeudaCliente(cid).filter(x=>!pteDe(x.p, x.l.sku));
  if (!L.length && !O.length) return '';
  if (O.length) return `<div class="alerta pte-ban" role="alert"><b>🔔 A este cliente le falta recibir mercadería</b>
    <ul class="pte-ls">${L.map(r=>pteFila(r, false)).join('')}${O.map(x=>`<li class="pte-it"><div class="pte-in"><span class="pte-pd"><b class="tnum">${x.u.toLocaleString('es-CL')} un</b> · ${esc(x.l.desc)}</span><span class="xs muted">${esc(nroDoc(x.p))} · ${fechaCorta(x.p.fecha)} · quedó para otro día</span></div><div class="pte-ac"><button class="btn sm primary" type="button" data-a="ent-linea" data-id="${esc(x.p.id)}" data-sku="${esc(x.l.sku)}">Entregar</button></div></li>`).join('')}</ul>
    <span class="xs">Aprovecha esta visita para entregarla. Ya está vendida: no se cobra de nuevo.</span></div>`;
  return `<div class="alerta pte-ban" role="alert"><b>🔔 A este cliente le debes mercadería</b>
    <ul class="pte-ls">${L.map(r=>pteFila(r, false)).join('')}</ul>
    <span class="xs">Aprovecha esta visita para entregarla. Ya está ${L.every(r=>r.p.pagado)?'cobrada':'facturada'}.</span></div>`;
}
/* Mi stock: lo apartado y lo que falta para cumplir */
function cardApartado(){
  const u = yo(); if (!u) return '';
  const L = pteLista(DB.actual); if (!L.length) return '';
  const porSku = {}; L.forEach(r=>{ (porSku[r.sku] ||= []).push(r); });
  return `<section class="card pte-card" aria-labelledby="pte-st"><h2 id="pte-st">🔔 Apartado para entregar</h2><p class="xs muted" style="margin:0">Estas unidades ya están vendidas: no se pueden vender a otro cliente.</p>
    <ul class="pte-sk">${Object.entries(porSku).map(([sku, rs])=>{ const res = rs.reduce((a,r)=>a+r.x.u,0), fis = stkVer(DB.actual, sku).fisico||0, falta = Math.max(0, res-fis);
      return `<li><div><b>${esc(prod(sku)?.desc||sku)}</b><span class="xs muted">${rs.map(r=>esc(r.c?.nombre||'—')+' '+r.x.u).join(' · ')}</span></div><div class="r"><b>${res.toLocaleString('es-CL')} un</b><span class="xs ${falta?'bad-t':'ok-t'}">${falta?'faltan '+falta.toLocaleString('es-CL'):'cubierto'}</span></div></li>`; }).join('')}</ul></section>`;
}
/* Abastecimiento: pedir a la central lo que falta para cumplir */
function ptesFaltantes(){
  const L = pteLista(DB.actual), por = {};
  L.forEach(r=>{ por[r.sku] = (por[r.sku]||0) + r.x.u; });
  return Object.entries(por).map(([sku, res])=>({sku, res, falta: Math.max(0, res - (stkVer(DB.actual, sku).fisico||0))})).filter(x=>x.falta>0);
}
function cardPteAbast(){
  const F = ptesFaltantes(); if (!F.length) return '';
  return `<section class="card pte-card alarma"><div class="row between"><h2>🔔 Te falta para cumplir entregas</h2><span class="pill bad">${plural(F.length,'producto')}</span></div>
    <p class="xs muted" style="margin:0">Mercadería vendida y no entregada que no tienes en el camión.</p>
    <ul class="pte-sk">${F.map(x=>`<li><div><b>${esc(prod(x.sku)?.desc||x.sku)}</b><span class="xs muted">comprometidas ${x.res.toLocaleString('es-CL')} · en camión ${(stkVer(DB.actual,x.sku).fisico||0).toLocaleString('es-CL')}</span></div><div class="r"><b class="bad-t">faltan ${x.falta.toLocaleString('es-CL')} un</b></div></li>`).join('')}</ul>
    <button class="btn primary" type="button" data-a="pte-abast">Agregar al pedido a la central</button></section>`;
}

/* ---------- acciones ---------- */
function pteAccion(a, el){
  const id = el.dataset.id, sku = el.dataset.sku;
  switch (a){
    case 'pte-abrir': { const p = DB.pedidos.find(x=>x.id===id), l = p?.items.find(i=>i.sku===sku); if (!l) return true; const x = pteDe(p, sku), tot = unidadesItem(l.cant,l.modo,l.disp);
      pteForm = {pid:id, sku, ent: x ? tot - x.u : Math.max(0, Math.floor(tot/2)), mot: x?.mot || 'falta', prom: x?.prometida || ''}; render(); setTimeout(()=>{ const i = $('#pte-ent'); if (i){ i.focus(); i.select?.(); } }, 40); return true; }
    case 'pte-cancelar': pteForm = null; render(); return true;
    case 'pte-mas': case 'pte-menos': { const p = DB.pedidos.find(x=>x.id===pteForm?.pid), l = p?.items.find(i=>i.sku===pteForm.sku); if (!l) return true; const tot = unidadesItem(l.cant,l.modo,l.disp);
      pteForm.ent = Math.max(0, Math.min(tot-1, (Number(pteForm.ent)||0) + (a==='pte-mas'?1:-1))); render(); return true; }
    case 'pte-guardar': { const f = pteForm, p = DB.pedidos.find(x=>x.id===f?.pid); if (!p) return true;
      f.ent = Number($('#pte-ent')?.value ?? f.ent) || 0; f.prom = $('#pte-prom')?.value || f.prom; f.mot = document.querySelector('input[name="pte-mot"]:checked')?.value || f.mot;
      pteRegistrar(p, f.sku, f.ent, f.mot, f.prom); const x = pteDe(p, f.sku); pteForm = null; render();
      toast('Registrado: entregaste '+(x.total-x.u).toLocaleString('es-CL')+' de '+x.total.toLocaleString('es-CL')+'. Quedan '+x.u.toLocaleString('es-CL')+' por entregar'+(x.mot==='camion'?' (apartadas en tu stock).':'.'), 7000); return true; }
    case 'pte-entregar': { const p = DB.pedidos.find(x=>x.id===id); if (!p) return true; const x = pteDe(p, sku), u = x?.u, d = prod(sku)?.desc || sku;
      const err = pteEntregar(p, sku); render(); toast(err || ('✓ Entregadas '+u.toLocaleString('es-CL')+' un de '+d+' a '+(cli(p.clienteId)?.nombre||'cliente')+'.'), err?8000:5000); return true; }
    case 'pte-wa': { const p = DB.pedidos.find(x=>x.id===id); if (p) window.open(pteUrlWa(p), '_blank', 'noopener'); return true; }
    case 'pte-abast': { const F = ptesFaltantes(), b = abastBorrador(true);
      F.forEach(x=>{ const pr = prod(x.sku), disp = Number(pr?.disp)||1, cj = Math.ceil(x.falta/disp); let l = b.lineas.find(i=>i.sku===x.sku);
        if (!l){ l = {sku:x.sku, desc:pr?.desc||x.sku, cant:0, modo:disp>1?'display':'unidad', disp}; b.lineas.push(l); }
        const ya = unidadesItem(l.cant, l.modo, disp), necesita = x.falta; if (ya < necesita) l.cant = l.modo==='display' ? Math.max(l.cant, cj) : Math.max(l.cant, necesita); });
      guardar(); render(); toast(plural(F.length,'producto agregado','productos agregados')+' al pedido a la central para cumplir entregas.'); return true; }
  }
  return false;
}
/* 2.186: al escribir la cantidad se actualizan los números sin redibujar. Antes, al salir del campo se redibujaba la pantalla
   justo cuando se tocaba «Guardar entrega parcial» y ese primer toque se perdía. */
function pteRefrescar(inp){
  const max = Number(inp.max)||0, ent = Math.max(0, Math.min(max, Math.floor(Number(inp.value)||0))), falta = max + 1 - ent, f = inp.closest('.pte-f');
  pteForm.ent = ent; if (document.activeElement!==inp) inp.value = ent;
  const b = f ? f.querySelectorAll('.pte-res b') : []; if (b.length===3){ b[1].textContent = ent.toLocaleString('es-CL'); b[2].textContent = falta.toLocaleString('es-CL'); }
  const lg = f && f.querySelector('.pte-mot legend b'); if (lg) lg.textContent = 'Las '+falta.toLocaleString('es-CL')+' que faltan…';
}
document.addEventListener('input', e=>{ if (pteForm && e.target.id==='pte-ent') pteRefrescar(e.target); });
document.addEventListener('change', e=>{ if (!pteForm) return; if (e.target.id==='pte-ent') pteRefrescar(e.target); if (e.target.name==='pte-mot') pteForm.mot = e.target.value; if (e.target.id==='pte-prom') pteForm.prom = e.target.value; });
