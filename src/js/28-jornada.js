/* ================= Jornada ================= */
/* GPS: primer intento preciso; si no hay señal, segundo intento con red/wifi. Guarda el motivo si falla. */
let gpsErr = '';
function gps(){
  gpsErr = '';
  if (!navigator.geolocation){ gpsErr = 'nosoporta'; return Promise.resolve(null); }
  if (window.isSecureContext === false){ gpsErr = 'inseguro'; return Promise.resolve(null); }
  const pedir = (alta, ms) => new Promise(res=>{
    const t = setTimeout(()=>{ gpsErr = gpsErr || 'tiempo'; res(null); }, ms+1500);
    try { navigator.geolocation.getCurrentPosition(p=>{ clearTimeout(t); res({lat:+p.coords.latitude.toFixed(6), lng:+p.coords.longitude.toFixed(6), acc:Math.round(p.coords.accuracy)}); },
      e=>{ clearTimeout(t); gpsErr = e && e.code===1 ? 'permiso' : e && e.code===2 ? 'nodisp' : 'tiempo'; res(null); }, {enableHighAccuracy:alta, timeout:ms, maximumAge:120000}); }
    catch(_){ clearTimeout(t); gpsErr = 'inseguro'; res(null); } });
  return pedir(true, 12000).then(g => g || gpsErr==='permiso' || gpsErr==='inseguro' ? g : pedir(false, 15000));
}
/* 2.74: al vender o marcar «No compró» en un cliente sin ubicación, se guarda sola (estás en el local). No interrumpe: si no hay señal, no hace nada. */
let geoEnCurso = {};
function geoAuto(cid){
  const c = cli(cid); if (!c || c.geo || DB.geoAuto===false || geoEnCurso[cid]) return;
  geoEnCurso[cid] = true;
  gps().then(g=>{ delete geoEnCurso[cid]; const c2 = cli(cid); if (!g || !c2 || c2.geo || g.acc>150) return;
    c2.geo = {lat:g.lat, lng:g.lng, acc:g.acc, fecha:new Date().toISOString(), auto:true}; guardar();
    if (['clientes','inicio'].includes(vistaActual())) render();
    setTimeout(()=>toast('📍 Ubicación de '+c2.nombre+' guardada (±'+g.acc+' m).', 4000), 4500); }).catch(()=>{ delete geoEnCurso[cid]; });
}
/* ===== 2.75: Recorrido GPS (historial de la ruta) =====
   Se registra solo con la jornada abierta y con la app abierta en pantalla (el navegador no permite seguir al teléfono con la app cerrada).
   Además, cada pedido, «No compró» y cobro guarda el punto donde se hizo, aunque la app haya estado cerrada entre medio.
   Datos: DB.trazas[fecha][vendedorId] = [[ms, lat, lng, precisión, tipo, clienteId]]; tipo: '' recorrido, 'v' venta, 'n' no compró, 'c' cobro. */
