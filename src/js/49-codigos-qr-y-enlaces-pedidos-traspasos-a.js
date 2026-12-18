/* ================= 2.113: Códigos QR y enlaces (pedidos, traspasos, acuses, autorizaciones, firma y paso de datos) =================
   Formato: «#q=<carga>» donde carga = "Z"+base64url(deflate-raw(JSON)) o "J"+base64url(JSON).
   Sobre: {k:tipo, v:1, id, ts, de:{id,n,r,rol}, d:datos, pk?:llave pública, s?:firma}
   Tipos: tr traspaso · ac acuse de recibo · sa solicitud de autorización · au autorización · pe pedido */
/* Enlaces y QR siempre apuntan al dominio oficial de Rumbo (no al sitio viejo ni a una copia local) */
const APP_URL = (SITIO.dominios||[]).includes(location.hostname) ? location.origin + location.pathname : 'https://'+SITIO.dominios[0]+'/';
const QR_MAX = 2200;
const u8 = s => new TextEncoder().encode(s), de8 = b => new TextDecoder().decode(b);
function b64u(b){ let s = ''; for (let i=0;i<b.length;i+=0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i+0x8000)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function deb64u(s){ s = String(s).replace(/-/g,'+').replace(/_/g,'/'); while (s.length%4) s += '='; const r = atob(s), b = new Uint8Array(r.length); for (let i=0;i<r.length;i++) b[i] = r.charCodeAt(i); return b; }
async function zipB(b){ if (!window.CompressionStream) return null; return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
async function unzipB(b){ return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
async function qrCodificar(obj){ const raw = u8(JSON.stringify(obj)), z = await zipB(raw).catch(()=>null); return z && z.length < raw.length ? 'Z'+b64u(z) : 'J'+b64u(raw); }
const qrCodificarSync = obj => 'J'+b64u(u8(JSON.stringify(obj)));
async function qrDecodificar(c){ c = String(c||'').trim(); const t = c[0], b = deb64u(c.slice(1)); return JSON.parse(de8(t==='Z' ? await unzipB(b) : b)); }
const qrUrl = carga => APP_URL + '#q=' + carga;

/* ---------- Firma (Ed25519 del teléfono) ---------- */
const KEY_LLAVE = KEY + '_llave';
let _llave = null;
async function miLlave(){
  if (_llave) return _llave;
  if (!crypto?.subtle) return null;
  try {
    let g = null; try { g = JSON.parse(localStorage.getItem(KEY_LLAVE)||'null'); } catch(e){}
    if (g && g.sk && g.pk){ const priv = await crypto.subtle.importKey('pkcs8', deb64u(g.sk), {name:'Ed25519'}, false, ['sign']); return _llave = {priv, pk:g.pk, kf:g.kf}; }
    const k = await crypto.subtle.generateKey({name:'Ed25519'}, true, ['sign','verify']);
    const pk = b64u(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), sk = b64u(new Uint8Array(await crypto.subtle.exportKey('pkcs8', k.privateKey)));
    const kf = await huella(pk); localStorage.setItem(KEY_LLAVE, JSON.stringify({pk, sk, kf, desde:new Date().toISOString()}));
    return _llave = {priv:k.privateKey, pk, kf};
  } catch(e){ return null; }
}
async function huella(pk){ const h = new Uint8Array(await crypto.subtle.digest('SHA-256', deb64u(pk))); return [...h.slice(0,4)].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase().replace(/(.{4})/,'$1-'); }
const sobreTexto = e => JSON.stringify({k:e.k, v:e.v, id:e.id, ts:e.ts, de:e.de, d:e.d});
async function firmar(e){ const L = await miLlave(); if (!L) return e; try { e.pk = L.pk; e.s = b64u(new Uint8Array(await crypto.subtle.sign({name:'Ed25519'}, L.priv, u8(sobreTexto(e))))); } catch(_){} return e; }
/* Resultado: ok (llave conocida), nueva (primera vez), cambio (la llave de ese vendedor cambió), mala (no cuadra), sin (sin firma) */
async function verificar(e){
  if (!e.s || !e.pk) return {est:'sin'};
  let ok = false; try { const k = await crypto.subtle.importKey('raw', deb64u(e.pk), {name:'Ed25519'}, false, ['verify']); ok = await crypto.subtle.verify({name:'Ed25519'}, k, deb64u(e.s), u8(sobreTexto(e))); } catch(_){ return {est:'sin', nota:'Este teléfono no puede revisar firmas'}; }
  if (!ok) return {est:'mala'};
  const kf = await huella(e.pk), mia = (await miLlave())?.pk === e.pk, con = (DB.llaves||{})[e.de?.id];
  if (mia) return {est:'ok', kf, mia:true};
  if (!con) return {est:'nueva', kf};
  return con.pk === e.pk ? {est:'ok', kf} : {est:'cambio', kf, antes:con.kf};
}
function confiarLlave(e, ver){ if (!e.pk || !e.de?.id || ver.est==='mala') return; (DB.llaves ||= {})[e.de.id] = {pk:e.pk, kf:ver.kf, nombre:e.de.n||'', ruta:e.de.r||'', rol:e.de.rol||'', desde:new Date().toISOString()}; guardar(); }
const FIRMA_TX = {ok:['🔏','Firmado','ok'], nueva:['🔏','Firmado · primera vez que se recibe de este teléfono','nueva'], cambio:['⚠️','La llave de este vendedor cambió (¿teléfono nuevo?)','cambio'], mala:['⛔','Firma NO válida: el contenido fue alterado','mala'], sin:['○','Sin firma (enlace de WhatsApp o teléfono antiguo)','sin']};
const firmaHtml = (v, e) => { const [ic,tx,k] = FIRMA_TX[v.est]||FIRMA_TX.sin; return `<div class="qx-firma ${k}"><b>${ic} ${tx}</b>${e?.de?`<span>${esc(e.de.n||'')}${e.de.r?' · '+esc(e.de.r):''}${v.kf?' · llave '+esc(v.kf):''}</span>`:''}${v.antes?`<span>Antes: ${esc(v.antes)}</span>`:''}</div>`; };

async function qrSobre(k, d){
  const u = yo() || {}, e = {k, v:1, id:uid(), ts:Date.now(), de:{id:DB.actual, n:u.nombre||'', r:u.ruta||'', rol:u.rol||''}, d};
  return qrCodificar(await firmar(e));
}

/* ---------- Dibujo del QR ---------- */
function qrMatriz(texto, ecc='M'){ const q = qrcode(0, ecc); q.addData(texto, 'Byte'); q.make(); return q; }
function qrSvg(texto, ecc){
  const q = qrMatriz(texto, ecc), n = q.getModuleCount(), m = 4; let d = '';
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) if (q.isDark(y,x)) d += `M${x+m} ${y+m}h1v1h-1z`;
  return `<svg class="qx-svg" viewBox="0 0 ${n+2*m} ${n+2*m}" shape-rendering="crispEdges" role="img" aria-label="Código QR"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0b1220"/></svg>`;
}
function qrCanvas(texto, px=720, ecc='M', cv){
  const q = qrMatriz(texto, ecc), n = q.getModuleCount(), m = 4, s = Math.floor(px/(n+2*m));
  cv ||= document.createElement('canvas'); cv.width = cv.height = s*(n+2*m); const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.fillStyle = '#0b1220';
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) if (q.isDark(y,x)) cx.fillRect((x+m)*s, (y+m)*s, s, s);
  return cv;
}
/* Tarjeta PNG para compartir: título, QR y resumen */
function qrTarjetaPng(texto, titulo, lineas, color){
  const W = 900, qrc = qrCanvas(texto, 760), H = 150 + qrc.height + 40 + lineas.length*44 + 70, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.fillRect(0,0,W,H); cx.fillStyle = color||'#2563EB'; cx.fillRect(0,0,W,120);
  cx.fillStyle = '#fff'; cx.font = '800 44px system-ui,sans-serif'; cx.fillText(titulo, 40, 76);
  cx.drawImage(qrc, (W-qrc.width)/2, 140);
  cx.fillStyle = '#111'; cx.font = '600 32px system-ui,sans-serif'; lineas.forEach((l,i)=>cx.fillText(l, 40, 140+qrc.height+60+i*44));
  cx.fillStyle = '#667'; cx.font = '24px system-ui,sans-serif'; cx.fillText('Escanea con Rumbo o con la cámara del teléfono', 40, H-30);
  return cv;
}

/* ---------- Ventana para mostrar un QR ---------- */
let qxSt = null;
function qrMostrar(o){
  /* o: {titulo, sub, carga, color, lineas:[], resumen(html), wa(texto previo), nota, accion:{t,a,id}} */
  qxSt = o; const url = qrUrl(o.carga), grande = url.length > QR_MAX;
  const el = $('#qx') || Object.assign(document.createElement('div'), {id:'qx'}); el.className = 'qx'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label', o.titulo);
  el.innerHTML = `<div class="qx-c" style="--qc:${o.color||'#2563EB'}">
    <div class="qx-h"><div style="min-width:0"><span class="qx-k">${esc(o.tipo||'Código QR')}</span><h2>${esc(o.titulo)}</h2>${o.sub?`<p>${esc(o.sub)}</p>`:''}</div><button type="button" class="qx-x" data-qx="cerrar" aria-label="Cerrar">✕</button></div>
    ${grande?`<div class="notice">Este contenido es muy grande para un solo QR. Usa el enlace o «Pasar datos a otro teléfono».</div>`:`<div class="qx-qr">${qrSvg(url)}<span class="qx-logo" aria-hidden="true">R</span></div>`}
    ${o.firma?`<div class="qx-firma ok"><b>🔏 Firmado por este teléfono</b><span>llave ${esc(o.firma)}</span></div>`:''}
    ${o.resumen||''}
    ${o.nota?`<p class="qx-nota">${o.nota}</p>`:''}
    <div class="qx-acc">
      <button type="button" class="btn primary" data-qx="compartir">Compartir imagen</button>
      <a class="btn" href="https://wa.me/${esc(o.fono||'')}?text=${encodeURIComponent((o.wa?o.wa+'\n\n':'')+'👉 Cargar con un toque: '+url)}" target="_blank" rel="noopener">Enlace por WhatsApp</a>
      <button type="button" class="btn ghost" data-qx="copiar">Copiar enlace</button>
      ${o.accion?`<button type="button" class="btn ghost" data-qx="accion">${esc(o.accion.t)}</button>`:''}
    </div></div>`;
  if (!el.parentNode) document.body.appendChild(el);
  el.hidden = false; document.body.style.overflow = 'hidden';
  try { navigator.wakeLock?.request('screen').then(w=>{ qxSt._wl = w; }).catch(()=>{}); } catch(e){}
  el.onclick = async ev => {
    if (ev.target===el) return qrCerrar(); const b = ev.target.closest('[data-qx]'); if (!b) return; const k = b.dataset.qx;
    if (k==='cerrar') qrCerrar();
    else if (k==='copiar'){ try { await navigator.clipboard.writeText(url); toast('Enlace copiado.'); } catch(e){ toast('No se pudo copiar.'); } }
    else if (k==='compartir'){ const cv = qrTarjetaPng(url, o.titulo, o.lineas||[], o.color); const blob = await new Promise(r=>cv.toBlob(r,'image/png'));
      const f = new File([blob], (o.archivo||'qr')+'.png', {type:'image/png'});
      if (navigator.canShare?.({files:[f]})) { try { await navigator.share({files:[f], text:(o.wa?o.wa.split('\n')[0]+'\n':'')+url}); } catch(e){} }
      else bajar(blob, f.name); }
    else if (k==='accion' && o.accion){ qrCerrar(); o.accion.fn?.(); }
  };
}
function qrCerrar(){ const el = $('#qx'); if (el){ el.hidden = true; el.innerHTML = ''; } document.body.style.overflow = ''; try { qxSt?._wl?.release(); } catch(e){} qxSt = null; }

/* ---------- Escáner ---------- */
let qsSt = null;
async function qrEscanear(opc={}){
  if (qsSt) return;
  const el = document.createElement('div'); el.id = 'qs'; el.className = 'ccam'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Escanear código QR');
  el.innerHTML = `<video playsinline muted autoplay></video><div class="cc-ui">
    <div class="cc-top"><button type="button" class="cc-b" data-qs="cerrar" aria-label="Cerrar">${ccIco.x}</button><b>${esc(opc.titulo||'Escanear código QR')}</b><span style="width:44px"></span></div>
    <div class="cc-zona"><div class="cc-marco qs-marco" style="--r:1"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><span class="cc-scan"></span><span class="cc-etq">Centra el código en el recuadro</span></div></div>
    <div class="cc-med"><span class="cc-ind" id="qs-prog" hidden><i></i><span></span></span></div>
    <p class="cc-msg" id="qs-msg">${esc(opc.ayuda||'Apunta al código QR del otro teléfono o de la imagen.')}</p>
    <div class="cc-fmt"></div>
    <div class="cc-bot"><label class="cc-b big" for="qs-img" aria-label="Leer desde una imagen">${ccIco.gal}<small>Imagen</small></label><input type="file" id="qs-img" accept="image/*" hidden><span style="width:78px"></span><span style="width:64px"></span></div></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  qsSt = {el, opc, stream:null, det:null, cv:document.createElement('canvas'), fin:false};
  el.onclick = e => { if (e.target.closest('[data-qs="cerrar"]')) qrEscCerrar(); };
  el.querySelector('#qs-img').onchange = async e => { const f = e.target.files[0]; if (!f) return; const t = await qrDeArchivo(f).catch(()=>null); if (t) qrLeido(t); else toast('No encontré un código QR en esa imagen.', 5000); };
  try {
    qsSt.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1280}, height:{ideal:720}}, audio:false});
    const v = el.querySelector('video'); v.srcObject = qsSt.stream; await v.play().catch(()=>{});
    try { await qsSt.stream.getVideoTracks()[0].applyConstraints({advanced:[{focusMode:'continuous'}]}); } catch(e){}
  } catch(e){ el.querySelector('#qs-msg').textContent = 'No pude abrir la cámara. Usa «Imagen» para leer una captura del código.'; return; }
  if ('BarcodeDetector' in window){ try { if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) qsSt.det = new BarcodeDetector({formats:['qr_code']}); } catch(e){} }
  qrEscLoop();
}
async function qrEscLoop(){
  if (!qsSt || qsSt.fin) return; const v = qsSt.el.querySelector('video');
  if (v.videoWidth){
    let txt = null;
    try {
      if (qsSt.det){ const r = await qsSt.det.detect(v); if (r.length) txt = r[0].rawValue; }
      else if (window.jsQR){ const w = Math.min(960, v.videoWidth), h = Math.round(v.videoHeight*w/v.videoWidth), cv = qsSt.cv; cv.width = w; cv.height = h; const cx = cv.getContext('2d', {willReadFrequently:true}); cx.drawImage(v,0,0,w,h); const r = jsQR(cx.getImageData(0,0,w,h).data, w, h, {inversionAttempts:'dontInvert'}); if (r) txt = r.data; }
    } catch(e){}
    if (txt && qsSt && !qsSt.fin){ if (qsSt.opc.cuadro){ const r = qsSt.opc.cuadro(txt); if (r) qrEscProg(r); } else { qrLeido(txt); return; } }
  }
  setTimeout(()=>requestAnimationFrame(qrEscLoop), qsSt?.opc.cuadro ? 30 : 120);
}
function qrEscProg(r){ const p = qsSt?.el.querySelector('#qs-prog'); if (!p) return; p.hidden = false; p.dataset.k = r.pct>=100 ? 2 : 1; p.querySelector('span').textContent = r.txt; qsSt.el.querySelector('#qs-msg').textContent = r.msg||''; if (r.listo) { navigator.vibrate?.(60); setTimeout(()=>{ qrEscCerrar(); r.listo(); }, 300); } }
function qrLeido(txt){ if (!qsSt) return; qsSt.fin = true; navigator.vibrate?.(50); const opc = qsSt.opc; qrEscCerrar(); (opc.alLeer || qrProcesar)(txt); }
function qrEscCerrar(){ if (!qsSt) return; qsSt.fin = true; try { qsSt.stream?.getTracks().forEach(t=>t.stop()); } catch(e){} qsSt.el.remove(); document.body.style.overflow = ''; qsSt = null; }

/* ---------- Entrada única: lo que venga (QR, enlace, mensaje de WhatsApp) ---------- */
const QR_VISTOS_MAX = 300;
function qrYaVisto(id){ return (DB.qrVistos||[]).includes(id); }
function qrMarcar(id){ const L = (DB.qrVistos ||= []); if (!L.includes(id)) L.push(id); if (L.length>QR_VISTOS_MAX) L.splice(0, L.length-QR_VISTOS_MAX); }
async function qrProcesar(txt){
  txt = String(txt||'').trim(); if (!txt) return;
  if (txt.startsWith('RF1') || /#rf=/.test(txt)){ irA('qr'); return setTimeout(()=>rfRecibir(txt), 200); }
  const mq = txt.match(/[#&?]q=([A-Za-z0-9_-]+)/) || (/^[ZJ][A-Za-z0-9_-]{20,}$/.test(txt) ? [0, txt] : null);
  const mr = txt.match(/[#&?]ra=([^\s&]+)/);
  if (mq){ let e; try { e = await qrDecodificar(mq[1]); } catch(_){ return toast('El código está incompleto o dañado. Pide que lo generen de nuevo.', 7000); } return qrAbrirSobre(e); }
  if (mr) return qrPedidoTexto('#RA:'+decodeURIComponent(mr[1]));
  if (/#RA:|#RL:/.test(txt) || detalleARa(txt)) return qrPedidoTexto(txt);
  if (/#RTA:/.test(txt)){ if (!esAdmin()) return toast('Esta solicitud la debe abrir el administrador.', 6000); trSolSt = trLeerSolicitud(txt); irA('traspasos'); trSt.tab = 'recibir'; render(); return; }
  if (/TRASPASO\s+N/i.test(txt) || /#RT:/.test(txt)){ const r = recibirPegado(txt); if (r.error) return toast(r.error, 8000); trSt.tab = 'historial'; trSt.ultimo = r.ok.id; irA('traspasos'); render(); return toast('Traspaso '+r.ok.nro+' recibido.'); }
  if (/^https?:\/\//i.test(txt)) return toast('Ese QR es un enlace a otra página: '+txt.slice(0,60), 7000);
  toast('No reconozco este código QR.', 5000);
}
async function qrAbrirSobre(e){
  if (!e || !e.k) return toast('Código no válido.');
  const ver = await verificar(e);
  if (ver.est==='mala') return qrAviso('Código rechazado', firmaHtml(ver, e)+'<p class="small">El contenido no coincide con la firma de quien lo generó. Puede haber sido modificado. No se cargó nada.</p>');
  const ya = qrYaVisto(e.id);
  const H = {tr:qrVerTraspaso, ac:qrVerAcuse, sa:qrVerSolicitud, au:qrVerAutorizacion, pe:qrVerPedido}[e.k];
  if (!H) return toast('Este código es de una versión más nueva de la app. Actualiza Rumbo.', 7000);
  H(e, ver, ya);
}
function qrAviso(titulo, html, botones){
  const el = $('#qx') || Object.assign(document.createElement('div'), {id:'qx'}); el.className = 'qx';
  el.innerHTML = `<div class="qx-c"><div class="qx-h"><div><h2>${esc(titulo)}</h2></div><button type="button" class="qx-x" data-qx="cerrar" aria-label="Cerrar">✕</button></div>${html}<div class="qx-acc">${(botones||[]).map((b,i)=>`<button type="button" class="btn ${i?'ghost':'primary'}" data-qb="${i}">${esc(b.t)}</button>`).join('')}<button type="button" class="btn ghost" data-qx="cerrar">${botones?.length?'Cancelar':'Cerrar'}</button></div></div>`;
  if (!el.parentNode) document.body.appendChild(el); el.hidden = false; document.body.style.overflow = 'hidden';
  el.onclick = ev => { if (ev.target===el || ev.target.closest('[data-qx="cerrar"]')) return qrCerrar(); const b = ev.target.closest('[data-qb]'); if (b){ const f = botones[+b.dataset.qb]; qrCerrar(); f.fn(); } };
}
const qrItemsHtml = L => `<ul class="tr-its qx-its">${L.map(x=>`<li>${fotoHtml(x.sku,36)}<span class="tr-it-d">${esc(x.desc||prod(x.sku)?.desc||x.sku)}${prod(x.sku)?'':' <b style="color:#D92D20">(no existe en tu catálogo)</b>'}</span><span class="tr-it-v"><b>${esc(x.cantTx)}</b>${x.monto?`<span>${clp(x.monto)}</span>`:''}</span></li>`).join('')}</ul>`;

/* --- Traspaso --- */
function trObjQR(t){ return {v:2, id:t.id, n:t.nro, f:t.fecha, o:{nombre:t.origen.nombre||'', ruta:t.origen.ruta||'', rut:t.origen.rut||''}, d:{nombre:t.destino.nombre||'', ruta:t.destino.ruta||'', rut:t.destino.rut||''}, i:t.items.map(x=>[x.sku, x.uds, x.desc, trPrecio(x)]), t:t.nota||'', motivo:t.motivo||''}; }
async function qrMostrarTraspaso(t){
  const carga = await qrSobre('tr', trObjQR(t)), L = await miLlave(), T = trTot(t);
  qrMostrar({tipo:'Traspaso', titulo:'Traspaso '+t.nro, sub:t.origen.ruta+' → '+t.destino.ruta+' · '+t.destino.nombre, carga, color:'#7C3AED', firma:L?.kf, archivo:'traspaso_'+t.nro,
    lineas:[t.origen.ruta+' '+t.origen.nombre+' → '+t.destino.ruta+' '+t.destino.nombre, plural(t.items.length,'producto')+' · '+t.items.reduce((a,x)=>a+x.uds,0).toLocaleString('es-CL')+' un · '+clp(T.total)],
    resumen:`<div class="qx-res"><span>${plural(t.items.length,'producto')} · ${t.items.reduce((a,x)=>a+x.uds,0).toLocaleString('es-CL')} un</span><b>${clp(T.total)}</b></div>`,
    nota:'El que recibe lo escanea en <b>Traspasos → Recibir → Escanear QR</b>. Después te muestra un <b>QR de acuse</b>: escanéalo aquí para cerrar el traspaso sin internet.',
    wa:'*TRASPASO N° '+t.nro+'* · '+t.origen.ruta+' → '+t.destino.ruta, fono:(()=>{ const v = vend(t.destinoId); return v?.fono && esCelular(v.fono) ? fonoDig(v.fono) : ''; })(),
    accion:{t:'Escanear acuse', fn:()=>qrEscanear({titulo:'Escanear acuse de recibo', ayuda:'Apunta al QR de acuse que muestra el teléfono que recibió.'})}});
}
function qrVerTraspaso(e, ver, ya){
  const o = e.d, u = yo(); if (!o?.i?.length) return toast('El traspaso no trae productos.');
  const loc = trLista().find(t=>t.id===o.id && !t.externo);
  if (loc && loc.estado==='enviado' && trLocal(loc.destinoId)) return qrAviso('Traspaso '+o.n, firmaHtml(ver,e)+`<p class="small">Este traspaso ya está en este teléfono (por recibir).</p>`, [{t:'Confirmar recepción aquí', fn:()=>{ cerrarTraspaso(loc,'recibido'); render(); toast('Recepción confirmada.'); }}]);
  const existe = trLista().find(t=>t.id===o.id || (t.nro===o.n && norm(t.origen?.ruta)===norm(o.o?.ruta) && (t.externo || t.destinoId===DB.actual)));
  const lista = o.i.map(([sku,uds,desc,pr])=>({sku, desc, cantTx:Number(uds).toLocaleString('es-CL')+' un', monto:(pr||0)*uds}));
  const tot = lista.reduce((a,x)=>a+x.monto,0);
  const html = firmaHtml(ver,e)+`<div class="qx-ruta">${trRutaHtml(o.o?.ruta, o.d?.ruta)}<span class="small muted">${esc(o.o?.nombre||'')} → ${esc(o.d?.nombre||'')}</span></div>`+qrItemsHtml(lista)+`<div class="qx-res"><span>Total</span><b>${clp(tot)}</b></div>`+
    (existe?`<div class="notice">Este traspaso ya estaba registrado como ${esc(TR_EST[existe.estado]?.[1]?.toLowerCase()||existe.estado)}. No se sumará de nuevo.</div>`:'')+(o.d?.ruta && u?.ruta && norm(o.d.ruta)!==norm(u.ruta) && !esAdmin()?`<div class="notice">Es para la ruta ${esc(o.d.ruta)}, no para la tuya (${esc(u.ruta)}).</div>`:'');
  const recibir = (rec) => { const r = recibirObj(o); if (r.error) return toast(r.error, 8000); confiarLlave(e, ver); qrMarcar(e.id);
    if (rec){ const t = r.ok, dif = []; t.items.forEach(x=>{ const v = rec[x.sku]; if (v!=null && v<x.uds){ movStock(DB.actual, x.sku, 'traspaso-diferencia', -(x.uds-v), 0, t.id, 'no llegó'); dif.push(x.sku); } }); t.recibido = Object.fromEntries(t.items.map(x=>[x.sku, rec[x.sku]??x.uds])); t.dif = dif.length; }
    guardar(); trSt.tab = 'historial'; trSt.ultimo = r.ok.id; irA('traspasos'); render(); qrMostrarAcuse(r.ok); };
  qrAviso('Recibir traspaso '+o.n, html, existe ? [] : [{t:'Recibir todo', fn:()=>recibir(null)}, {t:'Llegó distinto…', fn:()=>qrRecibirDif(o, recibir)}]);
}
function qrRecibirDif(o, recibir){
  qrAviso('¿Cuánto llegó?', `<div class="tra-rd">${o.i.map(([sku,uds,desc])=>`<label class="tra-rdl"><span>${esc(desc)} <span class="xs muted">envió ${uds}</span></span><input class="input num" type="number" inputmode="numeric" min="0" max="${uds}" data-qrrec="${esc(sku)}" value="${uds}"></label>`).join('')}</div>`,
    [{t:'Confirmar lo recibido', fn:()=>{}}]);
  const el = $('#qx'), b = el.querySelector('[data-qb="0"]'); b.onclick = ev => { ev.stopPropagation(); const rec = {}; el.querySelectorAll('[data-qrrec]').forEach(i=>{ rec[i.dataset.qrrec] = Math.max(0, Number(i.value)||0); }); qrCerrar(); recibir(rec); };
}
async function qrMostrarAcuse(t){
  const d = {id:t.id, n:t.nro, ro:t.origen?.ruta||'', rec:t.recibido||Object.fromEntries(t.items.map(x=>[x.sku,x.uds])), por:yo()?.nombre||'', f:new Date().toISOString()};
  const carga = await qrSobre('ac', d), L = await miLlave();
  qrMostrar({tipo:'Acuse de recibo', titulo:'Recibí el traspaso '+t.nro, sub:t.dif?'Con '+plural(t.dif,'diferencia'):'Llegó completo', carga, color:'#12a150', firma:L?.kf, archivo:'acuse_'+t.nro,
    lineas:['Acuse del traspaso '+t.nro, t.dif?'Recibido con diferencias':'Recibido completo'],
    nota:'Muéstrale este código a quien te envió: lo escanea en su traspaso («Escanear acuse») y queda cerrado en su teléfono, sin internet.', wa:'✅ Recibí el traspaso '+t.nro});
}
function qrVerAcuse(e, ver){
  const a = e.d, t = trLista().find(x=>x.id===a.id) || trLista().find(x=>x.nro===a.n && !x.externo);
  if (!t) return qrAviso('Acuse de recibo', firmaHtml(ver,e)+`<p class="small">No encontré el traspaso ${esc(a.n)} en este teléfono.</p>`);
  if (t.estado!=='enviado') return qrAviso('Acuse de recibo', firmaHtml(ver,e)+`<p class="small">El traspaso ${esc(t.nro)} ya estaba ${esc(TR_EST[t.estado]?.[1]?.toLowerCase()||t.estado)}.</p>`);
  const dif = t.items.filter(x=>(a.rec?.[x.sku]??x.uds) < x.uds);
  qrAviso('Acuse: '+esc(a.por||'')+' recibió '+t.nro, firmaHtml(ver,e)+(dif.length?`<div class="tra-box dif"><b>⚠ Llegó distinto</b><span class="xs">${dif.map(x=>esc(x.desc)+': '+(a.rec[x.sku])+' de '+x.uds).join(' · ')}. Lo que no llegó vuelve a tu stock.</span></div>`:'<p class="small">Llegó todo completo.</p>'),
    [{t:'Cerrar el traspaso como recibido', fn:()=>{ cerrarTraspaso(t,'recibido', dif.length?a.rec:null); t.acuse = {por:a.por, fecha:a.f, firma:ver.est}; confiarLlave(e, ver); qrMarcar(e.id); guardar(); render(); toast('Traspaso '+t.nro+' cerrado como recibido.'); }}]);
}

/* --- Autorización por QR --- */
async function qrMostrarSolicitud(t){
  const T = trTot(t), carga = await qrSobre('sa', {id:t.id, n:t.nro, o:t.origen, d:t.destino, i:t.items.map(x=>[x.sku,x.uds,x.desc,trPrecio(x)]), m:t.aut?.motivo||'', mo:t.motivo||''}), L = await miLlave();
  qrMostrar({tipo:'Solicitud de autorización', titulo:'Autorizar traspaso '+t.nro, sub:clp(T.total)+' · '+(t.aut?.motivo||''), carga, color:'#7C3AED', firma:L?.kf, archivo:'solicitud_'+t.nro,
    lineas:['Solicitud de autorización · '+t.nro, clp(T.total)], wa:trTextoSolicitud(t), fono:trAdminFono(),
    nota:'El administrador lo escanea y te muestra un <b>QR de autorización</b>. Escanéalo con «Escanear autorización».',
    accion:{t:'Escanear autorización', fn:()=>qrEscanear({titulo:'Escanear autorización'})}});
}
function qrVerSolicitud(e, ver){
  if (!esAdmin()) return toast('Esta solicitud la debe abrir el administrador.', 6000);
  const s = e.d, o = {nro:s.n, origen:s.o, destino:s.d, items:s.i.map(([sku,uds,desc,precio])=>({sku,uds,desc,precio}))}, T = trTot(o);
  const lista = o.items.map(x=>({sku:x.sku, desc:x.desc, cantTx:x.uds.toLocaleString('es-CL')+' un', monto:x.uds*(x.precio||0)}));
  qrAviso('Solicitud · traspaso '+s.n, firmaHtml(ver,e)+`<div class="qx-ruta">${trRutaHtml(s.o?.ruta, s.d?.ruta)}<span class="small muted">${esc(s.o?.nombre||'')} → ${esc(s.d?.nombre||'')}</span></div>`+qrItemsHtml(lista)+`<div class="qx-res"><span>Total</span><b>${clp(T.total)}</b></div>${s.m?`<p class="small muted">${esc(s.m)}</p>`:''}`,
    [{t:'Autorizar y mostrar QR', fn:async()=>{ confiarLlave(e, ver); const carga = await qrSobre('au', {id:s.id, n:s.n, h:trCodigoAut(o), por:yo()?.nombre||''}), L = await miLlave(); guardar();
      qrMostrar({tipo:'Autorización', titulo:'Traspaso '+s.n+' AUTORIZADO', sub:clp(T.total), carga, color:'#12a150', firma:L?.kf, archivo:'autorizacion_'+s.n, lineas:['Autorización del traspaso '+s.n, clp(T.total)], wa:'✅ Traspaso '+s.n+' AUTORIZADO. Código: '+trCodigoAut(o), nota:'El vendedor lo escanea en su traspaso. Esta autorización va firmada por tu teléfono: no se puede falsificar.'}); }},
     {t:'Rechazar', fn:()=>toast('No se autorizó. Avísale al vendedor.')}]);
}
function qrVerAutorizacion(e, ver){
  const a = e.d, t = trLista().find(x=>x.id===a.id) || trLista().find(x=>x.nro===a.n);
  if (!t || t.estado!=='porautorizar') return qrAviso('Autorización', firmaHtml(ver,e)+`<p class="small">${t?'El traspaso '+esc(t.nro)+' ya no está por autorizar.':'No encontré el traspaso '+esc(a.n)+' en este teléfono.'}</p>`);
  if (e.de?.rol!=='admin') return qrAviso('Autorización rechazada', firmaHtml(ver,e)+'<p class="small">El código no viene de un administrador.</p>');
  if (a.h!==trCodigoAut(t)) return qrAviso('Autorización rechazada', firmaHtml(ver,e)+'<p class="small">El traspaso cambió después de pedir la autorización. Pide una nueva.</p>');
  if (ver.est==='cambio') return qrAviso('Autorización rechazada', firmaHtml(ver,e)+'<p class="small">La llave del administrador no es la que este teléfono conoce. Si el administrador cambió de teléfono, entra como administrador aquí para registrar su nueva llave.</p>');
  const err = trAutorizar(t, 'qr'); if (err) return toast(err, 7000);
  t.aut.regla = 'QR firmado por '+(a.por||'el administrador'); confiarLlave(e, ver); qrMarcar(e.id); guardar(); render();
  qrAviso('Traspaso autorizado', firmaHtml(ver,e)+`<p class="small">El traspaso ${esc(t.nro)} quedó autorizado y el stock salió de tu camión. Ahora entrégalo y muéstrale el QR a quien recibe.</p>`, [{t:'Mostrar QR del traspaso', fn:()=>qrMostrarTraspaso(t)}]);
}

/* --- Pedido --- */
let qrPedPend = null;
async function qrMostrarPedido(){
  if (!carro) return; const c = cli(carro.clienteId), its = Object.entries(carro.items).filter(([,i])=>i.cant>0);
  if (!its.length) return toast('El pedido está vacío.');
  const carga = await qrSobre('pe', {cid:carro.clienteId, c:c?.codigo||'', n:c?.nombre||'', i:its.map(([sku,i])=>[sku, i.cant, i.modo==='display'?'d':'u'])}), L = await miLlave();
  const tot = its.reduce((a,[sku,i])=>{ const p = prod(sku); return a + (p ? i.cant*(i.modo==='display'?Math.max(1,p.disp||1):1)*(p.precio||0) : 0); }, 0);
  qrMostrar({tipo:'Pedido', titulo:'Pedido · '+(c?.nombre||'Cliente'), sub:plural(its.length,'producto')+' · '+clp(tot), carga, color:'#2563EB', firma:L?.kf, archivo:'pedido_'+(c?.codigo||'cliente'),
    lineas:[(c?.nombre||'Cliente')+(c?.codigo?' · '+c.codigo:''), plural(its.length,'producto')+' · '+clp(tot)], wa:'*Pedido* para '+(c?.nombre||'cliente'),
    nota:'Otro teléfono lo escanea con «Escanear QR» y el pedido se carga igual, listo para revisar y cerrar.'});
}
function qrVerPedido(e, ver, ya){
  const p = e.d, c = (p.cid && cli(p.cid)) || DB.clientes.find(x=>p.c && norm(x.codigo)===norm(p.c));
  const lista = p.i.map(([sku,cant,m])=>({sku, desc:prod(sku)?.desc, cantTx:cant+' '+(m==='d'?'disp':'un')}));
  qrAviso('Pedido'+(p.n?' · '+p.n:''), firmaHtml(ver,e)+(ya?'<div class="notice">Este pedido ya se cargó antes en este teléfono.</div>':'')+(c?'':`<div class="notice">El cliente${p.c?' '+esc(p.c):''} no está en este teléfono. Elige el cliente y se cargará el pedido.</div>`)+qrItemsHtml(lista),
    [{t:c?'Cargar en el pedido de '+c.nombre:'Elegir cliente', fn:()=>{ confiarLlave(e, ver); qrMarcar(e.id); guardar(); const txt = '#RA:'+(p.c?p.c+':':'')+p.i.map(([s,n,m])=>s+'*'+n+m).join(','); if (c) qrCargarPedido(c.id, txt); else { qrPedPend = txt; irA('clientes'); toast('Elige el cliente: al abrir su pedido se carga solo.', 7000); } }}]);
}
function qrPedidoTexto(txt){ return recibirPedCat(txt);
}
function qrCargarPedido(cid, txt, como){
  const prev = carro; if (carroConItems(prev) && prev.clienteId && prev.clienteId!==cid) BORR[prev.clienteId] = copiaBorr(prev);
  if (!(carro && carro.clienteId===cid && !carro.editId)){ carro = BORR[cid] || Object.assign(carroVacio(), {clienteId:cid}); }
  const r = importarPedidoCatalogo(txt, como); if (r.error){ toast(r.error, 7000); return; }
  carro.distancia = true; carro.paso = 2; persistirBorrador(); irA('pedido');
  toast((carro.origen?.como && como ? '✅ '+cli(cid)?.nombre+' ('+carro.origen.como+') · ' : '')+(r.ok?plural(r.ok,'producto cargado','productos cargados'):'Nada cargado')+(r.trn?.length?' · '+plural(r.trn.length,'sin stock')+' (quedaron en venta perdida)':'')+(r.no?.length?' · '+plural(r.no.length,'no existe','no existen')+' en tu catálogo':'')+'.', 7000);
}

/* ---------- Al abrir la app con un enlace #q= / #ra= o compartiendo a la app ---------- */
const KEY_QRIN = KEY + '_qrin';
(function(){ const h = location.hash; if (/^#(q|ra|rf)=/.test(h)){ try { sessionStorage.setItem(KEY_QRIN, h); } catch(e){} history.replaceState(null, '', location.pathname + location.search + '#inicio'); } })();
async function qrEntradaPendiente(){
  let h = null; try { h = sessionStorage.getItem(KEY_QRIN); } catch(e){}
  if (h){ try { sessionStorage.removeItem(KEY_QRIN); } catch(e){} setTimeout(()=>qrProcesar(h), 300); return; }
  if (/[?&]share=1/.test(location.search)){
    history.replaceState(null, '', location.pathname + '#inicio');
    try { const cache = await caches.open('rumbo-compartido'), t = await cache.match('compartido-texto'), f = await cache.match('compartido-imagen');
      const texto = t ? await t.text() : ''; let leido = '';
      if (f){ leido = await qrDeArchivo(await f.blob()).catch(()=>'') || ''; }
      await cache.delete('compartido-texto'); await cache.delete('compartido-imagen');
      const cual = leido || texto; if (cual) setTimeout(()=>qrProcesar(cual), 300); else toast('No encontré un código en lo que compartiste.', 6000);
    } catch(e){ toast('No pude leer lo compartido.'); }
  }
}
let _qrEntradaHecha = false;
function qrTrasRender(){ if (_qrEntradaHecha || !yo()) return; _qrEntradaHecha = true; qrEntradaPendiente(); }
window.addEventListener('hashchange', ()=>{ if (/^#(q|ra|rf)=/.test(location.hash)){ const h = location.hash; history.replaceState(null, '', location.pathname + '#inicio'); if (yo()) qrProcesar(h); else try { sessionStorage.setItem(KEY_QRIN, h); _qrEntradaHecha = false; } catch(e){} } });

