/* ================= Venta perdida (el cliente pidió y no había stock) ================= */
const desdeDias = n => fechaLocal(new Date(Date.now()-(n-1)*DIA_MS).toISOString());
const perdidasDe = (vid, desde) => (DB.perdidas||[]).filter(x=>(!vid || x.vid===vid) && (!desde || x.dia>=desde));
const perdidaHoy = (cid, sku) => (DB.perdidas||[]).find(x=>x.dia===hoy() && x.cid===cid && x.sku===sku && x.vid===DB.actual);
/* org: manual (botón «Lo pidió»), intento (quiso agregar sin stock), habitual (lo suele llevar y no había), catalogo (venía en el pedido del catálogo)
   udsMin: para «intento» y «habitual» se guarda la cantidad intentada, no se suma por cada toque */
const VP_ORG = {picking:['Faltó en el picking','#EA580C'], intento:['Intento sin stock','#D92D20'], habitual:['Suele llevarlo','#7C3AED'], catalogo:['Pedido del catálogo','#0891B2'], manual:['Lo pidió','#CA8A04']};
function anotarPerdida(sku, modo, org='manual', udsMin=0, cid=null, sumar=0){
  const p = prod(sku); cid = cid || carro?.clienteId; if (!p || !cid) return null;
  let x = (DB.perdidas||[]).find(y=>y.dia===hoy() && y.cid===cid && y.sku===sku && y.vid===DB.actual);
  if (!x){ x = {id:uid(), dia:hoy(), fecha:new Date().toISOString(), vid:DB.actual, cid, sku, desc:p.desc, uds:0, precio:precioVigente(p), org}; (DB.perdidas ||= []).push(x); }
  else if (org!=='habitual' && (x.org==='habitual' || !x.org)) x.org = org;
  if (sumar) x.uds = Math.max(0, x.uds + sumar); else if (udsMin) x.uds = Math.max(x.uds, udsMin); else x.uds += unidadesItem(1, modo, p.disp);
  if (x.uds<=0){ DB.perdidas = DB.perdidas.filter(y=>y!==x); guardar(); return null; }
  x.fecha = new Date().toISOString(); guardar(); return x;
}
function vpHabituales(cid, items){
  let n = 0;
  pedidoSugerido(cid).forEach(x=>{ const p = prod(x.sku); if (!p || items[x.sku]?.cant>0) return; if (x.de && x.n/x.de < 0.5) return;
    const st = stkVenta(x.sku); if (st.fisico >= unidadesItem(1, x.modo, p.disp)) return;
    if ((DB.perdidas||[]).some(y=>y.dia===hoy() && y.cid===cid && y.sku===x.sku)) return;
    anotarPerdida(x.sku, x.modo, 'habitual', unidadesItem(x.cant, x.modo, p.disp), cid); n++; });
  if (n) setTimeout(()=>toast(plural(n,'producto que el cliente suele llevar no estaba','productos que el cliente suele llevar no estaban')+' en stock: quedaron en Venta perdida.', 6000), 400);
  return n;
}
function resumenPerdidas(L){
  const m = {};
  L.forEach(x=>{ const r = (m[x.sku] ||= {sku:x.sku, desc:x.desc, uds:0, monto:0, clientes:new Set()}); r.uds += x.uds; r.monto += x.uds*(x.precio || prod(x.sku)?.precio || 0); r.clientes.add(x.cid); });
  return Object.values(m).sort((a,b)=>b.monto-a.monto);
}
function perdidasAlAbast(L){
  let n = 0;
  resumenPerdidas(L).forEach(r=>{ const p = prod(r.sku); if (!p) return; const env = ventaDe(p)!=='unidad' && p.disp>1; abastLinea(r.sku, env ? Math.ceil(r.uds/p.disp) : r.uds, env?'display':'unidad'); n++; });
  return n;
}
let perdPer = 7, perdOrg = '', perdVer = 'prod';
function vPerdidas(){
  const u = yo(); if (!u) return sinVendedor();
  const L0 = perdidasDe(DB.actual, perdPer ? desdeDias(perdPer) : null), L = L0.filter(x=>!perdOrg || (x.org||'manual')===perdOrg);
  const R = resumenPerdidas(L), tot = R.reduce((a,r)=>a+r.monto,0), pend = L.filter(x=>!x.alAbast).length;
  const mto = x => x.uds*(x.precio || prod(x.sku)?.precio || 0);
  const porOrg = {}; L0.forEach(x=>{ const k = x.org||'manual'; porOrg[k] = (porOrg[k]||0) + mto(x); }); const tot0 = Object.values(porOrg).reduce((a,b)=>a+b,0)||1;
  const cli0 = new Set(L.map(x=>x.cid)).size;
  /* barras por día */
  const nd = perdPer && perdPer<=30 ? Math.max(perdPer,7) : 14, dias = Array.from({length:nd},(_,i)=>fechaLocal(new Date(Date.now()-(nd-1-i)*DIA_MS)));
  const pd = {}; L.forEach(x=>{ pd[x.dia] = (pd[x.dia]||0) + mto(x); }); const mx = Math.max(1,...dias.map(d=>pd[d]||0));
  const maxR = Math.max(1, ...R.map(r=>r.monto));
  const orgDe = sku => { const o = {}; L.filter(x=>x.sku===sku).forEach(x=>{ o[x.org||'manual'] = 1; }); return Object.keys(o); };
  const filaP = r => { const p = prod(r.sku), st = stkVenta(r.sku);
    return `<li class="vp-it">${fotoHtml(r.sku,52)||''}<div class="vp-in"><div class="vp-r1"><b>${esc(r.desc)}</b><b class="tnum">${clp(r.monto)}</b></div>
      <div class="vp-bar"><i style="width:${(r.monto/maxR*100).toFixed(1)}%"></i></div>
      <div class="vp-r2 xs"><span class="tnum">${p&&p.disp>1?stockDU(r.uds,p.disp,envDe(p)):r.uds.toLocaleString('es-CL')+' un'}</span><span>· ${plural(r.clientes.size,'cliente')}</span>${orgDe(r.sku).map(k=>`<span class="vp-o" style="--k:${VP_ORG[k][1]}" title="${VP_ORG[k][0]}"></span>`).join('')}
        <span class="sk ${st.fisico>0?'sk-ok':'sk-cero'}" style="margin-left:auto">${st.fisico>0?'Hoy hay '+stockDU(st.fisico,p?.disp||1,p?envDe(p):'display'):'Sin stock'}</span>${st.transito?`<span class="sk sk-tr">En camino ${stockDU(st.transito,p?.disp||1,p?envDe(p):'display')}</span>`:''}</div></div></li>`; };
  const filaR = x => { const c = cli(x.cid), p = prod(x.sku), o = VP_ORG[x.org||'manual'];
    return `<li class="vp-reg" style="--k:${o[1]}"><span class="vp-oc">${esc(o[0])}</span><div class="vp-in"><div class="vp-r1"><b>${esc(c?.nombre||'Cliente')}</b><b class="tnum">${clp(mto(x))}</b></div>
      <span class="xs muted">${esc(x.desc)} · ${p&&p.disp>1?stockDU(x.uds,p.disp,envDe(p)):x.uds+' un'} · ${fechaDM(x.fecha||x.dia)} ${new Date(x.fecha||x.dia).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false})}${x.alAbast?' · ✓ pedido a la central':''}</span></div>
      <button type="button" class="vp-del" data-a="vp-del" data-id="${esc(x.id)}" aria-label="Borrar este registro">✕</button></li>`; };
  return `<div><h1>Venta perdida</h1><p class="muted small">Lo que dejaste de vender por no tener stock. Se anota solo cuando en el picking falta un producto, cuando intentas agregar algo sin stock, cuando el cliente no puede llevar lo que suele comprar, o cuando viene en un pedido del catálogo.</p></div>
  <div class="seg" role="group" aria-label="Período">${[[1,'Hoy'],[7,'7 días'],[30,'30 días'],[0,'Todo']].map(([k,t])=>`<button type="button" data-a="vp-per" data-v="${k}" aria-pressed="${perdPer===k}">${t}</button>`).join('')}</div>
  <section class="card vp-card">
    <div class="sc-kpi"><div><span class="xs muted">Dejaste de vender</span><b class="tnum" style="color:${tot?'#D92D20':'inherit'}">${clp(tot)}</b><span class="xs muted">${lblIva()}</span></div><div><span class="xs muted">Productos</span><b class="tnum">${R.length}</b><span class="xs muted">${plural(L.length,'registro')}</span></div><div><span class="xs muted">Clientes</span><b class="tnum">${cli0}</b><span class="xs muted">afectados</span></div></div>
    ${L0.length?`<div class="uv-bar" role="img" aria-label="Por origen">${Object.entries(VP_ORG).map(([k,[t,c]])=>porOrg[k]?`<i style="width:${(porOrg[k]/tot0*100).toFixed(1)}%;background:${c}" title="${t} ${clp(porOrg[k])}"></i>`:'').join('')}</div>
    <div class="cv-capas">${Object.entries(VP_ORG).filter(([k])=>porOrg[k]).map(([k,[t,c]])=>`<button type="button" class="cv-cap" data-a="vp-org" data-k="${k}" aria-pressed="${perdOrg===k}"><i style="--k:${c}"></i>${t} <b class="tnum">${clp(porOrg[k])}</b></button>`).join('')}</div>`:''}
    ${L.length?`<div class="vp-ch" aria-label="Venta perdida por día">${dias.map(d=>`<span title="${fechaDM(d)} · ${clp(pd[d]||0)}"><i style="height:${Math.max(pd[d]?6:2, Math.round((pd[d]||0)/mx*100))}%;${pd[d]?'':'opacity:.25'}"></i><small>${d===hoy()?'Hoy':Number(d.slice(8))}</small></span>`).join('')}</div>`:''}
  </section>
  ${cardLlego()}
  ${L.length?`<section class="card vp-card"><div class="sc-tabs" role="tablist"><button type="button" role="tab" class="${perdVer==='prod'?'on':''}" aria-selected="${perdVer==='prod'}" data-a="vp-ver" data-k="prod">Por producto <span>${R.length}</span></button><button type="button" role="tab" class="${perdVer==='reg'?'on':''}" aria-selected="${perdVer==='reg'}" data-a="vp-ver" data-k="reg">Registros <span>${L.length}</span></button></div>
    ${perdVer==='prod'?`<ul class="vp-l">${R.map(filaP).join('')}</ul>`:`<ul class="vp-l">${[...L].sort((a,b)=>String(b.fecha||b.dia).localeCompare(String(a.fecha||a.dia))).map(filaR).join('')}</ul>`}
    ${pend?`<button class="btn primary" type="button" data-a="vp-abast">Agregar ${plural(R.length,'producto')} al pedido a la central</button>`:'<p class="xs muted">Todo lo de este período ya se sumó a un pedido a la central.</p>'}</section>`
  :'<section class="card"><div class="empty"><h3>Sin ventas perdidas</h3><p>'+(perdOrg?'Nada con este origen en el período.':'No dejaste de vender nada por falta de stock en este período.')+'</p></div></section>'}
  <section class="card"><label style="display:flex;gap:12px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="vp-auto" ${DB.vpAuto!==false?'checked':''} style="width:22px;height:22px;margin-top:2px;flex:none"><span style="min-width:0"><b>Anotar automáticamente</b><br><span class="small muted">Lo que falta en el picking, al intentar agregar algo sin stock, al cerrar un pedido sin lo que el cliente suele llevar y con los pedidos del catálogo.</span></span></label></section>`;
}