const TRZ_MAX = 2000, TRZ_DIAS = 60;
let trzWatch = null, trzUlt = null;
/* el recorrido es de quien tiene el teléfono (el usuario con sesión), aunque el administrador esté viendo la app como otro vendedor */
const trzYo = () => { try { return (sesionUser()||{}).id || DB.actual; } catch(_){ return DB.actual; } };
function trzPush(pt){
  const vid = trzYo(); if (!vid) return;
  DB.trazas = DB.trazas || {}; const d = hoy(); const dia = DB.trazas[d] || (DB.trazas[d] = {}); const L = dia[vid] || (dia[vid] = []);
  if (L.length >= TRZ_MAX) L.splice(0, 1);
  L.push(pt);
}
function trzPodar(){ if (!DB.trazas) return; const lim = new Date(Date.now()-TRZ_DIAS*864e5).toISOString().slice(0,10); Object.keys(DB.trazas).forEach(k=>{ if (k < lim) delete DB.trazas[k]; }); }
function trzActivo(){ const yo2 = trzYo(); return !!(yo2 && DB.trazaOn!==false && DB.jornadas.some(j=>!j.fin && j.vendedorId===yo2) && navigator.geolocation && window.isSecureContext!==false); }
function trzIniciar(){
  if (trzWatch!==null || !trzActivo() || document.hidden) return;
  try { trzWatch = navigator.geolocation.watchPosition(p=>{
      const c = p.coords; if (c.accuracy > 100) return; const g = {lat:+c.latitude.toFixed(6), lng:+c.longitude.toFixed(6)}, t = Date.now();
      if (trzUlt && distKm(trzUlt, g) < 0.04 && t - trzUlt.t < 5*60000) return;   /* cada 40 m o cada 5 min */
      trzUlt = {...g, t}; trzPush([t, g.lat, g.lng, Math.round(c.accuracy), '', '']); guardar();
    }, ()=>{}, {enableHighAccuracy:true, maximumAge:30000, timeout:60000}); } catch(_){ trzWatch = null; }
}
function trzParar(){ if (trzWatch!==null){ try { navigator.geolocation.clearWatch(trzWatch); } catch(_){} trzWatch = null; } }
function trzRevisar(){ if (trzActivo() && !document.hidden) trzIniciar(); else trzParar(); }
document.addEventListener('visibilitychange', trzRevisar);
/* evento de visita: guarda el punto en el recorrido y, si el cliente no tiene ubicación, la guarda (ubicación automática) */
function evento(tipo, cid){
  if (!navigator.geolocation) return;
  gps().then(g=>{ if (!g) return;
    if (DB.trazaOn!==false) { trzPush([Date.now(), g.lat, g.lng, g.acc, tipo, cid||'']); }
    const c = cid && cli(cid);
    if (c && !c.geo && DB.geoAuto!==false && g.acc<=150){ c.geo = {lat:g.lat, lng:g.lng, acc:g.acc, fecha:new Date().toISOString(), auto:true}; setTimeout(()=>toast('📍 Ubicación de '+c.nombre+' guardada (±'+g.acc+' m).', 4000), 4500); }
    guardar(); if (['clientes','recorrido'].includes(vistaActual())) render();
  }).catch(()=>{});
}
/* ---------- vista ---------- */
let trzDia = null, trzVend = null, trzMapa = null;
const CDN_LEAF = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js', CSS_LEAF = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';
const TRZ_TIPO = {v:['Pedido','#16A34A'], n:['No compró','#7C3AED'], c:['Cobro','#CA8A04'], '':['Recorrido','#2563EB']};
function trzDatos(d, vid){ return ((DB.trazas||{})[d]||{})[vid] || []; }
function trzKm(L){ let k = 0; for (let i=1;i<L.length;i++){ const a = {lat:L[i-1][1],lng:L[i-1][2]}, b = {lat:L[i][1],lng:L[i][2]}, x = distKm(a,b); if (x < 5) k += x; } return k; }
/* 2.105: detalle del día como línea de tiempo con dirección, montos, distancia al local y tiempos */
let trzF = 'todos';
let trzCap = (()=>{ try{ return Object.assign({dir:true, monto:true, dist:true, tiempo:true}, JSON.parse(localStorage.getItem(KEY+'_trzcap')||'{}')); }catch(e){ return {dir:true, monto:true, dist:true, tiempo:true}; } })();
function trzEventoInfo(p, d, vid){
  const c = p[5] && cli(p[5]), t = p[0], r = {c};
  if (p[4]==='v' && c){ const ps = DB.pedidos.filter(x=>x.clienteId===c.id && !x.anulado && !x.anterior && (fechaLocal(x.fecha)===d || (x.ingresado && fechaLocal(x.ingresado)===d)));
    const pd = ps.sort((a,b)=>Math.abs(new Date(a.ingresado||a.fecha)-t)-Math.abs(new Date(b.ingresado||b.fecha)-t))[0]; if (pd) r.ped = pd; }
  if (p[4]==='n' && c){ const v = (DB.visitas[d]||{})[c.id]; if (v?.motivo) r.motivo = v.motivo; }
  if (p[4]==='c' && c){ let m = 0, med = ''; DB.pedidos.filter(x=>x.clienteId===c.id).forEach(x=>(x.abonos||[]).forEach(ab=>{ if (Math.abs(new Date(ab.fecha)-t) < 20*60000){ m += ab.monto; med = ab.pago; } })); if (m) { r.cobro = m; r.medio = med; } }
  if (c?.geo){ r.dist = distKm({lat:p[1],lng:p[2]}, c.geo)*1000; }
  return r;
}
function trzDetalle(d, vid, L, ev){
  if (!ev.length) return '<section class="card"><h2>Detalle del día</h2><p class="small muted">Aún no hay pedidos ni visitas con ubicación este día.</p></section>';
  const hh = ms => new Date(ms).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const X = ev.map(p=>({p, ...trzEventoInfo(p, d, vid)}));
  const nV = X.filter(x=>x.p[4]==='v').length, nN = X.filter(x=>x.p[4]==='n').length, nC = X.filter(x=>x.p[4]==='c').length;
  const vendido = X.reduce((t,x)=>t+(x.ped?.total||0),0), cobrado = X.reduce((t,x)=>t+(x.cobro||0),0), efect = nV+nN ? Math.round(nV/(nV+nN)*100) : 0;
  const lejos = X.filter(x=>x.dist!==undefined && x.dist>300).length;
  const tot = X.length || 1;
  const F = {todos:['Todos',()=>true], v:['Pedidos',x=>x.p[4]==='v'], n:['No compró',x=>x.p[4]==='n'], c:['Cobros',x=>x.p[4]==='c'], lejos:['Lejos del local',x=>x.dist!==undefined && x.dist>300]};
  const vis = X.filter((F[trzF]||F.todos)[1]);
  const cap = (k,t,col) => `<button type="button" class="cv-cap" data-a="trz-cap" data-k="${k}" aria-pressed="${!!trzCap[k]}"><i style="--k:${col}"></i>${t}</button>`;
  const distTx = m => m<1000 ? Math.round(m)+' m' : numTxt(m/1000,1)+' km';
  const tramo = (a, b) => { const km = trzKm(L.filter(q=>q[0]>=a.p[0] && q[0]<=b.p[0])), min = Math.round((b.p[0]-a.p[0])/60000);
    return `<li class="tl-tr" aria-label="Traslado"><span></span><span class="xs muted">🚗 ${km>=0.05?numTxt(km,1)+' km · ':''}${min<60?min+' min':Math.floor(min/60)+' h '+(min%60)+' min'}</span></li>`; };
  const item = x => { const [k,col] = [x.p[4], TRZ_TIPO[x.p[4]][1]], c = x.c;
    const chips = [];
    if (trzCap.monto && x.ped) chips.push(`<span class="tl-ch">${esc(({factura:'Factura',boleta:'Boleta',guia:'Guía',nota:'Nota de venta'})[x.ped.doc]||'Venta')}${x.ped.nro?' N° '+esc(x.ped.nro):''} · ${x.ped.pago==='credito'?'Crédito':esc(MEDIOS[x.ped.pago]||'Contado')}</span>`);
    if (x.motivo) chips.push(`<span class="tl-ch">${esc(x.motivo)}</span>`);
    if (trzCap.monto && x.cobro) chips.push(`<span class="tl-ch">${esc(MEDIOS[x.medio]||'Abono')}</span>`);
    if (x.ped?.distancia) chips.push('<span class="tl-ch ws">📱 A distancia</span>');
    if (trzCap.dist && c) chips.push(x.dist===undefined ? '<span class="tl-ch mu">Sin ubicación guardada</span>' : x.dist<=150 ? `<span class="tl-ch ok">✓ En el local · ${distTx(x.dist)}</span>` : x.dist<=300 ? `<span class="tl-ch po">Cerca · ${distTx(x.dist)}</span>` : `<span class="tl-ch no">⚠ A ${distTx(x.dist)} del local</span>`);
    const monto = trzCap.monto ? (x.ped ? clp(x.ped.total) : x.cobro ? clp(x.cobro) : '') : '';
    return `<li class="tl-it" style="--k:${col}"><span class="tl-h tnum">${hh(x.p[0])}</span><span class="tl-dot" aria-hidden="true"></span>
      <${c?`button type="button" data-a="cta-cli" data-id="${esc(c.id)}"`:'div'} class="tl-c"><span class="tl-r1"><span class="tl-pl">${TRZ_TIPO[k][0]}</span>${monto?`<b class="tnum tl-m">${monto}</b>`:''}</span>
        <b class="tl-n">${c?esc(c.nombre):'<span class="muted">Cliente no identificado</span>'}</b>
        ${trzCap.dir&&c?`<span class="tl-d">📍 ${dirCli(c)?esc(dirCli(c)):'<i>Sin dirección en la ficha</i>'}</span>`:''}
        ${chips.length?`<span class="tl-chs">${chips.join('')}</span>`:''}</${c?'button':'div'}></li>`; };
  const filas = vis.map((x,i)=>(trzCap.tiempo && i>0 && trzF==='todos' ? tramo(vis[i-1], x) : '')+item(x)).join('');
  const seg = (n,col,t) => n ? `<i style="width:${(n/tot*100).toFixed(1)}%;background:${col}" title="${t}: ${n}"></i>` : '';
  return `<section class="card tl-card"><div class="row between"><h2>Detalle del día</h2><span class="xs muted">${plural(X.length,'evento')}</span></div>
    <div class="sc-kpi"><div><span class="xs muted">Vendido</span><b class="tnum">${clp(vendido)}</b><span class="xs muted">${plural(nV,'pedido')}</span></div><div><span class="xs muted">Efectividad</span><b class="tnum" style="color:${efect>=60?'#12a150':efect>=40?'#B26A00':'#D92D20'}">${efect}%</b><span class="xs muted">${nV} de ${nV+nN} visitas</span></div><div><span class="xs muted">Cobrado</span><b class="tnum">${clp(cobrado)}</b><span class="xs muted">${plural(nC,'cobro')}</span></div></div>
    <div class="uv-bar" role="img" aria-label="${nV} pedidos, ${nN} no compró, ${nC} cobros">${seg(nV,TRZ_TIPO.v[1],'Pedidos')}${seg(nN,TRZ_TIPO.n[1],'No compró')}${seg(nC,TRZ_TIPO.c[1],'Cobros')}</div>
    <div class="uv-ley"><span style="--k:${TRZ_TIPO.v[1]}">Pedidos <b>${nV}</b></span><span style="--k:${TRZ_TIPO.n[1]}">No compró <b>${nN}</b></span><span style="--k:${TRZ_TIPO.c[1]}">Cobros <b>${nC}</b></span>${lejos?`<span style="--k:#D92D20">Lejos del local <b>${lejos}</b></span>`:''}</div>
    <div class="sc-tabs" role="tablist">${Object.entries(F).map(([k,[t,f]])=>{ const n = X.filter(f).length; return (k==='lejos'&&!n)?'':`<button type="button" role="tab" aria-selected="${k===trzF}" class="${k===trzF?'on':''}" data-a="trz-f" data-k="${k}" ${n||k==='todos'?'':'disabled'}>${t}${k!=='todos'&&n?' <span>'+n+'</span>':''}</button>`; }).join('')}</div>
    <div class="cv-capas"><span class="xs muted">Capas</span>${cap('dir','Dirección','#2563EB')}${cap('monto','Montos','#16A34A')}${cap('dist','Distancia al local','#D92D20')}${cap('tiempo','Traslados','#64748B')}</div>
    ${vis.length?`<ol class="tl">${filas}</ol>`:'<p class="small muted">Nada en este filtro.</p>'}
  </section>`;
}
function vRecorrido(){
  const d = trzDia || hoy(), vid = esAdmin() ? (trzVend || trzYo()) : trzYo();
  const L = trzDatos(d, vid), ev = L.filter(p=>p[4]), km = trzKm(L);
  const hh = ms => new Date(ms).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const dias = Object.keys(DB.trazas||{}).filter(k=>trzDatos(k,vid).length).sort().reverse().slice(0,14);
  const vends = DB.vendedores.filter(v=>v.activo!==false && (v.rol!=='admin' || v.ruta || v.id===trzYo())).sort((a,b)=>(b.id===trzYo())-(a.id===trzYo()) || String(a.ruta||'').localeCompare(String(b.ruta||'')));
  const urlG = ev.length ? (()=>{ const P = ev.slice(-10); const pt = p=>p[1]+','+p[2]; return 'https://www.google.com/maps/dir/?api=1&origin='+pt(P[0])+'&destination='+pt(P[P.length-1])+(P.length>2?'&waypoints='+P.slice(1,-1).map(pt).join('%7C'):'')+'&travelmode=driving'; })() : '';
  const estado = !navigator.geolocation ? 'Este teléfono no permite usar el GPS.' : window.isSecureContext===false ? 'El GPS está bloqueado porque la app está abierta como archivo. Ábrela desde su dirección web o la APK.' : DB.trazaOn===false ? 'El registro del recorrido está desactivado.' : !DB.jornadas.some(j=>!j.fin && j.vendedorId===trzYo()) ? 'Se registra con tu jornada abierta. Abre la jornada al salir a ruta.' : trzWatch!==null ? 'Registrando ahora (mientras la app esté abierta en pantalla).' : 'Esperando señal de GPS…';
  return `<h1>Recorrido GPS</h1>
  <section class="card"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
    <div class="field" style="flex:1 1 150px"><label for="trz-dia">Día</label><input class="input" type="date" id="trz-dia" value="${esc(d)}" max="${hoy()}"></div>
    ${esAdmin() && vends.length ? `<div class="field" style="flex:1 1 150px"><label for="trz-vend">Vendedor</label><select class="input" id="trz-vend">${vends.map(v=>`<option value="${esc(v.id)}" ${v.id===vid?'selected':''}>${esc((v.ruta?v.ruta+' · ':'')+v.nombre+(v.id===trzYo()?' (tú)':''))}</option>`).join('')}</select></div>` : ''}
  </div>
  ${dias.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${dias.slice(0,7).map(k=>`<button type="button" class="chip" data-a="trz-ir" data-k="${k}" aria-pressed="${k===d}">${k===hoy()?'Hoy':fechaDMA(k).slice(0,5)}</button>`).join('')}</div>` : ''}
  ${d===hoy() && vid===trzYo() ? `<p class="small ${trzWatch!==null?'':'muted'}" style="margin:8px 0 0">● ${esc(estado)}</p>` : ''}</section>
  <section class="grid-kpi" aria-label="Resumen del recorrido">
    <div class="kpi"><span class="lbl">Recorrido</span><b class="num">${numTxt(km,1)} km</b></div>
    <div class="kpi"><span class="lbl">Visitas registradas</span><b class="num">${ev.filter(p=>p[4]!=='c').length}</b></div>
    <div class="kpi"><span class="lbl">Horario</span><b class="num">${L.length?hh(L[0][0])+' – '+hh(L[L.length-1][0]):'—'}</b></div>
    <div class="kpi"><span class="lbl">Cobros</span><b class="num">${ev.filter(p=>p[4]==='c').length}</b></div>
  </section>
  ${L.length ? `<section class="card" style="padding:0;overflow:hidden"><div id="trz-mapa" style="height:340px;background:var(--surface-2,#e9edf3)"><p class="small muted" style="padding:16px">Cargando mapa… (necesita internet)</p></div>
    <div class="row" style="gap:12px;flex-wrap:wrap;padding:10px 14px" aria-label="Leyenda">${['v','n','c',''].map(k=>`<span class="xs"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${TRZ_TIPO[k][1]};margin-right:5px"></span>${TRZ_TIPO[k][0]}</span>`).join('')}</div></section>
    ${urlG?`<a class="btn" href="${urlG}" target="_blank" rel="noopener">Abrir visitas en Google Maps${ev.length>10?' (últimas 10)':''}</a>`:''}
    ${trzDetalle(d, vid, L, ev)}`
  : `<div class="card"><div class="empty"><h3>Sin recorrido para este día</h3><p>${d===hoy()?esc(estado):'No hay puntos GPS guardados ese día.'}</p></div></div>`}
  <section class="card"><div class="row between"><h2>Registrar recorrido</h2><button class="btn sm ${DB.trazaOn!==false?'primary':''}" type="button" data-a="trz-on" aria-pressed="${DB.trazaOn!==false}">${DB.trazaOn!==false?'Activado':'Activar'}</button></div>
    <button class="btn sm" type="button" data-a="trz-recuperar" style="justify-self:start">Buscar recorridos en las copias automáticas</button>
    <p class="small muted">Con la jornada abierta, la app guarda tu posición cada 40 metros o cada 5 minutos <b>mientras está abierta en pantalla</b>. Si la cierras o apagas la pantalla, se pausa; los pedidos, «No compró» y cobros igual guardan dónde se hicieron. El historial se guarda ${TRZ_DIAS} días en este teléfono.</p></section>`;
}
const dirCli = c => [c.dir, c.comuna].filter(Boolean).join(', ');
async function trzPintarMapa(){
  const el = document.getElementById('trz-mapa'); if (!el) return;
  const d = trzDia || hoy(), vid = esAdmin() ? (trzVend || trzYo()) : trzYo(), L = trzDatos(d, vid);
  if (!L.length) return;
  try {
    if (!document.getElementById('leaf-css')){ const l = document.createElement('link'); l.id = 'leaf-css'; l.rel = 'stylesheet'; l.href = CSS_LEAF; document.head.appendChild(l); }
    if (!window.L) await cargarScript(CDN_LEAF);
    if (!document.getElementById('trz-mapa')) return;
    if (trzMapa){ try { trzMapa.remove(); } catch(_){} trzMapa = null; }
    el.innerHTML = '';
    const map = trzMapa = window.L.map(el, {zoomControl:true, attributionControl:true});
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(map);
    const ll = L.map(p=>[p[1],p[2]]);
    window.L.polyline(ll, {color:'#2563EB', weight:4, opacity:.75}).addTo(map);
    const hh = ms => new Date(ms).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    L.forEach((p,i)=>{ if (!p[4] && i!==0 && i!==L.length-1) return; const c = p[5] && cli(p[5]); const col = TRZ_TIPO[p[4]][1];
      window.L.circleMarker([p[1],p[2]], {radius:p[4]?8:6, color:'#fff', weight:2, fillColor:i===0&&!p[4]?'#0F172A':col, fillOpacity:1}).addTo(map)
        .bindPopup('<b>'+hh(p[0])+'</b> · '+(i===0&&!p[4]?'Inicio':i===L.length-1&&!p[4]?'Último punto':TRZ_TIPO[p[4]][0])+(c?'<br><b>'+esc(c.nombre)+'</b><br><span style="color:#6b6a64">📍 '+esc(dirCli(c)||'Sin dirección en la ficha')+'</span>':''), {maxWidth:260}); });
    map.fitBounds(window.L.latLngBounds(ll).pad(0.15), {maxZoom:16});
  } catch(e){ el.innerHTML = '<p class="small muted" style="padding:16px">No se pudo cargar el mapa (sin internet). El detalle del día está abajo.</p>'; }
}

