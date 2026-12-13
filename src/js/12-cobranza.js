/* ================= Cobranza ================= */
const TRAMOS = [['porvencer','Por vencer'],['v30','Vencido 1–30 días'],['v60','Vencido 31–60 días'],['v90','Vencido +60 días']];
function tramoDe(p){ const h = new Date(); h.setHours(0,0,0,0); const at = Math.round((h.getTime()-venceDe(p))/DIA_MS); return at<=0 ? 'porvencer' : at<=30 ? 'v30' : at<=60 ? 'v60' : 'v90'; }
let cobQ = '', cobTramo = '', cobComp = null;
/* Compromiso de pago por cliente: c.compromiso = {fecha, monto, nota, vid, creado}. Se borra solo cuando el cliente queda sin deuda. */
const compDias = c => c.compromiso ? vencDias(c.compromiso.fecha) : null;
const txtComp = c => { const d = compDias(c), m = c.compromiso.monto ? clp(c.compromiso.monto) : 'el pago'; return d<0 ? 'Prometió '+m+' para el '+fechaDM(c.compromiso.fecha+'T00:00:00')+' · atrasado '+plural(-d,'día') : d===0 ? 'Prometió '+m+' para hoy' : 'Prometió '+m+' para el '+fechaDM(c.compromiso.fecha+'T00:00:00'); };
function limpiarCompromisos(){ let n = 0; DB.clientes.forEach(c=>{ if (c.compromiso && !DB.pedidos.some(p=>p.clienteId===c.id && vigente(p) && !p.pagado && saldoPed(p)>0)){ delete c.compromiso; n++; } }); return n; }
function carteraCobranza(){
  const u = yo();
  const ps = DB.pedidos.filter(p=>vigente(p) && !p.pagado && saldoPed(p)>0 && (esAdmin() || p.vendedorId===DB.actual || cli(p.clienteId)?.ruta===u?.ruta));
  const por = new Map();
  ps.forEach(p=>{ const c = cli(p.clienteId); if (!c) return; const r = por.get(c.id) || {c, docs:[], total:0, porvencer:0, v30:0, v60:0, v90:0, atraso:0};
    const s = saldoPed(p), t = tramoDe(p); r.docs.push(p); r.total += s; r[t] += s;
    const h = new Date(); h.setHours(0,0,0,0); r.atraso = Math.max(r.atraso, Math.round((h.getTime()-venceDe(p))/DIA_MS)); por.set(c.id, r); });
  const filas = [...por.values()];
  // prioridad: lo vencido más antiguo y de mayor monto primero
  filas.forEach(r=>{ r.vencido = r.v30+r.v60+r.v90; r.prio = r.vencido ? r.vencido*(1+Math.max(0,r.atraso)/30) : 0; r.docs.sort((a,b)=>a.fecha.localeCompare(b.fecha)); });
  filas.forEach(r=>{ const d = compDias(r.c); r.compHoy = d!==null && d<=0; });
  filas.sort((a,b)=>(b.compHoy-a.compHoy) || b.prio-a.prio || b.total-a.total);
  return filas;
}
function textoRecordatorio(r){
  const e = DB.empresa, v = yo() || {}, fmt = t => new Date(t).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-');
  const h = new Date(); h.setHours(0,0,0,0);
  const L = ['Estimado(a) *'+r.c.nombre+'*,', 'Junto con saludar, le recordamos que mantiene los siguientes documentos pendientes de pago'+(e.razon?' con *'+e.razon+'*':'')+':', ''];
  r.docs.forEach(p=>{ const at = Math.round((h.getTime()-venceDe(p))/DIA_MS);
    L.push('• '+docEtiqueta(p)+' del '+fmt(p.fecha)+' · saldo *'+clp(saldoPed(p))+'*'+(at>0?' _(vencido hace '+plural(at,'día')+')_':at===0?' _(vence hoy)_':' _(vence el '+fmt(venceDe(p))+')_')); });
  L.push('', '*Total pendiente: '+clp(r.total)+'*'); if (r.vencido) L.push('Monto vencido: *'+clp(r.vencido)+'*');
  L.push('', 'Puede pagar en nuestra próxima visita o por transferencia. Si ya realizó el pago, le pedimos omitir este mensaje y enviarnos el comprobante.', '', 'Atentamente,');
  if (v.nombre) L.push('*'+v.nombre+'*'+(v.ruta?' · Ruta '+v.ruta:'')); if (v.fono) L.push('Fono: '+v.fono); if (e.razon) L.push(e.razon);
  return L.join('\n');
}
function vCobranza(){
  const u = yo(); if (!u) return sinVendedor();
  if (limpiarCompromisos()) guardar();
  let filas = carteraCobranza();
  const tot = filas.reduce((a,r)=>{ a.total+=r.total; TRAMOS.forEach(([k])=>a[k]+=r[k]); return a; }, {total:0, porvencer:0, v30:0, v60:0, v90:0});
  const q = norm(cobQ);
  if (q) filas = filas.filter(r=>norm(r.c.nombre+' '+r.c.rut+' '+r.c.codigo).includes(q));
  if (cobTramo) filas = filas.filter(r=>r[cobTramo]>0);
  return `<div><h1>Cobranza</h1><p class="muted small">${esAdmin()?'Todas las rutas':'Ruta '+esc(u.ruta)} · ordenado por prioridad: primero lo vencido más antiguo y de mayor monto.</p></div>
  <section class="grid-kpi" aria-label="Resumen de cobranza">
    <div class="kpi"><span>Por cobrar</span><b class="num">${clp(tot.total)}</b></div>
    ${TRAMOS.map(([k,t])=>`<button type="button" class="kpi ${k!=='porvencer'&&tot[k]?'venc':''}" data-a="cob-tramo" data-v="${k}" aria-pressed="${cobTramo===k}" style="text-align:left;cursor:pointer"><span>${t}</span><b class="num">${clp(tot[k])}</b></button>`).join('')}
  </section>
  <section class="card">
    <div class="field"><label for="cob-q">Buscar cliente</label><input class="input" id="cob-q" type="search" value="${esc(cobQ)}" placeholder="Nombre, RUT o código"></div>
    ${cobTramo?`<div class="row between"><span class="pill info">Filtro: ${esc(TRAMOS.find(x=>x[0]===cobTramo)[1])}</span><button class="btn sm" type="button" data-a="cob-tramo" data-v="">Quitar filtro</button></div>`:''}
    ${filas.length?`<ul class="cob-lista">${filas.map((r,i)=>{ const c = r.c, fono = c.fono&&esCelular(c.fono) ? fonoDig(c.fono) : '';
      return `<li class="cbz ${r.vencido?'venc':''}">
        <div class="row between"><div style="min-width:0"><b>${i+1}. ${esc(c.nombre)}</b><div class="xs muted">${[c.codigo?'Cód. '+esc(c.codigo):'', c.rut?esc(c.rut):'', plural(r.docs.length,'documento')].filter(Boolean).join(' · ')}</div></div><b class="num">${clp(r.total)}</b></div>
        <div class="cob-tramos">${TRAMOS.filter(([k])=>r[k]).map(([k,t])=>`<span class="tag ${k==='porvencer'?'':'venc'}">${t.replace('Vencido ','')} <b class="tnum">${clp(r[k])}</b></span>`).join('')}${r.atraso>0?`<span class="xs muted">Atraso máx. ${plural(r.atraso,'día')}</span>`:''}</div>
        ${c.compromiso?`<p class="small" style="margin:0"><span class="pill ${compDias(c)<0?'bad':compDias(c)===0?'warn':'info'}">🤝 ${esc(txtComp(c))}</span>${c.compromiso.nota?` <span class="xs muted">${esc(c.compromiso.nota)}</span>`:''}</p>`:''}
        ${cobComp===c.id?`<form class="grid2 f-comp" data-id="${esc(c.id)}" autocomplete="off"><div class="field"><label for="cp-fecha">¿Cuándo paga?</label><input class="input" id="cp-fecha" type="date" min="${hoy()}" value="${esc(c.compromiso?.fecha||'')}"></div><div class="field"><label for="cp-monto">¿Cuánto? ($)</label><input class="input num" id="cp-monto" inputmode="numeric" value="${esc(String(c.compromiso?.monto || r.vencido || r.total))}"></div><div class="field" style="grid-column:1/-1"><label for="cp-nota">Nota (opcional)</label><input class="input" id="cp-nota" value="${esc(c.compromiso?.nota||'')}" placeholder="Ej: paga por transferencia el viernes"></div><div class="row" style="grid-column:1/-1"><button class="btn sm primary" type="submit">Guardar compromiso</button>${c.compromiso?`<button class="btn sm ghost" type="button" data-a="comp-quitar" data-id="${esc(c.id)}">Quitar compromiso</button>`:''}<button class="btn sm ghost" type="button" data-a="comp-abrir" data-id="">Cancelar</button></div></form>`:''}
        <div class="row"><button class="btn sm primary" type="button" data-a="cobrar" data-id="${esc(r.docs[0].id)}">Cobrar</button><button class="btn sm" type="button" data-a="cta-cli" data-id="${esc(c.id)}">Ver cliente y documentos</button>${cobComp===c.id?'':`<button class="btn sm" type="button" data-a="comp-abrir" data-id="${esc(c.id)}">${c.compromiso?'Cambiar compromiso':'Compromiso de pago'}</button>`}<a class="btn sm" href="https://wa.me/${fono}?text=${encodeURIComponent(textoRecordatorio(r))}" target="_blank" rel="noopener">${fono?'Recordar por WhatsApp':'Recordatorio WhatsApp'}</a><button class="btn sm ghost" type="button" data-a="doc-cliente" data-id="${esc(c.id)}">Ver documentos</button></div>
      </li>`; }).join('')}</ul>`:`<div class="empty"><h3>${cobQ||cobTramo?'Sin deudas para esa búsqueda':'Sin deudas pendientes'}</h3><p>${cobQ||cobTramo?'Ese cliente no tiene facturas por cobrar.':'Todos tus clientes están al día. 👏'}</p></div>`}
    ${q ? (()=>{ const ya = new Set(filas.map(r=>r.c.id)); const ws = q; const otros = DB.clientes.filter(c=>!ya.has(c.id) && (esAdmin() || !u.ruta || c.ruta===u.ruta) && norm([c.nombre,c.rut,c.codigo,c.dir,c.fono].join(' ')).includes(ws)).slice(0,20);
      return otros.length ? `<h3 style="margin:14px 0 6px;font-size:15px">Clientes al día · ${otros.length}</h3><ul class="cob-lista">${otros.map(c=>`<li class="cbz"><div class="row between"><div style="min-width:0"><b>${esc(c.nombre)}</b><div class="xs muted">${[c.codigo?'Cód. '+esc(c.codigo):'', c.rut?esc(c.rut):'', esc(c.dir||'')].filter(Boolean).join(' · ')}</div></div><span class="tag ok">Al día</span></div><div class="row"><button class="btn sm" type="button" data-a="cta-cli" data-id="${esc(c.id)}">Ver cliente y documentos</button><button class="btn sm ghost" type="button" data-a="vender" data-id="${esc(c.id)}">Tomar pedido</button></div></li>`).join('')}</ul>` : ''; })() : ''}
  </section>`;
}

