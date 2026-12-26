/* ================= Documentos emitidos ================= */
let docPag = false, docTipo = '', docEnt = '', docSel = null, docQ = '', docRango = '30', docCli = '', docVolver = null, docAbrir = false;
let imprimiendo = false;   // evita dos envíos a la vez (se mezclarían en la impresora y saldrían encimados)
async function imprimir(id, op){
  const p = DB.pedidos.find(x=>x.id===id); if (!p) return;
  if (imprimiendo) return toast('Ya se está imprimiendo. Espera a que termine el comprobante.', 4000);
  /* 2.165: sin Bluetooth web (navegador equivocado, ícono viejo, visor) se ofrecen RawBT o el teléfono al tiro */
  if (!bleDisponible() || !impNavegador().ble){ impEstado = 'error:Este navegador no tiene Bluetooth directo'; return impAlternativas(p, 'Estás usando '+impNavegador().nom+(impDominioOk()?'':' en la dirección antigua')+': aquí no hay Bluetooth directo.'); }
  imprimiendo = true;
  const refrescar = () => { if (['documentos','perfil'].includes(vistaActual())) render(); };
  try {
    toast('Conectando con la impresora…', 6000); impEstado = '';
    const datos = datosImpresion(p);
    await enviarBytes(datos, op);
    DB.impresora.via = 'ble'; p.impreso = (p.impreso||0)+1; impEstado = 'ok:'+DB.impresora.nombre+' · '+datos.length+' bytes enviados a las '+new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'});
    guardar(); toast('Enviado a la impresora ('+(DB.impresora.nombre||'Impresora')+'). Si no sale papel, toca «Reimprimir con '+(DB.impresora.protocolo==='cpcl'?'ESC/POS':'CPCL')+'» debajo del botón Imprimir.', 6000); refrescar();
  } catch(err){
    const msg = err && err.name==='NotFoundError' ? 'No se eligió ninguna impresora.' : (err && err.name==='SecurityError' ? 'El navegador bloqueó el Bluetooth. Abre la app en Chrome con https.' : (err && err.message) || 'No se pudo imprimir.');
    impEstado = 'error:'+msg; refrescar();
    const r = impError(err);
    if (r.tipo==='cancelado') toast(r.msg, 5000);
    else impAlternativas(p, r.msg+(r.fix?' '+r.fix:''));
  } finally { imprimiendo = false; }
}
// Impresión por el sistema del teléfono (diálogo de Android: impresoras Wi-Fi, Mopria, plugins o «Guardar como PDF»)
function imprimirSistema(id){
  const p = DB.pedidos.find(x=>x.id===id); if (!p) return;
  if (enMarco) return toast('Desde este visor no se puede imprimir. Abre la app desde su archivo.');
  let area = document.getElementById('print-area'); if (!area){ area = document.createElement('pre'); area.id = 'print-area'; document.body.appendChild(area); }
  area.textContent = textoTicket(p);
  const limpiar = () => { area.textContent = ''; window.removeEventListener('afterprint', limpiar); };
  window.addEventListener('afterprint', limpiar);
  try { window.print(); } catch(e){ toast('Este navegador no permite imprimir desde la app.'); }
}
function vDocumentos(){
  const u = yo(); if (!u) return sinVendedor();
  if (docSel){ const p = DB.pedidos.find(x=>x.id===docSel); if (p) return pfPlegar(vDocumento(p), '_doc', k=>docResumen(p, k)); docSel = null; }
  const desde = docRango==='todo' ? 0 : Date.now() - Number(docRango)*86400000;
  const q = norm(docQ);
  let lista = DB.pedidos.filter(p=>(esAdmin() || p.vendedorId===DB.actual) && new Date(p.fecha).getTime()>=desde && (!docCli || p.clienteId===docCli));
  if (q) lista = lista.filter(p=>{ const c = cli(p.clienteId)||{}; return norm(c.nombre+' '+c.rut+' '+c.codigo+' '+nroDoc(p)+' '+entNro(p)+' '+(p.dte?.folio||'')).includes(q); });
  if (docEnt==='pend') lista = lista.filter(pendEntrega);
  const nPag = lista.filter(fpEsEvento).length;
  if (docPag) lista = lista.filter(fpEsEvento);
  if (docConf) lista = lista.filter(p=>esRemoto(p) && !p.confirmado && vigente(p));
  const nTipo = k => lista.filter(p=>!p.anulado && (p.doc||'factura')===k).length;
  const cnt = {factura:nTipo('factura'), boleta:nTipo('boleta'), pendiente:nTipo('pendiente')};
  if (docTipo) lista = lista.filter(p=>(p.doc||'factura')===docTipo && (docTipo!=='pendiente' || !p.anulado));
  lista.sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const pfTodos = DB.pedidos.filter(p=>pendFact(p) && (esAdmin() || p.vendedorId===DB.actual)), pfUrg = pfTodos.filter(pendMesAnt);
  const total = lista.reduce((a,p)=>a+p.total,0);
  return `<div class="row between"><div><h1>Documentos emitidos</h1><p class="muted small">${esAdmin()?'Todas las rutas':'Ruta '+esc(u.ruta)} · ${plural(lista.length,'documento')} · ${clp(total)}</p></div>${impresoraChip()}</div>
  <section class="card">
    ${docCli?`<div class="row between"><span class="pill info">Cliente: ${esc(cli(docCli)?.nombre||'')}</span><button class="btn sm" type="button" data-a="doc-todos">Ver todos los clientes</button></div>`:''}
    <div class="field"><label for="doc-q">Buscar por cliente, RUT o N° de documento</label><input class="input" id="doc-q" type="search" value="${esc(docQ)}" placeholder="Ej: Doña Rosa, 76.123.456-7 o C89-000012"></div>
    <div class="seg" role="group" aria-label="Período">${[['1','Hoy'],['7','7 días'],['30','30 días'],['todo','Todo']].map(([k,t])=>`<button type="button" data-a="doc-rango" data-v="${k}" aria-pressed="${docRango===k}">${t}</button>`).join('')}</div>
    <div class="seg" role="group" aria-label="Documento">${[['','Todos'],['factura','Facturas · '+cnt.factura],['boleta','Boletas · '+cnt.boleta],['pendiente','Pendientes de facturar · '+cnt.pendiente]].map(([k,t])=>`<button type="button" data-a="doc-tipo" data-v="${k}" aria-pressed="${docTipo===k}">${t}</button>`).join('')}</div>
    ${docTipo==='pendiente'&&lista.length?`<p class="notice small" role="status">${plural(lista.length,'venta')} sin factura ni boleta · <b>${clp(lista.reduce((a,p)=>a+p.total,0))}</b>. Abre cada una y toca «Registrar factura o boleta» cuando la emitas.</p>`:''}
    <div class="seg" role="group" aria-label="Entrega">${[['','Todos'],['pend','Pendientes de entrega']].map(([k,t])=>`<button type="button" data-a="doc-ent" data-v="${k}" aria-pressed="${docEnt===k}">${t}</button>`).join('')}<button type="button" data-a="doc-pag" aria-pressed="${docPag}">✓ Pagadas · ${nPag}</button><button type="button" data-a="doc-conf" aria-pressed="${docConf}">📲 Sin confirmar · ${porConfirmar().length}</button></div>
    <div class="row between"><span class="xs muted">${plural(lista.length,'documento')} en la lista</span>${lista.length&&!enMarco?'<button class="btn sm" type="button" data-a="doc-exportar">Exportar lista (Excel)</button>':''}</div>
    <div id="doc-lista">${filasDocs(lista)}</div>
  </section>`.replace('<section class="card">', pfTodos.length&&docTipo!=='pendiente'?`<div class="alerta" role="status"><b>${plural(pfTodos.length,'venta pendiente','ventas pendientes')} de facturar · ${clp(pfTodos.reduce((a,p)=>a+p.total,0))}</b><span>${pfUrg.length?plural(pfUrg.length,'es','son')+' del mes pasado: emítelas cuanto antes (plazo usual: día 10). ':''}<button class="btn sm" type="button" data-a="doc-tipo" data-v="pendiente">Ver pendientes</button></span></div><section class="card">`:'<section class="card">');
}
/* color del documento: verde = pagado y entregado; naranja = algo pendiente; rojo = vencido o anulado */
const docEstado = p => p.anulado ? 'dst-bad' : (!p.pagado && saldoPed(p)>0 && venceDe(p) < new Date().setHours(0,0,0,0)) ? 'dst-bad' : (pendEntrega(p) || pendFact(p) || (!p.pagado && saldoPed(p)>0)) ? 'dst-warn' : 'dst-ok';
function filasDocs(lista){
  if (!lista.length) return '<div class="empty"><h3>Sin documentos</h3><p>Prueba con otro período o búsqueda.</p></div>';
  return `<div class="table-wrap"><table><thead><tr><th>N°</th><th>Cliente</th><th class="r">Total</th><th>Pago</th><th></th></tr></thead><tbody>
  ${lista.slice(0,300).map(p=>`<tr class="${docEstado(p)}"><td class="mono">${esc(p.dte?.folio||nroDoc(p))}<div class="xs muted">${fechaCorta(p.fecha)} ${hora(p.fecha)}</div></td><td>${esc(cli(p.clienteId)?.nombre||'—')}<div class="xs muted">${esc(cli(p.clienteId)?.rut||'')} ${p.doc==='pendiente'?'':esc(docNom(p))+(p.dte?.manual?' N° '+esc(p.dte.folio):'')}${p.docFotoId?' · 📎 con foto':''}</div>${pendFact(p)?`<span class="pill ${pendMesAnt(p)?'bad':'warn'}">Pendiente de facturar${diasPend(p)>0?' · '+plural(diasPend(p),'día'):''}</span>`:''}${pendEntrega(p)?pillEntrega(p)+(p.ent?`<span class="xs muted"> ${esc(entNro(p))}</span>`:''):''}</td><td class="r num">${p.anulado?`<s class="muted">${clp(p.total)}</s>`:clp(p.total)}</td><td>${p.anulado?'<span class="pill neutral">Anulado</span>':p.pagado?(fpEsEvento(p)?fpSello(p,true):`<span class="pill ok">${esc(MEDIOS[p.cobro?.pago||p.pago]||'')}</span>`):p.abonos?.length?`<span class="pill info">Abonado ${clp(abonado(p))}</span><div class="xs muted">Saldo ${clp(saldoPed(p))}</div>`:'<span class="pill warn">Crédito</span>'}${p.ediciones?.length&&!p.anulado?'<div class="xs muted">Editado</div>':''}</td><td class="r"><button class="btn sm" type="button" data-a="doc-ver" data-id="${esc(p.id)}">Ver</button></td></tr>`).join('')}
  </tbody></table></div>`;
}
let docFact = {tipo:'factura', folio:''};
function secDocumento(p){
  if (p.doc==='pendiente'){
    const c = cli(p.clienteId)||{}; if (docFact.id!==p.id) docFact = {id:p.id, tipo:c.rut?'factura':'boleta', folio:''};
    return `<section class="card"><div class="row between"><h2>Documento</h2><span class="pill ${pendMesAnt(p)?'bad':'warn'}">Pendiente de facturar</span></div>
    <p class="small muted">Vendido hace ${diasPend(p)?plural(diasPend(p),'día'):'menos de un día'}${pendMesAnt(p)?' · <b>es del mes pasado: emítelo cuanto antes</b>':''}. Cuando emitas el documento en el sistema de facturación, regístralo aquí.</p>
    <div class="field"><span class="lbl">Tipo</span><div class="seg">${[['factura','Factura'],['boleta','Boleta']].map(([k,t])=>`<button type="button" data-a="fact-tipo" data-k="${k}" aria-pressed="${docFact.tipo===k}">${t}</button>`).join('')}</div>${docFact.tipo==='factura'&&!c.rut?'<span class="xs muted">Ojo: este cliente no tiene RUT cargado.</span>':''}</div>
    <div class="field"><label for="fact-folio">N° de ${docFact.tipo} (folio)</label><input class="input" id="fact-folio" inputmode="numeric" autocomplete="off" value="${esc(docFact.folio)}" placeholder="Ej: 23369313"></div>
    ${fechaLocal(p.fecha)!==hoy()?`<label class="check" style="align-items:flex-start"><input type="checkbox" id="fact-hoy" ${docFact.hoy!==false?'checked':''}><span><b>Contar como venta de hoy</b><br><span class="xs muted">Como en ICB, la venta cuenta el día que se factura: el cliente queda como «Compró» hoy y suma a las ventas, efectividad y cierre de hoy. El pedido del ${fechaDMA(fechaLocal(p.fecha))} deja de contar ese día. No mueve stock (ya se entregó).</span></span></label>`:''}
    <div class="row"><button class="btn primary" type="button" data-a="fact-registrar" data-id="${esc(p.id)}">Registrar ${docFact.tipo}</button></div></section>`;
  }
  const f = p.facturado;
  return `<section class="card"><div class="row between"><h2>Documento</h2><span class="pill ok">${esc(docNom(p))}${p.dte?.folio?' N° '+esc(p.dte.folio):''}</span></div>
    <p class="small muted">${f?'Registrada el '+fechaHoraCorta(f.fecha)+(vend(f.por)?' por '+esc(vend(f.por).nombre):'')+' (estaba pendiente de facturar).'+(p.fechaPedido?' Pedido tomado y entregado el '+fechaHoraCorta(p.fechaPedido)+'; cuenta como venta del día de la factura.':''):'Emitida al momento de la venta.'}${dteOficial(p)?' Datos leídos del PDF del SII.':''}</p>
    ${f&&!dteOficial(p)?`<div class="row"><button class="btn sm" type="button" data-a="fact-deshacer" data-id="${esc(p.id)}">Volver a pendiente</button></div>`:''}</section>`;
}
const impresoraChip = () => `<span class="pill ${BLE.dev?'ok':'neutral'}">${BLE.dev?'Impresora: '+esc(DB.impresora.nombre||'conectada'):'Impresora sin conectar'}</span>`;
/* 2.185: lo que se ve de cada tarjeta del comprobante cuando está minimizada */
function docResumen(p, k){
  if (k==='entrega'){ const n = nPendLineas(p); return n ? plural(n,'producto')+' por entregar' : plural(p.items.length,'producto')+' entregado'+(p.items.length===1?'':'s'); }
  if (k==='pedidodeentrega') return entNro(p)+' · sin cobro';
  if (k==='pagosyabonos') return p.pagado ? 'Pagado '+clp(p.total) : 'Saldo '+clp(saldoPed(p));
  if (k==='imprimir') return p.impreso ? 'Impreso '+plural(p.impreso,'vez','veces') : 'Sin imprimir';
  if (k==='guardar') return p.docFotoId ? 'Con foto del documento' : 'PDF y foto del documento';
  return '';
}
function vDocumento(p){
  const c = cli(p.clienteId) || {};
  const faltan = [!DB.empresa.razon&&'razón social de la empresa', !DB.empresa.rut&&'RUT de la empresa', !c.rut&&'RUT del cliente'].filter(Boolean);
  return `<div><button class="btn sm" type="button" data-a="doc-volver">← Volver</button><h1 style="margin-top:10px">${esc(docEtiqueta(p))}</h1><p class="muted small">${esc(c.nombre||'')} · ${p.anulado?`<s>${clp(p.total)}</s> <span class="pill neutral">Anulado</span>`:clp(p.total)} · ${p.impreso?'Impreso '+plural(p.impreso,'vez','veces'):'Sin imprimir'}</p></div>
  ${fpDetalleHtml(p)}
  ${p.anulado?`<div class="alerta" role="status"><b>Pedido anulado</b><span>${fechaHora(p.anulado.fecha)} por ${esc(vend(p.anulado.por)?.nombre||'—')} · ${esc(p.anulado.motivo)}${p.anulado.nota?': '+esc(p.anulado.nota):''}. No suma en ventas, caja ni cobranza.</span></div>`:''}
  ${!p.anulado&&!p.anterior?(()=>{ const en = entregaDe(p), pend = en.estado==='pendiente'; return `<section class="card"><div class="row between"><h2>Entrega</h2>${pillEntrega(p)}</div>
    <p class="small muted">${tienePte(p)?'Entrega parcial: se entregó una parte y faltan unidades por entregar.'+(en.prometida?' Fecha comprometida: <b>'+fechaDMA(en.prometida)+'</b>.':''):pend?'Aún no se entrega al cliente'+(en.prometida?'. Fecha comprometida: <b>'+fechaDMA(en.prometida)+'</b>':'')+'.':'Entregado el '+fechaHoraCorta(en.fecha||p.fecha)+(en.por&&vend(en.por)?' · '+esc(vend(en.por).nombre):'')+'.'}</p>
    <div class="ent-lista" role="list">${p.items.map(l=>{ const lp = lineaPend(p,l); return `<div class="ent-l" role="listitem"><span>${esc(l.desc)}<br><span class="xs muted">${(()=>{ const x = preciosLinea(l); return l.modo==='display' ? l.cant+' '+envAb(envDe(prod(l.sku)),l.cant)+' x'+(x?.disp||l.disp)+(x?' · '+clpU(x.pUnit)+' c/u':'') : unidadesItem(l.cant,l.modo,l.disp)+' un · '+clp(l.precio)+' c/u'; })()} · <b>${clp(lineaSubtotal(l))}</b></span></span><span class="ent-b">${(()=>{ const x = pteDe(p, l.sku), tot = unidadesItem(l.cant,l.modo,l.disp);
        if (x) return `<span class="pte-st"><b>Entregadas ${(x.total-x.u).toLocaleString('es-CL')} de ${x.total.toLocaleString('es-CL')}</b><span class="pte-fl">Faltan ${x.u.toLocaleString('es-CL')} un</span><span class="xs muted">${esc(pteMotTx(x.mot))}${x.prometida?' · para el '+fechaDMA(x.prometida):''}</span></span>${(stkVer(p.vendedorId,l.sku).fisico||0)>=x.u?`<button type="button" class="btn sm ok" data-a="pte-entregar" data-id="${esc(p.id)}" data-sku="${esc(l.sku)}">Entregar ${x.u.toLocaleString('es-CL')}</button>`:`<span class="xs bad-t">Sin stock (tienes ${(stkVer(p.vendedorId,l.sku).fisico||0).toLocaleString('es-CL')})</span>`}<button type="button" class="btn sm ghost" data-a="pte-abrir" data-id="${esc(p.id)}" data-sku="${esc(l.sku)}">Ajustar</button>`;
        return `<button type="button" class="btn sm ${lp?'':'ok'}" data-a="ent-linea" data-id="${esc(p.id)}" data-sku="${esc(l.sku)}" aria-pressed="${!lp}" title="Tocar para cambiar">${lp?'Pendiente':'Entregado ✓'}</button>${tot>1?`<button type="button" class="btn sm ghost" data-a="pte-abrir" data-id="${esc(p.id)}" data-sku="${esc(l.sku)}">Entregué menos…</button>`:''}`; })()}</span></div>${pteForm && pteForm.pid===p.id && pteForm.sku===l.sku ? pteFormHtml(p, l) : ''}`; }).join('')}</div>
    ${tienePte(p)?`<div class="pte-doc"><b>🔔 Quedan unidades por entregar</b><span class="small">Se ${p.pagado?'cobró':'facturó'} el total; la diferencia queda como deuda de mercadería con el cliente, con alarma en Inicio hasta entregarla.</span><button class="btn sm wa" type="button" data-a="pte-wa" data-id="${esc(p.id)}">${WA_ICO}Avisar al cliente lo que falta</button></div>`:''}
    <p class="xs muted">Toca cada producto para marcarlo entregado o pendiente. Si entregaste menos de lo vendido, usa «Entregué menos…». El PDF y el comprobante lo muestran por producto.</p>
    <div class="row">${pend?`<button class="btn primary" type="button" data-a="entrega-marcar" data-id="${esc(p.id)}">Marcar todo entregado</button>`:`<button class="btn" type="button" data-a="entrega-pend" data-id="${esc(p.id)}">Volver todo a pendiente</button>`}</div></section>`; })():''}
  ${secPedidoEntrega(p)}
  ${!p.anulado&&!p.anterior?secConfirma(p):''}
  ${secTraza(p)}
  ${!p.anulado&&!p.anterior?secDocumento(p):''}
  ${!p.anulado&&!p.anterior?secDevol(p):''}
  ${puedeMoverFecha(p)?`<details class="card pleg-f"><summary><b>📅 Fecha de la venta: ${esc(new Date(p.fecha).toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'short'}))}</b>${p.ingresado&&fechaLocal(p.ingresado)!==fechaLocal(p.fecha)?`<span class="xs muted"> · ingresado el ${fechaDM(p.ingresado)}</span>`:''}</summary>
    <p class="xs muted">¿El cliente compró otro día y lo ingresaste después (por ejemplo, un pedido de WhatsApp)? Cambia la fecha: el cliente aparecerá con venta ese día. El stock no cambia.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><input class="input" id="pf-${esc(p.id)}" type="date" max="${hoy()}" min="${fechaLocal(new Date(Date.now()-30*DIA_MS))}" value="${fechaLocal(p.fecha)}" style="flex:1 1 150px"><button class="btn primary" type="button" data-a="ped-fecha-ir" data-id="${esc(p.id)}">Cambiar fecha</button></div></details>`:''}
  ${!p.anulado?(()=>{ const e = puedeEditar(p), a = puedeEditar(p,true); return `<section class="card"><div class="row between"><h2>Corregir pedido</h2>${p.ediciones?.length?`<span class="pill info">Editado ${plural(p.ediciones.length,'vez','veces')}</span>`:''}</div>
    <div class="row"><button class="btn" type="button" data-a="ped-editar" data-id="${esc(p.id)}" ${e===true?'':'disabled'}>Editar pedido</button><button class="btn danger" type="button" data-a="ped-anular" data-id="${esc(p.id)}" ${a===true?'':'disabled'}>Anular</button></div>
    ${e!==true&&a!==true?`<p class="xs muted">${esc(e)}</p>`:e!==true?`<p class="xs muted">${esc(e)}</p>`:`<p class="xs muted">${esAdmin()?'Como administrador puedes corregir cualquier pedido.':'Puedes corregir tus pedidos de hoy mientras la jornada esté abierta.'} Cada cambio queda en el historial.</p>`}</section>`; })():''}
  ${p.ediciones?.length?`<section class="card"><h2>Historial de cambios</h2><ul class="hist">${p.ediciones.slice().reverse().map(ed=>{ const dif = []; const A = Object.fromEntries(ed.antes.items.map(l=>[l.sku,l])), D = Object.fromEntries(ed.despues.items.map(l=>[l.sku,l]));
      new Set([...Object.keys(A),...Object.keys(D)]).forEach(k=>{ const a = A[k], d = D[k]; const tx = l => l ? (l.modo==='unidad'?l.cant+' un':plural(l.cant,'display')) : '0';
        if (!a) dif.push('+ '+d.desc+': '+tx(d)); else if (!d) dif.push('− '+a.desc+': quitado'); else if (a.cant!==d.cant || a.modo!==d.modo) dif.push(a.desc+': '+tx(a)+' → '+tx(d)); });
      if (ed.antes.pago!==ed.despues.pago) dif.push('Pago: '+(MEDIOS[ed.antes.pago]||ed.antes.pago)+' → '+(MEDIOS[ed.despues.pago]||ed.despues.pago));
      if (ed.cambioFecha) dif.push('Fecha de la venta: '+fechaDMA(ed.cambioFecha.de)+' → '+fechaDMA(ed.cambioFecha.a));
      if (ed.antes.doc!==ed.despues.doc) dif.push('Documento: '+(DOCS[ed.antes.doc]||ed.antes.doc||'Factura')+' → '+(DOCS[ed.despues.doc]||ed.despues.doc||'Factura'));
      if (ed.nota) dif.push(ed.nota);
      return `<li><div class="row between"><b>${fechaHora(ed.fecha)} · ${esc(vend(ed.por)?.nombre||'—')}</b><span class="tnum">${clp(ed.antes.total)} → <b>${clp(ed.despues.total)}</b></span></div>${dif.length?`<ul class="xs muted">${dif.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</li>`; }).join('')}</ul></section>`:''}
  ${p.anulado?'':`<section class="card"><div class="row between"><h2>Pagos y abonos</h2>${p.pagado?(fpEsEvento(p)?fpSello(p,true):'<span class="pill ok">Pagado</span>'):`<span class="pill ${p.abonos?.length?'info':'warn'}">${p.abonos?.length?'Con abonos':'Pendiente'}</span>`}</div>
    ${p.pagado&&!p.abonos?.length?`<p class="small muted">Pagado completo con ${esc(MEDIOS[p.cobro?.pago||p.pago]||'')}.</p>`:`<div class="total-line"><span class="muted">Total</span><span class="num">${clp(p.total)}</span></div><div class="total-line"><span class="muted">Abonado</span><span class="num">${clp(abonado(p))}</span></div><div class="total-line"><b>Saldo</b><b class="num">${clp(saldoPed(p))}</b></div>`}
    ${p.abonos?.length?`<ul class="hist">${p.abonos.map((a,i)=>`<li><div class="row between"><b>${fechaHora(a.fecha)}</b><span class="tnum"><b>${clp(a.monto)}</b></span></div><div class="xs muted">${esc(MEDIOS[a.pago]||a.pago)}${a.numero?' · N° '+esc(a.numero):''}${txtPagador(a)?' · '+esc(txtPagador(a)):''} · ${esc(vend(a.vendedorId)?.nombre||'—')}</div><div class="row">${a.fotoId?`<button class="btn sm" type="button" data-a="ver-comp" data-f="${esc(a.fotoId)}" data-t="${esc((c.nombre||'')+' · abono '+clp(a.monto))}"${compI({monto:a.monto, medio:MEDIOS[a.pago]||a.pago, numero:a.numero, fecha:a.fecha, pagador:txtPagador(a)})}>Ver comprobante</button>`:''}<a class="btn sm" href="https://wa.me/${c.fono&&esCelular(c.fono)?fonoDig(c.fono):''}?text=${encodeURIComponent(textoAbono(p,a))}" target="_blank" rel="noopener">WhatsApp</a></div></li>`).join('')}</ul>`:''}
    ${p.pagado?'':`<div class="row"><button class="btn primary" type="button" data-a="cobrar" data-id="${esc(p.id)}">${p.abonos?.length?'Registrar otro abono / cobrar saldo':'Registrar abono o cobro'}</button></div>`}</section>`}
  ${faltan.length?`<p class="notice">Falta ${faltan.join(', ')} para que el documento salga completo.${esAdmin()?' Complétalo en Perfil y en Clientes.':''}</p>`:''}
  <section class="card">
    <div class="row between"><h2>Imprimir</h2>${impresoraChip()}</div>
    <div class="row">
      ${(()=>{ const bt = bleDisponible() && impNavegador().ble, raw = DB.impresora.via==='rawbt' || !bt;
        const b1 = `<button class="btn ${raw?'':'primary'}" type="button" data-a="doc-imprimir" data-id="${esc(p.id)}">${BLE.dev?'Imprimir':'Conectar impresora e imprimir'}</button>`, b2 = `<a class="btn ${raw?'primary':''}" data-a="imp-via" data-v="rawbt" href="${esc(urlRawBT(p))}">Imprimir con RawBT</a>`;
        return (raw ? b2+(bt?b1:'') : b1+b2) + (bt?'':`<button class="btn ghost sm" type="button" data-a="imp-diag-doc">🔎 ¿Por qué no hay Bluetooth?</button>`); })()}
      ${enMarco?'':`<button class="btn" type="button" data-a="doc-imprimir-sis" data-id="${esc(p.id)}">Imprimir desde el teléfono</button>`}
      ${p.anulado?'':`<button class="btn" type="button" data-a="pk-imprimir" data-id="${esc(p.id)}">🖨 Imprimir picking</button>`}
      <a class="btn" href="${esc(urlWhatsApp(p))}" target="_blank" rel="noopener">${c.fono&&esCelular(c.fono)?'WhatsApp a '+esc(c.fono):'Enviar por WhatsApp'}</a>
    </div>
    ${impEstado?`<p class="notice ${impEstado.startsWith('ok:')?'ok':''}" role="status">${impEstado.startsWith('ok:')?'✅ '+esc(impEstado.slice(3)):'⚠️ '+esc(impEstado.slice(6))}</p>${impEstado.startsWith('ok:')?`<div class="notice"><p class="small" style="margin:0 0 8px">Lenguaje usado: <b>${DB.impresora.protocolo==='cpcl'?'CPCL':'ESC/POS'}</b>. ¿No salió papel o salió con basura? Prueba con el otro lenguaje; queda guardado si funciona.</p><button class="btn sm primary" type="button" data-a="imp-otro" data-id="${esc(p.id)}">Reimprimir con ${DB.impresora.protocolo==='cpcl'?'ESC/POS':'CPCL'}</button></div>`:''}`:''}
    <p class="xs muted"><b>Bluetooth directo</b>: Chrome en Android con la app abierta desde https (no desde un archivo). <b>RawBT</b>: app gratuita que se conecta a impresoras Bluetooth clásicas; en RawBT elige primero tu impresora una vez y luego vuelve a tocar el botón. <b>Desde el teléfono</b>: abre el diálogo de impresión de Android (también sirve para guardar PDF).</p>
  </section>
  <section class="card"><h2>Guardar</h2>
    <p class="small muted">El documento ya queda registrado en la app. Aquí puedes guardar una copia en el teléfono o adjuntar la foto del papel original.</p>
    <div class="row">
      <button class="btn primary" type="button" data-a="doc-pdf" data-id="${esc(p.id)}">${enMarco?'Compartir PDF':'Guardar PDF'}</button>
      <button class="btn" type="button" data-a="doc-compartir" data-id="${esc(p.id)}">Compartir…</button>
    </div>
    <div class="field"><span class="lbl">Foto del documento original (papel o PDF del SII)</span>
    ${p.docFotoId?`<div class="row"><span class="pill ok">Foto guardada</span><button class="btn sm" type="button" data-a="ver-comp" data-f="${esc(p.docFotoId)}" data-t="${esc(docEtiqueta(p)+' · '+(c.nombre||'')+' · '+clp(p.total))}">Ver</button><label class="btn sm" for="doc-foto">Cambiar</label><button class="btn sm danger" type="button" data-a="doc-foto-quitar" data-id="${esc(p.id)}">Quitar</button></div>`
    :`<div class="foto-dos"><label class="btn primary" for="doc-foto-cam"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tomar foto</label><label class="btn" for="doc-foto"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/></svg>Desde la galería</label></div><span class="xs muted">Boleta o factura en papel, o captura del PDF</span>`}
    <input type="file" id="doc-foto-cam" data-docfoto="${esc(p.id)}" accept="image/*" capture="environment" hidden><input type="file" id="doc-foto" data-docfoto="${esc(p.id)}" accept="image/*" hidden></div>
  </section>
  <section class="card"><h2>Vista previa (${DB.impresora.ancho} mm)</h2>
    <pre style="white-space:pre;overflow-x:auto;background:#fff;color:#111;border:1px solid var(--line);border-radius:10px;padding:12px;margin:0;font-family:var(--f-mono);line-height:1.35;width:max-content;max-width:100%;font-size:min(13px, calc((100vw - 96px) / ${DB.impresora.ancho===58?19.6:29.2}))">${esc(textoTicket(p))}</pre>
  </section>`;
}