/* ===== 2.79: Mapa de la ruta con capas =====
   Fondo: calles u satélite. Capas que se prenden y apagan: clientes por estado de hoy, deuda, ventas del mes (mapa de calor),
   recorrido GPS del día y mi ubicación. Las preferencias de capas se recuerdan en el teléfono. */
const CDN_HEAT = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.heat/0.2.0/leaflet-heat.js';
const MAPA_EST = {venta:['Compró hoy','#16A34A'], nocompra:['No compró','#7C3AED'], pend:['Le toca hoy','#2563EB'], otro:['Otro día','#94A3B8']};
let mapaRuta = null, mapaSel = null, mapaObj = null, mapaYo = null, mapaWatch = null;
const mapaCapasDef = {clientes:true, deuda:false, calor:false, recorrido:true, yo:true, fondo:'calles', soloHoy:false};
function mapaCfg(){ try { return Object.assign({}, mapaCapasDef, JSON.parse(localStorage.getItem(KEY+'_mapa')||'{}')); } catch(_){ return {...mapaCapasDef}; } }
function mapaGuardarCfg(c){ try { localStorage.setItem(KEY+'_mapa', JSON.stringify(c)); } catch(_){} }
function mapaRutaAct(){ if (!esAdmin()) return (yo()||{}).ruta || ''; return mapaRuta!=null ? mapaRuta : ((vend(trzYo())||{}).ruta || ''); }
function mapaDatos(){
  const ruta = mapaRutaAct(), dHoy = hoyDia(), vis = visitasHoy(), mk = mesClave(new Date()), cfg = mapaCfg();
  const ventaMes = {}; DB.pedidos.forEach(p=>{ if (vigente(p) && mesClave(new Date(p.fecha))===mk) ventaMes[p.clienteId] = (ventaMes[p.clienteId]||0) + p.total; });
  const base = DB.clientes.filter(c=>c.activo!==false && (!ruta || c.ruta===ruta));
  const L = base.map(c=>{ const v = vis[c.id], toca = (c.dias||[]).includes(dHoy);
    const est = v && v.estado==='venta' ? 'venta' : v && v.estado==='nocompra' ? 'nocompra' : toca ? 'pend' : 'otro';
    return {c, est, toca, venta:ventaMes[c.id]||0, deuda:deudaInfo(c.id)}; });
  const con = L.filter(x=>x.c.geo), vis2 = cfg.soloHoy ? con.filter(x=>x.toca || x.est==='venta' || x.est==='nocompra') : con;
  return {ruta, L, con, vis:vis2, sinGeo:L.length-con.length, cfg};
}
function vMapa(){
  const D = mapaDatos(), cfg = D.cfg, rutas = [...new Set(DB.clientes.map(c=>c.ruta).filter(Boolean))].sort();
  const n = k => D.con.filter(x=>x.est===k).length, hoyT = D.L.filter(x=>x.toca), hoyG = hoyT.filter(x=>x.c.geo);
  const chip = (k, t, on, extra) => `<button type="button" class="chip mapa-capa" data-a="mapa-capa" data-k="${k}" aria-pressed="${!!on}">${extra||''}${t}</button>`;
  const dot = col => `<span class="mapa-dot" style="background:${col}"></span>`;
  return `<header class="cl-head"><div><p class="eyebrow">${D.ruta?'Ruta '+esc(D.ruta):'Todas las rutas'} · ${plural(D.con.length,'cliente')} en el mapa</p><h1>Mapa de la ruta</h1></div>
    ${esAdmin()?`<select class="input" id="mapa-ruta" style="max-width:160px" aria-label="Ruta"><option value="">Todas</option>${rutas.map(r=>`<option ${r===D.ruta?'selected':''}>${esc(r)}</option>`).join('')}</select>`:''}</header>
  <div class="mapa-wrap card">
    <div id="mapa" class="mapa-el"><p class="small muted" style="padding:16px">Cargando mapa… (necesita internet)</p></div>
    <div class="mapa-fondo seg" role="group" aria-label="Fondo del mapa"><button type="button" data-a="mapa-fondo" data-k="calles" aria-pressed="${cfg.fondo!=='sat'}">Calles</button><button type="button" data-a="mapa-fondo" data-k="sat" aria-pressed="${cfg.fondo==='sat'}">Satélite</button></div>
    <button type="button" class="mapa-centrar" data-a="mapa-centrar" aria-label="Centrar en mi ubicación">${'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="8"/></svg>'}</button>
  </div>
  <section class="card mapa-capas" aria-label="Capas del mapa"><div class="row between"><h2 style="margin:0">Capas</h2><span class="xs muted">Toca para mostrar u ocultar</span></div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      ${chip('clientes','Clientes por estado',cfg.clientes,'')}
      ${chip('deuda','Con deuda',cfg.deuda,dot('#DC2626'))}
      ${chip('calor','Ventas del mes (calor)',cfg.calor,'<span class="mapa-heat"></span>')}
      ${chip('recorrido','Mi recorrido de hoy',cfg.recorrido,dot('#0EA5E9'))}
      ${chip('yo','Mi ubicación',cfg.yo,dot('#0F172A'))}
      ${chip('soloHoy','Solo los de hoy',cfg.soloHoy,'')}
    </div>
    ${cfg.clientes?`<div class="mapa-ley">${Object.entries(MAPA_EST).map(([k,[t,col]])=>`<span>${dot(col)}${t} <b class="tnum">${n(k)}</b></span>`).join('')}</div>`:''}
  </section>
  <section class="grid-kpi" aria-label="Resumen del mapa">
    <div class="kpi"><span class="lbl">Hoy con ubicación</span><b class="num">${hoyG.length} de ${hoyT.length}</b></div>
    <div class="kpi"><span class="lbl">Compraron hoy</span><b class="num">${n('venta')}</b></div>
    <div class="kpi"><span class="lbl">Con deuda</span><b class="num">${D.con.filter(x=>x.deuda).length}</b></div>
    <div class="kpi"><span class="lbl">Sin ubicación</span><b class="num">${D.sinGeo}</b></div>
  </section>
  ${D.sinGeo?`<p class="small muted">Los ${plural(D.sinGeo,'cliente')} sin ubicación aparecen solos en el mapa cuando les vendes o marcas «No compró» estando en el local.</p>`:''}
  <div id="mapa-sel">${mapaSelHtml()}</div>`;
}
function mapaSelHtml(){
  const c = mapaSel && cli(mapaSel); if (!c) return '';
  const di = deudaInfo(c.id), v = visitasHoy()[c.id], mk = mesClave(new Date());
  const vm = DB.pedidos.filter(p=>vigente(p) && p.clienteId===c.id && mesClave(new Date(p.fecha))===mk).reduce((a,p)=>a+p.total,0);
  return `<section class="card mapa-ficha"><div class="row between"><div><h2 style="margin:0">${esc(c.nombre)}</h2><p class="xs muted" style="margin:2px 0 0">${esc([c.dir,c.comuna].filter(Boolean).join(', '))}</p></div><button class="btn sm ghost" type="button" data-a="mapa-cerrar" aria-label="Cerrar">✕</button></div>
    <div class="row" style="gap:6px;flex-wrap:wrap">${v?`<span class="tag ${v.estado==='venta'?'ok':''}">${v.estado==='venta'?'Compró hoy':'No compró · '+esc(v.motivo||'')}</span>`:''}${di?`<span class="tag ${di.nVenc?'venc':'debe'}">Debe ${clp(di.total)}</span>`:''}<span class="tag">Mes ${clp(vm)}</span></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary sm" type="button" data-a="vender" data-id="${esc(c.id)}">Tomar pedido</button>
      <a class="btn sm" href="https://waze.com/ul?ll=${c.geo.lat},${c.geo.lng}&navigate=yes" target="_blank" rel="noopener">Waze</a>
      <a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${c.geo.lat},${c.geo.lng}" target="_blank" rel="noopener">Maps</a></div></section>`;
}
async function mapaPintar(){
  const el = document.getElementById('mapa'); if (!el) return;
  const D = mapaDatos(), cfg = D.cfg;
  try {
    if (!document.getElementById('leaf-css')){ const l = document.createElement('link'); l.id = 'leaf-css'; l.rel = 'stylesheet'; l.href = CSS_LEAF; document.head.appendChild(l); }
    if (!window.L) await cargarScript(CDN_LEAF);
    if (cfg.calor && !(window.L && window.L.heatLayer)) { try { await cargarScript(CDN_HEAT); } catch(_){} }
    if (!document.getElementById('mapa')) return;
    const Lf = window.L, centro0 = mapaObj ? mapaObj.getCenter() : null, zoom0 = mapaObj ? mapaObj.getZoom() : null;
    if (mapaObj){ try { mapaObj.remove(); } catch(_){} mapaObj = null; }
    el.innerHTML = '';
    const map = mapaObj = Lf.map(el, {zoomControl:true, attributionControl:true, preferCanvas:true});
    if (cfg.fondo==='sat'){
      Lf.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom:19, attribution:'Imágenes © Esri'}).addTo(map);
      Lf.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom:19, opacity:.9}).addTo(map);
    } else Lf.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(map);
    const pts = [];
    /* capa de calor: ventas del mes por cliente */
    if (cfg.calor){
      const mx = Math.max(1, ...D.con.map(x=>x.venta));
      const H = D.con.filter(x=>x.venta>0).map(x=>[x.c.geo.lat, x.c.geo.lng, 0.25 + 0.75*x.venta/mx]);
      if (Lf.heatLayer && H.length) Lf.heatLayer(H, {radius:34, blur:22, maxZoom:17, minOpacity:.45, gradient:{0.3:'#22d3ee',0.55:'#a3e635',0.75:'#facc15',1:'#ef4444'}}).addTo(map);
      else D.con.filter(x=>x.venta>0).forEach(x=>Lf.circle([x.c.geo.lat,x.c.geo.lng], {radius:60+240*x.venta/mx, stroke:false, fillColor:'#ef4444', fillOpacity:.28}).addTo(map));
    }
    /* recorrido de hoy */
    if (cfg.recorrido){ const T = trzDatos(hoy(), trzYo()); if (T.length>1){ const ll = T.map(p=>[p[1],p[2]]); Lf.polyline(ll, {color:'#0EA5E9', weight:5, opacity:.8, dashArray:'2 8', lineCap:'round'}).addTo(map); ll.forEach(x=>pts.push(x)); } }
    /* clientes */
    if (cfg.clientes || cfg.deuda){
      D.vis.forEach(x=>{
        if (!cfg.clientes && !x.deuda) return;
        const col = cfg.clientes ? MAPA_EST[x.est][1] : '#DC2626', ring = cfg.deuda && x.deuda ? '#DC2626' : '#ffffff';
        const m = Lf.circleMarker([x.c.geo.lat, x.c.geo.lng], {radius: x.toca ? 9 : 7, color:ring, weight: cfg.deuda && x.deuda ? 4 : 2, fillColor:col, fillOpacity: x.est==='otro' ? .65 : 1}).addTo(map);
        m.bindTooltip(esc(x.c.nombre), {direction:'top', offset:[0,-8]});
        m.on('click', ()=>{ mapaSel = x.c.id; const s = document.getElementById('mapa-sel'); if (s){ s.innerHTML = mapaSelHtml(); s.scrollIntoView({behavior:'smooth', block:'nearest'}); } });
        pts.push([x.c.geo.lat, x.c.geo.lng]);
      });
    }
    /* mi ubicación */
    if (cfg.yo && mapaYo){ Lf.circle([mapaYo.lat,mapaYo.lng], {radius:Math.max(10,mapaYo.acc||20), color:'#0F172A', weight:1, fillColor:'#0F172A', fillOpacity:.08}).addTo(map); Lf.circleMarker([mapaYo.lat,mapaYo.lng], {radius:7, color:'#fff', weight:3, fillColor:'#0F172A', fillOpacity:1}).addTo(map).bindTooltip('Estás aquí'); }
    if (centro0) map.setView(centro0, zoom0);
    else if (pts.length) map.fitBounds(Lf.latLngBounds(pts).pad(0.12), {maxZoom:16});
    else map.setView(mapaYo ? [mapaYo.lat,mapaYo.lng] : [-53.1638,-70.9171], 13);
    setTimeout(()=>{ try { map.invalidateSize(); } catch(_){} }, 60);
  } catch(e){ el.innerHTML = '<p class="small muted" style="padding:16px">No se pudo cargar el mapa (sin internet). Los datos de abajo siguen disponibles.</p>'; }
}
function mapaSeguirYo(on){
  if (on && mapaWatch===null && navigator.geolocation && window.isSecureContext!==false){
    try { mapaWatch = navigator.geolocation.watchPosition(p=>{ const nuevo = !mapaYo; mapaYo = {lat:p.coords.latitude, lng:p.coords.longitude, acc:Math.round(p.coords.accuracy)}; if (nuevo && vistaActual()==='mapa') mapaPintar(); }, ()=>{}, {enableHighAccuracy:true, maximumAge:15000, timeout:30000}); } catch(_){}
  } else if (!on && mapaWatch!==null){ try { navigator.geolocation.clearWatch(mapaWatch); } catch(_){} mapaWatch = null; }
}

