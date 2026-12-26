/* ================= Pedido de entrega (2.186) =================
   Caso: la venta se facturó por el total y algo no se entregó (quedó para otro día o se entregó menos).
   Rumbo crea solo un pedido de entrega con número propio (ENT-C89-000001), enlazado a la venta y en $0.
   NO es una venta: no suma a ventas, bono, caja ni deuda, y no mueve stock por sí mismo. El stock y lo que falta
   siguen en la venta (p.entrega y p.pte), que es la única fuente: así no se puede cobrar ni descontar dos veces.
   Dato: p.ent = {nro, creado, por, items:[{sku, desc, u}], fin, finPor}   u = unidades comprometidas en este pedido
   Se cierra solo cuando se entrega todo; si algo vuelve a pendiente, se reabre el mismo número. */
const entNro = p => p.ent ? 'ENT-'+(vend(p.vendedorId)?.ruta||'R')+'-'+String(p.ent.nro).padStart(6,'0') : '';
const entFalta = (p, sku) => { if (!pendEntrega(p)) return 0; const l = p.items.find(i=>i.sku===sku && lineaPend(p,i)); return l ? udsPendLinea(p, l) : 0; };
function entSincronizar(){
  const nuevos = [], ahora = new Date().toISOString();
  DB.pedidos.forEach(p=>{
    if (pendEntrega(p)){
      if (!p.ent){ DB.seqEnt = (DB.seqEnt||0) + 1; p.ent = {nro:DB.seqEnt, creado:ahora, por:DB.actual, items:[]}; nuevos.push(p); }
      if (p.ent.fin){ delete p.ent.fin; delete p.ent.finPor; }
      p.items.filter(l=>lineaPend(p,l)).forEach(l=>{ const u = udsPendLinea(p,l); let x = p.ent.items.find(i=>i.sku===l.sku); if (!x) p.ent.items.push(x = {sku:l.sku, desc:l.desc, u:0}); if (u>x.u) x.u = u; });
    } else if (p.ent && !p.ent.fin && vigente(p)){ p.ent.fin = entregaDe(p).fecha || ahora; p.ent.finPor = entregaDe(p).por || DB.actual; }
  });
  return nuevos;
}
/* se llama en cada guardado; avisa solo cuando se crea uno (no al numerar los antiguos de una vez) */
let entListo = false;
function entAlGuardar(){
  if (!DB || !Array.isArray(DB.pedidos)) return;
  const n = entSincronizar();
  if (n.length===1 && entListo){ const p = n[0]; setTimeout(()=>toast('📦 Se creó el pedido de entrega '+entNro(p)+' con lo que falta. No se cobra de nuevo.', 6000), 1800); }
  entListo = true;
}
function entEstado(p){
  if (p.anulado) return ['neutral','Anulado'];
  if (p.ent.fin) return ['ok','Entregado'];
  const tot = p.ent.items.reduce((a,x)=>a+x.u,0), f = p.ent.items.reduce((a,x)=>a+Math.min(x.u, entFalta(p,x.sku)),0);
  return f<tot ? ['warn','Entregado en parte'] : ['warn','Por entregar'];
}
const entPill = p => { const [k,t] = entEstado(p); return `<span class="pill ${k}">${t}</span>`; };
const entCobroTx = p => p.doc==='pendiente' ? 'Va incluido en la venta '+nroDoc(p)+', pendiente de facturar' : p.pagado ? 'Ya está pagado en '+docEtiqueta(p) : 'Ya está facturado en '+docEtiqueta(p);
function secPedidoEntrega(p){
  if (!p.ent || p.anulado) return '';
  const c = cli(p.clienteId)||{}, pend = !p.ent.fin;
  return `<section class="card ent-ped" id="ent-ped"><div class="row between"><h2>Pedido de entrega</h2>${entPill(p)}</div>
    <div class="total-line"><b class="tnum">${esc(entNro(p))}</b><b class="num">${clp(0)}</b></div>
    <p class="small muted">${esc(entCobroTx(p))}: no se cobra de nuevo. Creado solo el ${fechaHoraCorta(p.ent.creado)}${p.ent.fin?' y completado el '+fechaHoraCorta(p.ent.fin):''}.${pend&&saldoPed(p)>0?` Esa venta tiene un saldo por cobrar de <b>${clp(saldoPed(p))}</b>.`:''}</p>
    <ul class="ent-pl">${p.ent.items.map(x=>{ const f = Math.min(x.u, entFalta(p,x.sku)); return `<li class="${f?'':'ok'}"><span>${esc(x.desc)}</span><b class="tnum">${f?(f<x.u?'faltan '+f.toLocaleString('es-CL')+' de '+x.u.toLocaleString('es-CL'):x.u.toLocaleString('es-CL'))+' un':'✓ '+x.u.toLocaleString('es-CL')+' un'}</b></li>`; }).join('')}</ul>
    <div class="row">${pend?`<button class="btn primary" type="button" data-a="entrega-marcar" data-id="${esc(p.id)}">Entregar todo</button>`:''}<a class="btn" href="https://wa.me/${c.fono&&esCelular(c.fono)?fonoDig(c.fono):''}?text=${encodeURIComponent(entTexto(p))}" target="_blank" rel="noopener">Enviar por WhatsApp</a><button class="btn" type="button" data-a="ent-imprimir" data-id="${esc(p.id)}">Imprimir</button></div></section>`;
}
function entTexto(p){
  const c = cli(p.clienteId)||{}, u = vend(p.vendedorId)||{}, fin = !!p.ent.fin, pr = entregaDe(p).prometida, emp = DB.empresa||{};
  const R = ['*PEDIDO DE ENTREGA '+entNro(p)+'*'+(emp.razon?'\n'+emp.razon:''), '', 'Hola '+(c.contacto?c.contacto.split(' ')[0]:c.nombre||'')+(fin?', te entregamos lo que faltaba de tu compra:':', esto es lo que falta entregarte de tu compra:'), ''];
  p.ent.items.forEach(x=>{ const f = fin ? x.u : Math.min(x.u, entFalta(p,x.sku)); if (f>0) R.push('• *'+f.toLocaleString('es-CL')+' un* de '+x.desc); });
  R.push('', entCobroTx(p)+'. *No tiene costo adicional.*'); if (!fin && pr) R.push('Fecha de entrega: *'+fechaDMA(pr)+'*');
  const fi = [u.nombre, u.ruta?'Ruta '+u.ruta:''].filter(Boolean).join(' · '); if (fi) R.push('', '— '+fi);
  return R.join('\n');
}
function ticketEntrega(p){
  const W = DB.impresora.ancho===58 ? 32 : 48, c = cli(p.clienteId)||{}, v = vend(p.vendedorId)||{}, L = [], fin = !!p.ent.fin;
  const add = (t, o={}) => partir(t, o.grande ? Math.floor(W/2) : W).forEach(x=>L.push(Object.assign({t:x}, o))), raya = ch => L.push({t:ch.repeat(W)});
  add('PEDIDO DE ENTREGA', {centro:true, negrita:true, grande:true}); add(entNro(p), {centro:true, negrita:true}); raya('=');
  add('Cliente: '+(c.nombre||'—'), {negrita:true}); if (c.rut) add('RUT: '+c.rut); if (dirCli(c)) add(dirCli(c));
  add('Vendedor: '+(v.nombre||'')+(v.ruta?' · Ruta '+v.ruta:'')); add('Fecha: '+fechaHoraCorta(new Date().toISOString())); raya('-');
  p.ent.items.forEach(x=>{ const f = fin ? x.u : Math.min(x.u, entFalta(p,x.sku)); if (f>0) dos(x.desc, f.toLocaleString('es-CL')+' un', W).split('\n').forEach(t=>L.push({t})); });
  raya('-'); dos('TOTAL A PAGAR', clp(0), W).split('\n').forEach(t=>L.push({t, negrita:true})); add(entCobroTx(p)+'.'); add('No es factura ni boleta.');
  raya('='); L.push({t:''}); add('Recibe:  ___________________________'); L.push({t:''}); add('RUN:     ___________________________'); L.push({t:''}); add('Firma:   ___________________________');
  return {W, L};
}
/* Reparto: lista de pedidos de entrega. Los pendientes ya están arriba como paradas; aquí se ven los cerrados. */
function entListaHtml(){
  const lim = Date.now()-30*DIA_MS, L = DB.pedidos.filter(p=>p.ent && p.ent.fin && vigente(p) && (esAdmin() || p.vendedorId===DB.actual) && new Date(p.ent.fin).getTime()>=lim).sort((a,b)=>b.ent.fin.localeCompare(a.ent.fin));
  if (!L.length) return '';
  return `<details class="pleg ent-cer"><summary><span><b>Pedidos de entrega completados</b><span class="small muted">${plural(L.length,'pedido')} en los últimos 30 días</span></span>${CHEV}</summary><ul class="ent-pl">${L.slice(0,60).map(p=>`<li><span><b class="tnum">${esc(entNro(p))}</b><br><span class="xs muted">${esc(cli(p.clienteId)?.nombre||'—')} · ${fechaDM(p.ent.fin)}</span></span><button class="btn sm" type="button" data-a="doc-ver" data-id="${esc(p.id)}">Ver</button></li>`).join('')}</ul></details>`;
}
