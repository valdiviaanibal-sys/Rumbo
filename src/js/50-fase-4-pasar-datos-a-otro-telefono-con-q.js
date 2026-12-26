/* ================= Fase 4: pasar datos a otro teléfono con QR animado (códigos fuente LT) ================= */
const RF_B = 420;
function mulberry(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function solitonCdf(K){ const c = 0.1, delta = 0.5, R = Math.max(1, c*Math.log(K/delta)*Math.sqrt(K)), p = new Array(K+1).fill(0); const kR = Math.max(1, Math.min(K, Math.floor(K/R)));
  p[1] = 1/K; for (let d=2; d<=K; d++) p[d] = 1/(d*(d-1)); for (let d=1; d<kR; d++) p[d] += R/(d*K); p[kR] += R*Math.log(R/delta)/K;
  const s = p.reduce((a,b)=>a+b,0), cdf = []; let acc = 0; for (let d=1; d<=K; d++){ acc += p[d]/s; cdf.push(acc); } return cdf; }
function ltIndices(seed, K, cdf){ if (seed < K) return [seed]; const r = mulberry(seed*2654435761>>>0); const x = r(); let d = cdf.findIndex(v=>x<=v)+1 || 1; d = Math.min(d, K); const S = new Set(); while (S.size<d) S.add(Math.floor(r()*K)); return [...S]; }
async function rfPreparar(obj){
  const raw = u8(JSON.stringify(obj)), z = (await zipB(raw)) || raw, comp = z!==raw;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', z)).slice(0,8);
  const K = Math.max(1, Math.ceil(z.length/RF_B)), blq = []; for (let i=0;i<K;i++){ const b = new Uint8Array(RF_B); b.set(z.subarray(i*RF_B, (i+1)*RF_B)); blq.push(b); }
  const sid = (Math.random()*0xffffffff)>>>0;
  return {z, K, L:z.length, comp, h, sid, blq, cdf:solitonCdf(K)};
}
function rfFrame(S, seed){
  const idx = ltIndices(seed, S.K, S.cdf), d = new Uint8Array(RF_B); idx.forEach(i=>{ const b = S.blq[i]; for (let j=0;j<RF_B;j++) d[j] ^= b[j]; });
  const hd = new Uint8Array(26), dv = new DataView(hd.buffer); dv.setUint32(0, S.sid); dv.setUint16(4, S.K); dv.setUint32(6, S.L); dv.setUint32(10, seed); hd[14] = S.comp?1:0; hd.set(S.h, 15); hd[23] = 1;
  const all = new Uint8Array(26+RF_B); all.set(hd); all.set(d, 26); return APP_URL + '#rf=' + b64u(all);
}
function rfReceptor(){
  const R = {sid:null, K:0, L:0, comp:0, h:null, sol:[], nSol:0, pend:[], vistos:new Set(), cdf:null, total:0};
  R.add = txt => {
    const mm = String(txt).match(/#rf=([A-Za-z0-9_-]+)/), raw = mm ? mm[1] : (String(txt).startsWith('RF1') ? String(txt).slice(3) : null); if (!raw) return null; let b; try { b = deb64u(raw); } catch(e){ return null; } if (b.length < 27) return null;
    const dv = new DataView(b.buffer, b.byteOffset), sid = dv.getUint32(0), K = dv.getUint16(4), L = dv.getUint32(6), seed = dv.getUint32(10);
    if (R.sid===null){ Object.assign(R, {sid, K, L, comp:b[14], h:b.slice(15,23), sol:new Array(K).fill(null), cdf:solitonCdf(K)}); }
    if (sid!==R.sid) return {otro:true};
    if (R.vistos.has(seed)) return R.estado(); R.vistos.add(seed); R.total++;
    let idx = ltIndices(seed, R.K, R.cdf), dat = b.slice(26);
    idx = idx.filter(i=>{ if (R.sol[i]){ for (let j=0;j<RF_B;j++) dat[j] ^= R.sol[i][j]; return false; } return true; });
    if (!idx.length) return R.estado();
    R.pend.push({idx, dat}); R.pelar(); return R.estado();
  };
  R.pelar = () => { let cambio = true; while (cambio){ cambio = false;
    for (const e of R.pend){ if (e.idx.length===1){ const i = e.idx[0]; if (!R.sol[i]){ R.sol[i] = e.dat; R.nSol++; cambio = true; } e.idx = []; } }
    if (cambio) R.pend = R.pend.filter(e=>{ e.idx = e.idx.filter(i=>{ if (R.sol[i]){ for (let j=0;j<RF_B;j++) e.dat[j] ^= R.sol[i][j]; return false; } return true; }); return e.idx.length>0; }); } };
  R.estado = () => ({K:R.K, n:R.nSol, pct: R.K ? Math.round(R.nSol/R.K*100) : 0, listo: R.K>0 && R.nSol===R.K});
  R.armar = async () => { const z = new Uint8Array(R.K*RF_B); R.sol.forEach((b,i)=>z.set(b, i*RF_B)); const d = z.slice(0, R.L);
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', d)).slice(0,8); if (h.some((x,i)=>x!==R.h[i])) throw new Error('Los datos llegaron dañados. Repite la transferencia.');
    return JSON.parse(de8(R.comp ? await unzipB(d) : d)); };
  return R;
}
/* Qué se puede pasar */
const RF_TIPOS = {
  clientes:{t:'Clientes', d:'Ficha, dirección, ubicación, listas de precio', arma:()=>({clientes:DB.clientes})},
  productos:{t:'Productos y precios', d:'Catálogo completo con precios y listas', arma:()=>({productos:DB.productos, listas:DB.listas||null})},
  vendedores:{t:'Vendedores y reglas', d:'Usuarios, rutas y reglas de autorización (solo administrador)', adm:true, arma:()=>({vendedores:DB.vendedores, trAut:DB.trAut||null, empresa:DB.empresa||null, llaves:DB.llaves||{}})},
  todo:{t:'Respaldo completo', d:'Todo menos las fotos (solo administrador)', adm:true, arma:()=>({todo:DB})},
};
let rfSt = null;
async function rfEnviar(tipo){
  const T = RF_TIPOS[tipo]; if (!T || (T.adm && !esAdmin())) return;
  const u = yo()||{}, S = await rfPreparar({tipo, de:{id:DB.actual, n:u.nombre, r:u.ruta}, f:new Date().toISOString(), d:T.arma()});
  rfSt = {S, seed:0, fps:7, tipo, t0:Date.now(), timer:null};
  const el = $('#qx') || Object.assign(document.createElement('div'), {id:'qx'}); el.className = 'qx';
  el.innerHTML = `<div class="qx-c" style="--qc:#0F9F78"><div class="qx-h"><div><span class="qx-k">Pasar datos</span><h2>${esc(T.t)}</h2><p>${(S.L/1024).toFixed(1)} KB comprimidos · ${S.K} bloques</p></div><button type="button" class="qx-x" data-rf="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="qx-qr"><canvas id="rf-cv" class="qx-svg"></canvas></div>
    <div class="rf-bar"><i id="rf-i"></i></div><div class="notice small"><b>Léelo con Rumbo.</b> En el otro teléfono abre Rumbo → Más → Códigos QR → <b>Recibir datos</b> y apunta a esta pantalla. Si lo apuntas con la cámara normal, solo verás un enlace: tócalo y se abrirá Rumbo lista para recibir.</div><p class="qx-nota" id="rf-tx">Son varios códigos que van cambiando. No importa si se pierden algunos: sigue apuntando hasta que llegue al 100%.</p>
    <div class="seg" role="group" aria-label="Velocidad">${[[4,'Lenta'],[7,'Normal'],[11,'Rápida']].map(([v,t])=>`<button type="button" data-rf="fps" data-v="${v}" aria-pressed="${v===7}">${t}</button>`).join('')}</div>
    <div class="qx-acc"><button type="button" class="btn ghost" data-rf="cerrar">Terminar</button></div></div>`;
  if (!el.parentNode) document.body.appendChild(el); el.hidden = false; document.body.style.overflow = 'hidden';
  try { rfSt.wl = await navigator.wakeLock?.request('screen'); } catch(e){}
  el.onclick = e => { const b = e.target.closest('[data-rf]'); if (!b) return; if (b.dataset.rf==='cerrar') return rfParar(); if (b.dataset.rf==='fps'){ rfSt.fps = +b.dataset.v; el.querySelectorAll('[data-rf="fps"]').forEach(x=>x.setAttribute('aria-pressed', x===b)); } };
  const cv = el.querySelector('#rf-cv');
  const paso = () => { if (!rfSt) return; qrCanvas(rfFrame(rfSt.S, rfSt.seed++), 720, 'L', cv); const vueltas = rfSt.seed/rfSt.S.K; const bi = el.querySelector('#rf-i'); if (bi) bi.style.width = Math.min(100, (rfSt.seed % Math.max(1,Math.round(rfSt.S.K*1.4)))/Math.max(1,Math.round(rfSt.S.K*1.4))*100)+'%';
    rfSt.timer = setTimeout(paso, 1000/rfSt.fps); };
  paso();
}
function rfParar(){ if (!rfSt) return qrCerrar(); clearTimeout(rfSt.timer); try { rfSt.wl?.release(); } catch(e){} rfSt = null; qrCerrar(); }
function rfRecibir(primero){
  const R = rfReceptor(); let t0 = 0; let r0 = primero ? R.add(primero) : null;
  qrEscanear({titulo:'Recibir datos', ayuda:'Apunta a la pantalla del otro teléfono, que muestra el código animado.', cuadro: txt => {
    const r = R.add(txt); if (!r) return null; if (r.otro) return {pct:0, txt:'Es otra transferencia', msg:'Este código es de otra transferencia: cierra y vuelve a abrir.'};
    t0 ||= Date.now(); const seg = (Date.now()-t0)/1000;
    return {pct:r.pct, txt:r.pct+'% · '+r.n+' de '+r.K+' bloques', msg: r.listo ? '¡Listo! Revisando los datos…' : 'Recibiendo… '+(seg>3 && r.n ? 'faltan ~'+Math.max(1, Math.round(seg/r.n*(r.K-r.n)))+' s' : ''), listo: r.listo ? async()=>{ try { rfAplicarVista(await R.armar()); } catch(e){ toast(e.message, 8000); } } : null};
  }});
  if (r0 && !r0.otro) setTimeout(()=>{ try { qrEscProg({pct:r0.pct, txt:r0.pct+'% · '+r0.n+' de '+r0.K+' bloques', msg:'Recibiendo… sigue apuntando a la pantalla del otro teléfono.'}); } catch(_){} }, 300);
}
function rfAplicarVista(p){
  const T = RF_TIPOS[p.tipo]; if (!T) return toast('Tipo de datos desconocido.');
  const d = p.d, n = d.clientes?.length ?? d.productos?.length ?? d.vendedores?.length ?? (d.todo ? (d.todo.pedidos||[]).length : 0);
  const det = d.clientes ? plural(d.clientes.length,'cliente') : d.productos ? plural(d.productos.length,'producto') : d.vendedores ? plural(d.vendedores.length,'vendedor','vendedores') : 'Respaldo con '+plural((d.todo.pedidos||[]).length,'pedido')+' y '+plural((d.todo.clientes||[]).length,'cliente');
  if (T.adm && !esAdmin()) return toast('Estos datos solo los puede aplicar el administrador.', 7000);
  qrAviso('Datos recibidos', `<div class="qx-res"><span>${esc(T.t)}</span><b>${esc(det)}</b></div><p class="small muted">De ${esc(p.de?.n||'')} ${esc(p.de?.r||'')} · ${esc(fechaHoraCorta(p.f))}</p>
    <p class="small">${p.tipo==='todo'?'<b>Reemplaza todos los datos de este teléfono.</b> Antes se guarda una copia de seguridad de lo que hay ahora.':p.tipo==='clientes'?'Se agregan los clientes nuevos y se actualizan los que ya existen (por código). No se borra ninguno.':p.tipo==='productos'?'Se actualizan precios y datos de los productos que existen y se agregan los nuevos.':'Se actualizan vendedores y reglas.'}</p>`,
    [{t:'Aplicar en este teléfono', fn:()=>rfAplicar(p)}]);
}
function rfAplicar(p){
  const d = p.d;
  try { localStorage.setItem(KEY+'_antesQR', JSON.stringify({fecha:new Date().toISOString(), tipo:p.tipo, db:DB})); } catch(e){}
  if (p.tipo==='todo'){ const ses = DB.actual; DB = d.todo; DB.actual = ses; guardar(); render(); return toast('Datos reemplazados. La copia anterior quedó guardada.', 7000); }
  const mezclar = (lista, nuevos, clave) => { let a = 0, m = 0; nuevos.forEach(x=>{ const i = lista.findIndex(y=>y.id===x.id || (clave(x) && clave(y)===clave(x))); if (i>=0){ lista[i] = Object.assign({}, lista[i], x); m++; } else { lista.push(x); a++; } }); return [a,m]; };
  let r = [0,0];
  if (d.clientes) r = mezclar(DB.clientes, d.clientes, x=>norm(x.codigo||''));
  if (d.productos){ r = mezclar(DB.productos, d.productos.map(x=>({...x, id:x.id||x.sku})), x=>x.sku); if (d.listas) DB.listas = d.listas; }
  if (d.vendedores){ r = mezclar(DB.vendedores, d.vendedores, x=>norm(x.usuario||'')); if (d.trAut) DB.trAut = d.trAut; if (d.empresa) DB.empresa = Object.assign({}, DB.empresa, d.empresa); DB.llaves = Object.assign({}, d.llaves||{}, DB.llaves||{}); }
  guardar(); render(); toast(plural(r[0],'nuevo','nuevos')+' y '+plural(r[1],'actualizado','actualizados')+'.', 6000);
}

/* ---------- Pantalla «Códigos QR» ---------- */
function vQr(){
  const L = (()=>{ try { return JSON.parse(localStorage.getItem(KEY_LLAVE)||'null'); } catch(e){ return null; } })(), conocidas = Object.entries(DB.llaves||{});
  const fz = 'BarcodeDetector' in window ? 'Lector nativo del teléfono' : 'Lector de respaldo (más lento)';
  return `<div><h1>Códigos QR</h1><p class="muted small">Pedidos, traspasos, acuses y autorizaciones viajan en un QR o en un enlace: se escanean o se tocan y se cargan solos, sin copiar y pegar.</p></div>
  <section class="card qv-hero"><button type="button" class="qv-scan" data-a="qr-escanear"><span aria-hidden="true">${ccIco.auto}</span><b>Escanear QR</b><small>Pedido, traspaso, acuse o autorización</small></button>
    <label class="btn" for="qr-img-in">Leer desde una imagen o captura</label><input type="file" id="qr-img-in" accept="image/*" hidden><p class="xs muted" style="margin:0">${fz}. También puedes compartir una imagen con QR desde WhatsApp directo a Rumbo (app instalada).</p></section>
  <section class="card"><h2>Pasar datos a otro teléfono</h2><p class="small muted">Sin internet: este teléfono muestra un QR animado y el otro lo lee con la cámara. Sirve para preparar el teléfono de un vendedor nuevo o pasar clientes y precios.</p>
    <div class="qv-grid">${Object.entries(RF_TIPOS).filter(([,T])=>!T.adm||esAdmin()).map(([k,T])=>`<button type="button" class="qv-op" data-a="rf-enviar" data-k="${k}"><b>${esc(T.t)}</b><small>${esc(T.d)}</small></button>`).join('')}</div>
    <button type="button" class="btn primary" data-a="rf-recibir">Recibir datos de otro teléfono</button></section>
  <section class="card"><h2>Seguridad de los QR</h2><p class="small muted">Cada teléfono firma lo que genera. Así nadie puede inventar o cambiar un traspaso o una autorización a nombre de otro.</p>
    <div class="qx-firma ok"><b>🔏 Llave de este teléfono</b><span>${L?esc(L.kf)+' · desde '+esc(fechaDMA(L.desde)):'Se crea al generar el primer QR'}</span></div>
    ${conocidas.length?`<ul class="qv-ll">${conocidas.map(([id,k])=>`<li><span><b>${esc(k.nombre||id)}</b> <span class="xs muted">${esc(k.ruta||'')}${k.rol==='admin'?' · administrador':''}</span></span><span class="tnum xs">${esc(k.kf)}</span>${esAdmin()?`<button type="button" class="vp-del" data-a="qr-llave-del" data-id="${esc(id)}" aria-label="Olvidar esta llave">✕</button>`:''}</li>`).join('')}</ul>`:'<p class="xs muted">Aún no se han recibido QR firmados de otros teléfonos.</p>'}
    <p class="xs muted" style="margin:0">La primera vez que llega un QR de un teléfono, su llave queda registrada. Si después cambia, la app avisa.</p></section>`;
}

const RENDER = {reparto:vReparto, qr:vQr, coberturas:vCoberturas, panel:vPanel, ayuda:vAyuda, recorrido:vRecorrido, mapa:vMapa, dashboard:vDashboard, stock:vStock, caja:vCaja, documentos:vDocumentos, inicio:vInicio, jornada:vJornada, clientes:vClientes, pedido:vPedido, abastecimiento:vAbast, checklist:vChecklist, productos:vProductos, vendedores:vVendedores, perfil:()=>pfPlegar(vPerfil()), mas:vMas, cobranza:vCobranza, cierre:vCierre, bono:vBono, catalogo:vCatalogo, traspasos:vTraspasos, merma:vMerma, perdidas:vPerdidas, competencia:vCompetencia, asistente:vAsistente};
function vistaActual(){ const h = location.hash.replace('#',''); return RENDER[h] ? h : 'inicio'; }
let vistaPrev = null;
/* 2.185: «← Volver» en todas las pantallas que no están en la barra de abajo. Lleva a la pantalla de la que venías. */
const VIS_BASE = ['inicio','dashboard','panel','clientes','pedido','abastecimiento','mas'];
let navPila = [];
function navRegistrar(v){
  if (!vistaPrev || v===vistaPrev) return;
  if (v==='inicio') navPila = []; else if (navPila.at(-1)===v) navPila.pop(); else { navPila.push(vistaPrev); if (navPila.length>20) navPila.shift(); }
}
const navNom = v => (LAT.flatMap(g=>g.items).find(x=>x[0]===v)||[])[1] || ({inicio:'Inicio', mas:'Más', perfil:'Perfil', ayuda:'Ayuda', dashboard:'Dashboard', panel:'Avance', clientes:'Clientes', pedido:'Pedido', abastecimiento:'Abastecimiento'})[v] || '';
function navVolverHtml(v){
  if (VIS_BASE.includes(v) || (v==='documentos' && docSel)) return '';
  const a = navPila.at(-1) || 'inicio', n = navNom(a);
  return `<button class="btn sm nav-volver" type="button" data-a="nav-volver">← Volver${n?' a '+esc(n):''}</button>`;
}
/* 2.136: si el buscador está fijo arriba y ya bajaste por la lista, al escribir los resultados parten justo debajo
   del buscador (desde el primero), en vez de quedar a media lista o saltar */
function resultadosBajoBuscador(inp, lista){ let st = inp.parentElement; while (st && st.id!=='view' && getComputedStyle(st).position!=='sticky') st = st.parentElement;
  if (!st || st.id==='view' || !lista) return; const d = lista.getBoundingClientRect().top - st.getBoundingClientRect().bottom; if (d < -1) window.scrollBy(0, d - 8); }
/* posición en la página sin contar animaciones (transform); para elementos pegajosos, su posición real */
function posDoc(e){ let y = 0; for (let x = e; x; x = x.offsetParent){ if (getComputedStyle(x).position==='sticky') return y + x.getBoundingClientRect().top + scrollY; y += x.offsetTop; } return y; }

/* 2.158 · Buscar sin saltos: al escribir en un buscador se redibuja solo la tarjeta de resultados (el campo no se toca)
   y la tarjeta conserva su alto mientras escribes, para que la página no se encoja ni salte. Si algo no calza, redibujo completo. */
function refrescoBusqueda(inp){
  const sec = inp.closest('section,.card'), v = vistaActual();
  if (!sec || (SOLO_ADMIN.includes(v) && !esAdmin())) return render();
  const t = document.createElement('template'); t.innerHTML = vistaSegura(v);
  const nIn = t.content.getElementById(inp.id), nSec = nIn && nIn.closest('section,.card');
  if (!nSec) return render();
  const viejos = [...sec.children], nuevos = [...nSec.children];
  const iV = viejos.findIndex(k=>k.contains(inp)), iN = nuevos.findIndex(k=>k.contains(nIn));
  if (iV<0 || iN<0) return render();
  if (!sec.dataset.altoFijo){ sec.style.minHeight = sec.offsetHeight+'px'; sec.dataset.altoFijo = '1'; }
  const caja = viejos[iV];
  viejos.forEach((k,i)=>{ if (i!==iV) k.remove(); });
  nuevos.slice(0,iN).forEach(k=>sec.insertBefore(k, caja));
  let ref = caja.nextSibling; nuevos.slice(iN+1).forEach(k=>sec.insertBefore(k, ref));
}
document.addEventListener('focusout', e=>{ const s = e.target && e.target.closest && e.target.closest('[data-alto-fijo]'); if (s && ['stk-q','doc-q','q-cli','trh-q'].includes(e.target.id)){ s.style.minHeight = ''; delete s.dataset.altoFijo; } });
function render(){ if (!DB) return; const r = render_(); cmenuPortal(); return r; }
function render_(){
  document.body.classList.toggle('ui-grande', !!DB.uiGrande);
  const m = modo();
  const enApp = m==='app';
  document.querySelector('.top').hidden = !enApp; document.querySelector('.shell').hidden = !enApp; $('#bottom').hidden = !enApp; $('#auth').hidden = enApp;
  if (!enApp){ $('#auth').innerHTML = m==='setup' ? vSetup() : m==='login' ? vLogin() : vBienvenida(); $('#modal').hidden = true; $('#panel').hidden = true; if (m!=='setup' && m!=='login') return; const f = $(m==='setup'?'#s-nombre':($('#l-usuario').value?'#l-pin':'#l-usuario')); f && f.focus(); return; }
  $('#auth').innerHTML = '';
  if (!esAdmin()) DB.actual = sesionUser().id;
  const v = vistaActual();
  if (v==='documentos' && v!==vistaPrev && !docAbrir) docSel = null;
  docAbrir = false;
  if (imp && ((imp.kind==='productos' && v!=='productos') || (imp.kind==='clientes' && v!=='clientes') || (imp.kind==='stock' && v!=='stock'))) imp = null;
  navs(v); selUsuario(); $('#ver').textContent = 'v'+VERSION; setTimeout(qrTrasRender, 0);
  /* 2.133: si estabas escribiendo en un campo, el redibujo conserva el cursor y lo escrito (mismo id) */
  const _ae = document.activeElement, _foco = _ae && _ae.id && $('#view').contains(_ae) && /^(INPUT|TEXTAREA)$/.test(_ae.tagName) && !/^(checkbox|radio|file|button|submit)$/.test(_ae.type) ? { id:_ae.id, val:_ae.value, a:_ae.selectionStart, b:_ae.selectionEnd, top:posDoc(_ae) - scrollY } : null;
  const _pila = navPila.length; navRegistrar(v);
  $('#view').innerHTML = navVolverHtml(v) + ((SOLO_ADMIN.includes(v) && !esAdmin()) ? '<div class="card"><div class="empty"><h3>Solo para administradores</h3><p>Pídele al administrador que haga este cambio.</p><a class="btn primary" href="#inicio">Volver al inicio</a></div></div>' : vistaSegura(v));
  if (_foco && v===vistaPrev){ const n = document.getElementById(_foco.id); if (n && /^(INPUT|TEXTAREA)$/.test(n.tagName)){ if (n.value!==_foco.val && n.type!=='password' || (n.type==='password' && !n.value)) n.value = _foco.val; try { n.focus({preventScroll:true}); if (_foco.a!=null) n.setSelectionRange(_foco.a, _foco.b); } catch(_){}
      /* 2.136: la pantalla no salta mientras escribes: el campo queda donde estaba */
      const nt = posDoc(n) - scrollY; if (Math.abs(nt - _foco.top) > 2) window.scrollBy(0, nt - _foco.top);
      /* buscador fijo arriba (pegajoso): los resultados parten justo debajo, desde el primero */
      let st = n.parentElement; while (st && st.id!=='view' && getComputedStyle(st).position!=='sticky') st = st.parentElement;
      if (st && st.id!=='view'){ const sig = st.nextElementSibling; if (sig){ const d = (posDoc(sig) - scrollY) - st.getBoundingClientRect().bottom; if (d < -1) window.scrollBy(0, d - 8); } }
    } }
  if (v!==vistaPrev){ window.scrollTo(0,0); vistaPrev = v; }
  try { movTrasRender(v, _pila); } catch(e){ regError('Movimiento: '+(e && e.message), e && e.stack); }
  medirTop(); medirPd();
  trzRevisar(); if (v==='recorrido') setTimeout(trzPintarMapa, 0); else if (trzMapa){ try { trzMapa.remove(); } catch(_){} trzMapa = null; }
  if (v==='mapa'){ mapaSeguirYo(mapaCfg().yo); setTimeout(mapaPintar, 0); } else { mapaSeguirYo(false); if (mapaObj){ try { mapaObj.remove(); } catch(_){} mapaObj = null; } }
}
function vistaSegura(v){
  try { return avisoGuardado() + avisoRescate() + RENDER[v](); }
  catch(e){ regError('Pantalla '+v+': '+(e && e.message), e && e.stack); console.error(e);
    return avisoGuardado()+`<div class="card"><div class="empty"><h3>Esta pantalla tuvo un problema</h3><p>Tus datos están guardados. Vuelve al inicio e inténtalo de nuevo. Si se repite, copia el reporte en Más → Perfil y respaldo → Estado del teléfono.</p><a class="btn primary" href="#inicio">Volver al inicio</a></div></div>`; }
}
function medirPd(){ const t = document.querySelector('.pd-top'), r = t && t.querySelector('.pd-srow'); if (!t || !r) return; document.documentElement.style.setProperty('--pd-off', Math.max(0, r.offsetTop - 4)+'px'); }
function medirTop(){ const t = document.querySelector('.top'); if (t && !t.hidden) document.documentElement.style.setProperty('--top-h', t.offsetHeight+'px'); }
window.addEventListener('resize', medirTop);
window.addEventListener('hashchange', ()=>{ if (ctaCli && !/^#(clientes|documentos)/.test(location.hash)){ ctaCli = null; ctaForm = false; } render(); });
function irA(h){ if (location.hash==='#'+h) render(); else location.hash = '#'+h; }

function refrescarCarro(){
  const its = carroItems(); const t = totales(its); const b = document.querySelector('.cartbar'); if (!b) return;
  b.disabled = !its.length; b.parentElement?.classList.toggle('vacio', !its.length);
  b.querySelector('span').innerHTML = `<b>${clp(t.total)}</b><span class="xs">${plural(its.length,'producto')} · neto ${clp(t.neto)}</span>`;
  movTotal(b.querySelector('span b'), t.total);
  medirPd();
}
const abU = l => l.modo==='unidad' ? 1 : (l.disp || prod(l.sku)?.disp || 1);
const cantAb = (n, modo) => modo==='unidad' ? n+' un' : plural(n,'display');
function resumenAb(lineas, cant){ let d=0,u=0; lineas.forEach(l=>{ const n = cant ? cant(l) : l.cant; if (l.modo==='unidad') u+=n; else d+=n; }); return [d||!u?plural(d,'display'):'', u?u+' un':''].filter(Boolean).join(' + '); }
function abastLinea(sku, delta, modo, fijo){
  const b = abastBorrador(true); const p = prod(sku);
  let l = b.lineas.find(x=>x.sku===sku);
  if (!l){ if ((fijo?delta:delta)<=0 || !p) return; l = {sku, desc:p.desc, cant:0, modo:modo||'display'}; b.lineas.push(l); }
  else if (modo && (l.modo||'display')!==modo){ l.cant = l.cant*abU(l); l.modo = 'unidad'; if (modo==='display') delta = delta*(p?.disp||1); }
  l.cant = fijo ? Math.max(0, delta) : Math.max(0, l.cant + delta);
  if (!l.cant) b.lineas = b.lineas.filter(x=>x.sku!==sku);
  guardar();
}

document.addEventListener('keydown', e=>{ if (e.key==='Escape' && menuCli){ const id = menuCli; menuCli = null; render(); document.querySelector('[data-a=cli-menu][data-id="'+id+'"]')?.focus(); } });
/* 2.182: estas acciones esperan algo (foto, ubicación, red) a mitad de camino: un segundo toque no las repite */
const UNA_SOLA = new Set(['confirmar-pedido','confirmar-cobro','caja-cupon','dev-guardar','aud-guardar','abrir-jornada','cierre-confirmar','correo-prueba','correo-respaldo','correo-reintentar','nube-subir','nube-restaurar','nube-seguir','copia-restaurar','respaldo-hacer','respaldo-bajar','ck-reintentar']);
document.addEventListener('click', e=>{
  const el = e.target.closest && e.target.closest('[data-a]'), a = el && el.dataset.a;
  return a && UNA_SOLA.has(a) ? unaVez('a:'+a, ()=>alTocar(e)) : alTocar(e);
});
async function alTocar(e){
  const nav = e.target.closest('a[href^="#"]');
  if (nav && nav.getAttribute('href')==='#'+vistaActual()){ docSel = null; abSel = null; render(); return; }
  if (menuCli){
    const enMenu = e.target.closest('.cmenu'), enWrap = e.target.closest('.cmenu-wrap');
    if (enMenu || !enWrap){ menuCli = null; cmenuPortal(); if (!e.target.closest('[data-a]')){ setTimeout(render,0); return; } }
  }
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a, id = el.dataset.id;
  if (a.startsWith('bv-')){ await bvAccion(a); return; }
  if (a.startsWith('sg-') && sgAccion(a, el)) return;
  if (a.startsWith('dc-') && dcAccion(a, el)) return;
  if (a.startsWith('trc-') && trcAccion(a, el)) return;
  if (a.startsWith('pte-') && pteAccion(a, el)) return;
  if (a.startsWith('enc-') && encAccion(a, el)) return;
  if (a.startsWith('wb-') && wbAccion(a, el)) return;
  if ((a.startsWith('trh-') || a.startsWith('trd-') || a==='tr-exp') && trHAccion(a, el)) return;
  if (a.startsWith('bot-') && await botAccion(a, el)) return;
  switch(a){
    case 'caja-tipo': cajSt.tipo = el.dataset.k; cajSt.numero = ''; cajSt.terminal = ''; cajSt.foto = null; cajSt.cuponId = null; render(); break;
    case 'caja-via': cajSt.via = el.dataset.v; cajSt.cuponId = null; render(); break;
    case 'caja-cupon': await guardarCupon(); break;
    case 'caja-cupon-cancelar': cajSt = cajaNuevo(); cajSt.tipo = 'unired'; render(); break;
    case 'caja-pagar-cupon': { const c = DB.caja.find(x=>x.id===id); if (!c) break; cajSt = cajaNuevo(); Object.assign(cajSt, {tipo:'unired', via:'cupon', monto:String(c.monto), cuponId:c.id}); if (vistaActual()!=='caja'){ irA('caja'); } else render(); setTimeout(()=>{ $('#caja-form')?.scrollIntoView({behavior:'smooth'}); $('#caja-numero')?.focus({preventScroll:true}); }, 60); break; }
    case 'copiar-txt': copiar(el.dataset.t, el); break;
    case 'caja-cat': cajSt.cat = el.dataset.k; render(); break;
    case 'caja-ver': cajVer = el.dataset.v; render(); break;
    case 'caja-rango': cajRango = el.dataset.v; render(); break;
    case 'caja-excel': exportarCaja(); break;
    case 'caja-anular': { const m = DB.caja.find(x=>x.id===id); if (!m) break;
      confirmar('Anular movimiento', etiquetaCaja(m)+' por '+clp(m.monto)+'. Deja de contar en la caja, pero queda registrado como anulado.', ()=>{ m.anulado = true; m.anuladoPor = DB.actual; guardar(); render(); toast('Movimiento anulado.'); }, 'Anular'); break; }
    case 'mer-tab': mermaTab = el.dataset.v; render(); break;
    case 'mer-per': mermaPer = el.dataset.v; render(); break;
    case 'uv-f': ultF = el.dataset.k; render(); break;
    case 'dash-prodv': dashProdV = el.dataset.v; render(); break;
    case 'mer-anular': { const m = (DB.mermas||[]).find(x=>x.id===id); if (!m || m.anulada) break; if (m.devId){ toast('Esta merma viene de una devolución de cliente: anúlala desde el documento.', 6000); break; } if (!esAdmin() && fechaLocal(m.fecha)!==hoy()){ toast('Solo se puede anular el mismo día.'); break; } confirmar('Anular merma', 'Se devolverán '+m.uds.toLocaleString('es-CL')+' un de «'+m.desc+'» a tu stock.', ()=>{ movStock(m.vendedorId, m.sku, 'merma-anulada', m.uds, 0, m.id, 'anulada'); m.anulada = true; guardar(); render(); toast('Merma anulada y stock devuelto.'); }, 'Anular'); break; }
    case 'cv-aplicar': {
      const L = ctUniverso().map(ctLinea), R = ctResumen(L), c = L.filter(x=>x.contado!=null);
      if (!c.length){ toast('Cuenta al menos un producto.'); break; }
      confirmar('Aplicar conteo al stock', plural(c.length,'producto')+' contados'+(R.dif?': '+plural(R.dif,'ajuste')+' (faltan '+R.fU.toLocaleString('es-CL')+' un, sobran '+R.sU.toLocaleString('es-CL')+' un, neto '+(R.sV-R.fV<0?'−':'+')+clp(Math.abs(R.sV-R.fV))+').':', todos cuadran.')+(()=>{ const G = c.filter(x=>Math.abs(x.dif)>=100 || (x.sistema>0 && x.contado>=x.sistema*5) || Math.abs(x.valor)>=300000); return G.length ? ' ⚠ Revisa antes de aplicar: '+G.slice(0,3).map(x=>nomProd(x.desc)+' (sistema '+x.sistema.toLocaleString('es-CL')+' · contado '+x.contado.toLocaleString('es-CL')+' un)').join('; ')+(G.length>3?' y '+(G.length-3)+' más':'')+'. ¿Contaste en unidades y no en cajas o displays?' : ''; })()+' El stock quedará igual a lo físico.', ()=>{
        const cid = uid(); c.filter(x=>x.dif!==0).forEach(x=>movStock(DB.actual, x.sku, 'ajuste', x.dif, 0, cid, 'conteo '+x.contado+' un'));
        const b = ctBorr();
        (DB.conteos ||= []).push({id:cid, fecha:new Date().toISOString(), inicio:b?.inicio, vendedorId:DB.actual, lineas:c.map(x=>({sku:x.sku, desc:x.desc, sistema:x.sistema, contado:x.contado, dif:x.dif, vu:x.vu, valor:x.valor, cajas:x.v?.c||'', sueltas:x.v?.u||''})), noContados:L.filter(x=>x.contado==null).map(x=>({sku:x.sku, desc:x.desc, sistema:x.sistema}))});
        if (DB.conteoBorr) delete DB.conteoBorr[DB.actual]; conteoQ = ''; ctVer = cid; ctVista = 'reporte'; guardar(); render(); window.scrollTo(0,0); toast('Conteo aplicado. Stock ajustado.'); }, 'Aplicar');
      break; }
    case 'ct-vista': ctVista = el.dataset.v; if (ctVista!=='reporte') ctVer = null; render(); window.scrollTo(0,0); break;
    case 'ct-filtro': ctFiltro = el.dataset.v; render(); break;
    case 'ct-cat': { if (ctFiltro==='pend' && !document.getElementById('ctc-'+el.dataset.k)){ ctFiltro = 'todos'; render(); } const t = document.getElementById('ctc-'+el.dataset.k); if (t) window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-150, behavior:'smooth'}); break; }
    case 'ct-rf': ctRepFiltro = el.dataset.v; render(); break;
    case 'ct-abrir': ctVer = id; ctVista = 'reporte'; render(); window.scrollTo(0,0); break;
    case 'ct-volver': ctVer = null; ctVista = 'hist'; render(); break;
    case 'ct-igual': case 'ct-cero': { const sku = el.dataset.sku, p = prod(sku); if (!p) break; const b = ctBorr(true), d = Number(p.disp)||1, sis = (DB.stock[DB.actual]||{})[sku]?.fisico||0;
      b.vals[sku] = a==='ct-cero' ? {c:'', u:'0', t:Date.now()} : (d>1 ? {c:String(Math.floor(sis/d)), u:String(sis%d), t:Date.now()} : {c:'', u:String(sis), t:Date.now()}); if (!b.extra.includes(sku) && !(sis>0)) b.extra.push(sku);
      guardar(); const y = window.scrollY; render(); window.scrollTo(0,y); break; }
    case 'ct-borrar': { const b = ctBorr(); if (b) delete b.vals[el.dataset.sku]; guardar(); const y = window.scrollY; render(); window.scrollTo(0,y); break; }
    case 'ct-descartar': confirmar('Descartar conteo', 'Se borra lo que llevas contado. El stock no cambia.', ()=>{ if (DB.conteoBorr) delete DB.conteoBorr[DB.actual]; guardar(); render(); }, 'Descartar'); break;
    case 'ct-xlsx': await ctXlsx(id ? (DB.conteos||[]).find(c=>c.id===id) : null); break;
    case 'ct-pdf': await ctPdf(id ? (DB.conteos||[]).find(c=>c.id===id) : null); break;
    case 'dash-per': dashPer = el.dataset.k; dashPt = null; render(); break;
    case 'fc-mes': fcMes = cobMesMover(fcMesAct(), Number(el.dataset.d)||0); render(); break;
    case 'fc-act': { fcAct = Date.now(); const X = fcCalc(fcMesAct()); render(); const b = document.querySelector('.cbf-act'); if (b) b.classList.add('gira'); toast('Coberturas al día: '+plural(X.nPed,'venta')+' del mes revisadas · '+X.ok+' de '+X.total+' focos cumplidos.'); break; }
    case 'fc-ver': fcAbrir(id, el.dataset.r||''); break;
    case 'fc-marca': if (esAdmin()){ const f = fcFocos().find(x=>x.id===id), m = el.dataset.m||''; if (f && m){ f.q = String(f.q||'').split(/[,;]/).map(a=>a.trim()).filter(Boolean).map(a=>norm(a+' ').includes(norm(m)) ? a : a+' '+m.toLowerCase()).join(', '); guardar(); render(); toast('«'+(f.nombre||'Foco')+'» ahora cuenta solo '+m+': '+f.q+'.'); } } break;
    case 'fc-sku': if (esAdmin()){ const f = fcFocos().find(x=>x.id===id), k = skuClave(el.dataset.s); if (f){ const L = f.skus ||= []; const i = L.findIndex(x=>skuClave(x)===k); if (i>=0) L.splice(i,1); else L.push(el.dataset.s); delete f.revisar; fcAutoNombre(f); guardar(); const y = window.scrollY; render(); window.scrollTo(0,y); } } break;
    case 'fc-sku-todos': if (esAdmin()){ const f = fcFocos().find(x=>x.id===id); if (f){ const S = fcSkus(f), q = String(fcBusca[id]||'').trim().split(/\s+/).map(norm).filter(Boolean);
      DB.productos.filter(p=>{ const d = norm(p.desc+' '+(p.cat||'')+' '+(p.fam||'')+' '+p.sku); return q.length && q.every(w=>d.includes(w)); }).slice(0,40).forEach(p=>{ if (!S.has(skuClave(p.sku))) (f.skus ||= []).push(p.sku); }); delete f.revisar; fcAutoNombre(f); guardar(); const y = window.scrollY; render(); window.scrollTo(0,y); } } break;
    case 'fc-pleg': { const S = fcPlegS(), k2 = el.dataset.k; if (S[k2]) delete S[k2]; else S[k2] = 1; try { localStorage.setItem(FC_PLEG, JSON.stringify(S)); } catch(e){} const y = window.scrollY; render(); window.scrollTo(0,y); } break;
    case 'fc-ok': if (esAdmin()){ const f = fcFocos().find(x=>x.id===id); if (f){ delete f.revisar; guardar(); render(); } } break;
    case 'fc-edit-on': if (esAdmin()){ fcEdit = true; render(); window.scrollTo(0,0); } break;
    case 'fc-fix': if (esAdmin()){ const f = fcFocos().find(x=>x.id===id), sp = f && fcSepararMeta(f.q); if (sp){ f.q = sp.q; f.metas ||= {}; fcRutasCli().forEach(r=>{ if (!(Number(f.metas[r])>0)) f.metas[r] = sp.meta; }); guardar(); render(); toast('Listo: «'+(f.nombre||sp.q)+'» busca «'+sp.q+'» con meta '+sp.meta+'.'); } } break;
    case 'fc-edit': if (esAdmin()){ fcEdit = !fcEdit; if (fcEdit && !fcFocos().length) fcFocos().push({id:uid(), nombre:'', skus:[], metas:{}}); guardar(); render(); } break;
    case 'fc-add': if (esAdmin()){ fcFocos().push({id:uid(), nombre:'', skus:[], metas:{}}); guardar(); render(); } break;
    case 'fc-del': if (esAdmin()){ DB.focos = fcFocos().filter(f=>f.id!==id); guardar(); render(); toast('Producto foco quitado.'); } break;
    case 'dash-pt': dashPt = Number(el.dataset.i); render(); break;
    case 'dash-demo': { const n = cargarHistorialDemo(); guardar(); render(); toast('Historial de ejemplo cargado: '+plural(n,'venta')+'.'); break; }
    case 'doc-ver': docSel = id; docVolver = vistaActual(); docAbrir = true; irA('documentos'); window.scrollTo(0,0); break;
    case 'doc-volver': { docSel = null; const v = docVolver; docVolver = null; if (v && v!=='documentos') irA(v); else render(); break; }
    case 'doc-rango': docRango = el.dataset.v; render(); break;
    case 'doc-cliente': docCli = id; docSel = null; docQ = ''; docRango = 'todo'; irA('documentos'); break;
    case 'doc-todos': docCli = ''; render(); break;
    case 'doc-imprimir': await imprimir(id); break;
    case 'doc-pdf': case 'doc-compartir': {
      const p = DB.pedidos.find(x=>x.id===id); if (!p) break;
      const blob = pdfDoc(p), nombre = nombreArchivoDoc(p)+'.pdf';
      await entregarArchivo(blob, nombre, {titulo:'El documento'});
      break; }
    case 'doc-foto-quitar': { const p = DB.pedidos.find(x=>x.id===id); if (p){ p.docFotoId = null; guardar(); render(); toast('Foto quitada.'); } break; }
    case 'doc-exportar': exportarDocs(); break;
    case 'comp-abrir': cobComp = id || null; render(); if (id) setTimeout(()=>$('#cp-fecha')?.focus(), 0); break;
    case 'comp-quitar': { const c = cli(id); if (c){ delete c.compromiso; guardar(); } cobComp = null; render(); toast('Compromiso quitado.'); break; }
    case 'sol-wa': { const L = id==='todas' ? solPend() : (DB.solOfertas||[]).filter(x=>x.id===id); enviarSolWa(L); break; }
    case 'sol-pdf': { const L = id==='todas' ? solPend() : (DB.solOfertas||[]).filter(x=>x.id===id); await enviarSolPdf(L); break; }
    case 'sol-correo': { const L = id==='todas' ? solPend() : (DB.solOfertas||[]).filter(x=>x.id===id); enviarSolCorreo(L); break; }
    case 'central-guardar': { const wa = ($('#ce-wa').value||'').trim(), co = ($('#ce-correo').value||'').trim(); if (wa && !esCelular(wa)){ toast('El WhatsApp debe ser un celular chileno (9 dígitos).'); break; } if (co && !paraValido(co)){ toast('El correo no es válido.'); break; } DB.central = {wa, correo:co}; guardar(); render(); toast('Datos de la central guardados.'); break; }
    case 'sol-abrir': solSt.vencId = id; render(); setTimeout(()=>$('#so-uds')?.focus(),50); break;
    case 'sol-cerrar': solSt.vencId = null; solSt.aprob = null; render(); break;
    case 'sol-resp': solSt.aprob = id; render(); break;
    case 'sol-anular': { const s = (DB.solOfertas||[]).find(x=>x.id===id); if (s && s.estado==='pendiente'){ s.estado='anulada'; guardar(); render(); toast('Solicitud anulada.'); } break; }
    case 'sol-aprobar': { const s = (DB.solOfertas||[]).find(x=>x.id===id); if (!s) break; const p = prod(s.sku), pr = parseEntero($('#sa-precio').value), ha = $('#sa-hasta').value;
      if (!p){ toast('Ese producto no está en tu catálogo.'); break; } if (!(pr>0 && pr<p.precio)){ toast('El precio de oferta debe ser menor al de lista ('+clp(p.precio)+').'); break; } if (!/^\d{4}-\d{2}-\d{2}$/.test(ha)){ toast('Falta la fecha hasta la que vale la oferta.'); break; }
      p.oferta = pr; p.ofertaHasta = ha; delete p.ofertaAuto; Object.assign(s,{estado:'aprobada', ofertaPrecio:pr, hasta:ha, respNota:($('#sa-nota').value||'').trim(), resp:{fecha:new Date().toISOString(), por:DB.actual}}); solSt.aprob = null; guardar(); render(); toast('Oferta aplicada: '+p.desc+' a '+clp(pr)+'. Envía la respuesta al vendedor.', 5000); break; }
    case 'sol-rechazar': { const s = (DB.solOfertas||[]).find(x=>x.id===id); if (!s) break; Object.assign(s,{estado:'rechazada', respNota:($('#sa-nota')?.value||'').trim(), resp:{fecha:new Date().toISOString(), por:DB.actual}}); solSt.aprob = null; guardar(); render(); toast('Solicitud rechazada. Envía la respuesta al vendedor.'); break; }
    case 'sol-pegar': { const t = $('#sol-txt').value; if (!t.trim()){ toast('Pega primero el mensaje de WhatsApp.'); break; }
      if (esAdmin()){ const nuevoF = /^\s*\*\d+\.\s/m.test(t), rs = (nuevoF ? t.split(/(?=^\s*\*\d+\.\s)/m).slice(1).map(b=>leerSolOferta(b, t)) : t.split(/(?=\*SOLICITUD PRECIO OFERTA)/).map(x=>leerSolOferta(x))).filter(Boolean); if (!rs.length){ toast('No reconozco ese mensaje. Debe ser una solicitud de oferta de Rumbo.'); break; } let nn = 0;
        rs.forEach(r=>{ if ((DB.solOfertas||[]).some(x=>x.nro===r.nro)) return; const v = DB.vendedores.find(x=>(r.solicita.ruta && x.ruta===r.solicita.ruta) || norm(x.nombre)===norm(r.solicita.nombre)); (DB.solOfertas ||= []).push({id:uid(), nro:r.nro, fecha:new Date().toISOString(), vid:v?v.id:'', solicita:r.solicita, sku:r.sku, desc:r.desc, uds:r.uds, vence:r.vence, precio:r.precio, sugerido:r.sugerido, nota:r.nota, estado:'pendiente', externo:true}); nn++; });
        if (!nn){ toast('Esas solicitudes ya estaban cargadas.'); break; } guardar(); render(); toast(plural(nn,'solicitud agregada','solicitudes agregadas')+'. Toca «Responder» para fijar el precio.'); }
      else { const r = leerRespOferta(t); if (!r){ toast('No reconozco ese mensaje. Debe ser una respuesta de oferta de Rumbo.'); break; } const s = (DB.solOfertas||[]).find(x=>x.nro===r.nro); const p = prod(r.sku);
        if (!r.aprobada){ if (s){ s.estado='rechazada'; s.respNota=r.nota; } guardar(); render(); toast('El administrador rechazó la solicitud.'+(r.nota?' '+r.nota:'')); break; }
        if (!p){ toast('No encuentro el producto '+r.sku+' en tu catálogo.'); break; } if (!(r.precio>0 && r.precio<p.precio)){ toast('El precio de la respuesta ('+clp(r.precio)+') no es menor al de lista ('+clp(p.precio)+').'); break; }
        p.oferta = r.precio; p.ofertaHasta = r.hasta; delete p.ofertaAuto; if (s) Object.assign(s,{estado:'aprobada', ofertaPrecio:r.precio, hasta:r.hasta, respNota:r.nota}); guardar(); render(); toast('Oferta aplicada: '+p.desc+' a '+clp(r.precio)+' hasta el '+fechaDMA(r.hasta)+'.', 5000); }
      break; }
    case 'sol-f': solF = el.dataset.v; render(); break;
    case 'venc-f': vencF = el.dataset.v; render(); break;
    case 'venc-add': vencAdd = true; render(); $('#vc-prod')?.focus(); break;
    case 'vo-add': { const c = cli(el.dataset.c), sku = el.dataset.sku; if (!c) break; const prev = carro; if (prev && carroConItems(prev) && prev.clienteId && prev.clienteId!==c.id) BORR[prev.clienteId] = copiaBorr(prev);
      carro = (prev && prev.clienteId===c.id && !prev.editId) ? prev : (BORR[c.id] || Object.assign(carroVacio(), {clienteId:c.id})); const pp = prod(sku), env = ventaDe(pp)!=='unidad' && pp.disp>1;
      const q = Number(el.dataset.q)||1; const st = stkVenta(sku).fisico, maxQ = env ? Math.floor(st/pp.disp) : st; carro.items[sku] = {cant:Math.max(1, Math.min(q, maxQ||1)), modo:env?'display':'unidad'}; carro.paso = 2; persistirBorrador(); irA('pedido'); toast('Agregado al pedido de '+c.nombre+'.'); break; }
    case 'vo-ver': vencOfAbierta = vencOfAbierta===id ? null : id; render(); break;
    case 'venc-quitar': { const x = (DB.venc||[]).find(v=>v.id===id); confirmar('Quitar vencimiento', (x?((prod(x.sku)||{}).desc||x.sku)+' · vence '+fechaDMA(x.fecha)+'. ':'')+'Se deja de avisar por este lote.', ()=>{ DB.venc = (DB.venc||[]).filter(v=>v.id!==id); vencEd = null; guardar(); render(); toast('Vencimiento quitado.'); }, 'Quitar'); break; }
    case 'venc-ed': vencEd = id; render(); setTimeout(()=>{ const f = $('#f-venc-ed'); if (f){ f.scrollIntoView({block:'center'}); if (!f.contains(document.activeElement)) $('#ve-fecha')?.focus(); } }, 50); break;
    case 'venc-ed-x': vencEd = null; render(); break;
    case 'prod-venc': { const sku = el.dataset.sku; prodVenc = prodVenc===sku ? null : sku; render(); if (prodVenc) setTimeout(()=>{ const f = $('#f-venc-prod'); if (f){ f.scrollIntoView({block:'center'}); $('#pv-fecha')?.focus(); } }, 50); break; }
    case 'correo-codigo': { const c = (DB.correoCierre ||= {}); if (!c.clave){ c.clave = Array.from(crypto.getRandomValues(new Uint8Array(12)), b=>b.toString(16).padStart(2,'0')).join(''); guardar(); } copiar(codigoScript(c.clave), el); break; }
    case 'correo-prueba': { const c = correoCfg(); (DB.colaCorreo ||= []).push({id:uid(), asunto:'Prueba de Rumbo', cuerpo:'Si recibiste este correo, el envío automático del cierre del día está funcionando. Debe venir un PDF adjunto; si no lo trae, actualiza el código del script (paso 2).\n\nRumbo '+VERSION, para:c.para, creado:new Date().toISOString(), pdf:pdfBase64(pdfTexto('PRUEBA DE RESPALDO\nRumbo '+VERSION+'\nSi puedes leer este PDF, el adjunto funciona.','Prueba')), nombre:'prueba_respaldo.pdf'}); guardar(); const n = await enviarCorreos(); render(); toast(n ? 'Correo de prueba enviado a '+c.para+'. Revisa tu bandeja (y Spam).' : correoMotivo(), 8000); break; }
    case 'correo-respaldo': { const c = correoCfg(); if (!correoListo()){ toast('Primero activa el correo.'); break; } const D = datosCierre(), u = D.u||{}; (DB.colaCorreo ||= []).push(Object.assign({id:uid(), asunto:'Respaldo del día · '+(u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:'')+' · '+fechaDMA(hoy())+' · '+clp(D.total), cuerpo:textoCorreoCierre(D, null), para:c.para, creado:new Date().toISOString()}, adjuntoRespaldo(D))); guardar(); const n = await enviarCorreos(); render(); toast(n ? 'Respaldo PDF enviado a '+c.para+'.' : correoMotivo(), 8000); break; }
    case 'correo-reintentar': { const n = await enviarCorreos(true); render(); toast(n ? plural(n,'correo')+' enviado'+(n>1?'s':'')+'.' : correoMotivo(), 8000); break; }
    case 'copia-restaurar': await restaurarCopia(el.dataset.k); break;
    case 'fp-zip': try { toast('Preparando ZIP…'); const b = await fotosZip(); bajar(b, 'fotos-productos-'+hoy()+'.zip'); toast(plural(Object.keys(FP).length,'foto')+' en el ZIP.'); } catch(e){ toast('No se pudo armar el ZIP. Revisa la conexión e inténtalo otra vez.'); } break;
    case 'nube-subir': nubeSt.pendiente = true; await nubeSubir('manual'); break;
    case 'nube-auto': { const s = nubeSes(); if (s){ s.auto = s.auto===false; nubeGuardarSes(s); toast(s.auto?'Respaldo automático activado.':'Respaldo automático en pausa: respalda con «Respaldar ahora».'); render(); } break; }
    case 'nube-seguir': nubeDecidir(false); nubeSt.pendiente = true; await nubeSubir('manual'); break;
    case 'nube-lista-ver': nubeSt.ocupado = true; nubeSt.error = ''; render(); try { nubeSt.lista = await nubeListar(); } catch(err){ nubeSt.error = err.message; } nubeSt.ocupado = false; render(); break;
    case 'rescate-ok': RESCATE = null; render(); break;
    case 'correo-llego': DB.colaCorreo = (DB.colaCorreo||[]).filter(m=>!m.dudoso); DB.correoError = ''; guardar(); render(); toast('Quitado de la cola.'); break;
    case 'nube-lista': nubeSt.lista = null; nubeSt.error = ''; render(); break;
    case 'nube-restaurar': await nubeRestaurar(el.dataset.k); break;
    case 'nube-salir': confirmar('Salir de la cuenta de respaldo', 'Este teléfono deja de respaldar en la nube. Tus respaldos siguen guardados en tu cuenta y puedes volver a entrar cuando quieras.', ()=>{ nubeGuardarSes(null); nubeSt = { ocupado:false, error:'', lista:null, pendiente:false, msg:'' }; render(); }, 'Salir'); break;
    case 'respaldo-hacer': await hacerRespaldo(); if (['perfil','cierre'].includes(vistaActual())) render(); break;
    case 'cierre-copiar': copiar(textoCierre(datosCierre()), el); break;
    case 'cierre-confirmar': await confirmarCierre(); break;
    case 'caja-saldo-cero': { const monto = +el.dataset.v||0; if (!monto) break;
      confirmar('Dejar en $0 el saldo anterior', 'Se registra una rendición de '+clp(monto)+' con fecha de ayer, marcada como saldo de días anteriores. Lo vendido hoy no cambia. Queda en el historial de caja y se puede anular.', () => {
        const h = new Date(); h.setHours(0,0,0,0); h.setMinutes(-1);
        DB.caja.push({id:uid(), fecha:h.toISOString(), vendedorId:DB.actual, tipo:'rendicion', monto, numero:'', terminal:'', nota:'Saldo de días anteriores ya rendido (ajuste desde el cierre)'});
        guardar(); cierreSt.efectivo = ''; render(); toast('Listo: el saldo anterior quedó rendido. La caja parte en $0.');
      }, 'Dejar en $0'); break; }
    case 'cierre-rendir': cierreSt.rendir = el.dataset.v==='1'; render(); break;
    case 'cat-compartir': await compartirCatalogo(false); break;
    case 'cat-enlace': await compartirEnlaceCatalogo(false); break;
    case 'cat-enlace-copiar': await compartirEnlaceCatalogo(true); break;
    case 'cat-qr': catQrMostrar(false); break;
    case 'cat-web-qr': catQrMostrar(true); break;
    case 'cat-publicar': await catPublicar(); break;
    case 'cat-publicar-nube': await catNubePublicar({...catOpciones(), clienteId:null}); break;
    case 'gh-guardar': { const v = ($('#gh-token')||{}).value?.trim() || '';
      if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v)){ ghSt = {ocupado:false,paso:'',error:'Esa no parece una clave de GitHub (empieza con github_pat_).',ok:''}; render(); break; }
      const d = ghDestino(catWebUrl()); ghSt = {ocupado:true,paso:'Revisando la clave…',error:'',ok:''}; render();
      try { const r = await ghApi({...d, token:v}, ''); if (r.permissions && !r.permissions.push) throw new Error('La clave puede ver «'+d.repo+'» pero no escribir. Dale permiso «Contents: Read and write».');
        ghGuardarCfg({token:v}); ghSt = {ocupado:false,paso:'',error:'',ok:'Clave guardada. Ya puedes tocar «Publicar catálogo».'}; }
      catch(err){ ghSt = {ocupado:false,paso:'',error:err.message,ok:''}; }
      render(); break; }
    case 'gh-quitar': confirmar('Quitar la clave de GitHub', 'Este teléfono ya no podrá publicar el catálogo con un toque. Puedes volver a pegarla cuando quieras.', ()=>{ ghGuardarCfg(null); ghSt = {ocupado:false,paso:'',error:'',ok:''}; render(); }, 'Quitar'); break;
    case 'cat-web-bajar': catWebBajar(); break;
    case 'cat-bajar': await compartirCatalogo(true); break;
    case 'cat-pdf-bajar': await compartirCatalogoPdf('bajar'); break;
    case 'cat-previa': { const box = $('#cat-previa-box'); if (box){ box.innerHTML = '<iframe title="Vista previa del catálogo" style="width:100%;height:640px;border:1px solid var(--line);border-radius:14px;margin-top:10px;background:#fff"></iframe>'; box.querySelector('iframe').srcdoc = htmlCatalogo(catOpciones()); box.scrollIntoView({behavior:'smooth'}); } break; }
    case 'cat-importar': { const r = importarPedidoCatalogo($('#cat-pegar')?.value, 'pegado en el pedido abierto'); if (r.error){ toast(r.error, 7000); break; } if (r.ok) carro.distancia = true; persistirBorrador(); render(); toast((r.ok?plural(r.ok,'producto')+' cargado'+(r.ok>1?'s':'')+' desde el catálogo':'No se pudo cargar ningún producto')+(r.trn&&r.trn.length?' · en tránsito (sin stock, anotado para tu pedido a la central): '+r.trn.join(', '):'')+(r.no.length?' · sin stock o no encontrado: '+r.no.join(', '):'')+(r.otroCliente?' · Ojo: el pedido es del cliente '+r.otroCliente:'')+'.', 8000); break; }
    case 'tr-tab': trSt.tab = el.dataset.v; render(); break;
    case 'tr-modo': { const it = trSt.items[el.dataset.sku] || (trSt.items[el.dataset.sku] = {cant:0}); it.modo = el.dataset.m; render(); break; }
    case 'stk-vista': stkVista = el.dataset.v; render(); break;
    case 'tr-cant': { const it = trSt.items[el.dataset.sku] || (trSt.items[el.dataset.sku] = {cant:0}); it.cant = Math.max(0, it.cant + Number(el.dataset.d)); render(); break; }
    case 'tr-enviar': enviarTraspaso(); break;
    case 'qr-escanear': qrEscanear(); break;
    case 'rf-enviar': rfEnviar(el.dataset.k); break;
    case 'rf-recibir': rfRecibir(); break;
    case 'qr-llave-del': if (DB.llaves){ delete DB.llaves[id]; guardar(); render(); toast('Llave olvidada. Se registrará de nuevo con el próximo QR de ese teléfono.'); } break;
    case 'tr-wa': { const t = trLista().find(x=>x.id===id); if (t) await trEnviarWa(t); break; }
    case 'tr-img': { const t = trLista().find(x=>x.id===id); if (t) await trVerImagen(t); break; }
    case 'tr-qr': { const t = trLista().find(x=>x.id===id); if (t) qrMostrarTraspaso(t); break; }
    case 'tra-qr': { const t = trLista().find(x=>x.id===id); if (t) qrMostrarSolicitud(t); break; }
    case 'tr-acuse': { const t = trLista().find(x=>x.id===id); if (t) qrMostrarAcuse(t); break; }
    case 'ped-qr': qrMostrarPedido(); break;
    case 'tra-ok': { const t = trLista().find(x=>x.id===id); if (!t) break; const err = trAutorizar(t, 'admin'); if (err){ toast(err, 7000); break; } if (trLocal(t.destinoId) && trLocal(t.origenId) && esAdmin() && t.directo) cerrarTraspaso(t,'recibido'); render(); toast('Traspaso '+t.nro+' autorizado. El stock salió de '+t.origen.nombre+'.', 6000); break; }
    case 'tra-no': { const t = trLista().find(x=>x.id===id); if (!t || t.estado!=='porautorizar') break; t.estado = 'rechazado'; t.fin = {fecha:new Date().toISOString(), por:DB.actual}; t.aut = {...(t.aut||{}), pend:false, rechazo:true}; guardar(); render(); toast('Autorización rechazada. El stock no se movió.'); break; }
    case 'tra-anular': { const t = trLista().find(x=>x.id===id); if (!t || t.estado!=='porautorizar') break; t.estado = 'anulado'; t.fin = {fecha:new Date().toISOString(), por:DB.actual}; guardar(); render(); toast('Solicitud anulada.'); break; }
    case 'tra-cod': { const t = trLista().find(x=>x.id===id), v = String($('#tra-c-'+id)?.value||'').replace(/\D/g,''); if (!t) break; if (v!==trCodigoAut(t)){ toast('Código incorrecto. Revisa que sea el de este traspaso ('+t.nro+') y que no lo hayas editado después de pedirlo.', 7000); break; } const err = trAutorizar(t, 'codigo'); if (err){ toast(err, 7000); break; } render(); toast('Código correcto: traspaso autorizado. Ahora envíalo por WhatsApp a '+t.destino.nombre+'.', 7000); break; }
    case 'tra-leer': { const o = trLeerSolicitud($('#tra-pegar')?.value); if (!o){ toast('No encontré la solicitud. Pega el mensaje completo, incluida la línea #RTA:.', 6000); break; } trSolSt = o; render(); break; }
    case 'tra-limpiar': trSolSt = null; render(); break;
    case 'tr-rec-dif': trSt.recDif = id || null; render(); break;
    case 'tr-rec-ok': { const t = trLista().find(x=>x.id===id); if (!t) break; const rec = {}; document.querySelectorAll('[data-trrec]').forEach(i=>{ rec[i.dataset.trrec] = Number(i.value)||0; }); cerrarTraspaso(t,'recibido',rec); trSt.recDif = null; render(); toast(t.dif ? 'Recibido con '+plural(t.dif,'diferencia')+'. Lo que no llegó volvió a '+t.origen.nombre+'.' : 'Recepción confirmada completa.', 6000); break; }
    case 'tr-descartar': confirmar('Descartar traspaso en preparación', 'Se quitan los productos que habías elegido. No se movió ningún stock.', ()=>{ trSt.items = {}; render(); toast('Traspaso descartado.'); }, 'Descartar'); break;
    case 'tr-pdf': case 'tr-pdf-bajar': { const t = trLista().find(x=>x.id===id); if (t) await compartirTrPdf(t, a==='tr-pdf-bajar'); break; }
    case 'tr-entregado': { const t = trLista().find(x=>x.id===id); if (t && t.estado==='enviado' && !t.destinoId){ t.estado='recibido'; t.fin={fecha:new Date().toISOString(), por:DB.actual}; guardar(); render(); toast('Traspaso marcado como recibido.'); } break; }
    case 'tr-editar': { const t = trLista().find(x=>x.id===id); if (!trEditable(t)) break;
      confirmar((t.estado==='recibido'?'Corregir traspaso ':'Editar traspaso ')+t.nro, t.estado==='recibido' ? 'Este traspaso ya fue recibido. Al guardar se corrige el stock de '+t.origen.nombre+' y de '+t.destino.nombre+'. Avísale a '+t.destino.nombre+' si tiene su propia copia en otro teléfono.' : 'Si ya enviaste el mensaje por WhatsApp, al guardar tendrás que enviarlo de nuevo y avisarle al otro vendedor que use el nuevo. Si él ya lo confirmó en su teléfono, este cambio no se actualiza allá.',
        ()=>{ trSt = {tab:'nuevo', destino:t.destinoId || '__ext', ext:t.destinoId?undefined:{nombre:t.destino.nombre, ruta:t.destino.ruta||'', rut:t.destino.rut||''}, q:'', items:Object.fromEntries(t.items.map(x=>[x.sku,{cant:x.uds}])), nota:t.nota||'', motivo:t.motivo||TR_MOTIVOS[0], ultimo:null, editId:t.id}; render(); window.scrollTo(0,0); }, 'Editar'); break; }
    case 'tr-pick': { const k = el.dataset.k, id = el.dataset.id;
      if (k==='o'){ if (!trAdmOri()) break; trSt.origen = id; trSt.items = {}; if (trSt.destino===id) trSt.destino=''; trSt.qo = null; trSt.qd = null; }
      else { trSt.destino = id; trSt.qd = null; if (id==='__ext') trSt.ext = trSt.ext||{}; }
      render(); break; }
    case 'tr-inv': { const d = trSt.destino; if (!trAdmOri() || !d || d==='__ext' || d==='__self') { toast('Elige primero un destino de la lista.'); break; } const o = trOri(); trSt.origen = d; trSt.destino = o; trSt.items = {}; trSt.qo = null; trSt.qd = null; render(); toast('Origen y destino invertidos.'); break; }
    case 'tr-ed-cancel': trSt = {tab:'historial', destino:'', q:'', items:{}, nota:'', motivo:TR_MOTIVOS[0], ultimo:null}; render(); toast('Edición cancelada. No se cambió nada.'); break;
    case 'tr-recibir': { const t = trLista().find(x=>x.id===id); if (t){ cerrarTraspaso(t,'recibido'); render(); toast('Recepción confirmada: el stock ya está en el camión de '+(vend(t.destinoId)?.nombre||'quien recibe')+'.', 5000); } break; }
    case 'tr-rechazar': { const t = trLista().find(x=>x.id===id); if (t){ cerrarTraspaso(t,'rechazado'); render(); toast('Traspaso rechazado. El stock vuelve a quien lo envió.', 5000); } break; }
    case 'tr-anular': { const t = trLista().find(x=>x.id===id); if (t) confirmar('Anular traspaso '+t.nro, 'El stock vuelve al camión de quien lo envió. Si ya se envió por WhatsApp, avísale al otro vendedor que no lo reciba.', ()=>{ cerrarTraspaso(t,'anulado'); render(); toast('Traspaso anulado.'); }, 'Anular'); break; }
    case 'tr-pegar': { const r = recibirPegado($('#tr-pegar')?.value); if (r.error){ toast(r.error, 8000); break; } trSt.tab = 'historial'; trSt.ultimo = r.ok.id; render(); toast('Traspaso '+r.ok.nro+' recibido: '+plural(r.ok.items.length,'producto')+' sumados a tu camión'+(r.no?.length?' · no encontrados: '+r.no.join(', '):'')+'.', 7000); break; }
    case 'cob-tramo': cobTramo = cobTramo===el.dataset.v ? '' : el.dataset.v; render(); break;
    case 'sug-todo': { let ok = 0; const no = []; pedidoSugerido(carro.clienteId).filter(x=>!carro.items[x.sku]?.cant).forEach(x=>{ agregarSugerido(x.sku, x.cant, x.modo) ? ok++ : no.push(x.desc); }); persistirBorrador(); render(); toast(ok ? plural(ok,'producto')+' del pedido sugerido agregado'+(ok>1?'s':'')+(no.length?' · sin stock: '+no.slice(0,3).join(', ')+(no.length>3?'…':''):'')+'. Revisa las cantidades.' : 'Ningún producto sugerido tiene stock.', 6000); break; }
    case 'repetir-ult': { const u = historialCliente(carro.clienteId)[0]; if (!u) break; let ok = 0, no = 0; u.items.forEach(l=>{ agregarSugerido(l.sku, l.cant, l.modo) ? ok++ : no++; }); persistirBorrador(); render(); toast(ok ? plural(ok,'producto')+' agregado'+(ok>1?'s':'')+' del último pedido'+(no?' · '+no+' sin stock o sin precio':'')+'.' : 'Ningún producto del último pedido tiene stock.', 5000); break; }
    case 'sug-tab': sugTab = el.dataset.k; render(); break;
    case 'sug-add': { const ok = agregarSugerido(el.dataset.sku, Number(el.dataset.c)||1, el.dataset.m||'display'); persistirBorrador(); render(); if (!ok) toast('Sin stock suficiente para ese producto.'); break; }
    case 'imp-otro': DB.impresora.protocolo = DB.impresora.protocolo==='cpcl' ? 'escpos' : 'cpcl'; guardar(); await imprimir(id); break;
    case 'doc-imprimir-sis': imprimirSistema(id); break;
    case 'imp-conectar': case 'imp-bt-test': $('#panel').hidden = true; await impProbar(); break;
    case 'imp-diag': await impDiagnosticar(); { const m = document.querySelector('.impd-mini'); if (m) m.innerHTML = impDiagHtml(); else render(); } break;
    case 'imp-diag-doc': await impDiagnosticar(); { const p0 = DB.pedidos.find(x=>x.id===docSel); if (p0) impAlternativas(p0, 'Cómo imprimir desde este teléfono:', 'Impresora en este teléfono'); } break;
    case 'imp-via': DB.impresora.via = el.dataset.v; guardar(); break;
    case 'imp-via-sis': DB.impresora.via = 'sistema'; guardar(); $('#panel').hidden = true; imprimirSistema(id); break;
    case 'imp-reint': $('#panel').hidden = true; await imprimir(id, {sinReconectar:true}); break;
    case 'imp-prueba': await imprimir(DB.pedidos.slice().sort((a,b)=>b.fecha.localeCompare(a.fecha))[0].id); break;
    case 'salir': confirmar('Cerrar sesión','Para volver a entrar necesitarás tu usuario y contraseña.',()=>{ SES=null; guardarSes(); carro=null; render(); },'Cerrar sesión'); break;
    case 'borrar-ejemplo':
      confirmar('Borrar datos de ejemplo','Se eliminan productos, clientes, vendedores, pedidos y registros de ejemplo. Lo que hayas agregado tú también se borra.',()=>{DB=migrar({rutas:['C88','C89','C90'],ck:{config:DB.ck.config,historial:[],cola:[]}});SES=null;guardarSes();guardar();carro=null;imp=null;render();toast('Datos de ejemplo borrados. Crea el administrador.');},'Borrar');
      break;
    case 'marcar-pagado': { const p = DB.pedidos.find(x=>x.id===id); if (p){ if (p.pagado){ fpYaPagada(p); break; } p.pagado=true; if (!p.cobro) p.cobro = {fecha:new Date().toISOString(), pago:'manual', numero:'', vendedorId:DB.actual, manual:true}; guardar(); render(); fpAviso([p], 'Marcada como pagada a mano.'); } break; }
    case 'exportar': exportarPedidos(); break;
    case 'plantilla': descargarPlantilla(el.dataset.k); break;
    case 'exp-prod': exportarProductos(); break;
    /* jornada */
    case 'abrir-jornada': { if (ckBloquea()){ confirmar('Ruta bloqueada', msgCk(), ()=>irA('checklist'), 'Ir al check list', 'Cerrar'); break; }
      el.disabled=true; el.textContent='Buscando ubicación…'; const g = await conLimite(gps(), 12000); if (jornadaAbierta()) break; DB.jornadas.push({id:uid(),vendedorId:DB.actual,inicio:new Date().toISOString(),gpsIni:g}); guardar(); render(); toast('Jornada abierta'+(g?'':' (sin GPS)')+'.'); break; }
    case 'cerrar-jornada': confirmar('Cerrar jornada','Se registra la hora de término de tu día.', async ()=>{ const g = await gps(); const j = jornadaAbierta(); if (j){ j.fin=new Date().toISOString(); j.gpsFin=g; guardar(); render(); toast('Jornada cerrada.'); } },'Cerrar jornada'); break;
    /* clientes */
    case 'cob-ir': diaSel = 'mes'; break;
    case 'cob-mes': cobMesSel = cobMesMover(cobMesActual(), Number(el.dataset.d)); render(); break;
    case 'cob-filtro': cobFiltro = el.dataset.v; render(); break;
    case 'cob-toggle': { const c = cli(id); if (!c) break; const k = cobMesActual(), e = cobEstado(c,k); DB.cobMes = DB.cobMes || {}; const m = DB.cobMes[k] = DB.cobMes[k] || {};
      const nuevo = !e.marcado; if (nuevo===e.auto) delete m[c.id]; else m[c.id] = {v:nuevo, t:new Date().toISOString()}; if (!Object.keys(m).length) delete DB.cobMes[k];
      guardar(); render(); break; }
    case 'dia': diaSel = ['todos','riesgo','mes'].includes(el.dataset.d) ? el.dataset.d : Number(el.dataset.d); motivoPara=null; ordenMode=false; render(); break;
    case 'ver-riesgo': diaSel = 'riesgo'; break;
    case 'ord-modo': ordenMode = !ordenMode; render(); break;
    case 'ord-mv': { const u = yo(), ruta = (todasRutas && esAdmin()) || !u?.ruta ? null : u.ruta; const L = ordenarVisita(clientesDelDia(diaSel, ruta).concat(clientesFueraDia(diaSel, ruta)), ruta, diaSel).map(c=>c.id); const i = L.indexOf(id), j = i + Number(el.dataset.d); if (i<0 || j<0 || j>=L.length) break; [L[i], L[j]] = [L[j], L[i]]; (DB.orden ||= {})[claveOrden(ruta, diaSel)] = L; guardar(); movLista('.cl-list > .cli', render); break; }
    case 'ord-cerca': { const u = yo(), ruta = (todasRutas && esAdmin()) || !u?.ruta ? null : u.ruta; const L = ordenarVisita(clientesDelDia(diaSel, ruta).concat(clientesFueraDia(diaSel, ruta)), ruta, diaSel); if (!L.some(c=>c.geo)){ toast('Ningún cliente de este día tiene ubicación guardada. Guárdala desde el menú ⋯ de cada cliente estando en el local.', 6000); break; } el.disabled = true; el.textContent = 'Buscando tu ubicación…'; const g = await gps(); const r = ordenCercania(L, g); (DB.orden ||= {})[claveOrden(ruta, diaSel)] = r.lista.map(c=>c.id); guardar(); movLista('.cl-list > .cli', render); toast('Orden por cercanía'+(g?' desde donde estás':' (sin GPS: desde el primer cliente)')+'. '+plural(r.con,'cliente')+' con ubicación'+(r.sin?'; '+r.sin+' sin ubicación quedaron al final':'')+'.', 6000); break; }
    case 'cli-geo': { const c = cli(id); if (!c) break; toast('Buscando ubicación… (puede tardar hasta 30 segundos)', 30000); const g = await gps(); if (!g){ toast(gpsMsg(), 9000); break; } c.geo = {lat:g.lat, lng:g.lng, acc:g.acc, fecha:new Date().toISOString()}; guardar(); render(); toast('Ubicación de '+c.nombre+' guardada'+(g.acc>100?' (precisión baja: ±'+g.acc+' m, intenta de nuevo al aire libre)':' (±'+g.acc+' m)')+'.', 5000); break; }
    case 'rutas-cli': todasRutas = el.dataset.v==='1'; render(); break;
    case 'vender': {
      const prev = carro; if (carroConItems(prev) && prev.clienteId && prev.clienteId!==id) BORR[prev.clienteId] = copiaBorr(prev);
      const sigue = prev && !prev.editId && prev.clienteId===id && carroConItems(prev);
      if (sigue) { /* retoma el que tenía */ } else if (BORR[id]) carro = BORR[id]; else { carro = carroVacio(); carro.clienteId = id; }
      pdPrecio = null; carro.paso = 2; if (carroConItems(carro)) toast('Retomé el pedido que tenías a medias con este cliente.'); else if (encDeCliente(id).length) toast('📦 Este cliente tiene un encargo por WhatsApp: entrégalo y factúralo.', 6000);
      if (qrPedPend){ const tx = qrPedPend; qrPedPend = null; const r = importarPedidoCatalogo(tx, 'elegido en la lista'); if (!r.error){ carro.distancia = true; toast(plural(r.ok,'producto cargado','productos cargados')+' desde el QR.'); } }
      persistirBorrador(); if (el.dataset.cerrar) $('#panel').hidden = true; irA('pedido'); break; }
    case 'retomar-ped': carro = BORR[id]; carro.soloPed = carroItems().length>0; carro.q = ''; pdPrecio = null; irPaso(2); break;
    case 'ped-mas': carro.lim = (carro.lim||150)+150; { const y = window.scrollY; render(); window.scrollTo(0,y); } break;
    case 'ped-vista': carro.soloPed = el.dataset.k==='ped'; carro.q = ''; render(); { const b = $('#buscar'); if (b && !carro.soloPed) b.focus(); } break;
    case 'ped-dist': carro.distancia = !!el.dataset.k; if (!carro.distancia){ delete carro.fVenta; carro.encargo = false; } persistirBorrador(); render(); break;
    case 'ped-fv': carro.fVenta = el.dataset.k; persistirBorrador(); render(); break;
    case 'ped-fecha-ir': { const p = DB.pedidos.find(x=>x.id===id), v = $('#pf-'+id)?.value; if (!p || !v) break; if (v>hoy()){ toast('No puede ser una fecha futura.'); break; } moverFechaVenta(p, v); guardar(); render(); toast('Venta movida al '+fechaDMA(v)+'.'); break; }
    case 'cat-toggle': carro.catOpen = !carro.catOpen; render(); if (carro.catOpen) setTimeout(()=>$('#cat-pegar')?.focus(), 50); break;
    case 'ent-imprimir': { const p = DB.pedidos.find(x=>x.id===id); if (p && p.ent) await imprimirLista(ticketEntrega(p), 'Pedido de entrega enviado a la impresora.'); break; }
    case 'pk-imprimir': await imprimirPicking(id || null); break;
    case 'pk-marca': { const l = carroItems().find(x=>x.sku===el.dataset.sku); if (!l) break; carro.pick ||= {};
      if (pickOk(l) && !pickPend(l)) delete carro.pick[l.sku]; else { carro.pick[l.sku] = pickClave(l); if (carro.pendEnt) delete carro.pendEnt[l.sku]; }
      persistirBorrador();
      if (navigator.vibrate) try{ navigator.vibrate(15); }catch(e){}
      render(); break; }
    case 'pk-quitar': { const n = quitarNoMarcados(); render(); toast(plural(n,'producto quitado','productos quitados')+' del pedido'+(carro.clienteId&&!carro.editId&&DB.vpAuto!==false?' y anotados como venta perdida.':'.')); break; }
    case 'pk-falta': carro.pickEd = el.dataset.sku || null; render(); break;
    case 'pk-menos-ok': { const sku = el.dataset.sku, l = carroItems().find(x=>x.sku===sku); carro.pickEd = null; if (l){ (carro.pick ||= {})[sku] = pickClave(l); if (carro.pendEnt) delete carro.pendEnt[sku]; } persistirBorrador(); render(); break; }
    case 'pk-nohay': { const sku = el.dataset.sku; if (carro.pick) delete carro.pick[sku]; if (carro.pendEnt) delete carro.pendEnt[sku]; carro.pickNo = true; persistirBorrador(); render(); break; }
    case 'pk-ver': carro.pkVer = el.dataset.k; render(); break;
    case 'rep-orden': repOrden = el.dataset.k; render(); break;
    case 'cat-modo': if (catSt){ catSt.modo = el.dataset.v; if (catSt.modo==='ofertas' && !catSt.agFijo){ catSt.ocultarAg = true; catSt.agFijo = true; } const MD = catDefaults().mensaje, MO = 'Aprovecha estas ofertas por tiempo limitado. Elige tus productos y envíame el pedido por WhatsApp; te lo confirmo a la brevedad.'; if (catSt.modo==='ofertas' && catSt.mensaje===MD) catSt.mensaje = MO; else if (catSt.modo!=='ofertas' && catSt.mensaje===MO) catSt.mensaje = MD; render(); } break;
    case 'cat-oftipo': if (catSt){ const k = el.dataset.v; if (catSt.ofTipos[k]) delete catSt.ofTipos[k]; else catSt.ofTipos[k] = 1; render(); } break;
    case 'cat-ofx': if (catSt){ if (catSt.ofExcl[id]) delete catSt.ofExcl[id]; else catSt.ofExcl[id] = 1; const y = window.scrollY; render(); window.scrollTo(0,y); } break;
    case 'cat-ofx-todos': if (catSt){ if (el.dataset.v==='1') catSt.ofExcl = {}; else DB.productos.forEach(p=>{ if (ofertaInfo(p, catSt.clienteId).tipos.length) catSt.ofExcl[p.sku] = 1; }); render(); } break;
    case 'cat-oft-s': if (catSt){ catSt.ofTitulo = el.dataset.v; render(); } break;
    case 'cat-oft-venc': if (catSt){ catSt.vence = el.dataset.v; render(); toast('Vigencia del catálogo ajustada al '+fechaDMA(el.dataset.v)+'.'); } break;
    case 'lg-avisar': { const g = llegoGrupos().find(x=>x.c.id===id); if (!g) break; const ahora = new Date().toISOString(); g.L.forEach(x=>{ x.r.avisado = ahora; }); guardar(); setTimeout(render, 400); break; }
    case 'lg-pedido': { const g = llegoGrupos().find(x=>x.c.id===id); if (!g) break; const prev = carro; if (prev && carroConItems(prev) && prev.clienteId && prev.clienteId!==id) BORR[prev.clienteId] = copiaBorr(prev);
      carro = BORR[id] || Object.assign(carroVacio(), {clienteId:id}); let n = 0;
      g.L.forEach(x=>{ const pp = x.p, env = ventaDe(pp)!=='unidad' && pp.disp>1, q = env ? Math.max(1, Math.round(x.uds/pp.disp)) : x.uds, st = stkVenta(pp.sku).fisico, maxQ = env ? Math.floor(st/pp.disp) : st; const cant = Math.max(0, Math.min(q, maxQ)); if (cant){ carro.items[pp.sku] = {cant, modo:env?'display':'unidad'}; n++; } x.r.avisado ||= new Date().toISOString(); });
      carro.paso = 2; guardar(); persistirBorrador(); irA('pedido'); toast(plural(n,'producto cargado','productos cargados')+' en el pedido de '+g.c.nombre+'. Ajusta y confirma.', 5000); break; }
    case 'lg-descartar': { const g = llegoGrupos().find(x=>x.c.id===id); if (!g) break; g.L.forEach(x=>{ x.r.descartado = new Date().toISOString(); }); guardar(); render(); toast('Listo, no se mostrará más.'); break; }
    case 'rep-gps': { toast('Buscando tu ubicación…'); const g = await gps(); if (g){ repDesde = {lat:g.lat, lng:g.lng, t:Date.now()}; render(); toast('Ruta ordenada desde donde estás.'); } else toast(gpsMsg(), 7000); break; }
    case 'nav-volver': irA(navPila.at(-1) || 'inicio'); break;
    case 'rep-abrir': repAbierta = repAbierta===id ? null : id; render(); break;
    case 'rep-entregar': { const R = repParadas().find(x=>x.c.id===id); if (!R) break; const ahora = new Date().toISOString();
      { const er = R.peds.map(pteEntregarTodo).find(Boolean); if (er){ toast(er, 8000); render(); break; } }
      R.peds.forEach(p=>{ p.entrega = {estado:'entregado', fecha:ahora, por:DB.actual}; }); guardar(); repAbierta = null; render(); toast('✓ '+R.c.nombre+': entregado '+plural(R.peds.length,'pedido')+(R.cobrar?'. Recuerda cobrar '+clp(R.cobrar)+'.':'.'), 6000); break; }
    case 'rep-copiar': { try { await navigator.clipboard.writeText(textoReparto()); toast('Hoja de reparto copiada.'); } catch(_){ toast('No se pudo copiar.'); } break; }
    case 'conf-marcar': { const p = DB.pedidos.find(x=>x.id===id); if (!p) break; p.confirmado = {fecha:new Date().toISOString(), por:DB.actual, via:el.dataset.via||'wa'}; guardar(); setTimeout(render, 400); if (el.dataset.via==='copia'){ const tx = textoConfirma(p); try { await navigator.clipboard.writeText(tx); toast('Confirmación copiada. Pégala en el chat del cliente.'); } catch(_){ toast('No se pudo copiar.'); } } break; }
    case 'conf-quitar': { const p = DB.pedidos.find(x=>x.id===id); if (p){ delete p.confirmado; guardar(); render(); } break; }
    case 'doc-conf': { docConf = !docConf; render(); break; }
    case 'pk-todos': { carro.pick ||= {}; carroItems().forEach(l=>{ if (!pickPend(l)) carro.pick[l.sku] = pickClave(l); }); if (navigator.vibrate) try{ navigator.vibrate(20); }catch(e){} persistirBorrador(); render(); toast('Todo marcado como separado.'); break; }
    case 'pk-pend': { const sku = el.dataset.sku; carro.pendEnt ||= {}; if (carro.pendEnt[sku]) delete carro.pendEnt[sku]; else { carro.pendEnt[sku] = true; if (carro.pick) delete carro.pick[sku]; }
      persistirBorrador(); render(); toast(carro.pendEnt[sku] ? 'Queda pendiente de entrega. No cuenta como venta perdida.' : 'Ya no queda pendiente.'); break; }
    case 'pk-mas': case 'pk-menos': { const p = prod(el.dataset.sku), it = carro.items[el.dataset.sku]; if (!p || !it) break;
      if (a==='pk-mas'){ const av = avisoStock(p, it.cant+1, it.modo); if (av){ toast(av); break; } }
      const antes = it.cant; it.cant = Math.max(0, it.cant + (a==='pk-mas'?1:-1));
      if (carro.clienteId && !carro.editId && DB.vpAuto!==false && antes!==it.cant){ const pk = (carro.pkFalta ||= {}); const u = unidadesItem(1, it.modo, p.disp);
        if (a==='pk-menos'){ pk[p.sku] = (pk[p.sku]||0) + u; anotarPerdida(p.sku, it.modo, 'picking', 0, null, u); }
        else if (pk[p.sku]>0){ pk[p.sku] -= u; anotarPerdida(p.sku, it.modo, 'picking', 0, null, -u); } }
      if (carro.pick) delete carro.pick[p.sku];
      if (!it.cant){ carro.pickEd = null; toast('«'+p.desc+'» quedó fuera del pedido'+(carro.clienteId&&!carro.editId&&DB.vpAuto!==false?' y anotado como venta perdida.':'.')); if (!carroItems().length){ carro.paso = 2; } }
      render(); break; }
    case 'bono-ver': { bonoVid = id || null; bonoMes = mesClave(new Date()); break; }
    case 'bono-mes': bonoMes = el.dataset.k; render(); break;
    case 'bono-modo': { const k = bonoVidAct()+'|'+bonoMes; ((DB.bonoAj ||= {})[k] ||= {}).modo = el.dataset.k; guardar(); render(); break; }
    case 'bono-auto': { const k = bonoVidAct()+'|'+bonoMes, o = (DB.bonoAj||{})[k]; if (o) delete o[el.dataset.k]; guardar(); render(); break; }
    case 'bono-fer': { const L = ($('#bono-fer').value||'').split(/[,;\s]+/).map(x=>{ const m = x.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/); return m ? m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0') : null; }).filter(Boolean); DB.feriadosExtra = [...new Set(L)].sort(); guardar(); render(); toast('Feriados guardados: '+plural(L.length,'día')+'.'); break; }
    case 'ir-mes': $('#mi-mes')?.scrollIntoView({behavior:'smooth', block:'start'}); break;
    case 'cli-det': if (cliDet.has(id)) cliDet.delete(id); else cliDet.add(id); render(); break;
    case 'fchip': setFiltroCat(el.dataset.pre, el.dataset.t, el.dataset.v); break;
    case 'paso-atras': irPaso(Math.max(1, carro.paso-1)); break;
    case 'ayuda-ctx': { const v = vistaActual(); abrirAyuda(v==='ayuda' ? '' : (AY_DE_VISTA[v]||'')); break; }
    case 'ay-ir': ayQ = ''; ayAbrir = el.dataset.k; render(); { const d = document.getElementById('ay-'+el.dataset.k); if (d){ d.open = true; d.scrollIntoView({block:'start', behavior:'smooth'}); } } break;
    case 'nocompra': motivoPara = motivoPara===id ? null : id; render(); break;
    case 'motivo': { const deb = el.dataset.m==='Debe factura' ? deudaCliente(id) : 0;
      visitasHoy()[id] = {estado:'nocompra',motivo:el.dataset.m,hora:new Date().toISOString(), ...(deb>0?{debe:deb}:{})}; motivoPara=null; guardar(); render(); evento('n', id); pteAvisoVisita(id);
      toast('Visita registrada: '+el.dataset.m+(deb>0?' ('+clp(deb)+' pendiente)':'')+'.'); break; }
    case 'deshacer-visita': delete visitasHoy()[id]; guardar(); render(); break;
    case 'cli-menu': menuCli = menuCli===id ? null : id; render(); { const b=document.querySelector('.cmenu [role=menuitem]'); if (b) b.focus(); } break;
    case 'ir-form-cli': { const d = $('#cli-addf'); if (d) d.open = true; } $('#form-cli')?.scrollIntoView({behavior:'smooth'}); $('#c-nombre')?.focus({preventScroll:true}); break;
    case 'limpiar-q': qCli=''; render(); break;
    case 'foto-ver': verFoto(el.dataset.sku); break;
    case 'fp-descartar': fpSt.pend.splice(Number(el.dataset.i),1); render(); break;
    case 'fp-aviso-ok': DB.fotosAviso = false; guardar(); render(); break;
    case 'fp-elegir': $('#fp-archivos').click(); break;
    case 'fp-carpeta': $('#fp-carpeta').click(); break;
    case 'fp-ok': fpSt = null; render(); break;
    case 'fp-uno': $('#fp-uno').click(); break;
    case 'fp-quitar': await fpQuitar(el.dataset.sku); render(); toast('Foto quitada.'); break;
    case 'fp-todas-quitar': confirmar('Quitar todas las fotos', 'Se borran las '+Object.keys(FP).length+' fotos de este teléfono. Los productos no cambian.', async ()=>{ for (const k of Object.keys(FP)) await fpQuitar(k); fpSt = null; render(); toast('Fotos quitadas.'); }, 'Quitar todas'); break;
    case 'ficha-docs': document.getElementById('ficha-docs')?.scrollIntoView({behavior:'smooth', block:'start'}); break;
    case 'cta-hist-mas': ctaHistN += 15; { const y = window.scrollY; render(); window.scrollTo(0,y); } break;
    case 'trz-f': trzF = el.dataset.k; render(); break;
    case 'trz-cap': trzCap[el.dataset.k] = !trzCap[el.dataset.k]; try{ localStorage.setItem(KEY+'_trzcap', JSON.stringify(trzCap)); }catch(e){} render(); break;
    case 'cta-cli': ctaHistN = 15; menuCli = null; ctaCli = id; ctaForm = false; if (vistaActual()!=='clientes') irA('clientes'); else render(); setTimeout(()=>window.scrollTo(0,0), 0); break;
    case 'cta-volver': ctaCli = null; ctaForm = false; render(); break;
    case 'cta-abonar': cobroSt = {cliente:id, id:null, pago:'efectivo', numero:'', foto:null, recibido:'', monto:''}; renderCobro(); break;
    case 'cta-factura-nueva': ctaForm = !ctaForm; render(); break;
    case 'cta-factura-guardar': {
      const c = cli(id); const folio = $('#cf-folio').value.trim(), f = $('#cf-fecha').value, tot = parsePrecio($('#cf-monto').value), ab = parsePrecio($('#cf-abonado').value)||0;
      if (!folio){ toast('Escribe el N° de factura.'); break; } if (!f){ toast('Elige la fecha de la factura.'); break; }
      if (!(tot>0)){ toast('Escribe el monto total de la factura.'); break; } if (ab<0 || ab>=tot){ toast('Lo abonado debe ser menor al total. Si ya está pagada completa, no hace falta cargarla.'); break; }
      if (DB.pedidos.some(p=>!p.anulado && p.clienteId===id && p.dte?.folio===folio && p.anterior)){ toast('Ya cargaste la factura N° '+folio+' para este cliente.'); break; }
      const neto = Math.round(tot/1.19), fecha = new Date(f+'T12:00:00').toISOString();
      const p = {id:'p_ant_'+Date.now().toString(36), nro:0, clienteId:id, vendedorId:c.vendedorId||DB.actual, fecha, doc:'factura', pago:'credito', pagado:false, anterior:true, items:[], neto, iva:tot-neto, total:tot, dte:{folio}, creadoPor:DB.actual};
      if (ab>0) p.abonos = [{id:'ab_prev_'+Date.now().toString(36), fecha, monto:ab, pago:'efectivo', numero:'', fotoId:null, vendedorId:DB.actual, previo:true}];
      DB.pedidos.push(p); ctaForm = false; guardar(); render(); toast('Factura N° '+folio+' cargada como deuda: saldo '+clp(saldoPed(p))+'.'); break; }
    case 'precios-cli': menuCli = null; precCli = id; pcSolo = nEsp(cli(id))>0; render(); window.scrollTo(0,0); break;
    case 'pc-volver': precCli = null; render(); break;
    case 'pc-guardar': guardarPreciosCli(cli(id)); break;
    case 'editar-cli': editCli=id; render(); $('#form-cli')?.scrollIntoView({behavior:'smooth'}); break;
    case 'cancelar-cli': editCli=null; render(); break;
    case 'borrar-cli': { const c = cli(id); if (!c || !esAdmin()) break; menuCli = null; const nEnc = encDeCliente(id).length, deu = typeof deudaCliente==='function' ? deudaCliente(id) : 0; confirmar('Eliminar cliente', c.nombre+' se quitará de la lista. Sus pedidos y documentos anteriores se conservan.'+(deu>0?' Ojo: tiene deuda por '+clp(deu)+'.':'')+(nEnc?' Tiene '+plural(nEnc,'encargo')+' por WhatsApp pendiente'+(nEnc>1?'s':'')+': se anularán.':''), ()=>{ encDeCliente(id).forEach(e=>{ e.estado='anulado'; e.cierre={fecha:new Date().toISOString(), por:DB.actual, motivo:'cliente eliminado'}; }); DB.clientes = DB.clientes.filter(x=>x.id!==id); editCli=null; guardar(); render(); toast('Cliente eliminado.'); }, 'Eliminar'); break; }
    /* importación */
    case 'cancelar-imp': imp=null; render(); break;
    case 'leer-pegado': leerPegado(el.dataset.k); break;
    case 'filtro-imp': imp.soloErrores = el.dataset.v==='1'; render(); break;
    case 'importar': importar(); break;
    case 'of-auto-ver': soloOfertas = true; render(); setTimeout(()=>document.querySelector('.cat-tr')?.scrollIntoView({block:'center'}),50); break;
    case 'of-auto-quitar': confirmar('Quitar ofertas automáticas', 'Los productos quedan con el precio nuevo de la lista, sin marca de oferta ni precio anterior.', ()=>{ let n = 0; DB.productos.forEach(p=>{ if (p.ofertaAuto){ p.precio = p.oferta || p.precio; delete p.oferta; delete p.ofertaHasta; delete p.ofertaAuto; n++; } }); guardar(); render(); toast(plural(n,'oferta')+' quitada'+(n===1?'':'s')+'.'); }, 'Quitar'); break;
    /* pedido */
    case 'elegir-cliente': if (!carroConItems(carro) && BORR[id]) carro = BORR[id]; carro.clienteId=id; irPaso(2); break;
    case 'paso': irPaso(Number(el.dataset.n)); break;
    case 'pd-precio': pdPrecio = pdPrecio===el.dataset.sku ? null : el.dataset.sku; { const p = prod(el.dataset.sku); const row = el.closest('.prod'); if (p && row) row.outerHTML = filaProd(p); } setTimeout(()=>{ const i = $('#pp-in'); if (i){ i.focus({preventScroll:true}); i.select(); i.closest('.pe-box').scrollIntoView({block:'center', behavior:'smooth'}); } }, 0); break;
    case 'pp-cerrar': { const sku = pdPrecio; pdPrecio = null; const p = prod(sku), row = document.querySelector('.prod[data-sku="'+sku+'"]'); if (p && row) row.outerHTML = filaProd(p); break; }
    case 'pp-quitar': { const sku = el.dataset.sku; delete carro.manual[sku]; if (carro.precios && carro.precios[sku]?.manual) delete carro.precios[sku]; pdPrecio = null; const p = prod(sku), row = document.querySelector('.prod[data-sku="'+sku+'"]'); if (p && row) row.outerHTML = filaProd(p); refrescarCarro(); toast('Precio normal restaurado.'); break; }
    case 'pp-ok': {
      const sku = el.dataset.sku, p = prod(sku); const n = parsePrecio($('#pp-in').value);
      if (!(n>0)){ toast('Escribe un precio mayor que $0.'); $('#pp-in').focus(); break; }
      const alCliente = $('#pp-cli')?.checked;
      carro.manual ||= {};
      const normal = (()=>{ const m = carro.manual[sku]; delete carro.manual[sku]; const pr = precioLinea(p).precio; if (m) carro.manual[sku] = m; return pr; })();
      if (n===normal) delete carro.manual[sku]; else carro.manual[sku] = n;
      if (carro.precios && carro.precios[sku]) carro.precios[sku] = Object.assign({}, carro.precios[sku], {precio:n, manual: n!==carro.precios[sku].precio || carro.precios[sku].manual});
      pdPrecio = null;
      const pintar = ()=>{ const row = document.querySelector('.prod[data-sku="'+sku+'"]'); if (row) row.outerHTML = filaProd(p); refrescarCarro(); };
      if (alCliente){ const c = cli(carro.clienteId); const nuevo = Object.assign({}, c.precios||{}, {[sku]:n}); delete carro.manual[sku]; aplicarMapaCli(c, nuevo, [sku], pintar); }
      else { pintar(); toast('Precio aplicado solo a este pedido: '+clp(n)+' c/u.'); }
      break; }
    case 'mas': case 'menos': {
      const p = prod(el.dataset.sku); const it = carro.items[p.sku] || (carro.items[p.sku]={cant:0,modo:modoIni(p)});
      if (a==='mas' && !p.precio){ toast('«'+p.desc+'» no tiene precio de venta. Complétalo en Productos.'); break; }
      if (a==='mas'){ const av = avisoStock(p, it.cant+1, it.modo); if (av){ const auto = carro.clienteId && !carro.editId && DB.vpAuto!==false; if (auto){ const ni = ((carro.intentos ||= {})[p.sku] = (carro.intentos[p.sku]||0) + 1); anotarPerdida(p.sku, it.modo, 'intento', unidadesItem(it.cant+ni, it.modo, p.disp) - Math.max(0, stkVenta(p.sku).fisico)); } toast(av+(auto?' Quedó anotado como venta perdida.':''), 5000); el.closest('.prod').outerHTML = filaProd(p); break; } }
      it.cant = Math.max(0, it.cant + (a==='mas'?1:-1)); el.closest('.prod').outerHTML = filaProd(p); refrescarCarro(); break; }
    case 'modo': { const p = prod(el.dataset.sku); const it = carro.items[p.sku] || (carro.items[p.sku]={cant:0,modo:modoIni(p)}); it.modo = el.dataset.m;
      if (it.cant && avisoStock(p, it.cant, it.modo)){ const s = stkVenta(p.sku); const max = Math.floor(Math.max(0,s.fisico)/unidadesItem(1,it.modo,p.disp)); toast(avisoStock(p, it.cant, it.modo)+(max?' Se ajustó a '+max+'.':'')); it.cant = max; }
      el.closest('.prod').outerHTML = filaProd(p); refrescarCarro(); break; }
    case 'pago': { const st = estadoPago(el.dataset.ctx); st.pago = el.dataset.k; if (el.dataset.ctx==='cb') renderCobro(); else render(); break; }
    case 'quitar-foto': { const st = estadoPago(el.dataset.ctx); st.foto = null; if (el.dataset.ctx==='cb') renderCobro(); else render(); break; }
    case 'cobrar': { const pc = DB.pedidos.find(x=>x.id===id); if (pc && (pc.pagado || saldoPed(pc)<=0)){ fpYaPagada(pc); break; } cobroSt = {id, pago:'efectivo', numero:'', foto:null, recibido:'', monto:''}; renderCobro(); break; }
    case 'fp-wa-pdf': await fpEnviarPdf(fpDeIds(id)); break;
    case 'fp-wa': { const pw = DB.pedidos.find(x=>x.id===id); if (pw) window.open(fpUrlWa([pw]), '_blank', 'noopener'); break; }
    case 'fp-ver': $('#panel').hidden = true; cobroSt = null; docSel = id; docVolver = vistaActual(); docAbrir = true; irA('documentos'); window.scrollTo(0,0); break;
    case 'fp-visto': fpMarcarVisto(); render(); toast('Listo. Te avisaremos de las próximas facturas pagadas.'); break;
    case 'doc-pag': docPag = !docPag; render(); break;
    case 'doc-pagadas': docPag = true; docSel = null; docRango = '7'; break;
    case 'panel-cerrar': if (camSt) camCerrar(); $('#panel').hidden = true; cobroSt = null; trcSt = null; break;
    case 'cb-parte': { const p = cobroObj(cobroSt); const sal = saldoPed(p); cobroSt.monto = el.dataset.k==='1' ? '' : String(Math.round(sal*Number(el.dataset.k))); renderCobro(); break; }
    case 'confirmar-cobro': {
      if (cobroSt.cliente){
        const p = cobroObj(cobroSt); const r = resumenCobro(p, cobroSt); if (!r.ok){ toast(r.txt); return; }
        const m = montoCobro(p, cobroSt); const err = validarPago(cobroSt, m, null); if (err){ toast(err); return; }
        const conComp = MEDIOS_COMP.includes(cobroSt.pago); const lote = 'ab_'+Date.now().toString(36); const fotoId = conComp ? 'c_'+lote : null;
        if (fotoId) await FOTOS.put(fotoId, cobroSt.foto);
        const fecha = new Date().toISOString(), num = conComp ? String(cobroSt.numero).trim() : '';
        let resto = m, n = 0, k = 0; const pagadas = [];
        DB.pedidos.filter(q=>vigente(q)&&q.clienteId===cobroSt.cliente&&!q.pagado).sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(q=>{
          if (resto<=0) return; const sal = saldoPed(q), t = Math.min(resto, sal); resto -= t; n++;
          (q.abonos ||= []).push(Object.assign({id:lote+'_'+(k++), lote, fecha, monto:t, pago:cobroSt.pago, numero:num, fotoId, vendedorId:DB.actual}, pagDatos(cobroSt)));
          if (t>=sal){ q.pagado = true; q.cobro = Object.assign({fecha, pago:cobroSt.pago, numero:num, fotoId, vendedorId:DB.actual, porAbonos:true}, pagDatos(cobroSt)); pagadas.push(q); }
        });
        const cid = cobroSt.cliente, rest = deudaCliente(cid); guardar(); $('#panel').hidden = true; cobroSt = null; render();
        if (pagadas.length){ fpAviso(pagadas, 'Abono de '+clp(m)+' aplicado a '+plural(n,'factura')+'.'+(n>pagadas.length?' Una quedó con abono parcial.':'')); break; }
        toast('Abono de '+clp(m)+' aplicado a '+plural(n,'factura')+'.'+(rest?' Deuda restante: '+clp(rest)+'.':' El cliente quedó al día.')); break; }
      const p = cobroObj(cobroSt); const r = resumenCobro(p, cobroSt); if (!r.ok){ toast(r.txt); return; }
      const m = montoCobro(p, cobroSt), sal = saldoPed(p);
      const err = validarPago(cobroSt, m, p.id); if (err){ toast(err); return; }
      const conComp = MEDIOS_COMP.includes(cobroSt.pago); const aid = 'ab_'+Date.now().toString(36); const fotoId = conComp ? 'c_'+p.id+'_'+aid : null;
      if (fotoId) await FOTOS.put(fotoId, cobroSt.foto);
      const ab = {id:aid, fecha:new Date().toISOString(), monto:m, pago:cobroSt.pago, numero: conComp ? String(cobroSt.numero).trim() : '', fotoId, vendedorId:DB.actual, ...pagDatos(cobroSt)};
      const completo = m>=sal;
      if (!completo || (p.abonos&&p.abonos.length)){ (p.abonos ||= []).push(ab); }
      if (completo){
        p.pagado = true;
        if (p.abonos?.length) p.cobro = {fecha:ab.fecha, pago:ab.pago, numero:ab.numero, rut:ab.rut, banco:ab.banco, fotoId:ab.fotoId, vendedorId:ab.vendedorId, porAbonos:true};
        else p.cobro = {fecha:ab.fecha, pago:ab.pago, numero:ab.numero, rut:ab.rut, banco:ab.banco, fotoId, vendedorId:ab.vendedorId};
      }
      const medio = MEDIOS[cobroSt.pago]; guardar(); $('#panel').hidden = true; cobroSt = null; render(); evento('c', p.clienteId);
      if (completo && fpEsEvento(p)){ fpAviso([p]); break; }
      toast(completo ? (p.abonos?.length ? 'Último abono registrado: '+clp(m)+'. Pedido pagado completo.' : 'Cobro registrado: '+clp(m)+' con '+medio.toLowerCase()+'.') : 'Abono registrado: '+clp(m)+' con '+medio.toLowerCase()+'. Saldo: '+clp(sal-m)+'.'); break; }
    case 'ver-comp': { const f = el.dataset.f ? await FOTOS.get(el.dataset.f) : el.querySelector('img')?.src; let i = {}; try{ i = JSON.parse(el.dataset.i||'{}'); }catch(e){} abrirVisor(f, el.dataset.t||i.titulo||'Comprobante', i); break; }
    case 'cv': cvAccion(el.dataset.k); break;
    case 'doc': carro.doc=el.dataset.k; render(); break;
    case 'entrega-sel': carro.entrega=el.dataset.k; if (carro.entrega==='entregado') carro.entregaFecha=''; persistirBorrador(); render(); break;
    case 'ped-editar': {
      const p = DB.pedidos.find(x=>x.id===id); const ok = puedeEditar(p); if (ok!==true){ toast(ok); break; }
      carro = {paso:2, editId:p.id, clienteId:p.clienteId, q:'', pago:p.pago, doc:p.doc, entrega:entregaDe(p).estado, entregaFecha:entregaDe(p).prometida||'',
        items:Object.fromEntries(p.items.map(l=>[l.sku,{cant:l.cant,modo:l.modo}])), soloPed:true, orig:Object.fromEntries(p.items.map(l=>[l.sku,{cant:l.cant,modo:l.modo}])),
        precios:Object.fromEntries(p.items.map(l=>[l.sku,{desc:l.desc,disp:l.disp,precio:l.precio,precioLista:l.precioLista,especial:l.especial,manual:l.manual}])), manual:{},
        recibido: p.pagoInfo?.recibido!=null ? String(p.pagoInfo.recibido) : '', numero: p.pagoInfo?.numero||'', rut: p.pagoInfo?.rut, banco: p.pagoInfo?.banco||'', foto:null};
      if (p.pagoInfo?.fotoId) FOTOS.get(p.pagoInfo.fotoId).then(f=>{ if (carro && carro.editId===p.id && !carro.foto) carro.foto = f; }).catch(()=>{});
      docSel = null; irA('pedido'); window.scrollTo(0,0); break; }
    case 'entrega-marcar': { const p = DB.pedidos.find(x=>x.id===id); if (!p) break; { const er = pteEntregarTodo(p); if (er){ toast(er, 8000); render(); break; } } p.entrega = {estado:'entregado', fecha:new Date().toISOString(), por:DB.actual}; guardar(); render(); toast('Pedido marcado como entregado.'); break; }
    case 'ent-linea': { const p = DB.pedidos.find(x=>x.id===id), sku = el.dataset.sku; if (!p) break;
      if (pteU(p, sku)){ const er = pteEntregar(p, sku); render(); toast(er || 'Entregadas las unidades que faltaban.', er?8000:4000); break; }
      const e = entregaDe(p), todos = p.items.map(l=>l.sku);
      let pend = e.estado==='pendiente' ? (Array.isArray(e.pend) ? e.pend.slice() : todos.slice()) : [];
      pend = pend.includes(sku) ? pend.filter(x=>x!==sku) : pend.concat([sku]);
      if (!pend.length) p.entrega = {estado:'entregado', fecha:new Date().toISOString(), por:DB.actual};
      else p.entrega = {estado:'pendiente', prometida:e.prometida||'', por:e.por||DB.actual, pend};
      (p.entrega.log ||= (e.log||[])).push({sku, entregado:!pend.includes(sku), fecha:new Date().toISOString(), por:DB.actual});
      guardar(); render(); toast(!pend.length?'Todo entregado.':plural(pend.length,'producto')+' pendiente'+(pend.length===1?'':'s')+' de entrega.'); break; }
    case 'entrega-pend': { const p = DB.pedidos.find(x=>x.id===id); if (!p) break; p.entrega = {estado:'pendiente', prometida:'', por:DB.actual}; guardar(); render(); toast('Pedido vuelve a pendiente de entrega.'); break; }
    case 'doc-ent': docEnt = el.dataset.v; render(); break;
    case 'doc-tipo': docTipo = el.dataset.v; docSel = null; if (docTipo==='pendiente') docRango = 'todo'; if (vistaActual()!=='documentos') irA('documentos'); else render(); break;
    case 'fact-tipo': docFact.tipo = el.dataset.k; docFact.folio = $('#fact-folio')?.value||docFact.folio; if ($('#fact-hoy')) docFact.hoy = $('#fact-hoy').checked; render(); break;
    case 'fact-registrar': {
      const p = DB.pedidos.find(x=>x.id===id); if (!p || p.doc!=='pendiente') break;
      const folio = String($('#fact-folio')?.value||'').replace(/[^\dA-Za-z-]/g,'').trim(); docFact.folio = folio;
      if (!folio){ toast('Escribe el N° (folio) de la '+docFact.tipo+'.'); $('#fact-folio')?.focus(); break; }
      const rep2 = DB.pedidos.find(x=>x.id!==p.id && !x.anulado && x.doc===docFact.tipo && String(x.dte?.folio||'')===folio);
      if (rep2){ toast('La '+docFact.tipo+' N° '+folio+' ya está registrada en otro pedido ('+(cli(rep2.clienteId)?.nombre||'')+'). Revisa el número.', 6000); break; }
      const snap = q => ({total:q.total, pago:q.pago, doc:q.doc, items:q.items.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))});
      const antes = snap(p); p.doc = docFact.tipo; p.dte = {folio, manual:true}; p.facturado = {fecha:new Date().toISOString(), por:DB.actual};
      if (fechaLocal(p.fecha)!==hoy() && ($('#fact-hoy') ? $('#fact-hoy').checked : true)){
        /* 2.91: la venta pasa al día de la factura (como en ICB) */
        const dAnt = fechaLocal(p.fecha), vAnt = DB.visitas[dAnt]?.[p.clienteId];
        p.fechaPedido = p.fecha; p.fecha = p.facturado.fecha;
        if (vAnt && (vAnt.pedidoId===p.id || !vAnt.pedidoId) && vAnt.estado==='venta' && !DB.pedidos.some(x=>x.id!==p.id && vigente(x) && !x.anterior && x.clienteId===p.clienteId && fechaLocal(x.fecha)===dAnt)){ p.visitaOrig = {dia:dAnt, v:vAnt}; delete DB.visitas[dAnt][p.clienteId]; }
        const vh = visitasHoy()[p.clienteId]; if (!vh || vh.estado!=='venta') visitasHoy()[p.clienteId] = {estado:'venta', hora:p.fecha, pedidoId:p.id, facturado:true};
      }
      (p.ediciones ||= []).push({fecha:p.facturado.fecha, por:DB.actual, antes, despues:snap(p), nota:'Se registró '+docNom(p)+' N° '+folio});
      guardar(); docFact = {tipo:'factura', folio:''}; render(); toast(docNom(p)+' N° '+folio+' registrada.'); break; }
    case 'fact-deshacer': {
      const p = DB.pedidos.find(x=>x.id===id); if (!p || !p.facturado) break;
      const snap = q => ({total:q.total, pago:q.pago, doc:q.doc, items:q.items.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))});
      const antes = snap(p), fol = p.dte?.folio; p.doc = 'pendiente'; delete p.dte; delete p.facturado;
      if (p.fechaPedido){ const dF = fechaLocal(p.fecha), vf = DB.visitas[dF]?.[p.clienteId]; if (vf && vf.estado==='venta' && !DB.pedidos.some(x=>x.id!==p.id && vigente(x) && !x.anterior && x.clienteId===p.clienteId && fechaLocal(x.fecha)===dF)) delete DB.visitas[dF][p.clienteId];
        p.fecha = p.fechaPedido; delete p.fechaPedido; if (p.visitaOrig){ (DB.visitas[p.visitaOrig.dia] ||= {})[p.clienteId] = p.visitaOrig.v; delete p.visitaOrig; } }
      (p.ediciones ||= []).push({fecha:new Date().toISOString(), por:DB.actual, antes, despues:snap(p), nota:'Se quitó el N° '+(fol||'')+'; vuelve a pendiente de facturar'});
      guardar(); render(); toast('Vuelve a pendiente de facturar.'); break; }
    case 'ped-precio-hoy': case 'ped-precios-hoy': {
      const L = preciosDesfasados().filter(x=>a==='ped-precios-hoy' || x.sku===el.dataset.sku);
      L.forEach(x=>{ delete carro.precios[x.sku]; });
      render(); toast(L.length===1 ? L[0].desc+': ahora '+clp(L[0].hoy)+' c/u. Confirma el pedido para guardar.' : plural(L.length,'precio actualizado','precios actualizados')+'. Confirma el pedido para guardar.', 5000); break; }
    case 'ped-edit-cancelar': { const eid = carro && carro.editId; carroNuevo(); if (eid){ docSel = eid; docAbrir = true; irA('documentos'); } else render(); toast('Edición cancelada. El pedido no cambió.'); break; }
    case 'ped-anular': {
      const p = DB.pedidos.find(x=>x.id===id); const ok = puedeEditar(p, true); if (ok!==true){ toast(ok); break; }
      $('#panel-c').innerHTML = `<h2>Anular pedido ${esc(nroDoc(p))}</h2>
        <p class="small muted">${esc(cli(p.clienteId)?.nombre||'')} · ${clp(p.total)}. Los productos vuelven a tu stock disponible y el monto sale de ventas${p.pagado?' y de caja':' y de cobranza'}. El documento queda visible como <b>Anulado</b>.</p>
        <div class="field"><label for="an-motivo">Motivo</label><select class="input" id="an-motivo">${['Error al digitar','Cliente rechazó el pedido','Pedido duplicado','Cambio de cliente','Otro'].map(m=>`<option>${m}</option>`).join('')}</select></div>
        <div class="field"><label for="an-nota">Detalle (opcional)</label><input class="input" id="an-nota" maxlength="140" placeholder="Ej: el cliente pidió solo la mitad"></div>
        <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-a="panel-cerrar">Volver</button><button class="btn danger" type="button" data-a="ped-anular-ok" data-id="${esc(p.id)}">Anular pedido</button></div>`;
      $('#panel').hidden = false; break; }
    case 'ped-anular-ok': {
      const p = DB.pedidos.find(x=>x.id===id); const ok = puedeEditar(p, true); if (ok!==true){ toast(ok); break; }
      pteAntesDeAnular(p);
      p.items.forEach(l=>movStock(p.vendedorId, l.sku, 'anulacion', unidadesItem(l.cant,l.modo,l.disp), 0, p.id, 'anula '+nroDoc(p)));
      p.anulado = {fecha:new Date().toISOString(), por:DB.actual, motivo:$('#an-motivo').value, nota:$('#an-nota').value.trim()};
      const vh = visitasHoy(); if (vh[p.clienteId] && vh[p.clienteId].pedidoId===p.id) delete vh[p.clienteId];
      guardar(); $('#panel').hidden = true; render(); toast('Pedido '+nroDoc(p)+' anulado. El stock volvió a tu camión.'); break; }
    case 'confirmar-pedido': {
      const its = carroItems(); if (!its.length) return; const t = totales(its);
      if (carro.encargo && !carro.editId){ encGuardar(its, t); break; }
      if (!carro.editId && pickFaltan(its)){
        const no = its.filter(l=>!pickOk(l));
        if (no.length===its.length){ toast('No hay productos marcados. Marca los que tienes físicamente.'); $('.pick')?.scrollIntoView({behavior:'smooth', block:'start'}); return; }
        confirmar('Quitar lo que no está', plural(no.length,'producto no está','productos no están')+' marcados en el picking y se quitarán del pedido: '+no.map(l=>l.desc).slice(0,6).join(', ')+(no.length>6?' y '+(no.length-6)+' más':'')+'. Se venderá solo lo marcado'+(carro.clienteId&&DB.vpAuto!==false?' y lo que falta quedará en Venta perdida.':'.'), ()=>{ quitarNoMarcados(); render(); setTimeout(()=>document.querySelector('[data-a="confirmar-pedido"]')?.click(), 60); }, 'Quitar y confirmar');
        return; }
      for (const l of its){ if (!carro.editId && pickPend(l)) continue; const p = prod(l.sku); const av = p && avisoStock(p, l.cant, l.modo); if (av){ toast(av+' Corrige el pedido.'); carro.paso = 2; render(); return; } }
      if (!carro.editId && carro.pago==='credito' && !carro.creditoOk){ const ac = avisoCredito(carro.clienteId, t.total); if (ac){ confirmar('Crédito del cliente', ac+' ¿Vender a crédito de todas formas?', ()=>{ carro.creditoOk = true; setTimeout(()=>document.querySelector('[data-a="confirmar-pedido"]')?.click(), 60); }, 'Vender igual'); return; } }
      const err = validarPago(carro, t.total, carro.editId); if (err){ toast(err); return; }
      if (carro.editId){
        const p = pedEdit(); const ok = puedeEditar(p); if (ok!==true){ toast(ok); return; }
        const ahora = new Date().toISOString();
        const antes = {total:p.total, pago:p.pago, doc:p.doc, items:p.items.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))};
        const d = {}; p.items.forEach(l=>d[l.sku]=(d[l.sku]||0)+unidadesItem(l.cant,l.modo,l.disp)); its.forEach(l=>d[l.sku]=(d[l.sku]||0)-unidadesItem(l.cant,l.modo,l.disp));
        Object.entries(d).forEach(([sku,x])=>{ if (x) movStock(p.vendedorId, sku, 'edicion', x, 0, p.id, 'edición '+nroDoc(p)); });
        const conComp = MEDIOS_COMP.includes(carro.pago); let fotoId = p.pagoInfo?.fotoId || null;
        if (conComp && carro.foto && carro.fotoNueva){ fotoId = 'f_'+p.id+'_'+((p.ediciones||[]).length+1); await FOTOS.put(fotoId, carro.foto); }
        Object.assign(p, {entrega: carro.entrega==='pendiente' ? {estado:'pendiente', prometida:carro.entregaFecha||'', por:p.entrega?.por||DB.actual} : {estado:'entregado', fecha:(entregaDe(p).estado==='entregado'?entregaDe(p).fecha:ahora), por:DB.actual}, items:its, neto:t.neto, iva:t.iva, total:t.total, pago:carro.pago, doc:carro.doc, pagado:carro.pago!=='credito', clienteId:carro.clienteId,
          pagoInfo:{numero: conComp ? String(carro.numero).trim() : '', ...pagDatos(carro), fotoId: conComp ? fotoId : null, recibido: carro.pago==='efectivo' ? parsePrecio(carro.recibido) : null}});
        (p.ediciones ||= []).push({fecha:ahora, por:DB.actual, antes, despues:{total:t.total, pago:p.pago, doc:p.doc, items:its.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))}});
        guardar(); carroNuevo(); docSel = p.id; docVolver = 'documentos'; docAbrir = true; irA('documentos'); window.scrollTo(0,0);
        toast('Pedido '+nroDoc(p)+' editado: '+clp(antes.total)+' → '+clp(t.total)+'.'); break;
      }
      const pid = uid(); const ahora = new Date().toISOString();
      const conComp = MEDIOS_COMP.includes(carro.pago); const fotoId = conComp && carro.foto ? 'f_'+pid : null;
      if (fotoId) await FOTOS.put(fotoId, carro.foto);
      DB.seq = (DB.seq||0) + 1;
      const fV = carro.distancia && carro.fVenta && carro.fVenta<hoy() ? carro.fVenta : '', fechaP = fV ? new Date(fV+'T12:00:00').toISOString() : ahora;
      if (DB.vpAuto!==false) vpHabituales(carro.clienteId, carro.items);
      const pendSk = Object.keys(carro.pendEnt||{}).filter(k=>carro.items[k]?.cant>0);
      DB.pedidos.push({id:pid,nro:DB.seq,fecha:fechaP,vendedorId:DB.actual,clienteId:carro.clienteId,entrega: carro.entrega==='pendiente' ? {estado:'pendiente', prometida:carro.entregaFecha||'', por:DB.actual} : pendSk.length ? {estado:'pendiente', prometida:carro.entregaFecha||'', por:DB.actual, pend:pendSk} : {estado:'entregado', fecha:ahora, por:DB.actual}, items:its,neto:t.neto,iva:t.iva,total:t.total,pago:carro.pago,doc:carro.doc,pagado:carro.pago!=='credito',
        pagoInfo:{numero: conComp ? String(carro.numero).trim() : '', ...pagDatos(carro), fotoId, recibido: carro.pago==='efectivo' ? parsePrecio(carro.recibido) : null}});
      if (carro.origen) DB.pedidos[DB.pedidos.length-1].origen = carro.origen;
      { const np = DB.pedidos[DB.pedidos.length-1], me = Object.fromEntries(Object.entries(carro.pkFalta||{}).filter(([k,v])=>v>0 && carro.items[k]?.cant>0)); if ((carro.sinStock||[]).length || Object.keys(me).length) np.faltas = {sin:carro.sinStock||[], menos:me}; }
      its.forEach(l=>movStock(DB.actual, l.sku, 'venta', -unidadesItem(l.cant, l.modo, l.disp), 0, pid));
      its.forEach(l=>{ if (!(carro.pendEnt||{})[l.sku]) vencConsumir(l.sku, unidadesItem(l.cant, l.modo, l.disp), pid); });
      (fV ? (DB.visitas[fV] ||= {}) : visitasHoy())[carro.clienteId] = {estado:'venta',hora:fechaP,pedidoId:pid,...(carro.distancia?{distancia:true}:{})}; if (carro.distancia){ const np = DB.pedidos[DB.pedidos.length-1]; np.distancia = true; if (fV) np.ingresado = ahora; } else evento('v', carro.clienteId);
      if (carro.encargoId) encCerrarCon(carro.encargoId, pid);
      guardar(); const nom = cli(carro.clienteId)?.nombre; carroNuevo(); diaSel = hoyDia(); docSel = pid; docVolver = 'clientes'; docAbrir = true; movVenta = pid; irA('documentos'); toast(falloGuardado || !puedeGuardar() ? 'Pedido de '+nom+' guardado: '+clp(t.total)+'. Imprime el comprobante.' : 'Imprime el comprobante.');
      { const np = DB.pedidos.find(x=>x.id===pid); if (np && !np.distancia) pteAvisoVisita(np.clienteId, pid); }
      if (BLE.dev) imprimir(pid); else if (DB.impresora.via==='ble' && bleDisponible()) impReconectar().then(ok=>{ if (ok) imprimir(pid, {auto:true}); }); break; }
    /* abastecimiento */
    case 'cam-abrir': camAbrir(); break;
    case 'cam-cerrar': camCerrar(); break;
    case 'scan': escanear(el.dataset.d); break;
    case 'mapa-capa': { const c = mapaCfg(); c[el.dataset.k] = !c[el.dataset.k]; mapaGuardarCfg(c); render(); break; }
    case 'mapa-fondo': { const c = mapaCfg(); c.fondo = el.dataset.k; mapaGuardarCfg(c); render(); break; }
    case 'mapa-cerrar': mapaSel = null; { const s2 = document.getElementById('mapa-sel'); if (s2) s2.innerHTML = ''; } break;
    case 'mapa-centrar': if (mapaYo && mapaObj){ mapaObj.setView([mapaYo.lat,mapaYo.lng], 16); } else { toast('Buscando tu ubicación…'); const g = await gps(); if (g){ mapaYo = {lat:g.lat, lng:g.lng, acc:g.acc}; mapaPintar().then(()=>mapaObj && mapaObj.setView([g.lat,g.lng],16)); } else toast(gpsMsg(), 8000); } break;
    case 'trz-recuperar': toast('Revisando copias automáticas…'); await recuperarTrazasDeCopias(true); break;
    case 'trz-ir': trzDia = el.dataset.k; render(); break;
    case 'trz-on': DB.trazaOn = DB.trazaOn===false; guardar(); render(); toast(DB.trazaOn!==false?'Registro del recorrido activado.':'Registro del recorrido desactivado.'); break;
    case 'geo-auto': DB.geoAuto = DB.geoAuto===false; guardar(); render(); toast(DB.geoAuto!==false?'Ubicación automática activada.':'Ubicación automática desactivada.'); break;
    case 'ui-grande': DB.uiGrande = !DB.uiGrande; guardar(); render(); toast(DB.uiGrande?'Botones grandes activados.':'Botones normales.'); break;
    case 'prod-env-masivo': { const e2 = $('#env-masivo').value, v2 = $('#venta-masivo').value; if (!e2 && !v2){ toast('Elige cómo viene o cómo se vende.'); break; }
      const L = listaCatalogo(); confirmar('Cambiar '+plural(L.length,'producto'), [e2?'Viene en: '+ENV_OPS.find(x=>x[0]===e2)[1]:'', v2?'Se vende: '+VENTA_OPS.find(x=>x[0]===v2)[1]:''].filter(Boolean).join(' · ')+'.', ()=>{ L.forEach(p=>setComoViene(p, e2, v2)); guardar(); render(); toast(plural(L.length,'producto')+' actualizado'+(L.length===1?'':'s')+'.'); }, 'Aplicar'); break; }
    case 'ean-cancel': eanPend = ''; render(); break;
    case 'ean-asignar': { const p = prod(el.dataset.sku), code = eanPend; if (!p || !code) break; const otro = prodPorEan(code); if (otro && otro.sku!==p.sku){ toast('Ese código ya está en «'+otro.desc+'».'); break; }
      p.ean = [String(p.ean||'').trim(), code].filter(Boolean).join(' '); eanPend = ''; carro.q = p.sku; guardar(); render(); toast('Código '+code+' asignado a '+p.desc+'. La próxima vez se encuentra solo.', 5000); break; }
    case 'vp-anotar': { const p = prod(el.dataset.sku); if (!p || !carro?.clienteId) break; anotarPerdida(p.sku, el.dataset.m||'unidad'); el.closest('.prod').outerHTML = filaProd(p); toast('Anotado como venta perdida: '+p.desc+'.'); break; }
    case 'vp-quitar': { const p = prod(el.dataset.sku), x = carro && perdidaHoy(carro.clienteId, el.dataset.sku); if (x){ DB.perdidas = DB.perdidas.filter(y=>y!==x); guardar(); } if (p) el.closest('.prod').outerHTML = filaProd(p); break; }
    case 'vp-per': perdPer = Number(el.dataset.v)||0; render(); break;
    case 'vp-org': perdOrg = perdOrg===el.dataset.k ? '' : el.dataset.k; render(); break;
    case 'vp-ver': perdVer = el.dataset.k; render(); break;
    case 'vp-del': DB.perdidas = (DB.perdidas||[]).filter(x=>x.id!==id); guardar(); render(); toast('Registro borrado.'); break;
    case 'vp-abast': { const dias = el.dataset.v!=null ? Number(el.dataset.v) : perdPer; const L = perdidasDe(DB.actual, dias ? desdeDias(dias) : null).filter(x=>!x.alAbast); if (!L.length){ toast('No hay ventas perdidas por agregar.'); break; }
      const n = perdidasAlAbast(L); L.forEach(x=>x.alAbast = true); guardar(); toast(plural(n,'producto')+' sumado'+(n===1?'':'s')+' al pedido nuevo a la central (redondeado a '+'displays o cajas completos).', 5000); if (vistaActual()!=='abastecimiento') irA('abastecimiento'); else render(); break; }
    case 'cta-pdf': { const c = cli(id); if (c) await compartirEstadoCta(c); break; }
    case 'dev-nueva': devSt = {id, items:{}, motivo:'vencido', nota:'', foto:null}; render(); break;
    case 'dev-cancelar': devSt = null; render(); break;
    case 'dev-guardar': { const p = DB.pedidos.find(x=>x.id===id); if (!p || !devSt) break; leerDevForm();
      const its = []; let mal = false;
      p.items.forEach(l=>{ const n = parsePrecio(devSt.items[l.sku])||0; if (!(n>0)) return; const max = unidadesItem(l.cant,l.modo,l.disp) - udsDevueltas(p,l.sku); if (n>max) mal = true; its.push({sku:l.sku, desc:l.desc, uds:n, pu:precioEfectivo(l)}); });
      if (!its.length){ toast('Escribe cuántas unidades devuelve el cliente.'); break; }
      if (mal){ toast('Hay cantidades mayores a lo vendido (menos lo ya devuelto). Revisa.'); break; }
      const mot = devSt.motivo, d = {id:uid(), fecha:new Date().toISOString(), por:DB.actual, motivo:mot, nota:devSt.nota||'', items:its, total:its.reduce((a,x)=>a+x.uds*x.pu,0)};
      if (devSt.foto){ d.fotoId = 'dv_'+d.id; await FOTOS.put(d.fotoId, devSt.foto); }
      d.items.forEach(x=>{ if (mot==='buen') movStock(p.vendedorId, x.sku, 'devolucion', x.uds, 0, d.id, 'Devolución de cliente');
        else (DB.mermas ||= []).push({id:uid(), devId:d.id, pedId:p.id, fecha:d.fecha, vendedorId:p.vendedorId, sku:x.sku, desc:x.desc, uds:x.uds, tipo:'devolucion', clienteId:p.clienteId, nota:(DEV_MOT[mot]||'')+' · '+docEtiqueta(p), costo:prod(x.sku)?.costo||0, precio:x.pu, sinStock:true}); });
      const saldoAntes = saldoPed(p); (p.devoluciones ||= []).push(d);
      if (!p.pagado && saldoPed(p)===0){ p.pagado = true; p.pagadoDev = true; }
      devSt = null; guardar(); render();
      toast('Devolución registrada: '+clp(d.total)+'. '+(saldoAntes>0?'Se descontó de lo que debe el cliente. ':'La venta ya estaba pagada: queda a favor del cliente. ')+'Falta registrar la nota de crédito.', 7000); break; }
    case 'dev-nc': { const p = DB.pedidos.find(x=>x.id===id), d = p && (p.devoluciones||[]).find(x=>x.id===el.dataset.d); if (!d) break; const v = String($('#nc-'+CSS.escape(d.id))?.value||'').replace(/[^0-9A-Za-z-]/g,''); if (!v){ toast('Escribe el N° de la nota de crédito.'); break; }
      d.nc = v; d.ncFecha = new Date().toISOString(); guardar(); render(); toast('Nota de crédito N° '+v+' registrada.'); break; }
    case 'dev-anular': { const p = DB.pedidos.find(x=>x.id===id), d = p && (p.devoluciones||[]).find(x=>x.id===el.dataset.d); if (!d || d.anulada) break;
      confirmar('Anular devolución', 'Se vuelve a sumar '+clp(d.total)+' a lo que debe el cliente'+(d.motivo==='buen'?' y se rebaja el stock que había vuelto.':'.'), ()=>{
        d.anulada = true; d.items.forEach(x=>{ if (d.motivo==='buen') movStock(p.vendedorId, x.sku, 'devolucion', -x.uds, 0, d.id, 'Devolución anulada'); });
        (DB.mermas||[]).forEach(m=>{ if (m.devId===d.id) m.anulada = true; });
        if (p.pagadoDev && saldoPed({...p, pagado:false})>0){ p.pagado = false; delete p.pagadoDev; }
        guardar(); render(); toast('Devolución anulada.'); }, 'Anular'); break; }
    case 'aud-abrir': abrirAud(id); break;
    case 'aud-mas': leerAud(); audSt.precios.push({sku:'', marca:'', precio:''}); pintarAud(); break;
    case 'aud-guardar': { if (!audSt) break; leerAud();
      const pr = audSt.precios.map(x=>({sku:x.sku, marca:String(x.marca||'').trim(), precio:parsePrecio(x.precio)||0})).filter(x=>x.marca && x.precio>0);
      if (!audSt.foto && !pr.length && !audSt.nota.trim()){ toast('Toma una foto o anota al menos un precio.'); break; }
      if (audSt.precios.some(x=>String(x.marca||'').trim() && !(parsePrecio(x.precio)>0))){ toast('Falta el precio en una de las líneas.'); break; }
      const au = {id:uid(), fecha:new Date().toISOString(), dia:hoy(), vid:DB.actual, cid:audSt.cid, nota:audSt.nota.trim(), precios:pr.map(x=>{ const q = prod(x.sku); return {...x, desc:q?q.desc:'', nuestro:q?precioVigente(q):0}; })};
      if (audSt.foto){ au.fotoId = 'au_'+au.id; await FOTOS.put(au.fotoId, audSt.foto); }
      (DB.auditorias ||= []).push(au); audSt = null; $('#panel').hidden = true; guardar(); render(); toast('Revisión guardada'+(pr.length?' con '+plural(pr.length,'precio')+' de competencia':'')+'.'); break; }
    case 'comp-per': compPer = Number(el.dataset.v)||0; render(); break;
    case 'guia-cerrar': guiaSt = null; render(); break;
    case 'guia-cargar': guiaCargar(); break;
    case 'ab-agregar': case 'ab-mas': abastLinea(el.dataset.sku, 1); render(); break;
    case 'ab-menos': abastLinea(el.dataset.sku, -1); render(); break;
    case 'ab-modo': { const b = abastBorrador(); const l = b && b.lineas.find(x=>x.sku===el.dataset.sku); if (l){ l.modo = el.dataset.m; guardar(); render(); } break; }
    case 'ab-quitar': { const b = abastBorrador(); b.lineas = b.lineas.filter(x=>x.sku!==el.dataset.sku); guardar(); render(); break; }
    case 'agregar-faltantes': { const r = DB.abast.find(x=>x.id===id); faltantes(r).forEach(l=>{ if (prod(l.sku)) abastLinea(l.sku, l.falta, l.modo||'display'); else { const b=abastBorrador(true); b.lineas.push({sku:l.sku,desc:l.desc,cant:l.falta,modo:l.modo||'display',disp:l.disp}); } }); r.faltantesUsados=true; guardar(); render(); toast('Faltantes agregados al pedido nuevo.'); break; }
    case 'descartar-faltantes': { const r = DB.abast.find(x=>x.id===id); r.faltantesUsados=true; guardar(); render(); break; }
    case 'ab-enviar': { const b = abastBorrador(); if (!b||!b.lineas.length) return;
      confirmar('Enviar pedido a la central', plural(b.lineas.length,'producto')+', '+resumenAb(b.lineas)+'. Quedan «En tránsito para entrega»: no se suman a tu stock disponible hasta que confirmes la recepción.', ()=>{ b.estado='enviado'; b.envio=new Date().toISOString();
        b.lineas.forEach(l=>{ l.disp = prod(l.sku)?.disp || l.disp || 1; l.modo = l.modo || 'display'; movStock(b.vendedorId, l.sku, 'pedido-central', 0, l.cant*abU(l), b.id); }); b.stockReg = true; guardar(); abSel=b.id; abRecepcion=false; abQ=''; render(); window.scrollTo(0,0); toast('Pedido listo. Compártelo con la central.'); }, 'Enviar'); break; }
    case 'stk-recibir': abSel=id; abRecepcion=true; irA('abastecimiento'); window.scrollTo(0,0); break;
    case 'stk-aj': stkAjuste = el.dataset.sku || null; render(); if (stkAjuste) setTimeout(()=>$('#aj-'+CSS.escape(stkAjuste))?.select(),30); break;
    case 'stk-aj-ok': { if (!esAdmin()) break; const sku = el.dataset.sku, n = parseEntero($('#aj-'+CSS.escape(sku)).value); if (n==null || n<0){ toast('Escribe el conteo en unidades (0 o más).'); break; }
      const s = stk(DB.actual, sku), d = n - s.fisico; if (d) movStock(DB.actual, sku, 'ajuste', d, 0, '', 'conteo '+n+' un'); stkAjuste = null; guardar(); render(); toast(d ? 'Conteo guardado: '+(d>0?'+':'')+d+' un.' : 'Sin cambios.'); break; }
    case 'abr-f': abRF = el.dataset.k; render(); break;
    case 'abr-cap': abCap[el.dataset.k] = !abCap[el.dataset.k]; try{ localStorage.setItem(KEY+'_abcap', JSON.stringify(abCap)); }catch(e){} render(); break;
    case 'ab-ver': abSel=id; abRecepcion=false; render(); window.scrollTo(0,0); break;
    case 'ab-volver': abSel=null; render(); break;
    case 'ab-recibir': abRecepcion=true; render(); break;
    case 'ab-rec-cancel': abRecepcion=false; render(); break;
    case 'ab-rec-guardar': { const ap = DB.abast.find(x=>x.id===abSel); if (!ap || ap.estado!=='enviado') break;
      const rec = {}; let malo = '';
      document.querySelectorAll('[data-rec]').forEach(i=>{ const n = parseEntero(i.value); if (n==null || n<0) malo = i.getAttribute('aria-label'); rec[i.dataset.rec] = Math.max(0, n ?? 0); });
      if (malo){ toast('Revisa la cantidad: '+malo+'.'); break; }
      confirmar('Confirmar recepción', resumenAb(ap.lineas, l=>rec[l.sku]??0)+' de '+resumenAb(ap.lineas)+' pedidos pasan de «En tránsito» a tu stock disponible para vender. Lo que no llegó sale del tránsito. No se puede deshacer.', ()=>{
        ap.recibido = rec;
        ap.lineas.forEach(l=>{ const d = abU(l), r = rec[l.sku] ?? 0;
          movStock(ap.vendedorId, l.sku, 'recepcion', r*d, -(ap.stockReg ? l.cant*d : 0), ap.id, r<l.cant ? 'faltó '+cantAb(l.cant-r,l.modo) : (r>l.cant ? 'llegó '+cantAb(r-l.cant,l.modo)+' de más' : '')); });
        ap.estado='recibido'; ap.recepcion = new Date().toISOString(); ap.recibidoPor = SES?.uid || DB.actual; ap.faltantesUsados=false; abRecepcion=false; guardar(); render();
        const f = faltantes(ap).length; toast(f?'Recepción confirmada. Faltaron '+plural(f,'producto')+'; el resto ya está disponible para vender.':'Recepción confirmada: todo está disponible para vender.'); }, 'Confirmar recepción'); break; }
    case 'icb-copiar': copiar(el.dataset.t, el); break;
    case 'icb-ok': { const a = DB.abast.find(x=>x.id===id); if (!a) break; a.icbOk ||= {}; a.icbOk[el.dataset.sku] = !a.icbOk[el.dataset.sku]; guardar(); const y0 = window.scrollY; render(); window.scrollTo(0,y0);
      const n = a.lineas.filter(l=>a.icbOk[l.sku]).length; if (n===a.lineas.length) toast('Todos cargados. Crea el pedido en la app de ICB y anota su número aquí.', 6000); break; }
    case 'icb-nro': { const a = DB.abast.find(x=>x.id===id); if (!a) break; const v = String($('#icb-nro').value||'').replace(/[^0-9A-Za-z-]/g,''); if (!v){ toast('Escribe el N° de pedido que te dio la app de ICB.'); break; }
      a.icbNro = v; guardar(); render(); toast('Pedido ICB N° '+v+' anotado.'); break; }
    case 'ab-copiar': copiar(textoAbast(DB.abast.find(x=>x.id===id)), el); break;
    case 'ab-excel': exportarAbast(DB.abast.find(x=>x.id===id)); break;
    /* checklist */
    case 'ck-leer': { try { const cfg = leerForm($('#ck-src').value); DB.ck.config = cfg; guardar(); render(); toast('Formulario conectado: '+plural(cfg.preguntas.length,'pregunta')+'.'); } catch(err){ toast(err.message); } break; }
    case 'ck-odo-quitar': { ckOdoFoto = null; const b = el.closest('.ck-odo-foto'); if (b) b.outerHTML = campoOdoFotoHtml(); break; }
    case 'fl-ver': flotaVer = flotaVer===el.dataset.k ? null : el.dataset.k; flotaCorr = null; render(); break;
    case 'fl-corr': if (!esAdmin()) break; flotaCorr = el.dataset.id || null; render(); if (flotaCorr) setTimeout(()=>$('#fl-km')?.focus(), 50); break;
    case 'fl-foto': { const d = await FOTOS.get(el.dataset.k).catch(()=>null); if (!d){ toast('La foto no está en este teléfono.'); break; } const w = window.open(); if (w){ w.document.write('<title>Odómetro</title><img src="'+d+'" style="max-width:100%">'); } else toast('Permite las ventanas emergentes para ver la foto.'); break; }
    case 'ck-copiar': copiar(JSON.stringify(DB.ck.config), el); break;
    case 'ck-desconectar': confirmar('Desconectar formulario','Los check list se guardarán solo en este teléfono hasta que lo conectes de nuevo.',()=>{ DB.ck.config=null; guardar(); render(); },'Desconectar'); break;
    case 'ck-reintentar': { const n = await enviarCola(); toast(n?plural(n,'check list enviado','check list enviados')+'.':'No se pudo enviar. Revisa la señal e inténtalo de nuevo.'); render(); break; }
    /* productos */
    case 'vaciar': confirmar('Vaciar catálogo','Se eliminan todos los productos. Los pedidos ya tomados no cambian.',()=>{DB.productos=[];guardar();render();toast('Catálogo vacío.');},'Vaciar'); break;
    case 'prod-nuevo': prodNuevo = !prodNuevo; prodEdit = null; render(); if (prodNuevo) setTimeout(()=>{ $('#pe-nuevo')?.scrollIntoView({behavior:'smooth',block:'start'}); $('#pn-sku')?.focus({preventScroll:true}); },30); break;
    case 'prod-editar': prodEdit = prodEdit===el.dataset.sku ? null : el.dataset.sku; render(); if (prodEdit) setTimeout(()=>{ $('#pe-box')?.scrollIntoView({behavior:'smooth',block:'start'}); $('#pe-oferta')?.focus({preventScroll:true}); },30); break;
    case 'prod-filtro': soloOfertas = el.dataset.v==='1'; render(); break;
    case 'prod-cat-masivo': { const v = ($('#cat-masivo')?.value||'').trim(); if (!v){ toast('Escribe la categoría.'); break; } const l = listaCatalogo(); l.forEach(p=>{ p.cat = v; }); guardar(); catProd = ''; render(); toast(plural(l.length,'producto')+' en «'+v+'».'); break; }
    case 'prod-sin-oferta': { const p = prod($('#f-prod').dataset.sku); if (!p) break; if (p.ofertaAuto){ p.precio = p.oferta || p.precio; delete p.ofertaAuto; } delete p.oferta; delete p.ofertaHasta; guardar(); prodEdit = null; render(); toast('Oferta quitada: '+p.desc+' vuelve a '+clp(p.precio)+'.'); break; }
    case 'borrar-prod': { const p = prod(el.dataset.sku); confirmar('Eliminar producto', p.desc+' (SKU '+p.sku+') se quitará del catálogo.',()=>{DB.productos=DB.productos.filter(x=>x.sku!==p.sku);guardar();render();toast('Producto eliminado.');},'Eliminar'); break; }
    /* vendedores */
    case 'olvido': olvido = !olvido; render(); if (olvido) setTimeout(()=>$('#r-usuario')?.focus(),30); break;
    case 'rec-generar': { const me = sesionUser(); if (!me || me.rol!=='admin') break;
      const hacer = ()=>{ const c = nuevoCodigoRec(); me.recSalt = uid(); me.recHash = hashPin(me.recSalt, c); me.recFecha = new Date().toISOString(); guardar(); codigoNuevo = c; render(); $('#rec-card')?.scrollIntoView({block:'center'}); };
      if (me.recHash) confirmar('Generar código nuevo', 'El código anterior dejará de servir.', hacer, 'Generar'); else hacer(); break; }
    case 'rec-listo': codigoNuevo = null; render(); toast('Código guardado. Recuerda dónde lo anotaste.'); break;
    case 'reset-pin': { const v = vend(id); if (!v) break;
      if (v.rol!=='admin' && v.ruta){ confirmar('Restablecer contraseña', 'La contraseña de '+v.nombre+' vuelve a ser el código de su ruta: '+v.ruta+'.', ()=>{ v.salt = uid(); v.pinHash = hashPin(v.salt, v.ruta); delete INTENTOS[norm(v.usuario)]; guardarSes(); guardar(); render(); toast('Listo: '+v.nombre+' entra con '+v.usuario+' / '+v.ruta+'.'); }, 'Restablecer'); }
      else { editVen = id; rutaElegida = v.ruta; render(); window.scrollTo(0,0); setTimeout(()=>$('#v-pin')?.focus(),30); toast('Escribe la contraseña nueva de '+v.nombre+' y guarda.'); }
      break; }
    case 'editar-ven': editVen=id; rutaElegida=vend(id)?.ruta; render(); window.scrollTo(0,0); break;
    case 'cancelar-ven': editVen=null; rutaElegida=null; render(); break;
    case 'activar-ven': { const v = vend(id);
      if (v.activo && v.id===sesionUser()?.id){ toast('No puedes desactivar tu propio usuario.'); break; }
      if (v.activo && v.rol==='admin' && DB.vendedores.filter(x=>x.rol==='admin'&&x.activo).length<2){ toast('Debe quedar al menos un administrador activo.'); break; }
      v.activo=!v.activo; if (!v.activo && DB.actual===v.id) DB.actual = DB.vendedores.find(x=>x.activo)?.id || ''; guardar(); render(); break; }
    case 'ruta-ven': rutaElegida = el.dataset.r; document.querySelectorAll('#v-rutas .chip').forEach(c=>c.setAttribute('aria-pressed', c.dataset.r===rutaElegida)); break;
    case 'ruta-guardar': {
      const i = Number(el.dataset.i), vieja = DB.rutas[i]; if (vieja===undefined) break;
      const nueva = ($('#rt-c-'+i).value||'').trim().toUpperCase().replace(/\s+/g,''), nom = ($('#rt-n-'+i).value||'').trim();
      if (!nueva){ toast('El código de la ruta no puede quedar vacío.'); break; }
      if (nueva!==vieja && DB.rutas.some(x=>x===nueva)){ toast('Ya existe una ruta con el código '+nueva+'.'); break; }
      DB.rutaNombres = DB.rutaNombres || {};
      const hacer = () => {
        if (nueva!==vieja){
          DB.rutas[i] = nueva;
          DB.vendedores.forEach(x=>{ if (x.ruta===vieja) x.ruta = nueva; });
          DB.clientes.forEach(x=>{ if (x.ruta===vieja) x.ruta = nueva; });
          Object.keys(DB.orden||{}).filter(k=>k.startsWith(vieja+'|')).forEach(k=>{ DB.orden[nueva+'|'+k.slice(vieja.length+1)] = DB.orden[k]; delete DB.orden[k]; });
          if (DB.rutaNombres[vieja]!==undefined){ DB.rutaNombres[nueva] = DB.rutaNombres[vieja]; delete DB.rutaNombres[vieja]; }
          if (rutaElegida===vieja) rutaElegida = nueva;
        }
        if (nom) DB.rutaNombres[nueva] = nom; else delete DB.rutaNombres[nueva];
        guardar(); render(); toast(nueva!==vieja ? 'Ruta '+vieja+' ahora es '+nueva+'.' : 'Ruta '+nueva+' guardada.');
      };
      if (nueva!==vieja){ const nv = DB.vendedores.filter(x=>x.ruta===vieja).length, nc = DB.clientes.filter(x=>x.ruta===vieja).length;
        confirmar('Cambiar ruta '+vieja+' a '+nueva, 'Se actualizan '+plural(nv,'vendedor','vendedores')+' y '+plural(nc,'cliente','clientes')+'. Los traspasos y comprobantes ya hechos conservan el código antiguo. Si alguien usa el código como contraseña, su contraseña no cambia.', hacer, 'Cambiar'); }
      else hacer();
      break; }
    case 'ruta-borrar': {
      if (!esAdmin()){ toast('Solo el administrador puede eliminar rutas.'); break; }
      const i = Number(el.dataset.i), r = DB.rutas[i]; if (r===undefined) break;
      if (DB.rutas.length<2){ toast('Debe quedar al menos una ruta.'); break; }
      const vs = DB.vendedores.filter(x=>x.ruta===r), cs = DB.clientes.filter(x=>x.ruta===r);
      const dest = (vs.length||cs.length) ? ($('#rt-m-'+i)?.value || '') : '';
      if ((vs.length||cs.length) && (!dest || dest===r || !DB.rutas.includes(dest))){ toast('Elige a qué ruta mover sus vendedores y clientes.'); break; }
      const hacer = () => {
        vs.forEach(x=>{ x.ruta = dest; }); cs.forEach(x=>{ x.ruta = dest; });
        Object.keys(DB.orden||{}).filter(k=>k.startsWith(r+'|')).forEach(k=>{ const k2 = dest+'|'+k.slice(r.length+1); DB.orden[k2] = [...(DB.orden[k2]||[]), ...DB.orden[k].filter(id=>!(DB.orden[k2]||[]).includes(id))]; delete DB.orden[k]; });
        DB.rutas.splice(i,1); if (DB.rutaNombres) delete DB.rutaNombres[r]; if (rutaElegida===r) rutaElegida = dest || '';
        guardar(); render(); toast('Ruta '+r+' eliminada'+(dest?'; todo pasó a '+dest:'')+'.', 5000);
      };
      confirmar('Eliminar ruta '+r, (vs.length||cs.length) ? 'Se mueven '+plural(vs.length,'vendedor','vendedores')+' y '+plural(cs.length,'cliente','clientes')+' a la ruta '+dest+', y luego se elimina la ruta '+r+'. No se borra ningún cliente ni vendedor.' : 'La ruta no tiene vendedores ni clientes.', hacer, 'Eliminar'); break; }
    case 'agregar-ruta': {
      const inp = $('#nueva-ruta'); const r = inp.value.trim().toUpperCase();
      if (!r){ toast('Escribe el nombre de la ruta.'); return; }
      if (!DB.rutas.includes(r)) DB.rutas.push(r);
      rutaElegida = r; guardar();
      $('#v-rutas').innerHTML = DB.rutas.map(x=>`<button type="button" class="chip" data-a="ruta-ven" data-r="${esc(x)}" aria-pressed="${x===r}">${esc(x)}</button>`).join('');
      inp.value=''; { const cr = $('#card-rutas'); if (cr) cr.outerHTML = cardRutas(); } toast('Ruta '+r+' creada.'); break; }
    /* perfil */
    case 'respaldo-bajar': { toast('Preparando respaldo…'); const comp = await fotosComprobantes(); bajar(respaldoBlob(comp), nombreRespaldo()); marcarRespaldo(); toast('Respaldo descargado con '+plural(Object.keys(FP).length,'foto')+' de productos y '+plural(Object.keys(comp).length,'comprobante')+'.', 5000); break; }
    case 'err-copiar': { const txt = 'Rumbo '+VERSION+' · errores\n'+errores().map(x=>x.t.slice(0,16)+' ['+x.v+'] '+x.vista+' '+x.msg+(x.x?'\n   '+x.x.split('\n').slice(0,3).join(' | '):'')).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Reporte copiado. Pégalo en WhatsApp o correo.'); } catch(_){ toast('No se pudo copiar.'); } break; }
    case 'err-borrar': try { localStorage.removeItem(KEY_ERR); } catch(_){} render(); toast('Registro de errores borrado.'); break;
    case 'respaldo-copiar': copiar(JSON.stringify(DB), el); marcarRespaldo(); break;
    case 'borrar-todo': confirmar('Borrar todos los datos','Se elimina todo lo guardado en este teléfono: productos, clientes, vendedores, pedidos y registros.',()=>{DB=migrar({rutas:['C88','C89','C90'],ck:{config:DB.ck.config,historial:[],cola:[]}});SES=null;guardarSes();guardar();carro=null;render();toast('Datos borrados.');},'Borrar todo'); break;
  }
}
document.addEventListener('input', e=>{
  const t = e.target;
  if (t.id==='buscar'){ carro.q = t.value; const q = norm(carro.q); const L = $('#lista-prod'); L.innerHTML = listaPedidoHtml() || '<p class="muted">Sin resultados.</p>'; resultadosBajoBuscador(t, L); }
  if (t.id==='stk-q'){ stkQ = t.value; refrescoBusqueda(t); }
  if (t.id==='q-prod'){ qProd = t.value; $('#tabla-prod').innerHTML = filasCatalogo(listaCatalogo()); }
  if (t.closest && t.closest('#f-prod') && ['pe-precio','pe-oferta','pe-disp'].includes(t.id)){ $('#pe-calc').innerHTML = calcOferta(parsePrecio($('#pe-precio').value), parsePrecio($('#pe-oferta').value), parsePrecio($('#pe-disp').value)); }
  if (t.id==='doc-q'){ docQ = t.value; refrescoBusqueda(t); }
  if (t.id==='trh-q'){ trH.q = t.value; refrescoBusqueda(t); }
  if (t.id==='ab-q'){ abQ = t.value; $('#ab-res').innerHTML = resultadosAbast(); }
  if (t.id==='q-cli'){ qCli = t.value; refrescoBusqueda(t); }
  if (t.dataset && t.dataset.monto==='cb' && cobroSt){
    cobroSt.monto = t.value; const p = cobroObj(cobroSt), r = resumenCobro(p, cobroSt);
    const rs = $('#cb-res'); rs.textContent = r.txt; rs.style.color = r.ok ? 'var(--ok-fg)' : 'var(--warn-strong)'; $('#cb-ok').textContent = r.btn;
    const rec = $('#cb-recibido'); if (rec){ rec.placeholder = clp(montoCobro(p,cobroSt)); rec.dispatchEvent(new Event('input',{bubbles:true})); }
  }
  if (t.dataset && t.dataset.recibido){
    const ctx = t.dataset.recibido; const st = estadoPago(ctx); st.recibido = t.value;
    const total = ctx==='cb' ? (()=>{ const p = cobroObj(cobroSt); return montoCobro(p, cobroSt); })() : totales(carroItems()).total;
    const rec = parsePrecio(st.recibido); const v = rec==null ? null : rec - total; const s = $('#'+ctx+'-vuelto');
    s.textContent = txtVuelto(v); s.style.color = v!=null&&v<0 ? 'var(--warn-strong)' : 'var(--ok-fg)';
  }
  if (t.dataset && t.dataset.numero){ estadoPago(t.dataset.numero).numero = t.value; }
  if (t.dataset && t.dataset.rut){ estadoPago(t.dataset.rut).rut = t.value; }
  if (t.dataset && t.dataset.caj && cajSt){ cajSt[t.dataset.caj] = t.value; }
});
document.addEventListener('input', e=>{
  if (e.target.id==='tr-nota') trSt.nota = e.target.value;
  if (e.target.id==='tr-qo' || e.target.id==='tr-qd'){ const k = e.target.id==='tr-qo'?'o':'d'; trSt[k==='o'?'qo':'qd'] = e.target.value; const b = $('#tr-sug-'+k); if (b) b.innerHTML = trSug(k); }
  if (['tr-ext-n','tr-ext-r','tr-ext-u'].includes(e.target.id)){ trSt.ext = trSt.ext||{}; trSt.ext[{'tr-ext-n':'nombre','tr-ext-r':'ruta','tr-ext-u':'rut'}[e.target.id]] = e.target.value; const b = $('[data-a="tr-enviar"]'); if (b) b.disabled = !(trSt.destino && String(trSt.ext.nombre||'').trim()) || !Object.values(trSt.items).some(x=>x.cant>0); }
  if (e.target.id==='tr-q'){ trSt.q = e.target.value; clearTimeout(window.__trT); window.__trT = setTimeout(()=>{ render(); const i = $('#tr-q'); if (i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } }, 250); }
  if (catSt && e.target.id==='cat-oft'){ catSt.ofTitulo = e.target.value; }
  if (catSt && e.target.id==='cat-nota'){ catSt.nota = e.target.value; DB.catNota = e.target.value; clearTimeout(window.__catN); window.__catN = setTimeout(guardar, 600); }
  if (e.target.id==='cat-web-url'){ const v = e.target.value.trim(); DB.catWeb = {...(DB.catWeb||{}), url: /^https:\/\/\S+$/.test(v) ? v.replace(/\/?$/,'/') : ''}; guardar(); }
  if (catSt && ['cat-wa','cat-msg'].includes(e.target.id)){ catSt[e.target.id==='cat-wa'?'wa':'mensaje'] = e.target.value; if (e.target.id==='cat-wa'){ clearTimeout(window.__catT); window.__catT = setTimeout(()=>{ const i = e.target.id; render(); const el = $('#'+i); if (el){ el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 600); } }
  if (e.target.id==='cierre-efectivo'){ cierreSt.efectivo = e.target.value; const D = datosCierre(), c = parsePrecio(e.target.value), out = $('#cierre-dif'); if (out){ if (e.target.value==='' || c==null) out.textContent = 'Cuenta los billetes y monedas y escribe el total.'; else { const d = c - D.cajaTot.saldo; out.innerHTML = d===0 ? '✅ La caja cuadra.' : (d>0?'Sobran ':'Faltan ')+'<b>'+clp(Math.abs(d))+'</b>. Revisa depósitos, gastos o cobros sin registrar.'; } } }
  if (e.target.id==='cob-q'){ cobQ = e.target.value; clearTimeout(window.__cobT); window.__cobT = setTimeout(()=>{ render(); const i = $('#cob-q'); if (i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } }, 250); }
  const t = e.target;
  if (t.dataset && t.dataset.pc){ const p = prod(t.dataset.pc), n = parsePrecio(t.value)||0, el = document.getElementById('pc-pct-'+t.dataset.pc); if (p && el) el.innerHTML = pcTexto(p, n>0?n:0); t.closest('tr')?.classList.toggle('pc-on', n>0); }
  if (t.id==='pp-in'){ const p = prod(t.dataset.pp), n = parsePrecio(t.value)||0; const e = $('#pp-pct'); if (p && e) e.innerHTML = ppTexto(p, n); const d = $('#pp-disp'); if (p && d) d.innerHTML = 'Display ×'+p.disp+' = <b class="tnum">'+clp(n*p.disp)+'</b>'; }
  if (t.id==='pc-q'){ const q = norm(t.value); document.querySelectorAll('.pc-tab tbody tr[data-t]').forEach(r=>{ r.hidden = q && !r.dataset.t.includes(q); }); }
});
document.addEventListener('focusin', e=>{ if (e.target.classList && e.target.classList.contains('qty')) setTimeout(()=>{ try{ e.target.select(); }catch(_){ } },0); });
document.addEventListener('keydown', e=>{ if (e.key==='Enter' && e.target.id==='pp-in'){ e.preventDefault(); document.querySelector('[data-a=pp-ok]')?.click(); return; } if (e.key==='Escape' && pdPrecio){ document.querySelector('[data-a=pp-cerrar]')?.click(); return; } if (e.key==='Enter' && e.target.classList && e.target.classList.contains('qty')){ e.preventDefault(); e.target.blur(); } });
/* 2.110: cámara propia para comprobantes, con recuadro guía, medidor de nitidez/luz y disparo automático */
const CC_FMT = {voucher:{t:'Voucher',r:0.62}, doc:{t:'Documento',r:0.72}, ancho:{t:'Ancho',r:1.45}};
let ccSt = null;
let ccPref = (()=>{ try{ return Object.assign({fmt:'voucher', auto:true, realce:false}, JSON.parse(localStorage.getItem(KEY+'_cc')||'{}')); }catch(e){ return {fmt:'voucher', auto:true, realce:false}; } })();
const ccGuardarPref = () => { try{ localStorage.setItem(KEY+'_cc', JSON.stringify(ccPref)); }catch(e){} };
const ccIco = {
  x:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  flash:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  gal:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  auto:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="m9 12 2 2 4-4"/></svg>'
};
async function abrirCamComp(input){
  if (!navigator.mediaDevices?.getUserMedia) return false;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1920}, height:{ideal:1080}}, audio:false}); }
  catch(e){ return false; }
  const el = document.createElement('div'); el.id = 'ccam'; el.className = 'ccam'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Cámara para el comprobante');
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  ccSt = {input, stream, el, track:stream.getVideoTracks()[0], torch:false, okDesde:0, prev:null, timer:null, foto:null, q:{n:0,l:0,m:99}};
  try { await ccSt.track.applyConstraints({advanced:[{focusMode:'continuous'}]}); } catch(e){}
  ccPintar();
  const v = el.querySelector('video'); v.srcObject = stream; try { await v.play(); } catch(e){}
  ccSt.timer = setInterval(ccAnalizar, 220);
  return true;
}
function ccPintar(){
  const {el} = ccSt, f = CC_FMT[ccPref.fmt];
  let caps = {}; try { caps = ccSt.track.getCapabilities?.() || {}; } catch(e){}
  if (!el.querySelector('video')){ el.innerHTML = '<video playsinline muted autoplay></video><div class="cc-ui"></div>'; }
  el.querySelector('video').hidden = false;
  el.querySelector('.cc-ui').innerHTML = `<div class="cc-top"><button type="button" class="cc-b" data-cc="cerrar" aria-label="Cerrar cámara">${ccIco.x}</button><b>Foto del comprobante</b>${caps.torch?`<button type="button" class="cc-b${ccSt.torch?' on':''}" data-cc="flash" aria-label="Linterna" aria-pressed="${ccSt.torch}">${ccIco.flash}</button>`:'<span style="width:44px"></span>'}</div>
    <div class="cc-zona"><div class="cc-marco" id="cc-marco" style="--r:${f.r}"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><span class="cc-scan"></span><span class="cc-etq">Pon el comprobante dentro del recuadro</span><svg class="cc-anillo" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44"/></svg></div></div>
    <div class="cc-med"><span class="cc-ind" id="cc-n"><i></i>Nitidez</span><span class="cc-ind" id="cc-l"><i></i>Luz</span><span class="cc-ind" id="cc-m"><i></i>Quieto</span></div>
    <p class="cc-msg" id="cc-msg" aria-live="polite">Buscando el comprobante…</p>
    <div class="cc-fmt">${Object.entries(CC_FMT).map(([k,x])=>`<button type="button" data-cc="fmt" data-k="${k}" aria-pressed="${ccPref.fmt===k}">${x.t}</button>`).join('')}</div>
    <div class="cc-bot"><button type="button" class="cc-b big" data-cc="galeria" aria-label="Elegir de la galería">${ccIco.gal}<small>Galería</small></button>
      <button type="button" class="cc-shut" data-cc="foto" aria-label="Tomar foto"><span></span></button>
      <button type="button" class="cc-b big${ccPref.auto?' on':''}" data-cc="auto" aria-pressed="${ccPref.auto}" aria-label="Disparo automático">${ccIco.auto}<small>Auto ${ccPref.auto?'sí':'no'}</small></button></div>`;
  el.onclick = ccClick;
}
/* rectángulo del marco en coordenadas del video (el video se muestra con object-fit:cover) */
function ccRect(){
  const v = ccSt.el.querySelector('video'), m = ccSt.el.querySelector('#cc-marco'); if (!v || !m || !v.videoWidth) return null;
  const vr = v.getBoundingClientRect(), mr = m.getBoundingClientRect();
  const sc = Math.max(vr.width/v.videoWidth, vr.height/v.videoHeight), ox = (vr.width - v.videoWidth*sc)/2, oy = (vr.height - v.videoHeight*sc)/2;
  const x = Math.max(0,(mr.left-vr.left-ox)/sc), y = Math.max(0,(mr.top-vr.top-oy)/sc);
  return {v, x, y, w:Math.min(v.videoWidth-x, mr.width/sc), h:Math.min(v.videoHeight-y, mr.height/sc)};
}
function ccAnalizar(){
  if (!ccSt || ccSt.foto) return; const r = ccRect(); if (!r) return;
  const W = 120, H = Math.max(40, Math.round(W*r.h/r.w)), cv = ccSt.cv ||= document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', {willReadFrequently:true}); cx.drawImage(r.v, r.x, r.y, r.w, r.h, 0, 0, W, H);
  const d = cx.getImageData(0,0,W,H).data, g = new Float32Array(W*H); let sum = 0;
  for (let i=0;i<W*H;i++){ g[i] = d[i*4]*.299 + d[i*4+1]*.587 + d[i*4+2]*.114; sum += g[i]; }
  const luz = sum/(W*H); let lm = 0, l2 = 0, n = 0;
  for (let y=1;y<H-1;y++) for (let x=1;x<W-1;x++){ const i = y*W+x, L = 4*g[i]-g[i-1]-g[i+1]-g[i-W]-g[i+W]; lm += L; l2 += L*L; n++; }
  const nit = l2/n - (lm/n)**2;
  let mov = 99; if (ccSt.prev && ccSt.prev.length===g.length){ let t = 0; for (let i=0;i<g.length;i+=3) t += Math.abs(g[i]-ccSt.prev[i]); mov = t/(g.length/3); } ccSt.prev = g;
  ccSt.q = {n:nit, l:luz, m:mov};
  const okN = nit>=55 ? 2 : nit>=22 ? 1 : 0, okL = luz>=70 && luz<=215 ? 2 : luz>=45 && luz<=235 ? 1 : 0, okM = mov<=4 ? 2 : mov<=9 ? 1 : 0;
  const set = (id, k) => { const e = ccSt.el.querySelector(id); if (e) e.dataset.k = k; };
  set('#cc-n', okN); set('#cc-l', okL); set('#cc-m', okM);
  const todo = okN===2 && okL===2 && okM===2, marco = ccSt.el.querySelector('#cc-marco'), msg = ccSt.el.querySelector('#cc-msg');
  if (marco) marco.dataset.ok = todo ? '2' : (okN && okL ? '1' : '0');
  const txt = okL===0 ? (luz<70?'Falta luz: busca un lugar más iluminado'+(ccSt.track.getCapabilities?.().torch?' o prende la linterna':''):'Hay mucho brillo: inclina un poco el teléfono') : okM===0 ? 'Mantén el teléfono quieto' : okN===0 ? 'Acércate o aléjate un poco hasta que se vea nítido' : todo ? (ccPref.auto?'¡Perfecto! No te muevas…':'¡Listo! Toca el botón para tomar la foto') : 'Casi… mantén quieto un momento';
  if (msg && msg.textContent!==txt) msg.textContent = txt;
  if (todo){ ccSt.okDesde ||= Date.now(); const p = Math.min(1,(Date.now()-ccSt.okDesde)/1100); if (marco) marco.style.setProperty('--p', ccPref.auto ? p : 0); if (ccPref.auto && p>=1) ccCapturar(); }
  else { ccSt.okDesde = 0; if (marco) marco.style.setProperty('--p', 0); }
}
function ccCapturar(){
  const r = ccRect(); if (!r) return;
  const pad = 0.04, x = Math.max(0, r.x - r.w*pad), y = Math.max(0, r.y - r.h*pad), w = Math.min(r.v.videoWidth - x, r.w*(1+2*pad)), h = Math.min(r.v.videoHeight - y, r.h*(1+2*pad));
  const k = Math.min(1, 1800/Math.max(w,h)), cv = document.createElement('canvas'); cv.width = Math.round(w*k); cv.height = Math.round(h*k);
  cv.getContext('2d').drawImage(r.v, x, y, w, h, 0, 0, cv.width, cv.height);
  ccSt.foto = cv; navigator.vibrate?.(40); ccRevisar();
}
function ccRevisar(){
  const {el, foto} = ccSt, q = ccSt.q;
  const url = ccFinal().toDataURL('image/jpeg', .85);
  el.querySelector('video').hidden = true;
  el.querySelector('.cc-ui').innerHTML = `<div class="cc-top"><button type="button" class="cc-b" data-cc="repetir" aria-label="Volver a la cámara">${ccIco.x}</button><b>Revisa la foto</b><span style="width:44px"></span></div>
    <div class="cc-rev"><img src="${url}" alt="Foto del comprobante tomada"></div>
    <p class="cc-msg">¿Se leen bien el monto y el número? ${q.n<40?'<b style="color:#FFB020">La foto quedó algo borrosa.</b>':''}</p>
    <div class="cc-fmt"><button type="button" data-cc="realce" aria-pressed="${ccPref.realce}">Realzar texto ${ccPref.realce?'sí':'no'}</button></div>
    <div class="cc-bot"><button type="button" class="cc-btn" data-cc="repetir">Repetir</button><button type="button" class="cc-btn pri" data-cc="usar">Usar esta foto</button></div>`;
}
function ccFinal(){
  const src = ccSt.foto; if (!ccPref.realce) return src;
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const cx = cv.getContext('2d');
  cx.filter = 'grayscale(1) contrast(1.7) brightness(1.08)'; cx.drawImage(src,0,0); return cv;
}
function ccCerrar(){
  if (!ccSt) return; clearInterval(ccSt.timer); try { ccSt.stream.getTracks().forEach(t=>t.stop()); } catch(e){}
  ccSt.el.remove(); document.body.style.overflow = ''; ccSt = null;
}
async function ccClick(e){
  const b = e.target.closest('[data-cc]'); if (!b || !ccSt) return; const k = b.dataset.cc;
  if (k==='cerrar'){ ccCerrar(); }
  else if (k==='flash'){ ccSt.torch = !ccSt.torch; try { await ccSt.track.applyConstraints({advanced:[{torch:ccSt.torch}]}); } catch(err){ ccSt.torch = false; } ccPintar(); }
  else if (k==='fmt'){ ccPref.fmt = b.dataset.k; ccGuardarPref(); ccSt.okDesde = 0; ccPintar(); }
  else if (k==='auto'){ ccPref.auto = !ccPref.auto; ccGuardarPref(); ccSt.okDesde = 0; ccPintar(); }
  else if (k==='foto'){ ccCapturar(); }
  else if (k==='galeria'){ const id = ccSt.input.id.replace(/-cam$/,''), alt = document.getElementById(id); ccCerrar(); (alt||document.getElementById(id))?.click(); }
  else if (k==='repetir'){ ccSt.foto = null; ccSt.okDesde = 0; ccPintar(); }
  else if (k==='realce'){ ccPref.realce = !ccPref.realce; ccGuardarPref(); ccRevisar(); }
  else if (k==='usar'){
    const input = ccSt.input, cv = ccFinal();
    const blob = await new Promise(r=>cv.toBlob(r, 'image/jpeg', .88)); ccCerrar();
    try { const dt = new DataTransfer(); dt.items.add(new File([blob], 'comprobante.jpg', {type:'image/jpeg'})); input.files = dt.files; input.dispatchEvent(new Event('change', {bubbles:true})); }
    catch(err){ toast('No se pudo pasar la foto. Usa «Subir de galería».', 6000); }
  }
}
/* las etiquetas «Tomar foto» de comprobantes abren esta cámara; si el teléfono no la permite, se usa la cámara normal */
document.addEventListener('click', async e=>{
  const lb = e.target.closest('label[for$="-foto-cam"]'); if (!lb) return;
  const input = document.getElementById(lb.htmlFor); if (!input || DB.camGuia===false) return;
  e.preventDefault();
  const ok = await abrirCamComp(input);
  if (!ok) input.click();
}, true);
document.addEventListener('keydown', e=>{ const t = e.target; if (e.key!=='Enter' || !t.dataset || !(t.dataset.ctc || t.dataset.ctu)) return; e.preventDefault();
  const all = [...document.querySelectorAll('#cv-lista [data-ctc],#cv-lista [data-ctu]')], i = all.indexOf(t), nx = all[i+1]; if (nx){ nx.focus(); nx.select && nx.select(); nx.scrollIntoView({block:'center', behavior:'smooth'}); } else t.blur(); });
