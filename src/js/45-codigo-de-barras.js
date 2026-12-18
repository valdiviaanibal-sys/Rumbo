/* ================= Código de barras =================
   Lector profesional para códigos chicos:
   · cámara en alta resolución con enfoque continuo y zoom óptico/digital (parte en 2×: se aleja el
     teléfono para que enfoque y el zoom agranda el código)
   · dos motores: el lector nativo del teléfono y ZXing (WebAssembly, también en iPhone)
   · cada cuadro se prueba de varias formas: imagen completa, franja recortada y franja ampliada 2× con contraste
   · «Foto nítida» (foto de alta resolución), linterna, tocar para enfocar, pellizcar para zoom
   · valida el dígito verificador (EAN/UPC) y pide dos lecturas iguales en los formatos sin verificador */
let eanPend = '';
/* un UPC-A de 12 dígitos y el mismo código en EAN-13 con 0 adelante son el mismo producto */
const eanNorm = c => { c = String(c||'').trim(); return /^\d+$/.test(c) ? c.replace(/^0+(?=\d{8})/, '') : c; };
const prodPorEan = code => { const n = eanNorm(code); return DB.productos.find(p=>String(p.ean||'').split(/\s+/).some(e=>e && eanNorm(e)===n)); };

const BS_ZX = { js:'vendor/zxing-3.1.9/zxing-reader.js', wasm:'vendor/zxing-3.1.9/zxing_reader.wasm', cdn:'https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/' };
const BS_NAT = ['ean_13','ean_8','upc_a','upc_e','code_128','code_39','code_93','itf','codabar'];
const BS_ZXF = ['EANUPC','Code128','Code39','Code93','ITF','Codabar'];
let bsSt = null, bsZxP = null;
let bsPref = (()=>{ try { return Object.assign({zoom:2}, JSON.parse(localStorage.getItem(KEY+'_bs')||'{}')); } catch(_){ return {zoom:2}; } })();
const bsGuardarPref = ()=>{ try { localStorage.setItem(KEY+'_bs', JSON.stringify(bsPref)); } catch(_){} };

/* Dígito verificador GS1 (EAN-13, EAN-8, UPC-A, GTIN-14) */
function gtinOk(c){
  c = String(c||''); if (!/^\d{8}$|^\d{12,14}$/.test(c)) return false;
  let s = 0; const n = c.length;
  for (let i=0;i<n-1;i++) s += (+c[n-2-i]) * (i%2===0 ? 3 : 1);
  return (10 - s%10)%10 === +c[n-1];
}
const bsEsEan = f => /^(ean_13|ean_8|upc_a|EAN13|EAN8|UPCA|EANUPC)$/i.test(String(f||''));

/* ZXing: desde el propio sitio (queda guardado sin internet); si no está, desde el CDN */
function bsZxCargar(){
  if (bsZxP) return bsZxP;
  bsZxP = (async ()=>{
    const preparar = async (js, wasm)=>{
      if (!window.ZXingWASM) await cargarScript(js);
      await ZXingWASM.prepareZXingModule({ overrides:{ locateFile:(p, pre)=> p.endsWith('.wasm') ? wasm : pre+p }, fireImmediately:true });
      return window.ZXingWASM;
    };
    if (/^https?:$/.test(location.protocol)){ try { return await preparar(BS_ZX.js, new URL(BS_ZX.wasm, location.href).href); } catch(_){} }
    return await preparar(BS_ZX.cdn+'iife/reader/index.js', BS_ZX.cdn+'reader/zxing_reader.wasm');
  })();
  bsZxP.catch(()=>{ bsZxP = null; });
  return bsZxP;
}
async function bsZxLeer(img, duro){
  const zx = await bsZxCargar();
  const r = await zx.readBarcodes(img, { formats:BS_ZXF, tryHarder:true, tryRotate:!!duro, tryInvert:false, tryDownscale:true, tryDenoise:!!duro, maxNumberOfSymbols:1, textMode:'Plain' });
  const x = r.find(k=>k.isValid && k.text);
  if (!x) return null;
  const p = x.position, xs = [p.topLeft.x,p.topRight.x,p.bottomLeft.x,p.bottomRight.x], ys = [p.topLeft.y,p.topRight.y,p.bottomLeft.y,p.bottomRight.y];
  return { code:String(x.text).trim(), fmt:x.format, box:{x:Math.min(...xs), y:Math.min(...ys), w:Math.max(...xs)-Math.min(...xs), h:Math.max(...ys)-Math.min(...ys)} };
}
async function bsNatLeer(src){
  if (!bsSt || !bsSt.det) return null;
  const r = await bsSt.det.detect(src);
  const x = r.find(k=>k.rawValue);
  return x ? { code:String(x.rawValue).trim(), fmt:x.format, box:x.boundingBox } : null;
}

