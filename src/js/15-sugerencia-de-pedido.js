/* ================= Sugerencia de pedido ================= */
function historialCliente(cid, excluir){ return DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.clienteId===cid && p.id!==excluir).sort((a,b)=>b.fecha.localeCompare(a.fecha)); }
const mediana = a => { if (!a.length) return 0; const x = a.slice().sort((p,q)=>p-q), m = x.length>>1; return x.length%2 ? x[m] : (x[m-1]+x[m])/2; };
const diaLocalMs = f => { const d = new Date(fechaLocal(f)+'T00:00:00'); return d.getTime(); };
/* Hábito de compra: cada cuántos días compra (mediana entre compras) y hace cuántos días fue la última. */
function habitoCliente(cid){
  const hs = historialCliente(cid);
  const dias = [...new Set(hs.map(p=>diaLocalMs(p.fecha)))].sort((a,b)=>a-b);
  const difs = []; for (let i=1;i<dias.length;i++) difs.push(Math.round((dias[i]-dias[i-1])/DIA_MS));
  const hoyMs = diaLocalMs(new Date());
  return {hs, n:hs.length, cada: difs.length ? Math.max(1, Math.round(mediana(difs))) : 0, dias: dias.length ? Math.round((hoyMs - dias[dias.length-1])/DIA_MS) : null};
}
/* Clientes en riesgo de dejar de comprar */
function riesgoCliente(c){
  const H = habitoCliente(c.id), ultDia = H.hs[0] ? fechaLocal(H.hs[0].fecha) : '';
  const nc = Object.keys(DB.visitas).filter(d=>d>ultDia && d<=hoy() && DB.visitas[d]?.[c.id]?.estado==='nocompra' && DB.visitas[d][c.id].motivo!=='Debe factura').length;   // «Debe factura» es un bloqueo por deuda, no desinterés
  const m = [];
  if (H.n>=2 && H.cada && H.dias > Math.max(Math.round(H.cada*1.5), H.cada+7)) m.push('Lleva '+plural(H.dias,'día')+' sin comprar (suele comprar cada '+plural(H.cada,'día')+')');
  else if (H.n===1 && H.dias>30) m.push('Una sola compra, hace '+plural(H.dias,'día'));
  if (nc>=2) m.push(nc+' visitas seguidas sin compra');
  return m;
}
const clientesRiesgo = ruta => DB.clientes.filter(c=>(!ruta || c.ruta===ruta) && riesgoCliente(c).length);
/* Pedido sugerido: productos presentes en al menos el 40% de sus últimas 12 compras (todos si tiene 1 o 2),
   con la cantidad habitual (mediana en unidades) y respetando cómo se vende cada producto. */
