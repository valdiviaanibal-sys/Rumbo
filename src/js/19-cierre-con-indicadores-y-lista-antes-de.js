/* ================= 2.120: Cierre con indicadores y lista «antes de cerrar» ================= */
function cierreExtra(D){
  const vid = DB.actual, h = hoy(), dow = new Date().getDay(), ventasDe = f => DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===vid && fechaLocal(p.fecha)===f);
  const prev = [7,14,21,28].map(n=>fechaLocal(new Date(Date.now()-n*DIA_MS).toISOString()));
  const tots = prev.map(f=>ventasDe(f).reduce((a,p)=>a+p.total,0)).filter(t=>t>0), totRef = tots.length ? tots.reduce((a,b)=>a+b,0)/tots.length : 0;
  const efs = prev.map(f=>{ const v = DB.visitas[f]||{}, n = Object.keys(v).length, c = Object.values(v).filter(x=>x.estado==='venta').length; return n ? c/n*100 : null; }).filter(x=>x!=null);
  const efec = D.visitados.length ? Math.round(D.conCompra.size/D.visitados.length*100) : 0;
  const entregadas = DB.pedidos.filter(p=>vigente(p) && p.vendedorId===vid && entregaDe(p).estado==='entregado' && entregaDe(p).fecha && fechaLocal(entregaDe(p).fecha)===h && fechaLocal(p.fecha)<h);
  const sinConf = porConfirmar().filter(p=>p.vendedorId===vid);
  let rt = 0; (DB.perdidas||[]).filter(r=>r.vid===vid && r.avisado).forEach(r=>{ const p = compraDespues(r.cid, r.sku, r.avisado); if (p && fechaLocal(p.fecha)===h){ const l = p.items.find(x=>x.sku===r.sku); if (l) rt += lineaSubtotal(l); } });
  const vencR = vencMios().filter(x=>{ const d = vencDias(x.fecha); if (d<0 || d>VENC_URGENTE || !(x.cant>0)) return false; const v = ritmoSku(x.sku); return x.cant - v*d > 0; });
  const credD = D.credito.filter(p=>{ const c = cli(p.clienteId); const S = c && scoreCliente(c); return S && S.letra==='D'; });
  const meta = Number(D.u.meta)||0;
  return {efec, efecRef: efs.length ? Math.round(efs.reduce((a,b)=>a+b,0)/efs.length) : null, ticket: D.ventas.length ? Math.round(D.total/D.ventas.length) : 0, totRef, vsRef: totRef ? Math.round((D.total/totRef-1)*100) : 0,
    dia: new Date().toLocaleDateString('es-CL',{weekday:'long'})+'s', meta, pctMeta: meta ? Math.round(D.total/meta*100) : 0, entregadas, sinConf, recup:{t:rt}, vencR, credD};
}
function cierrePanel(D, dif, dsr){
  const X = cierreExtra(D);
  const chk = [
    ['caja', dif===0, dif===null ? 'Contar el efectivo' : dif===0 ? 'Caja cuadrada' : 'Caja con diferencia de '+clp(Math.abs(dif)), '#cierre-efectivo'],
    ['vis', !D.sinVisita.length, D.sinVisita.length ? plural(D.sinVisita.length,'cliente sin visitar','clientes sin visitar') : 'Todos los clientes visitados', '#clientes'],
    ['conf', !X.sinConf.length, X.sinConf.length ? plural(X.sinConf.length,'pedido de WhatsApp sin confirmar','pedidos de WhatsApp sin confirmar') : 'Pedidos remotos confirmados', '#documentos'],
    ['ent', !D.pendEnt.length, D.pendEnt.length ? plural(D.pendEnt.length,'entrega pendiente','entregas pendientes')+' (quedan para el reparto)' : 'Sin entregas pendientes', '#reparto'],
    ['conteo', !(ctBorr()&&Object.keys(ctBorr().vals).length), ctBorr()&&Object.keys(ctBorr().vals).length ? 'Conteo de stock sin aplicar ('+plural(Object.keys(ctBorr().vals).length,'producto')+')' : 'Sin conteos pendientes', '#merma'],
    ['resp', dsr===0, dsr===0 ? 'Respaldo de hoy hecho' : 'Respaldo: se genera al confirmar el cierre', '#perfil']];
  const listo = chk.filter(c=>c[1]).length;
  const k = (t, v, sub, cls='') => `<div class="ck-k ${cls}"><span>${t}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
  const vs = X.totRef ? `<em class="${X.vsRef>=0?'up':'dn'}">${X.vsRef>=0?'▲':'▼'} ${Math.abs(X.vsRef)}% vs. ${esc(X.dia)} anteriores</em>` : '';
  return `<section class="card ck"><div class="ck-h"><div><p class="eyebrow">Resumen del día</p><h2>${clp(D.total)}</h2>${vs}</div>${X.meta?`<div class="ck-meta" style="--p:${Math.min(100,X.pctMeta)}" role="img" aria-label="${X.pctMeta}% de la meta"><b>${X.pctMeta}%</b><span>meta</span></div>`:''}</div>
    <div class="ck-ks">${k('Efectividad', X.efec+'%', X.efecRef!=null?'promedio '+X.efecRef+'%':D.conCompra.size+' de '+D.visitados.length, X.efecRef!=null&&X.efec<X.efecRef-10?'mal':'')}${k('Ticket', clp(X.ticket), plural(D.ventas.length,'pedido'))}${k('Cobrado', clp(D.totCobros), plural(D.cobros.length,'cobro'))}${X.recup.t?k('Recuperado', clp(X.recup.t), 'aviso «llegó»', 'ok'):''}${X.entregadas.length?k('Entregas', X.entregadas.length, 'pendientes entregadas', 'ok'):''}</div>
    ${X.vencR.length||X.credD.length?`<div class="ck-al">${X.vencR.length?`<a href="#stock">⏳ ${plural(X.vencR.length,'lote no alcanza','lotes no alcanzan')} a venderse antes de vencer · ofrécelos mañana</a>`:''}${X.credD.length?`<a href="#clientes">💳 Crédito hoy a ${plural(X.credD.length,'cliente','clientes')} con puntaje D: ${esc(X.credD.map(p=>cli(p.clienteId)?.nombre).join(', '))}</a>`:''}</div>`:''}
    <div class="ck-l"><div class="ck-lh"><b>Antes de cerrar</b><span>${listo} de ${chk.length} listos</span></div><div class="ck-pb"><i style="width:${listo/chk.length*100}%"></i></div>
      <ul>${chk.map(([id,ok,t,href])=>`<li class="${ok?'ok':''}"><span aria-hidden="true">${ok?'✓':'!'}</span><a href="${href}">${esc(t)}</a></li>`).join('')}</ul></div></section>`;
}