const bsIco = {
  x:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  flash:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  foto:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  tecla:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>'
};

async function escanear(destino){
  if (!navigator.mediaDevices?.getUserMedia){ toast('Este navegador no permite usar la cámara aquí. Escribe el código en el buscador.', 6000); return; }
  let stream;
  const pedir = c => navigator.mediaDevices.getUserMedia({video:c, audio:false});
  try { stream = await pedir({facingMode:{ideal:'environment'}, width:{ideal:1920}, height:{ideal:1080}, frameRate:{ideal:30}}); }
  catch(e){ try { stream = await pedir({facingMode:{ideal:'environment'}}); } catch(_){ toast('No se pudo abrir la cámara. Revisa que la app tenga permiso de cámara (y que esté abierta con https).', 7000); return; } }
  let det = null;
  if ('BarcodeDetector' in window){
    let fm = BS_NAT; try { const sup = await BarcodeDetector.getSupportedFormats(); const f2 = fm.filter(f=>sup.includes(f)); if (f2.length) fm = f2; } catch(_){}
    try { det = new BarcodeDetector({formats:fm}); } catch(_){ det = null; }
  }
  const track = stream.getVideoTracks()[0];
  let caps = {}; try { caps = track.getCapabilities?.() || {}; } catch(_){}
  const el = document.createElement('div'); el.id = 'bscan'; el.className = 'ccam bscan'; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Escanear código de barras');
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  bsSt = { destino, stream, track, caps, el, det, vivo:true, ocupado:false, t0:Date.now(), n:0, torch:false, zoom:1, digital:!caps.zoom, votos:{}, ultimo:null, cv:document.createElement('canvas'), cv2:document.createElement('canvas'), q:{luz:-1, nit:-1, brillo:0}, manual:false };
  try { await track.applyConstraints({advanced:[{focusMode:'continuous'}]}); } catch(_){}
  bsPintar();
  const v = el.querySelector('video'); v.srcObject = stream; try { await v.play(); } catch(_){}
  await bsZoom(bsPref.zoom || 2, true);
  if (!det){ bsMsg('Preparando el lector…'); bsZxCargar().then(()=>bsMsg('Apunta al código de barras dentro de la franja')).catch(()=>{ bsMsg('No se pudo cargar el lector. Revisa tu internet o escribe el código.'); }); }
  else setTimeout(()=>{ if (bsSt) bsZxCargar().catch(()=>{}); }, 1500); /* segundo motor para los códigos difíciles */
  history.pushState({bscan:1}, ''); window.addEventListener('popstate', bsAtras);
  bsCiclo();
}
function bsAtras(){ if (bsSt) bsCerrar(true); }
function bsCerrar(porAtras){
  if (!bsSt) return; const s = bsSt; bsSt = null; s.vivo = false;
  try { s.stream.getTracks().forEach(t=>t.stop()); } catch(_){}
  s.el.remove(); document.body.style.overflow = '';
  window.removeEventListener('popstate', bsAtras);
  if (!porAtras && history.state && history.state.bscan) history.back();
}