function pedidoSugerido(cid){
  const hs = historialCliente(cid).slice(0,12); if (!hs.length) return [];
  const f = {};
  hs.forEach(p=>{ const vistos = new Set(); p.items.forEach(l=>{ const x = (f[l.sku] ||= {n:0, u:[], d:0, un:0}); if (!vistos.has(l.sku)){ x.n++; vistos.add(l.sku); } x.u.push(unidadesItem(l.cant, l.modo, l.disp)); l.modo==='display' ? x.d++ : x.un++; }); });
  const min = hs.length>=3 ? Math.ceil(hs.length*0.4) : 1;
  return Object.entries(f).filter(([sku,x])=>x.n>=min && prod(sku)?.precio>0).map(([sku,x])=>{
    const p = prod(sku), disp = Math.max(1, Number(p.disp)||1), uMed = mediana(x.u), vd = ventaDe(p);
    let modo = x.d>=x.un ? 'display' : 'unidad'; if (vd==='unidad') modo = 'unidad'; else if (vd==='envase') modo = 'display';
    const cant = modo==='display' ? Math.max(1, Math.round(uMed/disp)) : Math.max(1, Math.round(uMed));
    return {sku, desc:p.desc, cant, modo, n:x.n, de:hs.length};
  }).sort((a,b)=>b.n-a.n || a.desc.localeCompare(b.desc,'es'));
}
let sugTab = 'suele';
/* Productos que llevaba seguido y dejó de llevar en sus últimos 2 pedidos (oportunidad de recuperar). */
function dejoDeLlevar(hs){
  if (hs.length<4) return [];
  const rec = new Set(hs.slice(0,2).flatMap(p=>p.items.map(l=>l.sku))), f = {};
  hs.slice(2,12).forEach(p=>{ const v = new Set(); p.items.forEach(l=>{ if (rec.has(l.sku) || v.has(l.sku)) return; v.add(l.sku); const x = (f[l.sku] ||= {n:0, ult:p.fecha, cant:l.cant, modo:l.modo}); x.n++; }); });
  return Object.entries(f).filter(([sku,x])=>x.n>=2 && prod(sku)?.precio>0).map(([sku,x])=>({sku, desc:prod(sku).desc, ...x})).sort((a,b)=>b.n-a.n).slice(0,12);
}
function sugerenciaPedido(){
  if (!carro || carro.editId) return '';
  const H = habitoCliente(carro.clienteId), hs = H.hs; if (!hs.length) return '';
  const ult = hs[0], sug = pedidoSugerido(carro.clienteId), faltan = sug.filter(x=>!carro.items[x.sku]?.cant);
  const vacio = !Object.values(carro.items).some(i=>i.cant>0);
  const atraso = H.cada && H.dias!==null && H.dias > Math.round(H.cada*1.5);
  const dejo = dejoDeLlevar(hs), r12 = hs.slice(0,12);
  const ticket = Math.round(r12.reduce((t,p)=>t+(p.total||0),0)/r12.length);
  const mk = mesClave(new Date()), mes = hs.filter(p=>mesClave(p.fecha)===mk), totMes = mes.reduce((t,p)=>t+(p.total||0),0);
  /* Ritmo de compra */
  let ritmo = '';
  if (H.cada && H.dias!==null){
    const falta = H.cada - H.dias, pct = Math.min(100, Math.round(H.dias/(H.cada*1.5)*100));
    const col = atraso ? '#D92D20' : falta<=0 ? '#EF9F27' : '#12a150';
    const txt = falta>0 ? 'Le tocaría comprar en '+plural(falta,'día') : falta===0 ? 'Hoy le toca comprar' : (atraso?'Atrasado ':'Pasado ')+plural(-falta,'día');
    ritmo = `<div class="sc-rit"><div class="row between"><b style="color:${col}">${txt}</b><span class="xs muted">compra cada ~${plural(H.cada,'día')}</span></div>
      <div class="sc-bar" role="img" aria-label="${H.dias} de ${H.cada} días"><i style="width:${pct}%;background:${col}"></i><em style="left:${Math.round(100/1.5)}%" title="Día habitual"></em></div>
      <div class="row between xs muted"><span>Último: ${fechaCorta(ult.fecha)}</span><span>Día ${H.dias}</span></div></div>`;
  }
  /* Montos de los últimos pedidos */
  const ul = hs.slice(0,8).reverse(), mx = Math.max(...ul.map(p=>p.total||0), 1);
  const barras = ul.length>1 ? `<div class="sc-ch" aria-label="Montos de los últimos pedidos">${ul.map((p,i)=>`<button type="button" class="sc-b${i===ul.length-1?' ult':''}" data-a="doc-ver" data-id="${esc(p.id)}" title="${esc(fechaCorta(p.fecha)+' · '+clp(p.total))}"><i style="height:${Math.max(6,Math.round((p.total||0)/mx*100))}%"></i><span>${fechaDM(p.fecha)}</span></button>`).join('')}</div>` : '';
  const stockTag = (sku, cant, modo) => { const pr = prod(sku), st = stkVenta(sku).fisico, need = unidadesItem(cant, modo, pr.disp);
    return st<=0 ? '<span class="sc-tag no">Sin stock</span>' : st<need ? '<span class="sc-tag po">Stock justo</span>' : ''; };
  const filaP = (x, extra) => { const pr = prod(x.sku), en = carro.items[x.sku]?.cant;
    return `<li class="sc-it${en?' en':''}">${fotoHtml(x.sku,44)}<div class="sc-in"><b>${esc(x.desc)}</b><div class="xs muted">${extra}</div>${stockTag(x.sku,x.cant,x.modo)}</div>
      ${en?'<span class="sc-ok" title="Ya está en el pedido">✓</span>':`<button type="button" class="sc-add" data-a="sug-add" data-sku="${esc(x.sku)}" data-c="${x.cant}" data-m="${esc(x.modo)}" aria-label="Agregar ${esc(x.desc)}">+ ${x.cant} ${x.modo==='display'?envAb(envDe(pr),x.cant):'un'}</button>`}</li>`; };
  const pts = (n,de) => `<span class="sc-dots" aria-label="${n} de ${de} pedidos">${Array.from({length:Math.min(de,8)},(_,i)=>`<i class="${i<Math.round(n/de*Math.min(de,8))?'on':''}"></i>`).join('')}</span> ${n} de ${de}`;
  const tabs = [['suele','Suele llevar',sug.length],['dejo','Dejó de llevar',dejo.length],['hist','Historial',Math.min(hs.length,5)]];
  const tab = (tabs.find(t=>t[0]===sugTab && t[2]) || tabs.find(t=>t[2]) || tabs[2])[0];
  let cuerpo = '';
  if (tab==='suele') cuerpo = `<ul class="sc-l">${sug.slice(0,14).map(x=>filaP(x, pts(x.n,x.de))).join('')}</ul>`;
  else if (tab==='dejo') cuerpo = `<p class="xs muted" style="margin:0">Los llevaba seguido y no aparecen en sus últimos 2 pedidos. Buena oportunidad para ofrecerlos.</p><ul class="sc-l">${dejo.map(x=>filaP(x, 'Lo llevó '+plural(x.n,'vez','veces')+' · último '+fechaCorta(x.ult))).join('')}</ul>`;
  else cuerpo = `<ul class="deuda-l">${hs.slice(0,5).map(p=>`<li><div class="row between"><b>${esc(docEtiqueta(p))}</b><b class="tnum">${clp(p.total)}</b></div><div class="xs muted">${fechaCorta(p.fecha)} · ${plural(p.items.length,'producto')} · ${p.pagado||saldoPed(p)<=0?'pagado':'<b>pendiente '+clp(saldoPed(p))+'</b>'}</div><div class="xs">${p.items.slice(0,4).map(l=>esc(l.cant+' × '+l.desc)).join(' · ')}${p.items.length>4?' · …':''}</div><div class="row"><button class="btn sm" type="button" data-a="doc-ver" data-id="${esc(p.id)}">Ver detalle</button></div></li>`).join('')}</ul>`;
  return `<details class="card vc sug" data-pl="sugcli" ${plegAbierto('sugcli')?'open':''}>
    <summary class="vc-sum"><span class="vc-ic" style="--c:#2563EB" aria-hidden="true">🕘</span><span class="vc-t"><b>Compras anteriores</b><span class="xs muted">${plural(hs.length,'pedido')} · último ${H.dias!==null?(H.dias===0?'hoy':'hace '+plural(H.dias,'día')):fechaCorta(ult.fecha)} · ${clp(ult.total)}${faltan.length?' · '+plural(faltan.length,'sugerido'):''}</span></span>${atraso?'<span class="vc-alerta" style="background:#EF9F27" title="Está atrasado">!</span>':''}<span class="vc-fl" aria-hidden="true">›</span></summary>
    <div class="vc-cuerpo">
      ${ritmo}
      <div class="sc-kpi"><div><span class="xs muted">Ticket promedio</span><b class="tnum">${clp(ticket)}</b></div><div><span class="xs muted">Este mes</span><b class="tnum">${clp(totMes)}</b><span class="xs muted">${plural(mes.length,'pedido')}</span></div><div><span class="xs muted">Último</span><b class="tnum">${clp(ult.total)}</b><span class="xs ${ult.total>=ticket?'sc-up':'sc-dn'}">${ticket?(ult.total>=ticket?'▲ ':'▼ ')+Math.abs(Math.round((ult.total-ticket)/ticket*100))+'%':''}</span></div></div>
      ${barras}
      <div class="sc-acc">${faltan.length?`<button class="btn primary" type="button" data-a="sug-todo">Cargar sugerido (${plural(faltan.length,'producto')})</button>`:'<span class="small muted">Todo lo que suele llevar ya está en el pedido ✓</span>'}${vacio?`<button class="btn" type="button" data-a="repetir-ult">Repetir último</button>`:''}</div>
      <div class="sc-tabs" role="tablist">${tabs.map(([k,t,n])=>`<button type="button" role="tab" aria-selected="${k===tab}" class="${k===tab?'on':''}" data-a="sug-tab" data-k="${k}" ${n?'':'disabled'}>${t} <span>${n}</span></button>`).join('')}</div>
      ${cuerpo}
    </div>
  </details>`;
}
function agregarSugerido(sku, cant, modo){
  const p = prod(sku); if (!p || !p.precio) return false;
  const it = carro.items[sku] || (carro.items[sku] = {cant:0, modo});
  it.modo = modo; let c = cant;
  while (c>0 && avisoStock(p, c, modo)) c--;
  if (c<=0){ if (!it.cant) delete carro.items[sku]; return false; }
  it.cant = c; return true;
}

