/* ================= 2.119: Puntaje del cliente (frecuencia, valor, pago, tendencia y surtido) ================= */
let SC_CACHE = {k:'', m:new Map(), ruta:{}};
function scoreBaseRuta(ruta){
  const k = DB.pedidos.length+'|'+hoy(); if (SC_CACHE.k!==k){ SC_CACHE = {k, m:new Map(), ruta:{}}; }
  if (SC_CACHE.ruta[ruta]) return SC_CACHE.ruta[ruta];
  const desde = Date.now()-90*DIA_MS, gasto = {}, skus = {};
  DB.pedidos.forEach(p=>{ if (!vigente(p) || p.anterior || new Date(p.fecha).getTime()<desde) return; const c = cli(p.clienteId); if (!c || (ruta && c.ruta!==ruta)) return;
    gasto[c.id] = (gasto[c.id]||0) + p.total; (skus[c.id] ||= new Set()); p.items.forEach(l=>skus[c.id].add(l.sku)); });
  const g = Object.values(gasto), s = Object.values(skus).map(x=>x.size);
  return SC_CACHE.ruta[ruta] = {gMed: mediana(g)/3 || 0, sMed: mediana(s) || 0};
}
function scoreCliente(c){
  const k = DB.pedidos.length+'|'+hoy(); if (SC_CACHE.k!==k) SC_CACHE = {k, m:new Map(), ruta:{}};
  if (SC_CACHE.m.has(c.id)) return SC_CACHE.m.get(c.id);
  const H = habitoCliente(c.id); if (!H.n){ SC_CACHE.m.set(c.id, null); return null; }
  const B = scoreBaseRuta(c.ruta||''), ahora = Date.now(), en = (p, a, b) => { const t = ahora - new Date(p.fecha).getTime(); return t>=a*DIA_MS && t<b*DIA_MS; };
  const g90 = H.hs.filter(p=>en(p,0,90)), mes = g90.reduce((a,p)=>a+p.total,0)/3;
  const r30 = H.hs.filter(p=>en(p,0,30)).reduce((a,p)=>a+p.total,0), p60 = H.hs.filter(p=>en(p,30,90)).reduce((a,p)=>a+p.total,0)/2;
  const sk = new Set(); g90.forEach(p=>p.items.forEach(l=>sk.add(l.sku)));
  const di = deudaInfo(c.id), atr = di && di.nVenc ? di.atraso : 0;
  const pagados = H.hs.filter(p=>p.pago==='credito' && p.pagado && en(p,0,180)), tarde = pagados.filter(p=>{ const ult = (p.abonos||[]).map(a=>a.fecha).sort().pop() || p.cobro?.fecha; return ult && new Date(ult).getTime() > venceDe(p)+3*DIA_MS; }).length;
  // dimensiones
  const fr = H.n<2 ? 8 : H.dias<=H.cada ? 25 : H.dias<=H.cada*1.5 ? 17 : H.dias<=H.cada*2.5 ? 9 : 3;
  const rv = B.gMed ? mes/B.gMed : (mes?1:0), va = rv>=1.5 ? 25 : rv>=1 ? 20 : rv>=.6 ? 14 : rv>0 ? 7 : 0;
  let pa = atr>30 ? 0 : atr>7 ? 8 : atr>0 ? 15 : 25; if (pagados.length>=2) pa = Math.max(0, pa - Math.round(tarde/pagados.length*10));
  const rt = p60 ? r30/p60 : null, te = rt===null ? 8 : rt>=1.1 ? 15 : rt>=.8 ? 11 : rt>=.5 ? 5 : 0;
  const ra = B.sMed ? sk.size/B.sMed : 1, am = ra>=1.2 ? 10 : ra>=.8 ? 7 : ra>=.5 ? 4 : 1;
  const pts = fr+va+pa+te+am, letra = pts>=80 ? 'A' : pts>=60 ? 'B' : pts>=40 ? 'C' : 'D';
  const dims = [
    {k:'fr', t:'Frecuencia', v:fr, m:25, d:H.n<2?'Una compra':H.cada?'Compra cada ~'+plural(H.cada,'día')+' · última '+(H.dias===0?'hoy':'hace '+plural(H.dias,'día')):'—'},
    {k:'va', t:'Valor', v:va, m:25, d:clp(Math.round(mes))+'/mes'+(B.gMed?' · ruta '+clp(Math.round(B.gMed)):'')},
    {k:'pa', t:'Pago', v:pa, m:25, d:atr?'Vencida hace '+plural(atr,'día')+' ('+clp(di.vencido)+')':pagados.length?(tarde?plural(tarde,'pago atrasado','pagos atrasados')+' de '+pagados.length:'Paga a tiempo'):di?'Debe '+clp(di.total)+' al día':'Sin deuda'},
    {k:'te', t:'Tendencia', v:te, m:15, d:rt===null?'Sin historia previa':(rt>=1?'+':'−')+Math.round(Math.abs(rt-1)*100)+'% vs. meses anteriores'},
    {k:'am', t:'Surtido', v:am, m:10, d:sk.size+' productos'+(B.sMed?' · ruta '+Math.round(B.sMed):'')}];
  const peor = dims.slice().sort((a,b)=>a.v/a.m-b.v/b.m)[0];
  const acc = (pts>=80 || peor.v/peor.m>=.8) ? 'Cliente sano: mantén la frecuencia y ofrécele novedades'+(peor.v/peor.m<.5?' (ojo con '+peor.t.toLowerCase()+')':'')+'.'
    : peor.k==='pa' ? 'Cobra lo vencido antes de venderle a crédito.'
    : peor.k==='fr' ? (H.n<2 ? 'Cliente nuevo: lleva una sola compra. Vuelve a visitarlo y ofrécele lo que más vende la ruta.' : H.dias!=null && H.cada && H.dias<H.cada ? 'Compra poco seguido (cada ~'+plural(H.cada,'día')+'). Proponle un día fijo de visita.' : 'Recupéralo: lleva '+plural(H.dias,'día')+' sin comprar. Visítalo o escríbele hoy.')
    : peor.k==='te' ? 'Viene comprando menos. Pregúntale qué cambió y revisa precios de la competencia.'
    : peor.k==='am' ? 'Compra pocos productos: ofrécele surtido (lo que lleva la ruta y él no).'
    : 'Ticket bajo para la ruta: arma un pedido sugerido más completo.';
  const credSug = atr>30 || letra==='D' ? 0 : Math.round(mes*(letra==='A'?2:letra==='B'?1.5:1)/10000)*10000;
  const S = {pts, letra, dims, acc, peor:peor.k, credSug, mes, atr};
  SC_CACHE.m.set(c.id, S); return S;
}
function scoreHtml(c){
  const S = scoreCliente(c); if (!S) return '';
  const col = {A:'#079455', B:'#2E90FA', C:'#F79009', D:'#D92D20'}[S.letra], lim = Number(c.limite)||0;
  return `<div class="scx" style="--c:${col}"><div class="scx-h"><div class="scx-r" style="--p:${S.pts}" role="img" aria-label="Puntaje ${S.pts} de 100"><b>${S.letra}</b><span>${S.pts}</span></div>
    <div class="scx-t"><b>Puntaje del cliente</b><span>${esc(S.acc)}</span></div></div>
    <ul class="scx-d">${S.dims.map(d=>`<li class="${d.k===S.peor&&d.v/d.m<.5?'peor':''}"><div><b>${d.t}</b><span>${esc(d.d)}</span></div><div class="scx-b"><i style="width:${Math.round(d.v/d.m*100)}%;background:${d.v/d.m>=.8?'#17B26A':d.v/d.m>=.5?'#F79009':'#F04438'}"></i></div><em>${d.v}/${d.m}</em></li>`).join('')}</ul>
    <p class="scx-cr">${S.credSug?`💳 Crédito sugerido: hasta <b>${clp(S.credSug)}</b>${lim?` · límite actual ${clp(lim)}${lim>S.credSug*1.3?' <span class="w">(alto para su puntaje)</span>':''}`:''}`:'💳 Sugerido: <b>solo contado</b> hasta que regularice'}</p></div>`;
}