function bsPintar(){
  const {el, caps} = bsSt;
  const zmax = caps.zoom ? Math.min(caps.zoom.max, 8) : 4;
  const zs = [1,2,3,5,8].filter(z=>z<=zmax+0.01);
  el.innerHTML = `<video playsinline muted autoplay></video>
  <div class="cc-ui bs-ui">
    <div class="cc-top"><button type="button" class="cc-b" data-bs="cerrar" aria-label="Cerrar lector">${bsIco.x}</button><b>Código de barras</b>${caps.torch?`<button type="button" class="cc-b" data-bs="flash" aria-label="Linterna" aria-pressed="false">${bsIco.flash}</button>`:'<span style="width:44px"></span>'}</div>
    <div class="cc-zona bs-zona" data-bs="enfocar">
      <div class="bs-marco" id="bs-marco"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><span class="bs-laser"></span><span class="cc-etq" id="bs-etq">Código dentro de la franja</span></div>
      <span class="bs-caja" id="bs-caja" hidden></span><span class="bs-foco" id="bs-foco" hidden></span>
    </div>
    <div class="cc-med"><span class="cc-ind" id="bs-in-n"><i></i>Enfoque</span><span class="cc-ind" id="bs-in-l"><i></i>Luz</span><span class="cc-ind bs-motor"><i></i>${bsSt.det?'Doble lector':'Lector avanzado'}</span></div>
    <p class="cc-msg" id="bs-msg" aria-live="polite">Apunta al código de barras dentro de la franja</p>
    <div class="bs-zoom" role="group" aria-label="Zoom"><span class="bs-zoom-val" aria-live="polite"></span>${zs.map(z=>`<button type="button" data-bs="zoom" data-z="${z}" aria-pressed="false">${z}×</button>`).join('')}</div>
    <div class="cc-bot"><button type="button" class="cc-b big" data-bs="teclear" aria-label="Escribir el código">${bsIco.tecla}<small>Escribir</small></button>
      <button type="button" class="cc-shut bs-shut" data-bs="foto" aria-label="Foto nítida: leer con una foto de alta resolución"><span>${bsIco.foto}</span></button>
      <span class="bs-hint-foto">Foto<br>nítida</span></div>
    <form class="bs-man" id="bs-man" hidden><label for="bs-man-in">Escribe los números bajo las barras</label><div class="row" style="gap:8px;flex-wrap:nowrap"><input id="bs-man-in" inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="7801234567890"><button class="cc-btn pri" type="submit">Usar</button></div><small id="bs-man-ok"></small></form>
  </div>`;
  el.onclick = bsClick;
  const z = el.querySelector('.bs-zona');
  z.addEventListener('pointerdown', bsPtr); z.addEventListener('pointermove', bsPtr); z.addEventListener('pointerup', bsPtr); z.addEventListener('pointercancel', bsPtr);
  el.querySelector('#bs-man').onsubmit = e=>{ e.preventDefault(); bsManual(); };
  el.querySelector('#bs-man-in').oninput = e=>{ const c = e.target.value.replace(/\D/g,''); e.target.value = c; const o = el.querySelector('#bs-man-ok');
    o.textContent = !c ? '' : /^\d{8}$|^\d{12,14}$/.test(c) ? (gtinOk(c) ? '✓ Dígito verificador correcto' : '⚠ El último dígito no calza: revisa los números') : c.length+' dígitos'; o.dataset.k = gtinOk(c) ? '2' : '0'; bsSt && (bsSt.manOk = false); };
}
const bsMsg = t => { const m = bsSt && bsSt.el.querySelector('#bs-msg'); if (m && m.textContent !== t) m.textContent = t; };

async function bsZoom(z, inicio){
  const s = bsSt; if (!s) return;
  const {caps, track} = s;
  if (caps.zoom){
    z = Math.max(caps.zoom.min||1, Math.min(caps.zoom.max, z));
    try { await track.applyConstraints({advanced:[{zoom:z}]}); s.zoom = z; } catch(_){ s.digital = true; }
  }
  if (!caps.zoom || s.digital){ z = Math.max(1, Math.min(4, z)); s.zoom = z; const v = s.el.querySelector('video'); if (v) v.style.transform = z>1 ? `scale(${z})` : ''; }
  if (!inicio){ bsPref.zoom = s.zoom; bsGuardarPref(); }
  const bs = [...s.el.querySelectorAll('[data-bs="zoom"]')], act = bs.filter(b=>+b.dataset.z <= s.zoom+0.25).pop();
  bs.forEach(b=>b.setAttribute('aria-pressed', String(b===act)));
  const etq = s.el.querySelector('.bs-zoom-val'); if (etq) etq.textContent = act && Math.abs(+act.dataset.z - s.zoom) < 0.05 ? '' : (Math.round(s.zoom*10)/10)+'×';
}

