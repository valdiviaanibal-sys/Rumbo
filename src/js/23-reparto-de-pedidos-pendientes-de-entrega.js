/* ================= 2.116: Reparto de pedidos pendientes de entrega ================= */
let repOrden = 'cerca', repDesde = null, repAbierta = null, repMapa = null;
function repParadas(){
  const peds = DB.pedidos.filter(p=>pendEntrega(p) && (esAdmin() ? p.vendedorId===DB.actual || !yo() : p.vendedorId===DB.actual));
  const M = new Map(), h = hoy();
  peds.forEach(p=>{ const c = cli(p.clienteId); if (!c) return; let r = M.get(c.id); if (!r){ r = {c, peds:[], lineas:[], uds:0, valor:0, cobrar:0, prom:'', vencida:false, desde:''}; M.set(c.id, r); }
    r.peds.push(p); const en = entregaDe(p);
    p.items.filter(l=>lineaPend(p,l)).forEach(l=>{ const u = udsPendLinea(p,l); r.lineas.push({p, l, u}); r.uds += u; r.valor += lineaSubtotal(l); });
    r.cobrar += saldoPed(p);
    if (en.prometida && (!r.prom || en.prometida<r.prom)) r.prom = en.prometida;
    const f = fechaLocal(p.fecha); if (!r.desde || f<r.desde) r.desde = f; });
  const L = [...M.values()]; L.forEach(r=>{ r.vencida = !!r.prom && r.prom<h; r.hoy = r.prom===h; r.dias = Math.round((Date.parse(h)-Date.parse(r.desde))/DIA_MS); });
  return L;
}
function repOrdenar(L){
  const con = L.filter(r=>r.c.geo), sin = L.filter(r=>!r.c.geo);
  if (repOrden==='fecha'){ const k = r => (r.vencida?'0':r.hoy?'1':r.prom?'2':'3')+(r.prom||r.desde); return [...L].sort((a,b)=>k(a).localeCompare(k(b))); }
  const out = []; let pos = repDesde || (con.length ? null : null), pend = [...con];
  if (!pos && pend.length){ pend.sort((a,b)=>(b.vencida-a.vencida)||(a.prom||'9').localeCompare(b.prom||'9')); const f = pend.shift(); out.push(f); pos = f.c.geo; }
  while (pend.length){ let bi = 0, bd = Infinity; pend.forEach((r,i)=>{ const d = distKm(pos, r.c.geo); if (d<bd){ bd = d; bi = i; } }); const r = pend.splice(bi,1)[0]; out.push(r); pos = r.c.geo; }
  return [...out, ...sin];
}
function textoReparto(){
  const L = repOrdenar(repParadas()), u = yo()||{};
  const T = ['*🚚 Hoja de reparto · '+fechaDMA(hoy())+'*', (u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:''), plural(L.length,'parada')+' · '+L.reduce((a,r)=>a+r.uds,0).toLocaleString('es-CL')+' un · '+clp(L.reduce((a,r)=>a+r.valor,0)), ''];
  L.forEach((r,i)=>{ T.push('*'+(i+1)+'. '+r.c.nombre+'*'+(r.vencida?' ⚠️ atrasado':'')); if (dirCli(r.c)) T.push('📍 '+dirCli(r.c)); r.lineas.forEach(x=>T.push('  ☐ '+(x.l.modo==='display'?x.l.cant+' '+envAb(envDe(prod(x.l.sku)),x.l.cant):x.u+' un')+' '+x.l.desc)); if (r.cobrar) T.push('  💵 Cobrar '+clp(r.cobrar)); T.push(''); });
  return T.join('\n');
}
function textoAvisoCli(r){
  const u = yo()||{}, emp = DB.empresa || {}, saludo = r.c.contacto ? r.c.contacto.split(' ')[0] : r.c.nombre;
  const L = [];
  if (emp.razon) L.push('*'+String(emp.razon).toUpperCase()+'*', '');
  L.push('🚚 *HOY TE LLEVAMOS TU PEDIDO PENDIENTE*', '', 'Hola '+saludo+', hoy pasamos a entregarte:', '');
  r.lineas.forEach(x=>L.push('• *'+x.l.desc+'* — '+(x.l.modo==='display'?x.l.cant+' '+envAb(envDe(prod(x.l.sku)),x.l.cant):x.u.toLocaleString('es-CL')+' un')));
  if (r.cobrar) L.push('', '💳 *Saldo por pagar:* '+clp(r.cobrar));
  L.push('', '¿Nos confirmas si hay alguien en el local para recibir? ¡Gracias!', '');
  const firma = [u.nombre, u.ruta?'Ruta '+u.ruta:'', u.fono||''].filter(Boolean).join(' · '); if (firma) L.push('— '+firma);
  return L.join('\n');
}
function vReparto(){
  const u = yo(); if (!u) return sinVendedor();
  const P = repParadas(), L = repOrdenar(P), conGeo = L.filter(r=>r.c.geo);
  let km = 0, prev = repOrden==='cerca' ? repDesde : null; const tramo = {};
  L.forEach(r=>{ if (!r.c.geo) return; if (prev){ const d = distKm(prev, r.c.geo); tramo[r.c.id] = d; km += d; } prev = r.c.geo; });
  const nV = P.filter(r=>r.vencida).length, nH = P.filter(r=>r.hoy).length, cob = P.reduce((a,r)=>a+r.cobrar,0);
  if (!P.length) return `<div><p class="eyebrow">Entregas</p><h1>Reparto de pendientes</h1><div class="card rp-vacio"><b>✓ No tienes entregas pendientes</b><p class="small muted">Cuando en el picking marques un producto como «Otro día», o guardes un pedido con entrega pendiente, aparecerá aquí ordenado para repartir.</p></div>${entListaHtml()}</div>`;
  setTimeout(repPintarMapa, 0);
  return `<div class="rp"><p class="eyebrow">Entregas</p><h1>Reparto de pendientes</h1>
  <div class="rp-kpi"><div><b>${P.length}</b><span>${P.length===1?'parada':'paradas'}</span></div><div><b>${P.reduce((a,r)=>a+r.uds,0).toLocaleString('es-CL')}</b><span>unidades</span></div><div><b>${clp(P.reduce((a,r)=>a+r.valor,0))}</b><span>mercadería</span></div>${cob?`<div class="co"><b>${clp(cob)}</b><span>por cobrar</span></div>`:''}${nV?`<div class="at"><b>${nV}</b><span>atrasada${nV>1?'s':''}</span></div>`:''}${nH?`<div class="hy"><b>${nH}</b><span>para hoy</span></div>`:''}</div>
  <div class="rp-bar"><div class="seg-mini" role="group" aria-label="Orden"><button type="button" class="${repOrden==='cerca'?'on':''}" data-a="rep-orden" data-k="cerca">📍 Más cerca</button><button type="button" class="${repOrden==='fecha'?'on':''}" data-a="rep-orden" data-k="fecha">📅 Por fecha</button></div>
    <div class="rp-bar-b">${repOrden==='cerca'?`<button type="button" class="btn sm" data-a="rep-gps">${repDesde?'↻ Desde mi ubicación':'◎ Partir desde aquí'}</button>`:''}<button type="button" class="btn sm" data-a="rep-copiar">📋 Hoja de reparto</button></div></div>
  ${conGeo.length?`<div class="card rp-mapa-c"><div id="rp-mapa" class="rp-mapa" role="img" aria-label="Mapa del reparto con ${conGeo.length} paradas numeradas"></div><div class="rp-mapa-pie"><span>${repOrden==='cerca'&&km?'≈ '+km.toFixed(1).replace('.',',')+' km en línea recta'+(repDesde?' desde tu ubicación':''):plural(conGeo.length,'parada')+' en el mapa'}</span>${L.length-conGeo.length?`<span class="warn">${plural(L.length-conGeo.length,'cliente')} sin ubicación (van al final)</span>`:''}</div></div>`:''}
  <ol class="rp-lista">${L.map((r,i)=>{ const ab = repAbierta===r.c.id, cel = r.c.fono && esCelular(r.c.fono);
    return `<li class="rp-p ${r.vencida?'at':r.hoy?'hy':''} ${ab?'ab':''}">
      <button type="button" class="rp-h" data-a="rep-abrir" data-id="${esc(r.c.id)}" aria-expanded="${ab}"><span class="rp-n">${i+1}</span>
        <span class="rp-t"><b>${esc(r.c.nombre)}</b><span>${esc(dirCli(r.c)||'Sin dirección en la ficha')}</span>
        <span class="rp-ch">${r.vencida?`<em class="at">⚠️ Atrasado · era el ${esc(fechaDMA(r.prom).slice(0,5))}</em>`:r.hoy?'<em class="hy">📅 Comprometido hoy</em>':r.prom?`<em>📅 ${esc(fechaDMA(r.prom).slice(0,5))}</em>`:`<em>Pendiente hace ${plural(r.dias,'día')}</em>`}<em>${r.uds.toLocaleString('es-CL')} un</em>${r.cobrar?`<em class="co">💵 ${clp(r.cobrar)}</em>`:''}${tramo[r.c.id]!=null?`<em>↦ ${tramo[r.c.id]<1?Math.round(tramo[r.c.id]*1000)+' m':tramo[r.c.id].toFixed(1).replace('.',',')+' km'}</em>`:''}${!r.c.geo?'<em class="sg">sin ubicación</em>':''}</span></span><span class="rp-fl" aria-hidden="true">›</span></button>
      ${ab?`<div class="rp-d"><ul class="rp-l">${r.lineas.map(x=>`<li><button type="button" class="rp-ck" data-a="ent-linea" data-id="${esc(x.p.id)}" data-sku="${esc(x.l.sku)}" aria-label="Marcar entregado ${esc(x.l.desc)}"></button>${fotoHtml(x.l.sku,40)}<span><b>${esc(x.l.desc)}</b><small>${x.l.modo==='display'?x.l.cant+' '+envAb(envDe(prod(x.l.sku)),x.l.cant)+' · ':''}${x.u.toLocaleString('es-CL')} un · ${esc(entNro(x.p)||nroDoc(x.p))}</small></span></li>`).join('')}</ul>
        ${r.cobrar?`<p class="rp-cob">💵 Al entregar, cobra <b>${clp(r.cobrar)}</b> (${r.peds.filter(p=>saldoPed(p)>0).map(p=>esc(MEDIOS[p.pago]||p.pago)).join(', ')}).</p>`:''}
        <div class="vx-acc rp-acc"><button type="button" class="vx-b pri ancho" data-a="rep-entregar" data-id="${esc(r.c.id)}"><i aria-hidden="true">✓</i>Entregar todo</button>${r.c.geo?`<a class="vx-b" href="https://waze.com/ul?ll=${r.c.geo.lat},${r.c.geo.lng}&navigate=yes" target="_blank" rel="noopener"><i aria-hidden="true">🧭</i>Waze</a>`:''}${cel?`<a class="vx-b" href="https://wa.me/${fonoDig(r.c.fono)}?text=${encodeURIComponent(textoAvisoCli(r))}" target="_blank" rel="noopener"><i aria-hidden="true">💬</i>Avisar</a>`:''}${r.c.fono?`<a class="vx-b" href="tel:+${fonoDig(r.c.fono)}"><i aria-hidden="true">📞</i>Llamar</a>`:''}</div></div>`:''}
    </li>`; }).join('')}</ol>
  <p class="xs muted">Toca un cliente para ver qué le llevas. Marca cada producto al entregarlo o usa «Entregar todo». El orden «Más cerca» encadena al cliente más próximo; es en línea recta, no por calles.</p>${entListaHtml()}</div>`;
}
async function repPintarMapa(){
  const el = document.getElementById('rp-mapa'); if (!el) return;
  const L = repOrdenar(repParadas()).filter(r=>r.c.geo); if (!L.length) return;
  try {
    if (!document.getElementById('leaf-css')){ const l = document.createElement('link'); l.id = 'leaf-css'; l.rel = 'stylesheet'; l.href = CSS_LEAF; document.head.appendChild(l); }
    if (!window.L) await cargarScript(CDN_LEAF);
    if (!document.getElementById('rp-mapa')) return;
    if (repMapa){ try { repMapa.remove(); } catch(_){} repMapa = null; }
    const map = repMapa = window.L.map(el, {zoomControl:true, attributionControl:true});
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(map);
    const ll = L.map(r=>[r.c.geo.lat, r.c.geo.lng]);
    if (repOrden==='cerca' && repDesde){ ll.unshift([repDesde.lat, repDesde.lng]); window.L.circleMarker([repDesde.lat, repDesde.lng], {radius:8, color:'#fff', weight:3, fillColor:'#0F172A', fillOpacity:1}).addTo(map).bindPopup('Tú'); }
    window.L.polyline(ll, {color:'#2563EB', weight:4, opacity:.7, dashArray:'8 8'}).addTo(map);
    L.forEach((r,i)=>{ const col = r.vencida ? '#DC2626' : r.hoy ? '#EA580C' : '#2563EB';
      window.L.marker([r.c.geo.lat, r.c.geo.lng], {icon:window.L.divIcon({className:'rp-pin', html:`<span style="background:${col}">${i+1}</span>`, iconSize:[30,30], iconAnchor:[15,15]})}).addTo(map)
        .bindPopup('<b>'+(i+1)+'. '+esc(r.c.nombre)+'</b><br>'+r.uds.toLocaleString('es-CL')+' un'+(r.cobrar?' · cobrar '+clp(r.cobrar):'')+(dirCli(r.c)?'<br><span style="color:#6b6a64">📍 '+esc(dirCli(r.c))+'</span>':'')); });
    map.fitBounds(window.L.latLngBounds(ll).pad(0.2), {maxZoom:16});
  } catch(e){ el.innerHTML = '<p class="small muted" style="padding:16px">No se pudo cargar el mapa (sin internet). La lista de paradas está abajo.</p>'; }
}
