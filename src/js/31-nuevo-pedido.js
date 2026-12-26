/* ================= Nuevo pedido ================= */
let carro = null;
/* Precio de cada producto en el pedido: 1) precio escrito a mano en este pedido, 2) precio original (al editar), 3) precio del cliente / oferta / lista */
function precioLinea(p){
  const m = carro.manual && carro.manual[p.sku]; if (m>0) return {precio:m, tipo:'manual'};
  const o = carro.precios && carro.precios[p.sku]; if (o) return {precio:o.precio, tipo: o.manual ? 'manual' : o.especial ? 'especial' : (o.precioLista ? 'oferta' : 'lista')};
  const b = precioCliente(p, carro.clienteId), v = volAplica(p, carro.items[p.sku]);
  return v && v < b.precio ? {precio:v, tipo:'volumen'} : b;
}
/* Precio por volumen: desde N displays (o unidades) el precio unitario baja */
function volAplica(p, it){
  if (!p || !p.vol || !it || !(it.cant>0)) return 0;
  const uds = unidadesItem(it.cant, it.modo, p.disp), umbral = p.vol.en==='unidad' ? p.vol.desde : p.vol.desde*Math.max(1,p.disp);
  return uds >= umbral ? p.vol.precio : 0;
}
const volTxt = p => p && p.vol ? 'Desde '+p.vol.desde+' '+(p.vol.en==='unidad' ? (p.vol.desde===1?'unidad':'unidades') : (p.vol.desde===1?envTit(p).toLowerCase():envPl(p)))+': '+clp(p.vol.precio)+' c/u' : '';
const puedePrecio = () => esAdmin() || DB.vendPrecio===true;
let pdPrecio = null;
/* Pedido a medias: se guarda solo (por cliente) para no perderlo al volver atrás, cambiar de pantalla o recargar */
const BORR_K = KEY+'_borrador';
let BORR = {};
const carroVacio = () => ({paso:1, clienteId:'', items:{}, manual:{}, q:'', pago:'efectivo', recibido:'', numero:'', foto:null, doc:'factura', entrega:'entregado', entregaFecha:''});
const carroConItems = c => !!c && !c.editId && Object.values(c.items||{}).some(i=>i && i.cant>0);
const copiaBorr = c => ({...c, foto:null, ts:Date.now()});
function persistirBorrador(){ try{
  if (typeof SES==='undefined' || !SES) return;
  if (carro && !carro.editId && carro.clienteId){ if (carroConItems(carro)) BORR[carro.clienteId] = copiaBorr(carro); else delete BORR[carro.clienteId]; }
  const a = carro && !carro.editId && (carro.clienteId || carroConItems(carro)) ? copiaBorr(carro) : null;
  localStorage.setItem(BORR_K, JSON.stringify({uid:SES.uid, a, b:BORR}));
} catch(e){} }
function restaurarBorrador(){ try{
  BORR = {}; const o = JSON.parse(localStorage.getItem(BORR_K)||'null'); if (!o || !SES || o.uid!==SES.uid) return;
  const lim = Date.now()-18*3600e3;
  for (const k in (o.b||{})) if (o.b[k].ts>lim && cli(k)) BORR[k] = o.b[k];
  if (o.a && o.a.ts>lim && (!o.a.clienteId || cli(o.a.clienteId))) carro = o.a;
} catch(e){} }
let _bt = null; const agendarBorrador = () => { clearTimeout(_bt); _bt = setTimeout(persistirBorrador, 250); };
['click','input','change'].forEach(ev=>document.addEventListener(ev, agendarBorrador, true));
document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState==='hidden') persistirBorrador(); });
window.addEventListener('pagehide', persistirBorrador);
function carroNuevo(){ if (carro && carro.clienteId && !carro.editId) delete BORR[carro.clienteId]; carro = carroVacio(); pdPrecio = null; persistirBorrador(); }
/* Cambiar de paso dejando cada paso en el historial: así el botón "atrás" del teléfono retrocede un paso y no saca de la pantalla */
/* ===== 2.36: picking antes de facturar =====
   Cada línea se marca cuando el producto está físicamente separado. Si cambia la cantidad o la forma
   de venta, la marca se pierde y hay que volver a revisarla. Sin todo marcado no se confirma el pedido. */
const pickClave = l => l.cant+'|'+l.modo;
const pickOk = l => (carro.pick||{})[l.sku]===pickClave(l) || !!(carro.pendEnt||{})[l.sku];
const pickPend = l => !!(carro.pendEnt||{})[l.sku];
const pickFaltan = its => its.filter(l=>!pickOk(l)).length;
// Monto en palabras (como la orden de picking de ICB): 101098 -> CIENTO UN MIL NOVENTA Y OCHO
function numLetras(n){
  n = Math.round(Math.abs(Number(n)||0)); if (!n) return 'CERO';
  const U = ['','UNO','DOS','TRES','CUATRO','CINCO','SEIS','SIETE','OCHO','NUEVE','DIEZ','ONCE','DOCE','TRECE','CATORCE','QUINCE','DIECISEIS','DIECISIETE','DIECIOCHO','DIECINUEVE','VEINTE','VEINTIUNO','VEINTIDOS','VEINTITRES','VEINTICUATRO','VEINTICINCO','VEINTISEIS','VEINTISIETE','VEINTIOCHO','VEINTINUEVE'];
  const D = ['','','','TREINTA','CUARENTA','CINCUENTA','SESENTA','SETENTA','OCHENTA','NOVENTA'];
  const C = ['','CIENTO','DOSCIENTOS','TRESCIENTOS','CUATROCIENTOS','QUINIENTOS','SEISCIENTOS','SETECIENTOS','OCHOCIENTOS','NOVECIENTOS'];
  const menos100 = x => x<30 ? U[x] : D[Math.floor(x/10)]+(x%10?' Y '+U[x%10]:'');
  const menos1000 = x => x===100 ? 'CIEN' : ((x>=100?C[Math.floor(x/100)]:'')+(x%100?(x>=100?' ':'')+menos100(x%100):''));
  const apoc = t => t.replace(/UNO$/,'UN').replace(/VEINTIUN$/,'VEINTIUN');
  const mill = Math.floor(n/1e6), miles = Math.floor(n%1e6/1000), resto = n%1000, out = [];
  if (mill) out.push(mill===1 ? 'UN MILLON' : apoc(menos1000(mill))+' MILLONES');
  if (miles) out.push(miles===1 ? 'MIL' : apoc(menos1000(miles))+' MIL');
  if (resto) out.push(menos1000(resto));
  return out.join(' ');
}
/* Orden de picking para imprimir (mismo papel que el comprobante), con el formato de la orden de ICB:
   código en su línea, artículo con unidad de medida y cantidad, y casilla para marcar a mano.
   Mejoras: agrupada por categoría (se recorre el camión en orden), unidades totales de cada envase,
   N° de pedido, monto en palabras, totales de bultos y firmas. */
