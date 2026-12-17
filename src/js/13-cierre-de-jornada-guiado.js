/* ================= Cierre de jornada guiado ================= */
let cierreSt = {efectivo:'', rendir:true};
function datosCierre(){
  const vid = DB.actual, d = hoy(), u = yo() || {};
  const ventas = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===vid && fechaLocal(p.fecha)===d);
  const traspasos = (DB.traspasos||[]).filter(t=>(t.origenId===vid||t.destinoId===vid) && (fechaLocal(t.fecha)===d || (t.fin && fechaLocal(t.fin.fecha)===d))).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const porMedio = {}; ventas.forEach(p=>{ porMedio[p.pago] = (porMedio[p.pago]||0) + p.total; });
  const cobros = []; DB.pedidos.filter(vigente).forEach(p=>{
    (p.abonos||[]).forEach(a=>{ if (!a.previo && a.vendedorId===vid && fechaLocal(a.fecha)===d) cobros.push({p, monto:a.monto, pago:a.pago}); });
    if (p.cobro && !p.abonos?.length && p.cobro.vendedorId===vid && fechaLocal(p.cobro.fecha)===d && !p.cobro.porAbonos) cobros.push({p, monto:p.total, pago:p.cobro.pago}); });
  const cajaDia = cajaResumen(vid, d), cajaTot = cajaResumen(vid);
  const movs = DB.caja.filter(m=>cajaOk(m) && m.vendedorId===vid && fechaLocal(m.fecha)===d);
  const vis = visitasHoy(), deHoy = clientesHoy(u.ruta);
  const visitados = deHoy.filter(c=>vis[c.id]), sinVisita = deHoy.filter(c=>!vis[c.id]);
  const sinCompra = Object.entries(vis).filter(([id,v])=>v.estado==='nocompra' && cli(id)).map(([id,v])=>({c:cli(id), motivo:v.motivo}));
  const conCompra = new Set(ventas.map(p=>p.clienteId));
  const pendEnt = DB.pedidos.filter(p=>pendEntrega(p) && p.vendedorId===vid);
  const credito = ventas.filter(p=>!p.pagado);
  const porDoc = {}; ventas.forEach(p=>{ const k = p.doc||'factura'; (porDoc[k] ||= {n:0, t:0}); porDoc[k].n++; porDoc[k].t += p.total; });
  const pendFactT = DB.pedidos.filter(p=>pendFact(p) && p.vendedorId===vid);
  const perdidas = resumenPerdidas((DB.perdidas||[]).filter(x=>x.vid===vid && x.dia===d));
  const devs = []; DB.pedidos.forEach(p=>(p.devoluciones||[]).forEach(x=>{ if (!x.anulada && x.por===vid && fechaLocal(x.fecha)===d) devs.push(x); }));
  const uds = {}; ventas.forEach(p=>p.items.forEach(l=>{ const k = l.sku; (uds[k] ||= {desc:l.desc, u:0, v:0}); uds[k].u += unidadesItem(l.cant,l.modo,l.disp); uds[k].v += lineaSubtotal(l); }));
  const top = Object.entries(uds).sort((a,b)=>b[1].v-a[1].v);
  const st = DB.stock[vid] || {}; const agotados = DB.productos.filter(p=>st[p.sku] && st[p.sku].fisico<=0 && ventas.some(v=>v.items.some(l=>l.sku===p.sku)));
  const unidadesStock = Object.values(st).reduce((a,s)=>a+Math.max(0,s.fisico||0),0);
  return {u, traspasos, ventas, porMedio, total:ventas.reduce((a,p)=>a+p.total,0), cobros, totCobros:cobros.reduce((a,x)=>a+x.monto,0), cajaDia, cajaTot, movs, deHoy, visitados, sinVisita, sinCompra, conCompra, pendEnt, credito, porDoc, pendFactT, perdidas, devs, top, agotados, unidadesStock, cupones:cuponesPend(vid)};
}
function textoCierre(D){
  const e = DB.empresa, f = new Date(), L = [];
  L.push('*CIERRE DE JORNADA*', (D.u.nombre||'')+(D.u.ruta?' · Ruta '+D.u.ruta:''), f.toLocaleDateString('es-CL',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'}), '━━━━━━━━━━━━━━━━━━');
  L.push('*VENTAS*', 'Pedidos: '+D.ventas.length+' · Total: *'+clp(D.total)+'*');
  Object.entries(D.porMedio).forEach(([m,v])=>L.push('  • '+(MEDIOS[m]||m)+': '+clp(v)));
  if (D.porDoc) ['factura','boleta','pendiente'].forEach(k=>{ const x = D.porDoc[k]; if (x) L.push('  • '+DOCS[k]+': '+x.n+' · '+clp(x.t)); });
  if (D.pendFactT?.length) L.push('⚠️ Pendientes de facturar (total ruta): '+D.pendFactT.length+' · '+clp(D.pendFactT.reduce((a,p)=>a+p.total,0)));
  if (D.devs?.length) L.push('Devoluciones de clientes: '+D.devs.length+' · '+clp(D.devs.reduce((a,x)=>a+x.total,0))+' (nota de crédito pendiente)');
  if (D.perdidas?.length){ L.push('*VENTA PERDIDA (sin stock)*: '+clp(D.perdidas.reduce((a,r)=>a+r.monto,0))); D.perdidas.slice(0,10).forEach(r=>L.push('  • '+r.desc+': '+r.uds.toLocaleString('es-CL')+' un')); }
  L.push('*COBRANZA DEL DÍA*', 'Cobros y abonos: '+D.cobros.length+' · '+clp(D.totCobros));
  L.push('*CAJA (EFECTIVO)*', 'Efectivo del día: '+clp(D.cajaDia.ventas), 'Depósitos y gastos del día: '+clp(D.cajaDia.sal), 'Efectivo que debes tener: *'+clp(D.cajaTot.saldo)+'*');
  const cont = parsePrecio(cierreSt.efectivo); if (cierreSt.efectivo!=='' && cont!=null){ const dif = cont - D.cajaTot.saldo; L.push('Efectivo contado: '+clp(cont)+' · Diferencia: *'+(dif===0?'cuadrado ✅':(dif>0?'sobra ':'falta ')+clp(Math.abs(dif)))+'*'); }
  L.push('*VISITAS*', 'Clientes del día: '+D.deHoy.length+' · visitados: '+D.visitados.length+' · con compra: '+D.conCompra.size);
  if (D.sinCompra.length) L.push('No compraron: '+D.sinCompra.map(x=>x.c.nombre+' ('+(x.motivo||'—')+')').join('; '));
  if (D.sinVisita.length) L.push('Sin visitar: '+D.sinVisita.map(c=>c.nombre).join('; '));
  L.push('*PENDIENTES*', 'Entregas pendientes: '+D.pendEnt.length, 'Ventas a crédito hoy: '+D.credito.length+(D.credito.length?' · '+clp(D.credito.reduce((a,p)=>a+saldoPed(p),0)):''));
  if (D.cupones.length) L.push('Cupones Unired por pagar: '+D.cupones.length);
  { const ms = (DB.mermas||[]).filter(m=>!m.anulada && m.vendedorId===D.u.id && fechaLocal(m.fecha)===hoy());
    if (ms.length){ L.push('*MERMAS Y DEVOLUCIONES*'); ms.forEach(m=>L.push('  • '+m.desc+': '+m.uds.toLocaleString('es-CL')+' un · '+(MERMA_TIPOS[m.tipo]||m.tipo))); }
    const cs = (DB.conteos||[]).filter(c=>c.vendedorId===D.u.id && fechaLocal(c.fecha)===hoy());
    if (cs.length){ const li = cs.flatMap(c=>c.lineas), f = li.filter(l=>l.dif<0).reduce((a,l)=>a-l.dif,0), so = li.filter(l=>l.dif>0).reduce((a,l)=>a+l.dif,0); L.push('*CONTEO DE STOCK*', plural(li.length,'producto')+' contados · faltan '+f.toLocaleString('es-CL')+' un · sobran '+so.toLocaleString('es-CL')+' un'); } }
  { const X = cierreExtra(D); L.push('*INDICADORES*', 'Efectividad: '+X.efec+'% ('+D.conCompra.size+' de '+D.visitados.length+' visitados)'+(X.efecRef!=null?' · promedio '+X.efecRef+'%':''), 'Ticket promedio: '+clp(X.ticket)+(X.totRef?' · venta vs. '+X.dia+' anteriores: '+(X.vsRef>=0?'+':'')+X.vsRef+'%':''));
    if (X.meta) L.push('Meta del día: '+clp(X.meta)+' · '+X.pctMeta+'%');
    const ex = [X.entregadas.length?'Entregas de pendientes hechas hoy: '+X.entregadas.length:'', X.sinConf.length?'⚠️ Pedidos de WhatsApp sin confirmar al cliente: '+X.sinConf.length:'', X.recup.t?'Venta recuperada hoy (aviso «llegó»): '+clp(X.recup.t):'', X.vencR.length?'⚠️ Lotes que no alcanzan a venderse antes de vencer: '+X.vencR.length:'', X.credD.length?'⚠️ Crédito hoy a clientes con puntaje D: '+X.credD.map(p=>cli(p.clienteId)?.nombre).join(', '):''].filter(Boolean);
    if (ex.length){ L.push('*SEGUIMIENTO*'); ex.forEach(x=>L.push('  • '+x)); } }
  if (D.top.length){ L.push('*MÁS VENDIDO*'); D.top.slice(0,5).forEach(([sku,x])=>L.push('  • '+x.desc+': '+x.u.toLocaleString('es-CL')+' un · '+clp(x.v))); }
  if (e.razon) L.push('━━━━━━━━━━━━━━━━━━', e.razon);
  return L.join('\n');
}
function vCierre(){
  const u = yo(); if (!u) return sinVendedor();
  const j = jornadaAbierta(), D = datosCierre();
  const cont = parsePrecio(cierreSt.efectivo), dif = (cierreSt.efectivo!=='' && cont!=null) ? cont - D.cajaTot.saldo : null;
  const linea = (t,v,cls='') => `<div class="total-line ${cls}"><span>${t}</span><span class="num">${v}</span></div>`;
  const ok = (b,t) => `<span class="pill ${b?'ok':'warn'}">${t}</span>`;
  const dsr = diasSinRespaldo();
  return `<div><h1>Cierre de jornada</h1><p class="muted small">${j?'Revisa el resumen, cuenta el efectivo y confirma el cierre.':'No tienes jornada abierta. Igual puedes revisar y enviar el resumen del día.'}</p></div>
  ${cierrePanel(D, dif, dsr)}
  <section class="card"><div class="row between"><h2>1. Ventas del día</h2>${ok(D.ventas.length>0, plural(D.ventas.length,'pedido'))}</div>
    ${Object.entries(D.porMedio).map(([m,v])=>linea(esc(MEDIOS[m]||m), clp(v))).join('')||'<p class="small muted">Sin ventas hoy.</p>'}
    ${linea('<b>Total vendido</b>', '<b>'+clp(D.total)+'</b>')}
    ${linea('Cobros y abonos del día ('+D.cobros.length+')', clp(D.totCobros))}
  </section>
  <section class="card"><div class="row between"><h2>2. Cuadre de efectivo</h2>${dif===null?'<span class="pill neutral">Por contar</span>':ok(dif===0, dif===0?'Cuadrado':(dif>0?'Sobra ':'Falta ')+clp(Math.abs(dif)))}</div>
    ${linea('Efectivo recibido hoy (ventas y abonos)', clp(D.cajaDia.ventas))}
    ${D.cajaDia.ent?linea('Traspasos recibidos hoy', clp(D.cajaDia.ent)):''}
    ${linea('Depósitos y gastos de hoy ('+D.movs.length+')', '− '+clp(D.cajaDia.sal))}
    ${(()=>{ const ant = D.cajaTot.saldo - (D.cajaDia.ventas + D.cajaDia.ent - D.cajaDia.sal); return ant ? linea('Saldo que venía de días anteriores', clp(ant), ant>0?'':'') + (ant>0 ? `<div class="saldo-ant"><p class="small"><b>¿Ese saldo ya lo entregaste antes?</b> Viene de días en que no se registró la rendición. Si ya no lo tienes, déjalo rendido y la caja parte en $0.</p><button type="button" class="btn sm" data-a="caja-saldo-cero" data-v="${ant}">Ya lo rendí · dejar en $0</button></div>` : '') : ''; })()}
    ${linea('<b>Efectivo que debes tener</b>', '<b>'+clp(D.cajaTot.saldo)+'</b>')}
    <div class="field"><label for="cierre-efectivo">Efectivo contado</label><input class="input num" id="cierre-efectivo" inputmode="numeric" placeholder="$0" value="${esc(cierreSt.efectivo)}"></div>
    <p class="small" id="cierre-dif" role="status">${dif===null?'Cuenta los billetes y monedas y escribe el total.':dif===0?'✅ La caja cuadra.':(dif>0?'Sobran ':'Faltan ')+'<b>'+clp(Math.abs(dif))+'</b>. Revisa depósitos, gastos o cobros sin registrar.'}</p>
    <div class="field"><span class="lbl">¿Qué haces con este efectivo al cerrar?</span><div class="seg" role="group" aria-label="Efectivo al cerrar">
      <button type="button" data-a="cierre-rendir" data-v="1" aria-pressed="${cierreSt.rendir!==false}">Lo rindo hoy</button>
      <button type="button" data-a="cierre-rendir" data-v="0" aria-pressed="${cierreSt.rendir===false}">Lo guardo para mañana</button></div>
      <p class="xs muted" style="margin:6px 0 0">${cierreSt.rendir!==false?'Se registra una <b>rendición</b> por el efectivo contado y mañana la caja <b>parte en $0</b>'+(dif!==null&&dif<0?' (queda pendiente el faltante de '+clp(Math.abs(dif))+')':'')+'.':'El efectivo sigue en tu caja y mañana se suma al del día.'}</p></div>
    ${D.cupones.length?`<p class="notice">Tienes ${plural(D.cupones.length,'cupón Unired','cupones Unired')} por pagar. <a href="#caja">Ir a caja</a></p>`:''}
  </section>
  <section class="card"><div class="row between"><h2>3. Visitas</h2>${ok(!D.sinVisita.length, D.visitados.length+' de '+D.deHoy.length)}</div>
    ${linea('Clientes con compra', String(D.conCompra.size))}
    ${linea('Visitados sin compra', String(D.sinCompra.length))}
    ${D.sinCompra.length?`<ul class="xs muted">${D.sinCompra.map(x=>`<li>${esc(x.c.nombre)} · ${esc(x.motivo||'—')}</li>`).join('')}</ul>`:''}
    ${D.sinVisita.length?`<p class="small"><b>Sin visitar (${D.sinVisita.length}):</b> ${D.sinVisita.slice(0,12).map(c=>esc(c.nombre)).join(', ')}${D.sinVisita.length>12?'…':''}</p>`:''}
  </section>
  <section class="card"><div class="row between"><h2>4. Pendientes</h2>${ok(!D.pendEnt.length && !D.credito.length, D.pendEnt.length+D.credito.length?'Revisar':'Nada pendiente')}</div>
    ${linea('Entregas pendientes', String(D.pendEnt.length))}
    ${D.pendEnt.length?`<ul class="xs muted">${D.pendEnt.map(p=>`<li>${esc(cli(p.clienteId)?.nombre||'')} · ${esc(nroDoc(p))}${entregaDe(p).prometida?' · comprometida '+fechaDMA(entregaDe(p).prometida):''}</li>`).join('')}</ul>`:''}
    ${linea('Ventas a crédito de hoy', D.credito.length+(D.credito.length?' · '+clp(D.credito.reduce((a,p)=>a+saldoPed(p),0)):''))}
    <a class="btn sm" href="#cobranza">Ver cobranza</a>
  </section>
  <section class="card"><div class="row between"><h2>5. Stock</h2><span class="pill neutral">${D.unidadesStock.toLocaleString('es-CL')} un en el camión</span></div>
    ${D.top.length?`<div class="table-wrap"><table><thead><tr><th>Producto vendido hoy</th><th class="r">Unidades</th><th class="r">Venta</th></tr></thead><tbody>${D.top.slice(0,10).map(([sku,x])=>`<tr><td>${esc(x.desc)}<div class="xs muted">SKU ${esc(sku)}</div></td><td class="r num">${x.u.toLocaleString('es-CL')}</td><td class="r num">${clp(x.v)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Sin productos vendidos hoy.</p>'}
    ${D.agotados.length?`<p class="notice">Se agotaron hoy: ${D.agotados.map(p=>esc(p.desc)).join(', ')}. <a href="#abastecimiento">Pedir abastecimiento</a></p>`:''}
  </section>
  <section class="card"><h2>6. Enviar y respaldar</h2>
    <div class="row"><a class="btn" href="https://wa.me/?text=${encodeURIComponent(textoCierre(D))}" target="_blank" rel="noopener">Enviar resumen por WhatsApp</a><button class="btn" type="button" data-a="cierre-copiar">Copiar resumen</button>${enMarco?'':'<button class="btn" type="button" data-a="respaldo-hacer">Guardar respaldo</button>'}</div>
    <p class="xs muted">Último respaldo: ${dsr===null?'<b>nunca</b>':dsr===0?'hoy':'hace '+plural(dsr,'día')}. Al confirmar el cierre se genera un respaldo para que lo guardes en Drive o en tu correo.</p>
    ${j?`<button class="btn primary block" type="button" data-a="cierre-confirmar">Confirmar cierre de jornada</button>`:'<a class="btn block" href="#jornada">Volver a Jornada</a>'}
  </section>`;
}