/* pellizcar para zoom · tocar para enfocar */
function bsPtr(e){
  const s = bsSt; if (!s) return; s.ptr ||= new Map();
  if (e.type==='pointerdown'){ s.ptr.set(e.pointerId, {x:e.clientX, y:e.clientY, t:Date.now()}); if (s.ptr.size===2){ const [a,b] = [...s.ptr.values()]; s.pinch = {d:Math.hypot(a.x-b.x, a.y-b.y), z:s.zoom}; } return; }
  if (e.type==='pointermove'){ if (!s.ptr.has(e.pointerId)) return; const p = s.ptr.get(e.pointerId); p.x = e.clientX; p.y = e.clientY;
    if (s.pinch && s.ptr.size===2){ const [a,b] = [...s.ptr.values()]; const d = Math.hypot(a.x-b.x, a.y-b.y); const nz = s.pinch.z * d / Math.max(30, s.pinch.d); if (!s.zPend){ s.zPend = true; requestAnimationFrame(()=>{ s.zPend = false; bsZoom(Math.round(nz*10)/10); }); } } return; }
  const p = s.ptr.get(e.pointerId); s.ptr.delete(e.pointerId);
  if (s.pinch){ if (s.ptr.size<2) s.pinch = null; return; }
  if (e.type==='pointerup' && p && Date.now()-p.t < 350 && !e.target.closest('button')) bsEnfocar(e.clientX, e.clientY);
}
async function bsEnfocar(x, y){
  const s = bsSt; if (!s) return; const f = s.el.querySelector('#bs-foco'), zr = s.el.querySelector('.bs-zona').getBoundingClientRect();
  f.style.left = (x-zr.left)+'px'; f.style.top = (y-zr.top)+'px'; f.hidden = false; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  setTimeout(()=>{ if (f) f.hidden = true; }, 900);
  const v = s.el.querySelector('video').getBoundingClientRect(), px = Math.min(1,Math.max(0,(x-v.left)/v.width)), py = Math.min(1,Math.max(0,(y-v.top)/v.height));
  try { await s.track.applyConstraints({advanced:[{pointsOfInterest:[{x:px, y:py}], focusMode:'single-shot'}]}); } catch(_){ try { await s.track.applyConstraints({advanced:[{focusMode:'single-shot'}]}); } catch(__){} }
  setTimeout(()=>{ if (bsSt===s) s.track.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{}); }, 1500);
}

async function bsClick(e){
  const b = e.target.closest('[data-bs]'); if (!b || !bsSt) return; const s = bsSt;
  switch (b.dataset.bs){
    case 'cerrar': bsCerrar(); break;
    case 'flash': s.torch = !s.torch; try { await s.track.applyConstraints({advanced:[{torch:s.torch}]}); } catch(_){ s.torch = false; toast('La linterna no responde en este teléfono.'); } b.classList.toggle('on', s.torch); b.setAttribute('aria-pressed', String(s.torch)); break;
    case 'zoom': bsZoom(+b.dataset.z); break;
    case 'foto': bsFoto(); break;
    case 'teclear': { const f = s.el.querySelector('#bs-man'); f.hidden = !f.hidden; s.manual = !f.hidden; if (!f.hidden) setTimeout(()=>f.querySelector('input').focus(), 50); break; }
  }
}
function bsManual(){
  const s = bsSt; if (!s) return; const c = s.el.querySelector('#bs-man-in').value.replace(/\D/g,'');
  if (!c){ return; }
  if (/^\d{8}$|^\d{12,14}$/.test(c) && !gtinOk(c) && !s.manOk){ s.manOk = true; s.el.querySelector('#bs-man-ok').textContent = '⚠ El dígito verificador no calza. Toca «Usar» otra vez para usarlo igual.'; return; }
  bsListo({code:c, fmt:'manual'});
}