function ticketPicking(its, ped){
  const W = DB.impresora.ancho===58 ? 32 : 48, c = cli(ped ? ped.clienteId : carro.clienteId) || {}, v = (ped && vend(ped.vendedorId)) || yo() || {};
  const marca = l => ped ? '[ ]' : (pickOk(l)?'[X]':'[ ]');
  const L = []; const add = (t, o={}) => partir(t, o.grande ? Math.floor(W/2) : W).forEach(x=>L.push(Object.assign({t:x}, o)));
  const raya = ch => L.push({t:ch.repeat(W)});
  const wU = W===48 ? 6 : 5, wC = W===48 ? 6 : 4, wR = 6, wN = W - wU - wC - wR;
  const col = (n,u,cn,r) => n.padEnd(wN).slice(0,wN) + u.padStart(wU) + cn.padStart(wC) + r.padStart(wR);
  const um = l => l.modo==='display' ? ({caja:'CJ', tira:'TIRA'}[envDe(prod(l.sku))] || 'DISP') : 'UN';
  const tot = totales(its).total, ahora = new Date();
  add('ORDEN DE PICKING', {centro:true, negrita:true, grande:true});
  add('Pedido N° '+(ped ? nroDoc(ped) : carro.editId ? nroDoc(DB.pedidos.find(x=>x.id===carro.editId)||{}) : 'nuevo, sin confirmar'), {centro:true});
  raya('=');
  add('Cliente: '+(c.nombre||'—'), {negrita:true});
  if (c.codigo || c.rut) add([c.codigo?'Cod. '+c.codigo:'', c.rut?'RUT '+c.rut:''].filter(Boolean).join('  '));
  add('Fecha:   '+ahora.toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'})+' '+ahora.toLocaleTimeString('es-CL',{hour12:false}));
  add('Vendedor: '+(v.nombre||'')+(v.ruta?' · Ruta '+v.ruta:''));
  add('Monto total: '+clp(tot), {negrita:true});
  add(numLetras(tot).replace(/UNO$/,'UN')+(tot===1?' PESO':' PESOS'));
  raya('-');
  L.push({t:col('Codigo / Articulo','U.Med','Cant','Rev.'), negrita:true});
  raya('-');
  const orden = its.slice().sort((a,b)=>{ const ca = catDe(prod(a.sku)||{}), cb = catDe(prod(b.sku)||{}); return ca.localeCompare(cb,'es') || String(a.sku).localeCompare(String(b.sku)); });
  let catAnt = null;
  orden.forEach(l=>{ const p = prod(l.sku) || {}, u = unidadesItem(l.cant,l.modo,l.disp), cat = catDe(p);
    if (cat!==catAnt){ if (catAnt!==null) L.push({t:''}); add('» '+String(cat).toUpperCase(), {negrita:true}); catAnt = cat; }
    L.push({t:l.sku});
    const nom = partir(l.desc, wN-1).reduce((a,x,i)=>i===0?[x]:a.concat(partir(x, W-2)),[]);
    L.push({t:col(nom[0], um(l), String(l.cant), marca(l)), negrita:true});
    nom.slice(1).forEach(x=>L.push({t:'  '+x}));
    if (l.modo==='display' && l.disp>1) L.push({t:'  = '+u.toLocaleString('es-CL')+' un ('+l.disp+' c/u)'});
  });
  raya('-');
  const bultos = its.filter(l=>l.modo==='display').reduce((a,l)=>a+l.cant,0), sueltas = its.filter(l=>l.modo!=='display').reduce((a,l)=>a+l.cant,0);
  add('Productos: '+its.length+'   Bultos: '+bultos+(sueltas?'   Sueltas: '+sueltas+' un':''), {negrita:true});
  add('Unidades totales: '+its.reduce((a,l)=>a+unidadesItem(l.cant,l.modo,l.disp),0).toLocaleString('es-CL'));
  raya('='); L.push({t:''}); add('Preparado por: ______________________'); L.push({t:''}); add('Revisado por:  ______________________');
  return {W, L};
}
async function imprimirPicking(pid){
  const ped = pid ? DB.pedidos.find(x=>x.id===pid) : null;
  const its = ped ? (ped.items||[]).filter(l=>l.cant>0) : carroItems(); if (!its.length) return toast('El pedido no tiene productos.');
  return imprimirLista(ticketPicking(its, ped), 'Orden de picking enviada a la impresora.');
}
async function imprimirLista(tk, listo){
  if (imprimiendo) return toast('Ya se está imprimiendo. Espera a que termine.', 4000);
  if (!bleDisponible()){
    if (enMarco) return toast('Desde este visor no se puede imprimir. Abre la app desde su archivo.');
    let area = document.getElementById('print-area'); if (!area){ area = document.createElement('pre'); area.id = 'print-area'; document.body.appendChild(area); }
    area.textContent = tk.L.map(x=>x.t).join('\n');
    const limpiar = () => { area.textContent = ''; window.removeEventListener('afterprint', limpiar); };
    window.addEventListener('afterprint', limpiar);
    try { window.print(); } catch(e){ toast('Este navegador no permite imprimir desde la app.'); }
    return;
  }
  imprimiendo = true;
  try { toast('Conectando con la impresora…', 6000); await enviarBytes(datosImpresion(null, tk)); toast(listo, 4000); }
  catch(err){ toast(err && err.name==='NotFoundError' ? 'No se eligió ninguna impresora.' : (err && err.message) || 'No se pudo imprimir.', 8000); }
  finally { imprimiendo = false; }
}
/* Lo que no se marca en el picking no está físicamente: se quita del pedido y se vende el resto. */
function quitarNoMarcados(){
  const its = carroItems(); let n = 0;
  const vpOn = carro.clienteId && !carro.editId && DB.vpAuto!==false;
  its.forEach(l=>{ if (!pickOk(l)){ (carro.sinStock ||= []).push({sku:l.sku, desc:l.desc, uds:unidadesItem(l.cant, l.modo, l.disp)}); if (vpOn){ const pp = prod(l.sku); if (pp) anotarPerdida(l.sku, l.modo, 'picking', 0, null, unidadesItem(l.cant, l.modo, pp.disp)); } delete carro.items[l.sku]; if (carro.pick) delete carro.pick[l.sku]; if (carro.precios) delete carro.precios[l.sku]; if (carro.manual) delete carro.manual[l.sku]; n++; } });
  persistirBorrador(); return n;
}
function pickingHtml(its){
  const n = its.length, nPe = its.filter(pickPend).length, nOk = its.filter(l=>pickOk(l)&&!pickPend(l)).length, revisado = nOk+nPe>0, nNo = revisado ? n-nOk-nPe : 0;
  const uds = its.filter(l=>pickOk(l)&&!pickPend(l)).reduce((a,l)=>a+unidadesItem(l.cant,l.modo,l.disp),0), udsT = its.reduce((a,l)=>a+unidadesItem(l.cant,l.modo,l.disp),0);
  const pc = x => n ? (x/n*100).toFixed(2)+'%' : '0%', ver = carro.pkVer||'todos';
  const lista = ver==='revisar' ? its.filter(l=>!pickOk(l)) : its;
  const seg = (a, ico, t, on, sku, cls) => `<button type="button" class="pk-s ${cls} ${on?'on':''}" data-a="${a}" data-sku="${esc(sku)}" aria-pressed="${on}"><i aria-hidden="true">${ico}</i><span>${t}</span></button>`;
  return `<section class="card pick" aria-labelledby="pk-t">
    <div class="pk-h"><div><p class="eyebrow">Paso de bodega</p><h2 id="pk-t">Picking</h2></div><div class="pk-ring" style="--p:${n?Math.round((nOk+nPe)/n*100):0}" role="img" aria-label="${nOk+nPe} de ${n} revisados"><b>${nOk+nPe}</b><span>de ${n}</span></div></div>
    <div class="pk-seg" aria-hidden="true"><i class="ok" style="width:${pc(nOk)}"></i><i class="pe" style="width:${pc(nPe)}"></i><i class="no" style="width:${pc(nNo)}"></i></div>
    <div class="pk-cnt">${nOk?`<span class="ok">✓ ${nOk} listo${nOk===1?'':'s'}</span>`:''}${nPe?`<span class="pe">⏳ ${nPe} después</span>`:''}${nNo?`<span class="no">✕ ${nNo} no ${nNo===1?'está':'están'}</span>`:''}<span class="mu">${(n-nOk-nPe-nNo)?plural(n-nOk-nPe-nNo,'por revisar','por revisar'):''}</span></div>
    <details class="pk-ayuda"><summary>¿Cómo funciona?</summary><p class="xs muted"><b>Tengo</b>: lo separaste completo. <b>Menos</b>: tienes solo una parte; lo que falta va a Venta perdida. <b>Otro día</b>: lo llevarás después; queda pendiente de entrega y no es venta perdida. <b>No hay</b>: se quita del pedido y queda en Venta perdida.</p></details>
    <div class="pk-tools"><div class="seg-mini" role="group" aria-label="Ver"><button type="button" class="${ver==='todos'?'on':''}" data-a="pk-ver" data-k="todos">Todos · ${n}</button><button type="button" class="${ver==='revisar'?'on':''}" data-a="pk-ver" data-k="revisar">Por resolver · ${n-nOk-nPe}</button></div>${nOk+nPe<n?`<button type="button" class="btn sm ghost" data-a="pk-todos">✓ Tengo todo</button>`:''}</div>
    <ul class="pk-list">${lista.length?lista.map(l=>{ const p = prod(l.sku), pe = pickPend(l), m = pickOk(l) && !pe, no = !m && !pe && revisado, ed = carro.pickEd===l.sku, falt = (carro.pkFalta||{})[l.sku]||0;
      const cantTx = l.modo==='display' ? `${l.cant} ${envAb(envDe(p),l.cant)} ×${l.disp}` : `${l.cant} un`, udsL = unidadesItem(l.cant,l.modo,l.disp);
      const est = pe ? ['pe','⏳ Se entrega después'] : m ? ['ok', falt?'✓ Tengo '+udsL.toLocaleString('es-CL')+' un · faltaron '+falt:'✓ Separado'] : no ? ['no','✕ No está · va a Venta perdida'] : ['mu','Por revisar'];
      return `<li class="pk-it ${est[0]}">
        <div class="pk-top"><div class="pk-ft">${fotoHtml(l.sku,60)||'<span class="pk-sinf" aria-hidden="true">📦</span>'}<button type="button" class="pk-badge" data-a="pk-marca" data-sku="${esc(l.sku)}" aria-label="${m?'Desmarcar':'Marcar que tengo'} ${esc(l.desc)}">${pe?'⏳':m?'✓':no?'✕':''}</button></div>
          <div class="pk-tx"><b>${esc(l.desc)}</b><div class="pk-meta"><span class="pk-qty">${cantTx}</span>${l.modo==='display'&&l.disp>1?`<span class="pk-un">= ${udsL.toLocaleString('es-CL')} un</span>`:''}<span class="pk-sku">SKU ${esc(l.sku)}</span></div><span class="pk-est">${est[1]}</span></div></div>
        ${ed?`<div class="pk-ed"><span>¿Cuántos tienes?</span><div class="stepper"><button type="button" data-a="pk-menos" data-sku="${esc(l.sku)}" aria-label="Quitar uno">−</button><span class="qty tnum" style="display:grid;place-items:center">${l.cant}</span><button type="button" data-a="pk-mas" data-sku="${esc(l.sku)}" aria-label="Agregar uno">+</button></div><button type="button" class="btn sm primary" data-a="pk-menos-ok" data-sku="${esc(l.sku)}">Listo</button></div>`
        :`<div class="pk-opc" role="group" aria-label="Estado de ${esc(l.desc)}">${seg('pk-marca','✓','Tengo',m,l.sku,'s-ok')}${seg('pk-falta','−','Menos',false,l.sku,'s-me')}${seg('pk-pend','⏳','Otro día',pe,l.sku,'s-pe')}${seg('pk-nohay','✕','No hay',no,l.sku,'s-no')}</div>`}
      </li>`; }).join(''):`<li class="pk-vacio">✓ Todo resuelto. Nada por revisar.</li>`}</ul>
    <div class="pk-pie"><div><span class="xs muted">A separar</span><b class="tnum">${uds.toLocaleString('es-CL')} <small>de ${udsT.toLocaleString('es-CL')} un</small></b></div><button type="button" class="btn sm" data-a="pk-imprimir">🖨 Imprimir lista</button></div>
    ${nNo>0?`<button type="button" class="btn sm block" data-a="pk-quitar">Quitar ${plural(nNo,'producto que no está','productos que no están')} (van a Venta perdida)</button>`:''}</section>`;
}
function irPaso(n){ try{ history.replaceState({rpPaso:carro.paso}, ''); history.pushState({rpPaso:n}, ''); }catch(e){} carro.paso = n; render(); window.scrollTo(0,0); }
window.addEventListener('popstate', e=>{
  if (!carro || !/^#pedido/.test(location.hash) || !e.state || !e.state.rpPaso) return;
  let n = e.state.rpPaso; if (n>=2 && !carro.clienteId) n = 1; if (n>=3 && !carroConItems(carro)) n = carro.clienteId ? 2 : 1;
  if (n!==carro.paso){ carro.paso = n; render(); window.scrollTo(0,0); }
});
function editorPrecio(p, pcl, it){
  const c = cli(carro.clienteId), cur = pcl.precio;
  return `<div class="pe-box" role="group" aria-label="Cambiar precio de ${esc(p.desc)}">
    <div class="row between"><b>Precio por unidad</b><span class="xs muted">Lista ${clp(p.precio)} c/u${ofertaActiva(p)?' · oferta '+clp(p.oferta):''}${precioEsp(c,p.sku)?' · especial del cliente '+clp(precioEsp(c,p.sku)):''}</span></div>
    <div class="row" style="gap:10px;align-items:center"><input class="input num" id="pp-in" data-pp="${esc(p.sku)}" inputmode="numeric" value="${cur}" aria-label="Precio por unidad ${lblIva()}" style="max-width:150px;text-align:right"><span id="pp-pct" class="small">${ppTexto(p, cur)}</span></div>
    ${p.disp>1?`<p class="xs muted" id="pp-disp">Display ×${p.disp} = <b class="tnum">${clp(cur*p.disp)}</b></p>`:''}
    ${esAdmin()&&c?`<label class="small" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="pp-cli" style="flex:none;width:20px;height:20px;margin-top:1px;accent-color:var(--accent)"><span>Guardar como precio especial de <b>${esc(c.nombre)}</b>. Se usará en sus próximos pedidos y se ajustan sus pedidos de hoy.</span></label>`:''}
    <div class="row" style="justify-content:flex-end">${pcl.tipo==='manual'?`<button class="btn sm ghost" type="button" data-a="pp-quitar" data-sku="${esc(p.sku)}">Volver al precio normal</button>`:''}<button class="btn sm" type="button" data-a="pp-cerrar">Cancelar</button><button class="btn sm primary" type="button" data-a="pp-ok" data-sku="${esc(p.sku)}">Aplicar</button></div>
  </div>`;
}
const ppTexto = (p, n) => !(n>0) ? '<span class="muted">Escribe un precio</span>' : n===p.precio ? '<span class="muted">Igual a lista</span>' : n<p.precio ? `<span class="pill ok">−${pctTxt(pctDesc(p.precio,n))} bajo lista</span>` : `<span class="pill warn">+${pctTxt(Math.round((n/p.precio-1)*1000)/10)} sobre lista</span>`;
/* 2.147: al editar un pedido se conservan los precios con que se hizo (para que un pedido antiguo no cambie solo).
   Si después se corrigió el precio (Productos y precios, lista nueva, precio especial del cliente), Rumbo lo avisa
   y deja usar el precio de hoy con un toque, por producto o todos. */
function precioHoy(p){
  const s = carro.precios && carro.precios[p.sku], m = carro.manual && carro.manual[p.sku];
  if (s) delete carro.precios[p.sku]; if (m) delete carro.manual[p.sku];
  let r; try { r = precioLinea(p); } finally { if (s) carro.precios[p.sku] = s; if (m) carro.manual[p.sku] = m; }
  return r;
}
function preciosDesfasados(){
  if (!carro || !carro.editId || !carro.precios) return [];
  return Object.entries(carro.items||{}).filter(([,i])=>i.cant>0).map(([sku])=>{
    const p = prod(sku), o = carro.precios[sku];
    if (!p || !o || o.manual || (carro.manual||{})[sku]) return null;
    const h = precioHoy(p); return h.precio!==o.precio ? { sku, desc:p.desc, antes:o.precio, hoy:h.precio, tipo:h.tipo } : null;
  }).filter(Boolean);
}
const TIPO_HOY = { lista:'lista', oferta:'oferta', especial:'precio especial', volumen:'precio por volumen' };
function avisoPreciosHoy(){
  const L = preciosDesfasados(); if (!L.length) return '';
  return `<div class="pr-hoy" role="status"><b>⚠️ ${L.length===1?'1 producto tiene otro precio hoy':L.length+' productos tienen otro precio hoy'}</b>
    <span class="xs">Este pedido conserva el precio con que se hizo. Si corregiste el precio (por ejemplo, en Productos y precios), actualízalo aquí.</span>
    <ul>${L.map(x=>`<li><span class="ph-d">${esc(x.desc)}</span><span class="ph-p"><s>${clp(x.antes)}</s> → <b>${clp(x.hoy)}</b> <small>${esc(TIPO_HOY[x.tipo]||'hoy')}</small></span><button class="btn sm" type="button" data-a="ped-precio-hoy" data-sku="${esc(x.sku)}">Usar ${clp(x.hoy)}</button></li>`).join('')}</ul>
    ${L.length>1?`<button class="btn sm primary" type="button" data-a="ped-precios-hoy">Usar los precios de hoy en los ${L.length}</button>`:''}</div>`;
}
function carroItems(){
  return Object.entries(carro.items).filter(([,i])=>i.cant>0).map(([sku,i])=>{
    const p = prod(sku), o = carro.precios && carro.precios[sku];
    if (!p && !o) return null;
    const base = p ? {desc:p.desc, disp:p.disp, lista:p.precio} : {desc:o.desc, disp:o.disp, lista:o.precioLista||o.precio};
    const pl = p ? precioLinea(p) : {precio:o.precio, tipo:o.manual?'manual':o.especial?'especial':'lista'};
    return Object.assign({sku, desc:base.desc, cant:i.cant, modo:i.modo, disp:base.disp, precio:pl.precio},
      pl.precio<base.lista ? {precioLista:base.lista} : {}, p && p.promo ? {promo:{n:p.promo.n, m:p.promo.m}} : {}, pl.tipo==='especial'?{especial:true}:{}, pl.tipo==='volumen'?{volumen:true}:{}, pl.tipo==='manual'?{manual:true, precioOriginal:base.lista}:{});
  }).filter(Boolean);
}

function vPedido(){
  if (!carro) carroNuevo();
  const u = yo(); if (!u) return sinVendedor();
  const pe = pedEdit();
  if (!pe && !jornadaAbierta()) return `<h1>Nuevo pedido</h1>${ckBloquea()?`<div class="alerta" role="alert"><b>Ruta bloqueada</b><span>${esc(msgCk())}</span><a class="btn primary" href="#checklist" style="align-self:flex-start">Hacer Check List Flota</a></div>`:`<div class="card"><div class="empty"><h3>La ruta está cerrada</h3><p>Abre la jornada para empezar a tomar pedidos.</p><a class="btn primary" href="#jornada">Abrir jornada</a></div></div>`}`;
  if (!DB.productos.length) return `<div class="card"><div class="empty"><h3>No hay productos cargados</h3><p>Carga tu lista de productos y precios desde Excel para tomar pedidos.</p><a class="btn primary" href="#productos">Cargar productos</a></div></div>`;
  const bannerEd = pe ? `<div class="notice edit row between" role="status"><span><b>Editando ${esc(nroDoc(pe))}</b> · ${esc(cli(pe.clienteId)?.nombre||'')} · original ${clp(pe.total)}</span><button class="btn sm" type="button" data-a="ped-edit-cancelar">Cancelar edición</button></div>` : '';
  const pasos = ['Cliente','Productos','Cerrar'].map((t,i)=>{const n=i+1;
  return `<div class="step ${carro.paso===n?'on':carro.paso>n?'done':''}"><i>${carro.paso>n?'✓':n}</i>${t}</div>`;}).join('<span class="muted" aria-hidden="true">›</span>');
  let cuerpo = '';
  if (carro.paso===1){
    const vis = visitasHoy();
    const deHoy = clientesHoy(u.ruta);
    const resto = DB.clientes.filter(c=>!deHoy.includes(c));
    const item = c => { const d = deudaInfo(c.id);
      const ini = String(c.nombre||'?').replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase() || '?';
      const est = d ? (d.nVenc?'venc':'debe') : (vis[c.id]?'ok':'pend');
      return `<button type="button" class="pd-cli est-${est}" data-a="elegir-cliente" data-id="${esc(c.id)}" data-q="${esc(norm([c.nombre,c.codigo,c.rut,c.dir,c.comuna,c.fono,c.ruta].join(' ')))}">
        <span class="av" aria-hidden="true">${esc(ini)}</span><span class="pd-cli-t"><b>${esc(c.nombre)}</b><span>${[c.dir?esc(c.dir):'', c.comuna?esc(c.comuna):''].filter(Boolean).join(', ')}</span><span>${[c.codigo?'Cód. '+esc(c.codigo):'', textoCond(c)].filter(Boolean).join(' · ')}</span></span>
        <span class="pd-cli-r">${d?`<span class="tag ${d.nVenc?'venc':''}">${d.nVenc?'Vencida':'Debe'} <b class="tnum">${clp(d.total)}</b></span>`:''}${vis[c.id]?'<span class="tag ok">Visitado</span>':''}<span class="chev" aria-hidden="true">›</span></span>
      </button>`; };
    const bor = Object.entries(BORR).filter(([k,c])=>carroConItems(c)&&cli(k)&&!pe);
    cuerpo = `<section class="pd-sec" aria-labelledby="pd-t1">${DB.clientes.length>5?`<div class="cl-search pd-cli-q"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><label class="sr" for="pd-q-cli">Buscar cliente</label><input id="pd-q-cli" type="search" autocomplete="off" enterkeyhint="search" placeholder="Buscar cliente: nombre, código, RUT o dirección"></div><p class="small muted" id="pd-q-res" hidden></p>`:''}${bor.length?`<div class="pd-grupo"><p class="eyebrow">Pedidos a medias · ${bor.length}</p>${bor.map(([k,c])=>`<button type="button" class="pd-cli" data-a="retomar-ped" data-id="${esc(k)}"><span class="pd-cli-t"><b>${esc(cli(k).nombre)}</b><span>${plural(Object.values(c.items).filter(i=>i.cant>0).length,'producto')} sin confirmar</span></span><span class="pd-cli-r"><span class="tag ok">Continuar</span><span class="chev" aria-hidden="true">›</span></span></button>`).join('')}</div>`:''}<h2 id="pd-t1">¿A qué cliente le vendes?</h2>
      ${DB.clientes.length?`${deHoy.length?`<div class="pd-grupo"><p class="eyebrow">Clientes de hoy · ${DIAS[hoyDia()]}</p>${deHoy.map(item).join('')}</div>`:''}${resto.length?`<details class="pd-grupo" ${deHoy.length?'':'open'}><summary class="eyebrow">Otros clientes · ${resto.length}</summary>${resto.map(item).join('')}</details>`:''}`:'<div class="empty"><h3>No hay clientes</h3><p>Cárgalos para empezar a vender.</p><a class="btn sm" href="#clientes">Cargar clientes</a></div>'}
    </section>`;
  }
  if (carro.paso===2){
    const hayLista = !!listaPedidoHtml();
    const its = carroItems(); const t = totales(its);
    const cc = cli(carro.clienteId) || {};
    const catPanel = carro.editId ? '' : `<div class="pd-catp" ${carro.catOpen?'':'hidden'}><div class="field"><label for="cat-pegar">¿Te llegó un pedido del catálogo? Pega el mensaje de WhatsApp completo</label><textarea class="input" id="cat-pegar" rows="3" placeholder="*NUEVO PEDIDO · CATÁLOGO* … #RA:…"></textarea></div><div class="row"><button class="btn sm primary" type="button" data-a="cat-importar">Cargar productos</button><button class="btn sm" type="button" data-a="qr-escanear">${QR_ICO}Escanear QR del pedido</button>${carroConItems(carro)?`<button class="btn sm ghost" type="button" data-a="ped-qr">${QR_ICO}Pasar este pedido por QR</button>`:''}</div></div>`;
    cuerpo = `${carro.editId?'':bannerPteCliente(carro.clienteId)+bannerEncargo(carro.clienteId)}<section class="pd-sec" aria-labelledby="pd-t2"><div class="pd-top">
      <div class="pd-cli-bar"><button class="icon-btn" type="button" data-a="paso-atras" aria-label="Atrás a clientes"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><div class="pd-cli-n"><h2 id="pd-t2">${esc(cc.nombre||'')}</h2><span class="xs muted">${[cc.codigo?'Cód. '+esc(cc.codigo):'', textoCond(cc), cc.comuna?esc(cc.comuna):''].filter(Boolean).join(' · ')}</span></div><button class="btn sm ghost" type="button" data-a="paso" data-n="1">Cambiar</button></div>
      ${esAdmin() && !Object.keys(FP).length && DB.fotosAviso!==false && DB.verFotos!==false ?`<div class="notice small row between" role="status" style="gap:10px"><span>Aún no hay fotos de productos. ${esAdmin()?'Cárgalas en <a href="#productos"><b>Productos → Fotos de productos</b></a>.':'Pídele al administrador que las cargue.'}</span><button class="btn sm ghost" type="button" data-a="fp-aviso-ok">Ocultar</button></div>`:''}
      ${(()=>{ const nP = enPedidoSkus().length; if (!nP && !carro.editId) { carro.soloPed = false; return chipsCat('ped', carro.cat||'', carro.fam||''); }
        return `<div class="seg pd-vista" role="group" aria-label="Qué productos ver"><button type="button" data-a="ped-vista" data-k="ped" aria-pressed="${!!carro.soloPed}">${carro.editId?'En el pedido':'En el carro'} <b class="tnum">${nP}</b></button><button type="button" data-a="ped-vista" data-k="todos" aria-pressed="${!carro.soloPed}">Todos los productos</button></div>${carro.soloPed?'':chipsCat('ped', carro.cat||'', carro.fam||'')}`; })()}
      <div class="pd-srow"><div class="cl-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><label class="sr" for="buscar">Buscar producto</label><input id="buscar" type="search" value="${esc(carro.q)}" autocomplete="off" placeholder="Buscar por SKU, nombre o código de barras"></div><button class="icon-btn" type="button" data-a="scan" data-d="pedido" aria-label="Escanear código de barras" title="Escanear código de barras"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6v12M6.5 6v12M10 6v12M13 6v12M17 6v12M21 6v12"/></svg></button>${carro.editId?'':`<button class="icon-btn pd-catb" type="button" data-a="cat-toggle" aria-expanded="${!!carro.catOpen}" aria-label="Pegar pedido del catálogo" title="Pegar pedido del catálogo"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/></svg></button>`}</div></div>${catPanel}${origenBanner()}${vencBannerPedido()}${eanPend?`<p class="notice small" role="status">El código <b>${esc(eanPend)}</b> no está asignado. Busca el producto y toca «Asignar código». <button class="btn sm ghost" type="button" data-a="ean-cancel">Cancelar</button></p>`:''}${alertaDeuda(carro.clienteId)}${sugerenciaPedido()}
      ${avisoPreciosHoy()}
      <div id="lista-prod" class="pd-lista">${listaPedidoHtml()||`<div class="empty"><h3>Sin resultados para «${esc(carro.q)}»</h3><p>Prueba con el SKU o parte del nombre.</p></div>`}</div>
    </section>
    <div class="sticky-cart${its.length?'':' vacio'}"><button class="cartbar" type="button" data-a="paso" data-n="3" ${its.length?'':'disabled'}><span><b>${clp(t.total)}</b><span class="xs">${plural(its.length,'producto')} · neto ${clp(t.neto)}</span></span><span style="font-weight:600">Cerrar pedido →</span></button></div>`;
  }
  if (carro.paso===3){
    const its = carroItems(); const t = totales(its); const c = cli(carro.clienteId);
    const dd = deudaInfo(carro.clienteId);
    const pickOn = !carro.editId && !carro.encargo, pf = pickOn ? pickFaltan(its) : 0;
    cuerpo = `${alertaDeuda(carro.clienteId)}${avisoPreciosHoy()}<div class="grid-2">
    ${pickOn ? pickingHtml(its) : `<section class="card"><div class="row between" style="align-items:center"><div><h2 style="margin:0">Picking</h2><p class="xs muted" style="margin:2px 0 0">Orden para separar los productos de este pedido.</p></div><button type="button" class="btn sm" data-a="pk-imprimir">🖨 Imprimir picking</button></div></section>`}
    <div class="card"><div class="row between"><h2>Detalle</h2><button class="btn sm ghost" type="button" data-a="paso" data-n="2">Editar productos</button></div>
      ${its.map(l=>`<div class="total-line"><span>${l.cant} × ${esc(l.desc)} <span class="muted xs">(SKU ${esc(l.sku)} · ${l.modo==='display'?envTit(prod(l.sku)).toLowerCase()+' x'+l.disp+' · '+clp(l.precio)+' c/u':'unidad · '+clp(l.precio)+' c/u'})</span></span><span class="num">${clp(lineaSubtotal(l))}</span></div>`).join('')}
      <hr style="border:0;border-top:1px solid var(--line);margin:0;width:100%">
      <div class="total-line muted"><span>Neto</span><span class="num">${clp(t.neto)}</span></div>
      <div class="total-line muted"><span>IVA 19%</span><span class="num">${clp(t.iva)}</span></div>
      <div class="total-line" style="align-items:baseline"><b>Total</b><span class="total-big">${clp(t.total)}</span></div>
    </div>
    <div class="card"><h2>${carro.encargo?'Encargo':'Pago y documento'}</h2>${encBannerEntrega()}
      ${carro.encargo?'':`${formPago(carro, t.total, 'p', true)}
      ${carro.pago==='credito'&&dd&&dd.nVenc?`<p class="notice">Ojo: estás dando más crédito a un cliente con ${clp(dd.vencido)} vencido.</p>`:''}
      ${carro.pago==='credito'&&c&&!c.credito?'<p class="notice">Este cliente está como contado. El pedido quedará igual como deuda.</p>':''}
      <div class="field"><span class="lbl">Documento</span><div class="seg">${[['factura','Factura'],['boleta','Boleta'],['pendiente','Pendiente de facturar']].map(([k,tx])=>`<button type="button" data-a="doc" data-k="${k}" aria-pressed="${carro.doc===k}">${tx}</button>`).join('')}</div>
        ${carro.doc==='pendiente'?'<span class="xs muted">Se imprime como <b>nota de venta</b>. Cuando emitas la factura o boleta, regístrala en Documentos con su número (folio).</span>':''}</div>`}
      ${carro.editId?'':`<div class="field"><span class="lbl">¿Dónde tomas el pedido?</span><div class="seg">${[['','📍 En el local'],['1','📱 WhatsApp o teléfono']].map(([k,tx])=>`<button type="button" data-a="ped-dist" data-k="${k}" aria-pressed="${!!carro.distancia===!!k}">${tx}</button>`).join('')}</div>
        <span class="xs muted">${carro.distancia?'No se usa el GPS: no se guarda la ubicación del cliente ni se marca un punto en tu recorrido.':'Si el cliente aún no tiene ubicación, se guarda donde estás ahora (una sola vez).'}</span></div>
      ${carro.distancia?encSelHtml():''}${carro.distancia&&!carro.encargo?`<div class="field"><label for="p-fventa">Fecha de la venta</label><div class="seg">${[[hoy(),'Hoy'],[fechaLocal(new Date(Date.now()-DIA_MS)),'Ayer']].map(([k,tx])=>`<button type="button" data-a="ped-fv" data-k="${k}" aria-pressed="${(carro.fVenta||hoy())===k}">${tx}</button>`).join('')}</div>
        <input class="input" id="p-fventa" type="date" max="${hoy()}" min="${fechaLocal(new Date(Date.now()-30*DIA_MS))}" value="${esc(carro.fVenta||hoy())}" style="margin-top:6px">
        <span class="xs muted">${(carro.fVenta||hoy())!==hoy()?'La venta queda el <b>'+esc(new Date(carro.fVenta+'T12:00').toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'short'}))+'</b>: el cliente aparece con venta ese día y en las ventas de ese día. El stock se descuenta hoy.':'Si el cliente compró otro día (por ejemplo el lunes), elige esa fecha.'}</span></div>`:''}`}
      ${carro.encargo?encCamposHtml(c):`<div class="field"><span class="lbl">Entrega</span><div class="seg">${[['entregado','Entregado'],['pendiente','Pendiente de entrega']].map(([k,tx])=>`<button type="button" data-a="entrega-sel" data-k="${k}" aria-pressed="${(carro.entrega||'entregado')===k}">${tx}</button>`).join('')}</div>
        <span class="xs muted">${carro.entrega==='pendiente'?'Quedará marcado como pendiente en el mensaje y en el PDF hasta que lo marques como entregado.':'El cliente recibe los productos ahora.'}</span></div>
      ${carro.entrega==='pendiente'?`<div class="field"><label for="p-entrega-f">Fecha comprometida de entrega (opcional)</label><input class="input" id="p-entrega-f" type="date" min="${hoy()}" value="${esc(carro.entregaFecha||'')}"></div>`:''}`}
      ${carro.encargo?encBotonHtml():`${pf&&pf<its.length?`<p class="notice small" role="status">${plural(pf,'producto sin marcar','productos sin marcar')}: no se venderán, se quitan del pedido al confirmar.</p>`:pf?`<p class="notice small" role="status">Marca los productos que tienes físicamente para poder confirmar.</p>`:''}<button class="btn primary block" type="button" data-a="confirmar-pedido" ${pf===its.length&&its.length?'aria-disabled="true"':''}>${carro.editId?'Guardar cambios':'Confirmar pedido'}</button>`}
    </div></div>`;
  }
  if (carro.paso===2){ movTotDesde = totales(carroItems()).total; return bannerEd+cuerpo; }
  return `${carro.paso>1?`<div><button class="btn sm" type="button" data-a="paso-atras">← Atrás${carro.paso===3?' a productos':' a clientes'}</button></div>`:''}<header class="cl-head"><div><p class="eyebrow">Ruta ${esc(u.ruta||'')}</p><h1>${pe?'Editar pedido':'Nuevo pedido'}</h1></div><nav class="steps" aria-label="Pasos del pedido">${pasos}</nav></header>${bannerEd}${cuerpo}`;
}
const ventaDe = p => p && (p.venta==='unidad'||p.venta==='envase') ? p.venta : 'ambos';
/* Cómo viene y cómo se vende cada producto (editable a mano; las correcciones automáticas no lo pisan) */
const ENV_OPS = [['display','Display'],['caja','Caja'],['tira','Tira']];
const VENTA_OPS = [['ambos','Envase y unid.'],['envase','Solo envase'],['unidad','Solo unidad']];
const selEnv = (id, p, attr) => `<select class="input" ${id?`id="${id}"`:''} ${attr||''} aria-label="Viene en">${ENV_OPS.map(([k,t])=>`<option value="${k}" ${envDe(p)===k?'selected':''}>${t}</option>`).join('')}</select>`;
const selVenta = (id, p, attr) => `<select class="input" ${id?`id="${id}"`:''} ${attr||''} aria-label="Se vende">${VENTA_OPS.map(([k,t])=>`<option value="${k}" ${ventaDe(p)===k?'selected':''}>${t}</option>`).join('')}</select>`;
function setComoViene(p, env, venta, disp){
  if (!p) return;
  if (env && ENV_OPS.some(([k])=>k===env)) p.env = env;
  if (venta && VENTA_OPS.some(([k])=>k===venta)) p.venta = venta;
  if (disp>=1) p.disp = disp;
  p.envManual = true; p.cajaOk = true; p.editado = new Date().toISOString();
}
const modoIni = p => ventaDe(p)==='unidad' ? 'unidad' : 'display';
function filaProd(p){
  const vd = ventaDe(p); const it = carro.items[p.sku] || {cant:0, modo:modoIni(p)};
  if (vd==='unidad') it.modo = 'unidad'; else if (vd==='envase') it.modo = 'display';
  const pcl = precioLinea(p), pv = pcl.precio, of = pcl.tipo==='oferta', esp = pcl.tipo==='especial', man = pcl.tipo==='manual';
  const precioMostrado = it.modo==='display' ? p.disp*pv : pv;
  const st = stkVenta(p.sku), libre = st.fisico - unidadesItem(it.cant, it.modo, p.disp);
  const sinFis = stockEstricto() && st.fisico < unidadesItem(1, it.modo, p.disp);
  const env1 = unidadesItem(1, 'display', p.disp), stE = st.fisico<=0 ? 'cero' : st.fisico < Math.max(2*env1, 6) ? 'bajo' : 'ok';
  const IC = {ok:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3.3 7.5 8.7 5 8.7-5"/></svg>', bajo:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></svg>', cero:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>', tr:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>'};
  const lineaStock = `<div class="stk2"><span class="sk sk-${stE}">${IC[stE]}${stE==='cero'?'Sin stock':(stE==='bajo'?'Quedan ':'Stock ')+'<b class="tnum">'+stockDU(st.fisico,p.disp,envDe(p))+'</b>'}</span>${st.transito?`<span class="sk sk-tr">${IC.tr}En camino <b class="tnum">${stockDU(st.transito,p.disp,envDe(p))}</b></span>`:''}</div>`;
  const cf = verFotos(), vol = pcl.tipo==='volumen';
  const vpHtml = carro.clienteId && !carro.editId && libre < unidadesItem(1, it.modo, p.disp) ? (()=>{ const x = perdidaHoy(carro.clienteId, p.sku);
    return `<div class="vp-row"><button type="button" class="btn sm ghost" data-a="vp-anotar" data-sku="${esc(p.sku)}" data-m="${it.modo}" title="El cliente lo quería y no tienes stock">${x?'✓ Venta perdida · '+stockDU(x.uds,p.disp,envDe(p)):'Lo pidió (sin stock)'}</button>${x?`<button type="button" class="btn sm ghost" data-a="vp-quitar" data-sku="${esc(p.sku)}" aria-label="Quitar venta perdida de ${esc(p.desc)}">Quitar</button>`:''}</div>`; })() : '';
  const eanHtml = eanPend ? `<div class="vp-row"><button type="button" class="btn sm" data-a="ean-asignar" data-sku="${esc(p.sku)}">Asignar código ${esc(eanPend)}</button></div>` : '';
  return `<div class="prod ${sinFis?'sin-stock':''}${it.cant>0?' en-carro':''}${esNuevo(p)?' es-nuevo':''}${cf?' cf':''}${st.fisico<=0?' agotado':''}" data-sku="${esc(p.sku)}">${cf?`<div class="pd-fw">${fotoHtml(p.sku,84)}${st.fisico<=0?`<span class="pd-cinta">${st.transito?'En camino':'Sin stock'}</span>`:''}${it.cant>0?`<span class="pd-qb tnum">${it.cant}</span>`:''}</div>`:''}
    <div class="pd-info" style="min-width:0;flex:1 1 200px"><b class="pd-desc">${esc(p.desc)}${nuevoTag(p)}${promoTag(p)}</b>${(()=>{ const o = carro.editId && carro.orig && carro.orig[p.sku]; if (!o && carro.editId && it.cant>0) return '<span class="tag ok xs pd-cambio">Nuevo en el pedido</span>'; if (!o) return ''; const un = l=>unidadesItem(l.cant,l.modo,p.disp); if (un(o)===un(it)) return ''; return `<span class="tag ${it.cant?'debe':'venc'} xs pd-cambio">${it.cant?'Antes':'Se quita · antes'}: ${o.cant} ${o.modo==='display'?envTit(p).toLowerCase()+(o.cant===1?'':'s'):(o.cant===1?'unidad':'unidades')}</span>`; })()}<div class="xs muted tnum">SKU ${esc(p.sku)} · ${envTit(p)} ×${p.disp} · ${(of||esp||man||vol)&&pv!==p.precio?`<s>${clp(p.precio)}</s> `:''}${clp(pv)} c/u ${lblIva()}</div>${man?`<span class="tag man">Precio de este pedido${pv<p.precio?' −'+pctTxt(pctDesc(p.precio,pv)):pv>p.precio?' +'+pctTxt(Math.round((pv/p.precio-1)*1000)/10):''}</span>`:''}${esp?`<span class="tag esp">Precio especial${pv<p.precio?' −'+pctTxt(pctDesc(p.precio,pv)):''}</span>`:''}${vol?`<span class="tag oferta">Precio por volumen −${pctTxt(pctDesc(p.precio,pv))}</span>`:''}${of?`<span class="tag oferta">Oferta −${pctTxt(pctDesc(p.precio,p.oferta))}${p.ofertaHasta?' · hasta '+fechaDMA(p.ofertaHasta).slice(0,5):''}</span>`:''}${lineaStock}${(()=>{ const v = vencSku(p.sku); return v?`<span class="tag fuera">${vencDias(v.fecha)<0?'Vencido':'Véndelo primero · '+txtVence(v.fecha)}</span>`:''; })()}</div>
    <div class="row" style="gap:10px">
      <div class="seg" role="group" aria-label="Vender por"> ${vd!=='ambos'?`<span class="pill neutral">Solo ${vd==='unidad'?'unidades':envPl(p)}</span>`:['display','unidad'].map(m=>`<button type="button" data-a="modo" data-sku="${esc(p.sku)}" data-m="${m}" aria-pressed="${it.modo===m}">${m==='display'?'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 8-9-5-9 5v8l9 5 9-5z"/><path d="m3.3 7.5 8.7 5 8.7-5M12 22.5v-10"/></svg>':'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M7 8h10"/></svg>'}${m==='display'?envTit(p):'Unidad'}</button>`).join('')}</div>
      ${puedePrecio()?`<button type="button" class="pd-pr num" data-a="pd-precio" data-sku="${esc(p.sku)}" aria-expanded="${pdPrecio===p.sku}" aria-label="Cambiar precio de ${esc(p.desc)}: ${clp(precioMostrado)}">${clp(precioMostrado)}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>`:`<span class="num" style="min-width:76px;text-align:right;font-weight:600">${clp(precioMostrado)}</span>`}
      <div class="stepper"><button type="button" data-a="menos" data-sku="${esc(p.sku)}" aria-label="Quitar uno de ${esc(p.desc)}">−</button><input class="qty" type="number" inputmode="numeric" min="0" step="1" data-qty="${esc(p.sku)}" value="${it.cant}" aria-label="Cantidad de ${esc(p.desc)} en ${it.modo==='display'?(envDe(p)==='caja'?'cajas':'displays'):'unidades'}"><button type="button" class="plus" data-a="mas" data-sku="${esc(p.sku)}" ${stockEstricto()&&libre<unidadesItem(1,it.modo,p.disp)?'aria-disabled="true"':''} aria-label="Agregar uno de ${esc(p.desc)}">+</button></div>
    </div>${vpHtml}${eanHtml}${pdPrecio===p.sku?editorPrecio(p, pcl, it):''}</div>`;
}

