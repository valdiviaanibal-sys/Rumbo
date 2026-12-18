/* ================= Medios de pago y comprobantes ================= */
const MEDIOS = {efectivo:'Efectivo', debito:'Débito', tarjeta:'Tarjeta de crédito', transferencia:'Transferencia', cajavecina:'Caja Vecina', credito:'Venta a crédito'};
const MEDIOS_COMP = ['debito','tarjeta','transferencia','cajavecina'];
/* 2.58: transferencia → RUT de quien transfiere y banco de origen */
const BANCOS_CL = ['Banco de Chile','BancoEstado','Cuenta RUT','Santander','BCI','Itaú','Scotiabank','Banco Falabella','Banco Ripley','Banco Security','Banco Consorcio','Banco Internacional','BICE','Coopeuch','Mercado Pago','Tenpo','Mach','Otro'];
function rutValido(s){ const t = normRut(s); if (t.length<7 || t.length>9) return false; const cu = t.slice(0,-1), dv = t.slice(-1); let suma = 0, m = 2; for (let i = cu.length-1; i >= 0; i--){ suma += (+cu[i])*m; m = m===7 ? 2 : m+1; } const r = 11 - (suma % 11), esp = r===11 ? '0' : r===10 ? 'K' : String(r); return dv===esp; }
const rutPagador = st => { if (st.rut!==undefined) return st.rut; const c = cli(st.clienteId || st.cliente || DB.pedidos.find(x=>x.id===st.id)?.clienteId); return c && c.rut ? rutFmt(c.rut) : ''; };
const pagDatos = st => st.pago==='transferencia' ? {rut: rutValido(rutPagador(st)) ? rutFmt(rutPagador(st)) : '', banco: st.banco||''} : {};
const txtPagador = i => i && (i.rut||i.banco) ? [i.rut?'RUT '+i.rut:'', i.banco||''].filter(Boolean).join(' · ') : '';
function camposTransf(st, ctx){
  const r = rutPagador(st), mal = r && !rutValido(r);
  return `<div class="field"><label for="${ctx}-rut">RUT de quien transfiere</label><input class="input" id="${ctx}-rut" data-rut="${ctx}" inputmode="text" autocomplete="off" value="${esc(r)}" placeholder="Ej: 12.345.678-5" aria-invalid="${mal}">${mal?'<span class="small" style="color:var(--warn-strong)">El RUT no es válido. Revisa el dígito verificador.</span>':'<span class="small muted">Por defecto, el RUT del cliente. Cámbialo si transfiere otra persona o empresa.</span>'}</div>
    <div class="field"><label for="${ctx}-banco">Banco de origen <span class="muted xs">(opcional)</span></label><select class="input" id="${ctx}-banco" data-banco="${ctx}"><option value="">Elegir banco…</option>${BANCOS_CL.map(b=>`<option ${st.banco===b?'selected':''}>${esc(b)}</option>`).join('')}</select></div>`;
}
const numLabel = m => m==='transferencia' ? 'N° de transferencia' : m==='cajavecina' ? 'N° de operación Caja Vecina' : 'Código de autorización o N° de operación';
const txtVuelto = v => v==null ? '' : v<0 ? 'Faltan '+clp(-v) : 'Vuelto: '+clp(v);
// Las fotos se guardan aparte (IndexedDB) para no llenar el almacenamiento principal
/* Ver / ocultar contraseña: se agrega un ojo a todos los campos de contraseña, también a los que aparecen después */
const SVG_OJO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const SVG_OJO_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 5.1-5.9"/><path d="M9.9 4.2A9.8 9.8 0 0 1 12 4c6.4 0 10 8 10 8a18.6 18.6 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="m2 2 20 20"/></svg>';
function ojoClaves(){
  document.querySelectorAll('input[type=password]:not([data-ojo])').forEach(inp=>{
    inp.dataset.ojo = '1'; const w = document.createElement('div'); w.className = 'pw'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-ojo'; b.setAttribute('aria-label','Mostrar contraseña'); b.setAttribute('aria-pressed','false'); b.innerHTML = SVG_OJO;
    b.addEventListener('click', ()=>{ const ver = inp.type==='password'; inp.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', String(ver)); b.setAttribute('aria-label', ver?'Ocultar contraseña':'Mostrar contraseña'); b.innerHTML = ver ? SVG_OJO_OFF : SVG_OJO; inp.focus(); });
    w.appendChild(b);
  });
}
let _ojoPend = false;
new MutationObserver(()=>{ if (_ojoPend) return; _ojoPend = true; requestAnimationFrame(()=>{ _ojoPend = false; ojoClaves(); }); }).observe(document.body, {childList:true, subtree:true});
let _fotoFalloT = 0;
function fotoFallo(k, err){ try { regError('Foto no guardada en el teléfono ('+(err||'?')+')', String(k).slice(0,40)); } catch(_){} if (Date.now()-_fotoFalloT > 20000){ _fotoFalloT = Date.now(); setTimeout(()=>{ try { toast('Una foto no se pudo guardar en el teléfono (memoria llena o bloqueada). Libera espacio y vuelve a cargarla.', 8000); } catch(_){} }, 0); } }
const FOTOS = (()=>{
  let dbp = null; const mem = {};
  function abrir(){ if (dbp) return dbp; dbp = new Promise(res=>{ try { const r = indexedDB.open('rumbo_fotos',1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch(e){ res(null); } }); return dbp; }
  async function put(k,v){ const db = await abrir(); if (!db){ mem[k]=v; fotoFallo(k,'sin base'); return; } await new Promise(res=>{ try { const tx = db.transaction('f','readwrite'); tx.objectStore('f').put(v,k); tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => { mem[k]=v; fotoFallo(k, tx.error && tx.error.name); res(); }; } catch(e){ mem[k]=v; res(); } }); }
  async function get(k){ if (mem[k]) return mem[k]; const db = await abrir(); if (!db) return null; return new Promise(res=>{ try { const r = db.transaction('f').objectStore('f').get(k); r.onsuccess = () => res(r.result||null); r.onerror = () => res(null); } catch(e){ res(null); } }); }
  return {put, get, lista:abrir};
})();
let FOTOS_OK = true; FOTOS.lista().then(db=>{ FOTOS_OK = !!db; });
function comprimir(file){
  return new Promise((res,rej)=>{
    if (!file || !/^image\//.test(file.type||'image/')) return rej(new Error('El archivo no es una imagen.'));
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { const max = 1280; const k = Math.min(1, max/Math.max(img.width,img.height)); const w = Math.round(img.width*k), h = Math.round(img.height*k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const cx = c.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,w,h); cx.drawImage(img,0,0,w,h); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg',0.72)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen. Prueba con otra foto.')); };
    img.src = url;
  });
}
/* Fotos de productos: miniaturas de 320 px guardadas en el teléfono. Solo se ven dentro de la app (no van en boletas, facturas ni WhatsApp). */
const FP = {}; const CDN_ZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const verFotos = () => DB.verFotos!==false && Object.keys(FP).length>0;
async function fpIndice(){ return (await FOTOS.get('pf__idx')) || []; }
async function cargarFotosProd(){ try { const idx = await fpIndice(); for (const sku of idx){ const d = await FOTOS.get('pf_'+sku); if (d) FP[sku] = d; } } catch(e){} return Object.keys(FP).length; }
async function fpGuardar(sku, dataUrl){ await FOTOS.put('pf_'+sku, dataUrl); FP[sku] = dataUrl; const idx = await fpIndice(); if (!idx.includes(sku)){ idx.push(sku); await FOTOS.put('pf__idx', idx); } }
async function fpQuitar(sku){ await FOTOS.put('pf_'+sku, null); delete FP[sku]; const idx = (await fpIndice()).filter(x=>x!==sku); await FOTOS.put('pf__idx', idx); }
function miniatura(file, lado=320){
  return new Promise((res,rej)=>{
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = lado/Math.max(img.width,img.height), w = Math.round(img.width*k), h = Math.round(img.height*k);
      const c = document.createElement('canvas'); c.width = lado; c.height = lado; const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0,0,lado,lado);
      cx.imageSmoothingQuality = 'high'; cx.drawImage(img, Math.round((lado-w)/2), Math.round((lado-h)/2), w, h); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg',0.78)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });
}
function skuDeArchivo(nombre){
  const base = String(nombre).replace(/^.*[\\/]/,'').replace(/\.[^.]+$/,'').trim(); const mapa = {}; DB.productos.forEach(p=>{ mapa[norm(p.sku)] = p.sku; });
  const probar = [base, base.replace(/[\s_-]+\d{1,2}$/,''), base.replace(/^0+/,''), base.replace(/[\s_-].*$/,'')];
  for (const c of probar){ const k = norm(c); if (mapa[k]) return mapa[k]; } return null;
}
let fpSt = null;
async function fpCargaMasiva(archivos){
  const lista = []; const sinImg = [];
  for (const f of archivos){
    if (/\.zip$/i.test(f.name) || f.type==='application/zip' || f.type==='application/x-zip-compressed'){
      try { await cargarScript(CDN_ZIP); const z = await JSZip.loadAsync(f);
        for (const e of Object.values(z.files)){ if (e.dir || /(^|\/)(__MACOSX|\.)/.test(e.name) || !/\.(jpe?g|png|webp|gif|bmp)$/i.test(e.name)) continue; lista.push({nombre:e.name, leer:async()=>new Blob([await e.async('uint8array')], {type:'image/'+(e.name.split('.').pop().toLowerCase().replace('jpg','jpeg'))})}); }
      } catch(err){ toast('No pude abrir el ZIP: '+(/conexión/.test(err.message)?err.message:'¿es un archivo ZIP válido?')); }
    } else if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name)) lista.push({nombre:f.name, leer:async()=>f});
    else sinImg.push(f.name);
  }
  if (!lista.length){ toast('No encontré imágenes. Sube fotos (JPG o PNG) o un ZIP con ellas.'); return; }
  fpSt = {total:lista.length, hechas:0, ok:0, sin:[], fallo:[], pend:[]}; render();
  for (const it of lista){
    const sku = skuDeArchivo(it.nombre);
    try { if (!sku){ fpSt.sin.push(it.nombre.replace(/^.*[\\/]/,'')); fpSt.pend.push({n:it.nombre.replace(/^.*[\\/]/,''), d: await miniatura(await it.leer())}); } else { await fpGuardar(sku, await miniatura(await it.leer())); fpSt.ok++; } }
    catch(e){ fpSt.fallo.push(it.nombre.replace(/^.*[\\/]/,'')); }
    fpSt.hechas++; const b = document.getElementById('fp-prog'); if (b) b.textContent = 'Procesando '+fpSt.hechas+' de '+fpSt.total+'…';
  }
  fpSt.fin = true; render(); toast(fpSt.ok+' fotos cargadas.');
}
/* 2.106: íconos por categoría (se usan cuando el producto no tiene foto y en las cabeceras) */
const ICO_CAT = [
  [/galleta|cookie|oblea|wafer|biscoch/, '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r=".9" fill="currentColor"/><circle cx="14.5" cy="9" r=".9" fill="currentColor"/><circle cx="13" cy="14" r=".9" fill="currentColor"/><circle cx="8.5" cy="14.5" r=".9" fill="currentColor"/>'],
  [/pasta|fideo|codo|spagh|tallar|corbata|cabell|espiral/, '<path d="M4 7c2-2 4 2 6 0s4 2 6 0 4 2 4 2M4 12c2-2 4 2 6 0s4 2 6 0 4 2 4 2M4 17c2-2 4 2 6 0s4 2 6 0 4 2 4 2"/>'],
  [/caf|t[eé]\b|infusi|nescaf/, '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>'],
  [/bebid|jugo|agua|n[eé]ctar|gaseos|refresc|energ/, '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><path d="M8 12h8"/>'],
  [/chocol|confit|dulce|caramel|golosin|chupa|mentos|chicle|bomb[oó]n|gomit/, '<path d="M8 8l8 8M7.5 12.5a3.5 3.5 0 0 1 5-5l4 4a3.5 3.5 0 0 1-5 5z"/><path d="M6 10L3 7l1-3 3 1M18 14l3 3-1 3-3-1"/>'],
  [/leche|l[aá]cte|yogur|queso|mantequ/, '<path d="M8 2h8v4l2 3v13H6V9l2-3z"/><path d="M6 9h12M10 14h4"/>'],
  [/aceite|vinagr/, '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>'],
  [/arroz|harina|az[uú]car|legumbr|poroto|lenteja|sal\b/, '<path d="M7 4h10l-1 3 2 4v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8l2-4z"/><path d="M7 7h10"/>'],
  [/cereal|avena|granola|krispi|zucarit|chocapic/, '<path d="M3 11h18a9 9 0 0 1-18 0z"/><circle cx="9" cy="8" r="1.2"/><circle cx="13" cy="7" r="1.2"/><circle cx="16" cy="9" r="1.2"/>'],
  [/snack|papas|ram[ií]t|man[ií]|chips|suflé|doritos/, '<path d="M6 3h12l-1 3 1 3-1 3 1 3-1 3 1 3H6l1-3-1-3 1-3-1-3 1-3z"/>'],
  [/conserv|salsa|ketchup|mayon|mostaz|at[uú]n|sopa|caldo/, '<rect x="5" y="7" width="14" height="14" rx="2"/><path d="M7 3h10v4H7zM5 12h14"/>'],
  [/limpie|deterg|cloro|jab[oó]n|lavaloz|suaviz|desinf/, '<path d="M9 8h6v13H9z"/><path d="M10 8V5h4l3-2M15 5h2"/>'],
  [/papel|higi|pañal|toall|servillet/, '<circle cx="9" cy="12" r="6"/><circle cx="9" cy="12" r="2"/><path d="M9 6h10v12H9"/>'],
];
const ICO_PAL = ['#2563EB','#0F9F78','#D85A30','#7C3AED','#CA8A04','#0891B2','#DB2777','#65A30D'];
function iconoCat(cat, px=24){
  const n = norm(cat||''), m = ICO_CAT.find(([re])=>re.test(n));
  return `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m?m[1]:'<path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3.3 7.5 8.7 5 8.7-5M12 22.5v-10"/>'}</svg>`;
}
const colorCat = cat => { let h = 0; for (const ch of String(cat||'')) h = (h*31 + ch.charCodeAt(0))>>>0; return ICO_PAL[h % ICO_PAL.length]; };
function fotoHtml(sku, px=64){
  if (!verFotos()) return '';
  const p = prod(sku); const d = FP[sku];
  return d ? `<button type="button" class="pd-foto" style="--px:${px}px" data-a="foto-ver" data-sku="${esc(sku)}" aria-label="Ver foto de ${esc(p?p.desc:sku)}"><img src="${d}" alt="" width="${px}" height="${px}" loading="lazy" decoding="async"></button>`
    : (()=>{ const c = p ? catDe(p) : '', k = p ? [famDe(p)||'', c, p.desc].join(' ') : ''; return `<span class="pd-foto vacio" style="--px:${px}px;--tc:${colorCat(c)}" aria-hidden="true">${iconoCat(k, Math.round(px*.46))}</span>`; })();
}
function verFoto(sku){
  const p = prod(sku); if (!p || !FP[sku]) return; const o = document.createElement('div'); o.className = 'fp-zoom'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true'); o.setAttribute('aria-label','Foto de '+p.desc);
  o.innerHTML = `<div class="fp-box"><img src="${FP[sku]}" alt="${esc(p.desc)}"><p><b>${esc(p.desc)}</b><br><span class="muted small">SKU ${esc(p.sku)} · Display ×${p.disp}</span></p><button class="btn block" type="button" data-fpz="cerrar">Cerrar</button></div>`;
  const cerrar = ()=>{ o.remove(); document.removeEventListener('keydown', esc_); }; const esc_ = ev=>{ if (ev.key==='Escape') cerrar(); };
  o.addEventListener('click', ev=>{ if (ev.target===o || ev.target.dataset.fpz) cerrar(); }); document.addEventListener('keydown', esc_); document.body.appendChild(o); o.querySelector('button').focus();
}
/* Documento tributario del pedido: factura, boleta o pendiente de facturar (se emite después en el sistema de facturación) */
const DOCS = {factura:'Factura', boleta:'Boleta', pendiente:'Pendiente de facturar'};
const docNom = p => DOCS[p.doc] || 'Factura';
const pendFact = p => !p.anulado && !p.anterior && p.doc==='pendiente';
const dteOficial = p => !!(p.dte?.folio && !p.dte.manual);   // folio leído del PDF del SII (no escrito a mano)
const docEtiqueta = p => p.dte?.folio ? (p.doc==='boleta'?'Boleta':'Factura')+' N° '+p.dte.folio : p.doc==='pendiente' ? 'Nota de venta '+nroDoc(p) : 'Comprobante '+nroDoc(p);
/* días desde la venta; las ventas del mes anterior aún pendientes se marcan urgentes (plazo usual: día 10 del mes siguiente) */
const diasPend = p => Math.floor((Date.now() - new Date(p.fecha).getTime())/86400000);
const pendMesAnt = p => pendFact(p) && fechaLocal(p.fecha).slice(0,7) < hoy().slice(0,7);
const abonado = p => (p.abonos||[]).reduce((a,x)=>a+x.monto,0);
const devuelto = p => (p.devoluciones||[]).filter(d=>!d.anulada).reduce((a,d)=>a+d.total,0);
const saldoPed = p => p.pagado ? 0 : Math.max(0, p.total - abonado(p) - devuelto(p));
function numeroUsado(num, excluirId){
  const n = norm(num); if (!n) return null;
  return DB.pedidos.find(p=>p.id!==excluirId && ((p.pagoInfo && norm(p.pagoInfo.numero)===n) || (p.cobro && norm(p.cobro.numero)===n) || (p.abonos||[]).some(a=>norm(a.numero)===n)));
}
function validarPago(st, total, excluirId){
  if (MEDIOS_COMP.includes(st.pago)){
    if (!String(st.numero||'').trim()) return 'Falta el '+numLabel(st.pago).replace(/^N°/,'número').toLowerCase()+'.';
    if (st.pago==='transferencia'){ const r = rutPagador(st); if (!String(r).trim()) return 'Falta el RUT de quien transfiere.'; if (!rutValido(r)) return 'El RUT de quien transfiere no es válido. Revisa el dígito verificador.'; }
    if (!st.foto) return 'Falta la foto del comprobante.';
    const u = numeroUsado(st.numero, excluirId);
    if (u) return 'Ese número ya está registrado en el pedido de '+(cli(u.clienteId)?.nombre||'otro cliente')+' ('+fechaCorta(u.fecha)+'). Revisa el comprobante.';
  }
  if (st.pago==='efectivo'){ const rec = parsePrecio(st.recibido); if (rec!=null && rec<total) return 'El monto recibido no alcanza: faltan '+clp(total-rec)+'.'; }
  return '';
}
/* 2.103: visor de comprobantes con recuadro, zoom, giro y capas */
const compI = o => ` data-i="${esc(JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k,v])=>v!==undefined&&v!==null&&v!==''))))}"`;
function fotoCuadro(src, info){
  return `<button type="button" class="fc" data-a="ver-comp" data-t="${esc(info?.titulo||'Comprobante cargado')}"${compI(info||{})} aria-label="Ver la foto en grande"><img src="${esc(src)}" alt="Comprobante cargado"><span class="fc-lupa" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/></svg></span></button>`;
}
let cvSt = (()=>{ try{ return Object.assign({datos:true, realce:false}, JSON.parse(localStorage.getItem(KEY+'_cv')||'{}')); }catch(e){ return {datos:true, realce:false}; } })();
function abrirVisor(src, titulo, info){
  Object.assign(cvSt, {z:1, r:0, big:false, src, titulo, info:info||{}});
  $('#panel-c').innerHTML = `<div class="cv" id="cv"></div>`; pintarVisor(); $('#panel').hidden = false;
}
function pintarVisor(){
  const box = $('#cv'); if (!box) return; const {src, titulo, info:i, z, r, big, datos, realce} = cvSt;
  const chips = [i.monto!=null?['Monto',clp(i.monto),1]:null, i.medio?['Medio',i.medio]:null, i.numero?['N°',i.numero]:null, i.fecha?['Fecha',fechaDM(i.fecha)+' '+new Date(i.fecha).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false})]:null, i.pagador?['Pagó',i.pagador]:null].filter(Boolean);
  const btn = (k,ic,lbl,on) => `<button type="button" class="cv-tb${on?' on':''}" data-a="cv" data-k="${k}" aria-label="${lbl}" title="${lbl}"${on!==undefined?` aria-pressed="${!!on}"`:''}>${ic}</button>`;
  const I = {mas:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>', menos:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>', gira:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>', ajusta:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>', grande:big?'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7M9 7l3 3 3-3M12 21v-7M9 17l3-3 3 3M4 12h16"/></svg>':'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M9 6l3-3 3 3M9 18l3 3 3-3"/></svg>'};
  box.innerHTML = `<div class="cv-h"><div style="min-width:0"><h2>Comprobante</h2><p class="xs muted">${esc(titulo)}</p></div><button type="button" class="cv-x" data-a="panel-cerrar" aria-label="Cerrar">✕</button></div>
    ${src?`<div class="cv-wrap"><div class="cv-stage${big?' big':''}" id="cv-stage">
      <div class="cv-lienzo" style="width:${Math.round(z*100)}%;height:${Math.round(z*100)}%"><img src="${esc(src)}" alt="Comprobante de pago" style="transform:rotate(${r}deg)${r%180? ' scale(.72)':''};${realce?'filter:grayscale(1) contrast(1.9) brightness(1.08)':''}"></div></div>
      ${z>1?`<span class="cv-z tnum">${Math.round(z*100)}%</span>`:''}
      ${datos&&chips.length?`<div class="cv-datos" aria-label="Datos registrados en la app"><span class="cv-dt">App</span>${chips.map(([k,v,m])=>`<span class="cv-c${m?' m':''}"><small>${k}</small><b class="tnum">${esc(v)}</b></span>`).join('')}</div>`:''}
    </div>
    <div class="cv-bar">${btn('menos',I.menos,'Alejar')}${btn('ajusta',I.ajusta,'Ajustar al recuadro')}${btn('mas',I.mas,'Acercar')}<span class="cv-sep"></span>${btn('gira',I.gira,'Girar')}${btn('grande',I.grande,big?'Recuadro normal':'Recuadro alto')}</div>
    <div class="cv-capas"><span class="xs muted">Capas</span>
      <button type="button" class="cv-cap" data-a="cv" data-k="datos" aria-pressed="${datos}" ${chips.length?'':'disabled'}><i style="--k:#2563EB"></i>Datos registrados</button>
      <button type="button" class="cv-cap" data-a="cv" data-k="realce" aria-pressed="${realce}"><i style="--k:#111"></i>Realzar texto</button></div>
    ${chips.length?`<p class="xs muted" style="margin:0">Compara el monto y el N° de la foto con lo registrado. Doble toque para acercar.</p>`:'<p class="xs muted" style="margin:0">Doble toque en la foto para acercar.</p>'}`
    :'<p class="notice">La foto no está guardada en este teléfono.</p>'}
    <button class="btn" type="button" data-a="panel-cerrar">Cerrar</button>`;
  const st = $('#cv-stage'); if (st) st.ondblclick = ev => { const rc = st.getBoundingClientRect(), fx = (ev.clientX-rc.left+st.scrollLeft)/st.scrollWidth, fy = (ev.clientY-rc.top+st.scrollTop)/st.scrollHeight; cvSt.z = cvSt.z>1 ? 1 : 2.5; pintarVisor(); const s2 = $('#cv-stage'); if (s2){ s2.scrollLeft = fx*s2.scrollWidth - s2.clientWidth/2; s2.scrollTop = fy*s2.scrollHeight - s2.clientHeight/2; } };
}
function cvAccion(k){
  const st = $('#cv-stage'), cx = st ? (st.scrollLeft+st.clientWidth/2)/st.scrollWidth : .5, cy = st ? (st.scrollTop+st.clientHeight/2)/st.scrollHeight : .5;
  if (k==='mas') cvSt.z = Math.min(4, +(cvSt.z+0.5).toFixed(1)); else if (k==='menos') cvSt.z = Math.max(1, +(cvSt.z-0.5).toFixed(1)); else if (k==='ajusta') cvSt.z = 1;
  else if (k==='gira') cvSt.r = (cvSt.r+90)%360; else if (k==='grande') cvSt.big = !cvSt.big;
  else if (k==='datos' || k==='realce'){ cvSt[k] = !cvSt[k]; try{ localStorage.setItem(KEY+'_cv', JSON.stringify({datos:cvSt.datos, realce:cvSt.realce})); }catch(e){} }
  pintarVisor(); const s2 = $('#cv-stage'); if (s2 && ['mas','menos'].includes(k)){ s2.scrollLeft = cx*s2.scrollWidth - s2.clientWidth/2; s2.scrollTop = cy*s2.scrollHeight - s2.clientHeight/2; }
}
function formPago(st, total, ctx, conCredito){
  const medios = Object.keys(MEDIOS).filter(k=>conCredito || k!=='credito');
  const rec = parsePrecio(st.recibido); const vuelto = rec!=null ? rec-total : null;
  let extra = '';
  if (st.pago==='efectivo') extra = `<div class="field"><label for="${ctx}-recibido">Monto recibido</label><input class="input num" id="${ctx}-recibido" data-recibido="${ctx}" inputmode="numeric" value="${esc(st.recibido)}" placeholder="${clp(total)}"><span class="small" id="${ctx}-vuelto" style="color:${vuelto!=null&&vuelto<0?'var(--warn-strong)':'var(--ok-fg)'}">${txtVuelto(vuelto)}</span></div>`;
  if (MEDIOS_COMP.includes(st.pago)) extra = `<div class="field"><label for="${ctx}-numero">${numLabel(st.pago)}</label><input class="input" id="${ctx}-numero" data-numero="${ctx}" autocomplete="off" value="${esc(st.numero)}" placeholder="${st.pago==='transferencia'?'Ej: 000123456789':'Ej: 482913'}"></div>${st.pago==='transferencia'?camposTransf(st,ctx):''}
    <div class="field"><span class="lbl">Foto del comprobante${['transferencia','cajavecina'].includes(st.pago)?'':' (voucher)'}</span>
    ${st.foto?`<div class="fc-row">${fotoCuadro(st.foto, {monto:total, medio:MEDIOS[st.pago], numero:st.numero})}<div class="fc-acc"><span class="pill ok">✓ Foto cargada</span><span class="xs muted">Toca la foto para revisarla</span><label class="btn sm" for="${ctx}-foto">Cambiar foto</label><button class="btn sm danger" type="button" data-a="quitar-foto" data-ctx="${ctx}">Quitar</button></div></div>`
    :`<div class="foto-dos"><label class="btn primary" for="${ctx}-foto-cam"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tomar foto</label><label class="btn" for="${ctx}-foto"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/></svg>Desde la galería</label></div><span class="xs muted">${st.pago==='transferencia'?'Foto o captura del comprobante de transferencia':st.pago==='cajavecina'?'Foto del comprobante que entrega Caja Vecina':'Foto del voucher de la máquina'}</span>`}
    <input type="file" id="${ctx}-foto-cam" data-foto="${ctx}" accept="image/*" capture="environment" hidden><input type="file" id="${ctx}-foto" data-foto="${ctx}" accept="image/*" hidden></div>`;
  if (st.pago==='credito') extra = '<p class="small muted">Queda como deuda del cliente. La cobras después desde Inicio o Clientes.</p>';
  const IC_PAGO = {efectivo:'M2 7h20v10H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', debito:'M2 6h20v12H2zM2 10h20M6 15h4', tarjeta:'M2 6h20v12H2zM2 10h20M15 15h3', transferencia:'M4 8h13l-3-3M20 16H7l3 3', cajavecina:'M3 10l9-6 9 6M5 10v9h14v-9M10 19v-5h4v5', credito:'M8 2v4M16 2v4M3 8h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z'};
  return `<div class="field"><span class="lbl">Forma de pago</span><div class="chips pago-grid">${medios.map(k=>`<button class="chip pago-t" type="button" data-a="pago" data-ctx="${ctx}" data-k="${k}" aria-pressed="${st.pago===k}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC_PAGO[k]||IC_PAGO.efectivo}"/></svg><span class="pago-l">${esc(MEDIOS[k]).replace('Transferencia','Transfe&shy;rencia')}</span></button>`).join('')}</div></div>${extra}`;
}
function celdaPago(p){
  if (!p.pagado) return (p.abonos?.length?`<span class="pill info">Abonado ${clp(abonado(p))}</span><div class="xs muted">Saldo ${clp(saldoPed(p))}</div>`:'')+`<button class="btn sm" type="button" data-a="cobrar" data-id="${esc(p.id)}">${p.abonos?.length?'Abonar / cobrar':'Crédito · cobrar'}</button>`;
  const m = p.cobro?.pago || p.pago; const info = p.cobro || p.pagoInfo || {};
  return `${fpEsEvento(p)?fpSello(p,true)+' ':''}<span class="pill ok">${esc(m==='manual'?'Pagado':MEDIOS[m]||'Pagado')}</span>${info.numero?`<div class="xs muted">N° ${esc(info.numero)}</div>`:''}${txtPagador(info)?`<div class="xs muted">${esc(txtPagador(info))}</div>`:''}${info.fotoId?`<button class="btn sm" type="button" style="margin-top:4px" data-a="ver-comp" data-f="${esc(info.fotoId)}" data-t="${esc((cli(p.clienteId)?.nombre||'')+' · '+(MEDIOS[m]||'')+(info.numero?' · N° '+info.numero:'')+' · '+clp(p.total))}">Ver comprobante</button>`:''}`;
}
function cobrosHoy(vid){
  const r = {efectivo:0,debito:0,tarjeta:0,transferencia:0,cajavecina:0};
  DB.pedidos.filter(vigente).forEach(p=>{
    if (p.abonos?.length){ p.abonos.forEach(a=>{ if (!a.previo && a.vendedorId===vid && fechaLocal(a.fecha)===hoy() && r[a.pago]!=null) r[a.pago]+=a.monto; }); return; }
    if (p.pagado && !p.cobro && p.vendedorId===vid && fechaLocal(p.fecha)===hoy() && r[p.pago]!=null) r[p.pago]+=p.total;
    if (p.cobro && p.cobro.vendedorId===vid && fechaLocal(p.cobro.fecha)===hoy() && r[p.cobro.pago]!=null) r[p.cobro.pago]+=p.total;
  });
  return r;
}
let cobroSt = null;
const estadoPago = ctx => ctx==='cb' ? cobroSt : ctx==='cj' ? cajSt : carro;
const cobroObj = st => st.cliente ? {id:null, clienteId:st.cliente, total:deudaCliente(st.cliente), abonos:[], pagado:false, cuenta:true} : DB.pedidos.find(x=>x.id===st.id);
const montoCobro = (p, st) => { const m = parsePrecio(st.monto); return (m==null||st.monto==='') ? saldoPed(p) : m; };
function resumenCobro(p, st){
  const m = montoCobro(p, st), sal = saldoPed(p);
  if (!(m>0)) return {txt:'Escribe un monto mayor a 0.', btn:'Registrar cobro', ok:false};
  if (m>sal) return {txt:'El monto supera el saldo ('+clp(sal)+').', btn:'Registrar cobro', ok:false};
  if (m<sal) return {txt:'Abono de '+clp(m)+'. Quedará un saldo de '+clp(sal-m)+'.', btn:'Registrar abono', ok:true};
  return {txt:'Con este pago el pedido queda pagado completo.', btn:'Confirmar cobro', ok:true};
}
function renderCobro(){
  const p = cobroObj(cobroSt); const sal = saldoPed(p), ab = abonado(p), m = montoCobro(p, cobroSt), r = resumenCobro(p, cobroSt);
  const pends = p.cuenta ? DB.pedidos.filter(q=>vigente(q)&&q.clienteId===p.clienteId&&!q.pagado).sort((a,b)=>a.fecha.localeCompare(b.fecha)) : [];
  $('#panel-c').innerHTML = `<h2>${p.cuenta?'Abonar a la cuenta':ab?'Abonar o cobrar saldo':'Cobrar pedido'}</h2>
    <div class="total-line"><span class="muted">Cliente</span><b>${esc(cli(p.clienteId)?.nombre||'—')}</b></div>
    ${p.cuenta?`<p class="xs muted" style="margin:0">El pago se aplica primero a la factura más antigua, y si sobra, a la siguiente.</p><ul class="xs muted" style="margin:0;padding-left:18px">${pends.map(q=>`<li>${esc(docEtiqueta(q))} · ${fechaCorta(q.fecha)} · saldo ${clp(saldoPed(q))}</li>`).join('')}</ul>`
    :`<div class="total-line"><span class="muted">Pedido del</span><span style="text-transform:capitalize">${fechaCorta(p.fecha)}</span></div>
    <div class="total-line"><span class="muted">Total del pedido</span><span class="num">${clp(p.total)}</span></div>`}
    ${ab?`<div class="total-line"><span class="muted">Abonado (${plural(p.abonos.length,'pago')})</span><span class="num">− ${clp(ab)}</span></div>`:''}
    <div class="total-line" style="align-items:baseline"><b>${p.cuenta?'Deuda total':'Saldo pendiente'}</b><span class="total-big">${clp(sal)}</span></div>
    ${p.abonos?.length?`<ul class="xs muted" style="margin:0;padding-left:18px">${p.abonos.map(a=>`<li>${fechaCorta(a.fecha)} · ${clp(a.monto)} · ${esc(MEDIOS[a.pago]||a.pago)}${a.numero?' · N° '+esc(a.numero):''}${txtPagador(a)?' · '+esc(txtPagador(a)):''}</li>`).join('')}</ul>`:''}
    <div class="field"><label for="cb-monto">Monto que paga ahora</label>
      <input class="input num" id="cb-monto" data-monto="cb" inputmode="numeric" value="${esc(cobroSt.monto)}" placeholder="${clp(sal)}" autocomplete="off">
      <div class="chips" style="margin-top:6px"><button class="chip" type="button" data-a="cb-parte" data-k="1">Saldo completo</button><button class="chip" type="button" data-a="cb-parte" data-k="0.5">Mitad</button></div>
      <span class="small" id="cb-res" style="color:${r.ok?'var(--ok-fg)':'var(--warn-strong)'}">${esc(r.txt)}</span></div>
    ${formPago(cobroSt, m, 'cb', false)}
    <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-a="panel-cerrar">Cancelar</button><button class="btn primary" type="button" id="cb-ok" data-a="confirmar-cobro">${r.btn}</button></div>`;
  $('#panel').hidden = false;
}

