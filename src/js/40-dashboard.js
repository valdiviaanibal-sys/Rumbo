/* ================= Dashboard ================= */
let dashPer = '30', dashVend = 'todos', dashPt = null;
const DASH_PER = [['hoy','Hoy'],['7','7 días'],['30','30 días'],['180','6 meses']];
const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DIAS_D = ['dom','lun','mar','mié','jue','vie','sáb'];
const abrevCLP = n => n>=1e6 ? '$'+(n/1e6).toLocaleString('es-CL',{maximumFractionDigits:1})+'M' : n>=1e3 ? '$'+Math.round(n/1e3).toLocaleString('es-CL')+'K' : '$'+Math.round(n);
function dashRango(per){
  const now = new Date(), h0 = new Date(now); h0.setHours(0,0,0,0); const t0 = h0.getTime();
  const B = [];
  if (per==='hoy'){
    for (let h=7; h<=21; h++) B.push({ini:t0+h*3600000, fin:t0+(h+1)*3600000, et:h+'h', larga:'Hoy '+h+':00–'+(h+1)+':00'});
    B[0].ini = t0; B[B.length-1].fin = t0+DIA_MS;
    return {B, desde:t0, hasta:t0+DIA_MS, pDesde:t0-DIA_MS, pHasta:now.getTime()-DIA_MS, comp:'vs ayer a esta hora'};
  }
  if (per==='180'){
    const m0 = new Date(now.getFullYear(), now.getMonth()-5, 1);
    for (let i=0;i<6;i++){ const a = new Date(m0.getFullYear(), m0.getMonth()+i, 1), b = new Date(m0.getFullYear(), m0.getMonth()+i+1, 1); B.push({ini:a.getTime(), fin:b.getTime(), et:MESES[a.getMonth()], larga:MESES[a.getMonth()]+' '+a.getFullYear()}); }
    const pd = new Date(m0.getFullYear(), m0.getMonth()-6, 1);
    return {B, desde:B[0].ini, hasta:B[5].fin, pDesde:pd.getTime(), pHasta:B[0].ini, comp:'vs 6 meses anteriores'};
  }
  const n = Number(per), ini = t0-(n-1)*DIA_MS;
  for (let i=0;i<n;i++){ const d = new Date(ini+i*DIA_MS); B.push({ini:d.getTime(), fin:d.getTime()+DIA_MS, et: n<=7 ? DIAS_D[d.getDay()]+' '+d.getDate() : d.getDate()+'/'+(d.getMonth()+1), larga: DIAS_D[d.getDay()]+' '+d.getDate()+' '+MESES[d.getMonth()]}); }
  return {B, desde:ini, hasta:t0+DIA_MS, pDesde:ini-n*DIA_MS, pHasta:ini, comp:'vs '+n+' días anteriores'};
}
const dashScope = p => !esAdmin() ? p.vendedorId===DB.actual : (dashVend==='todos' || p.vendedorId===dashVend);
const dashPeds = (a,b) => DB.pedidos.filter(p=>{ if (p.anulado || p.anterior) return false; const t = new Date(p.fecha).getTime(); return t>=a && t<b && dashScope(p); });
function dashMetricas(ps){ const v = ps.reduce((a,p)=>a+p.total,0), n = ps.length, c = new Set(ps.map(p=>p.clienteId)).size; return {v, n, c, t: n ? Math.round(v/n) : 0}; }
function dashDelta(a,b){
  if (!b) return a ? '<span class="dpill neu" title="El período con que se compara no tiene ventas, por eso no hay porcentaje.">Nuevo · sin ventas para comparar</span>' : '<span class="dpill neu">—</span>';
  const d = (a-b)/b*100, s = Math.abs(d)<0.05 ? 0 : d;
  return `<span class="dpill ${s>0?'up':s<0?'down':'neu'}">${s>0?'↑':s<0?'↓':'='} ${s>0?'+':''}${s.toLocaleString('es-CL',{maximumFractionDigits:1})}%</span>`;
}
function niceMax(m){ if (m<=0) return 1000; const e = Math.pow(10, Math.floor(Math.log10(m))), f = m/e; return (f<=1?1:f<=1.5?1.5:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; }
function curvaMonotona(P){
  const n = P.length; if (n<2) return P.length?`M${P[0][0]},${P[0][1]}`:'';
  const dx = [], m = [], t = [];
  for (let i=0;i<n-1;i++){ dx.push(P[i+1][0]-P[i][0]); m.push((P[i+1][1]-P[i][1])/dx[i]); }
  t[0] = m[0]; t[n-1] = m[n-2];
  for (let i=1;i<n-1;i++) t[i] = (m[i-1]*m[i]<=0) ? 0 : (m[i-1]+m[i])/2;
  for (let i=0;i<n-1;i++){ if (m[i]===0){ t[i]=0; t[i+1]=0; continue; } const a=t[i]/m[i], b=t[i+1]/m[i], s=a*a+b*b; if (s>9){ const k=3/Math.sqrt(s); t[i]=k*a*m[i]; t[i+1]=k*b*m[i]; } }
  let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i=0;i<n-1;i++){ const h = dx[i]/3; d += ` C${(P[i][0]+h).toFixed(1)},${(P[i][1]+t[i]*h).toFixed(1)} ${(P[i+1][0]-h).toFixed(1)},${(P[i+1][1]-t[i+1]*h).toFixed(1)} ${P[i+1][0].toFixed(1)},${P[i+1][1].toFixed(1)}`; }
  return d;
}
function graficoVentas(R, ps, pp){
  /* período anterior, alineado tramo a tramo con el actual (línea punteada) */
  const corr = R.desde-R.pDesde, antes = R.B.map(b=>{ let a = b.ini-corr, z = b.fin-corr; if (dashPer==='180'){ const d = new Date(b.ini); a = new Date(d.getFullYear(), d.getMonth()-6, 1).getTime(); z = new Date(d.getFullYear(), d.getMonth()-5, 1).getTime(); }
    return (pp||[]).reduce((s,p)=>{ const t = new Date(p.fecha).getTime(); return t>=a && t<z ? s+p.total : s; }, 0); });
  const hayAntes = antes.some(v=>v>0);
  const serie = R.B.map(b=>{ const x = ps.filter(p=>{ const t = new Date(p.fecha).getTime(); return t>=b.ini && t<b.fin; }); return {b, v:x.reduce((a,p)=>a+p.total,0), n:x.length}; });
  const angosto = window.innerWidth < 620;
  const W = angosto ? 360 : 640, H = angosto ? 220 : 218, L = angosto ? 48 : 56, Rr=14, T=14, Bt=30, iw=W-L-Rr, ih=H-T-Bt;
  const max = niceMax(Math.max(...serie.map(s=>s.v), ...antes)), N = serie.length;
  const X = i => L + (N===1 ? iw/2 : i*iw/(N-1)), Y = v => T + ih - v/max*ih;
  const P = serie.map((s,i)=>[X(i), Y(s.v)]);
  /* la línea llega hasta ahora: las horas que faltan del día no se dibujan en $0 */
  const fin = Math.max(1, serie.filter(s=>s.b.ini<=Date.now()).length);
  const linea = curvaMonotona(P.slice(0,fin)), area = linea && fin>1 ? linea+` L${X(fin-1).toFixed(1)},${T+ih} L${X(0).toFixed(1)},${T+ih} Z` : '';
  const ult = (()=>{ for (let i=N-1;i>=0;i--) if (serie[i].v>0) return i; return fin-1; })();
  const sel = dashPt!=null && dashPt<N ? dashPt : ult, s = serie[sel];
  const cada = Math.ceil(N/(angosto ? 5 : 7));
  const grid = [0,1,2,3,4].map(k=>{ const v = max*k/4, y = Y(v); return `<line x1="${L}" x2="${W-Rr}" y1="${y}" y2="${y}" class="g-grid"/><text x="${L-10}" y="${y+4}" text-anchor="end" class="g-ax">${abrevCLP(v)}</text>`; }).join('');
  const xs = serie.map((p,i)=> (i%cada===0 || i===N-1) && !(i!==N-1 && N-1-i<cada) ? `<text x="${X(i)}" y="${H-8}" text-anchor="middle" class="g-ax">${esc(p.b.et)}</text>` : '').join('');
  const hit = serie.map((p,i)=>{ const w = iw/Math.max(1,N-1); return `<rect x="${(X(i)-w/2).toFixed(1)}" y="${T}" width="${w.toFixed(1)}" height="${ih}" fill="transparent" data-a="dash-pt" data-i="${i}" style="cursor:pointer"><title>${esc(p.b.larga)}: ${clp(p.v)} · ${plural(p.n,'pedido')}</title></rect>`; }).join('');
  const tot = serie.reduce((a,p)=>a+p.v,0);
  return `<div class="g-read"><span class="g-read-l">${esc(s.b.larga)}</span><b class="tnum">${clp(s.v)}</b><span class="muted small">${plural(s.n,'pedido')}${hayAntes?' · antes '+clp(antes[sel]):''}</span></div>
  <svg class="g-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas del período: ${clp(tot)} en total">
    <defs><linearGradient id="g-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${grid}<line x1="${L}" x2="${W-Rr}" y1="${T+ih}" y2="${T+ih}" class="g-base"/>
    ${hayAntes?`<path d="${curvaMonotona(antes.map((v,i)=>[X(i),Y(v)]))}" class="g-antes"/>`:''}
    ${area?`<path d="${area}" fill="url(#g-fill)"/><path d="${linea}" class="g-line"/>`:''}
    <line x1="${X(sel)}" x2="${X(sel)}" y1="${T}" y2="${T+ih}" class="g-cursor"/>
    <circle cx="${X(sel)}" cy="${Y(s.v)}" r="6" class="g-dot"/>
    ${xs}${hit}
  </svg>
  <div class="g-ley" aria-hidden="true"><span><i></i>Este período</span>${hayAntes?'<span><i class="a"></i>Período anterior</span>':''}</div>`;
}
const MEDIO_COL = {efectivo:'var(--c1)', transferencia:'var(--c2)', debito:'var(--c3)', tarjeta:'var(--c4)', credito:'var(--c5)', cajavecina:'#DB2777'};
function donaPagos(ps){
  const tot = ps.reduce((a,p)=>a+p.total,0);
  const filas = Object.keys(MEDIOS).map(k=>{ const x = ps.filter(p=>(p.pago||'efectivo')===k); return {k, t:MEDIOS[k], v:x.reduce((a,p)=>a+p.total,0), n:x.length}; }).filter(f=>f.n).sort((a,b)=>b.v-a.v);
  const r = 54, C = 2*Math.PI*r; let acc = 0;
  const arcos = tot ? filas.map(f=>{ const l = f.v/tot*C, gap = filas.length>1 ? Math.min(3, l*.3) : 0; const s = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${MEDIO_COL[f.k]}" stroke-width="20" stroke-dasharray="${Math.max(0,l-gap).toFixed(2)} ${(C-l+gap).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 70 70)"><title>${esc(f.t)}: ${clp(f.v)}</title></circle>`; acc += l; return s; }).join('') : '';
  return `<div class="dona">
    <svg viewBox="0 0 140 140" class="dona-svg" role="img" aria-label="Ventas por forma de pago"><circle r="${r}" cx="70" cy="70" fill="none" class="dona-bg" stroke-width="20"/>${arcos}
      <text x="70" y="68" text-anchor="middle" class="dona-n">${ps.length.toLocaleString('es-CL')}</text><text x="70" y="86" text-anchor="middle" class="dona-l">${ps.length===1?'pedido':'pedidos'}</text></svg>
    <ul class="leyenda">${filas.length ? filas.map(f=>`<li><i style="background:${MEDIO_COL[f.k]}"></i><span>${esc(f.t)}<small class="muted tnum">${clp(f.v)}</small></span><b class="tnum">${Math.round(f.v/tot*100)}%</b></li>`).join('') : '<li class="muted small">Sin ventas en el período.</li>'}</ul>
  </div>`;
}
function nomProd(t){ t = String(t||''); if (/[a-záéíóúñ]/.test(t)) return t; return t.toLowerCase().split(' ').map((w,i)=>{ const o = t.split(' ')[i]; return (/\d|\//.test(o) || o.length<=3) ? o : w.charAt(0).toUpperCase()+w.slice(1); }).join(' '); }
function ranking(filas, fmt, tot, unidad){
  if (!filas.length) return '<p class="muted small">Sin ventas en el período.</p>';
  const max = filas[0].v || 1, suma = filas.reduce((a,f)=>a+f.v,0), T = tot || suma;
  return (tot && T>suma ? `<p class="rk-sum tnum">Los ${filas.length} primeros suman <b>${Math.round(suma/T*100)}%</b> de las ventas${unidad?' en '+unidad:''}.</p>` : '') +
  `<ol class="rank">${filas.map((f,i)=>`<li><span class="rk-n" aria-hidden="true">${i+1}</span><span class="rk-t"><b>${esc(f.t)}</b>${f.s?`<small>${esc(f.s)}</small>`:''}</span><span class="rk-v tnum"><b>${fmt(f.v)}</b><small>${T?Math.round(f.v/T*100):0}%</small></span><span class="rk-b" role="img" aria-label="${esc(f.t)}: ${T?Math.round(f.v/T*100):0}% del total"><span style="width:${Math.max(2,f.v/max*100).toFixed(1)}%;animation-delay:${i*70}ms"></span></span></li>`).join('')}</ol>`;
}
function barras(filas, fmt){
  if (!filas.length) return '<p class="muted small">Sin ventas en el período.</p>';
  const max = filas[0].v || 1;
  return `<ul class="barras">${filas.map((f,i)=>`<li><div class="row between"><span class="bar-t">${esc(f.t)}${f.s?`<small class="muted">${esc(f.s)}</small>`:''}</span><b class="tnum">${fmt(f.v)}</b></div><span class="bar"><span style="width:${Math.max(2,f.v/max*100).toFixed(1)}%;background:var(--c${(i%5)+1})"></span></span></li>`).join('')}</ul>`;
}
/* 2.102: mover un pedido a otra fecha (venta que se hizo otro día y se ingresó después) */
function moverFechaVenta(p, dia){
  const ant = fechaLocal(p.fecha); if (ant===dia) return;
  const v = DB.visitas[ant]?.[p.clienteId];
  if (v && v.pedidoId===p.id){ delete DB.visitas[ant][p.clienteId]; const otro = DB.pedidos.find(x=>x.id!==p.id && vigente(x) && x.clienteId===p.clienteId && fechaLocal(x.fecha)===ant); if (otro) DB.visitas[ant][p.clienteId] = {estado:'venta', hora:otro.fecha, pedidoId:otro.id}; }
  (DB.visitas[dia] ||= {})[p.clienteId] = {estado:'venta', hora:new Date(dia+'T12:00:00').toISOString(), pedidoId:p.id, distancia:true};
  if (!p.ingresado) p.ingresado = p.fecha;
  (p.ediciones ||= []).push({fecha:new Date().toISOString(), por:DB.actual, cambioFecha:{de:ant, a:dia}, antes:{total:p.total,pago:p.pago,doc:p.doc,items:p.items.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))}, despues:{total:p.total,pago:p.pago,doc:p.doc,items:p.items.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))}});
  p.fecha = new Date(dia+'T12:00:00').toISOString(); p.distancia = true;
}
const puedeMoverFecha = p => !p.anulado && !p.anterior && (esAdmin() || (p.vendedorId===DB.actual && Date.now()-new Date(p.ingresado||p.fecha).getTime() < 7*DIA_MS));
/* 2.100: Últimas ventas con forma de pago, crédito y vencimiento */
let ultF = 'todas';
const medioDe = p => p.cobro?.pago || p.pago || 'efectivo';
function estadoVenta(p){
  const h = new Date(); h.setHours(0,0,0,0); const m = medioDe(p), cred = p.pago==='credito' || m==='credito';
  if (p.anulado) return {k:'anulado', t:'Anulado', col:'#9a988f'};
  if (p.pagado || saldoPed(p)<=0) return {k:'pagado', t:cred?'Crédito pagado':'Pagado', sub:cred?(MEDIOS[p.cobro?.pago]||''):(MEDIOS[m]||''), col:'#12a150'};
  const v = venceDe(p), dd = Math.round((v-h.getTime())/DIA_MS);
  if (cred) return {k: dd<0?'vencido':'credito', t: dd<0?'Crédito vencido':'Crédito', sub: dd<0 ? 'venció hace '+plural(-dd,'día') : dd===0 ? 'vence hoy' : 'vence '+fechaDM(v)+' · '+plural(dd,'día'), col: dd<0?'#D92D20':'var(--c5)'};
  if (dd<0) return {k:'vencido', t:'Vencido', sub:'hace '+plural(-dd,'día'), col:'#D92D20'};
  return {k:'pend', t:p.abonos?.length?'Abonado':'Por cobrar', sub:MEDIOS[m]||'', col:'#EF9F27'};
}
function cardUltVentas(scope){
  const todas = DB.pedidos.filter(scope).filter(p=>!p.anterior).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const hoyK = hoy(), dia = todas.filter(p=>!p.anulado && fechaLocal(p.fecha)===hoyK);
  const g = {pagado:0, credito:0, pend:0}; dia.forEach(p=>{ const sd = p.pagado ? 0 : Math.max(0, saldoPed(p)); g.pagado += p.total - sd; if (sd>0) p.pago==='credito' ? g.credito += sd : g.pend += sd; });
  const tot = dia.reduce((a,p)=>a+p.total,0) || 1, nCred = dia.filter(p=>p.pago==='credito').length;
  const F = {todas:['Todas',()=>true], contado:['Contado',p=>p.pago!=='credito'], credito:['Crédito',p=>p.pago==='credito'], cobrar:['Por cobrar',p=>!p.anulado && !p.pagado && saldoPed(p)>0]};
  const lista = todas.filter(F[ultF][1]).slice(0,8);
  const seg = (v,c,t) => v>0 ? `<i style="width:${(v/tot*100).toFixed(1)}%;background:${c}" title="${t} ${clp(v)}"></i>` : '';
  const ini = n => (n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const fila = p => { const c = cli(p.clienteId)||{}, e = estadoVenta(p), m = medioDe(p), col = p.pago==='credito' ? 'var(--c5)' : (MEDIO_COL[m]||'var(--c1)'), ab = abonado(p), ent = entregaDe(p).estado==='pendiente';
    const pct = p.pago==='credito' && !p.pagado && ab>0 ? Math.min(100, Math.round(ab/p.total*100)) : 0;
    const pill = `<span class="uv-pl">${(e.k==='credito'||e.k==='vencido'&&p.pago==='credito')?'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>':'<i></i>'}${e.t}</span>`;
    const subs = [e.sub, !p.pagado&&saldoPed(p)>0&&saldoPed(p)<p.total ? 'saldo '+clp(saldoPed(p)) : ''].filter(Boolean).join(' · ');
    return `<li class="uv-it${p.anulado?' off':''}" style="--uc:${col};--ec:${e.col}"><button type="button" data-a="doc-ver" data-id="${esc(p.id)}">
      <span class="uv-av" aria-hidden="true">${esc(ini(c.nombre))}</span>
      <span class="uv-a"><span class="uv-top"><b class="uv-n">${esc(c.nombre||'—')}</b><b class="tnum uv-m">${clp(p.total)}</b></span>
        <small class="tnum">${fechaLocal(p.fecha)===hoy()?new Date(p.fecha).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false}):fechaDM(p.fecha)} · ${esc(nroDoc(p))}</small><small>${esc(p.items[0]?.desc||'')}${p.items.length>1?' +'+(p.items.length-1):''}</small>
        ${pct?`<span class="uv-pr" title="Abonado ${clp(ab)}"><i style="width:${pct}%"></i></span><small>Abonado ${clp(ab)} · ${pct}%</small>`:''}
        <span class="uv-est">${pill}${subs?`<small class="uv-s">${esc(subs)}</small>`:''}${ent?'<span class="uv-tg">Por entregar</span>':''}${p.distancia?'<span class="uv-tg uv-ws">📱 A distancia</span>':''}</span></span>
    </button></li>`; };
  return `<section class="card dash-rec uv"><div class="row between"><h2>Últimas ventas</h2><a class="link" href="#documentos">Ver todas →</a></div>
    ${dia.length?`<div class="uv-hoy"><div class="row between"><span><span class="xs muted">Vendido hoy</span><b class="tnum uv-tot">${clp(tot)}</b></span><span class="xs muted" style="text-align:right">${plural(dia.length,'venta')}${nCred?'<br>'+plural(nCred,'a crédito','a crédito'):''}</span></div>
      <div class="uv-bar" role="img" aria-label="Pagado ${clp(g.pagado)}, crédito ${clp(g.credito)}, por cobrar ${clp(g.pend)}">${seg(g.pagado,'#12a150','Pagado')}${seg(g.credito,'var(--c5)','Crédito')}${seg(g.pend,'#EF9F27','Por cobrar')}</div>
      <div class="uv-ley"><span style="--k:#12a150">Pagado <b class="tnum">${clp(g.pagado)}</b></span><span style="--k:var(--c5)">Crédito <b class="tnum">${clp(g.credito)}</b></span><span style="--k:#EF9F27">Por cobrar <b class="tnum">${clp(g.pend)}</b></span></div></div>`:''}
    <div class="sc-tabs" role="tablist">${Object.entries(F).map(([k,[t,f]])=>{ const n = todas.slice(0,60).filter(f).length; return `<button type="button" role="tab" aria-selected="${k===ultF}" class="${k===ultF?'on':''}" data-a="uv-f" data-k="${k}">${t}${k!=='todas'&&n?` <span>${n}</span>`:''}</button>`; }).join('')}</div>
    ${lista.length?`<ul class="uv-l">${lista.map(fila).join('')}</ul>`:`<div class="empty"><h3>${todas.length?'Nada en este filtro':'Sin ventas todavía'}</h3><p>${todas.length?'Prueba con otro filtro.':'Las ventas aparecerán aquí apenas se confirme el primer pedido.'}</p></div>`}
  </section>`;
}
function dashEstado(p){
  if (p.anulado) return '<span class="pill neutral">Anulado</span>';
  if (p.pagado) return '<span class="pill ok">Pagado</span>';
  const h = new Date(); h.setHours(0,0,0,0);
  if (p.abonos?.length && venceDe(p) >= h.getTime()) return '<span class="pill info">Abonado</span>';
  return venceDe(p) < h.getTime() ? '<span class="pill bad">Vencido</span>' : '<span class="pill warn">Pendiente</span>';
}
function cardCobertura(){
  const k = mesClave(new Date()), meta = Number(DB.metaCobPct)||70, u = yo();
  const rutaProp = esAdmin() ? (dashVend==='todos' ? null : (vend(dashVend)?.ruta||null)) : (u?.ruta||null);
  const base = DB.clientes.filter(c=>!rutaProp || c.ruta===rutaProp);
  const calc = L => { const es = L.map(c=>cobEstado(c,k)), ok = es.filter(e=>e.marcado).length, n = L.length, need = Math.ceil(n*meta/100);
    return {n, ok, need, pct:n?Math.round(ok/n*100):0, cumple:n>0 && ok>=need, venta:es.reduce((a,e)=>a+e.ped.reduce((t,p)=>t+p.total,0),0)}; };
  const G = calc(base);
  const rutas = rutaProp ? [] : [...new Set(base.map(c=>c.ruta||'Sin ruta'))].sort().map(r=>({r, ...calc(base.filter(c=>(c.ruta||'Sin ruta')===r))}));
  const prev = new Date(); prev.setDate(1); prev.setMonth(prev.getMonth()-1); const kp = mesClave(prev), dlt = G.pct - (base.length ? Math.round(base.filter(c=>cobEstado(c,kp).marcado).length/base.length*100) : 0);
  /* Barra segmentada: parte llena con degradado + marca de la meta; el resto en rayitas */
  const barra = (X, big) => `<div class="cv-wrap${big?' big':''}"><div class="cv-top"><span class="cv-100">100%</span></div>
    <div class="cv-track" role="progressbar" aria-label="Clientes con compra" aria-valuemin="0" aria-valuemax="${X.n}" aria-valuenow="${X.ok}" aria-valuetext="${X.ok} de ${X.n} clientes, ${X.pct}%">
      <div class="cv-fill ${X.cumple?'ok':'no'}" style="width:${Math.max(X.pct,X.ok?8:0)}%">${big&&X.pct>=14?`<span class="cv-badge">${X.pct}%</span>`:''}</div>
      <span class="cv-meta" style="left:${meta}%" title="Meta ${meta}%"><i></i></span></div></div>`;
  return `<section class="card dg-wide cv-card"><div class="row between"><h2>Clientes con compra · ${esc(cobMesTxt(k))}</h2><span class="xs muted">${rutaProp?'Ruta '+esc(rutaProp):'Global'}</span></div>
    <div class="cv-big"><b class="tnum">${G.ok}</b><span class="cv-de">de ${G.n} clientes</span></div>
    <div class="cv-delta ${dlt>=0?'up':'down'}"><b>${dlt>0?'+':''}${dlt} pts</b> <span>vs mes anterior completo</span></div>
    ${barra(G,true)}
    <a class="cv-pill" href="#clientes" data-a="cob-ir"><span>${G.cumple?'<b>✓ Meta cumplida</b> · '+G.ok+' de '+G.n+' clientes (meta '+meta+'%)':'<b>'+G.ok+' compraron</b>, faltan '+plural(Math.max(0,G.need-G.ok),'cliente')+' para la meta de '+meta+'%'}</span><span class="cv-chev" aria-hidden="true">›</span></a>
    <p class="xs muted" style="margin:8px 0 0">Cada cliente cuenta una vez · ventas del mes ${clp(G.venta)}</p>
    ${rutas.length>1?`<ul class="rank" style="margin-top:8px">${rutas.map(X=>`<li style="grid-template-columns:minmax(0,1fr) auto"><span class="rk-t"><b>Ruta ${esc(X.r)}</b><small>${clp(X.venta)} en ventas</small></span><span class="rk-v tnum"><b>${X.ok}/${X.n}</b><small>${X.pct}% ${X.cumple?'· ✓':''}</small></span><span style="grid-column:1/-1">${barra(X,false)}</span></li>`).join('')}</ul>`:''}
  </section>`;
}
/* ===== 2.80: Panel de avance del mes (gráficos en SVG, funcionan sin internet) =====
   1) Venta acumulada contra la meta, con proyección.  2) Efectividad acumulada (como ICB) contra la meta a la fecha.
   3) Efectividad por día de visita.  4) Venta por categoría.  5) Cobranza por antigüedad.  6) Clientes que dejaron de comprar. */
const PC = {a:'var(--c1)', b:'var(--c3)', c:'var(--c4)', m:'var(--muted)', r:'#DC2626', g:'var(--line)'};
function svgLinea(o){
  /* o: {n (puntos totales del eje x), etiquetas:[{i,t}], series:[{v:[...], col, dash, w, area, nombre}], max, fmt} */
  /* W y H: medida del dibujo; en espacios anchos se pide más ancho para que las letras no crezcan. une: conecta los días sin dato */
  const W = o.W||340, H = o.H||190, L = 44, R = 10, T = 12, B = 26, w = W-L-R, h = H-T-B;
  const max = Math.max(1, o.max || Math.max(...o.series.flatMap(s=>s.v.filter(x=>x!=null)))) * 1.05;
  const X = i => L + (o.n<=1 ? 0 : i/(o.n-1)*w), Y = v => T + h - v/max*h;
  const grid = [0, .25, .5, .75, 1].map(f=>{ const v = max/1.05*f, y = Y(v); return `<line x1="${L}" x2="${W-R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${PC.g}" stroke-width="1"/><text x="${L-6}" y="${(y+3.5).toFixed(1)}" text-anchor="end" class="ch-ax">${o.fmt(v)}</text>`; }).join('');
  const xs = (o.etiquetas||[]).map(e=>`<text x="${X(e.i).toFixed(1)}" y="${H-8}" text-anchor="middle" class="ch-ax">${esc(e.t)}</text>`).join('');
  const path = (v, une) => { let d = '', on = false; v.forEach((y,i)=>{ if (y==null){ if (!une) on = false; return; } d += (on?'L':'M')+X(i).toFixed(1)+' '+Y(y).toFixed(1)+' '; on = true; }); return d; };
  const ser = o.series.map(s=>{ const d = path(s.v, s.une); if (!d) return '';
    const last = s.v.reduce((a,y,i)=>y!=null?i:a, -1), first = s.v.findIndex(y=>y!=null);
    const area = s.area ? `<path d="${d} L${X(last).toFixed(1)} ${Y(0).toFixed(1)} L${X(first).toFixed(1)} ${Y(0).toFixed(1)} Z" fill="${s.col}" opacity=".12"/>` : '';
    const pt = s.punto && last>=0 ? `<circle cx="${X(last).toFixed(1)}" cy="${Y(s.v[last]).toFixed(1)}" r="4.5" fill="${s.col}" stroke="var(--surface)" stroke-width="2"/>` : '';
    return area + `<path d="${d}" fill="none" stroke="${s.col}" stroke-width="${s.w||2.5}" ${s.dash?`stroke-dasharray="${s.dash}"`:''} stroke-linecap="round" stroke-linejoin="round"/>` + pt; }).join('');
  const hoyL = o.hoy!=null ? `<line x1="${X(o.hoy).toFixed(1)}" x2="${X(o.hoy).toFixed(1)}" y1="${T}" y2="${T+h}" stroke="${PC.m}" stroke-dasharray="2 3" opacity=".6"/><text x="${X(o.hoy).toFixed(1)}" y="${T+8}" text-anchor="${o.hoy>o.n*.8?'end':'start'}" dx="${o.hoy>o.n*.8?-4:4}" class="ch-ax">hoy</text>` : '';
  const ley = `<div class="ch-ley">${o.series.filter(s=>s.nombre).map(s=>`<span><i style="background:${s.col};${s.dash?'background:repeating-linear-gradient(90deg,'+s.col+' 0 4px,transparent 4px 7px)':''}"></i>${esc(s.nombre)}</span>`).join('')}</div>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="${esc(o.aria||'Gráfico')}">${grid}${hoyL}${ser}${xs}</svg>${ley}`;
}
function svgBarrasH(items, fmt, col){
  /* items: [{t, v, s(subtítulo), col}] */
  if (!items.length) return '<p class="small muted">Sin datos aún.</p>';
  const max = Math.max(1, ...items.map(x=>x.v));
  return `<div class="chb">${items.map(x=>`<div class="chb-f"><div class="chb-t"><span>${esc(x.t)}</span><b class="tnum">${fmt(x.v)}</b></div><div class="chb-b"><i style="width:${Math.max(2, x.v/max*100).toFixed(1)}%;background:${x.col||col||PC.a}"></i></div>${x.s?`<span class="xs muted">${esc(x.s)}</span>`:''}</div>`).join('')}</div>`;
}
function svgColumnas(items, fmt, meta){
  /* items: [{t, v, n(texto), col}]  meta: línea horizontal (opcional) */
  const W = 340, H = 170, L = 8, R = 8, T = 16, B = 30, w = W-L-R, h = H-T-B, n = items.length || 1, bw = Math.min(42, w/n*0.62);
  const max = Math.max(1, meta||0, ...items.map(x=>x.v)) * 1.08, Y = v => T + h - v/max*h;
  const bars = items.map((x,i)=>{ const cx = L + (i+.5)*w/n, y = Y(x.v);
    return `<rect x="${(cx-bw/2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(T+h-y).toFixed(1)}" rx="5" fill="${x.col||PC.a}"/><text x="${cx.toFixed(1)}" y="${(y-5).toFixed(1)}" text-anchor="middle" class="ch-v">${fmt(x.v)}</text><text x="${cx.toFixed(1)}" y="${H-14}" text-anchor="middle" class="ch-ax">${esc(x.t)}</text>${x.n?`<text x="${cx.toFixed(1)}" y="${H-3}" text-anchor="middle" class="ch-ax2">${esc(x.n)}</text>`:''}`; }).join('');
  const m = meta ? `<line x1="${L}" x2="${W-R}" y1="${Y(meta).toFixed(1)}" y2="${Y(meta).toFixed(1)}" stroke="${PC.r}" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W-R}" y="${(Y(meta)-4).toFixed(1)}" text-anchor="end" class="ch-ax" fill="${PC.r}">meta ${fmt(meta)}</text>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="Gráfico de columnas"><line x1="${L}" x2="${W-R}" y1="${T+h}" y2="${T+h}" stroke="${PC.g}"/>${bars}${m}</svg>`;
}
const clpK = v => v>=1e6 ? '$'+numTxt(v/1e6, v>=1e7?0:1)+'M' : v>=1e3 ? '$'+Math.round(v/1e3)+'k' : '$'+Math.round(v);
function panelVend(){ return esAdmin() ? (dashVend==='todos' ? null : dashVend) : DB.actual; }
function vPanel(){
  const vid = panelVend(), now = new Date(), y = now.getFullYear(), m = now.getMonth(), mk = mesClave(now), dHoy = now.getDate(), nDias = new Date(y, m+1, 0).getDate();
  const vs = vid ? [vend(vid)].filter(Boolean) : DB.vendedores.filter(v=>v.activo!==false && v.ruta);
  const ids = new Set(vs.map(v=>v.id)), rutas = new Set(vs.map(v=>v.ruta).filter(Boolean));
  const ps = DB.pedidos.filter(p=>vigente(p) && !p.anterior && ids.has(p.vendedorId) && mesClave(new Date(p.fecha))===mk);
  /* 1) venta acumulada vs meta */
  const porDia = Array(nDias).fill(0); ps.forEach(p=>{ porDia[new Date(p.fecha).getDate()-1] += p.total; });
  const acum = []; let s = 0; for (let i=0;i<nDias;i++){ s += porDia[i]; acum.push(i<dHoy ? s : null); }
  const M = vs.map(v=>mesVendedor(v.id)), metaMes = M.reduce((a,x)=>a+x.metaMes,0), venta = s;
  const hab = []; let hc = 0; for (let i=1;i<=nDias;i++){ if (new Date(y,m,i).getDay()!==0) hc++; hab.push(hc); }
  const metaL = metaMes ? hab.map(k=>metaMes*k/hc) : null;
  const habHoy = hab[dHoy-1] || 1, proyF = Math.round(venta/habHoy*hc);
  const proyL = Array(nDias).fill(null); if (venta>0){ proyL[dHoy-1] = venta; for (let i=dHoy;i<nDias;i++) proyL[i] = venta/habHoy*hab[i]; }
  const et = [0, 6, 13, 20, nDias-1].map(i=>({i, t:String(i+1)}));
  const ancho = window.innerWidth>=620, g1 = svgLinea({W:ancho?640:340, H:ancho?218:200, n:nDias, hoy:dHoy-1, etiquetas:et, fmt:clpK, aria:'Venta acumulada del mes contra la meta', series:[
    metaL && {v:metaL, col:PC.m, dash:'5 5', w:1.8, nombre:'Meta '+clpK(metaMes)},
    {v:proyL, col:'var(--accent)', dash:'2 5', w:2, nombre:'Proyección '+clpK(proyF)},
    {v:acum, col:'var(--accent)', area:true, punto:true, w:3, nombre:'Venta '+clpK(venta)}].filter(Boolean)});
  /* 2) efectividad acumulada (como ICB) vs meta a la fecha, una línea por ruta */
  const efs = vs.map(v=>({v, A:bonoAuto(v.id, mk)})).filter(x=>x.A.nC);
  const colR = ['var(--c1)','var(--c2)','var(--c3)','var(--c4)','var(--c5)'];
  let g2 = '<p class="small muted">Carga los clientes de la ruta con sus días de visita para ver la efectividad.</p>', resEf = '';
  if (efs.length){
    const idx = d => new Date(d.k+'T12:00:00').getDate()-1;
    const serie = x => { const v = Array(nDias).fill(null); x.A.dias.forEach(d=>{ v[idx(d)] = d.acum; }); return v; };
    const metaS = (()=>{ const v = Array(nDias).fill(null); efs[0].A.dias.forEach(d=>{ v[idx(d)] = d.metaAcum; }); return v; })();
    g2 = svgLinea({n:nDias, hoy:dHoy-1, etiquetas:et, max:Math.max(BONO.meta, ...efs.map(x=>x.A.efAcum)), fmt:v=>Math.round(v)+'%', aria:'Efectividad acumulada contra la meta a la fecha', series:[
      {v:metaS, une:true, col:PC.r, dash:'5 4', w:1.8, nombre:'Meta a la fecha'},
      ...efs.map((x,i)=>({v:serie(x), une:true, col:efs.length>1?colR[i%5]:PC.b, punto:true, area:efs.length===1, w:3, nombre:(efs.length>1?x.v.ruta+' ':'Acumulado ')+numTxt(x.A.efAcum,1)+'%'}))]});
    if (efs.length===1){ const A = efs[0].A, dif = A.efAcum - A.metaHoy; resEf = `<p class="small ${dif>=-0.05?'ok-t':'bad-t'}" style="margin:0"><b>${dif>=-0.05?'Vas al día':'Vas '+numTxt(-dif,1)+' puntos atrasado'}</b> · ritmo ${numTxt(A.efProy,1)}% de tus visitas con compra.</p>`; }
  }
  /* 3) efectividad por día de visita */
  const porDs = {}; efs.forEach(x=>x.A.dias.forEach(d=>{ const o = porDs[d.ds] ||= {p:0,c:0}; o.p += d.prog; o.c += d.con; }));
  const colsDs = [1,2,3,4,5,6].filter(k=>porDs[k] && porDs[k].p).map(k=>{ const o = porDs[k], pc = o.c/o.p*100; return {t:DIAS_C[k], v:pc, n:o.c+'/'+o.p, col: pc>=BONO.meta ? 'var(--c3)' : pc>=BONO.meta*.75 ? 'var(--c4)' : PC.r}; });
  const peor = colsDs.slice().sort((a,b)=>a.v-b.v)[0];
  /* 4) venta por categoría */
  const cat = {}; ps.forEach(p=>p.items.forEach(l=>{ const pr = prod(l.sku), k = pr ? catDe(pr) : 'Otros'; cat[k] = (cat[k]||0) + lineaSubtotal(l); }));
  const totCat = Object.values(cat).reduce((a,b)=>a+b,0);
  const cats = Object.entries(cat).sort((a,b)=>b[1]-a[1]); const catItems = cats.slice(0,7).map(([t,v],i)=>({t, v, s:Math.round(v/totCat*100)+'% de la venta', col:colR[i%5]}));
  if (cats.length>7) catItems.push({t:'Otras '+(cats.length-7), v:cats.slice(7).reduce((a,x)=>a+x[1],0), col:PC.m});
  /* 5) cobranza por antigüedad */
  const h0 = new Date(); h0.setHours(0,0,0,0); const T0 = h0.getTime();
  const tramos = [['Al día',0],['1–7 días',0],['8–15 días',0],['16–30 días',0],['Más de 30',0]], nT = [0,0,0,0,0];
  DB.pedidos.filter(p=>vigente(p) && !p.pagado && ids.has(p.vendedorId)).forEach(p=>{ const at = Math.floor((T0 - venceDe(p))/DIA_MS), sal = saldoPed(p); if (sal<=0) return;
    const i = at<=0 ? 0 : at<=7 ? 1 : at<=15 ? 2 : at<=30 ? 3 : 4; tramos[i][1] += sal; nT[i]++; });
  const colT = ['var(--c3)','var(--c4)','#F97316','#EF4444','#991B1B'];
  const totDeu = tramos.reduce((a,x)=>a+x[1],0);
  /* 6) clientes que dejaron de comprar (compraron el mes pasado, este mes no, y ya pasó su día de visita) */
  const prev = new Date(y, m-1, 15), mkp = mesClave(prev);
  const vPrev = {}; DB.pedidos.forEach(p=>{ if (vigente(p) && ids.has(p.vendedorId) && mesClave(new Date(p.fecha))===mkp) vPrev[p.clienteId] = (vPrev[p.clienteId]||0)+p.total; });
  const compro = new Set(ps.map(p=>p.clienteId));
  const yaPaso = c => (c.dias||[]).some(ds=>{ for (let i=1;i<=dHoy;i++) if ((new Date(y,m,i).getDay()||7)===ds) return true; return false; });
  const riesgo = Object.entries(vPrev).map(([id,v])=>({c:cli(id), v})).filter(x=>x.c && (!rutas.size || rutas.has(x.c.ruta)) && !compro.has(x.c.id) && yaPaso(x.c)).sort((a,b)=>b.v-a.v).slice(0,6);
  const sel = esAdmin() ? `<select class="input" id="dash-vend" aria-label="Ruta o vendedor" style="max-width:220px"><option value="todos">Todas las rutas</option>${DB.vendedores.filter(v=>v.activo!==false && v.ruta).map(v=>`<option value="${esc(v.id)}" ${dashVend===v.id?'selected':''}>${esc(v.ruta+' · '+v.nombre)}</option>`).join('')}</select>` : '';
  const dq = hc-hab[dHoy-1], pcM = metaMes ? Math.floor(venta/metaMes*100) : 0;
  return `<div class="dz"><div class="dsw seg" role="tablist" aria-label="Vista de inicio"><a href="#inicio" role="tab" aria-selected="false">Mi día</a><a href="#dashboard" role="tab" aria-selected="false">Dashboard</a><a href="#panel" role="tab" aria-selected="true">Avance</a></div>
  <header class="dash-h"><div><p class="eyebrow">${esc(vid ? (vend(vid)?.ruta?'Ruta '+vend(vid).ruta+' · ':'')+(vend(vid)?.nombre||'') : 'Todas las rutas')} · ${esc(mesTxt(mk))}</p><h1>Avance del mes</h1><p class="muted small">Día ${dHoy} de ${nDias} · ${hab[dHoy-1]} de ${hc} días hábiles</p></div>${sel}</header>
  <div class="dz-1">
    <section class="cuero" aria-label="Venta acumulada del mes">
      <div class="cu-h"><h2>Venta acumulada</h2></div>
      <div class="cu-t"><div class="cu-v">${rodillo(clp(venta))}<p>${metaMes?`<span class="dpill neu">${pcM}% de la meta</span>`:''}<span>en ${plural(ps.length,'pedido')}</span></p></div>
        <dl class="cu-d"><div><dt>Meta</dt><dd><b class="tnum">${metaMes?clp(metaMes):'Sin definir'}</b></dd></div><div><dt>Cierre estimado</dt><dd><b class="tnum">${clp(proyF)}</b></dd></div><div><dt>Días hábiles</dt><dd><b class="tnum">${dq ? 'Quedan '+dq : 'Último'}</b></dd></div></dl></div>
      ${g1}
      <p class="small cu-n">${metaMes ? (venta>=metaMes ? '<b>Meta del mes cumplida.</b>' : proyF>=metaMes ? '<b>Al ritmo actual superas la meta.</b>' : `Al ritmo actual cierras ${clp(metaMes-proyF)} bajo la meta.`) : 'Define la meta mensual del vendedor (Más → Vendedores) para ver la línea de meta.'}</p>
    </section>
    <section class="card"><div class="row between"><h2>Efectividad ICB</h2><span class="small muted">meta ${BONO.meta}%</span></div>${g2}${resEf}</section>
  </div>
  ${correaMeta()}
  <div class="dgrid">
    <section class="card"><h2>Efectividad por día de visita</h2>${colsDs.length ? svgColumnas(colsDs, v=>Math.round(v)+'%', BONO.meta) + (peor && peor.v<BONO.meta ? `<p class="small" style="margin:0">El día más bajo es el <b>${esc(peor.t.toLowerCase())}</b> (${Math.round(peor.v)}%). Revisa esos clientes: horario de visita, stock o precio.</p>` : '') : '<p class="small muted">Aún sin visitas programadas este mes.</p>'}</section>
    <section class="card"><div class="row between"><h2>Venta por categoría</h2><span class="small muted tnum">${clp(totCat)}</span></div>${svgBarrasH(catItems, clpK)}</section>
  </div>
  <div class="dgrid">
    <section class="card"><div class="row between"><h2>Cobranza por antigüedad</h2><span class="small muted tnum">${clp(totDeu)}</span></div>
      ${totDeu ? `<div class="ch-stack" role="img" aria-label="Deuda por antigüedad">${tramos.map((x,i)=>x[1]?`<i style="flex:${x[1]};background:${colT[i]}" title="${esc(x[0])}"></i>`:'').join('')}</div>${svgBarrasH(tramos.map((x,i)=>({t:x[0], v:x[1], s:nT[i]?plural(nT[i],'documento'):'', col:colT[i]})), clp)}` : '<p class="small muted">Sin deudas pendientes.</p>'}</section>
    <section class="card"><div class="row between"><h2>Dejaron de comprar</h2><span class="xs muted">compraron el mes pasado, este mes no</span></div>
      ${riesgo.length ? `<div class="chb">${riesgo.map(x=>`<div class="chb-f riesgo-f"><div class="chb-t"><span>${esc(x.c.nombre)}</span><b class="tnum">${clp(x.v)}</b></div><span class="xs muted">${esc((x.c.ruta?x.c.ruta+' · ':'')+(x.c.dias||[]).map(d=>DIAS_C[d]).join(', '))} · el mes pasado</span><div class="row" style="gap:6px;margin-top:4px"><button class="btn sm" type="button" data-a="vender" data-id="${esc(x.c.id)}">Tomar pedido</button>${x.c.fono?`<a class="btn sm ghost" href="https://wa.me/${fonoDig(x.c.fono)}" target="_blank" rel="noopener">WhatsApp</a>`:''}</div></div>`).join('')}</div>` : '<p class="small muted">Todos los clientes del mes pasado ya compraron o aún no les toca visita.</p>'}</section>
  </div></div>`;
}

/* ===== 2.173 · Tablero de cuero: piezas propias =====
   Rodillo: las cifras giran como un cuentakilómetros, solo cuando el valor cambió. */
let dashRod = null;
function rodillo(txt){
  const gira = dashRod!==txt; dashRod = txt; let n = 0;
  return `<b class="rod${gira?' gira':''}"><span class="lat-vo">${txt}</span><span aria-hidden="true">${[...txt].map(c=>/\d/.test(c) ? `<i class="rd" style="--d:${c};--i:${n++}">${c}<i>0 1 2 3 4 5 6 7 8 9</i></i>`.replace('0 1 2 3 4 5 6 7 8 9','0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9') : `<i class="rs">${c}</i>`).join('')}</span></b>`;
}
/* Vendedores y rutas que abarca el filtro del dashboard */
function dashAlcance(){
  const uno = !esAdmin() ? DB.actual : dashVend==='todos' ? null : dashVend;
  const vs = uno ? [vend(uno)].filter(Boolean) : DB.vendedores.filter(v=>v.activo!==false && v.ruta);
  return { uno, vs, rutas:[...new Set(vs.map(v=>v.ruta).filter(Boolean))].sort() };
}
/* Meta del mes como correa de carga: el trinquete es la meta; la marca, dónde deberías ir hoy */
function correaMeta(vid){
  const A = vid ? {vs:[vend(vid)].filter(Boolean)} : dashAlcance(), M = A.vs.map(v=>mesVendedor(v.id)).filter(m=>m.metaMes>0);
  const mes = new Date().toLocaleDateString('es-CL',{month:'long'});
  if (!M.length) return `<section class="correa sin" aria-label="Meta del mes"><div class="co-h"><h2>Meta de ${esc(mes)}</h2></div><p class="small">${esAdmin()?'Aún no hay meta de venta. <a class="link" href="#vendedores">Definirla en Vendedores →</a>':'Pide al administrador que defina tu meta de venta.'}</p></section>`;
  const S = k => M.reduce((a,m)=>a+m[k],0), meta = S('metaMes'), venta = S('venta'), falta = Math.max(0, meta-venta), q = M[0].quedan, pct = venta/meta*100, ideal = M[0].trans/M[0].tot*100;
  const an = Math.min(100, pct), txt = Math.floor(pct)+'%';
  return `<section class="correa" aria-label="Meta del mes"><div class="co-h"><h2>Meta de ${esc(mes)}</h2><span class="tnum">${falta ? `Faltan <b>${clp(falta)}</b>` : '<b>Meta cumplida</b>'}</span></div>
    <div class="co-p" role="progressbar" aria-label="Avance de la meta de ${esc(mes)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(an)}" aria-valuetext="${txt}: ${clp(venta)} de ${clp(meta)}">
      <div class="co-c"><div class="co-f${an>=100?' llena':''}" style="width:${an.toFixed(1)}%">${an>=16?`<b class="tnum">${txt}</b>`:''}</div>${an<16?`<b class="co-n tnum" style="left:${an.toFixed(1)}%">${txt}</b>`:''}<span class="co-hoy" style="left:${ideal.toFixed(1)}%"></span></div>
      <svg class="co-t" viewBox="0 0 54 60" width="54" height="60" aria-hidden="true"><defs><linearGradient id="co-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F9F8"/><stop offset=".48" stop-color="#AEB9B4"/><stop offset=".52" stop-color="#8A9691"/><stop offset="1" stop-color="#D9E0DD"/></linearGradient></defs><rect x="2" y="3" width="50" height="54" rx="9" fill="url(#co-m)" stroke="#5F6B66"/><rect x="10" y="12" width="34" height="36" rx="5" fill="#14201B"/><g fill="url(#co-m)" stroke="#5F6B66" stroke-width=".8"><path d="M27 15l3 4 5-1 1 5 4 2-2 5 2 5-4 2-1 5-5-1-3 4-3-4-5 1-1-5-4-2 2-5-2-5 4-2 1-5 5 1z"/></g><circle cx="27" cy="30" r="5" fill="#14201B"/></svg></div>
    <div class="co-r tnum"><span><b>${clp(venta)}</b> de ${clp(meta)}</span><span class="co-l"><i></i>${pct>=ideal ? 'Vas sobre el ritmo de hoy' : 'A hoy deberías llevar '+clp(meta*ideal/100)}</span>${falta && q ? `<span>${clp(falta/q)} por día en ${plural(q,'día hábil','días hábiles')}</span>`:''}</div></section>`;
}
/* Hoy: visitas de la ruta y lo que necesita atención, con enlace a cada pantalla */
function cardHoy(venc){
  const A = dashAlcance(), vis = visitasHoy();
  const R = A.rutas.map(r=>{ const L = clientesHoy(r); return { r, L, n:L.filter(c=>vis[c.id]).length }; });
  const barra = (n,t) => `<span class="ho-b"><i style="width:${t?(n/t*100).toFixed(0):0}%"></i></span>`;
  let ag;
  if (!R.some(x=>x.L.length)) ag = '<p class="small muted">Hoy no hay clientes programados.</p>';
  else if (R.length===1){ const x = R[0], F = x.L.filter(c=>!vis[c.id]); ag = `<div class="ho-r"><span><span><b>${x.n} de ${x.L.length}</b> clientes visitados</span></span>${barra(x.n,x.L.length)}</div>${F.length ? `<ul class="ho-v">${F.slice(0,3).map(c=>`<li><b>${esc(c.nombre)}</b><small>${esc([c.dir,c.comuna].filter(Boolean).join(', ')||'Sin dirección')}</small></li>`).join('')}</ul>${F.length>3?`<p class="xs muted">y ${F.length-3} más por visitar</p>`:''}` : '<p class="small ho-ok">Todos los clientes de hoy visitados.</p>'}`; }
  else ag = R.map(x=>`<div class="ho-r"><span><b>Ruta ${esc(x.r)}</b><small class="tnum">${x.L.length?`${x.n} de ${x.L.length}`:'sin clientes hoy'}</small></span>${barra(x.n,x.L.length)}</div>`).join('');
  const it = [], add = (n, t, s, h, ic, mal) => { if (n) it.push(`<li><a href="#${h}"><span class="ho-i${mal?' mal':''}">${ico(ic,18)}</span><span><b>${t}</b><small class="tnum">${s}</small></span>${ico('chev',16)}</a></li>`); };
  add(venc.length, plural(venc.length,'documento vencido','documentos vencidos'), clp(venc.reduce((a,p)=>a+saldoPed(p),0))+' por cobrar', 'cobranza', 'cobranza', true);
  const h0 = new Date(); h0.setHours(0,0,0,0); const pv = DB.pedidos.filter(p=>vigente(p) && !p.pagado && dashScope(p) && saldoPed(p)>0 && venceDe(p)>=h0.getTime() && venceDe(p)<h0.getTime()+7*DIA_MS);
  add(pv.length, plural(pv.length,'documento vence','documentos vencen')+' en 7 días', clp(pv.reduce((a,p)=>a+saldoPed(p),0))+' por cobrar', 'cobranza', 'cobro');
  const en = DB.pedidos.filter(p=>pendEntrega(p) && dashScope(p)); add(en.length, plural(en.length,'entrega pendiente','entregas pendientes'), clp(en.reduce((a,p)=>a+p.total,0))+' en pedidos', 'reparto', 'reparto');
  const fa = DB.pedidos.filter(p=>pendFact(p) && dashScope(p)); add(fa.length, plural(fa.length,'venta','ventas')+' sin facturar', clp(fa.reduce((a,p)=>a+p.total,0)), 'documentos', 'documentos');
  const tr = trLista().filter(t=>t.estado==='enviado' && A.vs.some(v=>v.id===t.destinoId)); add(tr.length, plural(tr.length,'traspaso')+' por recibir', 'Confirma la mercadería', 'traspasos', 'traspaso');
  return `<section class="card ho"><div class="row between"><h2>Hoy</h2><a class="link" href="#clientes">Ver clientes →</a></div>${ag}
    <h3>Necesita atención</h3>${it.length?`<ul class="ho-p">${it.join('')}</ul>`:'<p class="small ho-ok">Todo al día.</p>'}</section>`;
}
function vDashboard(){
  const R = dashRango(dashPer);
  const ps = dashPeds(R.desde, R.hasta), pp = dashPeds(R.pDesde, R.pHasta);
  const M = dashMetricas(ps), Mp = dashMetricas(pp);
  const ambito = esAdmin() ? (dashVend==='todos' ? 'Todas las rutas' : (vend(dashVend)?.nombre||'')+(vend(dashVend)?.ruta?' · Ruta '+vend(dashVend).ruta:'')) : (yo()?.nombre||'')+(yo()?.ruta?' · Ruta '+yo().ruta:'');
  const deuda = DB.pedidos.filter(p=>vigente(p) && !p.pagado && dashScope(p)); const h0 = new Date(); h0.setHours(0,0,0,0);
  const venc = deuda.filter(p=>venceDe(p)<h0.getTime());
  const prodAgg = {}; ps.forEach(p=>p.items.forEach(l=>{ const k = l.sku; (prodAgg[k] ||= {t:l.desc, v:0, u:0}); prodAgg[k].v += lineaSubtotal(l); prodAgg[k].u += unidadesItem(l.cant,l.modo,l.disp); }));
  const totProd = Object.values(prodAgg).reduce((a,x)=>a+x.v,0);
  const hayCosto = esAdmin() && DB.productos.some(p=>p.costo>0);
  let gan = 0, ventaCon = 0, ventaTot = 0; const ganAgg = {};
  if (hayCosto) ps.forEach(p=>p.items.forEach(l=>{ const sub = lineaSubtotal(l), neto = preciosConIva() ? sub/(1+IVA) : sub; ventaTot += neto; const pr = prod(l.sku); if (pr && pr.costo>0){ const u = unidadesItem(l.cant,l.modo,l.disp), g = neto - pr.costo*u; gan += g; ventaCon += neto; (ganAgg[l.sku] ||= {t:l.desc, v:0, u:0}); ganAgg[l.sku].v += g; ganAgg[l.sku].u += u; } }));
  const topG = Object.values(ganAgg).sort((a,b)=>b.v-a.v).slice(0,5).map(x=>({t:nomProd(x.t), s:x.u.toLocaleString('es-CL')+' un', v:Math.round(x.v)}));
  const top = Object.values(prodAgg).sort((a,b)=>b.v-a.v).slice(0,5).map(x=>({t:nomProd(x.t), s:x.u.toLocaleString('es-CL')+' un', v:x.v}));
  const porVend = esAdmin() && dashVend==='todos' ? DB.vendedores.map(v=>{ const x = ps.filter(p=>p.vendedorId===v.id); return {t:v.nombre, s:(v.ruta?'Ruta '+v.ruta+' · ':'')+plural(x.length,'pedido'), v:x.reduce((a,p)=>a+p.total,0)}; }).filter(f=>f.v>0).sort((a,b)=>b.v-a.v) : null;
  const ahora = new Date();
  const dato = (t, v, d) => `<div><dt>${t}</dt><dd><b class="tnum">${v}</b>${d}</dd></div>`;
  return `<div class="dz">
  <div class="dsw seg" role="tablist" aria-label="Vista de inicio"><a href="#inicio" role="tab" aria-selected="false">Mi día</a><a href="#dashboard" role="tab" aria-selected="true">Dashboard</a><a href="#panel" role="tab" aria-selected="false">Avance</a></div>
  <header class="dash-h"><div><p class="eyebrow">${esc(ambito)}</p><h1>Dashboard</h1><p class="muted small">Actualizado a las ${ahora.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false})}</p>${chipRespaldo()}</div>
    <div class="dash-f">${esAdmin()?`<select class="input" id="dash-vend" aria-label="Ruta o vendedor"><option value="todos">Todas las rutas</option>${DB.vendedores.filter(v=>v.activo!==false).map(v=>`<option value="${esc(v.id)}" ${dashVend===v.id?'selected':''}>${esc(v.nombre)}${v.ruta?' · '+esc(v.ruta):''}</option>`).join('')}</select>`:''}</div></header>
  ${DB.ejemplo && DB.pedidos.filter(p=>p.demo).length===0 ? `<div class="notice info row between"><span>Con los datos de ejemplo hay pocas ventas. Carga un historial de ejemplo de 12 meses para ver el dashboard completo.</span><button class="btn sm" type="button" data-a="dash-demo">Cargar historial de ejemplo</button></div>`:''}
  <div class="dz-1">
    <section class="cuero" aria-label="Ventas del período">
      <div class="cu-h"><h2>Ventas</h2><div class="seg" role="group" aria-label="Período">${DASH_PER.map(([k,t])=>`<button type="button" data-a="dash-per" data-k="${k}" aria-pressed="${dashPer===k}">${t}</button>`).join('')}</div></div>
      <div class="cu-t"><div class="cu-v">${rodillo(clp(M.v))}<p>${dashDelta(M.v,Mp.v)}<span>${Mp.v?R.comp:''}</span></p></div>
        <dl class="cu-d">${dato('Pedidos',M.n.toLocaleString('es-CL'),Mp.n?dashDelta(M.n,Mp.n):'')}${dato('Clientes',M.c.toLocaleString('es-CL'),Mp.c?dashDelta(M.c,Mp.c):'')}${dato('Ticket promedio',clp(M.t),Mp.t?dashDelta(M.t,Mp.t):'')}</dl></div>
      ${graficoVentas(R, ps, pp)}
    </section>
    ${cardHoy(venc)}
  </div>
  ${correaMeta()}
  <div class="dgrid">
    <section class="card"><div class="row between"><h2>Productos más vendidos</h2>${hayCosto?`<div class="seg" role="group" aria-label="Ordenar por">${[['venta','Venta'],['ganancia','Ganancia']].map(([k,t])=>`<button type="button" data-a="dash-prodv" data-v="${k}" aria-pressed="${dashProdV===k}">${t}</button>`).join('')}</div>`:''}</div>
      ${hayCosto && dashProdV==='ganancia' ? `<p class="rk-sum tnum">Ganancia estimada <b>${clpG(Math.round(gan))}</b> · margen <b>${ventaCon?Math.round(gan/ventaCon*100):0}%</b> (costo cargado en el ${ventaTot?Math.round(ventaCon/ventaTot*100):0}% de lo vendido)</p>${ranking(topG, clpG, Math.round(gan))}` : ranking(top, clp, totProd)}</section>
    <div class="dz-col">
    ${porVend ? `<section class="card"><h2>Ventas por vendedor</h2>${ranking(porVend, clp, porVend.reduce((a,f)=>a+f.v,0))}</section>` : ''}
    <section class="card"><div class="row between"><h2>Cobranza</h2><a class="link" href="#documentos">Ver documentos →</a></div>
      <div class="cob"><div><span class="dk-t">Por cobrar</span><b class="tnum">${clp(deuda.reduce((a,p)=>a+saldoPed(p),0))}</b><span class="muted small">${plural(deuda.length,'documento')}</span></div>
      <div><span class="dk-t">Vencido</span><b class="tnum" style="color:${venc.length?'#D92D20':'inherit'}">${clp(venc.reduce((a,p)=>a+saldoPed(p),0))}</b><span class="muted small">${plural(venc.length,'documento')}</span></div></div>
      ${venc.length?`<ul class="barras" style="margin-top:12px">${venc.slice(0,3).map(p=>`<li class="row between"><span class="bar-t">${esc(cli(p.clienteId)?.nombre||'—')}<small class="muted">${esc(nroDoc(p))} · ${fechaDM(new Date(p.fecha))}</small></span><b class="tnum">${clp(saldoPed(p))}</b></li>`).join('')}</ul>`:''}
    </section>
    </div>
    <section class="card"><h2>Ventas por forma de pago</h2>${donaPagos(ps)}</section>
  </div>
  <div class="dz-2">${cardCobertura()}<div class="dz-col">${esAdmin() && dashVend==='todos' ? cardBonoRutas() : cardBono(esAdmin()?dashVend:DB.actual, {wide:true, nombre:esAdmin()})}${cardFocos()||''}</div></div>
  ${cardUltVentas(dashScope)}
  <footer class="dash-foot">© ${ahora.getFullYear()} ${esc(DB.empresa?.razon||'Rumbo')} · Rumbo v${VERSION} · Datos guardados en este teléfono</footer></div>`;
}
/* Historial de ejemplo (solo con datos de ejemplo): 12 meses de ventas pagadas, marcadas demo:true */
function cargarHistorialDemo(){
  let s = 20261120; const rnd = () => (s = (s*1103515245 + 12345) % 2147483648) / 2147483648;
  const vs = DB.vendedores.filter(v=>v.activo!==false && v.ruta && v.rol!=='admin');
  const pagos = ['efectivo','efectivo','efectivo','transferencia','transferencia','debito','tarjeta','credito'];
  const h0 = new Date(); h0.setHours(0,0,0,0); let n = 0;
  for (let d = 365; d >= 1; d--){
    const dia = new Date(h0.getTime() - d*DIA_MS); if (dia.getDay()===0) continue;
    const tendencia = 1 + (365-d)/365*0.5 + Math.sin(d/11)*0.15;
    vs.forEach(v=>{
      const cs = DB.clientes.filter(c=>c.ruta===v.ruta); if (!cs.length) return;
      const k = Math.round((1 + rnd()*2.4) * tendencia);
      for (let i=0;i<k;i++){
        const c = cs[Math.floor(rnd()*cs.length)], items = [];
        const nl = 1 + Math.floor(rnd()*3);
        for (let j=0;j<nl;j++){ const p = DB.productos[Math.floor(rnd()*DB.productos.length)]; if (items.some(x=>x.sku===p.sku)) continue; const m = rnd()<0.7 ? 'display' : 'unidad'; items.push({sku:p.sku, desc:p.desc, cant: m==='display' ? 1+Math.floor(rnd()*3) : 2+Math.floor(rnd()*10), modo:m, disp:p.disp, precio:p.precio}); }
        const t = totales(items), pago = pagos[Math.floor(rnd()*pagos.length)];
        const f = new Date(dia.getTime() + (9 + rnd()*9)*3600000);
        DB.seq = (DB.seq||0) + 1;
        DB.pedidos.push({id:'h'+DB.seq, nro:DB.seq, fecha:f.toISOString(), vendedorId:v.id, clienteId:c.id, items, neto:t.neto, iva:t.iva, total:t.total, pago, doc: rnd()<0.6?'factura':'boleta', pagado: pago!=='credito' || d>40 || rnd()<0.5, demo:true});
        n++;
      }
    });
  }
  return n;
}

function vMas(){
  const pen = pendientes(); const ja = jornadaAbierta();
  const stT = Object.values(DB.stock[DB.actual]||{}).reduce((a,s)=>a+s.transito,0);
  const cart = carteraCobranza(), venc = cart.reduce((a,r)=>a+r.vencido,0), trp = trPend().length;
  // [ruta, título, detalle, ícono, color, contador/alerta]
  const grupos = [
    ['Día de trabajo', [
      ['jornada','Jornada', ja?'Abierta desde las '+hora(ja.inicio):'Sin abrir', 'jornada','#2563EB', pen.jornada?'Abrir':''],
      ['bono','Mi bono del mes', 'Efectividad, corte de factura y comisión según el anexo', 'bono','#CA8A04', ''],
      ['cierre','Cierre de jornada', ja?'Cuadre de caja, visitas y pendientes':'Resumen del día', 'cierre','#7C3AED', ''],
      ['mapa','Mapa de la ruta', 'Clientes por estado, deuda, calor de ventas y satélite', 'mapa','#16A34A', ''],
      ['reparto','Reparto de pendientes', (()=>{ const R = repParadas(); return R.length ? plural(R.length,'parada')+' · '+R.reduce((a,x)=>a+x.uds,0).toLocaleString('es-CL')+' un por entregar' : 'Sin entregas pendientes'; })(), 'reparto','#2563EB', (()=>{ const v = repParadas().filter(x=>x.vencida).length; return v ? v+' atrasada'+(v>1?'s':'') : ''; })()],
      ['recorrido','Recorrido GPS', 'Historial de la ruta por día, en el mapa', 'recorrido','#0891B2', ''],
      ['checklist','Check List Flota', checklistSemana()?'Hecho esta semana':'Pendiente esta semana', 'check','#0D9488', pen.checklist?'Pendiente':''],
    ]],
    ['Ventas y cobranza', [
      ['catalogo','Catálogo para clientes', Object.keys(FP).length?'Fotos y carrito, se envía por WhatsApp':'Precios con carrito, se envía por WhatsApp', 'catalogo','#DB2777', ''],
      ['asistente','Asistente de WhatsApp', (()=>{ const n = wbPendTotal(); return n ? plural(n,'pendiente')+' por revisar · demo' : 'Bot que atiende a tus clientes · demo'; })(), 'bot','#128C4A', wbPendTotal()?String(wbPendTotal()):''],
      ['cobranza','Cobranza', cart.length ? plural(cart.length,'cliente')+' · '+clp(cart.reduce((a,r)=>a+r.total,0)) : 'Sin deudas pendientes', 'cobranza','#16A34A', venc?'Vencido '+clp(venc):''],
      ['documentos','Documentos emitidos', 'Buscar, reimprimir y reenviar', 'documentos','#0891B2', ''],
      ['perdidas','Venta perdida', (()=>{ const t = resumenPerdidas(perdidasDe(DB.actual, desdeDias(7))).reduce((a,r)=>a+r.monto,0); return t ? 'Últimos 7 días: '+clp(t) : 'Lo que pidieron y no tenías'; })(), 'perdidas','#E11D48', ''],
      ['coberturas','Coberturas por producto foco', (()=>{ const X = fcCalc(mesClave(new Date())); return X.total ? X.ok+' de '+X.total+' focos cumplidos · cobertura '+fcPct(X.cob) : 'Clientes por ruta y producto foco'; })(), 'coberturas','#0F3D3E', ''],
      ['competencia','Exhibición y competencia', plural((DB.auditorias||[]).filter(x=>x.dia>=desdeDias(30)).length,'revisión','revisiones')+' en 30 días', 'competencia','#9333EA', ''],
    ]],
    ['Stock y caja', [
      ['stock','Mi stock', stT?'En tránsito: '+stT.toLocaleString('es-CL')+' un':'Disponible y en tránsito', 'stock','#EA580C', ''],
      ['merma','Merma y conteo', 'Vencidos, quebrados, devoluciones y conteo físico', 'merma','#DC2626', ''],
      ['qr','Códigos QR', 'Escanear pedidos y traspasos · pasar datos a otro teléfono', 'qr','#0F9F78', ''],
      ['traspasos','Traspasos de stock', trp?plural(trp,'traspaso')+' por recibir':'Pasar productos a otro gestor', 'traspaso','#D97706', trp?String(trp):''],
      ['caja','Movimientos de caja', 'Efectivo en tu poder: '+clp(cajaResumen(DB.actual).saldo), 'caja','#059669', ''],
    ]],
    ['Administración', [
      ['productos','Productos y precios', plural(DB.productos.length,'producto'), 'productos','#4F46E5', ''],
      ['vendedores','Vendedores', plural(DB.vendedores.length,'vendedor','vendedores'), 'equipo','#0284C7', ''],
      ['ayuda','Ayuda y manual', 'Cómo usar la app, paso a paso', 'ayuda','#2563EB', ''],
      ['perfil','Perfil y respaldo', 'Empresa, respaldo · versión '+VERSION, 'perfil','#475569', (()=>{ const d = diasSinRespaldo(); return DB.pedidos.length && (d===null || d>=3) ? 'Respaldar' : ''; })()],
    ]],
  ];
  return `<h1>Más</h1>${grupos.map(([g, its])=>{ const vis = its.filter(it=>esAdmin()||!SOLO_ADMIN.includes(it[0])); return vis.length ? `<section class="mas-grp" aria-label="${esc(g)}"><h2 class="mas-h">${esc(g)}</h2><div class="mas-list">${vis.map(([k,t,d,i,c,al])=>`<a class="mas-it${k==='reparto'&&repParadas().length?' viva':''}" href="#${k}" style="--h:${c}"><span class="mas-ic" aria-hidden="true">${ico(i,22)}${k==='reparto'&&repParadas().length?`<i class="mas-n">${repParadas().length}</i>`:''}</span><span class="mas-tx"><b>${esc(t)}</b><span>${esc(d)}</span>${al?`<em class="mas-al2">${esc(al)}</em>`:''}</span><span class="mas-ch" aria-hidden="true">${ico('chev',18)}</span></a>`).join('')}</div></section>` : ''; }).join('')}`;
}

