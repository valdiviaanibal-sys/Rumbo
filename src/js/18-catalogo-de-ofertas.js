/* ================= 2.122: Catálogo de ofertas ================= */
const OF_TIPOS = {desc:['% Descuento','#DC2626'], promo:['Lleva y paga','#7C3AED'], vol:['Por volumen','#EA580C'], venc:['Por vencer','#B45309'], esp:['Precio especial','#2563EB']};
function ofertaInfo(p, cid){
  const pc = precioCliente(p, cid), ref = pc.tipo!=='lista' && p.precio>pc.precio ? p.precio : 0, of = (typeof ofertaVigente==='function') ? ofertaVigente(p.sku) : null, t = [];
  if (pc.tipo==='oferta' && ref) t.push('desc'); if (pc.tipo==='especial' && ref) t.push('esp'); if (p.promo) t.push('promo'); if (p.vol) t.push('vol');
  const lote = (typeof vencMios==='function') ? vencMios().find(x=>x.sku===p.sku && vencDias(x.fecha)>=0 && vencDias(x.fecha)<=VENC_AVISO) : null;
  if (of || (lote && ref)) t.push('venc');
  const hasta = [pc.tipo==='oferta' ? p.ofertaHasta : '', of?.hasta||''].filter(Boolean).sort()[0] || '';
  const pct = ref ? pctDesc(ref, pc.precio) : 0;
  const pmPct = Math.max(p.promo && p.promo.n>p.promo.m ? Math.round((1-p.promo.m/p.promo.n)*100) : 0, p.vol && p.vol.precio>0 && p.vol.precio<pc.precio ? Math.round((1-p.vol.precio/pc.precio)*100) : 0);
  return {tipos:t, ref, precio:pc.precio, pct, hasta, ahorroPct: Math.max(pct, pmPct), etiqueta: pct ? '−'+pctTxt(pct) : p.promo ? 'Lleva '+p.promo.n+' paga '+p.promo.m : p.vol ? volTxt(p) : pc.tipo==='especial' ? 'Precio especial' : ''};
}
function catEsOferta(p, o){
  const I = ofertaInfo(p, o.clienteId), T = o.ofTipos || {desc:1,promo:1,vol:1,venc:1,esp:1};
  return I.tipos.some(k=>T[k]) && !(o.ofExcl||{})[p.sku];
}
const catFiltra = (p, o) => o.modo!=='ofertas' || catEsOferta(p, o);
let catSt = null;
function catDefaults(){ const u = yo() || {}, e = DB.empresa || {}; const d = new Date(Date.now()+7*DIA_MS);
  return {clienteId:'', wa: (u.fono && esCelular(u.fono)) ? u.fono : (e.fono||u.fono||''), vence: d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'), ocultarAg:false, txtAg:'Producto en tránsito a la sucursal', soloFoto:false, fotos:true, modo:'todo', ofTipos:{desc:1,promo:1,vol:1,venc:1,esp:1}, ofExcl:{}, ofTitulo:'Ofertas de la semana', nota: DB.catNota||'', mensaje:'Le compartimos nuestro catálogo. Elija sus productos y envíenos el pedido por WhatsApp; lo confirmamos a la brevedad.'}; }
const nombreCatalogo = () => { const c = catSt.clienteId ? cli(catSt.clienteId) : null; return (catSt.modo==='ofertas'?'Ofertas_':'Catalogo_de_productos_')+String(DB.empresa?.razon||'Ruta').replace(/[^\wÁÉÍÓÚÑáéíóúñ]+/g,'_').slice(0,30)+(c?'_'+String(c.codigo||c.nombre).replace(/[^\w-]+/g,'_').slice(0,20):'')+'_'+hoy()+'.html'; };
function catOpciones(){ return {...catSt, wa: fonoDig(catSt.wa)}; }
function vCatalogo(){
  const u = yo(); if (!u) return sinVendedor();
  if (!catSt) catSt = catDefaults();
  const st = DB.stock[DB.actual] || {};
  const base = DB.productos.filter(p=>p.precio>0);
  catSt.ofTipos ||= {desc:1,promo:1,vol:1,venc:1,esp:1}; catSt.ofExcl ||= {}; catSt.modo ||= 'todo';
  const sel = base.filter(p=>!catSt.soloFoto || FP[p.sku]).filter(p=>!(catSt.ocultarAg && (st[p.sku]?.fisico ?? 0) <= 0)).filter(p=>catFiltra(p, catSt));
  const conFoto = sel.filter(p=>FP[p.sku]).length;
  const ofAll = base.map(p=>({p, I:ofertaInfo(p, catSt.clienteId), ag:(st[p.sku]?.fisico ?? 0) <= 0})).filter(x=>x.I.tipos.length);
  const peso = sel.reduce((a,p)=>a+(catSt.fotos&&FP[p.sku]?FP[p.sku].length:0)+260, 32000);
  const waOk = esCelular(catSt.wa);
  const c = catSt.clienteId ? cli(catSt.clienteId) : null;
  return `<div><h1>Catálogo para clientes</h1><p class="muted small">Genera un archivo con tus productos, fotos y precios. El cliente lo abre en su teléfono, arma su pedido y te lo envía por WhatsApp.</p></div>
  <div class="cof-modo" role="group" aria-label="Tipo de catálogo"><button type="button" data-a="cat-modo" data-v="todo" aria-pressed="${catSt.modo!=='ofertas'}"><i aria-hidden="true">🗂️</i><b>Catálogo completo</b><span>${base.length} productos con precio</span></button><button type="button" class="of" data-a="cat-modo" data-v="ofertas" aria-pressed="${catSt.modo==='ofertas'}"><i aria-hidden="true">🔥</i><b>Solo ofertas</b><span>${ofAll.length?plural(ofAll.length,'producto en oferta','productos en oferta'):'No hay ofertas activas'}</span></button></div>
  ${catSt.modo==='ofertas'?cardOfertasCat(ofAll, st):''}
  <section class="card cat-sec"><details class="ocultable" data-k="cat-1" ${seccionAbierta('cat-1')?'open':''}><summary class="row between"><div class="cs-t"><h2>1. Para quién</h2><span class="xs muted cs-r">${c?esc(c.nombre):'Todos los clientes'} · ${waOk?esc(catSt.wa):'falta WhatsApp'}</span></div><span class="oc-t"><span class="oc-b" aria-hidden="true"></span></span></summary>
    <div class="field"><label for="cat-cli">Cliente (opcional)</label><select class="input" id="cat-cli"><option value="">Todos los clientes · precios de lista y ofertas</option>${DB.clientes.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')).map(x=>`<option value="${esc(x.id)}" ${x.id===catSt.clienteId?'selected':''}>${esc(x.nombre)}${x.codigo?' · '+esc(x.codigo):''}${nEsp(x)?' · '+nEsp(x)+' precios especiales':''}</option>`).join('')}</select>
      <span class="xs muted">${c?`Usa los precios especiales de ${esc(c.nombre)} y deja su nombre, RUT y dirección listos en el pedido.`:'Elige un cliente para usar sus precios especiales.'}</span></div>
    <div class="field"><label for="cat-wa">WhatsApp donde llegan los pedidos</label><input class="input" id="cat-wa" inputmode="tel" value="${esc(catSt.wa)}" placeholder="+56 9 1234 5678">${waOk?'':'<span class="xs" style="color:var(--warn-strong)">Escribe un celular válido (+56 9 …). Puedes guardarlo en tu ficha de vendedor.</span>'}</div>
    <div class="field"><label for="cat-msg">Mensaje de bienvenida</label><textarea class="input" id="cat-msg" rows="2">${esc(catSt.mensaje)}</textarea></div>
    <div class="field"><label for="cat-vence">Precios válidos hasta</label><input class="input" id="cat-vence" type="date" min="${hoy()}" value="${esc(catSt.vence)}"></div>
    <div class="field"><label for="cat-nota">Condiciones y horario (última página del PDF)</label><textarea class="input" id="cat-nota" rows="2" maxlength="300" placeholder="Ej: Visitas lunes y jueves de 9:00 a 17:00. Pedido mínimo $30.000.">${esc(catSt.nota||'')}</textarea><span class="xs muted">Una idea por línea. Se guarda para los próximos catálogos.</span></div>
  </details></section>
  <section class="card cat-sec"><details class="ocultable" data-k="cat-2" ${seccionAbierta('cat-2')?'open':''}><summary class="row between"><div class="cs-t"><h2>2. Qué productos</h2><span class="xs muted cs-r">${plural(sel.length,'producto')} · ${conFoto} con foto</span></div><span class="oc-t"><span class="oc-b" aria-hidden="true"></span></span></summary>
    <div class="field"><label for="cat-agm">Productos sin stock en tu camión</label><select class="input" id="cat-agm"><option value="tr" ${catSt.ocultarAg?'':'selected'}>Mostrarlos con aviso (catálogo completo, se pueden pedir)</option><option value="oc" ${catSt.ocultarAg?'selected':''}>Ocultarlos</option></select></div>
    ${catSt.ocultarAg?'':`<div class="field"><label for="cat-agt">Aviso para los productos sin stock</label><input class="input" id="cat-agt" maxlength="60" value="${esc(catSt.txtAg||'')}" placeholder="${esc('Producto en tránsito a la sucursal')}"><span class="xs muted">Sale sobre la foto y en el pedido del cliente. Ej: «Llega el jueves», «Producto en tránsito a la sucursal».</span></div>`}
    <label class="chk"><input type="checkbox" id="cat-sf" ${catSt.soloFoto?'checked':''}> Solo productos con foto</label>
    <label class="chk"><input type="checkbox" id="cat-fotos" ${catSt.fotos?'checked':''}> Incluir fotos</label>
    <div class="total-line"><span>Productos en el catálogo</span><b class="num">${sel.length} de ${catSt.modo==='ofertas'?ofAll.length+' en oferta':DB.productos.length}</b></div>
    ${(()=>{ const sinPrecio = DB.productos.length - base.length, sinStock = catSt.ocultarAg ? base.filter(p=>(st[p.sku]?.fisico ?? 0) <= 0).length : 0, sinFoto = catSt.soloFoto ? base.filter(p=>!FP[p.sku]).length : 0;
      const r = [sinStock?`<li><b>${sinStock}</b> sin stock en tu camión <span class="muted">(elige «Mostrarlos con aviso» para enviar el catálogo completo)</span></li>`:'', sinPrecio?`<li><b>${sinPrecio}</b> sin precio <span class="muted">(ponles precio en Productos y precios)</span></li>`:'', sinFoto?`<li><b>${sinFoto}</b> sin foto <span class="muted">(desmarca «Solo productos con foto»)</span></li>`:''].filter(Boolean);
      return r.length && catSt.modo!=='ofertas' ? `<div class="notice"><b>Quedan fuera ${DB.productos.length - sel.length}:</b><ul style="margin:4px 0 0;padding-left:18px">${r.join('')}</ul></div>` : ''; })()}
    <div class="total-line"><span>Con foto</span><span class="num">${conFoto} de ${sel.length}</span></div>
    <div class="total-line"><span>Tamaño aproximado del archivo</span><span class="num">${(peso/1048576).toFixed(1).replace('.',',')} MB</span></div>
    ${!Object.keys(FP).length?'<p class="notice">Aún no hay fotos cargadas en este teléfono. Cárgalas en Productos → Fotos.</p>':''}
  </details></section>
  <section class="card cat-sec"><details class="ocultable" data-k="cat-3" ${seccionAbierta('cat-3')?'open':''}><summary class="row between"><div class="cs-t"><h2>3. Compartir</h2><span class="xs muted cs-r">Catálogo web con QR, WhatsApp o PDF</span></div><span class="oc-t"><span class="oc-b" aria-hidden="true"></span></span></summary>
    ${catWebHtml(sel, waOk)}
    <h3 class="small" style="margin:16px 0 4px">Compartir con tus clientes</h3>
    <p class="xs muted" style="margin:0 0 8px">Recomendado: el enlace. Llega con foto y título «Catálogo de productos», siempre muestra los precios de hoy y no pesa nada.</p>
    <div class="row"><button class="btn primary" type="button" data-a="cat-enlace">Compartir enlace por WhatsApp</button><button class="btn" type="button" data-a="cat-enlace-copiar">Copiar enlace</button></div>
    <h3 class="small" style="margin:14px 0 4px">O enviar el archivo</h3>
    <p class="xs muted" style="margin:0 0 8px">Para clientes sin internet. Ojo: WhatsApp le cambia el nombre al archivo (ej. «share8150…html») y no se puede evitar.</p>
    <div class="row">${enMarco?'<p class="small muted">Desde este visor no se pueden generar archivos. Abre la app desde su archivo.</p>':`<button class="btn" type="button" data-a="cat-compartir" ${sel.length&&waOk?'':'disabled'}>Compartir archivo</button><button class="btn" type="button" data-a="cat-bajar" ${sel.length&&waOk?'':'disabled'}>Descargar archivo</button>`}<button class="btn" type="button" data-a="cat-previa" ${sel.length?'':'disabled'}>Vista previa</button></div>
    ${enMarco?'':`<h3 class="small" style="margin:14px 0 4px">Catálogo en PDF</h3><p class="xs muted" style="margin:0 0 8px">Solo para ver o imprimir: fotos y precios, sin botones de compra.</p>
    <div class="row"><button class="btn" type="button" data-a="cat-pdf-bajar" ${sel.length?'':'disabled'}>Guardar PDF</button></div>`}
    <p class="xs muted">Se envía como documento (.html). En Android el cliente lo abre con Chrome. En iPhone, WhatsApp a veces lo muestra sin carrito: en ese caso debe tocar «Compartir → Abrir en Safari». Cuando la app esté publicada en internet, el catálogo podrá ir como enlace.</p>
    <div id="cat-previa-box"></div>
  </details></section>`;
}
function cardOfertasCat(ofAll, st){
  const T = catSt.ofTipos, X = catSt.ofExcl, cnt = k => ofAll.filter(x=>x.I.tipos.includes(k)).length;
  const L = ofAll.filter(x=>x.I.tipos.some(k=>T[k])).sort((a,b)=>b.I.ahorroPct-a.I.ahorroPct || a.p.desc.localeCompare(b.p.desc,'es'));
  const inc = L.filter(x=>!X[x.p.sku] && !(catSt.ocultarAg && x.ag)), mx = Math.max(0, ...inc.map(x=>x.I.ahorroPct));
  const antes = inc.filter(x=>x.I.hasta && x.I.hasta < catSt.vence), minH = antes.map(x=>x.I.hasta).sort()[0];
  if (!ofAll.length) return `<section class="card cof"><h2>🔥 Catálogo de ofertas</h2><div class="notice">No tienes productos en oferta. Crea ofertas en <b>Productos</b> (precio oferta, «lleva N paga M» o precio por volumen) o pide precio de oferta para lo que está por vencer.</div></section>`;
  return `<section class="card cof"><div class="cof-h"><div><p class="eyebrow">Catálogo de ofertas</p><h2>${inc.length} ${inc.length===1?'oferta':'ofertas'} en el catálogo</h2></div>${mx?`<span class="cof-mx">hasta −${mx}%</span>`:''}</div>
    <div class="field"><label for="cat-oft">Título del catálogo</label><input class="input" id="cat-oft" maxlength="40" value="${esc(catSt.ofTitulo||'')}" placeholder="Ofertas de la semana"></div>
    <div class="cof-sug">${['Ofertas de la semana','Liquidación','Ofertas de fin de mes','Especial Navidad','Precios de temporada'].map(t=>`<button type="button" class="chip-s" data-a="cat-oft-s" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <p class="lbl" style="margin:6px 0 4px">Qué ofertas incluir</p>
    <div class="cof-t">${Object.entries(OF_TIPOS).map(([k,[t,col]])=>{ const n = cnt(k); return n ? `<button type="button" data-a="cat-oftipo" data-v="${k}" aria-pressed="${!!T[k]}" style="--c:${col}"><b>${n}</b><span>${t}</span></button>` : ''; }).join('')}</div>
    ${antes.length?`<div class="notice small">⏰ <b>${plural(antes.length,'oferta termina','ofertas terminan')}</b> antes del ${esc(fechaDMA(catSt.vence))} (la primera el ${esc(fechaDMA(minH))}). <button type="button" class="lnk" data-a="cat-oft-venc" data-v="${esc(minH)}">Ajustar vigencia al ${esc(fechaDMA(minH))}</button></div>`:''}
    <ul class="cof-l">${L.map(x=>{ const off = !!X[x.p.sku], I = x.I; return `<li class="${off?'off':''} ${x.ag?'ag':''}"><button type="button" class="cof-ck" data-a="cat-ofx" data-id="${esc(x.p.sku)}" aria-pressed="${!off}" aria-label="${off?'Incluir':'Quitar'} ${esc(x.p.desc)}">${off?'':'✓'}</button>${fotoHtml(x.p.sku,44)||'<span class="cof-sf" aria-hidden="true">📦</span>'}
      <div class="cof-tx"><b>${esc(nomProd(x.p.desc))}</b><div class="cof-tg">${I.tipos.map(k=>`<em style="--c:${OF_TIPOS[k][1]}">${k==='desc'&&I.pct?'−'+pctTxt(I.pct):k==='promo'?'Lleva '+x.p.promo.n+' paga '+x.p.promo.m:k==='vol'?esc(volTxt(x.p)):OF_TIPOS[k][0]}</em>`).join('')}${x.ag?'<em class="ag">Sin stock</em>':''}</div>
        <span class="cof-pr">${I.ref?`<s>${clp(I.ref)}</s> `:''}<b>${clp(I.precio)}</b>${I.hasta?` · hasta ${esc(fechaDMA(I.hasta).slice(0,5))}`:''}</span></div></li>`; }).join('')}</ul>
    <div class="cof-pie"><button type="button" class="lnk" data-a="cat-ofx-todos" data-v="1">Incluir todas</button><button type="button" class="lnk" data-a="cat-ofx-todos" data-v="0">Quitar todas</button></div></section>`;
}
/* 2.129: catálogo en la web con QR fijo (como la carta de un local).
   El archivo del catálogo se sube a una dirección fija (GitHub Pages: carpeta catalogo/ del repositorio).
   El QR apunta siempre a esa dirección; al cambiar precios se sube el archivo nuevo y el QR impreso sigue sirviendo.
   Va sin precios por cliente: es público. */
function catWebBase(){ return (/\.github\.io$/.test(location.hostname) || SITIO.dominios.includes(location.hostname)) ? location.origin + location.pathname.replace(/[^/]*$/,'') : 'https://valdiviaanibal-sys.github.io/Rumbo/'; }
function catWebUrl(){ return (DB.catWeb && DB.catWeb.url) || catWebBase()+'catalogo/'; }
function catWebSubir(){ const d = ghDestino(catWebUrl()); if (d && d.path.startsWith('src/')) return 'https://github.com/'+d.owner+'/'+d.repo+'/upload/main/src/static/catalogo'; const m = catWebUrl().match(/^https:\/\/([^./]+)\.github\.io\/([^/]+)\/catalogo\/?$/); return m ? 'https://github.com/'+m[1]+'/'+m[2]+'/upload/main/src/static/catalogo' : ''; }
function catWebHtml(sel, waOk){
  const url = catWebUrl(), sub = catWebSubir(), w = DB.catWeb || {};
  return `<div class="cat-web"><div class="cw-h"><span class="cw-ic" aria-hidden="true">🌐</span><div><b>Catálogo en la web · QR fijo</b><span class="xs muted">Como la carta de un local: el cliente escanea el QR y ve el catálogo completo con carrito, sin recibir ningún archivo.</span></div></div>
    <div class="field" style="margin:10px 0 6px"><label for="cat-web-url">Dirección del catálogo</label><input class="input" id="cat-web-url" type="url" inputmode="url" value="${esc(url)}"></div>
    ${nubeSes() ? catNubeHtml(sel, waOk) : catNubeHtml(sel, waOk) + catPublicarHtml(sel, waOk)}
    ${ghCfg()&&ghCfg().token ? `<div class="cw-qr"><span><b>Comparte el QR</b>: imprímelo o pégalo en el local. Sirve siempre, aunque actualices el catálogo.</span><span class="row" style="gap:8px"><button class="btn" type="button" data-a="cat-web-qr">Mostrar QR</button><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Ver catálogo</a></span></div>
    <details class="cw-mand"><summary class="xs"><span><b>O hacerlo a mano</b> · descargar y subir a GitHub</span></summary><ol class="cw-pasos">
      <li><span><b>Prepara el archivo</b> con los productos elegidos arriba (sin precios de cliente).</span><button class="btn primary" type="button" data-a="cat-web-bajar" ${sel.length&&waOk?'':'disabled'}>Descargar archivo para la web</button></li>
      <li>${sub?`<span><b>Súbelo a GitHub</b>: abre el enlace en el navegador, sube <i>index.html</i> y toca «Commit changes». En 2–3 minutos queda publicado.</span><a class="btn" href="${esc(sub)}" target="_blank" rel="noopener">Abrir GitHub para subir</a>`:`<span><b>Súbelo</b> a tu sitio web, en la dirección de arriba, con el nombre <i>index.html</i>.</span>`}</li>
    </ol></details>` : `<p class="xs muted cw-man">Mientras tanto, a mano:</p>
    <ol class="cw-pasos">
      <li><span><b>Prepara el archivo</b> con los productos elegidos arriba (sin precios de cliente).</span><button class="btn primary" type="button" data-a="cat-web-bajar" ${sel.length&&waOk?'':'disabled'}>Descargar archivo para la web</button></li>
      <li>${sub?`<span><b>Súbelo a GitHub</b>: abre el enlace en el navegador, sube <i>index.html</i> y toca «Commit changes». En 2–3 minutos queda publicado.</span><a class="btn" href="${esc(sub)}" target="_blank" rel="noopener">Abrir GitHub para subir</a>`:`<span><b>Súbelo</b> a tu sitio web, en la dirección de arriba, con el nombre <i>index.html</i>.</span>`}</li>
      <li><span><b>Comparte el QR</b>: imprímelo o pégalo en el local. Sirve siempre, aunque actualices el catálogo.</span><span class="row" style="gap:8px"><button class="btn" type="button" data-a="cat-web-qr">Mostrar QR</button><a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Ver catálogo</a></span></li>
    </ol>`}
    ${w.subido?`<p class="xs muted" style="margin:6px 0 0">Último archivo preparado: ${esc(fechaHoraCorta(w.subido))} · ${plural(w.n||0,'producto')}.</p>`:''}
    <details class="cw-wa"><summary class="xs">Otra opción: QR que abre tu WhatsApp para pedir el catálogo</summary><div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-a="cat-qr" ${waOk?'':'disabled'}>Mostrar QR de WhatsApp</button></div></details></div>`;
}
function catWebBajar(){
  const o = {...catOpciones(), clienteId:null}, html = htmlCatalogo(o);
  catWebMarcar(html, o);
  bajar(new Blob([html], {type:'text/html'}), 'index.html');
  toast('Archivo «index.html» descargado. Ahora súbelo (paso 2).', 6000); render();
}
/* 2.127: QR del catálogo. El cliente lo escanea (en el local, en un afiche o en tu tarjeta) y se abre tu WhatsApp
   con el mensaje «quiero ver el catálogo» listo: le respondes enviando el catálogo. Funciona con cualquier cámara. */
function catQrUrl(){ const e = DB.empresa || {}; const txt = 'Hola, quiero ver el catálogo'+(e.razon?' de '+e.razon:'')+' para hacer un pedido 🛒';
  return 'https://wa.me/'+String(catSt.wa||'').replace(/\D/g,'')+'?text='+encodeURIComponent(txt); }
let catQrArchivo = null;
function catQrMostrar(web){
  const url = web ? catWebUrl() : catQrUrl(), e = DB.empresa || {}, u = yo() || {};
  const el = $('#qx') || Object.assign(document.createElement('div'), {id:'qx'}); el.className = 'qx'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','QR del catálogo');
  el.innerHTML = `<div class="qx-c" style="--qc:#0B6E4F">
    <div class="qx-h"><div style="min-width:0"><span class="qx-k">QR del catálogo</span><h2>${web?'Escanea y mira el catálogo':'Escanea y pide el catálogo'}</h2><p>${esc(e.razon||'')} ${u.ruta?'· Ruta '+esc(u.ruta):''}</p></div><button type="button" class="qx-x" data-cq="cerrar" aria-label="Cerrar">✕</button></div>
    <div class="qx-qr">${qrSvg(url)}</div>
    <p class="qx-nota">${web?'El cliente lo escanea con la cámara y se abre el catálogo completo: elige productos y te envía el pedido por WhatsApp. Sirve aunque actualices el catálogo.':'El cliente lo escanea con la cámara: se abre tu WhatsApp con el mensaje listo y tú le respondes con el catálogo. Imprímelo o pégalo en el mesón del local.'}</p>
    <div class="qx-acc"><button type="button" class="btn primary" data-cq="compartir">Compartir imagen</button><button type="button" class="btn" data-cq="bajar">Guardar imagen</button><button type="button" class="btn ghost" data-cq="cerrar">Cerrar</button></div></div>`;
  if (!el.parentNode) document.body.appendChild(el);
  el.hidden = false; document.body.style.overflow = 'hidden';
  catQrArchivo = null; const cv = qrTarjetaPng(url, web?'Nuestro catálogo':'Pide el catálogo', [e.razon||'Escanea con la cámara', web?'Escanea, elige y pide por WhatsApp':'Te respondemos por WhatsApp'].filter(Boolean), '#0B6E4F');
  cv.toBlob(b=>{ if (b) catQrArchivo = new File([b], 'qr-catalogo.png', {type:'image/png'}); }, 'image/png');
  el.onclick = ev => { if (ev.target===el) return qrCerrar(); const b = ev.target.closest('[data-cq]'); if (!b) return; const k = b.dataset.cq;
    if (k==='cerrar') return qrCerrar();
    if (!catQrArchivo) return toast('Preparando la imagen… vuelve a tocar.');
    if (k==='compartir' && navigator.canShare?.({files:[catQrArchivo]})) navigator.share({files:[catQrArchivo], text:'Escanea para pedir el catálogo'}).catch(()=>{});
    else bajar(catQrArchivo, catQrArchivo.name); };
}
/* 2.157: compartir el ENLACE del catálogo web: llega con vista previa (foto + «Catálogo de productos») */
function textoEnlaceCatalogo(){
  const e = DB.empresa || {}, nOf = (DB.productos||[]).filter(p=>ofertaActiva(p) && (DB.stock[DB.actual]?.[p.sku]?.fisico||0)>0).length;
  return '🛒 *Catálogo de productos'+(e.razon?' · '+e.razon:'')+'*\nPrecios y stock al día'+(nOf?' · 🔥 '+nOf+' ofertas':'')+'. Arma tu pedido y envíalo por WhatsApp:\n'+catWebUrl();
}
async function compartirEnlaceCatalogo(copiar){
  const txt = textoEnlaceCatalogo();
  if (copiar){ try { await navigator.clipboard.writeText(catWebUrl()); toast('Enlace copiado: '+catWebUrl()); } catch(_){ toast(catWebUrl(), 8000); } return; }
  if (navigator.share){ try { await navigator.share({ title:'Catálogo de productos', text: txt.replace(/\n[^\n]*$/, ''), url: catWebUrl() }); return; } catch(err){ if (err && err.name==='AbortError') return; } }
  window.open('https://wa.me/?text='+encodeURIComponent(txt), '_blank', 'noopener');
}
async function compartirCatalogo(soloBajar){
  const html = htmlCatalogo(catOpciones()), nombre = nombreCatalogo();
  const blob = new Blob([html], {type:'text/html'});
  if (!soloBajar){ const f = new File([blob], nombre, {type:'text/html'});
    if (navigator.canShare && navigator.canShare({files:[f]})){ try { await navigator.share({files:[f], title:catSt.modo==='ofertas'?(catSt.ofTitulo||'Ofertas'):'Catálogo', text: catSt.modo==='ofertas' ? '🔥 '+(catSt.ofTitulo||'Ofertas')+' · '+(DB.empresa?.razon||'')+'. Válidas hasta el '+fechaDMA(catSt.vence)+'. Abre el archivo, elige y envíame tu pedido.' : (DB.empresa?.razon||'')+' · Catálogo de productos'}); return; } catch(err){ if (err && err.name==='AbortError') return; } }
    toast('Este teléfono no permite compartir el archivo directo. Se descargó: envíalo por WhatsApp como documento.', 7000); }
  bajar(blob, nombre);
}
/* 2.60: catálogo en PDF con «carrito» por WhatsApp.
   Un PDF no puede llevar un carrito real (los visores del teléfono no ejecutan programas),
   así que cada producto trae botones «Pedir 1 · 2 · 3 · 5» que abren WhatsApp con el pedido listo
   (con el código #RA para cargarlo en la app). Al final va una hoja de pedido para marcar a mano. */
function jpegTam(bin){ let i = 2; while (i < bin.length){ if (bin.charCodeAt(i)!==0xFF){ i++; continue; } const m = bin.charCodeAt(i+1), len = (bin.charCodeAt(i+2)<<8)+bin.charCodeAt(i+3);
  if (m>=0xC0 && m<=0xCF && m!==0xC4 && m!==0xC8 && m!==0xCC) return {h:(bin.charCodeAt(i+5)<<8)+bin.charCodeAt(i+6), w:(bin.charCodeAt(i+7)<<8)+bin.charCodeAt(i+8), comp:bin.charCodeAt(i+9)};
  i += 2+len; } return null; }
/* 2.69: catálogo PDF con diseño editorial.
   Estructura: portada · índice con enlaces · novedades y ofertas · categorías · contraportada.
   Paleta: azul marino (marca), naranja (ofertas y acentos), verde (novedades), azul (en tránsito).
   Tipografía: Helvetica (viene en todos los visores, no pesa) con escala fija 40/24/16/11/8,5/7. */
function pdfCatalogo(o){
  const W = 595, H = 842, M = 30, CW = W-2*M, u = yo() || {}, e = DB.empresa || {}, c = o.clienteId ? cli(o.clienteId) : null, st = DB.stock[DB.actual] || {};
  const C = {navy:'#0f1b3d', navy2:'#1a2a5c', nlin:'#2c3b6b', ora:'#e8501f', oraBg:'#fff1ea', oraTx:'#b23a0e', grn:'#12a150', blu:'#1d4ed8', ink:'#1b2333', mut:'#6b7589', mut2:'#8a93a6', lin:'#e1e6ef', soft:'#f3f5f9', soft2:'#eef1f8', lt:'#b7c3e6', eye:'#9db2ff', wh:'#ffffff'};
  const MAPA = {'−':'-','→':'->','…':'...','’':"'",'‘':"'",'“':'"','”':'"','–':'-','—':'-','›':'»','‹':'«'};
  const enc = s => { let r=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ r+=m; continue; } const k = ch.charCodeAt(0); r += (k<32?' ':(k<256?ch:'?')); } return r; };
  const wid = (s,b,sz,tc) => { let t=0, n=0; for (const ch of enc(s)){ const k = ch.normalize('NFD')[0].charCodeAt(0); t += (k>=32 && k<=126 ? HELV[b?'b':'r'][k-32] : 556); n++; } return t/1000*sz + (tc||0)*n; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const f1 = v => v.toFixed(1);
  let P, A, y;
  const rect = (x,yt,w,h,col)=>P.push(rgb(col)+' rg '+f1(x)+' '+f1(H-yt-h)+' '+f1(w)+' '+f1(h)+' re f');
  const rrect = (x,yt,w,h,r,col,stroke)=>{ const yb=H-yt-h, k=r*0.5523; P.push((stroke?rgb(stroke)+' RG 0.8 w ':'')+(col?rgb(col)+' rg ':'')+[x+r,yb,'m',x+w-r,yb,'l',x+w-r+k,yb,x+w,yb+r-k,x+w,yb+r,'c',x+w,yb+h-r,'l',x+w,yb+h-r+k,x+w-r+k,yb+h,x+w-r,yb+h,'c',x+r,yb+h,'l',x+r-k,yb+h,x,yb+h-r+k,x,yb+h-r,'c',x,yb+r,'l',x,yb+r-k,x+r-k,yb,x+r,yb,'c'].map(v=>typeof v==='number'?f1(v):v).join(' ')+(stroke?(col?' B':' S'):' f')); };
  const circ = (cx,cyt,r,col,stroke,wd)=>{ const cy = H-cyt, k = r*0.5523; P.push((stroke?rgb(stroke)+' RG '+(wd||1)+' w ':'')+(col?rgb(col)+' rg ':'')+[cx+r,cy,'m',cx+r,cy+k,cx+k,cy+r,cx,cy+r,'c',cx-k,cy+r,cx-r,cy+k,cx-r,cy,'c',cx-r,cy-k,cx-k,cy-r,cx,cy-r,'c',cx+k,cy-r,cx+r,cy-k,cx+r,cy,'c'].map(v=>typeof v==='number'?f1(v):v).join(' ')+(stroke?(col?' B':' S'):' f')); };
  const hl = (x1,x2,yt,col,wd,dash)=>P.push((dash?'['+dash+'] 0 d ':'')+rgb(col)+' RG '+(wd||0.6)+' w '+f1(x1)+' '+f1(H-yt)+' m '+f1(x2)+' '+f1(H-yt)+' l S'+(dash?' [] 0 d':''));
  const tx = (s,x,yb,op)=>{ op=op||{}; const sz=op.s||9, b=!!op.b; s = String(s); const w = wid(s,b,sz,op.tc); const xx = op.al==='r'?x-w:(op.al==='c'?x-w/2:x);
    P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+rgb(op.c||C.ink)+' rg '+(op.tc||0)+' Tc '+f1(xx)+' '+f1(H-yb)+' Td ('+esc2(s)+') Tj ET'); return w; };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const lineas = (s,mx,b,sz,n)=>{ const out = []; let cur = ''; String(s).split(/\s+/).forEach(w=>{ const t = cur?cur+' '+w:w; if (wid(t,b,sz)<=mx) cur = t; else { if (cur) out.push(cur); cur = w; } }); if (cur) out.push(cur); if (out.length>n){ out.length = n; out[n-1] = cortar(out[n-1]+' …',mx,b,sz); } return out.map(l=>cortar(l,mx,b,sz)); };
  /* enlaces: a una web (url) o a otra página del mismo PDF (pg) */
  const link = (x,yt,w,h,dest)=>A.push(Object.assign({x,y:H-yt-h,w,h}, typeof dest==='string'?{url:dest}:{pg:dest}));
  const fono = fonoDig(o.wa), waUrl = t => 'https://wa.me/'+fono+'?text='+encodeURIComponent(t);
  const fonoTxt = (()=>{ const d = fono.replace(/^56/,''); return d.length===9 ? '+56 '+d[0]+' '+d.slice(1,5)+' '+d.slice(5) : (o.wa||''); })();
  const IMG = []; const imgDe = sku => { if (o.fotos===false) return null; const d = FP[sku]; if (!d || !/^data:image\/jpe?g;base64,/.test(d)) return null; let found = IMG.find(x=>x.sku===sku); if (found) return found;
    try { const bin = atob(d.split(',')[1]), t = jpegTam(bin); if (!t) return null; found = {sku, bin, w:t.w, h:t.h, gray:t.comp===1, n:'Im'+(IMG.length+1)}; IMG.push(found); return found; } catch(_){ return null; } };
  const img = (im,x,yt,w,h)=>{ const r = Math.min(w/im.w, h/im.h), dw = im.w*r, dh = im.h*r, dx = x+(w-dw)/2, dy = yt+(h-dh)/2; P.push('q '+f1(dw)+' 0 0 '+f1(dh)+' '+f1(dx)+' '+f1(H-dy-dh)+' cm /'+im.n+' Do Q'); };
  /* código de barras EAN-13 dibujado en vectores (se puede escanear impreso) */
  const EAN_L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const EAN_PAR = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
  const eanOk = s => { s = String(s||'').replace(/\D/g,''); if (s.length===12) s = '0'+s; if (s.length!==13) return ''; let t = 0; for (let i=0;i<12;i++) t += Number(s[i])*(i%2?3:1); return (10-t%10)%10===Number(s[12]) ? s : ''; };
  const barras = (s,x,yt,mw,h)=>{ const R = d=>EAN_L[d].replace(/./g,b=>b==='0'?'1':'0'), G = d=>R(d).split('').reverse().join(''); let bits = '101';
    for (let i=1;i<7;i++) bits += EAN_PAR[s[0]][i-1]==='L' ? EAN_L[s[i]] : G(Number(s[i]));
    bits += '01010'; for (let i=7;i<13;i++) bits += R(Number(s[i])); bits += '101';
    let i = 0; while (i<bits.length){ if (bits[i]==='1'){ let j = i; while (j<bits.length && bits[j]==='1') j++; rect(x+i*mw,yt,(j-i)*mw,h,'#111111'); i = j; } else i++; } return bits.length*mw; };
  const titulo = (o.modo==='ofertas' ? (o.ofTitulo||'Ofertas') : '') || e.razon || 'Nuestros productos', vence = fechaDMA(o.vence), iva = preciosConIva()?'IVA incluido':'Precios netos';
  /* páginas: cada una guarda su contenido, enlaces, tipo y sección; los números se resuelven al final */
  const pags = [], tarde = [];
  const abrir = (tipo, sec)=>{ const pg = {P:[], A:[], tipo, sec}; P = pg.P; A = pg.A; pags.push(pg); return pg; };
  const enPag = (pg, fn)=>{ const p0 = P, a0 = A; P = pg.P; A = pg.A; fn(); P = p0; A = a0; };
  const Y0 = 50, YMAX = H-40;
  /* ---------- productos ---------- */
  const OFM = o.modo==='ofertas';
  const prods = DB.productos.filter(p=>p.precio>0).filter(p=>!o.soloFoto || FP[p.sku]).filter(p=>catFiltra(p, o)).map(p=>({p, pc:precioCliente(p, c?.id), ag:(st[p.sku]?.fisico ?? 0) <= 0})).filter(x=>!(o.ocultarAg && x.ag));
  prods.forEach(x=>{ x.ref = x.pc.tipo!=='lista' && x.p.precio>x.pc.precio ? x.p.precio : 0; x.nuevo = esNuevo(x.p); x.oferta = !!(x.ref || x.p.vol || x.p.promo); });
  const ordC = categoriasProd().map(x=>x[0]);
  prods.sort((a,b)=>(ordC.indexOf(catDe(a.p))-ordC.indexOf(catDe(b.p))) || bFam(a.p,b.p) || (a.ag-b.ag) || a.p.desc.localeCompare(b.p.desc,'es'));
  if (OFM) prods.forEach(x=>{ x.oferta = true; x.nuevo = false; x.ah = ofertaInfo(x.p, c?.id).ahorroPct; });
  const novs = prods.filter(x=>x.nuevo).sort((a,b)=>String(b.p.alta||'').localeCompare(String(a.p.alta||''))).slice(0,9);
  const ofs = prods.filter(x=>x.oferta).sort((a,b)=>OFM ? (b.ah||0)-(a.ah||0) : (b.ref?pctDesc(b.ref,b.pc.precio):0)-(a.ref?pctDesc(a.ref,a.pc.precio):0)).slice(0,9);
  const nNov = prods.filter(x=>x.nuevo).length, nOf = prods.filter(x=>x.oferta).length;
  const envN = p => { const e2 = envDe(p); return e2==='caja'?'Caja':e2==='tira'?'Tira':'Display'; };
  const pagDe = {}; /* sku -> página de su categoría */
  /* ---------- tarjeta ---------- */
  const COLS = 3, GAP = 10, cw = (CW-GAP*(COLS-1))/COLS, ch = 214;
  const chip = (t,x,yt,bg,fg,h)=>{ h = h||12; const w = wid(t,true,6.5,0.3)+10; rrect(x,yt,w,h,h/2,bg); tx(t,x+5,yt+h/2+2.4,{s:6.5,b:1,c:fg,tc:0.3}); return w; };
  const tarjeta = (x,yt,it,destacada)=>{ const {p,pc,ag,ref} = it;
    rrect(x,yt,cw,ch,8,C.wh,C.lin);
    const im = imgDe(p.sku), fx = x+8, fy = yt+8, fw = cw-16, fh = 92;
    rrect(fx,fy,fw,fh,6,C.soft); if (im) img(im,fx+4,fy+4,fw-8,fh-8); else tx('Sin foto',fx+fw/2,fy+fh/2+3,{s:7.5,c:C.mut2,al:'c'});
    if (it.nuevo) chip('NUEVO',fx+5,fy+5,C.grn,C.wh,13);
    if (ref || p.vol || p.promo){ const t = ref ? (pc.tipo==='especial'?'PRECIO ESPECIAL':'-'+pctTxt(pctDesc(ref,pc.precio))) : 'OFERTA'; const w = wid(t,true,6.5,0.3)+10; chip(t,fx+fw-5-w,fy+5,C.ora,C.wh,13); }
    if (ag){ rect(fx,fy+fh-17,fw,17,C.blu); tx(cortar(String(o.txtAg||'Producto en tránsito a la sucursal').toUpperCase(),fw-10,true,6.5),fx+fw/2,fy+fh-6,{s:6.5,b:1,c:C.wh,al:'c'}); }
    let ty = yt+113; lineas(p.desc,cw-16,true,8.5,2).forEach(l=>{ tx(l,x+8,ty,{s:8.5,b:1}); ty += 10.5; });
    const ean = eanOk(p.ean);
    tx(cortar('SKU '+p.sku+(p.ean?' · EAN '+String(p.ean).replace(/\D/g,''):''),cw-16,false,6.5),x+8,yt+139,{s:6.5,c:C.mut2});
    const wp = tx(clp(pc.precio),x+8,yt+158,{s:16,b:1,c:ref?C.ora:C.navy}); tx(' c/u',x+8+wp,yt+158,{s:7.5,c:C.mut});
    if (ref){ const t = clp(ref); const ws = wid(t,false,7.5); tx(t,x+cw-8,yt+157,{s:7.5,c:C.mut2,al:'r'}); hl(x+cw-8-ws,x+cw-8,yt+154.5,C.mut2,0.7); }
    const dx = Math.max(1,Number(p.disp)||1), vd = ventaDe(p), env = dx>1 && vd!=='unidad', eT = envN(p);
    if (env){ const we = tx(eT+' de '+dx+' un. = ',x+8,yt+170,{s:7.5,c:C.mut}); tx(clp(dx*pc.precio),x+8+we,yt+170,{s:8,b:1,c:C.ink}); }
    else tx('Venta por unidad',x+8,yt+170,{s:7.5,c:C.mut});
    const pmT = [p.promo?'Lleva '+p.promo.n+' paga '+p.promo.m:'', volTxt(p)].filter(Boolean).join(' · ');
    if (pmT){ rrect(x+8,yt+175,cw-16,13,3,C.oraBg); tx(cortar(pmT,cw-24,true,6.8),x+12,yt+184,{s:6.8,b:1,c:C.oraTx}); }
    const cy = yt+ch-19, cT = env ? eT.toUpperCase()+' ×'+dx : 'UNIDAD';
    chip(cT, x+8, cy, C.soft2, C.navy);
    if (destacada){ const pgx = P; tarde.push(()=>{ const n = pagDe[p.sku]; if (!n) return; const p0 = P; P = pgx; tx('Ver pág. '+n(),x+cw-8,cy+8.5,{s:7,c:C.mut,al:'r'}); P = p0; }); }
    else if (ean) barras(ean, x+cw-8-95*0.72, cy-1, 0.72, 13);
  };
  /* ---------- encabezado de sección (chip + línea + conteo) ---------- */
  const secHead = (num, nombre, extra, bg)=>{ const t1 = num ? num+'  ' : '', t2 = nombre.toUpperCase();
    const w = wid(t1,true,8.5,0.6)+wid(t2,true,8.5,0.6)+18; rrect(M,y,w,18,3,bg||C.navy);
    let xx = M+9; if (t1) xx += tx(t1,xx,y+12.3,{s:8.5,b:1,c:bg?C.wh:C.ora,tc:0.6}); tx(t2,xx,y+12.3,{s:8.5,b:1,c:C.wh,tc:0.6});
    const we = extra ? wid(extra,false,7.5) : 0; if (extra) tx(extra,W-M,y+12,{s:7.5,c:C.mut,al:'r'}); hl(M+w+8,W-M-we-(extra?8:0),y+9,C.lin,0.8); y += 26; };
  /* ---------- grilla con salto de página ---------- */
  const grilla = (items, tipo, sec, head, destacada)=>{
    if (!pags.length || pags[pags.length-1].tipo!==tipo || y+26+ch > YMAX){ abrir(tipo, sec); y = Y0; }
    else { y += 8; }
    const pg0 = pags[pags.length-1]; head(); let col = 0;
    items.forEach(it=>{ if (col===0 && y+ch > YMAX){ abrir(tipo, sec); y = Y0; }
      if (!destacada){ const pgc = pags[pags.length-1]; pagDe[it.p.sku] = ()=>num(pgc); }
      tarjeta(M+col*(cw+GAP), y, it, destacada); col++; if (col===COLS){ col = 0; y += ch+GAP; } });
    if (col) y += ch+GAP; return pg0; };
  const num = pg => pags.indexOf(pg)+1;
  /* ---------- 1. portada ---------- */
  const portada = abrir('portada');
  const banda = 488; rect(0,0,W,banda,OFM?'#B91C1C':C.navy); if (OFM){ rect(0,banda-150,W,150,'#C2410C'); }
  circ(W-60,90,120,null,OFM?'#FDBA74':C.ora,1.2); circ(W-60,90,82,OFM?'#991B1B':C.navy2); circ(W-60,90,82,null,OFM?'#F87171':C.nlin,0.8); circ(W-148,188,10,OFM?'#FDBA74':C.ora);
  const mesTxt = (()=>{ const d = new Date(); return d.toLocaleDateString('es-CL',{month:'long', year:'numeric'}); })();
  tx((OFM?'CATÁLOGO DE OFERTAS':'CATÁLOGO DE PRODUCTOS')+(u.ruta?' · RUTA '+u.ruta:''),M+6,58,{s:8,b:1,c:OFM?'#FFE4D6':C.eye,tc:1.6});
  tx(mesTxt.charAt(0).toUpperCase()+mesTxt.slice(1),M+6,72,{s:8,c:C.lt});
  { const tl = lineas(titulo,CW-40,true,40,2); let ty = 330 - (tl.length-1)*44; tl.forEach(l=>{ tx(l,M+6,ty,{s:40,b:1,c:C.wh}); ty += 44; });
    tx(cortar(OFM ? (e.razon||'')+' · '+plural(prods.length,'producto en oferta','productos en oferta') : (e.giro || 'Distribución mayorista'), CW-40, false, 13),M+6,ty-14,{s:13,c:OFM?'#FFE4D6':C.lt}); }
  { const t1 = (OFM?'Ofertas válidas hasta el ':'Precios válidos hasta el ')+vence; const w1 = wid(t1,true,10)+24; rrect(M+6,banda-62,w1,28,5,OFM?'#7F1D1D':C.ora); tx(t1,M+18,banda-44,{s:10,b:1,c:C.wh});
    const w2 = wid(iva,false,10)+24; rrect(M+6+w1+10,banda-62,w2,28,5,null,'#4a5a8a'); tx(iva,M+18+w1+10,banda-44,{s:10,c:'#dfe6f8'}); }
  y = banda + 40;
  if (c){ tx('PREPARADO PARA',M+6,y,{s:8,b:1,c:C.mut,tc:1.2}); tx(cortar(c.nombre,CW-12,true,22),M+6,y+26,{s:22,b:1}); tx([c.codigo?'Código de cliente '+c.codigo:'', 'Precios especiales aplicados'].filter(Boolean).join(' · '),M+6,y+42,{s:9.5,c:C.mut}); y += 66; }
  else { tx('PARA NUESTROS CLIENTES',M+6,y,{s:8,b:1,c:C.mut,tc:1.2}); const ml = lineas(o.mensaje||'',CW-12,false,11,3); let ty = y+20; ml.forEach(l=>{ tx(l,M+6,ty,{s:11,c:'#3a4458'}); ty += 15; }); y = ty + 12; }
  { const mx = OFM ? Math.max(0, ...prods.map(x=>x.ah||0)) : 0;
    const tiles = OFM ? [[prods.length,'productos en oferta','#B91C1C',null], mx?['−'+mx+'%','ahorro máximo','#EA580C',null]:null, [vence,'válidas hasta',C.navy,null]].filter(Boolean) : [[prods.length,'productos',C.navy,null],[nNov,'novedades',C.grn,'nov'],[nOf,'ofertas y precios por volumen',C.ora,'of']].filter(t=>t[0]||!t[3]); const tw = (CW-12-(tiles.length-1)*10)/tiles.length;
    tiles.forEach((t,i)=>{ const x = M+6+i*(tw+10); rrect(x,y,tw,56,8,C.soft); tx(String(t[0]),x+14,y+29,{s:22,b:1,c:t[2]}); tx(t[1],x+14,y+45,{s:8,c:C.mut}); }); y += 56; }
  { const yb = H-70; hl(M+6,W-M-6,yb-18,C.lin,0.8);
    tx('TU VENDEDOR',M+6,yb,{s:7.5,b:1,c:C.mut,tc:1.2}); tx(cortar(u.nombre||titulo,240,true,12),M+6,yb+17,{s:12,b:1}); tx(fonoTxt,M+6,yb+31,{s:9.5,c:C.mut});
    if (fono.length>=11){ const t = 'Pedir por WhatsApp'; const w = wid(t,true,10.5)+36; rrect(W-M-6-w,yb-6,w,34,17,C.grn); tx(t,W-M-6-w/2,yb+15,{s:10.5,b:1,c:C.wh,al:'c'}); link(W-M-6-w,yb-6,w,34,waUrl('Hola'+(u.nombre?' '+u.nombre:'')+', quiero hacer un pedido del catálogo.')); } }
  /* ---------- 2. índice (se llena al final, cuando se conocen las páginas) ---------- */
  const indice = abrir('indice', 'Índice');
  /* ---------- 3. novedades y ofertas ---------- */
  let pgNov = null, pgOf = null;
  if (novs.length) pgNov = grilla(novs, 'dest', 'Novedades y ofertas', ()=>secHead('', 'Novedades', 'Recién llegados'+(nNov>novs.length?' · '+novs.length+' de '+nNov:''), C.grn), true);
  if (ofs.length) pgOf = grilla(ofs, 'dest', OFM?'Las mejores ofertas':'Novedades y ofertas', ()=>secHead('', OFM?'Las mejores ofertas':'Ofertas', OFM?'Mayor ahorro primero'+(nOf>ofs.length?' · '+ofs.length+' de '+nOf:''):'Mientras más compras, menos pagas'+(nOf>ofs.length?' · '+ofs.length+' de '+nOf:''), C.ora), true);
  /* ---------- 4. categorías ---------- */
  const cats = []; { const g = new Map(); prods.forEach(x=>{ const k = catDe(x.p); if (!g.has(k)) g.set(k, []); g.get(k).push(x); }); [...g].forEach(([k,items],i)=>{
    const nn = String(i+1).padStart(2,'0'); const pg = grilla(items, 'cat', k, ()=>secHead(nn, k, plural(items.length,'producto')), false); cats.push({k, n:items.length, pg, nn}); }); }
  /* ---------- 5. contraportada ---------- */
  const contra = abrir('contra');
  rect(0,0,W,H,C.navy); circ(W+20,H-60,150,null,C.nlin,1); circ(W+20,H-60,100,null,C.ora,1.2);
  y = 96; tx('HACER UN PEDIDO ES FÁCIL',M+16,y,{s:8.5,b:1,c:C.eye,tc:1.6});
  tx('Pide por WhatsApp',M+16,y+44,{s:32,b:1,c:C.wh}); tx('y te lo llevamos',M+16,y+82,{s:32,b:1,c:C.wh});
  y += 124;
  if (fono.length>=11){ const t = 'WhatsApp  '+fonoTxt; const w = wid(t,true,14)+40; rrect(M+16,y,w,44,8,C.grn); tx(t,M+36,y+27.5,{s:14,b:1,c:C.wh}); link(M+16,y,w,44,waUrl('Hola, quiero hacer un pedido del catálogo.')); y += 76; }
  [['Elige tus productos y cantidades en este catálogo.'],['Envía tu pedido por WhatsApp con el nombre o SKU.'],['Te lo entregamos en la próxima visita de tu vendedor.']].forEach((s,i)=>{ circ(M+29,y,13,C.ora); tx(String(i+1),M+29,y+4.5,{s:12,b:1,c:C.wh,al:'c'}); tx(s[0],M+54,y+4,{s:11.5,c:'#dfe6f8'}); y += 38; });
  y += 18; hl(M+16,W-M-16,y,C.nlin,0.8); y += 30;
  tx('CONDICIONES',M+16,y,{s:8.5,b:1,c:C.wh,tc:1.4}); y += 20;
  const cond = ['Medios de pago: efectivo, débito, tarjeta y transferencia.'];
  String(o.nota||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).forEach(s=>cond.push(s));
  if (prods.some(x=>x.ag)) cond.push('Productos «'+String(o.txtAg||'en tránsito').replace(/^producto\s+/i,'')+'»: se entregan cuando lleguen a la sucursal.');
  cond.push('Precios válidos hasta el '+vence+'. '+iva+'. Sujeto a stock.');
  cond.forEach(s=>{ lineas(s,CW-50,false,10,3).forEach(l=>{ tx(l,M+16,y,{s:10,c:C.lt}); y += 15; }); y += 3; });
  tx(cortar([titulo, u.ruta?'Ruta '+u.ruta:'', e.comuna||''].filter(Boolean).join(' · '),CW-40,true,9),M+16,H-50,{s:9,b:1,c:C.wh});
  tx(cortar([u.nombre?'Vendedor: '+u.nombre:'', fonoTxt].filter(Boolean).join(' · '),CW-40,false,8.5),M+16,H-36,{s:8.5,c:C.eye});
  /* ---------- índice: contenido ---------- */
  enPag(indice, ()=>{
    y = 74; tx('ÍNDICE',M+10,y,{s:8.5,b:1,c:C.ora,tc:1.6}); tx('¿Qué buscas hoy?',M+10,y+30,{s:24,b:1}); y += 52;
    const tiles = [pgNov&&[C.grn,'Novedades',nNov+' '+(nNov===1?'producto':'productos'),pgNov], pgOf&&[C.ora,'Ofertas por volumen',nOf+' '+(nOf===1?'producto':'productos'),pgOf]].filter(Boolean);
    if (tiles.length){ const tw = (CW-20-(tiles.length-1)*12)/tiles.length; tiles.forEach((t,i)=>{ const x = M+10+i*(tw+12); rrect(x,y,tw,54,8,t[0]); tx(t[1],x+14,y+24,{s:13,b:1,c:C.wh}); tx(t[2]+' · pág. '+num(t[3]),x+14,y+40,{s:8.5,c:C.wh}); link(x,y,tw,54,t[3]); }); y += 74; }
    const disp = YMAX - 120 - y, rh = Math.max(15, Math.min(28, disp/Math.max(1,cats.length))), fs = rh<20?9:11;
    cats.forEach(k=>{ const yb = y+rh*0.62; tx(k.nn,M+10,yb,{s:fs,b:1,c:C.ora}); const wn = tx(cortar(k.k,300,true,fs),M+40,yb,{s:fs,b:1}); const pt = 'pág. '+num(k.pg), wp = wid(pt,false,fs);
      tx(String(k.n),W-M-10-wp-46,yb,{s:fs-2,c:C.mut2,al:'r'}); tx(pt,W-M-10,yb,{s:fs,c:C.ink,al:'r'}); hl(M+40+wn+8,W-M-10-wp-46-wid(String(k.n),false,fs-2)-8,yb-1,'#b8c0d2',0.8,'1 2.5');
      hl(M+10,W-M-10,y+rh,C.lin,0.6); link(M+10,y,CW-20,rh,k.pg); y += rh; });
    /* cómo leer */
    const by = YMAX - 98; rrect(M+10,by,CW-20,84,8,C.soft); tx('Cómo leer este catálogo',M+24,by+20,{s:9.5,b:1,c:C.navy});
    const ley = [[()=>chip('DISPLAY ×12',M+24,by+30,C.soft2,C.navy),'Cómo se vende: display, caja, tira o unidad.'],[()=>chip('NUEVO',M+24,by+48,C.grn,C.wh),'Producto recién incorporado.'],[()=>chip('-10%',M+24,by+66,C.ora,C.wh),'Oferta o precio por volumen.']];
    ley.forEach((l,i)=>{ l[0](); tx(l[1],M+100,by+39+i*18,{s:8,c:'#3a4458'}); });
    tx('Precio grande = por unidad.',M+300,by+39,{s:8,b:1,c:C.ink}); tx('Debajo, el total del display, caja o tira.',M+300,by+51,{s:8,c:'#3a4458'});
    if (prods.some(x=>x.ag)){ rect(M+300,by+60,64,12,C.blu); tx('EN TRÁNSITO',M+332,by+68.5,{s:6.3,b:1,c:C.wh,al:'c'}); tx('Llega pronto',M+370,by+69,{s:8,c:'#3a4458'}); }
  });
  /* ---------- encabezado y pie de páginas interiores ---------- */
  const tot = pags.length;
  pags.forEach((pg,i)=>{ if (pg.tipo==='portada' || pg.tipo==='contra') return; enPag(pg, ()=>{
    rect(0,0,W,26,C.navy); tx(cortar(titulo,260,true,8.5),M,16.5,{s:8.5,b:1,c:C.wh}); const wt = wid(cortar(titulo,260,true,8.5),true,8.5); tx('  ·  Catálogo',M+wt,16.5,{s:8.5,c:C.lt});
    tx('Válido hasta '+vence,W-M,16.5,{s:8,c:C.lt,al:'r'});
    if (pg.tipo!=='indice'){ tx('« Índice',M,40,{s:7.5,c:C.mut}); link(M-4,30,50,16,indice); if (pg.sec) tx(cortar(pg.sec,300,true,7.5),W-M,40,{s:7.5,b:1,c:C.navy,al:'r'}); }
    hl(M,W-M,H-30,C.lin,0.8);
    const wv = tx(u.nombre||titulo,M,H-17,{s:7.5,b:1,c:C.navy}); if (fonoTxt) tx('  ·  '+fonoTxt,M+wv,H-17,{s:7.5,c:C.mut});
    tx(iva+' · sujeto a stock',W/2,H-17,{s:7,c:C.mut2,al:'c'}); tx('Página '+(i+1)+' de '+tot,W-M,H-17,{s:7.5,c:C.mut,al:'r'}); }); });
  tarde.forEach(f=>f());
  /* ---------- armar PDF ---------- */
  const objs = ['<< /Type /Catalog /Pages 2 0 R /PageMode /UseNone >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const xo = IMG.map(im=>{ objs.push('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /'+(im.gray?'DeviceGray':'DeviceRGB')+' /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.bin.length+' >>\nstream\n'+im.bin+'\nendstream'); return '/'+im.n+' '+objs.length+' 0 R'; });
  const res = '<< /Font << /F1 3 0 R /F2 4 0 R >>'+(xo.length?' /XObject << '+xo.join(' ')+' >>':'')+' >>';
  const base = objs.length; pags.forEach(()=>{ objs.push(null, null); });
  const nObj = i => base + 2*i + 1;
  const kids = [];
  pags.forEach((pg,i)=>{ const cont = pg.P.join('\n');
    const an = pg.A.map(l=>{ const r = '/Rect ['+[l.x,l.y,l.x+l.w,l.y+l.h].map(f1).join(' ')+'] /Border [0 0 0]';
      objs.push('<< /Type /Annot /Subtype /Link '+r+(l.url ? ' /A << /S /URI /URI ('+l.url.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')+') >>' : ' /Dest ['+nObj(pags.indexOf(l.pg))+' 0 R /XYZ 0 '+H+' 0]')+' >>'); return objs.length+' 0 R'; });
    objs[nObj(i)-1] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(nObj(i)+1)+' 0 R /Resources '+res+(an.length?' /Annots ['+an.join(' ')+']':'')+' >>';
    objs[nObj(i)] = '<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'; kids.push(nObj(i)+' 0 R'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const off = []; objs.forEach((ob,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+ob+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  return pdf;
}
const nombreCatalogoPdf = () => nombreCatalogo().replace(/\.html$/,'.pdf');
async function compartirCatalogoPdf(modo){
  const pdf = pdfCatalogo(catOpciones()), nombre = nombreCatalogoPdf(), blob = new Blob([Uint8Array.from(pdf, ch=>ch.charCodeAt(0))], {type:'application/pdf'});
  if (modo!=='bajar'){ const files = [new File([blob], nombre, {type:'application/pdf'})];
    if (modo==='ambos') files.push(new File([new Blob([htmlCatalogo(catOpciones())], {type:'text/html'})], nombreCatalogo(), {type:'text/html'}));
    if (navigator.canShare && navigator.canShare({files})){ try { await navigator.share({files, title:'Catálogo', text:(DB.empresa?.razon||'')+' · Catálogo de productos'}); return; } catch(err){ if (err && err.name==='AbortError') return; } }
    toast('Este teléfono no permite compartir el archivo directo. Se descargó: envíalo por WhatsApp como documento.', 7000); }
  bajar(blob, nombre);
}

/* 2.160: el mensaje de WhatsApp del catálogo ya no trae código: solo el detalle y los datos del cliente.
   Se reconstruye el código #RA desde las líneas «(SKU …)» y sus cantidades, así se carga igual con un toque. */
function detalleARa(txt){
  txt = String(txt||''); if (/#RA:/.test(txt) || !/PEDIDO/i.test(txt) || !/SKU\s+\S/.test(txt)) return '';
  const L = txt.split(/\r?\n/), its = [];
  for (let i = 0; i < L.length; i++){
    const m = L[i].match(/SKU\s+([^\s)_*]+)/); if (!m) continue;
    for (let j = i+1; j < Math.min(L.length, i+5); j++){
      if (/SKU\s+\S/.test(L[j])) break;
      const d = L[j].match(/^[\s*_]*(\d+)\s+\S+\s+x\s*\d+\s*\(/), u = L[j].match(/^[\s*_]*(\d+)\s+unidad/i);
      if (d){ its.push(m[1]+'*'+d[1]+'d'); break; } if (u){ its.push(m[1]+'*'+u[1]+'u'); break; }
    }
  }
  if (!its.length) return '';
  const g = re => (txt.match(re)||[])[1] || '', cliL = g(/Cliente:\*?\s*([^\n]+)/).replace(/[*_]/g,'').trim(), cod = (cliL.match(/\(C[oó]d\.\s*([^)]+)\)/)||[])[1] || '';
  const ide = {id:g(/N°\s*de\s*pedido:\s*([A-Za-z0-9-]+)/), t:Date.now(), n:cliL.replace(/\s*\(C[oó]d\.[^)]*\)/,'').trim(), r:g(/RUT:\*?\s*([0-9.kK-]+)/).trim(), d:g(/Direcci[oó]n:\*?\s*([^\n]+)/).replace(/[*_]/g,'').trim()};
  const o = g(/Observaciones:\*?\s*([^\n]+)/).replace(/[*_]/g,'').trim(); if (o) ide.o = o.slice(0,140);
  if (!ide.id) delete ide.id;
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(ide)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return '#RA:'+(cod?cod.trim()+':':'')+its.join(',')+'~'+b;
}
const conRa = txt => { const r = detalleARa(txt); return r ? String(txt)+'\n'+r : String(txt||''); };
/* Pedido recibido desde el catálogo: la última línea del mensaje trae "#RA:código:SKU*cantidad d|u,..." */
function importarPedidoCatalogo(txt, como){
  txt = conRa(txt);
  if (/#RL:/.test(String(txt||'')) && !/#RA:/.test(String(txt||''))){
    const cm = String(txt).match(/#RL:(\S+)/), cliMsg = cm && cm[1]!=='-' ? cm[1] : '', c = cli(carro.clienteId); let ok = 0; const no = [], trn = [], vistos = new Set();
    String(txt).split(/\n/).forEach(ln=>{ const x = ln.match(/\[([^\]\s]+)\][^\n\d]*?(\d+)\s*(display|displays|disp|cajas?|tiras?|unidades|unidad|un)\b/i); if (!x) return;
      let sku = x[1], cant = Number(x[2]), modo = /^un/i.test(x[3]) ? 'unidad' : 'display'; if (!(cant>0) || vistos.has(sku)) return; vistos.add(sku);
      const pp = prod(sku), dx = Math.max(1, Number(pp?.disp)||1), vd = ventaDe(pp);
      if (pp && vd==='envase' && modo==='unidad' && dx>1){ cant = Math.ceil(cant/dx); modo = 'display'; }
      else if (pp && vd==='unidad' && modo==='display'){ cant = cant*dx; modo = 'unidad'; }
      if (agregarSugerido(sku, cant, modo)) ok++; else if (pp && !carro.editId){ anotarPerdida(sku, modo, 'catalogo', unidadesItem(cant, modo, pp.disp)); trn.push(pp.desc); } else no.push(pp?.desc || sku); });
    return {ok, no, trn, otroCliente: cliMsg && c && c.codigo && norm(c.codigo)!==norm(cliMsg) ? cliMsg : ''};
  }
  const m = String(txt||'').match(/#RA:(?:([^:\s]+):)?([^\s]+)/); if (!m) return {error:'No encontré el código del pedido. Pega el mensaje completo, incluida la última línea que empieza con #RA:.'};
  const cliMsg = m[1]||'', c = cli(carro.clienteId), ide = pedIdent(txt);
  let ok = 0; const no = [], trn = [];
  const its = m[2].split('~')[0].split(','), qc = its.length===1 ? String(txt).match(/Cantidad:\s*(\d+)\s*(display|displays|disp|caja|cajas|tira|tiras|unidad|unidades|un)\b/i) : null;
  its.forEach(t=>{ const x = t.match(/^(.+)\*(\d+)([du])$/); if (!x) return; const sku = x[1]; let cant = Number(x[2]), modo = x[3]==='d'?'display':'unidad';
    if (qc && Number(qc[1])>0){ cant = Number(qc[1]); modo = /^un/i.test(qc[2]) ? 'unidad' : 'display'; }
    { const pp = prod(sku), dx = Math.max(1, Number(pp?.disp)||1), vd = ventaDe(pp);
      if (pp && vd==='envase' && modo==='unidad' && dx>1){ cant = Math.ceil(cant/dx); modo = 'display'; }
      else if (pp && vd==='unidad' && modo==='display'){ cant = cant*dx; modo = 'unidad'; } }
    if (agregarSugerido(sku, cant, modo)) ok++; else if (prod(sku) && !carro.editId){ anotarPerdida(sku, modo, 'catalogo', unidadesItem(cant, modo, prod(sku).disp)); trn.push(prod(sku).desc); } else no.push(prod(sku)?.desc || sku); });
  let otro = cliMsg && c && c.codigo && norm(c.codigo)!==norm(cliMsg) ? cliMsg : '';
  if (!otro && ide && c && c.rut && rutValido(ide.r) && normRut(c.rut)!==normRut(ide.r)) otro = (ide.n||'otro cliente')+' (RUT '+rutFmt(ide.r)+')';
  if (ide) pedOrigen(ide, como, !otro);
  return {ok, no, trn, otroCliente: otro};
}