/* rectángulo de la franja en coordenadas del video (object-fit:cover y zoom digital incluidos) con margen */
function bsRoi(margen){
  const s = bsSt, v = s.el.querySelector('video'), m = s.el.querySelector('#bs-marco'); if (!v || !m || !v.videoWidth) return null;
  const vr = v.getBoundingClientRect(), mr = m.getBoundingClientRect();
  const sc = Math.max(vr.width/v.videoWidth, vr.height/v.videoHeight), ox = (vr.width - v.videoWidth*sc)/2, oy = (vr.height - v.videoHeight*sc)/2;
  const mx = mr.width*margen, my = mr.height*margen*1.6;
  let x = (mr.left-mx-vr.left-ox)/sc, y = (mr.top-my-vr.top-oy)/sc, w = (mr.width+2*mx)/sc, h = (mr.height+2*my)/sc;
  x = Math.max(0,x); y = Math.max(0,y); w = Math.min(v.videoWidth-x, w); h = Math.min(v.videoHeight-y, h);
  return {v, x, y, w, h, sc, ox, oy, vr};
}
/* recorte de la franja en un canvas: escala 1 = resolución real; 2 = ampliado con contraste (códigos chicos) */
function bsRecorte(r, escala, realce){
  const cv = bsSt.cv; const W = Math.round(Math.min(2400, r.w*escala)), H = Math.round(Math.min(1400, r.h*escala));
  cv.width = W; cv.height = H; const cx = cv.getContext('2d', {willReadFrequently:true});
  cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
  cx.filter = realce ? 'grayscale(1) contrast(1.55)' : 'none';
  cx.drawImage(r.v, r.x, r.y, r.w, r.h, 0, 0, W, H); cx.filter = 'none';
  return {cv, cx, W, H, k:W/r.w};
}
/* enfoque y luz de la franja (indicadores) */
function bsMedir(r){
  const c2 = bsSt.cv2, W = 160, H = Math.max(24, Math.round(W*r.h/r.w)); c2.width = W; c2.height = H;
  const cx = c2.getContext('2d', {willReadFrequently:true}); cx.drawImage(r.v, r.x, r.y, r.w, r.h, 0, 0, W, H);
  const d = cx.getImageData(0,0,W,H).data, g = new Float32Array(W*H); let sum = 0, sat = 0;
  for (let i=0;i<W*H;i++){ const L = d[i*4]*.299 + d[i*4+1]*.587 + d[i*4+2]*.114; g[i] = L; sum += L; if (L>248) sat++; }
  let gm = 0, n = 0; for (let y=1;y<H-1;y++) for (let x=1;x<W-1;x++){ const i = y*W+x; gm += Math.abs(g[i+1]-g[i-1]); n++; }
  const q = bsSt.q; q.luz = sum/(W*H); q.nit = gm/n; q.brillo = sat/(W*H);
  const set = (id,k)=>{ const e = bsSt.el.querySelector(id); if (e) e.dataset.k = k; };
  set('#bs-in-l', q.luz<45 || q.brillo>.12 ? 0 : q.luz<75 ? 1 : 2);
  set('#bs-in-n', q.nit<7 ? 0 : q.nit<13 ? 1 : 2);
}

