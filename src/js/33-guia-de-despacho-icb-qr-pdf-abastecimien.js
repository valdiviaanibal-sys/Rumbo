/* ================= Guía de despacho ICB (QR → PDF → abastecimiento en tránsito) =================
   El QR impreso en la guía es un enlace al PDF en el portal de ICB. La app lee el PDF y arma el pedido.
   Cantidad de la guía = cajas; "C9" = caja de 9 unidades → stock suma cajas × 9 en unidades. */
const CDN_PDF = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const CDN_PDF_W = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const CDN_QR = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
let guiaSt = null, camSt = null;
const _scripts = {};
function cargarScript(src){
  return _scripts[src] ||= new Promise((ok, mal)=>{ const s = document.createElement('script'); s.src = src; s.onload = ()=>ok(); s.onerror = ()=>{ delete _scripts[src]; mal(new Error('Sin conexión para cargar el lector. Revisa tu internet e intenta de nuevo.')); }; document.head.appendChild(s); });
}
async function qrDeImagen(fuente){
  if ('BarcodeDetector' in window){ try { const r = await new BarcodeDetector({formats:['qr_code']}).detect(fuente); if (r.length) return r[0].rawValue; } catch(_){} }
  if (!window.jsQR) await cargarScript(CDN_QR);
  const w0 = fuente.videoWidth || fuente.width, h0 = fuente.videoHeight || fuente.height; if (!w0) return null;
  for (const f of [Math.min(1, 1600/Math.max(w0,h0)), 2, 1]){
    const w = Math.round(w0*f), h = Math.round(h0*f); if (w*h > 12e6) continue;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d', {willReadFrequently:true});
    cx.imageSmoothingEnabled = f>1 ? false : true; cx.drawImage(fuente, 0, 0, w, h);
    const r = jsQR(cx.getImageData(0,0,w,h).data, w, h, {inversionAttempts:'attemptBoth'}); if (r && r.data) return r.data;
  }
  if (fuente.videoWidth) return null;
  /* Foto con el QR pequeño: revisar por partes, ampliando cada parte */
  for (const n of [3, 4, 2]){
    const tw = w0/n*1.5, th = h0/n*1.5, pasoX = (w0-tw)/Math.max(1,n-1), pasoY = (h0-th)/Math.max(1,n-1);
    for (let iy=0; iy<n; iy++) for (let ix=0; ix<n; ix++){
      const sx = Math.max(0, ix*pasoX), sy = Math.max(0, iy*pasoY), sw = Math.min(tw, w0-sx), sh = Math.min(th, h0-sy);
      const f = Math.min(2.5, 1400/Math.max(sw,sh)); const w = Math.round(sw*f), h = Math.round(sh*f);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d', {willReadFrequently:true});
      cx.imageSmoothingEnabled = true; cx.drawImage(fuente, sx, sy, sw, sh, 0, 0, w, h);
      const r = jsQR(cx.getImageData(0,0,w,h).data, w, h, {inversionAttempts:'attemptBoth'}); if (r && r.data) return r.data;
    }
  }
  return null;
}
async function qrDeArchivo(file){ const bmp = await createImageBitmap(file); try { return await qrDeImagen(bmp); } finally { bmp.close && bmp.close(); } }
function guiaUrlValida(t){ t = String(t||'').trim(); return /^https?:\/\/\S+$/i.test(t) ? t : ''; }
const numCL = s => Number(String(s).replace(/\./g,'').replace(',','.'));
/* Texto de PDF por líneas (agrupa por altura y ordena de izquierda a derecha) */
async function textoPDF(buf){
  await cargarScript(CDN_PDF);
  pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_PDF_W;
  const doc = await pdfjsLib.getDocument({data: new Uint8Array(buf), isEvalSupported:false}).promise;
  const out = [];
  for (let n=1; n<=doc.numPages; n++){
    const tc = await (await doc.getPage(n)).getTextContent();
    const filas = [];
    tc.items.filter(i=>i.str && i.str.trim()).forEach(i=>{ const x = i.transform[4], y = i.transform[5]; let f = filas.find(r=>Math.abs(r.y-y)<2.5); if (!f){ f = {y, it:[]}; filas.push(f); } f.it.push({x, s:i.str}); });
    filas.sort((a,b)=>b.y-a.y).forEach(f=>out.push(f.it.sort((a,b)=>a.x-b.x).map(i=>i.s.trim()).join(' ')));
  }
  return out.join('\n');
}
/* Lee una guía ICB desde su texto */
function parseGuia(txt){
  const T = String(txt).replace(/ /g,' ').replace(/[ \t]+/g,' ');
  const lineas = [], vistos = new Set();
  const re = /(?:^|\s)(\d{6,12})\s+(\d{1,5})\s+([A-Z]{1,3}\d{0,3})\s+(.+?)((?:\s+-?\d{1,3}(?:\.\d{3})*,\d{1,2}){0,2})\s+(\d{1,3}(?:\.\d{3})*)\s+(\d{1,3}(?:\.\d{3})*)(?=\s|$)/g;
  let m;
  while ((m = re.exec(T))){
    const [, codigo, cant, unid, desc0, , precio, valor] = m;
    const k = codigo+'|'+cant+'|'+valor; if (vistos.has(k)) continue; vistos.add(k);
    const n = Number(cant), pr = numCL(precio), va = numCL(valor), cj = Number((unid.match(/\d+/)||[])[0]) || 1;
    lineas.push({codigo, cant:n, unid, xcaja:cj, desc:desc0.trim(), precio:pr, valor:va, cuadra: Math.abs(n*pr - va) <= Math.max(5, va*0.02)});
  }
  const g = re2 => { const x = T.match(re2); return x ? x[1] : ''; };
  const ult = re2 => { const xs = [...T.matchAll(re2)]; return xs.length ? xs[xs.length-1][1] : ''; };
  const fe = T.match(/EMISI[OÓ]N\s+(\d{2})[.\/-](\d{2})[.\/-](\d{4})/i);
  return {
    folio: g(/N\s*[°º]\s*(\d{5,})/i) || g(/Gu[ií]a de Despacho[^\d]{0,40}(\d{6,})/i),
    tipo: /Gu[ií]a de Despacho/i.test(T) ? 'Guía de despacho' : (/Factura/i.test(T) ? 'Factura' : 'Documento'),
    emisor: /ICB/i.test(T) ? 'ICB S.A.' : '',
    fecha: fe ? fe[3]+'-'+fe[2]+'-'+fe[1] : '',
    neto: numCL(ult(/MONTO NETO\s*\$?\s*(\d{1,3}(?:\.\d{3})*)/gi) || 0),
    iva: numCL(ult(/IVA\s*19\s*%\s*\$?\s*(\d{1,3}(?:\.\d{3})*)/gi) || 0),
    total: numCL(ult(/(?:^|\s)TOTAL\s*\$?\s*(\d{1,3}(?:\.\d{3})*)/gi) || 0),
    lineas
  };
}
function guiaListo(datos, origen){
  if (!datos.lineas.length){ guiaSt = {paso:'error', url:guiaSt?.url||'', error:'No encontré productos en ese documento. Revisa que sea la guía de despacho de ICB.'}; render(); return; }
  guiaSt = {paso:'revisar', url:guiaSt?.url||'', origen, datos, vid: guiaSt?.vid || DB.actual, crear:true}; render(); window.scrollTo(0,0);
}
async function guiaDesdeUrl(url){
  guiaSt = {paso:'leyendo', url, vid: guiaSt?.vid || DB.actual}; render();
  try {
    const r = await fetch(url, {mode:'cors', credentials:'omit'}); if (!r.ok) throw new Error('HTTP '+r.status);
    const buf = await r.arrayBuffer(); const cab = new TextDecoder().decode(new Uint8Array(buf.slice(0,5)));
    const texto = cab==='%PDF-' ? await textoPDF(buf) : new DOMParser().parseFromString(new TextDecoder().decode(buf), 'text/html').body.innerText;
    guiaListo(parseGuia(texto), 'qr');
  } catch(e){
    guiaSt = {paso:'error', url, vid: guiaSt?.vid || DB.actual, bloqueo:true, error:'ICB no permitió descargar la guía directamente desde la app.'}; render();
  }
}
async function guiaDesdePDF(file){
  guiaSt = {paso:'leyendo', url:guiaSt?.url||'', vid: guiaSt?.vid || DB.actual}; render();
  try { guiaListo(parseGuia(await textoPDF(await file.arrayBuffer())), 'pdf'); }
  catch(e){ guiaSt = {paso:'error', url:guiaSt?.url||'', error: /conexión/.test(e.message) ? e.message : 'No pude leer ese PDF. ¿Es la guía de despacho de ICB?'}; render(); }
}
async function guiaQR(valor){
  const u = guiaUrlValida(valor);
  if (!u){ toast(valor ? 'Ese QR no es un enlace de guía: '+String(valor).slice(0,60) : 'No encontré un código QR en la imagen. Acércate y que salga nítido.'); return; }
  await guiaDesdeUrl(u);
}
/* Cámara en vivo */
async function camAbrir(){
  if (!navigator.mediaDevices?.getUserMedia){ toast('Este navegador no permite usar la cámara aquí. Usa «Foto del QR».'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}, audio:false}); }
  catch(e){ toast('No se pudo abrir la cámara (la app debe estar publicada con https). Usa «Foto del QR».'); return; }
  $('#panel-c').innerHTML = `<h2>Escanear QR de la guía</h2><p class="small muted">Apunta al código QR cuadrado de la guía (abajo, junto a «Bultos»).</p><div class="cam"><video id="cam-v" playsinline muted></video><span class="cam-marco" aria-hidden="true"></span></div><button class="btn" type="button" data-a="cam-cerrar">Cancelar</button>`;
  $('#panel').hidden = false;
  const v = $('#cam-v'); v.srcObject = stream; await v.play().catch(()=>{});
  camSt = {stream, vivo:true};
  const ciclo = async ()=>{ if (!camSt || !camSt.vivo) return; try { if (v.readyState>=2){ const t = await qrDeImagen(v); if (t){ camCerrar(); guiaQR(t); return; } } } catch(_){} setTimeout(ciclo, 300); };
  ciclo();
}
function camCerrar(){ if (camSt){ camSt.vivo = false; camSt.stream.getTracks().forEach(t=>t.stop()); camSt = null; } $('#panel').hidden = true; }
function guiaFilas(st){
  return st.datos.lineas.map(l=>{ const p = prod(l.codigo); return {...l, p, unidades:l.cant*l.xcaja, cajaDistinta: p && p.disp && p.disp!==l.xcaja}; });
}
function vGuia(){
  const st = guiaSt;
  if (st.paso==='leyendo') return `<section class="card" aria-busy="true"><h2>Leyendo la guía…</h2><p class="small muted">Descargando y leyendo el documento de ICB.</p><div class="skel"></div><div class="skel"></div><div class="skel" style="width:60%"></div></section>`;
  if (st.paso==='error') return `<section class="card"><div class="row between"><h2>No se pudo leer la guía</h2><button class="btn sm ghost" type="button" data-a="guia-cerrar">Cerrar</button></div>
    <p class="notice">${esc(st.error)}</p>
    ${st.bloqueo?`<ol class="small" style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px"><li>Toca <b>Abrir guía</b>: se abre el PDF de ICB.</li><li>Guárdalo con <b>Descargar</b> o <b>Compartir</b>.</li><li>Vuelve aquí y toca <b>Subir PDF de la guía</b>.</li></ol>
    <div class="row"><a class="btn" href="${esc(st.url)}" target="_blank" rel="noopener">Abrir guía</a><label class="btn primary" for="guia-pdf">Subir PDF de la guía</label></div>`:`<div class="row"><button class="btn" type="button" data-a="guia-cerrar">Volver</button></div>`}
  </section>`;
  const d = st.datos, F = guiaFilas(st);
  const nuevos = F.filter(f=>!f.p), dup = d.folio && DB.abast.find(a=>a.guia?.folio===d.folio);
  const tCajas = F.reduce((a,f)=>a+f.cant,0), tUn = F.reduce((a,f)=>a+f.unidades,0), suma = F.reduce((a,f)=>a+f.valor,0);
  return `<section class="card guia">
    <div class="row between"><div><p class="eyebrow">${esc(d.emisor||'Documento')} · ${esc(d.tipo)}</p><h2 style="font-size:20px">N° ${esc(d.folio||'—')}</h2><p class="small muted">${d.fecha?'Emitida el '+fechaDMA(d.fecha)+' · ':''}${plural(F.length,'producto')} · ${plural(tCajas,'caja')} · ${tUn.toLocaleString('es-CL')} unidades</p></div><button class="btn sm ghost" type="button" data-a="guia-cerrar">Cancelar</button></div>
    ${dup?`<p class="notice">Esta guía ya fue cargada el ${fechaCorta(dup.envio)} (${estadoAbast(dup)}). No se puede cargar dos veces.</p>`:''}
    ${nuevos.length?`<p class="notice info">${plural(nuevos.length,'código')} de la guía no ${nuevos.length===1?'está':'están'} en Productos.</p>`:''}
    <div class="table-wrap"><table><thead><tr><th>Código</th><th>Producto</th><th class="r">Cajas</th><th class="r">Unidades</th><th class="r">Valor</th><th>Estado</th></tr></thead><tbody>
    ${F.map(f=>`<tr><td class="mono">${esc(f.codigo)}</td><td>${esc(f.p?f.p.desc:f.desc)}${f.p&&norm(f.p.desc)!==norm(f.desc)?`<div class="xs muted">Guía: ${esc(f.desc)}</div>`:''}</td><td class="r num">${f.cant} <span class="xs muted">${esc(f.unid)}</span></td><td class="r num">${f.unidades.toLocaleString('es-CL')}</td><td class="r num">${clp(f.valor)}</td><td>${!f.p?'<span class="pill warn">Nuevo</span>':f.cajaDistinta?`<span class="pill warn">Caja de ${f.xcaja} (Productos: ${f.p.disp})</span>`:'<span class="pill ok">OK</span>'}${f.cuadra?'':'<div class="xs muted">Revisar monto</div>'}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="guia-tot"><span>Neto <b class="tnum">${clp(d.neto||suma)}</b></span><span>IVA <b class="tnum">${clp(d.iva)}</b></span><span>Total <b class="tnum">${clp(d.total)}</b></span></div>
    ${d.neto && Math.abs(d.neto-suma)>5?`<p class="notice">La suma de las líneas (${clp(suma)}) no coincide con el neto de la guía (${clp(d.neto)}). Revisa que estén todos los productos.</p>`:''}
    ${esAdmin()?`<div class="field"><label for="guia-vend">Cargar al camión de</label><select class="input" id="guia-vend">${DB.vendedores.filter(v=>v.activo!==false).map(v=>`<option value="${esc(v.id)}" ${st.vid===v.id?'selected':''}>${esc(v.nombre)}${v.ruta?' · Ruta '+esc(v.ruta):''}</option>`).join('')}</select></div>`:''}
    ${nuevos.length?`<label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="guia-crear" ${st.crear?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"><span class="small">Crear ${plural(nuevos.length,'producto nuevo','productos nuevos')} en Productos (quedan <b>sin precio de venta</b> hasta que lo completes)</span></label>`:''}
    <p class="xs muted">Al cargar, quedan <b>en tránsito para entrega</b>. Cuando lleguen al camión, confirma la recepción y marca lo que faltó.</p>
    <button class="btn primary block" type="button" data-a="guia-cargar" ${dup?'disabled':''}>Cargar ${plural(F.length,'producto')} en tránsito</button>
  </section>`;
}
function guiaCargar(){
  const st = guiaSt; if (!st || st.paso!=='revisar') return;
  const d = st.datos; if (d.folio && DB.abast.some(a=>a.guia?.folio===d.folio)){ toast('Esta guía ya fue cargada.'); return; }
  const F = guiaFilas(st); let creados = 0;
  if (F.some(f=>!f.p) && !st.crear){ toast('Hay códigos que no están en Productos. Marca «Crear productos nuevos» o agrégalos primero.'); return; }
  F.forEach(f=>{ if (!f.p){ DB.productos.push({sku:f.codigo, desc:f.desc, disp:f.xcaja, precio:0, sinPrecio:true, alta:new Date().toISOString()}); creados++; } });
  const ahora = new Date().toISOString(), vid = esAdmin() ? st.vid : DB.actual;
  const a = {id:uid(), fecha:ahora, envio:ahora, vendedorId:vid, estado:'enviado', stockReg:true, recibido:{},
    lineas: F.map(f=>({sku:f.codigo, desc:f.p?f.p.desc:f.desc, cant:f.cant, modo:'display', disp:f.xcaja, costo:f.precio})),
    guia:{folio:d.folio, fecha:d.fecha, neto:d.neto, iva:d.iva, total:d.total, url:st.url||'', origen:st.origen}};
  a.lineas.forEach(l=>movStock(vid, l.sku, 'pedido-central', 0, l.cant*l.disp, a.id, 'guía '+(d.folio||'')));
  DB.abast.push(a); guardar(); guiaSt = null; abSel = a.id; abRecepcion = false; render(); window.scrollTo(0,0);
  toast('Guía N° '+(d.folio||'')+' cargada: '+plural(a.lineas.length,'producto')+' en tránsito.'+(creados?' Completa el precio de '+plural(creados,'producto nuevo','productos nuevos')+'.':''));
}
function textoFaltantesICB(a){
  const v = vend(a.vendedorId), fl = faltantes(a);
  return `*Faltantes guía N° ${a.guia?.folio||''}*${a.guia?.fecha?' del '+fechaDMA(a.guia.fecha):''}\nRuta ${v?.ruta||''} · ${v?.nombre||''}\nRecibido el ${fechaCorta(a.recepcion)} a las ${hora(a.recepcion)}\n\n`+fl.map(l=>`${l.sku} · ${l.desc}: falta ${plural(l.falta,'caja')}`).join('\n')+`\n\nTotal faltante: ${plural(fl.reduce((s,l)=>s+l.falta,0),'caja')}`;
}
function guiaEntrada(){
  return `<section class="card guia-in"><div class="row between"><div><h2>Cargar guía de ICB</h2><p class="small muted">Lee el QR de la guía de despacho y carga el pedido sin digitar.</p></div><span class="guia-ico" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="4" height="4" rx=".5"/><rect x="13" y="13" width="4" height="4" rx=".5"/><path d="M13 7h4v2M7 15v2h2"/></svg></span></div>
    <div class="row"><button class="btn primary" type="button" data-a="cam-abrir">Escanear QR</button><label class="btn" for="guia-foto">Foto del QR</label><label class="btn" for="guia-pdf">Subir PDF</label></div>
    <details class="small"><summary>Pegar el enlace del QR</summary><form id="f-guia-url" class="row" style="margin-top:8px"><input class="input" id="guia-url" inputmode="url" placeholder="https://papas.icb.cl/…" style="flex:1 1 220px"><button class="btn" type="submit">Leer</button></form></details>
    <input type="file" id="guia-foto" accept="image/*" capture="environment" hidden><input type="file" id="guia-pdf" accept="application/pdf,.pdf" hidden>
  </section>`;
}

/* ===== 2.94: Pedido sugerido de abastecimiento (por días o meses, con capas) ===== */
let sgSt = {cubrir:7, base:60, seg:10, filtro:'pedir', orden:'urg', cat:'', capas:{stock:true, camino:true, sug:true, perdida:true, meta:true}, edit:{}, off:{}};
try { const g = JSON.parse(localStorage.getItem(KEY+'_sg')||'null'); if (g) sgSt = {...sgSt, ...g, edit:{}, off:{}}; } catch(_){}
const sgGuardarCfg = () => { try { localStorage.setItem(KEY+'_sg', JSON.stringify({cubrir:sgSt.cubrir, base:sgSt.base, seg:sgSt.seg, filtro:sgSt.filtro, orden:sgSt.orden, capas:sgSt.capas})); } catch(_){} };
const SG_CUBRIR = [[3,'3 días'],[7,'1 semana'],[15,'15 días'],[30,'1 mes'],[60,'2 meses']], SG_BASE = [[30,'30 días'],[60,'60 días'],[90,'90 días']], SG_SEG = [0,10,20,30];
const SG_COL = {quiebre:'#B91C1C', pedir:'#C2410C', justo:'#B45309', ok:'#15803D', sin:'#64748B'};
const SG_TXT = {quiebre:'Se agota', pedir:'Pedir', justo:'Justo', ok:'Alcanza', sin:'Sin venta'};

function sgCalcular(){
  const vid = DB.actual, desde = new Date(Date.now() - sgSt.base*DIA_MS), dDesde = fechaLocal(desde.toISOString());
  const vend = {}, valor = {};
  DB.pedidos.forEach(p=>{
    if (!vigente(p) || p.anterior || p.vendedorId!==vid || new Date(p.fecha) < desde) return;
    (p.items||[]).forEach(l=>{ const u = unidadesItem(l.cant, l.modo, l.disp || prod(l.sku)?.disp); vend[l.sku] = (vend[l.sku]||0) + u; valor[l.sku] = (valor[l.sku]||0) + u*(Number(prod(l.sku)?.precio)||0); });
  });
  const perd = {}; perdidasDe(vid, dDesde).forEach(x=>{ perd[x.sku] = (perd[x.sku]||0) + (x.uds||0); });
  const b = abastBorrador(), enBorr = {}; (b?.lineas||[]).forEach(l=>{ enBorr[l.sku] = l.cant*abU(l); });
  const skus = new Set([...Object.keys(vend), ...Object.keys(perd)]);
  /* ABC por valor vendido */
  const ord = [...skus].sort((a,c)=>(valor[c]||0)-(valor[a]||0)), totV = ord.reduce((a,s)=>a+(valor[s]||0),0) || 1; let acc = 0; const abc = {};
  ord.forEach(s=>{ acc += valor[s]||0; abc[s] = acc/totV <= .8 ? 'A' : acc/totV <= .95 ? 'B' : 'C'; });
  const L = [];
  skus.forEach(sku=>{
    const p = prod(sku); if (!p || p.baja) return;
    const s = stkVer(vid, sku), fis = Math.max(0, s.fisico||0), cam = Math.max(0, s.transito||0);
    const dem = (vend[sku]||0) + (perd[sku]||0), v = dem / sgSt.base;
    const meta = Math.ceil(v * sgSt.cubrir * (1 + sgSt.seg/100));
    const env = p.disp>1, paso = env ? p.disp : 1;
    const falta = Math.max(0, meta - fis - cam - (enBorr[sku]||0));
    const sugAuto = falta>0 ? Math.ceil(falta/paso) : 0;
    const sug = sgSt.edit[sku]!=null ? sgSt.edit[sku] : sugAuto;
    const dias = v>0 ? (fis+cam)/v : Infinity, diasFis = v>0 ? fis/v : Infinity;
    const est = v<=0 ? 'sin' : diasFis < Math.min(3, sgSt.cubrir) ? 'quiebre' : dias < sgSt.cubrir*.6 ? 'pedir' : falta>0 ? 'justo' : 'ok';
    L.push({sku, p, desc:p.desc, cat:catDe(p), fis, cam, v, meta, env, paso, sug, sugAuto, uSug:sug*paso, dias, est, perd:perd[sku]||0, abc:abc[sku]||'C', valSug:sug*paso*(Number(p.precio)||0), enBorr:enBorr[sku]||0, off:!!sgSt.off[sku]});
  });
  return L;
}
const sgDias = d => d===Infinity ? '—' : d>=99 ? '99+' : d<1 ? numTxt(d,1) : String(Math.round(d));

function sgChips(k, ops, fmt){ return `<div class="sg-chips" role="group">${ops.map(o=>{ const [v,t] = Array.isArray(o) ? o : [o, fmt?fmt(o):o]; return `<button type="button" data-a="sg-set" data-k="${k}" data-v="${v}" aria-pressed="${String(sgSt[k])===String(v)}">${t}</button>`; }).join('')}</div>`; }

function sgBarra(x, esc0){
  const C = sgSt.capas, tot = Math.max(1, x.meta, (C.stock?x.fis:0) + (C.camino?x.cam:0) + (C.sug?x.uSug:0)) * 1.08, pc = n => (n/tot*100).toFixed(1)+'%';
  let h = '';
  if (C.stock && x.fis) h += `<i class="sg-s" style="width:${pc(x.fis)}" title="En el camión: ${x.fis} un"></i>`;
  if (C.camino && x.cam) h += `<i class="sg-c" style="width:${pc(x.cam)}" title="En camino: ${x.cam} un"></i>`;
  if (C.sug && x.uSug && !x.off) h += `<i class="sg-g" style="width:${pc(x.uSug)}" title="Sugerido: ${x.uSug} un"></i>`;
  const meta = C.meta && x.meta ? `<b class="sg-m" style="left:${pc(x.meta)}" title="Necesitas ${x.meta} un para ${sgSt.cubrir} días"></b>` : '';
  const per = C.perdida && x.perd ? `<em class="sg-p" title="Venta perdida: ${x.perd} un">−${x.perd}</em>` : '';
  return `<div class="sg-bar">${h}${meta}${per}</div>`;
}

function sgGraficoQuiebres(L){
  const N = Math.max(7, sgSt.cubrir), act = L.filter(x=>x.v>0), sin = [], con = [];
  for (let t=0; t<=N; t++){ sin.push(act.filter(x=>x.fis + x.cam - x.v*t <= 0).length); con.push(act.filter(x=>x.fis + x.cam + (x.off?0:x.uSug) - x.v*t <= 0).length); }
  const et = [0, Math.round(N/2), N].map(i=>({i, t: i===0?'hoy':'+'+i+' d'}));
  return svgLinea({n:N+1, etiquetas:et, max:Math.max(4, act.length*.6, ...sin), fmt:v=>String(Math.round(v)), aria:'Productos agotados en los próximos días',
    series:[{v:sin, col:'#DC2626', area:true, nombre:'Sin pedir', punto:true}, {v:con, col:'#16A34A', w:3, nombre:'Con el sugerido', punto:true}]});
}
function sgGraficoCat(L){
  const m = {}; L.filter(x=>x.v>0).forEach(x=>{ const r = (m[x.cat] ||= {t:x.cat, st:0, v:0, n:0}); r.st += x.fis + x.cam; r.v += x.v; r.n++; });
  const R = Object.values(m).map(r=>({...r, d:r.st/r.v})).sort((a,b)=>a.d-b.d).slice(0,8); if (!R.length) return '<p class="small muted">Sin ventas en el período.</p>';
  const max = Math.max(sgSt.cubrir*1.6, ...R.map(r=>Math.min(r.d, sgSt.cubrir*3)));
  return `<div class="sg-cat">${R.map(r=>{ const d = Math.min(r.d, max), col = r.d < sgSt.cubrir*.6 ? SG_COL.quiebre : r.d < sgSt.cubrir ? SG_COL.justo : SG_COL.ok;
    return `<button type="button" class="sg-cf" data-a="sg-cat" data-v="${esc(r.t)}" aria-pressed="${sgSt.cat===r.t}"><span class="sg-ct"><span>${esc(r.t)}</span><b style="color:${col}">${sgDias(r.d)} d</b></span><span class="sg-cb"><i style="width:${(d/max*100).toFixed(1)}%;background:${col}"></i><b style="left:${(sgSt.cubrir/max*100).toFixed(1)}%"></b></span></button>`; }).join('')}
    <p class="xs muted" style="margin:4px 0 0">Días que alcanza el stock (camión + en camino). La raya negra marca los ${sgSt.cubrir} días que quieres cubrir. Toca una categoría para filtrar.</p></div>`;
}

function cardSugerido(){
  if (!DB.productos.length) return '';
  const L = sgCalcular(), activos = L.filter(x=>x.v>0);
  const abierto = (()=>{ try { return localStorage.getItem(KEY+'_pl_sug')!=='0'; } catch(_){ return true; } })();
  if (!activos.length) return `<details class="card sg" id="sug" data-pl="sug" ${abierto?'open':''}><summary class="vc-sum"><span class="vc-ic" style="--c:#2563EB" aria-hidden="true">✨</span><span class="vc-t"><b>Pedido sugerido</b><span class="xs muted">Necesita ventas de los últimos ${sgSt.base} días</span></span><span class="vc-fl" aria-hidden="true">›</span></summary><div class="vc-cuerpo"><p class="small muted" style="margin:0">Cuando tengas ventas registradas en la app, aquí aparece cuánto pedir de cada producto para cubrir los días que elijas.</p>${sgChips('base', SG_BASE)}</div></details>`;
  const ped = L.filter(x=>x.sug>0 && !x.off), cnt = e => L.filter(x=>x.est===e).length;
  const envs = ped.reduce((a,x)=>a+(x.env?x.sug:0),0), uns = ped.reduce((a,x)=>a+(x.env?0:x.sug),0), val = ped.reduce((a,x)=>a+x.valSug,0);
  const cobAct = (()=>{ const s = activos.reduce((a,x)=>a+x.fis+x.cam,0), v = activos.reduce((a,x)=>a+x.v,0); return v ? s/v : 0; })();
  const F = {quiebre:x=>x.est==='quiebre', pedir:x=>x.sug>0, ok:x=>x.est==='ok', todos:x=>x.v>0, sin:x=>x.est==='sin'};
  let ver = L.filter(F[sgSt.filtro]||F.pedir); if (sgSt.cat) ver = ver.filter(x=>x.cat===sgSt.cat);
  const ORD = {urg:(a,b)=>a.dias-b.dias, valor:(a,b)=>b.valSug-a.valSug, venta:(a,b)=>b.v-a.v, abc:(a,b)=>a.abc.localeCompare(b.abc)||a.dias-b.dias};
  ver.sort(ORD[sgSt.orden]||ORD.urg);
  const C = sgSt.capas, capa = (k,t,cl) => `<button type="button" class="sg-capa ${cl}" data-a="sg-capa" data-k="${k}" aria-pressed="${!!C[k]}"><i></i>${t}</button>`;
  return `<details class="card sg" id="sug" data-pl="sug" ${abierto?'open':''}>
  <summary class="sg-h"><div class="sg-ht"><span class="sg-ico" aria-hidden="true">✨</span><div style="min-width:0;flex:1"><b>Pedido sugerido</b><span>${sgSt.cubrir>=30?'Para '+(sgSt.cubrir/30===1?'1 mes':sgSt.cubrir/30+' meses'):'Para '+sgSt.cubrir+' días'} · ventas de ${sgSt.base} días · +${sgSt.seg}% seguridad</span></div>${cnt('quiebre')?`<span class="vc-alerta">${cnt('quiebre')}</span>`:''}<span class="vc-fl" aria-hidden="true">›</span></div>
    <div class="sg-k"><div><span>A pedir</span><b>${ped.length}</b><small>productos</small></div><div><span>Cantidad</span><b>${envs}</b><small>disp/cajas${uns?' + '+uns+' un':''}</small></div><div><span>Valor</span><b>${clpK(val)}</b><small>a precio lista</small></div><div><span>Hoy alcanza</span><b>${sgDias(cobAct)}</b><small>días promedio</small></div></div></summary>
  <div class="sg-cuerpo">
    <div class="sg-ctl"><div><span class="lbl">Cubrir</span>${sgChips('cubrir', SG_CUBRIR)}</div><div><span class="lbl">Basado en ventas de</span>${sgChips('base', SG_BASE)}</div><div><span class="lbl">Margen de seguridad</span>${sgChips('seg', SG_SEG, v=>v+'%')}</div></div>
    <div class="sg-graf">
      <section class="sg-g1"><h3>Quiebres de stock proyectados</h3><p class="xs muted">Cuántos productos se quedarían sin stock día a día, sin pedir y con el sugerido.</p>${sgGraficoQuiebres(L)}</section>
      <section class="sg-g2"><h3>Cobertura por categoría</h3>${sgGraficoCat(L)}</section>
    </div>
    <div class="sg-capas"><span class="lbl">Capas</span>${capa('stock','En camión','s')}${capa('camino','En camino','c')}${capa('sug','Sugerido','g')}${capa('meta','Necesario','m')}${capa('perdida','Venta perdida','p')}</div>
    <div class="sg-fil"><div class="seg" role="group" aria-label="Filtrar">${[['quiebre','Se agotan ('+cnt('quiebre')+')'],['pedir','A pedir ('+L.filter(F.pedir).length+')'],['ok','Alcanza ('+cnt('ok')+')'],['todos','Todos ('+activos.length+')']].map(([v,t])=>`<button type="button" data-a="sg-set" data-k="filtro" data-v="${v}" aria-pressed="${sgSt.filtro===v}">${t}</button>`).join('')}</div>
      <label class="sg-ord"><span class="xs muted">Ordenar</span><select class="input" id="sg-orden"><option value="urg" ${sgSt.orden==='urg'?'selected':''}>Más urgente</option><option value="valor" ${sgSt.orden==='valor'?'selected':''}>Mayor valor</option><option value="venta" ${sgSt.orden==='venta'?'selected':''}>Más vendido</option><option value="abc" ${sgSt.orden==='abc'?'selected':''}>Clase A-B-C</option></select></label></div>
    ${sgSt.cat?`<p class="small" style="margin:0">Categoría: <b>${esc(sgSt.cat)}</b> <button class="btn sm ghost" type="button" data-a="sg-cat" data-v="${esc(sgSt.cat)}">Quitar filtro</button></p>`:''}
    <ul class="sg-lista">${ver.slice(0,80).map(x=>`<li class="sg-it ${x.off?'off':''}" style="--c:${SG_COL[x.est]}">
      <div class="sg-l1">${fotoHtml(x.sku,44)}<div class="sg-inf"><b>${esc(x.desc)}</b><span class="xs muted"><span class="sg-abc a${x.abc}">${x.abc}</span> SKU ${esc(x.sku)} · vende <b>${numTxt(x.v, x.v<10?1:0)}</b> un/día</span></div>
        <span class="sg-est">${SG_TXT[x.est]}<small>${x.dias===Infinity?'':'alcanza '+sgDias(x.dias)+' d'}</small></span></div>
      ${sgBarra(x)}
      <div class="sg-l3"><span class="xs muted">Camión <b>${x.fis}</b> · camino <b>${x.cam}</b> · necesitas <b>${x.meta}</b> un para ${sgSt.cubrir} d${x.perd?` · <span style="color:#DC2626">perdiste ${x.perd}</span>`:''}${x.enBorr?` · <span class="pill info" style="font-size:.7rem">ya en el pedido: ${x.enBorr} un</span>`:''}</span>
        <div class="sg-q"><button type="button" class="sg-inc" data-a="sg-off" data-sku="${esc(x.sku)}" aria-pressed="${!x.off}" aria-label="Incluir ${esc(x.desc)}">${x.off?'○':'✓'}</button>
          <div class="stepper"><button type="button" data-a="sg-q" data-sku="${esc(x.sku)}" data-d="-1" aria-label="Menos">−</button><span class="sg-n"><b>${x.sug}</b><small>${x.env?envAb(envDe(x.p),x.sug):'un'}</small></span><button type="button" data-a="sg-q" data-sku="${esc(x.sku)}" data-d="1" aria-label="Más">+</button></div></div></div>
    </li>`).join('') || '<li class="small muted" style="list-style:none">Nada en este grupo. Prueba con «Todos».</li>'}</ul>
    ${ver.length>80?`<p class="xs muted">Se muestran 80 de ${ver.length}. Usa los filtros para ver el resto.</p>`:''}
    <div class="sg-pie"><div><b>${ped.length} productos · ${envs} disp/cajas${uns?' + '+uns+' un':''}</b><span class="xs muted">${clp(val)} a precio de lista · ${Object.keys(sgSt.edit).length?'con tus ajustes':'cálculo automático'}</span></div>
      <div class="row" style="gap:6px">${Object.keys(sgSt.edit).length||Object.keys(sgSt.off).length?`<button class="btn sm ghost" type="button" data-a="sg-reset">Deshacer ajustes</button>`:''}<button class="btn primary" type="button" data-a="sg-cargar" ${ped.length?'':'disabled'}>Cargar al pedido (${ped.length})</button></div></div>
  </div></details>`;
}

function sgAccion(a, el){
  switch(a){
    case 'sg-set': { const k = el.dataset.k, v = el.dataset.v; sgSt[k] = ['cubrir','base','seg'].includes(k) ? Number(v) : v; if (k!=='filtro') sgSt.edit = {}; sgGuardarCfg(); render(); return true; }
    case 'sg-capa': sgSt.capas[el.dataset.k] = !sgSt.capas[el.dataset.k]; sgGuardarCfg(); render(); return true;
    case 'sg-cat': sgSt.cat = sgSt.cat===el.dataset.v ? '' : el.dataset.v; render(); return true;
    case 'sg-off': { const s = el.dataset.sku; if (sgSt.off[s]) delete sgSt.off[s]; else sgSt.off[s] = 1; render(); return true; }
    case 'sg-q': { const s = el.dataset.sku, x = sgCalcular().find(y=>y.sku===s); if (!x) return true; sgSt.edit[s] = Math.max(0, x.sug + Number(el.dataset.d)); delete sgSt.off[s]; render(); return true; }
    case 'sg-reset': sgSt.edit = {}; sgSt.off = {}; render(); return true;
    case 'sg-cargar': { const L = sgCalcular().filter(x=>x.sug>0 && !x.off); if (!L.length) return true;
      L.forEach(x=>abastLinea(x.sku, x.sug, x.env?'display':'unidad'));
      sgSt.edit = {}; sgSt.off = {}; guardar(); render(); toast(plural(L.length,'producto')+' cargados al pedido nuevo. Revísalo y envíalo a la central.', 6000);
      setTimeout(()=>document.getElementById('ab-pedido')?.scrollIntoView({behavior:'smooth', block:'start'}), 80); return true; }
  }
  return false;
}

function vAbast(){
  const u = yo(); if (!u) return sinVendedor();
  if (abSel){ const a = DB.abast.find(x=>x.id===abSel); if (a) return vAbastDetalle(a); abSel=null; }
  const b = abastBorrador();
  const yaHoy = abastHoy().length;
  const ultRec = DB.abast.filter(a=>a.vendedorId===DB.actual && a.estado==='recibido').sort((x,y)=>y.envio.localeCompare(x.envio))[0];
  const falt = ultRec && !ultRec.faltantesUsados ? faltantes(ultRec) : [];
  const recientes = DB.abast.filter(a=>a.vendedorId===DB.actual && a.estado!=='borrador').sort((x,y)=>y.envio.localeCompare(x.envio)).slice(0,15);
  if (guiaSt) return `<div><h1>Abastecimiento</h1><p class="muted small">Guía de despacho de ICB</p></div>${vGuia()}<input type="file" id="guia-pdf" accept="application/pdf,.pdf" hidden>`;
  return `<div><h1>Abastecimiento</h1><p class="muted small">Pedido de reposición del camión a la central · Ruta ${esc(u.ruta)}</p></div>
  ${guiaEntrada()}
  ${cardPteAbast()}
  ${yaHoy?`<p class="notice info">Hoy ya enviaste ${plural(yaHoy,'pedido')} a la central.</p>`:''}
  ${falt.length?`<section class="card"><div class="row between"><h2>No llegaron en el pedido anterior</h2><span class="pill warn">${plural(falt.length,'producto')}</span></div>
    ${falt.map(l=>`<div class="total-line"><span>${esc(l.desc)} <span class="xs muted">SKU ${esc(l.sku)}</span></span><span class="num">Faltó ${plural(l.falta,'display')}</span></div>`).join('')}
    <div class="row"><button class="btn primary" type="button" data-a="agregar-faltantes" data-id="${esc(ultRec.id)}">Agregar al pedido nuevo</button><button class="btn" type="button" data-a="descartar-faltantes" data-id="${esc(ultRec.id)}">No pedirlos</button></div></section>`:''}
  ${(()=>{ const R = resumenPerdidas(perdidasDe(DB.actual, desdeDias(7)).filter(x=>!x.alAbast)); return R.length?`<section class="card"><div class="row between"><h2>Venta perdida (7 días)</h2><span class="pill warn">${clp(R.reduce((a,r)=>a+r.monto,0))}</span></div><p class="xs muted">Lo que tus clientes pidieron y no tenías. Súmalo para no volver a quedarte corto.</p>${R.slice(0,6).map(r=>`<div class="total-line"><span>${esc(r.desc)}</span><span class="num">${r.uds.toLocaleString('es-CL')} un</span></div>`).join('')}${R.length>6?`<p class="xs muted">y ${plural(R.length-6,'producto')} más.</p>`:''}<div class="row"><button class="btn primary" type="button" data-a="vp-abast" data-v="7">Agregar al pedido nuevo</button><a class="btn ghost" href="#perdidas">Ver detalle</a></div></section>`:''; })()}
  ${cardSugerido()}
  <section class="card" id="ab-pedido">
    <div class="row between"><h2>Pedido nuevo</h2>${b&&b.lineas.length?`<span class="small muted">${plural(b.lineas.length,'producto')} · ${resumenAb(b.lineas)}</span>`:''}</div>
    ${DB.productos.length?`<div class="field"><label for="ab-q">Buscar producto (código o nombre)</label><input class="input" id="ab-q" type="search" value="${esc(abQ)}" placeholder="Mínimo 2 letras" autocomplete="off"></div>
    <div id="ab-res">${resultadosAbast()}</div>`:'<div class="empty"><p>Carga primero el catálogo de productos.</p><a class="btn primary" href="#productos">Cargar productos</a></div>'}
    ${b&&b.lineas.length?`<div><p class="lbl" style="margin-bottom:4px">Líneas del pedido</p>${b.lineas.map(l=>`<div class="prod"><div style="min-width:0;flex:1 1 180px"><b>${esc(l.desc)}</b><div class="xs muted">SKU ${esc(l.sku)}${prod(l.sku)?' · '+envTit(prod(l.sku)).toLowerCase()+' x'+prod(l.sku).disp:''}${l.modo==='unidad'?'':' · '+(l.cant*abU(l)).toLocaleString('es-CL')+' un'}</div></div>
      <div class="row" style="gap:8px"><div class="seg" role="group" aria-label="Pedir por">${['display','unidad'].map(m=>`<button type="button" data-a="ab-modo" data-sku="${esc(l.sku)}" data-m="${m}" aria-pressed="${(l.modo||'display')===m}">${m==='display'?envTit(prod(l.sku)):'Unidad'}</button>`).join('')}</div>
      <div class="stepper"><button type="button" data-a="ab-menos" data-sku="${esc(l.sku)}" aria-label="Quitar uno de ${esc(l.desc)}">−</button><input class="qty" type="number" inputmode="numeric" min="0" step="1" data-abqty="${esc(l.sku)}" value="${l.cant}" aria-label="Cantidad de ${esc(l.desc)} en ${l.modo==='unidad'?'unidades':'displays'}"><button type="button" class="plus" data-a="ab-mas" data-sku="${esc(l.sku)}" aria-label="Agregar uno de ${esc(l.desc)}">+</button></div><button class="btn sm danger" type="button" data-a="ab-quitar" data-sku="${esc(l.sku)}">Quitar</button></div></div>`).join('')}</div>
    <button class="btn primary block" type="button" data-a="ab-enviar">Enviar pedido a la central</button>`:'<p class="small muted">Busca productos y agrégalos. Las cantidades van en displays o cajas (papas y encurtidos van por caja).</p>'}
  </section>
  ${cardAbRecientes(recientes)}`;
}
/* 2.104: pedidos de abastecimiento recientes con detalle de productos, fotos, valores y recepción */
let abRF = 'todos';
let abCap = (()=>{ try{ return Object.assign({fotos:true, valor:true, cat:false}, JSON.parse(localStorage.getItem(KEY+'_abcap')||'{}')); }catch(e){ return {fotos:true, valor:true, cat:false}; } })();
const AB_EST = {enviado:{t:'En tránsito', c:'#EF9F27'}, recibido:{t:'Recibido', c:'#12a150'}, parcial:{t:'Recibido con faltantes', c:'#D92D20'}, anulado:{t:'Anulado', c:'#9a988f'}};
function abInfo(a){
  const L = a.lineas.map(l=>{ const p = prod(l.sku), u = abU(l), rec = a.estado==='recibido' ? (a.recibido?.[l.sku] ?? l.cant) : null;
    return {...l, p, u, uds:l.cant*u, rec, recU: rec===null?null:rec*u, valor: l.cant*u*(p?.precio||0), cat: p?catDe(p):SIN_CAT}; });
  const falt = L.filter(l=>l.rec!==null && l.rec<l.cant);
  const k = a.estado==='recibido' ? (falt.length?'parcial':'recibido') : a.estado==='enviado' ? 'enviado' : (a.estado||'enviado');
  return {L, k, falt, uds:L.reduce((t,l)=>t+l.uds,0), recU:L.reduce((t,l)=>t+(l.recU??0),0), valor:L.reduce((t,l)=>t+l.valor,0), est:AB_EST[k]||AB_EST.enviado};
}
function cardAbRecientes(recientes){
  if (!recientes.length) return '<section class="card"><h2>Pedidos recientes</h2><div class="empty"><p>Sin pedidos enviados todavía.</p></div></section>';
  const I = recientes.map(a=>({a, ...abInfo(a)}));
  const tr = I.filter(x=>x.k==='enviado'), fa = I.filter(x=>x.k==='parcial');
  const F = {todos:['Todos',()=>true], transito:['En tránsito',x=>x.k==='enviado'], recibidos:['Recibidos',x=>x.k==='recibido'], faltantes:['Con faltantes',x=>x.k==='parcial']};
  const vis = I.filter(F[abRF]?.[1]||F.todos[1]);
  const cap = (k,t,col) => `<button type="button" class="cv-cap" data-a="abr-cap" data-k="${k}" aria-pressed="${!!abCap[k]}"><i style="--k:${col}"></i>${t}</button>`;
  const avatars = L => { const f = L.slice(0,5); return `<span class="abr-av">${f.map(l=>`<span class="abr-ph">${fotoHtml(l.sku,30)}</span>`).join('')}${L.length>5?`<span class="abr-ph abr-mas">+${L.length-5}</span>`:''}</span>`; };
  const cats = L => { const g = {}; L.forEach(l=>{ g[l.cat] = (g[l.cat]||0) + l.uds; }); const tot = L.reduce((t,l)=>t+l.uds,0)||1, pal = ['#2563EB','#0F9F78','#D85A30','#7C3AED','#EF9F27','#0891B2','#DB2777','#65A30D'];
    const e = Object.entries(g).sort((a,b)=>b[1]-a[1]); return `<div class="abr-cb">${e.map(([c,n],i)=>`<i style="width:${(n/tot*100).toFixed(1)}%;background:${pal[i%pal.length]}" title="${esc(c)} ${n} un"></i>`).join('')}</div><div class="uv-ley">${e.slice(0,6).map(([c,n],i)=>`<span style="--k:${pal[i%pal.length]}">${esc(c)} <b class="tnum">${n.toLocaleString('es-CL')} un</b></span>`).join('')}</div>`; };
  const fila = (x, l) => { const pct = l.rec===null ? null : Math.round(Math.min(l.rec,l.cant)/l.cant*100), c = pct===null?'#EF9F27':pct>=100?'#12a150':pct>0?'#EF9F27':'#D92D20';
    const cantTx = (l.modo||'display')==='unidad' ? plural(l.cant,'unidad','unidades') : l.cant+' '+(l.p?envAb(envDe(l.p),l.cant):'disp');
    return `<li class="abr-it">${abCap.fotos?fotoHtml(l.sku,48):''}<div class="abr-in"><b>${esc(l.desc)}</b><span class="xs muted">SKU ${esc(l.sku)}${abCap.cat?' · '+esc(l.cat):''}</span>
      <div class="abr-q"><span class="abr-cant tnum">${cantTx}</span><span class="xs muted tnum">${l.uds.toLocaleString('es-CL')} un${abCap.valor&&l.valor?' · '+clp(l.valor):''}</span></div>
      ${pct!==null?`<div class="abr-rb"><i style="width:${Math.max(pct,3)}%;background:${c}"></i></div><span class="xs" style="color:${c};font-weight:700">${pct>=100?'✓ Llegó completo':'Llegaron '+l.rec+' de '+l.cant+(pct===0?' · no llegó':'')}</span>`:'<span class="xs" style="color:#B26A00;font-weight:700">● En camino</span>'}</div></li>`; };
  const card = x => { const a = x.a, recPct = x.k==='enviado' ? null : Math.round(x.recU/(x.uds||1)*100);
    return `<details class="abr" data-pl="abr-${esc(a.id)}" ${plegAbierto('abr-'+a.id)?'open':''} style="--ec:${x.est.c}">
      <summary><div class="abr-s1"><div style="min-width:0"><b class="abr-f">${esc(fechaCorta(a.envio))}</b><span class="xs muted"> · ${hora(a.envio)}${a.guia?' · Guía '+esc(a.guia.folio||''):''}${a.icbNro?' · ICB '+esc(a.icbNro):''}</span></div><span class="uv-pl"><i></i>${x.est.t}</span></div>
        <div class="abr-s2">${abCap.fotos?avatars(x.L):''}<span class="abr-k"><b class="tnum">${x.L.length}</b><small>productos</small></span><span class="abr-k"><b class="tnum">${resumenAb(a.lineas)}</b><small>${x.uds.toLocaleString('es-CL')} un</small></span>${abCap.valor&&x.valor?`<span class="abr-k"><b class="tnum">${clp(x.valor)}</b><small>valor neto</small></span>`:''}</div>
        ${recPct!==null?`<div class="abr-rb big"><i style="width:${Math.min(100,recPct)}%;background:${x.est.c}"></i></div><span class="xs muted">${x.falt.length?'Faltaron '+plural(x.falt.length,'producto')+' · llegó el '+recPct+'% de las unidades':'Llegó todo · '+x.recU.toLocaleString('es-CL')+' un'}</span>`:''}
        <span class="abr-ver xs">Ver productos <span aria-hidden="true">›</span></span></summary>
      <div class="abr-c">${abCap.cat?cats(x.L):''}
        <ul class="abr-l">${(x.k==='parcial'?[...x.L].sort((p,q)=>(p.rec/p.cant)-(q.rec/q.cant)):x.L).map(l=>fila(x,l)).join('')}</ul>
        <div class="abr-tot"><span>Total</span><b class="tnum">${x.uds.toLocaleString('es-CL')} un${abCap.valor&&x.valor?' · '+clp(x.valor):''}</b></div>
        <div class="row" style="gap:8px;flex-wrap:wrap">${a.estado==='enviado'?`<button class="btn primary" type="button" data-a="ab-ver" data-id="${esc(a.id)}" style="flex:1 1 160px">Confirmar recepción</button>`:''}<button class="btn" type="button" data-a="ab-ver" data-id="${esc(a.id)}" style="flex:1 1 120px">Abrir pedido</button><button class="btn ghost" type="button" data-a="ab-copiar" data-id="${esc(a.id)}">Copiar lista</button></div>
      </div></details>`; };
  return `<section class="card abr-card"><div class="row between"><h2>Pedidos recientes</h2><span class="xs muted">${plural(I.length,'pedido')}</span></div>
    <div class="sc-kpi"><div><span class="xs muted">En tránsito</span><b class="tnum" style="color:${tr.length?'#B26A00':'inherit'}">${tr.reduce((t,x)=>t+x.uds,0).toLocaleString('es-CL')} un</b><span class="xs muted">${plural(tr.length,'pedido')}</span></div><div><span class="xs muted">Valor en camino</span><b class="tnum">${clp(tr.reduce((t,x)=>t+x.valor,0))}</b><span class="xs muted">neto</span></div><div><span class="xs muted">Con faltantes</span><b class="tnum" style="color:${fa.length?'#D92D20':'inherit'}">${fa.length}</b><span class="xs muted">${plural(fa.reduce((t,x)=>t+x.falt.length,0),'producto')}</span></div></div>
    <div class="sc-tabs" role="tablist">${Object.entries(F).map(([k,[t,f]])=>{ const n = I.filter(f).length; return `<button type="button" role="tab" aria-selected="${k===abRF}" class="${k===abRF?'on':''}" data-a="abr-f" data-k="${k}" ${n||k==='todos'?'':'disabled'}>${t}${k!=='todos'&&n?' <span>'+n+'</span>':''}</button>`; }).join('')}</div>
    <div class="cv-capas"><span class="xs muted">Capas</span>${cap('fotos','Fotos','#2563EB')}${cap('valor','Valores','#0F9F78')}${cap('cat','Categorías','#7C3AED')}</div>
    ${vis.length?vis.map(card).join(''):'<p class="small muted">Nada en este filtro.</p>'}
  </section>`;
}
function resultadosAbast(){
  const q = norm(abQ); if (q.length<2) return '';
  const r = DB.productos.filter(p=>norm(p.sku+' '+p.desc).includes(q)).slice(0,30);
  const b = abastBorrador();
  return r.length ? r.map(p=>{ const en = b?.lineas.find(l=>l.sku===p.sku); return `<div class="prod"><div style="min-width:0;flex:1 1 180px"><b>${esc(p.desc)}</b><div class="xs muted">SKU ${esc(p.sku)} · display x${p.disp}</div></div><button class="btn sm ${en?'':'primary'}" type="button" data-a="ab-agregar" data-sku="${esc(p.sku)}">${en?'Sumar 1 (van '+cantAb(en.cant,en.modo)+')':'Agregar'}</button></div>`; }).join('') : `<p class="small muted">Sin productos que coincidan con «${esc(abQ)}».</p>`;
}
/* Carga del pedido en la app oficial de ICB (Pedidos de abastecimiento › Crear pedido › Buscar material):
   la app de ICB no permite recibir pedidos desde otra app, así que se entrega una lista para cargar producto por producto. */
function secIcb(a){
  const ok = a.icbOk || {}, n = a.lineas.filter(l=>ok[l.sku]).length, tot = a.lineas.length;
  return `<section class="card" id="icb-carga"><div class="row between"><h2>Cargar en la app de ICB</h2>${a.icbNro?`<span class="pill ok">Pedido ICB N° ${esc(a.icbNro)}</span>`:`<span class="pill ${n===tot?'ok':'warn'}">${n} de ${tot} cargados</span>`}</div>
    <p class="small muted">En la app de ICB: <b>Pedidos de abastecimiento › Crear pedido</b>. Toca <b>Copiar SKU</b>, pégalo en «Buscar material», pon la cantidad y marca <b>Listo</b> aquí.</p>
    <div class="bono-bar" role="img" aria-label="${n} de ${tot} productos cargados"><i style="width:${tot?n/tot*100:0}%"></i></div>
    <div class="ent-lista">${a.lineas.map(l=>{ const lo = !!ok[l.sku], p = prod(l.sku), uds = l.cant*abU(l);
      return `<div class="ent-l icb-l${lo?' hecho':''}"><span><b class="mono" style="font-size:16px;letter-spacing:.02em">${esc(l.sku)}</b><br>${esc(l.desc)}<br><b>${(l.modo||'display')==='unidad'?plural(l.cant,'unidad','unidades'):l.cant+' '+(p?envAb(envDe(p),l.cant):'disp')}</b><span class="xs muted"> · ${uds.toLocaleString('es-CL')} un</span></span>
        <span class="row" style="gap:6px;flex:none;flex-direction:column;align-items:stretch"><button class="btn sm" type="button" data-a="icb-copiar" data-t="${esc(l.sku)}">Copiar SKU</button><button class="btn sm ${lo?'ok':''}" type="button" data-a="icb-ok" data-id="${esc(a.id)}" data-sku="${esc(l.sku)}" aria-pressed="${lo}">${lo?'Listo ✓':'Listo'}</button></span></div>`; }).join('')}</div>
    <div class="field"><label for="icb-nro">N° del pedido en ICB (cuando lo crees)</label><div class="row" style="flex-wrap:nowrap;gap:8px"><input class="input" id="icb-nro" inputmode="numeric" value="${esc(a.icbNro||'')}" placeholder="Ej: 4000983889" autocomplete="off"><button class="btn" type="button" data-a="icb-nro" data-id="${esc(a.id)}">Guardar</button></div><span class="xs muted">Queda anotado para comparar con la guía cuando llegue.</span></div>
  </section>`;
}
function vAbastDetalle(a){
  const recibiendo = a.estado==='enviado' && abRecepcion;
  const txt = textoAbast(a);
  return `<div><button class="btn sm" type="button" data-a="ab-volver">← Volver</button><h1 style="margin-top:10px;${a.guia?'':'text-transform:capitalize'}">${a.guia?'Guía N° '+esc(a.guia.folio||''):'Pedido del '+esc(fechaCorta(a.envio))}</h1><p class="muted small">Enviado a las ${hora(a.envio)} · ${estadoAbast(a)}${a.recepcion?' · recibido el '+fechaCorta(a.recepcion)+' a las '+hora(a.recepcion):''}</p></div>
  ${a.guia?`<section class="card guia-mini"><div class="row between"><div><p class="eyebrow">ICB · Guía de despacho</p><b style="font-size:18px">N° ${esc(a.guia.folio||'—')}</b><span class="small muted">${a.guia.fecha?' · emitida el '+fechaDMA(a.guia.fecha):''}</span></div><b class="tnum">${clp(a.guia.total||0)}</b></div>${a.guia.url?`<a class="link" href="${esc(a.guia.url)}" target="_blank" rel="noopener">Ver guía en ICB →</a>`:''}</section>`:''}
  ${a.guia && a.estado==='recibido' && faltantes(a).length?`<section class="card"><div class="row between"><h2>Faltantes de la guía</h2><span class="pill warn">${plural(faltantes(a).reduce((s,l)=>s+l.falta,0),'caja')}</span></div><pre class="small" style="white-space:pre-wrap;background:var(--surface-2);border-radius:10px;padding:12px;margin:0;font-family:var(--f-mono)">${esc(textoFaltantesICB(a))}</pre><div class="row"><a class="btn primary" href="https://wa.me/?text=${encodeURIComponent(textoFaltantesICB(a))}" target="_blank" rel="noopener">Informar faltantes por WhatsApp</a><button class="btn" type="button" data-a="copiar-txt" data-t="${esc(textoFaltantesICB(a))}">Copiar</button></div></section>`:''}
  ${a.estado==='enviado'&&!recibiendo?'<p class="notice transito">Estos productos están <b>en tránsito para entrega</b>: todavía no se pueden vender. Cuando lleguen al camión, toca <b>Confirmar recepción</b> y revisa las cantidades.</p>':''}
  <section class="card"><h2>${recibiendo?'¿Cuánto llegó?':'Detalle'}</h2>
    ${recibiendo?'<p class="small muted">Cuenta lo que llegó y corrige la cantidad recibida ('+(a.guia?'en cajas, como viene en la guía':'en la misma unidad pedida: displays o unidades')+'). Solo lo recibido pasa a tu stock disponible; lo que falte se ofrecerá en tu próximo pedido.</p>':''}
    <div class="table-wrap"><table><thead><tr><th>Producto</th><th class="r">Pedido</th><th class="r">Recibido</th></tr></thead><tbody>
    ${a.lineas.map(l=>{const r=a.recibido?.[l.sku]; return `<tr><td>${esc(l.desc)}<div class="xs muted">SKU ${esc(l.sku)}</div></td><td class="r num">${a.guia?plural(l.cant,'caja'):cantAb(l.cant,l.modo)}${a.guia?`<div class="xs muted">${(l.cant*abU(l)).toLocaleString('es-CL')} un</div>`:''}</td><td class="r">${recibiendo?`<input class="input num" style="max-width:96px;text-align:right" inputmode="numeric" data-rec="${esc(l.sku)}" value="${l.cant}" aria-label="Recibido de ${esc(l.desc)} (${l.modo==='unidad'?'unidades':'displays'})">`:(a.estado==='recibido'?`<span class="num" style="${r<l.cant?'color:var(--warn-strong);font-weight:700':''}">${r}</span>`:'<span class="muted">—</span>')}</td></tr>`;}).join('')}
    </tbody></table></div>
    ${a.estado==='enviado'?(recibiendo?'<div class="row"><button class="btn ghost" type="button" data-a="ab-rec-cancel">Cancelar</button><button class="btn primary" type="button" data-a="ab-rec-guardar">Confirmar recepción</button></div>':'<button class="btn primary block" type="button" data-a="ab-recibir">Confirmar recepción</button>'):''}
  </section>
  ${a.guia?'':secIcb(a)}
  ${a.guia?'':`<section class="card"><h2>Enviar a la central</h2><p class="small muted">Comparte el pedido con quien lo prepara en la central.</p>
    <div class="row"><button class="btn" type="button" data-a="ab-copiar" data-id="${esc(a.id)}">Copiar texto</button><a class="btn" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>${enMarco?'':`<button class="btn" type="button" data-a="ab-excel" data-id="${esc(a.id)}">Descargar Excel</button>`}</div>
    <pre class="small" style="white-space:pre-wrap;background:var(--surface-2);border-radius:10px;padding:12px;margin:0;font-family:var(--f-mono)">${esc(txt)}</pre>
  </section>`}`;
}

