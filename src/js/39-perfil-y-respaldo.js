/* ================= Perfil y respaldo ================= */
/* 2.184: cada tarjeta de Perfil se minimiza por separado; queda como la dejaste en este teléfono.
   Minimizada muestra su título y su estado (ej. «En la nube hace 5 min»). */
const PF_MIN = 'rumbo_perfil_min';
const pfMin = (amb='') => { try { const l = JSON.parse(localStorage.getItem(PF_MIN+amb)||'[]'); return Array.isArray(l) ? l : []; } catch(_){ return []; } };
const pfGuardar = (l, amb='') => { try { localStorage.setItem(PF_MIN+amb, JSON.stringify(l)); } catch(_){} };
function pfResumen(k){
  if (k==='respaldoenlanube') return nubeEstadoCorto() || 'Falta entrar a tu cuenta';
  if (k==='respaldoenarchivo'){ const d = diasSinRespaldo(); return 'Último respaldo: '+(d===null?'nunca':d===0?'hoy':'hace '+plural(d,'día')); }
  if (k==='impresoratermica') return BLE.dev ? 'Conectada' : 'Sin conectar';
  if (k==='usandocomo'){ const u = yo(); return u ? u.nombre+(u.ruta?' · '+u.ruta:'') : 'Sin vendedor elegido'; }
  return '';
}
/* amb: '' = Perfil, '_doc' = detalle del comprobante. Cada pantalla recuerda lo suyo. */
function pfPlegar(html, amb='', resumen=pfResumen){
  const t = document.createElement('template'); t.innerHTML = html; const min = pfMin(amb), secs = [...t.content.children].filter(e=>e.matches('section.card'));
  secs.forEach(s=>{
    const h = s.querySelector('h2'); if (!h) return;
    const k = norm(h.textContent), cerrada = min.includes(k), cab = [...s.children].find(c=>c===h || c.contains(h));
    s.classList.add('pf'); s.classList.toggle('pf-c', cerrada); s.dataset.pf = k; s.dataset.pfAmb = amb; cab.classList.add('pf-cab'); h.dataset.pfT = '';
    const r = resumen(k); if (r) cab.insertAdjacentHTML('afterend', '<p class="pf-r small muted">'+esc(r)+'</p>');
    s.insertAdjacentHTML('beforeend', `<button class="pf-b" type="button" data-pf-t aria-expanded="${!cerrada}" aria-label="${cerrada?'Abrir':'Minimizar'} ${esc(h.textContent)}">${CHEV}</button>`);
  });
  const todas = secs.length && secs.every(s=>s.classList.contains('pf-c'));
  t.content.firstElementChild?.insertAdjacentHTML('beforeend', `<button class="btn sm pf-todas" type="button" data-pf-todas>${todas?'Abrir todas':'Minimizar todas'}</button>`);
  return t.innerHTML;
}
function pfPoner(s, cerrar){
  s.classList.toggle('pf-c', cerrar); const b = s.querySelector(':scope > .pf-b'); if (b){ b.setAttribute('aria-expanded', !cerrar); b.setAttribute('aria-label', (cerrar?'Abrir ':'Minimizar ')+(s.querySelector('h2')?.textContent||'')); }
}
document.addEventListener('click', e=>{
  const uno = e.target.closest('[data-pf-t]'), tod = e.target.closest('[data-pf-todas]'); if (!uno && !tod) return;
  const S = [...document.querySelectorAll('.pf[data-pf]')];
  if (uno){ const s = uno.closest('.pf'); pfPoner(s, !s.classList.contains('pf-c')); }
  else { const cerrar = S.some(s=>!s.classList.contains('pf-c')); S.forEach(s=>pfPoner(s, cerrar)); }
  /* las tarjetas que hoy no se ven (otro usuario u otro comprobante) conservan su estado */
  const vis = S.map(s=>s.dataset.pf), amb = S[0]?.dataset.pfAmb || ''; pfGuardar([...pfMin(amb).filter(k=>!vis.includes(k)), ...S.filter(s=>s.classList.contains('pf-c')).map(s=>s.dataset.pf)], amb);
  const bt = document.querySelector('[data-pf-todas]'); if (bt) bt.textContent = S.every(s=>s.classList.contains('pf-c')) ? 'Abrir todas' : 'Minimizar todas';
});
function vPerfil(){
  const u = yo();
  return `<div><h1>Perfil y respaldo</h1><p class="muted small">Rumbo ${VERSION}</p></div>
  <section class="card"><div class="row between"><h2>Ubicación automática</h2><button class="btn sm ${DB.geoAuto!==false?'primary':''}" type="button" data-a="geo-auto" aria-pressed="${DB.geoAuto!==false}">${DB.geoAuto!==false?'Activada':'Activar'}</button></div><p class="small muted">Al tomar un pedido o marcar «No compró» en un cliente <b>sin ubicación</b>, la app guarda dónde estás como ubicación del local. Desactívala si a veces vendes por teléfono o desde otro lugar.</p></section>
  <section class="card"><div class="row between"><h2>Botones grandes</h2><button class="btn sm ${DB.uiGrande?'primary':''}" type="button" data-a="ui-grande" aria-pressed="${!!DB.uiGrande}">${DB.uiGrande?'Activado':'Activar'}</button></div><p class="small muted">Modo una mano: botones y selectores más grandes, más fáciles de tocar con el pulgar o con guantes.</p></section>
  <section class="card"><h2>Usando como</h2>
    ${u?`<div class="total-line"><span class="muted">Vendedor</span><b>${esc(u.nombre)}</b></div><div class="total-line"><span class="muted">Ruta</span><b>${esc(u.ruta)}</b></div><div class="total-line"><span class="muted">Meta diaria</span><b class="num">${clp(u.meta)}</b></div>
    <a class="btn sm" href="#vendedores" style="align-self:flex-start">Editar datos</a>`:'<p class="muted">Sin vendedor elegido.</p>'}
    ${esAdmin()?'<p class="xs muted">Como administrador puedes ver la app como cualquier vendedor con el selector de arriba.</p>':''}
  </section>
  ${esAdmin()?`<section class="card"><div class="row between"><h2>Precios e IVA</h2><span class="pill ${preciosConIva()?'ok':'neutral'}">${preciosConIva()?'IVA incluido':'Netos + IVA'}</span></div>
    <p class="small muted">${preciosConIva()?'Los precios de Productos ya traen el IVA: el total del pedido es la suma de los precios y la app solo desglosa neto e IVA (19%).':'Los precios de Productos son netos: la app suma 19% de IVA al total.'}</p>
    <label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="precios-iva" ${preciosConIva()?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"><span>Los precios incluyen IVA</span></label>
    <p class="xs muted">Solo afecta a los pedidos nuevos. Los documentos ya emitidos mantienen sus montos.</p></section>`:''}
  <section class="card"><div class="row between"><h2>Fotos de productos</h2><span class="pill ${Object.keys(FP).length?'ok':'neutral'}">${Object.keys(FP).length} fotos</span></div>
    <label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="ver-fotos" ${DB.verFotos!==false?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"><span>Mostrar fotos de los productos en la app</span></label>
    <p class="xs muted">${Object.keys(FP).length?'Solo se ven dentro de la app: las boletas, facturas y mensajes no cambian.':'Aún no hay fotos cargadas. El administrador las sube en Más → Productos.'}</p></section>
  ${esAdmin()?`<section class="card"><div class="row between"><h2>Cambiar precios en el pedido</h2><span class="pill ${DB.vendPrecio?'ok':'neutral'}">${DB.vendPrecio?'Vendedores también':'Solo administrador'}</span></div>
    <p class="small muted">Para precios de liquidación: en Nuevo pedido se toca el precio de un producto y se escribe otro. Queda marcado en el documento.</p>
    <label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="vend-precio" ${DB.vendPrecio?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"><span>Permitir que los vendedores cambien precios</span></label></section>`:''}
  ${esAdmin()?`<section class="card"><div class="row between"><h2>Venta con stock físico</h2><span class="pill ${stockEstricto()?'ok':'neutral'}">${stockEstricto()?'Activo':'Desactivado'}</span></div>
    <p class="small muted">${stockEstricto()?'Solo se puede vender lo que está físicamente en el camión. Lo que está en tránsito queda bloqueado hasta confirmar la recepción.':'Se puede vender aunque no haya stock físico (el stock puede quedar en negativo).'}</p>
    <label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="stock-estricto" ${stockEstricto()?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"><span>Bloquear la venta sin stock físico disponible</span></label>
  </section>`:''}
  ${esAdmin()?`<section class="card"><div class="row between"><h2>Check List Flota obligatorio</h2><span class="pill ${ckObligatorio()?'ok':'neutral'}">${ckObligatorio()?'Activo':'Apagado'}</span></div>
    <p class="small muted">${ckObligatorio()?'Sin el Check List de la semana no se puede abrir la jornada ni tomar pedidos.':'Apagado: el Check List se puede hacer y enviar, pero no bloquea la ruta. Vuelve a activarlo para que los lunes sea obligatorio.'}</p>
    <label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="ck-obligatorio" ${ckObligatorio()?'checked':''} style="width:22px;height:22px;accent-color:var(--accent)"><span>Bloquear la ruta si falta el Check List de la semana</span></label>
  </section>`:''}
  ${esAdmin()?(()=>{ const me = sesionUser();
    return `<section class="card" id="rec-card"><div class="row between"><h2>Código de recuperación</h2><span class="pill ${me.recHash?'ok':'warn'}">${me.recHash?'Generado':'Sin código'}</span></div>
    ${codigoNuevo?`<div class="rec-show"><p class="small">Anótalo en papel y guárdalo en un lugar seguro. <b>No se vuelve a mostrar.</b></p><p class="rec-code tnum" aria-label="Código de recuperación">${fmtRec(codigoNuevo)}</p><div class="row" style="gap:6px"><button class="btn sm" type="button" data-a="copiar-txt" data-t="${fmtRec(codigoNuevo)}">Copiar</button><button class="btn sm primary" type="button" data-a="rec-listo">Ya lo anoté</button></div></div>`
    :`<p class="small muted">${me.recHash?'Generado el '+fechaCorta(me.recFecha)+'. Si olvidas tu contraseña, lo usas en «¿Olvidaste tu contraseña?». Sirve una sola vez. Si lo perdiste, genera uno nuevo: el anterior deja de servir.':'Si olvidas tu contraseña y no hay otro administrador, este código es la única forma de recuperarla sin borrar los datos.'}</p>
    <button class="btn sm ${me.recHash?'ghost':''}" type="button" data-a="rec-generar" style="align-self:flex-start">${me.recHash?'Generar código nuevo':'Generar código'}</button>`}
  </section>`; })():''}
  <section class="card"><h2>Cambiar mi contraseña</h2>
    <form id="f-pin" class="form-grid">
      <div class="field"><label for="pin-act">Contraseña actual</label><input class="input" id="pin-act" type="password" maxlength="12" autocomplete="current-password"></div>
      <div class="field"><label for="pin-new">Contraseña nueva</label><input class="input" id="pin-new" type="password" maxlength="12" autocomplete="new-password"></div>
      <div class="field"><label for="pin-new2">Repite la contraseña nueva</label><input class="input" id="pin-new2" type="password" maxlength="12" autocomplete="new-password"></div>
      <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Cambiar contraseña</button><button class="btn" type="button" data-a="salir">Cerrar sesión</button></div>
    </form>
  </section>
  <section class="card"><h2>Impresora térmica</h2>
    <div class="form-grid">
      <div class="field"><label for="imp-proto">Lenguaje de la impresora</label><select class="input" id="imp-proto"><option value="escpos" ${DB.impresora.protocolo==='escpos'?'selected':''}>ESC/POS (la mayoría)</option><option value="cpcl" ${DB.impresora.protocolo==='cpcl'?'selected':''}>CPCL (Zebra, 3nStar PPT305BT)</option></select></div>
      <div class="field"><label for="imp-ancho">Ancho del papel</label><select class="input" id="imp-ancho"><option value="80" ${DB.impresora.ancho===80?'selected':''}>80 mm</option><option value="58" ${DB.impresora.ancho===58?'selected':''}>58 mm</option></select></div>
      <label class="row" style="gap:10px;align-items:center;grid-column:1/-1"><input type="checkbox" id="imp-acuse" style="width:22px;height:22px" ${DB.impresora.acuse!==false?'checked':''}> <span>Imprimir <b>acuse de recibo</b> al final (Nombre, RUN, Fecha, Recinto y Firma del cliente)</span></label>
    </div>
    <div class="row">${impresoraChip()}<button class="btn" type="button" data-a="imp-conectar">${BLE.dev?'Cambiar impresora':'Conectar impresora'}</button>${DB.pedidos.length?'<button class="btn" type="button" data-a="imp-prueba">Imprimir prueba</button>':''}</div>
    <p class="xs muted">Enciende la impresora y el Bluetooth del teléfono antes de conectar.</p>
    ${impDiagHtml()}
  </section>
  ${esAdmin()?`<section class="card"><h2>Datos de la empresa (emisor)</h2><p class="small muted">Aparecen en el encabezado de cada comprobante.</p>
    <form id="f-emp" class="form-grid">
      <div class="field" style="grid-column:1/-1"><label for="e-razon">Razón social</label><input class="input" id="e-razon" value="${esc(DB.empresa.razon)}"></div>
      <div class="field"><label for="e-rut">RUT</label><input class="input" id="e-rut" value="${esc(DB.empresa.rut)}" placeholder="76.123.456-7"></div>
      <div class="field"><label for="e-giro">Giro</label><input class="input" id="e-giro" value="${esc(DB.empresa.giro)}"></div>
      <div class="field"><label for="e-dir">Dirección casa matriz</label><input class="input" id="e-dir" value="${esc(DB.empresa.dir)}"></div>
      <div class="field"><label for="e-comuna">Comuna</label><input class="input" id="e-comuna" value="${esc(DB.empresa.comuna)}"></div>
      <div class="field"><label for="e-fono">Teléfono</label><input class="input" id="e-fono" value="${esc(DB.empresa.fono)}"></div>
      <div class="field"><label for="e-bodega">Bodega (sale en la guía)</label><input class="input" id="e-bodega" value="${esc(DB.empresa.bodega||'')}" placeholder="Bodega Central"></div>
      <div class="field"><label for="e-web">Sitio web</label><input class="input" id="e-web" value="${esc(DB.empresa.web||'')}" placeholder="icb.cl"></div>
      <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Guardar datos de la empresa</button></div>
    </form></section>`:''}
  ${cardCorreo()}
  ${cardNube()}
  <section class="card"><h2>Respaldo en archivo</h2>
    <p class="small muted">Es una copia extra que guardas tú en el celular, en Drive o en tu correo. No sube a la nube: para eso usa «Respaldo en la nube», justo arriba. Último respaldo: <b>${diasSinRespaldo()===null?'nunca':diasSinRespaldo()===0?'hoy':'hace '+plural(diasSinRespaldo(),'día')}</b>.</p>
    <div class="row">${enMarco?'':'<button class="btn primary" type="button" data-a="respaldo-hacer">Guardar respaldo (Drive, correo, WhatsApp)</button><button class="btn" type="button" data-a="respaldo-bajar">Descargar respaldo</button>'}<button class="btn" type="button" data-a="respaldo-copiar">Copiar respaldo</button><label class="btn" for="respaldo-subir">Restaurar desde archivo</label></div>
    <p class="xs muted">${plural(DB.productos.length,'producto')} · ${plural(DB.clientes.length,'cliente')} · ${plural(DB.vendedores.length,'vendedor','vendedores')} · ${plural(DB.pedidos.length,'pedido')} · ${plural(DB.abast.length,'pedido a la central','pedidos a la central')}</p>
    ${htmlCopias()}
  </section>
  ${cardSalud()}
  ${esAdmin()?`<section class="card"><h2>Borrar datos</h2><p class="small muted">Elimina todo lo guardado en este teléfono. No se puede deshacer.</p><button class="btn danger" type="button" data-a="borrar-todo" style="align-self:flex-start">Borrar todos los datos</button></section>`:''}`;
}
let stkQ = '', stkAjuste = null, stkVista = 'con';
/* Vencimientos: fechas de vencimiento registradas por producto en el camión de cada vendedor (DB.venc). */
const VENC_AVISO = 30, VENC_URGENTE = 15;
const vencDias = f => Math.round((new Date(f+'T00:00:00') - new Date(hoy()+'T00:00:00'))/DIA_MS);
const vencMios = () => (DB.venc||[]).filter(x=>x.vid===DB.actual && !x.agotado).sort((a,b)=>a.fecha.localeCompare(b.fecha));
const vencSku = sku => vencMios().filter(x=>x.sku===sku && vencDias(x.fecha)<=VENC_AVISO)[0];
const txtVence = f => { const d = vencDias(f); return d<0 ? 'vencido hace '+plural(-d,'día') : d===0 ? 'vence hoy' : d===1 ? 'vence mañana' : 'vence en '+plural(d,'día')+' ('+fechaDM(f+'T00:00:00')+')'; };
/* ===== 2.54: solicitud de precio de oferta por vencimiento ===== */
let solSt = {vencId:null, aprob:null};
const SOL_EST = {pendiente:['warn','Pendiente'], aprobada:['ok','Aprobada'], rechazada:['bad','Rechazada'], anulada:['neutral','Anulada']};
const solLista = () => (DB.solOfertas||[]).slice().sort((a,b)=>b.fecha.localeCompare(a.fecha)).filter(s=>esAdmin() || s.vid===DB.actual);
const adminWa = () => { const a = DB.vendedores.find(v=>v.rol==='admin' && v.fono && esCelular(v.fono)); return a ? fonoDig(a.fono) : ''; };
/* 2.142: solicitudes de oferta ligadas a su vencimiento. Al editar el vencimiento (fecha o unidades) se actualizan
   las solicitudes pendientes o aprobadas de ese lote. Si ya se habían enviado, quedan marcadas «Actualizada · reenviar»
   y el mensaje indica la fecha anterior. Las solicitudes antiguas (sin vínculo) se reconocen por producto, vendedor y fecha. */
function solDeVenc(x, fechaAntes){
  return (DB.solOfertas||[]).filter(s=>(s.estado==='pendiente'||s.estado==='aprobada') && (s.vencId ? s.vencId===x.id : (s.sku===x.sku && s.vid===(x.vid||DB.actual) && s.vence===fechaAntes)));
}
function solActualizarPorVenc(x, antes){
  return solSincronizar(x, antes && antes.fecha, antes && antes.cant);
}
/* 2.143: la solicitud sigue al lote. Las unidades pedidas nunca superan lo que queda del lote (las ventas descuentan
   el lote automáticamente, FEFO). Si el lote se vendió completo, la solicitud queda «Lote vendido». */
function solSincronizar(x, fechaAntes, cantAntes){
  const L = solDeVenc(x, fechaAntes || x.fecha); let n = 0;
  L.forEach(s=>{
    const resto = Math.max(0, x.cant||0), ud0 = s.uds||0, cambioF = s.vence!==x.fecha;
    let uds = ud0;
    if (ud0 > resto) uds = resto;                                   // se vendió parte del lote
    else if (cantAntes!==undefined && resto>0 && (!ud0 || ud0===cantAntes)) uds = resto;   // editado a mano: sigue al lote
    s.vencId = x.id; if ((x.elab||'')!==(s.elab||'')){ if (x.elab) s.elab = x.elab; else delete s.elab; }
    if (!cambioF && uds===ud0) return;
    if (cambioF && !s.venceAntes) s.venceAntes = s.vence;
    if (uds!==ud0 && s.udsAntes==null) s.udsAntes = ud0;
    s.vence = x.fecha; s.uds = uds; s.actualizada = new Date().toISOString();
    if (uds===0) s.loteVendido = true; else delete s.loteVendido;
    if (s.envio && (s.envio.wa||s.envio.pdf||s.envio.correo) && uds>0){ s.envioPrev = s.envio; s.envio = {}; s.reenviar = true; }
    if (uds===0) delete s.reenviar;
    n++;
  });
  return n;
}
/* Revisa todas las solicitudes contra sus lotes (al abrir la app y después de cada venta) */
function solSincronizarTodo(){ let n = 0; (DB.venc||[]).forEach(x=>{ n += solSincronizar(x); }); return n; }
function solReenviar(vencId){ return (DB.solOfertas||[]).some(s=>s.vencId===vencId && s.reenviar); }
function textoSolOferta(s){
  const u = vend(s.vid) || s.solicita || {}, p = prod(s.sku), d = vencDias(s.vence);
  return ['*SOLICITUD PRECIO OFERTA POR VENCIMIENTO*', 'N°: '+s.nro, 'Fecha: '+fechaHoraCorta(s.fecha), 'Solicita: '+(u.nombre||s.solicita?.nombre||'—')+' (Ruta '+(u.ruta||s.solicita?.ruta||'—')+')', '', '*PRODUCTO*', 'SKU: '+s.sku, 'Descripción: '+s.desc, 'Unidades: '+(s.uds||'—'), 'Vence: '+fechaDMA(s.vence)+(isNaN(d)?'':' ('+txtVence(s.vence)+')'), s.elab?'Elaborado: '+fechaDMA(s.elab)+(vidaUtil({elab:s.elab,fecha:s.vence})?' · vida útil restante '+vidaUtil({elab:s.elab,fecha:s.vence}).pct+'%':''):'', s.actualizada?'*ACTUALIZADA* el '+fechaHoraCorta(s.actualizada)+(s.venceAntes?' · antes vencía '+fechaDMA(s.venceAntes):'')+(s.udsAntes!=null?' · antes '+s.udsAntes+' un':''):'', 'Precio lista actual: '+clp(s.precio)+' c/u ('+lblIva()+')', 'Precio sugerido: '+(s.sugerido?clp(s.sugerido)+' c/u':'—'), s.nota?'Nota: '+s.nota:'', '', 'Pega este mensaje en Rumbo (Mi stock › Solicitudes de oferta) para responder.'].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n');
}
function leerSolOferta(txt, cab){
  if (!/SOLICITUD PRECIO OFERTA|^\s*SKU\s*:/im.test(txt)) return null;
  const c = k => { const m = txt.match(new RegExp('^\\s*'+k+'\\s*:\\s*(.+)$','im')); return m ? m[1].trim() : ''; };
  const num = x => parseInt(String(x).replace(/\D/g,''),10)||0, hs = (cab||txt).match(/soy\s+(.+?)\s*\(Ruta\s*([^)]*)\)/i), sol = c('Solicita') || (hs ? hs[1]+' (Ruta '+hs[2]+')' : ''), m = sol.match(/^(.*?)\s*\(Ruta\s*([^)]*)\)\s*$/i), ve = c('Vence').match(/(\d{2})-(\d{2})-(\d{4})/), hd = txt.match(/^\s*\*\d+\.\s*(.+?)\*\s*$/m);
  const nro = c('N°'); if (!nro || !c('SKU') || !ve) return null;
  return {nro, sku:c('SKU'), desc:c('Descripción') || (hd?hd[1]:''), uds:num(c('Unidades')), vence:ve[3]+'-'+ve[2]+'-'+ve[1], precio:num(c('Precio lista actual').split('c/u')[0]), sugerido:num(c('Precio sugerido').split('c/u')[0]), nota:c('Nota'), solicita:{nombre:m?m[1]:sol, ruta:m?m[2].trim():''}};
}
function textoRespOferta(s){
  const ok = s.estado==='aprobada';
  return ['*RESPUESTA SOLICITUD DE OFERTA*', 'N°: '+s.nro, 'Estado: '+(ok?'APROBADA':'RECHAZADA'), 'SKU: '+s.sku, 'Producto: '+s.desc, ok?'Precio oferta: '+clp(s.ofertaPrecio)+' c/u ('+lblIva()+')':'', ok?'Válida hasta: '+fechaDMA(s.hasta):'', s.respNota?'Nota: '+s.respNota:'', '', 'Pega este mensaje en Rumbo (Mi stock › Solicitudes de oferta) para aplicar el precio.'].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n');
}
function leerRespOferta(txt){
  if (!/RESPUESTA SOLICITUD DE OFERTA/i.test(txt)) return null;
  const c = k => { const m = txt.match(new RegExp('^\\s*'+k+'\\s*:\\s*(.+)$','im')); return m ? m[1].trim() : ''; };
  const hv = c('Válida hasta').match(/(\d{2})-(\d{2})-(\d{4})/), ap = /APROBADA/i.test(c('Estado'));
  return {nro:c('N°'), sku:c('SKU'), aprobada:ap, precio:parseInt(c('Precio oferta').split('c/u')[0].replace(/\D/g,''),10)||0, hasta:hv?hv[3]+'-'+hv[2]+'-'+hv[1]:'', nota:c('Nota')};
}
const urlWaSol = s => 'https://wa.me/'+adminWa()+'?text='+encodeURIComponent(textoSolOferta(s));
const urlWaResp = s => { const v = vend(s.vid); return 'https://wa.me/'+(v&&v.fono&&esCelular(v.fono)?fonoDig(v.fono):'')+'?text='+encodeURIComponent(textoRespOferta(s)); };
function formSolOferta(x){
  const p = prod(x.sku) || {};
  return `<form id="f-sol" class="grid2 sol-form" data-id="${esc(x.id)}" autocomplete="off">
    <p class="small muted" style="grid-column:1/-1">Pide al administrador un precio de oferta para <b>${esc(p.desc||x.sku)}</b>. Lista actual: <b>${clp(p.precio||0)}</b> c/u.</p>
    <div class="field"><label for="so-uds">Unidades a ofertar</label><input class="input num" id="so-uds" inputmode="numeric" value="${x.cant||''}" placeholder="Ej: 24"></div>
    <div class="field"><label for="so-sug">Precio que sugieres (c/u, opcional)</label><input class="input num" id="so-sug" inputmode="numeric" placeholder="Ej: 1500"></div>
    <div class="field" style="grid-column:1/-1"><label for="so-nota">Nota (opcional)</label><input class="input" id="so-nota" maxlength="120" placeholder="Ej: lo tengo en 3 clientes, vence pronto"></div>
    <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Crear solicitud</button><button class="btn" type="button" data-a="sol-cerrar">Cancelar</button></div></form>`;
}
/* ===== 2.55: envío de la solicitud a la central (WhatsApp con PDF y correo) ===== */
const centralCfg = () => DB.central || {};
function pdfSolicitudes(L){
  const W = 595, H = 842, M = 36, CW = W-2*M, u = yo() || {}, MAPA = {'−':'-','→':'->','…':'...','’':"'",'–':'-','—':'-'};
  const enc = s => { let o=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ o+=m; continue; } const c = ch.charCodeAt(0); o += (c<32?' ':(c<256?ch:'?')); } return o; };
  const wid = (s,b,sz) => { let t=0; for (const ch of enc(s)){ const c = ch.normalize('NFD')[0].charCodeAt(0); t += (c>=32 && c<=126 ? HELV[b?'b':'r'][c-32] : 556); } return t/1000*sz; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const pags = []; let P, y;
  const rect = (x,yt,w,h,c)=>P.push(rgb(c)+' rg '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f');
  const hl = (x1,x2,yt,c,wd)=>P.push(rgb(c)+' RG '+(wd||0.6)+' w '+x1.toFixed(1)+' '+(H-yt).toFixed(1)+' m '+x2.toFixed(1)+' '+(H-yt).toFixed(1)+' l S');
  const tx = (s,x,yb,o)=>{ o=o||{}; const sz=o.s||9.5, b=!!o.b; s = String(s); const w = wid(s,b,sz)+(o.tc||0)*s.length; const xx = o.al==='r'?x-w:(o.al==='c'?x-w/2:x); P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+rgb(o.c||'#1b2333')+' rg '+(o.tc||0)+' Tc '+xx.toFixed(1)+' '+(H-yb).toFixed(1)+' Td ('+esc2(s)+') Tj ET'); };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const nueva = ()=>{ P = []; pags.push(P); if (pags.length>1){ rect(0,0,W,26,'#0f1b3d'); tx('SOLICITUD DE PRECIO DE OFERTA POR VENCIMIENTO',M,17,{s:8.5,b:1,c:'#ffffff'}); y = 44; } else y = 0; };
  const hay = h => { if (y+h > H-M-14) nueva(); };
  const kv = (a,b,bold)=>{ hay(18); tx(a,M,y+12,{s:9.5,c:'#4a5468'}); tx(b,W-M,y+12,{s:9.5,b:bold,al:'r'}); hl(M,W-M,y+17,'#edf0f5'); y += 18; };
  nueva(); rect(0,0,W,104,'#0f1b3d');
  tx('SOLICITUD A LA CENTRAL',M,30,{s:8,b:1,c:'#9db2ff',tc:1}); tx('Precio de oferta por vencimiento',M,54,{s:19,b:1,c:'#ffffff'});
  tx((u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:'')+' · '+new Date().toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),M,72,{s:10,c:'#b7c3e6'});
  tx((DB.empresa&&DB.empresa.razon?DB.empresa.razon+' · ':'')+plural(L.length,'producto')+' · precios '+lblIva(),M,89,{s:8.5,c:'#8fa2d8'});
  y = 120;
  L.forEach((s,i)=>{ hay(190); rect(M,y,CW,20,'#f3f6fc'); tx((i+1)+'. '+cortar(s.desc,380,true,10),M+8,y+14,{s:10,b:1,c:'#0f1b3d'}); tx(s.nro,W-M-8,y+14,{s:9,b:1,al:'r',c:'#6b7589'}); y += 26;
    const d = vencDias(s.vence), us = vend(s.vid) || s.solicita || {};
    kv('SKU', s.sku); kv('Unidades a ofertar', s.uds?s.uds.toLocaleString('es-CL')+' un':'-'); kv('Fecha de vencimiento', fechaDMA(s.vence)+(isNaN(d)?'':'  ('+txtVence(s.vence)+')'), true);
    kv('Precio de lista actual (c/u)', clp(s.precio)); kv('Precio sugerido por el vendedor (c/u)', s.sugerido?clp(s.sugerido):'-'); if (s.nota) kv('Nota', cortar(s.nota,330,false,9.5));
    kv('Solicita', (us.nombre||'-')+' (Ruta '+(us.ruta||'-')+')');
    hay(40); y += 6; tx('RESPUESTA DE LA CENTRAL',M,y+8,{s:8,b:1,c:'#6b7589',tc:0.8}); y += 14;
    tx('Precio oferta (c/u): ____________________',M,y+14,{s:10}); tx('Válida hasta: ___ / ___ / ______',M+280,y+14,{s:10}); y += 34; hl(M,M+190,y,'#1b2333',0.8); tx('Firma / V°B° central',M,y+12,{s:8.5,c:'#6b7589'}); y += 30; });
  pags.forEach((pg,i)=>{ P = pg; tx('Rumbo '+VERSION+' · '+(L[0]?L[0].nro:'')+' · página '+(i+1)+' de '+pags.length,W/2,H-18,{s:7.5,c:'#8a93a6',al:'c'}); });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  pags.forEach(pg=>{ const cont = pg.join('\n'), pn = objs.length+1; kids.push(pn+' 0 R'); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>'); objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  return pdf;
}
/* 2.87: PDF del traspaso (mismo formato que los demás PDF) */
function pdfTraspaso(t){
  const W = 595, H = 842, M = 36, CW = W-2*M, MAPA = {'−':'-','→':'->','…':'...','’':"'",'–':'-','—':'-'};
  const enc = s => { let o=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ o+=m; continue; } const c = ch.charCodeAt(0); o += (c<32?' ':(c<256?ch:'?')); } return o; };
  const wid = (s,b,sz) => { let t=0; for (const ch of enc(s)){ const c = ch.normalize('NFD')[0].charCodeAt(0); t += (c>=32 && c<=126 ? HELV[b?'b':'r'][c-32] : 556); } return t/1000*sz; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const pags = []; let P, y;
  const IMG = [], f1 = v=>v.toFixed(1), imgDe = sku => { const d = FP[sku]; if (!d || !/^data:image\/jpe?g;base64,/.test(d)) return null; let fd = IMG.find(x=>x.sku===sku); if (fd) return fd;
    try { const bin = atob(d.split(',')[1]), z = jpegTam(bin); if (!z) return null; fd = {sku, bin, w:z.w, h:z.h, gray:z.comp===1, n:'Im'+(IMG.length+1)}; IMG.push(fd); return fd; } catch(_){ return null; } };
  const img = (im,x,yt,w,h)=>{ const r = Math.min(w/im.w, h/im.h), dw = im.w*r, dh = im.h*r, dx = x+(w-dw)/2, dy = yt+(h-dh)/2; P.push('q '+f1(dw)+' 0 0 '+f1(dh)+' '+f1(dx)+' '+f1(H-dy-dh)+' cm /'+im.n+' Do Q'); };
  const conFoto = t.items.some(x=>imgDe(x.sku));
  const rect = (x,yt,w,h,c)=>P.push(rgb(c)+' rg '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f');
  const hl = (x1,x2,yt,c,wd)=>P.push(rgb(c)+' RG '+(wd||0.6)+' w '+x1.toFixed(1)+' '+(H-yt).toFixed(1)+' m '+x2.toFixed(1)+' '+(H-yt).toFixed(1)+' l S');
  const tx = (s,x,yb,o)=>{ o=o||{}; const sz=o.s||9.5, b=!!o.b; s = String(s); const w = wid(s,b,sz)+(o.tc||0)*s.length; const xx = o.al==='r'?x-w:(o.al==='c'?x-w/2:x); P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+rgb(o.c||'#1b2333')+' rg '+(o.tc||0)+' Tc '+xx.toFixed(1)+' '+(H-yb).toFixed(1)+' Td ('+esc2(s)+') Tj ET'); };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const XC = M+350, XP = M+425, XT = W-M-8, XD = conFoto ? M+82 : M+96, DW = XC-50-XD;
  const cabTabla = ()=>{ rect(M,y,CW,20,'#0f1b3d'); const h = (s,x,al)=>tx(s,x,y+13.5,{s:7.5,b:1,c:'#ffffff',al,tc:0.4}); h('#',M+8); if (conFoto) h('FOTO',M+30); else h('SKU',M+26); h(conFoto?'PRODUCTO / SKU':'PRODUCTO',XD); h('CANTIDAD',XC,'r'); h('P. UNIT.',XP,'r'); h('TOTAL',XT,'r'); y += 20; };
  const nueva = (tabla)=>{ P = []; pags.push(P); if (pags.length>1){ rect(0,0,W,26,'#0f1b3d'); tx('TRASPASO DE STOCK '+t.nro+' (continuación)',M,17,{s:8.5,b:1,c:'#ffffff'}); y = 44; if (tabla) cabTabla(); } else y = 0; };
  const hay = (h,tabla) => { if (y+h > H-M-14) nueva(tabla); };
  const kv = (a,b,bold)=>{ hay(18); tx(a,M,y+12,{s:9.5,c:'#4a5468'}); tx(b,W-M,y+12,{s:9.5,b:bold,al:'r'}); hl(M,W-M,y+17,'#edf0f5'); y += 18; };
  const est = (TR_EST[t.estado]||[])[1] || t.estado, f = new Date(t.fecha), e = DB.empresa||{};
  const uds = t.items.reduce((a,x)=>a+(x.uds||0),0);
  nueva(); rect(0,0,W,104,'#0f1b3d');
  tx('TRASPASO DE STOCK',M,30,{s:8,b:1,c:'#9db2ff',tc:1}); tx('N° '+t.nro,M,54,{s:19,b:1,c:'#ffffff'});
  tx(f.toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · '+f.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' hrs',M,72,{s:10,c:'#b7c3e6'});
  tx((e.razon?e.razon+' · ':'')+'Ruta '+(t.origen.ruta||'-')+' -> Ruta '+(t.destino.ruta||'-')+' · '+plural(t.items.length,'producto')+' · '+uds.toLocaleString('es-CL')+' unidades · total '+clp(trTot(t).total),M,89,{s:8.5,c:'#8fa2d8'});
  // estado
  rect(0,104,W,6,TR_COLOR[t.estado]||'#9a988f'); rect(0,0,8,104,'#4A41A8');
  const ec = t.estado==='recibido'?'#16a34a':t.estado==='enviado'?'#d97706':'#6b7589', ew = wid(est.toUpperCase(),true,8)+18;
  rect(W-M-ew,22,ew,18,ec); tx(est.toUpperCase(),W-M-ew/2,34,{s:8,b:1,c:'#ffffff',al:'c'}); if (t.ajuste){ rect(W-M-ew-62,22,56,18,'#b45309'); tx('AJUSTE',W-M-ew-34,34,{s:8,b:1,c:'#ffffff',al:'c'}); }
  y = 120;
  // origen y destino
  const caja = (x,tit,q,col)=>{ rect(x,y,(CW-12)/2,70,'#f3f6fc'); rect(x,y,4,70,col); tx(tit,x+14,y+16,{s:7.5,b:1,c:'#6b7589',tc:0.8}); tx(cortar(q.nombre||'-',(CW-12)/2-26,true,11.5),x+14,y+34,{s:11.5,b:1,c:'#0f1b3d'}); tx('Ruta '+(q.ruta||'-'),x+14,y+50,{s:9.5,c:'#4a5468'}); if (q.rut) tx('RUT '+q.rut,x+14,y+63,{s:8.5,c:'#6b7589'}); };
  caja(M,'ORIGEN · REALIZA EL TRASPASO',t.origen,trColorRuta(t.origen.ruta)); caja(M+(CW-12)/2+12,'DESTINO · RECIBE',t.destino,trColorRuta(t.destino.ruta)); y += 84;
  kv('Motivo', t.motivo||'Reposición de stock'); if (t.nota) kv('Nota', cortar(t.nota,360,false,9.5));
  if (t.estado==='porautorizar') kv('Autorización', 'PENDIENTE · '+(t.aut?.motivo||''), true); else if (t.aut && !t.aut.pend && !t.aut.rechazo) kv('Autorización', (t.aut.modo==='auto'?'Automática · ':'')+(t.aut.regla||'')+(t.aut.modo!=='auto'&&t.aut.fecha?' · '+fechaHoraCorta(t.aut.fecha):''));
  if (t.dif) kv('Recepción', 'Con diferencias: '+t.items.filter(x=>t.recibido[x.sku]<x.uds).map(x=>x.desc.slice(0,28)+' '+t.recibido[x.sku]+'/'+x.uds).join(' · ').slice(0,160), true);
  if (t.estado==='recibido' && t.fin) kv('Recepción confirmada', fechaHoraCorta(t.fin.fecha)+(vend(t.fin.por)?' · '+vend(t.fin.por).nombre:''), true);
  else if (t.fin) kv(est, fechaHoraCorta(t.fin.fecha));
  if (t.editado) kv('Corregido', (t.editado>1?t.editado+' veces · ':'')+(t.fechaEdit?fechaHoraCorta(t.fechaEdit):''));
  y += 14; tx('DETALLE DE PRODUCTOS',M,y+8,{s:8,b:1,c:'#6b7589',tc:0.8}); y += 16; cabTabla();
  t.items.forEach((x,i)=>{ const RH = conFoto ? 58 : 30; hay(RH,true); if (i%2) rect(M,y,CW,RH,'#f8fafd'); const ym = y+RH/2; tx(String(i+1),M+8,ym+3,{s:8.5,c:'#6b7589'});
    if (conFoto){ const im = imgDe(x.sku); rect(M+26,y+5,48,48,'#ffffff'); if (im) img(im,M+26,y+5,48,48); else { rect(M+26,y+5,48,48,'#eef1f8'); tx('sin foto',M+50,y+31,{s:7,c:'#8a93a6',al:'c'}); }
      tx(cortar(x.desc,DW,true,9.5),XD,ym-2,{s:9.5,b:1,c:'#0f1b3d'}); tx('SKU '+x.sku,XD,ym+11,{s:8,c:'#6b7589'}); }
    else { tx(x.sku,M+26,ym+3,{s:8,c:'#4a5468'}); tx(cortar(x.desc,DW,false,9),XD,ym+3,{s:9}); }
    tx(x.uds.toLocaleString('es-CL')+' un',XC,ym+3,{s:9.5,b:1,al:'r'});
    tx(clp(trPrecio(x)),XP,ym+1,{s:9,al:'r'}); tx('c/u',XP,ym+11,{s:7,c:'#6b7589',al:'r'});
    tx(clp(trSub(x)),XT,ym+3,{s:9.5,b:1,al:'r',c:'#0f1b3d'}); hl(M,W-M,y+RH,'#edf0f5'); y += RH; });
  y += 10;
  /* resumen y totales, igual que en la factura */
  { const T = trTot(t); hay(120); const yR = y, wT = 210, xT = W-M-wT;
    const kp = [['PRODUCTOS',String(t.items.length)],['UNIDADES',uds.toLocaleString('es-CL')]], wk = (xT-M-12-6)/2;
    kp.forEach(([k,v],i)=>{ const x = M+i*(wk+6); rect(x,yR,wk,40,'#f3f6fc'); tx(k,x+8,yR+14,{s:6.5,b:1,c:'#6b7589',tc:0.4}); tx(v,x+8,yR+31,{s:12,b:1,c:'#0f1b3d'}); });
    tx('Valores a precio de lista ('+lblIva()+').',M,yR+54,{s:7.5,c:'#6b7589'}); tx('Documento interno de traspaso, no es documento tributario.',M,yR+64,{s:7.5,c:'#6b7589'});
    let yt = yR; rect(xT,yt,wT,6+16*2+30,'#f3f6fc'); yt += 18;
    const fila = (k,v)=>{ tx(k,xT+12,yt,{s:9,c:'#4a5468'}); tx(v,W-M-12,yt,{s:9,al:'r'}); yt += 16; };
    fila('Neto',clp(T.neto)); fila('IVA 19%',clp(T.iva));
    rect(xT,yt-8,wT,28,'#0f1b3d'); tx('TOTAL',xT+12,yt+10,{s:10,b:1,c:'#ffffff'}); tx(clp(T.total),W-M-12,yt+11,{s:15,b:1,c:'#ffffff',al:'r'}); yt += 34;
    y = Math.max(yR+70, yt) + 4; }
  // firmas
  hay(90); y += 56; const fw = (CW-40)/2;
  hl(M,M+fw,y,'#1b2333',0.8); hl(W-M-fw,W-M,y,'#1b2333',0.8);
  tx('Entrega: '+(t.origen.nombre||''),M,y+13,{s:8.5,b:1}); tx('Ruta '+(t.origen.ruta||'-')+' · Firma',M,y+25,{s:8,c:'#6b7589'});
  tx('Recibe: '+(t.destino.nombre||''),W-M-fw,y+13,{s:8.5,b:1}); tx('Ruta '+(t.destino.ruta||'-')+' · Firma',W-M-fw,y+25,{s:8,c:'#6b7589'}); y += 34;
  if (t.estado==='anulado' || t.estado==='rechazado') pags.forEach(pg=>{ P = pg; const w = t.estado.toUpperCase(); pg.push('q 0.80 0.80 0.80 RG 1.6 w BT 1 Tr /F2 86 Tf 0.766 0.643 -0.643 0.766 150 260 Tm ('+w+') Tj ET Q'); });
  pags.forEach((pg,i)=>{ P = pg; tx('Rumbo '+VERSION+' · Traspaso '+t.nro+' · página '+(i+1)+' de '+pags.length,W/2,H-18,{s:7.5,c:'#8a93a6',al:'c'}); });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  const xo = IMG.map(im=>{ objs.push('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /'+(im.gray?'DeviceGray':'DeviceRGB')+' /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.bin.length+' >>\nstream\n'+im.bin+'\nendstream'); return '/'+im.n+' '+objs.length+' 0 R'; });
  const res = '<< /Font << /F1 3 0 R /F2 4 0 R >>'+(xo.length?' /XObject << '+xo.join(' ')+' >>':'')+' >>';
  pags.forEach(pg=>{ const cont = pg.join('\n'), pn = objs.length+1; kids.push(pn+' 0 R'); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources '+res+' >>'); objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  return pdf;
}
const nombreTrPdf = t => 'traspaso_'+t.nro+'_'+(t.origen.ruta||'')+'-'+(t.destino.ruta||'')+'.pdf';
async function compartirTrPdf(t, bajarSolo){
  const pdf = pdfTraspaso(t), nombre = nombreTrPdf(t), blob = pdfBlob(pdf);
  if (bajarSolo && !enMarco){ bajar(blob, nombre); toast('PDF del traspaso guardado en Descargas.', 5000); return; }
  await entregarArchivo(blob, nombre, {titulo:'El PDF del traspaso'});
}
const solPend = () => (DB.solOfertas||[]).filter(s=>s.estado==='pendiente' && s.vid===DB.actual);
const nombreSolPdf = L => 'solicitud_oferta_'+(L.length===1?L[0].nro:(yo()?.ruta||'ruta')+'_'+hoy())+'.pdf';
const solQuien = L => { const u = vend(L[0].vid) || L[0].solicita || yo() || {}; return {nombre:u.nombre||'', ruta:u.ruta||''}; };
function textoSolWa(L){
  const q = solQuien(L), P = [];
  P.push('*SOLICITUD PRECIO OFERTA POR VENCIMIENTO*', 'Hola, soy '+q.nombre+' (Ruta '+q.ruta+'). Solicito precio de oferta para '+(L.length===1?'este producto próximo':'estos '+L.length+' productos próximos')+' a vencer. A continuación envío el PDF con el detalle.');
  L.forEach((s,i)=>{ const d = vencDias(s.vence); P.push('', '*'+(i+1)+'. '+s.desc+'*', 'N°: '+s.nro, 'SKU: '+s.sku, 'Unidades: '+(s.uds||'—'), 'Vence: '+fechaDMA(s.vence)+(isNaN(d)?'':' ('+txtVence(s.vence)+')'), s.elab?'Elaborado: '+fechaDMA(s.elab)+(vidaUtil({elab:s.elab,fecha:s.vence})?' · vida útil restante '+vidaUtil({elab:s.elab,fecha:s.vence}).pct+'%':''):'', s.actualizada?'*ACTUALIZADA* el '+fechaHoraCorta(s.actualizada)+(s.venceAntes?' · antes vencía '+fechaDMA(s.venceAntes):'')+(s.udsAntes!=null?' · antes '+s.udsAntes+' un':''):'', 'Precio lista actual: '+clp(s.precio)+' c/u ('+lblIva()+')', 'Precio sugerido: '+(s.sugerido?clp(s.sugerido)+' c/u':'—')); if (s.nota) P.push('Nota: '+s.nota); });
  P.push('', 'Quedo atento a los precios asignados. Gracias.');
  return P.join('\n');
}
function textoSolCorreo(L){
  const q = solQuien(L), e = DB.empresa||{}, P = ['Estimados:', '', 'Junto con saludar, solicito su apoyo para asignar precio de oferta a '+(L.length===1?'un producto próximo':L.length+' productos próximos')+' a vencer de la Ruta '+q.ruta+' ('+q.nombre+'), según el siguiente detalle:'];
  P.push('', 'Se adjunta un PDF con el detalle y un espacio para registrar la respuesta (precio de oferta y fecha de validez). Agradeceré responder a este correo con los precios asignados.', '', 'Saludos cordiales,', q.nombre, 'Ruta '+q.ruta+(e.razon?' · '+e.razon:''), '', 'Enviado automáticamente por Rumbo '+VERSION+'.');
  return P.join('\n');
}
const textoSolLote = textoSolWa;
const urlWaCentral = L => 'https://wa.me/'+(esCelular(centralCfg().wa)?fonoDig(centralCfg().wa):'')+'?text='+encodeURIComponent(textoSolLote(L));
function enviarSolWa(L){
  if (!L.length) return;
  window.open(urlWaCentral(L), '_blank', 'noopener');
  L.forEach(s=>{ s.envio = Object.assign(s.envio||{}, {wa:new Date().toISOString()}); delete s.reenviar; }); guardar(); render();
  toast('Se abre WhatsApp con el mensaje. Envíalo y luego toca «WhatsApp: PDF» para mandar el respaldo.', 6000);
}
async function enviarSolPdf(L){
  if (!L.length) return;
  const pdf = pdfSolicitudes(L), nombre = nombreSolPdf(L);
  const marcar = ()=>{ L.forEach(s=>{ s.envio = Object.assign(s.envio||{}, {pdf:new Date().toISOString()}); delete s.reenviar; }); guardar(); render(); };
  await entregarArchivo(pdfBlob(pdf), nombre, {titulo:'La solicitud en PDF', listo: marcar});
}
function enviarSolCorreo(L){
  const c = centralCfg(); if (!L.length) return;
  if (!paraValido(c.correo)){ toast('Primero escribe el correo de la central (abajo, «Datos de la central»).', 5000); return; }
  if (!correoListo()){ toast('El correo automático no está configurado. Pídele al administrador que lo active en Perfil.', 5000); return; }
  const u = yo()||{}, pdf = pdfSolicitudes(L);
  (DB.colaCorreo ||= []).push({id:uid(), asunto:'Solicitud de precio de oferta por vencimiento · '+(u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:'')+' · '+fechaDMA(hoy())+' · '+plural(L.length,'producto'), cuerpo:textoSolCorreo(L), para:c.correo, creado:new Date().toISOString(), pdf:pdfBase64(pdf), nombre:nombreSolPdf(L)});
  L.forEach(s=>{ s.envio = Object.assign(s.envio||{}, {correo:new Date().toISOString()}); delete s.reenviar; }); guardar(); render(); enviarCorreos().then(n=>toast(n?'Correo enviado a la central.':correoMotivo(), 4000)).catch(()=>toast('Correo en cola.'));
}
/* 2.93: solicitudes de oferta plegables, con color por estado y filtros */
let solF = 'todos';
const SOL_C = {pendiente:'#EA580C', aprobada:'#12A150', rechazada:'#D92D20', anulada:'#64748B'};
function cardSolOfertas(){
  const L = solLista(), adm = esAdmin(), cnt = e => L.filter(s=>s.estado===e).length, nP = cnt('pendiente');
  const ver = solF==='todos' ? L : L.filter(s=>s.estado===solF);
  const valP = L.filter(s=>s.estado==='pendiente').reduce((a,s)=>a+(s.uds||0)*(s.precio||0),0);
  const item = s=>{ const e = SOL_C[s.estado]||SOL_C.pendiente, u = vend(s.vid) || s.solicita || {}, ap = solSt.aprob===s.id, d = vencDias(s.vence);
    const dcto = s.estado==='aprobada' && s.precio && s.ofertaPrecio ? Math.round((1-s.ofertaPrecio/s.precio)*100) : (s.sugerido && s.precio ? Math.round((1-s.sugerido/s.precio)*100) : 0);
    const env = s.envio||{}, mio = s.estado==='pendiente' && s.vid===DB.actual, val = (s.uds||0)*(s.precio||0);
    const urg = d<0 ? 'Vencido hace '+plural(-d,'día') : d===0 ? 'Vence hoy' : 'Vence en '+plural(d,'día');
    return `<li class="vx" style="--c:${e}">
      <div class="vx-top">${fotoHtml(s.sku,56)||'<span class="vx-sinf" aria-hidden="true">📦</span>'}
        <div class="vx-tit"><b>${esc(s.desc)}</b><div class="vx-chips"><span class="vx-est">${(SOL_EST[s.estado]||SOL_EST.pendiente)[1]}</span>${s.loteVendido?`<span class="vx-est" style="--c:#475467">Lote vendido · ya no se necesita</span>`:s.actualizada?`<span class="vx-est" style="--c:#B45309">${s.reenviar?'Actualizada · reenviar':'Actualizada'}</span>`:''}${s.estado==='pendiente'||s.estado==='aprobada'?`<span class="vx-urg ${d<=7?'alto':''}">⏱ ${urg}</span>`:''}</div></div></div>
      <div class="vx-datos"><div><span>Unidades</span><b>${s.uds?s.uds.toLocaleString('es-CL'):(s.loteVendido?'0':'—')}</b>${s.udsAntes!=null&&s.udsAntes!==s.uds?`<small class="so-antes">antes ${s.udsAntes.toLocaleString('es-CL')}</small>`:''}</div><div><span>Vence</span><b>${esc(fechaDMA(s.vence))}</b></div><div><span>Valor lista</span><b>${val?clp(val):'—'}</b></div></div>
      <div class="vx-precios"><div><span>Lista</span><b>${clp(s.precio)}</b></div>${s.sugerido?`<i aria-hidden="true">→</i><div><span>Sugerido</span><b>${clp(s.sugerido)}</b>${s.precio&&s.estado!=='aprobada'?`<em>−${Math.round((1-s.sugerido/s.precio)*100)}%</em>`:''}</div>`:''}${s.estado==='aprobada'?`<i aria-hidden="true">→</i><div class="ok"><span>Oferta</span><b>${clp(s.ofertaPrecio)}</b>${dcto>0?`<em>−${dcto}%</em>`:''}</div>`:''}</div>
      ${s.estado==='aprobada'?`<p class="vx-nota ok">✓ Válida hasta el ${esc(fechaDMA(s.hasta))}${s.respNota?' · '+esc(s.respNota):''}</p>`:s.estado==='rechazada'&&s.respNota?`<p class="vx-nota">${esc(s.respNota)}</p>`:''}${s.nota?`<p class="vx-nota">📝 ${esc(s.nota)}</p>`:''}
      <div class="vx-pie"><span>${esc(s.nro)}</span><span>${esc(u.nombre||'—')} · Ruta ${esc(u.ruta||'—')}</span><span>${esc(fechaDMA(fechaLocal(s.fecha)))}</span></div>
      ${s.estado==='pendiente'?`<div class="vx-env" aria-label="Envío a la central"><span class="${env.wa?'si':''}">${env.wa?'✓':'○'} WhatsApp</span><span class="${env.pdf?'si':''}">${env.pdf?'✓':'○'} PDF</span><span class="${env.correo?'si':''}">${env.correo?'✓':'○'} Correo</span>${env.wa||env.pdf||env.correo?`<small>${esc(fechaHoraCorta(env.correo||env.pdf||env.wa))}</small>`:'<small>Aún no se envía</small>'}</div>`:''}
      ${mio?`<div class="vx-acc"><button class="vx-b pri" type="button" data-a="sol-wa" data-id="${esc(s.id)}"><i aria-hidden="true">💬</i>Mensaje</button><button class="vx-b pri" type="button" data-a="sol-pdf" data-id="${esc(s.id)}"><i aria-hidden="true">📄</i>PDF</button><button class="vx-b" type="button" data-a="sol-correo" data-id="${esc(s.id)}"><i aria-hidden="true">✉️</i>Correo</button><button class="vx-b mal" type="button" data-a="sol-anular" data-id="${esc(s.id)}"><i aria-hidden="true">✕</i>Anular</button></div>`:''}
      ${s.estado==='pendiente'&&adm&&!ap||adm&&(s.estado==='aprobada'||s.estado==='rechazada')?`<div class="vx-acc">${s.estado==='pendiente'&&adm&&!ap?`<button class="vx-b pri ancho" type="button" data-a="sol-resp" data-id="${esc(s.id)}"><i aria-hidden="true">✍️</i>Responder</button>`:''}${adm&&(s.estado==='aprobada'||s.estado==='rechazada')?`<a class="vx-b pri ancho" href="${esc(urlWaResp(s))}" target="_blank" rel="noopener"><i aria-hidden="true">💬</i>Responder por WhatsApp</a>`:''}</div>`:''}
      ${ap?`<div class="vx-form"><div class="grid2 sol-form"><div class="field"><label for="sa-precio">Precio oferta (c/u, ${lblIva()})</label><input class="input num" id="sa-precio" inputmode="numeric" value="${s.sugerido||''}"></div><div class="field"><label for="sa-hasta">Válida hasta</label><input class="input" id="sa-hasta" type="date" min="${hoy()}" value="${esc(s.vence>=hoy()?s.vence:hoy())}"></div><div class="field" style="grid-column:1/-1"><label for="sa-nota">Nota para el vendedor (opcional)</label><input class="input" id="sa-nota" maxlength="120"></div><div class="row" style="grid-column:1/-1"><button class="btn primary" type="button" data-a="sol-aprobar" data-id="${esc(s.id)}">Aprobar y aplicar precio</button><button class="btn danger" type="button" data-a="sol-rechazar" data-id="${esc(s.id)}">Rechazar</button><button class="btn" type="button" data-a="sol-cerrar">Cancelar</button></div></div></div>`:''}</li>`; };
  const chips = ['pendiente','aprobada','rechazada','anulada'].filter(e=>cnt(e)).map(e=>`<span class="vc-chip" style="--c:${SOL_C[e]}"><b>${cnt(e)}</b> ${SOL_EST[e][1]}${cnt(e)>1?'s':''}</span>`).join('');
  return `<details class="card vc" id="solof" data-pl="solof" ${plegAbierto('solof')?'open':''}>
    <summary class="vc-sum"><span class="vc-ic" style="--c:${nP?'#EA580C':'#0F9F78'}" aria-hidden="true">🏷️</span>
      <span class="vc-t"><b>Solicitudes de oferta</b><span class="xs muted">${L.length?plural(L.length,'solicitud','solicitudes')+(nP?' · '+nP+' pendiente'+(nP>1?'s':'')+(valP?' · '+clp(valP):''):''):'Aún no hay solicitudes'}</span></span>
      ${nP?`<span class="vc-alerta" style="background:#EA580C">${nP}</span>`:''}<span class="vc-fl" aria-hidden="true">›</span></summary>
    ${L.length?`<div class="vc-chips">${chips}</div>`:''}
    <div class="vc-cuerpo">
    <p class="xs muted" style="margin:0">${adm?'Aprueba un precio y se aplica en el catálogo; luego envía la respuesta al vendedor.':'Se piden desde «Pedir oferta» en Vencimientos. Cuando el administrador responda, pega su mensaje abajo.'}</p>
    ${solPend().length>1?`<div class="sol-masivo"><span class="xs"><b>📦 Enviar las ${solPend().length} pendientes juntas</b></span><div class="vx-acc tres"><button class="vx-b pri" type="button" data-a="sol-wa" data-id="todas"><i aria-hidden="true">💬</i>Mensaje</button><button class="vx-b pri" type="button" data-a="sol-pdf" data-id="todas"><i aria-hidden="true">📄</i>PDF</button><button class="vx-b" type="button" data-a="sol-correo" data-id="todas"><i aria-hidden="true">✉️</i>Correo</button></div></div>`:''}
    ${L.length?`<div class="seg vc-seg" role="group" aria-label="Filtrar solicitudes">${[['todos','Todas ('+L.length+')'],...['pendiente','aprobada','rechazada','anulada'].filter(e=>cnt(e)).map(e=>[e,SOL_EST[e][1]+(cnt(e)>1?'s':'')+' ('+cnt(e)+')'])].map(([v,t])=>`<button type="button" data-a="sol-f" data-v="${v}" aria-pressed="${solF===v}">${t}</button>`).join('')}</div>
    <ul class="vc-lista">${ver.map(item).join('')||'<li class="xs muted">Nada en este grupo.</li>'}</ul>`:''}
    <details class="mini"><summary class="small"><b>${adm?'Pegar solicitud de WhatsApp':'Pegar respuesta de WhatsApp'}</b></summary>
    <div class="field" style="margin-top:8px"><label for="sol-txt">${adm?'Pegar solicitud recibida por WhatsApp':'Pegar respuesta recibida por WhatsApp'}</label><textarea class="input" id="sol-txt" rows="3" placeholder="Pega aquí el mensaje"></textarea></div>
    <div class="row"><button class="btn" type="button" data-a="sol-pegar">${adm?'Agregar solicitud':'Aplicar respuesta'}</button></div></details>
    <details class="mini"><summary class="small"><b>Datos de la central</b></summary><div class="grid2" style="margin-top:8px"><div class="field"><label for="ce-wa">WhatsApp de la central</label><input class="input" id="ce-wa" inputmode="tel" value="${esc(centralCfg().wa||'')}" placeholder="9 1234 5678"></div><div class="field"><label for="ce-correo">Correo de la central</label><input class="input" id="ce-correo" type="email" value="${esc(centralCfg().correo||'')}" placeholder="precios@central.cl"></div><div class="row" style="grid-column:1/-1"><button class="btn sm" type="button" data-a="central-guardar">Guardar datos de la central</button></div></div></details>
    </div></details>`;
}
/* 2.92: vencimientos plegables, con semáforo, filtros y valor en riesgo */
let vencF = 'todos', vencAdd = false, vencEd = null;
const vencGrupo = d => d<0 ? 'venc' : d<=VENC_URGENTE ? 'urg' : d<=VENC_AVISO ? 'pronto' : 'ok';
const VENC_G = {venc:['Vencidos','#D92D20'], urg:['≤ '+VENC_URGENTE+' días','#EA580C'], pronto:['≤ '+VENC_AVISO+' días','#2563EB'], ok:['Más adelante','#64748B']};
function cardVenc(){
  const L = vencMios().map(x=>({x, p:prod(x.sku), d:vencDias(x.fecha)})).map(o=>({...o, g:vencGrupo(o.d), val:(o.x.cant||0)*(Number(o.p?.precio)||0)}));
  const cnt = g => L.filter(o=>o.g===g).length, riesgo = L.filter(o=>o.g!=='ok').reduce((a,o)=>a+o.val,0);
  const ver = vencF==='todos' ? L : L.filter(o=>o.g===vencF), urge = cnt('venc')+cnt('urg');
  const chips = ['venc','urg','pronto','ok'].filter(g=>cnt(g)).map(g=>`<span class="vc-chip" style="--c:${VENC_G[g][1]}"><b>${cnt(g)}</b> ${VENC_G[g][0]}</span>`).join('');
  return `<details class="card vc" id="venc" data-pl="venc" ${plegAbierto('venc')?'open':''}>
    <summary class="vc-sum"><span class="vc-ic" style="--c:${cnt('venc')?'#D92D20':urge?'#EA580C':'#0F9F78'}" aria-hidden="true">⏳</span>
      <span class="vc-t"><b>Vencimientos</b><span class="xs muted">${L.length?plural(L.length,'producto')+(riesgo?' · '+clp(riesgo)+' en riesgo':''):'Sin productos registrados'}</span></span>
      ${urge?`<span class="vc-alerta">${urge}</span>`:''}<span class="vc-fl" aria-hidden="true">›</span></summary>
    ${L.length?`<div class="vc-chips">${chips}</div>`:''}
    <div class="vc-cuerpo">
    ${L.length?`<div class="seg vc-seg" role="group" aria-label="Filtrar vencimientos">${[['todos','Todos ('+L.length+')'],...['venc','urg','pronto','ok'].filter(g=>cnt(g)).map(g=>[g,VENC_G[g][0]+' ('+cnt(g)+')'])].map(([v,t])=>`<button type="button" data-a="venc-f" data-v="${v}" aria-pressed="${vencF===v}">${t}</button>`).join('')}</div>
    <ul class="vc-lista">${ver.map(({x,p,d,g,val})=>`<li class="vx" style="--c:${VENC_G[g][1]}">
      <div class="vx-top">${fotoHtml(x.sku,56)||'<span class="vx-sinf" aria-hidden="true">📦</span>'}
        <div class="vx-tit"><b>${esc(p?.desc||x.sku)}</b><div class="vx-chips"><span class="vx-urg ${g==='venc'||g==='urg'?'alto':''}">⏱ ${txtVence(x.fecha)}</span>${vencPideOferta(x)?'<span class="vx-est" style="--c:#B42318">🏷️ Pide oferta ya</span>':''}${(DB.solOfertas||[]).some(o=>o.sku===x.sku&&o.estado==='pendiente')?'<span class="vx-est" style="--c:#EA580C">Oferta pedida</span>':''}</div></div></div>
      <div class="vx-datos"><div><span>Unidades</span><b>${x.cant?x.cant.toLocaleString('es-CL'):'—'}</b></div><div><span>Vence</span><b>${esc(fechaDMA(x.fecha))}</b></div><div><span>En riesgo</span><b>${val?clp(val):'—'}</b></div></div>
      ${vidaUtilHtml(x)}${x.nota?`<p class="vx-nota">📝 ${esc(x.nota)}</p>`:''}${vencProyHtml(x, d)}<div class="vx-pie"><span>SKU ${esc(x.sku)}</span>${p?.precio?`<span>Lista ${clp(p.precio)}</span>`:''}${x.vendidas?`<span>Vendidas del lote: ${x.vendidas.toLocaleString('es-CL')} un</span>`:''}</div>
      ${vencEd===x.id?`<form class="vx-edit" data-id="${esc(x.id)}" id="f-venc-ed" autocomplete="off">
        <div class="field"><label for="ve-elab">Fecha de elaboración <span class="muted">(opcional)</span></label><input class="input" id="ve-elab" type="date" max="${hoy()}" value="${esc(x.elab||'')}"></div>
        <div class="field"><label for="ve-fecha">Fecha de vencimiento</label><input class="input" id="ve-fecha" type="date" value="${esc(x.fecha)}" required></div>
        <div class="field"><label for="ve-cant">Unidades</label><input class="input num" id="ve-cant" inputmode="numeric" value="${x.cant||''}" placeholder="Ej: 24"></div>
        <div class="field" style="grid-column:1/-1"><label for="ve-nota">Nota (opcional)</label><input class="input" id="ve-nota" value="${esc(x.nota||'')}" maxlength="120" placeholder="Ej: lote del pallet 3"></div>
        <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Guardar cambios</button><button class="btn" type="button" data-a="venc-ed-x">Cancelar</button></div></form>`
      :`<div class="vx-acc tres"><button class="vx-b ${g==='ok'&&!vencPideOferta(x)?'':'pri'}" type="button" data-a="sol-abrir" data-id="${esc(x.id)}"><i aria-hidden="true">🏷️</i>Pedir oferta</button><button class="vx-b" type="button" data-a="venc-ed" data-id="${esc(x.id)}"><i aria-hidden="true">✏️</i>Editar</button><button class="vx-b mal" type="button" data-a="venc-quitar" data-id="${esc(x.id)}"><i aria-hidden="true">✕</i>Quitar</button></div>`}
      ${solSt.vencId===x.id?`<div class="vx-form">${formSolOferta(x)}</div>`:''}</li>`).join('')||'<li class="xs muted">Nada en este grupo.</li>'}</ul>`:'<p class="small muted">Anota la fecha de elaboración y de vencimiento de lo que llevas en el camión. Te avisamos cuándo pedir oferta (cuando le queda '+VIDA_OFERTA+'% de vida útil o '+VENC_AVISO+' días si no tiene elaboración) y aparece en el pedido para que lo vendas primero.</p>'}
    ${vencAdd||!L.length?`<div class="vc-add">
    <form id="f-venc" class="grid2" autocomplete="off" style="margin-top:8px">
      <div class="field" style="grid-column:1/-1"><label for="vc-prod">Producto</label><input class="input" id="vc-prod" list="dl-prod" placeholder="Escribe SKU o nombre"><datalist id="dl-prod">${DB.productos.map(p=>`<option value="${esc(p.sku)} · ${esc(p.desc)}"></option>`).join('')}</datalist></div>
      <div class="field"><label for="vc-elab">Fecha de elaboración <span class="muted">(opcional)</span></label><input class="input" id="vc-elab" type="date" max="${hoy()}"></div>
      <div class="field"><label for="vc-fecha">Fecha de vencimiento</label><input class="input" id="vc-fecha" type="date"></div>
      <div class="field"><label for="vc-cant">Unidades (opcional)</label><input class="input num" id="vc-cant" inputmode="numeric" placeholder="Ej: 24"></div>
      <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Agregar vencimiento</button></div>
    </form></div>`:`<button class="btn sm" type="button" data-a="venc-add" style="justify-self:start">+ Agregar vencimiento</button>`}
    </div></details>`;
}
function vStock(){
  const u = yo(); if (!u) return sinVendedor();
  const mio = DB.stock[DB.actual] || {};
  const q = norm(stkQ);
  const base = DB.productos.map(p=>({p, s:mio[p.sku]||{fisico:0,transito:0}})).filter(x=>(!q || norm(textoBusq(x.p)).includes(q)) && (!stkCat || okCat(x.p,stkCat)) && (!stkFam || famDe(x.p)===stkFam));
  const nCon = base.filter(x=>x.s.fisico>0).length, nSin = base.length - nCon;
  const filas = base.filter(x=> stkVista==='todos' || (stkVista==='sin' ? x.s.fisico<=0 : x.s.fisico>0));
  const filasOrd = ordenCat(filas.map(x=>x.p)).map(p=>filas.find(x=>x.p===p));
  const totF = Object.entries(mio).reduce((a,[k,s])=>a+Math.max(0,s.fisico),0), totT = Object.values(mio).reduce((a,s)=>a+s.transito,0);
  const enCam = abastEnTransito(DB.actual);
  const movs = DB.movStock.filter(m=>m.vendedorId===DB.actual).slice(-40).reverse();
  const TIP = {'devolucion':'Devolución de cliente','pedido-central':'Pedido a la central','recepcion':'Recepción confirmada','venta':'Venta','ajuste':'Ajuste de conteo','merma':'Merma / devolución','merma-anulada':'Merma anulada','carga':'Carga desde Excel','edicion':'Edición de pedido','anulacion':'Anulación de pedido','traspaso-salida':'Traspaso enviado','traspaso-entrada':'Traspaso recibido','traspaso-rechazado':'Traspaso rechazado','traspaso-anulado':'Traspaso anulado'};
  return `<header class="cl-head"><div><p class="eyebrow">Ruta ${esc(u.ruta||'—')} · ${esc(u.nombre)}</p><h1>Mi stock</h1></div></header>
  ${!stockEstricto()?'<p class="notice">Venta sin control de stock: el administrador la desactivó en Perfil.</p>':''}
  <section class="grid-kpi" aria-label="Resumen de stock">
    <div class="kpi main"><span class="kpi-h">Disponible para vender</span><b>${totF.toLocaleString('es-CL')} un</b><span>Stock físico en el camión</span></div>
    <div class="kpi"><span class="kpi-h">En tránsito para entrega</span><b class="${totT?'tr':''}">${totT.toLocaleString('es-CL')} un</b><span>${enCam.length?plural(enCam.length,'pedido')+' por confirmar':'Nada en camino'}</span></div>
  </section>
  ${enCam.length?(()=>{ const ab = (()=>{ try { return localStorage.getItem(KEY+'_pl_transito')!=='0'; } catch(_){ return true; } })();
    return `<details class="card pleg-f tr-ent" data-pl="transito"${ab?' open':''}><summary><span class="te-t"><b>🚚 En tránsito para entrega</b><span class="xs muted">${plural(enCam.length,'pedido')} por recibir · todavía no se pueden vender</span></span><span class="te-n" aria-hidden="true">${enCam.length}</span></summary>
    <p class="small muted" style="margin:0 0 6px">Al recibirlos, confirma la recepción y pasan a tu stock para vender.</p>
    ${enCam.map(a=>`<div class="te-it"><div><b>Pedido del ${fechaCorta(a.envio)} · ${hora(a.envio)}</b><span class="xs muted">${plural(a.lineas.length,'producto')} · ${resumenAb(a.lineas)}</span></div><button class="btn sm primary" type="button" data-a="stk-recibir" data-id="${esc(a.id)}">Confirmar recepción</button></div>`).join('')}</details>`; })():''}
  ${cardApartado()}
  ${cardVenc()}
  ${cardSolOfertas()}
  ${esAdmin()?vImportar('stock'):''}
  <section class="card"><div class="row between"><h2>Por producto</h2></div>
    <div class="cl-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><label class="sr" for="stk-q">Buscar producto</label><input id="stk-q" type="search" value="${esc(stkQ)}" placeholder="SKU o descripción" autocomplete="off"></div>
    ${filtrosCat('stk', stkCat, stkFam)}
    <div class="seg" role="group" aria-label="Ver productos por stock" style="margin:10px 0">${[['con','Con stock ('+nCon+')'],['sin','Sin stock ('+nSin+')'],['todos','Todos ('+base.length+')']].map(([v,t])=>`<button type="button" data-a="stk-vista" data-v="${v}" aria-pressed="${stkVista===v}">${t}</button>`).join('')}</div>
    ${filas.length?`<div class="table-wrap"><table><thead><tr><th>Producto</th><th class="r">Disponible</th><th class="r">En tránsito</th></tr></thead><tbody>
    ${filasOrd.slice(0,300).map(({p,s})=>`<tr class="${s.fisico<=0?'tr-ag':''}${esNuevo(p)?' tr-nuevo':''}"><td>${verFotos()?'<div class="fp-celda">'+fotoHtml(p.sku,44)+'<div>':''}${esc(p.desc)}${nuevoTag(p)}<div class="xs muted">SKU ${esc(p.sku)} · ${envTit(p).toLowerCase()} ×${p.disp}</div>${(()=>{ const v = vencSku(p.sku); return v?`<span class="pill ${vencDias(v.fecha)<0?'bad':'warn'}">${txtVence(v.fecha)}</span>`:''; })()}${esAdmin()?(stkAjuste===p.sku?`<div class="row" style="gap:6px;margin-top:6px"><label class="sr" for="aj-${esc(p.sku)}">Conteo físico en unidades</label><input class="input num" id="aj-${esc(p.sku)}" inputmode="numeric" style="max-width:110px" value="${s.fisico}"><span class="xs muted">un</span><button class="btn sm primary" type="button" data-a="stk-aj-ok" data-sku="${esc(p.sku)}">Guardar conteo</button><button class="btn sm ghost" type="button" data-a="stk-aj" data-sku="">Cancelar</button></div>`:`<button class="btn sm ghost" type="button" data-a="stk-aj" data-sku="${esc(p.sku)}" style="margin-top:4px;padding-left:0">Ajustar conteo</button>`):''}${verFotos()?'</div></div>':''}</td>
      <td class="r num"><b class="${s.fisico<=0?'cero':''}">${stockDU(s.fisico,p.disp,envDe(p))}</b></td><td class="r num ${s.transito?'tr':'muted'}">${s.transito?stockDU(s.transito,p.disp,envDe(p)):'—'}</td></tr>`).join('')}
    </tbody></table></div>`:`${stkVista!=='todos' && base.length ? `<div class="notice row between"><span>${stkVista==='con'?'Ningún producto con stock':'Ningún producto sin stock'} con este filtro. Hay ${plural(base.length,'producto')} en total.</span><button class="btn sm" type="button" data-a="stk-vista" data-v="todos">Ver todos</button></div>` : ''}<div class="empty"><h3>${q||stkCat||stkFam||stkVista!=='con'?'Sin resultados':'Sin stock todavía'}</h3><p>${q||stkCat||stkFam||stkVista!=='con'?'Prueba con otro filtro, SKU o nombre.':'Pide mercadería en Abastecimiento y confirma la recepción cuando llegue.'+(esAdmin()?' Para cargar el inventario inicial, usa «Cargar stock desde Excel» arriba o «Ajustar conteo» en cada producto.':'')}</p></div>`}
  </section>
  ${movs.length?`<section class="card"><h2>Últimos movimientos</h2><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Movimiento</th><th class="r">Disponible</th><th class="r">Tránsito</th></tr></thead><tbody>
    ${movs.map(m=>{ const p = prod(m.sku); return `<tr><td style="white-space:nowrap">${new Date(m.fecha).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit'})}<div class="xs muted">${hora(m.fecha)}</div></td><td>${TIP[m.tipo]||m.tipo}<div class="xs muted">${esc(p?.desc||m.sku)}${m.nota?' · '+esc(m.nota):''}</div></td><td class="r num">${m.fisico?(m.fisico>0?'+':'')+m.fisico:'—'}</td><td class="r num">${m.transito?(m.transito>0?'+':'')+m.transito:'—'}</td></tr>`; }).join('')}
  </tbody></table></div><p class="xs muted">Cantidades en unidades.</p></section>`:''}`;
}
