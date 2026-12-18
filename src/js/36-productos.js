/* ================= Productos ================= */
let qProd = '', catProd = '', famProd = '', stkCat = '', stkFam = '';
let prodEdit = null, soloOfertas = false, prodNuevo = false, prodVenc = null;
function listaCatalogo(){ const q = norm(qProd); return DB.productos.filter(p=>(!q||norm(textoBusq(p)).includes(q)) && (!soloOfertas || ofertaActiva(p)) && (!catProd || okCat(p,catProd)) && (!famProd || famDe(p)===famProd)); }
function vProductos(){
  const lista = listaCatalogo();
  const nOf = DB.productos.filter(ofertaActiva).length;
  return `<header class="cl-head"><div><p class="eyebrow">${plural(DB.productos.length,'producto')} · precios ${preciosConIva()?'con IVA incluido':'netos'}</p><h1>Productos y precios</h1></div></header>
  ${(()=>{ const L = DB.productos.filter(p=>p.ofertaAuto && ofertaActiva(p)); return L.length && !imp ? `<div class="notice info row between"><span><b>${L.length===1?'1 producto bajó':L.length+' productos bajaron'} de precio</b> en la última lista y ${L.length===1?'está marcado':'están marcados'} como oferta. Se ven con el precio anterior tachado en el pedido y en el catálogo.</span><span class="row" style="gap:8px"><button class="btn sm" type="button" data-a="of-auto-ver">Ver</button><button class="btn sm ghost" type="button" data-a="of-auto-quitar">Quitar estas ofertas</button></span></div>` : ''; })()}
  ${cardDisplayX1()}
  ${vImportar('precios')}
  ${vImportar('productos')}
  ${DB.productos.length?vFotosCarga():''}
  <section class="card">
    <div class="row between"><h2>Catálogo</h2><div class="row" style="gap:8px"><button class="btn sm primary" type="button" data-a="prod-nuevo" aria-expanded="${prodNuevo}">${prodNuevo?'Cerrar':'+ Nuevo producto'}</button>${DB.productos.length?'<button class="btn sm ghost" type="button" data-a="vaciar">Vaciar catálogo</button>':''}</div></div>
    ${prodNuevo?formProdNuevo():''}
    ${DB.productos.length?`<div class="cl-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><label class="sr" for="q-prod">Buscar producto</label><input id="q-prod" type="search" value="${esc(qProd)}" placeholder="SKU o descripción" autocomplete="off"></div>
    <div class="seg" role="group" aria-label="Filtrar"><button type="button" data-a="prod-filtro" data-v="0" aria-pressed="${!soloOfertas}">Todos</button><button type="button" data-a="prod-filtro" data-v="1" aria-pressed="${soloOfertas}">En oferta · ${nOf}</button></div>
    ${filtrosCat('prod', catProd, famProd)}
    ${(qProd||catProd||famProd||soloOfertas)&&lista.length?`<div class="pe-masivo"><label for="cat-masivo">Poner categoría a los ${lista.length} productos que se ven</label><div class="row"><input class="input" id="cat-masivo" list="dl-cat" placeholder="Ej: Marco Polo 1" autocomplete="off"><button class="btn sm" type="button" data-a="prod-cat-masivo">Aplicar</button></div>
      <span class="lbl" style="margin-top:6px">Cómo viene y se vende (los ${lista.length} que se ven)</span><div class="env-ed"><select class="input" id="env-masivo" aria-label="Viene en"><option value="">Viene en… (sin cambio)</option>${ENV_OPS.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select><select class="input" id="venta-masivo" aria-label="Se vende"><option value="">Se vende… (sin cambio)</option>${VENTA_OPS.map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select><button class="btn sm" type="button" data-a="prod-env-masivo">Aplicar</button></div></div>`:''}
    <datalist id="dl-fam">${[...new Set(DB.productos.map(famDe).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
    <datalist id="dl-cat">${categoriasProd().map(([c])=>`<option value="${esc(c)}">`).join('')}</datalist>
    ${prodEdit&&prod(prodEdit)?`<section class="pe-box" id="pe-box" aria-label="Editar producto"><div class="cl-bar"><div><p class="eyebrow">Editando · SKU ${esc(prodEdit)}</p><h2>${esc(prod(prodEdit).desc)}</h2></div></div>${formProd(prod(prodEdit))}</section>`:''}
    <div class="table-wrap"><table><thead><tr><th>SKU</th><th>Descripción</th><th>Cómo viene · se vende</th><th class="r">Precio unit. ${lblIva()}</th><th class="r">Precio caja / display</th><th class="r">Stock</th><th></th></tr></thead><tbody id="tabla-prod">${filasCatalogo(lista)}</tbody></table></div>`:'<div class="empty"><h3>Catálogo vacío</h3><p>Carga tu Excel arriba para empezar.</p></div>'}
  </section>`;
}
function vFotosCarga(){
  const n = Object.keys(FP).filter(k=>prod(k)).length, st = fpSt;
  return `<section class="card" aria-labelledby="fp-t"><div class="row between"><h2 id="fp-t">Fotos de productos</h2><span class="pill ${n?'ok':'neutral'}">${n} de ${DB.productos.length} con foto</span></div>
    <p class="small muted">Las fotos se ven solo dentro de la app (pedido, productos y stock). No aparecen en boletas, facturas ni mensajes. Ponle a cada foto el SKU como nombre, por ejemplo <b>10045.jpg</b>, y súbelas todas juntas o en un ZIP.</p>
    ${st&&!st.fin?`<p class="notice" id="fp-prog" role="status">Procesando ${st.hechas} de ${st.total}…</p>`:''}
    ${FOTOS_OK?'':'<p class="notice" role="alert"><b>Ojo:</b> este visor no permite guardar fotos de forma permanente. Se ven ahora, pero al cerrar la app se pierden. Abre la app desde su archivo o desde su página para que queden guardadas.</p>'}
    ${st&&st.fin?`<div class="notice ${st.sin.length||st.fallo.length?'':'ok'}" role="status"><b>${st.ok} de ${st.total} fotos cargadas.</b>${st.sin.length?`<br>${st.sin.length} no coinciden con ningún SKU (el teléfono suele cambiarles el nombre a números). Asígnalas abajo, una por una.`:''}${st.fallo.length?`<br>${st.fallo.length} no se pudieron leer: ${esc(st.fallo.slice(0,4).join(', '))}.`:''}<br><button class="btn sm ghost" type="button" data-a="fp-ok">Entendido</button></div>`:''}
    ${st&&st.pend&&st.pend.length?`<div class="fp-pend"><p class="eyebrow">Fotos por asignar · ${st.pend.length}</p>${st.pend.map((x,i)=>`<div class="fp-fila"><img src="${x.d}" alt="" width="64" height="64"><div style="min-width:0;flex:1"><div class="xs muted" style="overflow-wrap:anywhere">${esc(x.n)}</div><select class="input" data-fpasoc="${i}" aria-label="Producto de la foto ${i+1}"><option value="">¿De qué producto es?</option>${DB.productos.filter(p=>!FP[p.sku]).sort((a,b)=>a.desc.localeCompare(b.desc,'es')).map(p=>`<option value="${esc(p.sku)}">${esc(p.desc)} · ${esc(p.sku)}</option>`).join('')}</select><button class="btn sm ghost" type="button" data-a="fp-descartar" data-i="${i}">Descartar foto</button></div></div>`).join('')}</div>`:''}
    <div class="row"><button class="btn primary" type="button" data-a="fp-elegir">Cargar fotos o ZIP</button><button class="btn" type="button" data-a="fp-carpeta">Elegir carpeta</button>${n?'<button class="btn" type="button" data-a="fp-zip">Descargar fotos (ZIP)</button><button class="btn ghost danger-t" type="button" data-a="fp-todas-quitar">Quitar todas</button>':''}</div>
    ${n?'<p class="xs muted">Las fotos también van dentro del respaldo. El ZIP sirve para cargarlas en otro teléfono con «Cargar fotos o ZIP».</p>':''}
    <input type="file" id="fp-archivos" accept="image/*,.zip,application/zip" multiple hidden><input type="file" id="fp-carpeta" webkitdirectory multiple hidden></section>`;
}
function filasCatalogo(lista){
  const ord = ordenCat(lista).slice(0,500), nc = {}; ord.forEach(p=>{ const c = catDe(p); nc[c] = (nc[c]||0)+1; });
  let ultCat = null, ultFam = null;
  return ord.map(p=>{
    let cab = catDe(p)!==ultCat ? `<tr class="cat-grp"><td colspan="7">${esc(catDe(p))} <span>${nc[catDe(p)]}</span></td></tr>` : '';
    if ((catDe(p)!==ultCat || famDe(p)!==ultFam) && famDe(p)) cab += `<tr class="fam-grp"><td colspan="7">${esc(famDe(p))}</td></tr>`;
    ultCat = catDe(p); ultFam = famDe(p);
    const of = ofertaActiva(p), venc = p.oferta>0 && !of;
    const pv = precioVigente(p);
    const ft = verFotos();
    const tagOf = of?`<span class="tag oferta"${p.ofertaAuto?` title="Bajó de precio el ${esc(fechaDMA(p.ofertaAuto.desde))}"`:''}>${p.ofertaAuto?'Bajó de precio':'Oferta'} −${pctTxt(pctDesc(p.precio,p.oferta))}${p.ofertaHasta?' · hasta el '+fechaDMA(p.ofertaHasta).slice(0,5):''}</span>`:venc?'<span class="tag">Oferta vencida</span>':'';
    const tagPromo = promoTag(p);
    return cab+`<tr class="cat-tr${prodEdit===p.sku?' pe-sel':''}${esNuevo(p)?' tr-nuevo':''}"><td><span class="mono cat-sku">${esc(p.sku)}</span><div class="cat-m">${ft?fotoHtml(p.sku,72):''}<div class="cat-mt"><b>${esc(p.desc)}${nuevoTag(p)}</b>${vencTagProd(p)}<span class="xs muted mono">SKU ${esc(p.sku)}</span>${tagOf}${tagPromo}</div></div></td><td class="cat-desc">${ft?'<div class="fp-celda">'+fotoHtml(p.sku,44)+'<div>':''}${esc(p.desc)}${of?`<div><span class="tag oferta">Oferta −${pctTxt(pctDesc(p.precio,p.oferta))}${p.ofertaHasta?' · hasta '+fechaDMA(p.ofertaHasta):''}</span></div>`:venc?'<div><span class="tag">Oferta vencida</span></div>':''}${ft?'</div></div>':''}</td>
      <td class="cat-env"><div class="env-ed">${selEnv('', p, `data-penv="${esc(p.sku)}"`)}<label class="env-x">x<input class="input num" data-pdisp="${esc(p.sku)}" inputmode="numeric" value="${p.disp}" aria-label="Unidades por envase de ${esc(p.desc)}"></label>${selVenta('', p, `data-pventa="${esc(p.sku)}"`)}</div></td>
      <td class="r num">${of?`<s class="muted">${clp(p.precio)}</s><br><b>${clp(pv)}</b>`:clp(p.precio)}</td>
      <td class="r num ${of?'':'muted'}">${clp(pv*p.disp)}</td>
      <td class="r num"><b class="${stkVer(DB.actual,p.sku).fisico>0?'':'cero'}">${stockDU(stkVer(DB.actual,p.sku).fisico,p.disp,envDe(p))}</b></td>
      <td class="r"><div class="pv-acc"><button class="btn sm ghost" type="button" data-a="prod-editar" data-sku="${esc(p.sku)}" aria-expanded="${prodEdit===p.sku}">${prodEdit===p.sku?'Cerrar':'Editar'}</button><button class="btn sm ghost" type="button" data-a="prod-venc" data-sku="${esc(p.sku)}" aria-expanded="${prodVenc===p.sku}">${prodVenc===p.sku?'Cerrar':'⏳ Vencimiento'}</button></div></td></tr>
${prodVenc===p.sku?`<tr class="pv-tr"><td colspan="7">${formVencProd(p)}</td></tr>`:''}`;
  }).join('') || '<tr><td colspan="7" class="muted">Sin resultados.</td></tr>';
}
/* 2.145: vencimiento desde Productos y precios, para cualquier producto (queda en el camión de quien está usando la app) */
function lotesSku(sku){ return vencMios().filter(x=>x.sku===sku); }
function vencTagProd(p){ const L = lotesSku(p.sku); if (!L.length) return ''; const x = L[0], d = vencDias(x.fecha);
  return `<span class="tag pv-tag ${d<0?'mal':d<=VENC_URGENTE?'urg':''}">⏳ ${d<0?'vencido':'vence '+esc(fechaDM(x.fecha+'T00:00:00'))}${L.length>1?' · '+L.length+' lotes':''}</span>`; }
function formVencProd(p){
  const L = lotesSku(p.sku), u = yo() || {}, st = stkVer(DB.actual, p.sku).fisico || 0;
  return `<form id="f-venc-prod" class="pv-form" data-sku="${esc(p.sku)}" autocomplete="off">
    <p class="small" style="grid-column:1/-1;margin:0"><b>Vencimiento de ${esc(p.desc)}</b> · se guarda en el camión de ${esc(u.nombre||'este usuario')}${u.ruta?' (Ruta '+esc(u.ruta)+')':''}.</p>
    ${L.length?`<ul class="pv-lotes" style="grid-column:1/-1">${L.map(x=>`<li><span>Vence <b>${esc(fechaDMA(x.fecha))}</b>${x.elab?' · elaborado '+esc(fechaDMA(x.elab)):''}${x.cant?' · '+x.cant.toLocaleString('es-CL')+' un':''}</span><span class="xs muted">${esc(txtVence(x.fecha))}</span></li>`).join('')}</ul>`:''}
    <div class="field"><label for="pv-elab">Elaboración <span class="muted">(opcional)</span></label><input class="input" id="pv-elab" type="date" max="${hoy()}"></div>
    <div class="field"><label for="pv-fecha">Vencimiento</label><input class="input" id="pv-fecha" type="date" required></div>
    <div class="field"><label for="pv-cant">Unidades</label><input class="input num" id="pv-cant" inputmode="numeric" placeholder="${st>0?'En camión: '+st.toLocaleString('es-CL'):'Ej: 24'}"></div>
    <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">${L.length?'Agregar otro lote':'Guardar vencimiento'}</button>${L.length?'<a class="btn" href="#stock">Ver en Mi stock</a>':''}</div>
  </form>`;
}
function formProd(p){
  return `<form id="f-prod" class="pe" novalidate data-sku="${esc(p.sku)}">
    <div class="row" style="gap:12px;align-items:center"><span class="pd-foto${FP[p.sku]?'':' vacio'}" style="--px:72px;cursor:default">${FP[p.sku]?`<img src="${FP[p.sku]}" alt="Foto de ${esc(p.desc)}">`:'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3.3 7.5 8.7 5 8.7-5M12 22.5v-10"/></svg>'}</span>
      <div class="row" style="gap:8px"><button class="btn sm" type="button" data-a="fp-uno" data-sku="${esc(p.sku)}">${FP[p.sku]?'Cambiar foto':'Agregar foto'}</button>${FP[p.sku]?`<button class="btn sm ghost" type="button" data-a="fp-quitar" data-sku="${esc(p.sku)}">Quitar</button>`:''}</div>
      <input type="file" id="fp-uno" data-fpuno="${esc(p.sku)}" accept="image/*" hidden></div>
    <div class="form-grid">
      <div class="field" style="grid-column:1/-1"><label for="pe-desc">Descripción</label><input class="input" id="pe-desc" value="${esc(p.desc)}"></div>
      <div class="field" style="grid-column:1/-1"><label for="pe-cat">Categoría</label><input class="input" id="pe-cat" list="dl-cat" value="${esc(p.cat||'')}" placeholder="${esc(catDe(p))}" autocomplete="off"><span class="xs muted">Si la dejas vacía, se usa la de la lista de precios (por código).</span></div>
      <div class="field" style="grid-column:1/-1"><label for="pe-fam">Familia (dentro de la categoría)</label><input class="input" id="pe-fam" list="dl-fam" value="${esc(p.fam||'')}" placeholder="Ej: Papas Fritas" autocomplete="off"></div>
      <div class="field"><label for="pe-env">Viene en</label>${selEnv('pe-env', p)}</div>
      <div class="field"><label for="pe-disp">Unidades por envase</label><input class="input num" id="pe-disp" inputmode="numeric" value="${p.disp}"></div>
      <div class="field" style="grid-column:1/-1"><label for="pe-venta">Se vende</label>${selVenta('pe-venta', p)}<span class="xs muted">Envase y unidad: el pedido deja elegir. Solo por envase: no se venden sueltas (ej: Peelerz por tira de 5).</span></div>
      <div class="field"><label for="pe-precio">Precio normal (unidad, ${lblIva()})</label><input class="input num" id="pe-precio" inputmode="numeric" value="${p.precio}"></div>
      <div class="field"><label for="pe-costo">Costo (unidad, neto sin IVA)</label><input class="input num" id="pe-costo" inputmode="numeric" value="${p.costo>0?p.costo:''}" placeholder="Para calcular ganancia"></div>
      <div class="field" style="grid-column:1/-1"><label for="pe-ean">Código de barras (EAN)</label><div class="row" style="gap:8px;flex-wrap:nowrap"><input class="input" id="pe-ean" inputmode="numeric" value="${esc(p.ean||'')}" placeholder="Ej: 7802000012345" autocomplete="off"><button class="btn sm" type="button" data-a="scan" data-d="prod-form">Escanear</button></div><span class="xs muted">Si tiene más de uno, sepáralos con un espacio.</span></div>
    </div>
    <fieldset class="pe-of"><legend>Promoción «lleva y paga»</legend><div class="form-grid">
      <div class="field"><label for="pe-pn">Lleva (unidades)</label><input class="input num" id="pe-pn" inputmode="numeric" value="${p.promo?p.promo.n:''}" placeholder="Ej: 3"></div>
      <div class="field"><label for="pe-pm">Paga (unidades)</label><input class="input num" id="pe-pm" inputmode="numeric" value="${p.promo?p.promo.m:''}" placeholder="Ej: 2"></div>
    </div><p class="xs muted">Ej: lleva 3 paga 2 = por cada 3 unidades, 1 va gratis. Vacío = sin promoción.</p></fieldset>
    <fieldset class="pe-of"><legend>Precio por volumen</legend><div class="form-grid">
      <div class="field"><label for="pe-vd">Desde (cantidad)</label><input class="input num" id="pe-vd" inputmode="numeric" value="${p.vol?p.vol.desde:''}" placeholder="Ej: 3"></div>
      <div class="field"><label for="pe-ve">En</label><select class="input" id="pe-ve"><option value="display" ${!p.vol||p.vol.en!=='unidad'?'selected':''}>${esc(envPl(p).charAt(0).toUpperCase()+envPl(p).slice(1))}</option><option value="unidad" ${p.vol&&p.vol.en==='unidad'?'selected':''}>Unidades</option></select></div>
      <div class="field"><label for="pe-vp">Precio c/u (${lblIva()})</label><input class="input num" id="pe-vp" inputmode="numeric" value="${p.vol?p.vol.precio:''}" placeholder="Menor al normal"></div>
    </div><p class="xs muted">Ej: desde 3 displays, $450 c/u. Se aplica solo en el pedido al llegar a esa cantidad. Vacío = sin precio por volumen.</p></fieldset>
    <fieldset class="pe-of"><legend>Oferta</legend><div class="form-grid">
      <div class="field"><label for="pe-oferta">Precio oferta (unidad, ${lblIva()})</label><input class="input num" id="pe-oferta" inputmode="numeric" value="${p.oferta>0?p.oferta:''}" placeholder="Vacío = sin oferta"></div>
      <div class="field"><label for="pe-hasta">Oferta válida hasta (opcional)</label><input class="input" id="pe-hasta" type="date" value="${esc(p.ofertaHasta||'')}" min="${hoy()}"></div>
    </div>
    <p class="pe-calc" id="pe-calc" aria-live="polite">${calcOferta(p.precio, p.oferta, p.disp)}</p>${p.ofertaAuto?`<p class="xs muted">Oferta automática: en la lista del ${esc(fechaDMA(p.ofertaAuto.desde))} bajó de ${clp(p.ofertaAuto.antes)} a ${clp(p.ofertaAuto.nuevo||p.oferta)}. Se quita sola si en la próxima lista el precio no vuelve a bajar.</p>`:''}</fieldset>
    <div class="cl-actions">${p.oferta>0?'<button class="btn ghost" type="button" data-a="prod-sin-oferta">Quitar oferta</button>':''}<button class="btn ghost" type="button" data-a="prod-editar" data-sku="${esc(p.sku)}">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div>
    <div class="cl-actions" style="border-top:0;padding-top:0"><button class="btn sm ghost danger-t" type="button" data-a="borrar-prod" data-sku="${esc(p.sku)}">Eliminar producto del catálogo</button></div>
  </form>`;
}
function formProdNuevo(){
  return `<section class="pe-box" id="pe-nuevo" aria-label="Nuevo producto"><p class="eyebrow">Nuevo producto</p>
    <form id="f-prod-nuevo" class="pe" novalidate><div class="form-grid">
      <div class="field"><label for="pn-sku">SKU (código)</label><input class="input" id="pn-sku" autocomplete="off" placeholder="Ej: 30125"></div>
      <div class="field"><label for="pn-disp">Unidades por envase</label><input class="input num" id="pn-disp" inputmode="numeric" value="1"></div>
      <div class="field"><label for="pn-env">Viene en</label>${selEnv('pn-env', {env:'display'})}</div>
      <div class="field"><label for="pn-venta">Se vende</label>${selVenta('pn-venta', {})}</div>
      <div class="field" style="grid-column:1/-1"><label for="pn-desc">Descripción</label><input class="input" id="pn-desc" autocomplete="off" placeholder="Ej: Galleta soda 140 g"></div>
      <div class="field" style="grid-column:1/-1"><label for="pn-cat">Categoría</label><input class="input" id="pn-cat" list="dl-cat" autocomplete="off" placeholder="Ej: Marco Polo 1"></div>
      <div class="field" style="grid-column:1/-1"><label for="pn-fam">Familia (opcional)</label><input class="input" id="pn-fam" list="dl-fam" autocomplete="off"></div>
      <div class="field"><label for="pn-precio">Precio unitario (${lblIva()})</label><input class="input num" id="pn-precio" inputmode="numeric" placeholder="Ej: 1490"></div>
    </div>
    <div class="cl-actions"><button class="btn ghost" type="button" data-a="prod-nuevo">Cancelar</button><button class="btn primary" type="submit">Agregar producto</button></div></form></section>`;
}
function calcOferta(normal, oferta, disp){
  normal = Number(normal)||0; oferta = Number(oferta)||0; disp = Number(disp)||1;
  if (!oferta) return 'Escribe el precio oferta y la app calcula el descuento.';
  if (!normal) return 'Falta el precio normal.';
  if (oferta>=normal) return '<span class="venc">El precio oferta debe ser menor al precio normal ('+clp(normal)+').</span>';
  const pct = pctDesc(normal, oferta);
  return `Descuento <b>${pctTxt(pct)}</b> · ahorro ${clp(normal-oferta)} por unidad${disp>1?` · display <s>${clp(normal*disp)}</s> → <b>${clp(oferta*disp)}</b>`:''}`;
}

