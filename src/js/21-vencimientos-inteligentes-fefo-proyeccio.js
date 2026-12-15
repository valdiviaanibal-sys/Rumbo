/* ================= 2.118: Vencimientos inteligentes (FEFO, proyección y a quién ofrecer) ================= */
let vencOfAbierta = null;
function vencConsumir(sku, uds, pid){
  let r = uds; const L = vencMios().filter(x=>x.sku===sku && (x.cant||0)>0);
  for (const x of L){ if (r<=0) break; const q = Math.min(x.cant, r); x.cant -= q; x.vendidas = (x.vendidas||0) + q; r -= q; if (x.cant<=0){ x.cant = 0; x.agotado = new Date().toISOString(); x.agotadoPed = pid; } }
  try { solSincronizarTodo(); } catch(_){}
}
function ritmoSku(sku, dias=30){
  const desde = Date.now()-dias*DIA_MS; let u = 0;
  DB.pedidos.forEach(p=>{ if (!vigente(p) || p.anterior || p.vendedorId!==DB.actual || new Date(p.fecha).getTime()<desde) return; p.items.forEach(l=>{ if (l.sku===sku) u += unidadesItem(l.cant,l.modo,l.disp); }); });
  return u/dias;
}
function compradoresSku(sku){
  const desde = Date.now()-90*DIA_MS, M = new Map(), dHoy = hoyDia();
  DB.pedidos.forEach(p=>{ if (!vigente(p) || p.anterior || new Date(p.fecha).getTime()<desde) return; const l = p.items.find(x=>x.sku===sku); if (!l) return; const c = cli(p.clienteId); if (!c || c.activo===false) return;
    let m = M.get(c.id); if (!m){ m = {c, veces:0, uds:0, ult:p.fecha, cant:l.cant, modo:l.modo}; M.set(c.id, m); } m.veces++; m.uds += unidadesItem(l.cant,l.modo,l.disp); if (p.fecha>m.ult){ m.ult = p.fecha; m.cant = l.cant; m.modo = l.modo; } });
  return [...M.values()].map(m=>({...m, hoy:(m.c.dias||[]).includes(dHoy), dias:Math.round((Date.now()-new Date(m.ult).getTime())/DIA_MS)})).filter(m=>m.dias>=3)
    .sort((a,b)=>(b.hoy-a.hoy) || b.uds-a.uds).slice(0,6);
}
function ofertaVigente(sku){ return (DB.solOfertas||[]).find(o=>o.sku===sku && o.estado==='aprobada' && (!o.hasta || o.hasta>=hoy())); }
function textoOfrecer(c, x, p){
  const of = ofertaVigente(x.sku), nom = c.contacto ? c.contacto.split(' ')[0] : c.nombre;
  return 'Hola '+nom+' 👋 Tengo '+p.desc+(of?' en oferta a '+clp(of.ofertaPrecio)+' c/u (antes '+clp(p.precio)+')':'')+'. Vence el '+fechaDMA(x.fecha)+', ideal para rotar rápido. ¿Te dejo en tu próximo pedido?\n— '+((yo()||{}).nombre||'');
}
function vencProyHtml(x, d){
  const p = prod(x.sku); if (!p) return '';
  const v = ritmoSku(x.sku), cant = x.cant||0, dv = Math.max(0, d);
  let proy = '';
  if (cant>0){ if (v<=0) proy = `<div class="vp-proy mal"><b>⚠️ Sin ventas en 30 días</b><span>Al ritmo actual no se vende antes de vencer. Ofrécelo o pide precio de oferta.</span></div>`;
    else { const diasV = cant/v, sobra = Math.max(0, Math.round(cant - v*dv)), pct = Math.min(100, Math.round(v*dv/cant*100));
      proy = `<div class="vp-proy ${sobra?'mal':'ok'}"><b>${sobra?'⚠️ Te sobrarían ~'+sobra.toLocaleString('es-CL')+' un al vencer':'✓ Alcanzas a venderlo'}</b><span>Vendes ~${numTxt(v, v<10?1:0)} un/día · el lote dura ${diasV>365?'más de un año':'~'+plural(Math.ceil(diasV),'día')} y vence en ${plural(Math.max(0,d),'día')}</span><div class="vp-pb"><i style="width:${pct}%"></i></div></div>`; } }
  const C = compradoresSku(x.sku), ab = vencOfAbierta===x.id, of = ofertaVigente(x.sku);
  if (!C.length) return proy;
  return proy+`<div class="vo"><button type="button" class="vo-h" data-a="vo-ver" data-id="${esc(x.id)}" aria-expanded="${ab}"><span>🎯 <b>A quién ofrecerlo</b> · ${plural(C.length,'cliente')}${C.some(m=>m.hoy)?' · '+C.filter(m=>m.hoy).length+' hoy en ruta':''}</span><span aria-hidden="true">${ab?'▾':'▸'}</span></button>
    ${ab?`<ul class="vo-l">${C.map(m=>{ const cel = m.c.fono && esCelular(m.c.fono); return `<li><div><b>${esc(m.c.nombre)}</b>${m.hoy?'<em>Hoy en ruta</em>':''}<small>Lo llevó ${plural(m.veces,'vez','veces')} en 90 días · último hace ${plural(m.dias,'día')} · suele ${m.modo==='display'?m.cant+' '+envAb(envDe(p),m.cant):m.cant+' un'}</small></div>
      <div class="vo-b">${cel?`<a class="btn sm" href="https://wa.me/${fonoDig(m.c.fono)}?text=${encodeURIComponent(textoOfrecer(m.c, x, p))}" target="_blank" rel="noopener">💬 Ofrecer</a>`:''}<button type="button" class="btn sm primary" data-a="vo-add" data-c="${esc(m.c.id)}" data-sku="${esc(x.sku)}" data-q="${m.cant}">🛒 Agregar</button></div></li>`; }).join('')}</ul>${of?`<p class="xs" style="margin:6px 0 0;color:#067647">Oferta aprobada: ${clp(of.ofertaPrecio)} c/u hasta el ${esc(fechaDMA(of.hasta))}.</p>`:''}`:''}</div>`;
}
function vencBannerPedido(){
  if (!carro || carro.editId || carro.paso!==2 || !carro.clienteId) return '';
  const cid = carro.clienteId, L = vencMios().filter(x=>{ const d = vencDias(x.fecha); return d>=0 && d<=VENC_AVISO && !(carro.items[x.sku]?.cant>0) && stkVenta(x.sku).fisico>0; })
    .map(x=>({x, p:prod(x.sku), m:compradoresSku(x.sku).find(m=>m.c.id===cid)})).filter(o=>o.p && o.m);
  if (!L.length) return '';
  return `<div class="vb" role="status"><b>⏳ Por vencer que este cliente suele llevar</b>${L.slice(0,4).map(({x,p,m})=>{ const of = ofertaVigente(x.sku); return `<div class="vb-it">${fotoHtml(x.sku,36)}<span><b>${esc(p.desc)}</b><small>${txtVence(x.fecha)}${of?' · oferta '+clp(of.ofertaPrecio):''} · suele ${m.modo==='display'?m.cant+' '+envAb(envDe(p),m.cant):m.cant+' un'}</small></span><button type="button" class="btn sm primary" data-a="vo-add" data-c="${esc(cid)}" data-sku="${esc(x.sku)}" data-q="${m.cant}">+ Agregar</button></div>`; }).join('')}</div>`;
}