document.addEventListener('change', e=>{
  if (e.target.id==='sg-orden'){ sgSt.orden = e.target.value; sgGuardarCfg(); render(); return; }
  if (e.target.dataset && e.target.dataset.aCh==='ct-ord'){ ctRepOrden = e.target.value; render(); return; }
  if (e.target.id==='mapa-ruta'){ mapaRuta = e.target.value; mapaSel = null; if (mapaObj){ try { mapaObj.remove(); } catch(_){} mapaObj = null; } render(); return; }
  if (e.target.id==='trz-dia'){ trzDia = e.target.value || hoy(); render(); return; }
  if (e.target.id==='trz-vend'){ trzVend = e.target.value; render(); return; }
  { const t = e.target;
    if (t.dataset && (t.dataset.penv || t.dataset.pventa || t.dataset.pdisp)){
      const p = prod(t.dataset.penv || t.dataset.pventa || t.dataset.pdisp);
      if (p){ const d2 = t.dataset.pdisp ? parsePrecio(t.value) : 0;
        if (t.dataset.pdisp && !(d2>=1)){ t.value = p.disp; toast('Las unidades por envase deben ser 1 o más.'); return; }
        setComoViene(p, t.dataset.penv ? t.value : '', t.dataset.pventa ? t.value : '', d2); guardar();
        toast(p.desc+': '+envTit(p)+' x'+p.disp+' · '+VENTA_OPS.find(x=>x[0]===ventaDe(p))[1].toLowerCase()+'.'); }
      return;
    }
  }
  { const t = e.target; if (t.dataset && t.dataset.banco){ estadoPago(t.dataset.banco).banco = t.value; return; }
    if (t.dataset && t.dataset.rut){ const st = estadoPago(t.dataset.rut); st.rut = rutValido(t.value) ? rutFmt(t.value) : t.value.trim(); if (t.dataset.rut==='cb') renderCobro(); else render(); return; } }
  if (e.target.id==='pc-solo'){ pcSolo = e.target.checked; render(); return; }
  if (e.target.id==='guia-foto' && e.target.files[0]){ const f = e.target.files[0]; e.target.value=''; toast('Buscando el QR…'); qrDeArchivo(f).then(guiaQR, err=>toast(err.message||'No se pudo leer la foto.')); return; }
  if (e.target.id==='guia-pdf' && e.target.files[0]){ const f = e.target.files[0]; e.target.value=''; guiaDesdePDF(f); return; }
  if (e.target.id==='guia-vend' && guiaSt){ guiaSt.vid = e.target.value; return; }
  if (e.target.id==='guia-crear' && guiaSt){ guiaSt.crear = e.target.checked; return; }
  if (e.target.id==='bono-vend'){ bonoVid = e.target.value; render(); return; }
  if (e.target.dataset && e.target.dataset.bono){ const k = bonoVidAct()+'|'+bonoMes, o = ((DB.bonoAj ||= {})[k] ||= {}), raw = String(e.target.value).replace(/[$\s.]/g,'').replace(',','.'); if (raw==='') delete o[e.target.dataset.bono]; else if (!isNaN(+raw)) o[e.target.dataset.bono] = +raw; guardar(); render(); return; }
  if (e.target.dataset && e.target.dataset.bonovol){ const k = bonoVidAct()+'|'+bonoMes, o = ((DB.bonoAj ||= {})[k] ||= {}), raw = String(e.target.value).replace(/[$\s.]/g,'').replace(',','.'); (o.vol ||= {})[e.target.dataset.bonovol] = +raw||0; guardar(); render(); return; }
  if (e.target.id==='dash-vend'){ dashVend = e.target.value; dashPt = null; render(); return; }
  if (e.target.dataset && e.target.dataset.abqty){
    const n = Math.floor(Number(String(e.target.value).replace(/[^0-9]/g,''))||0);
    abastLinea(e.target.dataset.abqty, n, null, true); render(); if (!n) toast('Producto quitado del pedido.'); return;
  }
  if (esAdmin() && ['tra-on','tra-monto','tra-misma','tra-rutas','tra-diario'].includes(e.target.id)){ const R = trAut(), v = e.target;
    if (v.id==='tra-on') R.on = v.checked; else if (v.id==='tra-misma') R.mismaRuta = v.checked;
    else if (v.id==='tra-monto' || v.id==='tra-diario') R[v.id==='tra-monto'?'monto':'diario'] = Math.max(0, Math.round(Number(String(v.value).replace(/[^0-9]/g,''))||0));
    else R.rutas = String(v.value).toUpperCase().split(/[,;]+/).map(x=>x.replace(/\s+/g,'').replace(/[→>]/g,'-')).filter(x=>/^[^-]+-[^-]+$/.test(x));
    DB.trAut = R; guardar(); render(); toast('Reglas de autorización guardadas.'); return; }
  if (e.target.id==='qr-img-in'){ const f = e.target.files[0]; e.target.value = ''; if (f) qrDeArchivo(f).then(t=>t ? qrProcesar(t) : toast('No encontré un código QR en esa imagen.', 5000)).catch(()=>toast('No pude leer la imagen.')); return; }
  if (e.target.id==='vp-auto'){ DB.vpAuto = e.target.checked; guardar(); toast(e.target.checked?'Se anotará automáticamente.':'Solo se anotará con el botón «Lo pidió».'); return; }
  if (e.target.dataset && e.target.dataset.qty && carro){
    const t = e.target, p = prod(t.dataset.qty); if (!p) return;
    const it = carro.items[p.sku] || (carro.items[p.sku]={cant:0,modo:modoIni(p)});
    let n = Math.floor(Number(String(t.value).replace(/[^0-9]/g,''))||0);
    const av = n>it.cant ? avisoStock(p, n, it.modo) : '';
    if (av){ const s = stkVenta(p.sku); const max = Math.max(it.cant, Math.floor(Math.max(0,s.fisico)/unidadesItem(1,it.modo,p.disp))); const auto = carro.clienteId && !carro.editId && DB.vpAuto!==false; if (auto) anotarPerdida(p.sku, it.modo, 'intento', unidadesItem(n, it.modo, p.disp) - Math.max(0, s.fisico)); toast(av+(max>it.cant?' Se ajustó a '+max+'.':'')+(auto?' Lo que faltó quedó como venta perdida.':''), 5500); n = max; }
    it.cant = n; { const row = t.closest('.prod'); try { if (row && row.parentNode) row.outerHTML = filaProd(p); else render(); } catch(_){ render(); } } refrescarCarro(); return;
  }
  if (esAdmin() && e.target.id==='fc-salidas'){ const v = Math.round(Number(String(e.target.value).replace(/[^0-9]/g,''))||0); (DB.focoSalidas ||= {})[fcMesAct()] = v>0 ? Math.min(v,31) : 0; guardar(); render(); return; }
  if (esAdmin() && e.target.dataset && (e.target.dataset.fcnom || e.target.dataset.fcq)){ const f = fcFocos().find(x=>x.id===(e.target.dataset.fcnom||e.target.dataset.fcq)); if (f){ f[e.target.dataset.fcnom?'nombre':'q'] = String(e.target.value).trim().slice(0,80); if (e.target.dataset.fcnom) delete f.nomAuto;
    /* 2.107: «Mentos 13» → busca «Mentos» y toma 13 como meta de las rutas sin meta */
    const sp = e.target.dataset.fcq ? fcSepararMeta(f.q) : null; if (sp){ f.q = sp.q; f.metas ||= {}; fcRutasCli().forEach(r=>{ if (!(Number(f.metas[r])>0)) f.metas[r] = sp.meta; }); toast('Tomé '+sp.meta+' como meta y busco «'+sp.q+'».'); }
    guardar(); render(); } return; }
  if (esAdmin() && e.target.dataset && e.target.dataset.fcmeta){ const [fid, r] = e.target.dataset.fcmeta.split('|'), f = fcFocos().find(x=>x.id===fid); if (f){ const v = Math.round(Number(String(e.target.value).replace(/[^0-9]/g,''))||0); (f.metas ||= {})[r] = v; guardar(); render(); } return; }
  if (e.target.id==='meta-cob'){ const v = Math.round(Number(String(e.target.value).replace(/[^0-9]/g,''))); if (v>=1 && v<=100){ DB.metaCobPct = v; guardar(); render(); } else toast('Escribe un porcentaje entre 1 y 100.'); return; }
  if (e.target.id==='tr-ajuste'){ trSt.ajuste = e.target.checked; render(); }
  if (e.target.id==='tr-directo'){ trSt.directo = e.target.checked; render(); }
  if (e.target.id==='tr-dest'){ trSt.destino = e.target.value; render(); }
  if (e.target.id==='tr-par'){ const [o,d] = e.target.value.split('|'); if (o && d){ if (o!==trOri() && trAdmOri()){ trSt.origen = o; trSt.items = {}; } trSt.destino = d; trSt.qo = null; trSt.qd = null; render(); } }
  if (e.target.dataset && e.target.dataset.trq){ const sku = e.target.dataset.trq, it = trSt.items[sku] || (trSt.items[sku] = {cant:0}); it.cant = Math.max(0, Math.floor(Number(e.target.value)||0)); render(); }
  if (e.target.id==='tr-motivo') trSt.motivo = e.target.value;
  if (catSt && ['cat-cli','cat-vence','cat-agm','cat-agt','cat-sf','cat-fotos'].includes(e.target.id)){ const t = e.target; ({'cat-cli':()=>catSt.clienteId=t.value,'cat-vence':()=>catSt.vence=t.value||catSt.vence,'cat-agm':()=>catSt.ocultarAg=t.value==='oc','cat-agt':()=>catSt.txtAg=t.value.trim()||'Producto en tránsito a la sucursal','cat-sf':()=>catSt.soloFoto=t.checked,'cat-fotos':()=>catSt.fotos=t.checked})[t.id](); render(); }
  if (e.target.id==='p-entrega-f' && carro){ carro.entregaFecha = e.target.value; persistirBorrador(); }
  if (e.target.id==='p-fventa' && carro){ const v = e.target.value; carro.fVenta = v && v<=hoy() ? v : hoy(); persistirBorrador(); render(); }
  if (e.target.id==='c-vend' && e.target.value){ const v = vend(e.target.value), r = $('#c-ruta'); if (v&&v.ruta&&r&&[...r.options].some(o=>o.value===v.ruta||o.text===v.ruta)) r.value = v.ruta; }
  const t = e.target;
  if (t.dataset && t.dataset.foto && t.files[0]){
    const ctx = t.dataset.foto; const file = t.files[0]; t.value = '';
    comprimir(file).then(d=>{ const st_ = estadoPago(ctx); st_.foto = d; st_.fotoNueva = true; if (ctx==='cb') renderCobro(); else render(); }, err=>toast(err.message));
  }
  if (t.dataset && t.dataset.fpuno && t.files[0]){ const sku = t.dataset.fpuno, f = t.files[0]; t.value = ''; miniatura(f).then(d=>fpGuardar(sku,d)).then(()=>{ render(); toast('Foto guardada.'); }, err=>toast(err.message)); }
  if ((t.id==='fp-archivos' || t.id==='fp-carpeta') && t.files.length){ const fs = [...t.files]; t.value = ''; fpCargaMasiva(fs); }
  if (t.dataset && t.dataset.fpasoc!=null && t.value && fpSt && fpSt.pend){ const i = Number(t.dataset.fpasoc), x = fpSt.pend[i], sku = t.value; if (x){ fpGuardar(sku, x.d).then(()=>{ fpSt.pend.splice(i,1); fpSt.ok++; render(); toast('Foto asignada a '+(prod(sku)?.desc||sku)+'.'); }); } }
  if (t.id==='ver-fotos'){ DB.verFotos = t.checked; guardar(); render(); toast(t.checked?'Fotos de productos activadas.':'Fotos de productos ocultas.'); }
  if (t.id==='dev-foto' && t.files[0]){ const f = t.files[0]; t.value = ''; leerDevForm(); comprimir(f).then(d=>{ if (devSt){ devSt.foto = d; render(); toast('Foto lista.'); } }, err=>toast(err.message)); }
  if ((t.id==='aud-foto' || t.id==='aud-gal') && t.files[0]){ const f = t.files[0]; t.value = ''; leerAud(); comprimir(f).then(d=>{ if (audSt){ audSt.foto = d; pintarAud(); } }, err=>toast(err.message)); }
  if (t.dataset && t.dataset.docfoto && t.files[0]){
    const pid = t.dataset.docfoto, file = t.files[0]; t.value = '';
    comprimir(file).then(async d=>{ const p = DB.pedidos.find(x=>x.id===pid); if (!p) return; const fid = 'd_'+pid; await FOTOS.put(fid, d); p.docFotoId = fid; guardar(); render(); toast('Foto guardada en el documento.'); }, err=>toast(err.message));
  }
  if (t.dataset && t.dataset.cupon && t.files[0] && cajSt){ const file = t.files[0]; t.value = ''; comprimir(file).then(d=>{ cajSt.cupon = d; render(); }, err=>toast(err.message)); }
  if (t.dataset && t.dataset.caj && cajSt){ cajSt[t.dataset.caj] = t.value; }
  if (t.id==='vend-precio'){ DB.vendPrecio = t.checked; guardar(); render(); toast(t.checked?'Los vendedores pueden cambiar precios en el pedido.':'Solo el administrador cambia precios.'); }
  if (t.id==='precios-iva'){ DB.preciosConIva = t.checked; guardar(); render(); toast(t.checked?'Precios con IVA incluido.':'Precios netos: se suma IVA.'); }
  if (t.id==='stock-estricto'){ DB.stockEstricto = t.checked; guardar(); render(); toast(t.checked?'Venta bloqueada sin stock físico.':'Venta sin control de stock.'); }
  if (t.id==='ck-obligatorio'){ DB.ckObligatorio = t.checked; guardar(); render(); toast(t.checked?'Check List obligatorio: sin el de la semana no se abre la ruta.':'Check List apagado: ya no bloquea la ruta.'); }
  if (t.id==='imp-proto'){ DB.impresora.protocolo = t.value; guardar(); }
  if (t.id==='imp-ancho'){ DB.impresora.ancho = Number(t.value); guardar(); }
  if (t.id==='imp-acuse'){ DB.impresora.acuse = t.checked; guardar(); }
  if (t.id==='usuario'){ DB.actual=t.value; guardar(); carro=null; abSel=null; render(); }
  if (t.dataset && t.dataset.archivo){ leerArchivo(t.files[0], t.dataset.archivo); t.value=''; }
  if (t.dataset && t.dataset.map){ imp.map[t.dataset.map]=Number(t.value); render(); }
  if (t.id==='ruta-def'){ imp.rutaDef=t.value; render(); }
  if (t.dataset && t.dataset.fcat){ setFiltroCat(t.dataset.fcat,'cat',t.value); return; }
  if (t.dataset && t.dataset.ffam){ setFiltroCat(t.dataset.ffam,'fam',t.value); return; }
  if (t.id==='imp-unidad'){ imp.unidad=t.value; render(); }
  if (t.id==='imp-omitir'){ imp.omitirBaja=t.checked; render(); }
  if (t.id==='imp-ofauto'){ imp.ofAuto=t.checked; render(); }
  if (t.id==='imp-vend'){ imp.vendId=t.value; render(); }
  if (t.name==='politica'){ imp.politica=t.value; render(); }
  if (t.id==='respaldo-subir' && t.files[0]){
    subirRespaldo(t.files[0]); t.value='';
  }
});
document.addEventListener('submit', e=>{ e.preventDefault(); return unaVez('f:'+e.target.id, ()=>alEnviar(e)); });
async function alEnviar(e){
  const f = e.target;
  if (f.id==='f-guia-url'){ guiaQR($('#guia-url').value); return; }
  if (f.id==='f-bv-nube'){ await bvEntrarNube(f); return; }
  if (f.id==='f-nube'){ nubeForm(f, (e.submitter && e.submitter.dataset.v) || 'entrar'); return; }
  if (f.id==='f-login'){
    const us = norm($('#l-usuario').value), pin = $('#l-pin').value.trim(), err = $('#l-error');
    const bloq = INTENTOS[us]; if (bloq && bloq.hasta && Date.now()<bloq.hasta){ err.textContent = 'Demasiados intentos. Espera '+Math.ceil((bloq.hasta-Date.now())/60000)+' min y vuelve a intentar.'; return; }
    const u = DB.vendedores.find(v=>norm(v.usuario)===us);
    if (!u || !u.pinHash || u.pinHash!==hashPin(u.salt,pin)){
      const it = INTENTOS[us] = {n:((bloq&&!bloq.hasta)?bloq.n:0)+1}; if (it.n>=5){ it.hasta = Date.now()+5*60000; }
      const motivo = !u ? (us==='admin' && !DB.ejemplo ? 'El usuario «admin» solo existe en los datos de ejemplo. Entra con el usuario de administrador que se creó en este teléfono.' : 'No existe el usuario «'+$('#l-usuario').value.trim()+'» en este teléfono. Revisa que esté bien escrito.')
        : !u.pinHash ? 'Este usuario todavía no tiene contraseña. Pídele al administrador que se la asigne.'
        : 'Contraseña incorrecta para «'+(u.usuario||us)+'».'+(u.rol!=='admin' && u.ruta ? ' Las rutas usan su código como contraseña (ej. '+u.ruta+').' : '');
      guardarSes(); err.textContent = it.hasta ? 'Demasiados intentos. Espera 5 minutos.' : motivo+(it.n>=3?' Te quedan '+(5-it.n)+' intentos.':'');
      $('#l-pin').value=''; $('#l-pin').focus(); return;
    }
    if (!u.activo){ err.textContent = 'Este usuario está desactivado. Habla con el administrador.'; return; }
    entrar(u); return;
  }
  if (f.id==='f-recup'){
    const us = norm($('#r-usuario').value), cod = limpiaRec($('#r-codigo').value), pin = $('#r-pin').value.trim(), pin2 = $('#r-pin2').value.trim(), err = $('#r-error');
    const k = 'rec:'+us, bloq = INTENTOS[k];
    if (bloq && bloq.hasta && Date.now()<bloq.hasta){ err.textContent = 'Demasiados intentos. Espera '+Math.ceil((bloq.hasta-Date.now())/60000)+' min.'; return; }
    const u = DB.vendedores.find(v=>norm(v.usuario)===us && v.rol==='admin');
    if (!u || !u.recHash || cod.length!==12 || u.recHash!==hashPin(u.recSalt, cod)){
      const it = INTENTOS[k] = {n:((bloq&&!bloq.hasta)?bloq.n:0)+1}; if (it.n>=5) it.hasta = Date.now()+15*60000; guardarSes();
      err.textContent = it.hasta ? 'Demasiados intentos. Espera 15 minutos.' : (u && !u.recHash ? 'Este administrador no generó código de recuperación. Pide a otro administrador que restablezca tu contraseña.' : 'Usuario o código de recuperación incorrecto.'); return;
    }
    if (!pinValido(pin)){ err.textContent = 'La contraseña debe tener entre 3 y 12 letras o números.'; return; }
    if (pin.toUpperCase()!==pin2.toUpperCase()){ err.textContent = 'Las contraseñas no coinciden.'; return; }
    u.salt = uid(); u.pinHash = hashPin(u.salt, pin); delete u.recHash; delete u.recSalt; delete u.recFecha;
    delete INTENTOS[k]; delete INTENTOS[us]; guardarSes(); guardar(); olvido = false;
    entrar(u); toast('Contraseña cambiada. El código ya se usó: genera uno nuevo en Perfil.'); return;
  }
  if (f.id==='f-setup'){
    const nombre=$('#s-nombre').value.trim(), usuario=norm($('#s-usuario').value), pin=$('#s-pin').value.trim(), pin2=$('#s-pin2').value.trim(), err=$('#s-error');
    if (!nombre || !usuario){ err.textContent='Completa nombre y usuario.'; return; }
    if (!pinValido(pin)){ err.textContent='La contraseña debe tener entre 3 y 12 letras o números.'; return; }
    if (pin.toUpperCase()!==pin2.toUpperCase()){ err.textContent='Las contraseñas no coinciden.'; return; }
    const ex = DB.vendedores.find(v=>norm(v.usuario)===usuario);
    const salt = uid(); const datos = {nombre, usuario, rol:'admin', salt, pinHash:hashPin(salt,pin), activo:true};
    let u; if (ex){ Object.assign(ex, datos); u = ex; } else { u = Object.assign({id:uid(),rut:'',fono:'',correo:'',ruta:DB.rutas[0]||'',meta:0,permisos:{pedidos:true,cobrar:true,stock:true,descuentos:true}}, datos); DB.vendedores.push(u); }
    DB.ejemplo = false; guardar(); toast('Administrador creado.'); entrar(u); return;
  }
  if (f.id==='f-prod-nuevo'){
    const sku = $('#pn-sku').value.trim(), desc = $('#pn-desc').value.trim(), cat = $('#pn-cat').value.trim(), fam = $('#pn-fam').value.trim();
    const disp = parsePrecio($('#pn-disp').value), precio = parsePrecio($('#pn-precio').value);
    if (!sku){ toast('Falta el SKU.'); return; }
    if (prod(sku)){ toast('Ya existe un producto con el SKU '+sku+'.'); return; }
    if (!desc){ toast('Falta la descripción.'); return; }
    if (!disp || disp<1){ toast('La cantidad por display debe ser 1 o más.'); return; }
    if (!precio || precio<=0){ toast('Escribe el precio.'); return; }
    const np = Object.assign({sku, desc, disp, precio, cajaOk:true, alta:new Date().toISOString(), editado:new Date().toISOString()}, cat?{cat}:{}, fam?{fam}:{}); setComoViene(np, $('#pn-env').value, $('#pn-venta').value); DB.productos.push(np);
    guardar(); prodNuevo = false; qProd = ''; catProd = ''; render();
    toast('Producto agregado: '+desc+' ('+clp(precio)+' c/u).'); return;
  }
  if (f.id==='f-prod'){
    const p = prod(f.dataset.sku); if (!p) return;
    const desc = $('#pe-desc').value.trim(), disp = parsePrecio($('#pe-disp').value), precio = parsePrecio($('#pe-precio').value);
    const ofTxt = $('#pe-oferta').value.trim(), oferta = ofTxt ? parsePrecio(ofTxt) : 0, hasta = $('#pe-hasta').value;
    if (!desc){ toast('Falta la descripción.'); return; }
    if (!disp || disp<1){ toast('La cantidad por display debe ser 1 o más.'); return; }
    if (!precio || precio<=0){ toast('Escribe el precio normal.'); return; }
    if (ofTxt && (!oferta || oferta<=0)){ toast('El precio oferta no es un número válido.'); return; }
    if (oferta && oferta>=precio){ toast('El precio oferta debe ser menor al precio normal.'); return; }
    if (hasta && hasta<hoy()){ toast('La fecha de término ya pasó.'); return; }
    const pnT = $('#pe-pn').value.trim(), pmT = $('#pe-pm').value.trim(), pn = parsePrecio(pnT)||0, pm = parsePrecio(pmT)||0;
    if ((pnT||pmT) && !(pn>=2 && pm>=1 && pm<pn)){ toast('Promoción: «lleva» debe ser 2 o más y «paga» menor que «lleva» (ej: lleva 3, paga 2).'); return; }
    const vdT = $('#pe-vd').value.trim(), vpT = $('#pe-vp').value.trim(), vd = parsePrecio(vdT)||0, vpp = parsePrecio(vpT)||0, ve = $('#pe-ve').value==='unidad' ? 'unidad' : 'display';
    if ((vdT||vpT) && !(vd>=1 && vpp>0)){ toast('Precio por volumen: escribe desde qué cantidad y el precio por unidad.'); return; }
    if (vpp && vpp>=precio){ toast('El precio por volumen debe ser menor al precio normal.'); return; }
    const eanV = String($('#pe-ean').value||'').replace(/[^0-9A-Za-z]+/g,' ').trim();
    if (eanV){ const otro = DB.productos.find(x=>x.sku!==p.sku && eanV.split(' ').some(e=>String(x.ean||'').split(' ').includes(e))); if (otro){ toast('Ese código de barras ya está en «'+otro.desc+'».', 6000); return; } }
    const costo = parsePrecio($('#pe-costo').value)||0;
    const antes = p.precio;
    Object.assign(p, {desc, disp, precio, cajaOk:true});
    setComoViene(p, $('#pe-env').value, $('#pe-venta').value);
    if (pn) p.promo = {n:pn, m:pm}; else delete p.promo;
    if (vd && vpp) p.vol = {desde:vd, en:ve, precio:vpp}; else delete p.vol;
    if (eanV) p.ean = eanV; else delete p.ean;
    if (costo>0) p.costo = costo; else delete p.costo;
    { const cat = $('#pe-cat').value.trim(); if (cat) p.cat = cat; else delete p.cat; const fam = $('#pe-fam').value.trim(); if (fam) p.fam = fam; else delete p.fam; }
    if (p.ofertaAuto && (oferta!==p.oferta || precio!==p.ofertaAuto.antes)) delete p.ofertaAuto;
    if (oferta){ p.oferta = oferta; if (hasta) p.ofertaHasta = hasta; else delete p.ofertaHasta; } else { delete p.oferta; delete p.ofertaHasta; }
    p.editado = new Date().toISOString(); guardar(); prodEdit = null; render();
    toast(oferta ? 'Oferta guardada: '+p.desc+' −'+pctTxt(pctDesc(precio,oferta))+' ('+clp(oferta)+' c/u)'+(hasta?' hasta el '+fechaDMA(hasta):'')+'.' : (antes!==precio?'Precio actualizado: '+clp(antes)+' → '+clp(precio)+'.':'Producto guardado.'));
    return;
  }
  if (f.id==='f-caja'){
    const err = validarCaja(cajSt); if (err){ toast(err); return; }
    const m = parsePrecio(cajSt.monto); const saldo = cajaResumen(DB.actual).saldo;
    if (m>saldo){ confirmar('La caja quedaría en negativo', 'Tienes '+clp(saldo)+' en efectivo y estás registrando '+clp(m)+'. ¿Registrar igual?', guardarCaja, 'Registrar igual'); return; }
    await guardarCaja(); return;
  }
  if (f.id==='f-emp'){
    Object.assign(DB.empresa, {razon:$('#e-razon').value.trim(), rut:$('#e-rut').value.trim(), giro:$('#e-giro').value.trim(), dir:$('#e-dir').value.trim(), comuna:$('#e-comuna').value.trim(), fono:$('#e-fono').value.trim(), web:($('#e-web')?.value||'').trim(), bodega:($('#e-bodega')?.value||'').trim()});
    guardar(); toast('Datos de la empresa guardados.'); return;
  }
  if (f.id==='f-pin'){
    const u = sesionUser(); const a=$('#pin-act').value.trim(), n=$('#pin-new').value.trim(), n2=$('#pin-new2').value.trim();
    if (u.pinHash!==hashPin(u.salt,a)){ toast('La contraseña actual no es correcta.'); return; }
    if (!pinValido(n)){ toast('La contraseña nueva debe tener entre 3 y 12 letras o números.'); return; }
    if (n.toUpperCase()!==n2.toUpperCase()){ toast('Las contraseñas nuevas no coinciden.'); return; }
    u.salt = uid(); u.pinHash = hashPin(u.salt,n); guardar(); f.reset(); toast('Contraseña cambiada.'); return;
  }
  if (f.id==='f-merma'){
    const p = prod($('#mer-sku').value); if (!p){ toast('Elige el producto.'); return; }
    const cant = parsePrecio($('#mer-cant').value), modo = $('#mer-modo').value, tipo = $('#mer-tipo').value;
    if (!cant || cant<=0){ toast('Escribe la cantidad.'); return; }
    const uds = unidadesItem(cant, modo, p.disp), s = stk(DB.actual, p.sku);
    if (stockEstricto() && uds > s.fisico){ toast('Solo tienes '+s.fisico.toLocaleString('es-CL')+' un de este producto en stock.'); return; }
    const id = uid(); movStock(DB.actual, p.sku, 'merma', -uds, 0, id, MERMA_TIPOS[tipo]);
    (DB.mermas ||= []).push({id, fecha:new Date().toISOString(), vendedorId:DB.actual, sku:p.sku, desc:p.desc, uds, tipo, clienteId:$('#mer-cli').value||'', nota:$('#mer-nota').value.trim(), costo:p.costo||0, precio:p.precio});
    guardar(); render(); toast('Registrado: '+uds.toLocaleString('es-CL')+' un de '+p.desc+' ('+MERMA_TIPOS[tipo].toLowerCase()+'). Stock rebajado.', 5000); return;
  }
  if (f.id==='f-cli'){
    const dias = [...document.querySelectorAll('input[name="c-dia"]:checked')].map(i=>Number(i.value));
    const d = {nombre:$('#c-nombre').value.trim(), codigo:$('#c-codigo').value.trim(), rut:$('#c-rut').value.trim(), dir:$('#c-dir').value.trim(), comuna:$('#c-comuna').value, fono:'', giro:$('#c-giro').value.trim(), ruta:$('#c-ruta').value, vendedorId:$('#c-vend').value||'', credito:Number($('#c-cred').value), limite:(parsePrecio($('#c-limite').value)||0), dias, modificado:new Date().toISOString()};
    if (!d.nombre){ toast('Falta el nombre del cliente.'); return; }
    const dup = DB.clientes.find(x=>x.id!==editCli && cliKey(x)===cliKey(d));
    if (dup){ toast('Ya existe «'+dup.nombre+'» con esa misma dirección. Para otra sucursal usa una dirección distinta.'); $('#c-dir').focus(); return; }
    const fo = fonoStd($('#c-fono').value); if (fo===null){ toast('Revisa el teléfono: debe tener 9 dígitos, ej. +56 9 1234 5678.'); $('#c-fono').focus(); return; } d.fono = fo;
    if (editCli){ Object.assign(cli(editCli), d); editCli=null; toast('Cliente actualizado.'); }
    else { d.creado = d.modificado; DB.clientes.push(Object.assign({id:uid()}, d)); toast(d.nombre+' agregado'+(dias.length?' ('+textoDias(dias)+')':'')+'.'); }
    guardar(); render();
  }
  if (f.classList && f.classList.contains('f-comp')){
    const c = cli(f.dataset.id); if (!c) return;
    const fecha = $('#cp-fecha').value, monto = parsePrecio($('#cp-monto').value)||0, nota = $('#cp-nota').value.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)){ toast('Elige la fecha en que prometió pagar.'); $('#cp-fecha').focus(); return; }
    c.compromiso = {fecha, monto, nota, vid:DB.actual, creado:new Date().toISOString()}; cobComp = null; guardar(); render(); toast('Compromiso guardado: '+txtComp(c)+'.'); return;
  }
  if (f.id==='f-correo'){
    const para = $('#co-para').value.trim(), url = $('#co-url').value.trim();
    if (para && !paraValido(para)){ toast('Revisa los correos: deben ser como nombre@dominio.cl, separados por coma.'); $('#co-para').focus(); return; }
    if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)){ toast('La URL debe ser la de la aplicación web de Google y terminar en /exec.', 6000); $('#co-url').focus(); return; }
    const clave = ($('#co-clave')?.value||'').trim();
    if (clave && !/^[\w-]{8,64}$/.test(clave)){ toast('La clave debe tener entre 8 y 64 letras o números, sin espacios.'); $('#co-clave').focus(); return; }
    const c = (DB.correoCierre ||= {}); c.para = para; c.url = url; if (clave) c.clave = clave;
    (DB.empresa ||= {}).centro = ($('#co-centro')?.value||'').trim().toUpperCase(); { const mt = parseInt($('#co-meta')?.value,10); DB.metaEfectividad = mt>=1 && mt<=100 ? mt : 70; }
    if (!c.clave) c.clave = Array.from(crypto.getRandomValues(new Uint8Array(12)), b=>b.toString(16).padStart(2,'0')).join('');
    guardar(); render(); toast(correoListo() ? 'Listo. Prueba con «Enviar correo de prueba».' : 'Guardado. Falta '+(!para?'el correo':'la URL del script')+'.', 5000); return;
  }
  if (f.id==='f-sol'){ const x = (DB.venc||[]).find(v=>v.id===f.dataset.id), p = x && prod(x.sku); if (!p) return;
    const uds = parseEntero($('#so-uds').value)||0, sug = parseEntero($('#so-sug').value)||0; if (sug && sug>=p.precio){ toast('El precio sugerido debe ser menor al de lista ('+clp(p.precio)+').'); return; }
    const u = yo(), n = (DB.solOfertas||[]).filter(s=>s.vid===DB.actual).length+1;
    (DB.solOfertas ||= []).push({id:uid(), nro:'SO-'+(u.ruta||'X')+'-'+String(n).padStart(4,'0'), fecha:new Date().toISOString(), vid:DB.actual, vencId:x.id, sku:p.sku, desc:p.desc, uds, vence:x.fecha, ...(x.elab?{elab:x.elab}:{}), precio:p.precio, sugerido:sug, nota:($('#so-nota').value||'').trim(), estado:'pendiente'});
    solSt.vencId = null; guardar(); render(); toast('Solicitud creada. Toca «Enviar por WhatsApp» para mandarla al administrador.', 5000); return; }
  if (f.id==='f-fl-corr'){
    if (!esAdmin()) return;
    const h = DB.ck.historial.find(x=>x.id===f.dataset.id); if (!h) return;
    const km = kmDe($('#fl-km').value), mot = $('#fl-mot').value.trim();
    if (!km){ toast('Escribe el kilometraje correcto.'); $('#fl-km').focus(); return; }
    if (!mot){ toast('Escribe el motivo de la corrección (queda registrado).'); $('#fl-mot').focus(); return; }
    h.kmCorr = { km, motivo:mot, por:DB.actual, fecha:new Date().toISOString() };
    flotaCorr = null; guardar(); render(); toast('Kilometraje corregido a '+kmTxt(km)+'. Queda registrado.'); return;
  }
  if (f.id==='f-venc-prod'){
    const p = prod(f.dataset.sku); if (!p) return;
    const fecha = $('#pv-fecha').value, elab = $('#pv-elab').value || '', cant = parseInt(String($('#pv-cant').value).replace(/\D/g,''),10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)){ toast('Falta la fecha de vencimiento.'); $('#pv-fecha').focus(); return; }
    if (elab && (elab>=fecha || elab>hoy())){ toast(elab>hoy()?'La fecha de elaboración no puede ser futura.':'La elaboración debe ser anterior al vencimiento.'); $('#pv-elab').focus(); return; }
    (DB.venc ||= []).push({id:uid(), vid:DB.actual, sku:p.sku, ...(elab?{elab}:{}), fecha, cant: cant>0 ? cant : 0, creado:new Date().toISOString()});
    prodVenc = null; guardar(); render(); toast(p.desc+': '+txtVence(fecha)+(vencPideOferta((DB.venc||[]).slice(-1)[0])?' · conviene pedir oferta (Mi stock).':'.'), 5000); return;
  }
  if (f.id==='f-venc-ed'){
    const x = (DB.venc||[]).find(v=>v.id===f.dataset.id); if (!x){ vencEd = null; render(); return; }
    const fecha = $('#ve-fecha').value, cant = parseInt(String($('#ve-cant').value).replace(/\D/g,''),10), nota = $('#ve-nota').value.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)){ toast('Falta la fecha de vencimiento.'); $('#ve-fecha').focus(); return; }
    const elab = ($('#ve-elab')?.value||'');
    if (elab && (elab>=fecha || elab>hoy())){ toast(elab>hoy()?'La fecha de elaboración no puede ser futura.':'La elaboración debe ser anterior al vencimiento.'); $('#ve-elab').focus(); return; }
    const antes = {fecha:x.fecha, cant:x.cant||0};
    if (elab) x.elab = elab; else delete x.elab;
    x.fecha = fecha; x.cant = cant>0 ? cant : 0; if (nota) x.nota = nota; else delete x.nota; x.editado = new Date().toISOString();
    const nS = solActualizarPorVenc(x, antes);
    vencEd = null; guardar(); render();
    toast(((prod(x.sku)||{}).desc||x.sku)+': '+txtVence(fecha)+'.'+(nS?' '+(nS===1?'La solicitud de oferta también se actualizó':'Las '+nS+' solicitudes de oferta también se actualizaron')+(nS&&solReenviar(x.id)?': reenvíala al administrador.':'.'):''), 6000); return;
  }
  if (f.id==='f-venc'){
    const t = $('#vc-prod').value.trim(), fecha = $('#vc-fecha').value, cant = parseEntero ? parseEntero($('#vc-cant').value) : parseInt($('#vc-cant').value,10);
    const sku0 = t.split(' · ')[0].trim(); const p = prod(sku0) || DB.productos.find(x=>norm(x.desc)===norm(t)) || (()=>{ const m = DB.productos.filter(x=>norm(textoBusq(x)).includes(norm(t))); return m.length===1 ? m[0] : null; })();
    if (!p){ toast('Elige el producto de la lista (escribe parte del nombre o el SKU).'); $('#vc-prod').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)){ toast('Falta la fecha de vencimiento.'); $('#vc-fecha').focus(); return; }
    const elab = ($('#vc-elab')?.value||'');
    if (elab && (elab>=fecha || elab>hoy())){ toast(elab>hoy()?'La fecha de elaboración no puede ser futura.':'La elaboración debe ser anterior al vencimiento.'); $('#vc-elab').focus(); return; }
    (DB.venc ||= []).push({id:uid(), vid:DB.actual, sku:p.sku, ...(elab?{elab}:{}), fecha, cant: cant>0 ? cant : 0, creado:new Date().toISOString()});
    vencAdd = false; guardar(); render(); toast(p.desc+': '+txtVence(fecha)+'.'); return;
  }
  if (f.id==='f-ven'){
    const d = {nombre:$('#v-nombre').value.trim(), rut:$('#v-rut').value.trim(), fono:$('#v-fono').value.trim(), correo:$('#v-correo').value.trim(), unired:($('#v-unired')?.value||'').trim(), meta:parsePrecio($('#v-meta').value)||0, metaMes:parsePrecio($('#v-metames')?.value||'')||0, comPct:Math.max(0, Math.min(100, parseFloat(String($('#v-com')?.value||'').replace(',','.'))||0)), ruta:rutaElegida||DB.rutas[0]||'C1',
      permisos:{pedidos:$('#p-pedidos').checked,cobrar:$('#p-cobrar').checked,stock:$('#p-stock').checked,descuentos:$('#p-descuentos').checked}};
    if (!d.nombre){ toast('Falta el nombre del vendedor.'); return; }
    d.rol = $('#v-rol').value; const actual = editVen ? vend(editVen) : null;
    const tomado = u => DB.vendedores.some(x=>x.id!==editVen && norm(x.usuario)===norm(u));
    const escrito = $('#v-usuario').value.trim().toUpperCase();
    d.usuario = escrito || (actual ? actual.usuario : (tomado(d.ruta) ? slugUsuario(d.nombre) : d.ruta));
    let pin = $('#v-pin').value.trim();
    if (!actual && !pin) pin = d.ruta;
    if (tomado(d.usuario)){ toast('El usuario "'+d.usuario+'" ya existe. Elige otro.'); return; }
    if (pin && !pinValido(pin)){ toast('La contraseña debe tener entre 3 y 12 letras o números.'); return; }
    if (actual && actual.rol==='admin' && d.rol!=='admin' && DB.vendedores.filter(x=>x.rol==='admin'&&x.activo&&x.id!==actual.id).length===0){ toast('Debe quedar al menos un administrador.'); return; }
    if (pin){ d.salt = uid(); d.pinHash = hashPin(d.salt, pin); }
    if (!DB.rutas.includes(d.ruta)) DB.rutas.push(d.ruta);
    if (editVen){ Object.assign(actual, d); editVen=null; toast('Vendedor actualizado.'+(pin?' Contraseña nueva guardada.':'')); }
    else { const nv = Object.assign({id:uid(),activo:true}, d); DB.vendedores.push(nv); toast(d.nombre+' agregado. Entra con usuario '+d.usuario+(pin.toUpperCase()===d.ruta?' y contraseña '+d.ruta:'')+'.'); }
    rutaElegida = null; guardar(); render();
  }
  if (f.id==='f-ck'){
    const pregs = preguntasCk(); const resp = []; const faltan = [];
    pregs.forEach(q=>{
      const name = 'ck-'+q.id; let valor;
      if (q.tipo==='casillas') valor = [...f.querySelectorAll(`[name="${name}"]:checked`)].map(i=>i.value);
      else if (q.tipo==='radio' && f.querySelector(`input[name="${name}"]`)) valor = f.querySelector(`input[name="${name}"]:checked`)?.value || '';
      else valor = (f.querySelector(`[name="${name}"]`)?.value || '').trim();
      const vacio = Array.isArray(valor) ? !valor.length : !valor;
      if (q.req && vacio) faltan.push(q.titulo);
      resp.push({id:q.id, titulo:q.titulo, valor: Array.isArray(valor) ? valor.join(', ') : valor, lista: Array.isArray(valor) ? valor : null});
    });
    if (faltan.length){ toast('Falta responder: '+faltan.slice(0,2).join(', ')+(faltan.length>2?' y '+(faltan.length-2)+' más':'')+'.'); return; }
    { const ek = ckValidarKm(f); if (ek){ toast(ek, 7000); return; } }
    { const mot = ((f.querySelector('#ck-km-motivo')||{}).value||'').trim(), ro = resp.find(r=>/observaci/i.test(r.titulo||''));
      if (mot && ro) ro.valor = (ro.valor ? ro.valor+' · ' : '')+'Salto de odómetro: '+mot; }
    const h = {id:uid(), fecha:new Date().toISOString(), vendedorId:DB.actual, respuestas:resp.map(({id,titulo,valor,lista})=>({id,titulo,valor,lista})), formId:(ckCfg()||{}).formId, fallas: resp.filter((r,i)=>(pregs[i].opciones||[]).length && CK_MALO.test(r.valor)).length, envio: ckCfg() ? 'pendiente' : 'local'};
    await ckGuardarExtrasKm(h, f);
    DB.ck.historial.unshift(h); DB.ck.historial = DB.ck.historial.slice(0,200);
    if (ckCfg()){
      const params = []; resp.forEach(r=>{ if (r.lista) r.lista.forEach(v=>params.push(['entry.'+r.id, v])); else if (r.valor) params.push(['entry.'+r.id, r.valor]); });
      DB.ck.cola.push({id:h.id, formId:ckCfg().formId, params});
      guardar();
      const n = await enviarCola();
      toast((n ? 'Check list guardado y enviado al formulario.' : 'Check list guardado. Se enviará cuando haya señal.')+(jornadaAbierta()?'':' Ya puedes abrir la ruta.'));
    } else { guardar(); toast('Check list guardado.'+(jornadaAbierta()?'':' Ya puedes abrir la ruta.')); }
    render();
  }
}
document.addEventListener('dragover', e=>{ const d=e.target.closest&&e.target.closest('[data-drop]'); if(d){e.preventDefault(); d.classList.add('over');} });
document.addEventListener('dragleave', e=>{ const d=e.target.closest&&e.target.closest('[data-drop]'); if(d) d.classList.remove('over'); });
document.addEventListener('drop', e=>{ const d=e.target.closest&&e.target.closest('[data-drop]'); if(d){ e.preventDefault(); d.classList.remove('over'); leerArchivo(e.dataTransfer.files[0], d.dataset.drop); } });


/* Etiqueta cada celda con el título de su columna (para mostrar las tablas como tarjetas en el teléfono) */
function etiquetarTablas(){
  document.querySelectorAll('.table-wrap table').forEach(t=>{
    const hs = t.tHead && t.tHead.rows[0] ? [...t.tHead.rows[0].cells].map(h=>h.textContent.trim()) : [];
    t.querySelectorAll('tbody tr').forEach(tr=>[...tr.cells].forEach((td,i)=>{ if (hs[i] && td.dataset.l!==hs[i]) td.dataset.l = hs[i]; if (!(td.firstElementChild && td.firstElementChild.classList.contains('v') && td.childNodes.length===1)){ const w = document.createElement('span'); w.className='v'; while (td.firstChild) w.appendChild(td.firstChild); td.appendChild(w); } }));
  });
}
{ let pend = false; new MutationObserver(()=>{ if (pend) return; pend = true; requestAnimationFrame(()=>{ pend = false; etiquetarTablas(); }); }).observe(document.body,{childList:true,subtree:true}); }