/* ciclo de lectura: alterna estrategias para no cargar el teléfono */
async function bsCiclo(){
  const s = bsSt; if (!s || !s.vivo) return;
  if (!s.ocupado && !s.pausa && !s.manual){
    s.ocupado = true;
    try {
      const v = s.el.querySelector('video');
      if (v.readyState>=2 && v.videoWidth){
        const r = bsRoi(0.12), k = s.n++ % 6;
        if (r && k%3===0) bsMedir(r);
        let res = null;
        if (s.det){
          if (k===0 || k===3) res = await bsNatLeer(v), res && (res.desde = 'video');
          else if (r && (k===1 || k===4)){ const c = bsRecorte(r, 1, false); res = await bsNatLeer(c.cv); if (res) res.desde = c; }
          else if (r && k===2){ const c = bsRecorte(r, r.w<900 ? 2 : 1.4, true); res = await bsNatLeer(c.cv); if (res) res.desde = c; }
        }
        if (!res && r && window.ZXingWASM && (!s.det || k===5 || k===2)){
          const c = bsRecorte(r, r.w<700 ? 2 : 1, !s.det && k%2===1); const img = c.cx.getImageData(0,0,c.W,c.H);
          res = await bsZxLeer(img, k===5).catch(()=>null); if (res) res.desde = c;
        }
        if (res) bsCandidato(res, r); else bsConsejos();
      }
    } catch(_){}
    if (bsSt===s) s.ocupado = false;
  }
  if (bsSt===s) setTimeout(bsCiclo, s.det ? 70 : 110);
}
function bsConsejos(){
  const s = bsSt, t = (Date.now()-s.t0)/1000, q = s.q;
  let m = 'Apunta al código de barras dentro de la franja';
  if (q.luz>=0 && q.luz<45) m = s.caps.torch ? 'Está oscuro: enciende la linterna ⚡' : 'Está oscuro: acércate a la luz';
  else if (q.brillo>.12) m = 'Hay reflejo: inclina un poco el producto';
  else if (t>3.5 && q.nit>=0 && q.nit<7) m = s.zoom<2.5 ? 'Imagen borrosa: aleja el teléfono unos 20 cm y usa 3×' : 'Imagen borrosa: toca la pantalla sobre el código para enfocar';
  else if (t>7) m = 'Código muy chico o dañado: prueba «Foto nítida» o escribe los números';
  else if (t>3.5) m = 'Mantén quieto el teléfono, con el código horizontal';
  bsMsg(m);
  const f = s.el.querySelector('.bs-shut'); if (f) f.classList.toggle('pulso', t>7);
}
/* validación: EAN/UPC con dígito verificador correcto se acepta al tiro; el resto necesita 2 lecturas iguales */
function bsCandidato(res, r){
  const s = bsSt; if (!res || !res.code) return;
  bsMarcar(res, r);
  if (bsEsEan(res.fmt) && /^\d+$/.test(res.code)){
    if (res.code.length===13 && res.code[0]==='0' && /upc_a|UPCA/i.test(res.fmt)) {}
    if (gtinOk(res.code)) return bsListo(res);
    return;
  }
  const now = Date.now(), vt = s.votos[res.code] = (s.votos[res.code] && now - s.votos[res.code].t < 1500) ? {n:s.votos[res.code].n+1, t:now} : {n:1, t:now};
  if (vt.n>=2) bsListo(res);
}
function bsMarcar(res, r){
  const s = bsSt, caja = s.el.querySelector('#bs-caja'); if (!caja || !res.box || !r) return;
  const zr = s.el.querySelector('.bs-zona').getBoundingClientRect();
  let {x,y,w,h} = res.box;
  if (res.desde && res.desde.k){ x = r.x + x/res.desde.k; y = r.y + y/res.desde.k; w /= res.desde.k; h /= res.desde.k; }
  const L = r.vr.left + r.ox + x*r.sc - zr.left, T = r.vr.top + r.oy + y*r.sc - zr.top;
  Object.assign(caja.style, {left:L+'px', top:T+'px', width:Math.max(20,w*r.sc)+'px', height:Math.max(14,h*r.sc)+'px'}); caja.hidden = false;
  clearTimeout(s.tCaja); s.tCaja = setTimeout(()=>{ if (caja) caja.hidden = true; }, 600);
}
function bsBip(){
  try { const A = window.AudioContext || window.webkitAudioContext; const a = bsBip.a ||= new A(); const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = 1760; g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(0.25, a.currentTime+0.01); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime+0.12);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime+0.13); } catch(_){}
}
function bsListo(res){
  const s = bsSt; if (!s || s.fin) return; s.fin = true; s.pausa = true;
  bsBip(); try { navigator.vibrate && navigator.vibrate(70); } catch(_){}
  const m = s.el.querySelector('#bs-marco'); if (m) m.dataset.ok = '2';
  const etq = s.el.querySelector('#bs-etq'); if (etq) etq.textContent = '✓ '+res.code;
  bsMsg('Leído: '+res.code);
  setTimeout(()=>{ const d = s.destino; bsCerrar(); codigoLeido(res.code, d); }, 380);
}