const gpsMsg = () => ({
  inseguro: 'El teléfono bloquea el GPS porque Rumbo está abierta como archivo descargado. Para usar la ubicación hay que abrirla desde su dirección web o desde la APK.',
  permiso: 'La ubicación está bloqueada. 1) En Chrome toca el ícono a la izquierda de la dirección → Permisos → Ubicación → Permitir. 2) Si sigue igual: Ajustes del teléfono → Aplicaciones → Chrome → Permisos → Ubicación → Permitir mientras se usa la app (con ubicación precisa). Detalle en Ayuda → Preguntas frecuentes.',
  nodisp: 'El teléfono no entregó la ubicación. Revisa que la Ubicación esté activa en Ajustes y que Chrome tenga permiso de ubicación.',
  tiempo: 'No hubo señal de GPS a tiempo. Sal a la puerta del local y vuelve a intentarlo.',
  nosoporta: 'Este navegador no permite usar el GPS.'
})[gpsErr] || 'No se pudo obtener la ubicación.';
const txtGps = g => g ? `GPS ${g.lat}, ${g.lng} (±${g.acc} m)` : 'Sin GPS';
function vJornada(){
  const u = yo(); if (!u) return sinVendedor();
  const j = jornadaAbierta();
  const hist = DB.jornadas.filter(x=>x.vendedorId===DB.actual).slice().sort((a,b)=>b.inicio.localeCompare(a.inicio)).slice(0,10);
  const dur = (a,b) => { const m = Math.round((new Date(b)-new Date(a))/60000); return Math.floor(m/60)+' h '+(m%60)+' min'; };
  return `<div><h1>Jornada</h1><p class="muted small">Registra la hora y la ubicación de inicio y término de tu día.</p></div>
  <section class="card">
    ${j?`<div><span class="pill ok">Jornada abierta</span><p style="margin-top:8px">Desde las <b>${hora(j.inicio)}</b> · ${esc(txtGps(j.gpsIni))}</p></div>
      <a class="btn primary block" href="#cierre">Cerrar jornada</a>`
      :(ckBloquea()
        ?`<div class="alerta" role="alert"><b>Ruta bloqueada</b><span>${esc(msgCk())}</span></div>
          <a class="btn primary block" href="#checklist">Hacer Check List Flota</a>
          <button class="btn block" type="button" data-a="abrir-jornada" aria-disabled="true" style="opacity:.5">Abrir jornada</button>`
        :`<div><span class="pill neutral">Sin jornada abierta</span><p class="muted small" style="margin-top:8px">${checklistSemana()?'Check List Flota de la semana hecho.':'Modo pruebas: el Check List no bloquea.'} Al abrir la jornada se guarda la hora y, si el teléfono lo permite, la ubicación.</p></div>
      <button class="btn primary block" type="button" data-a="abrir-jornada">Abrir jornada</button>`)}
  </section>
  <section class="card"><h2>Historial</h2>
    ${hist.length?`<div class="table-wrap"><table><thead><tr><th>Día</th><th>Apertura</th><th>Cierre</th><th>Duración</th></tr></thead><tbody>
    ${hist.map(x=>`<tr><td style="text-transform:capitalize">${fechaCorta(x.inicio)}</td><td>${hora(x.inicio)}<div class="xs muted">${esc(txtGps(x.gpsIni))}</div></td><td>${x.fin?hora(x.fin)+`<div class="xs muted">${esc(txtGps(x.gpsFin))}</div>`:'<span class="pill ok">En curso</span>'}</td><td class="num">${x.fin?dur(x.inicio,x.fin):'—'}</td></tr>`).join('')}
    </tbody></table></div>`:'<div class="empty"><p>Sin jornadas registradas.</p></div>'}
  </section>`;
}