/* Foto nítida: foto en alta resolución (hasta 12 MP) y se busca el código con los dos motores */
async function bsFoto(){
  const s = bsSt; if (!s || s.pausa) return; s.pausa = true; bsMsg('Tomando foto en alta resolución… mantén quieto el teléfono');
  const btn = s.el.querySelector('.bs-shut'); btn && btn.classList.add('ocupado');
  let fuente = null;
  try { if ('ImageCapture' in window){ const blob = await new ImageCapture(s.track).takePhoto(); fuente = await createImageBitmap(blob); } } catch(_){}
  if (!fuente){ const v = s.el.querySelector('video'); try { fuente = await createImageBitmap(v); } catch(_){} }
  if (!fuente || bsSt!==s){ if (bsSt===s){ s.pausa = false; btn && btn.classList.remove('ocupado'); } return; }
  bsMsg('Buscando el código en la foto…');
  const W = fuente.width, H = fuente.height, r = bsRoi(0.25), v = s.el.querySelector('video');
  /* la foto cubre el mismo campo que el video: se lleva la franja a la escala de la foto */
  const fx = v.videoWidth ? W/v.videoWidth : 1, fy = v.videoHeight ? H/v.videoHeight : 1;
  const zonas = [];
  if (r) zonas.push({x:r.x*fx, y:r.y*fy, w:r.w*fx, h:r.h*fy});
  zonas.push({x:W*.15, y:H*.25, w:W*.7, h:H*.5}, {x:0, y:0, w:W, h:H});
  const cv = s.cv, cx = cv.getContext('2d', {willReadFrequently:true});
  let res = null;
  for (const z of zonas){
    if (bsSt!==s) return;
    const k = Math.min(1, 2200/z.w); cv.width = Math.round(z.w*k); cv.height = Math.round(z.h*k);
    cx.filter = 'none'; cx.drawImage(fuente, z.x, z.y, z.w, z.h, 0, 0, cv.width, cv.height);
    if (s.det){ try { res = await bsNatLeer(cv); } catch(_){} }
    if (!res){ try { res = await bsZxLeer(cx.getImageData(0,0,cv.width,cv.height), true); } catch(_){} }
    if (!res){ cx.filter = 'grayscale(1) contrast(1.6)'; cx.drawImage(fuente, z.x, z.y, z.w, z.h, 0, 0, cv.width, cv.height); cx.filter = 'none';
      try { res = await bsZxLeer(cx.getImageData(0,0,cv.width,cv.height), true); } catch(_){} }
    if (res && (!bsEsEan(res.fmt) || gtinOk(res.code))) break;
    res = null;
  }
  try { fuente.close && fuente.close(); } catch(_){}
  if (bsSt!==s) return;
  btn && btn.classList.remove('ocupado');
  if (res) return bsListo(res);
  s.pausa = false; s.t0 = Date.now() - 4000;
  bsMsg('No apareció en la foto. Centra el código, aléjate un poco y vuelve a intentar');
}

function codigoLeido(code, destino){
  if (!code) return;
  if (destino==='prod-form'){ const i = $('#pe-ean'); if (i){ const ya = i.value.trim().split(/\s+/).filter(Boolean); if (!ya.includes(code)) ya.push(code); i.value = ya.join(' '); toast('Código '+code+' leído. Toca Guardar.'); } return; }
  if (destino==='pedido' && carro){
    const p = prodPorEan(code);
    if (!p){ eanPend = code; render(); toast('El código '+code+' no está asignado. Busca el producto y toca «Asignar código».', 7000); return; }
    eanPend = ''; carro.q = p.sku; render();
    const b = document.querySelector('.prod[data-sku="'+CSS.escape(p.sku)+'"] [data-a="mas"]');
    if (b) b.click();
  }
}
