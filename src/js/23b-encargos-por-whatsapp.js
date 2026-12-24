/* ================= 2.169: Encargos por WhatsApp =================
   Caso: el cliente pide por WhatsApp un martes y su día de ruta es el jueves. Se anota como ENCARGO.
   Un encargo NO es venta: no descuenta stock, no suma a ventas, metas, bono ni deuda, y no marca visita.
   Alarma: el día que toca (día de visita del cliente o fecha acordada) aparece en Inicio, en la
   tarjeta «Siguiente visita», en Clientes del día y al abrir un pedido para ese cliente.
   «Entregar y facturar»: carga el encargo en Nuevo pedido (picking, stock, pago y factura o boleta).
   Recién al confirmar queda la venta, con fecha de ese día.
   DB.encargos = [{id, nro, creado, vendedorId, clienteId, items, neto, iva, total, para:'AAAA-MM-DD',
     nota, estado:'pendiente'|'entregado'|'anulado', pedidoId, cierre:{fecha, por, motivo}}] */
const encargos = () => (DB.encargos ||= []);
const encNro = e => 'E-'+String(e.nro||0).padStart(4,'0');
const encVisible = e => esAdmin() || e.vendedorId===DB.actual || (yo()?.ruta && cli(e.clienteId)?.ruta===yo().ruta);
const encPend = () => encargos().filter(e=>e.estado==='pendiente' && encVisible(e));
const encDeCliente = cid => encPend().filter(e=>e.clienteId===cid);
/* Próximo día de visita del cliente desde una fecha (incluida). Sin días de visita: '' */
function proxVisita(c, desde){
  if (!c || !(c.dias||[]).length) return '';
  const d0 = new Date((desde||hoy())+'T12:00:00');
  for (let i = 0; i < 14; i++){ const x = new Date(d0.getTime()+i*DIA_MS); if (c.dias.includes(x.getDay()||7)) return fechaLocal(x); }
  return '';
}
/* Por defecto: hoy si es su día y aún no se visita; si no, su próximo día de ruta */
function encParaDef(c){
  if (!c) return '';
  const vis = visitasHoy()[c.id];
  return proxVisita(c, vis ? fechaLocal(new Date(Date.now()+DIA_MS)) : hoy()) || '';
}
/* Toca hoy: su día de ruta es hoy, o la fecha acordada ya llegó */
const encToca = e => { const c = cli(e.clienteId); return (e.para && e.para<=hoy()) || !!(c && (c.dias||[]).includes(hoyDia())); };
const encAtrasado = e => !!e.para && e.para < hoy();
const encDiaTx = f => f ? (f===hoy() ? 'hoy' : new Date(f+'T12:00').toLocaleDateString('es-CL',{weekday:'long', day:'2-digit', month:'2-digit'})) : 'sin fecha';
const encUds = e => e.items.reduce((a,l)=>a+unidadesItem(l.cant,l.modo,l.disp),0);

function encTextoCliente(e){
  const c = cli(e.clienteId) || {}, v = vend(e.vendedorId) || {}, emp = DB.empresa || {};
  const saludo = c.contacto ? c.contacto.split(' ')[0] : (c.nombre||'');
  const L = [];
  if (emp.razon) L.push('*'+String(emp.razon).toUpperCase()+'*', '');
  L.push('📝 *PEDIDO RECIBIDO · '+encNro(e)+'*', '', 'Hola '+saludo+', recibimos tu pedido por WhatsApp. Queda así:', '');
  e.items.forEach((l,i)=>{ const xp = preciosLinea(l); L.push((i+1)+'. *'+l.desc+'*', '    '+(xp ? l.cant+' '+envNom(l,l.cant)+' x'+xp.disp+' · '+clp(xp.pDisp)+' c/'+envNom(l,1)+' ('+clpU(xp.pUnit)+' c/u)' : unidadesItem(l.cant,l.modo,l.disp).toLocaleString('es-CL')+' un × '+clp(l.precio))+' = *'+clp(lineaSubtotal(l))+'*'); });
  L.push('', '━━━━━━━━━━━━━━━━━━━━', '*Total estimado: '+clp(e.total)+'* _(IVA incluido)_', '━━━━━━━━━━━━━━━━━━━━', '');
  L.push('🚚 *Entrega:* '+(e.para ? encDiaTx(e.para) : 'en tu próxima visita')+(dirCli(c)?'\n📍 '+dirCli(c):''));
  L.push('🧾 La factura o boleta se emite al momento de la entrega.');
  if (e.nota) L.push('📌 '+e.nota);
  L.push('', 'Si quieres agregar o cambiar algo, responde este mensaje antes del día de entrega.', '');
  const firma = [v.nombre, v.ruta?'Ruta '+v.ruta:'', v.fono||''].filter(Boolean).join(' · '); if (firma) L.push('— '+firma);
  return L.join('\n');
}
const encUrlWa = e => { const c = cli(e.clienteId) || {}; const f = c.fono && esCelular(c.fono) ? fonoDig(c.fono) : ''; return 'https://wa.me/'+f+'?text='+encodeURIComponent(encTextoCliente(e)); };

/* ---------- pantalla Nuevo pedido (paso 3) ---------- */
function encSelHtml(){
  if (carro.editId || carro.encargoId) return '';
  return `<div class="field"><span class="lbl">¿Cuándo se entrega?</span><div class="seg">${[['','Ahora · venta hoy'],['1','📦 En su día de ruta']].map(([k,tx])=>`<button type="button" data-a="enc-modo" data-k="${k}" aria-pressed="${!!carro.encargo===!!k}">${tx}</button>`).join('')}</div>
    <span class="xs muted">${carro.encargo?'Queda como <b>encargo</b>: no es venta todavía. Te aviso el día que toca y lo facturas al entregarlo.':'Se vende ahora: descuenta stock y cuenta como venta de hoy.'}</span></div>`;
}
function encCamposHtml(c){
  if (carro.encPara==null) carro.encPara = encParaDef(c);
  const dias = (c?.dias||[]).map(d=>DIAS[d]).join(', ');
  return `<div class="field"><label for="enc-para">Entregar el</label><input class="input" id="enc-para" type="date" min="${hoy()}" value="${esc(carro.encPara||'')}">
      <span class="xs muted">${dias?'Días de visita: '+esc(dias)+'.':'Este cliente no tiene día de visita: elige la fecha.'} Ese día suena la alarma.</span></div>
    <div class="field"><label for="enc-nota">Nota (opcional)</label><input class="input" id="enc-nota" maxlength="140" value="${esc(carro.encNota||'')}" placeholder="Ej: dejar en bodega, pagar con transferencia"></div>
    <div class="notice small" role="status">El pago y la factura o boleta se registran <b>al entregar</b>. Hasta entonces no descuenta stock ni suma a tus ventas.</div>`;
}
const encBotonHtml = () => `<button class="btn primary block" type="button" data-a="confirmar-pedido">📦 Guardar encargo</button>`;
function encBannerEntrega(){
  if (!carro.encargoId) return '';
  const e = encargos().find(x=>x.id===carro.encargoId); if (!e) return '';
  return `<div class="notice info small" role="status"><b>Entregando el encargo ${esc(encNro(e))}</b> (pedido ${fechaCorta(e.creado)} por WhatsApp). Al confirmar queda la venta de hoy.${carro.doc==='pendiente'?' <b>Ojo:</b> elige Factura o Boleta para facturarlo ahora.':''}</div>`;
}

/* ---------- guardar / cerrar ---------- */
function encGuardar(its, t){
  const c = cli(carro.clienteId); if (!c){ toast('Elige el cliente.'); return; }
  const para = $('#enc-para')?.value || carro.encPara || '';
  if (!para){ toast('Elige el día de entrega del encargo.'); $('#enc-para')?.focus(); return; }
  if (para < hoy()){ toast('La fecha de entrega no puede ser anterior a hoy.'); return; }
  DB.encSeq = (DB.encSeq||0) + 1;
  const e = {id:uid(), nro:DB.encSeq, creado:new Date().toISOString(), vendedorId:DB.actual, clienteId:c.id, items:its, neto:t.neto, iva:t.iva, total:t.total,
    para, nota:String($('#enc-nota')?.value ?? carro.encNota ?? '').trim(), estado:'pendiente'};
  if (carro.origen) e.origen = carro.origen;
  encargos().push(e); guardar(); carroNuevo(); encVer = e.id; irA('inicio'); window.scrollTo(0,0);
  toast('Encargo '+encNro(e)+' de '+c.nombre+' para '+encDiaTx(para)+' ('+clp(t.total)+'). No cuenta como venta hasta que lo entregues y factures.', 7000);
}
function encCerrarCon(eid, pid){
  const e = encargos().find(x=>x.id===eid); if (!e || e.estado!=='pendiente') return;
  e.estado = 'entregado'; e.pedidoId = pid; e.cierre = {fecha:new Date().toISOString(), por:DB.actual};
}
/* Carga el encargo en Nuevo pedido para entregarlo y facturarlo */
function encCargar(e){
  const c = cli(e.clienteId); if (!c){ toast('El cliente de este encargo ya no existe.'); return; }
  if (carro && carro.editId){ toast('Termina o cancela la edición del pedido abierto primero.'); irA('pedido'); return; }
  if (!(carro && carro.clienteId===c.id)){ if (carroConItems(carro) && carro.clienteId) BORR[carro.clienteId] = copiaBorr(carro); carro = BORR[c.id] || Object.assign(carroVacio(), {clienteId:c.id}); }
  carro.items ||= {}; carro.precios ||= {};
  e.items.forEach(l=>{ const it = carro.items[l.sku]; carro.items[l.sku] = {cant: it && it.modo===l.modo ? Math.max(it.cant, l.cant) : l.cant, modo:l.modo};
    carro.precios[l.sku] = {desc:l.desc, disp:l.disp, precio:l.precio, precioLista:l.precioLista, especial:l.especial, manual:l.manual}; });
  Object.assign(carro, {encargoId:e.id, encargo:false, distancia:false, doc: c.rut ? 'factura' : 'boleta', entrega:'entregado', entregaFecha:'', soloPed:true, q:'', paso:3});
  delete carro.fVenta; pdPrecio = null; persistirBorrador(); irA('pedido'); window.scrollTo(0,0);
  toast('Encargo '+encNro(e)+' cargado. Marca el picking, revisa el pago y confirma para facturarlo.', 6000);
}

/* ---------- alarmas ---------- */
let encVer = null, encTodos = false;
function encFila(e, conCli){
  const c = cli(e.clienteId) || {}, toca = encToca(e), tarde = encAtrasado(e);
  return `<li class="pte-it enc-it ${tarde?'tarde':toca?'listo':''}"><div class="pte-in">${conCli?`<b>${esc(c.nombre||'—')}</b>`:''}
      <span class="pte-pd"><b class="tnum">${clp(e.total)}</b> · ${plural(e.items.length,'producto')} · ${encUds(e).toLocaleString('es-CL')} un</span>
      <span class="xs muted">${esc(encNro(e))} · pedido ${fechaCorta(e.creado)} por WhatsApp${e.nota?' · '+esc(e.nota):''}</span>
      ${encVer===e.id?`<span class="xs">${e.items.map(l=>esc(l.cant+' '+(l.modo==='display'?envAb(envDe(prod(l.sku)),l.cant):'un')+' '+l.desc)).join('<br>')}</span>`:''}</div>
    <div class="pte-ac">${tarde?`<span class="pill bad">Atrasado · era ${esc(encDiaTx(e.para).replace(/^\w+ /,''))}</span>`:toca?'<span class="pill ok">Entregar hoy</span>':`<span class="pill warn">${esc(encDiaTx(e.para))}</span>`}
      <button class="btn sm ${toca?'primary':''}" type="button" data-a="enc-entregar" data-id="${esc(e.id)}">Entregar y facturar</button>
      <div class="row" style="gap:4px"><button class="btn sm ghost" type="button" data-a="enc-ver" data-id="${esc(e.id)}" aria-expanded="${encVer===e.id}">${encVer===e.id?'Ocultar':'Detalle'}</button><a class="btn sm ghost" href="${esc(encUrlWa(e))}" target="_blank" rel="noopener" title="Confirmar al cliente por WhatsApp">${typeof WA_ICO!=='undefined'?WA_ICO:''}Avisar</a><button class="btn sm ghost" type="button" data-a="enc-anular" data-id="${esc(e.id)}" aria-label="Anular encargo ${esc(encNro(e))}">✕</button></div></div></li>`;
}
function cardEncargos(){
  if (!yo()) return '';
  const L = encPend().sort((a,b)=>(a.para||'9').localeCompare(b.para||'9')); if (!L.length) return '';
  const hoyL = L.filter(encToca), prox = L.filter(e=>!encToca(e)), tarde = L.filter(encAtrasado);
  const tot = hoyL.reduce((a,e)=>a+e.total,0);
  return `<section class="card pte-card enc-card ${hoyL.length?'alarma':''}" id="encargos" aria-labelledby="enc-t"><div class="row between"><h2 id="enc-t"><span class="pte-bell" aria-hidden="true">📦</span>Encargos por WhatsApp</h2>${tarde.length?`<span class="pill bad">${tarde.length} atrasado${tarde.length>1?'s':''}</span>`:hoyL.length?`<span class="pill ok">${hoyL.length} para hoy</span>`:''}</div>
    <p class="small" style="margin:0">${hoyL.length?`Hoy toca entregar <b>${plural(hoyL.length,'encargo')}</b> por <b>${clp(tot)}</b>. Se cuentan como venta recién al facturarlos.`:`Ninguno para hoy. ${plural(prox.length,'encargo')} programado${prox.length>1?'s':''}.`}</p>
    ${hoyL.length?`<ul class="pte-ls">${hoyL.map(e=>encFila(e, true)).join('')}</ul>`:''}
    ${prox.length?`<details ${hoyL.length?'':'open'}><summary class="small"><b>Próximos · ${prox.length}</b></summary><ul class="pte-ls" style="margin-top:8px">${prox.slice(0, encTodos?999:8).map(e=>encFila(e, true)).join('')}</ul>${prox.length>8&&!encTodos?`<button class="btn sm ghost" type="button" data-a="enc-todos">Ver los ${prox.length}</button>`:''}</details>`:''}</section>`;
}
function tareaEncargos(){
  const n = encPend().filter(encToca).length; if (!n) return null;
  return ['', '📦 Hoy toca entregar '+plural(n,'encargo')+' de WhatsApp. Factúralos al entregar para que cuenten como venta.', '#encargos', 'Ver', 'enc-ir'];
}
/* Etiqueta y botón en la lista de clientes y en «Siguiente visita» */
function encTagHtml(cid){
  const L = encDeCliente(cid); if (!L.length) return '';
  const toca = L.some(encToca);
  return `<span class="tag ${toca?'venc':'sig'}" title="Encargo por WhatsApp">📦 Encargo ${clp(L.reduce((a,e)=>a+e.total,0))}${toca?' · entregar hoy':' · '+esc(encDiaTx(L[0].para))}</span>`;
}
function encBotonCli(cid){
  const e = encDeCliente(cid)[0]; if (!e) return '';
  return `<button class="btn primary" type="button" data-a="enc-entregar" data-id="${esc(e.id)}">📦 Entregar y facturar encargo</button>`;
}
/* Aviso al abrir un pedido para un cliente con encargo */
function bannerEncargo(cid){
  if (!carro || carro.encargoId || carro.encargo) return '';
  const L = encDeCliente(cid); if (!L.length) return '';
  return `<div class="alerta pte-ban" role="alert"><b>📦 Este cliente tiene ${L.length>1?plural(L.length,'encargo'):'un encargo'} por WhatsApp</b>
    <ul class="pte-ls">${L.map(e=>encFila(e, false)).join('')}</ul>
    <span class="xs">Toca «Entregar y facturar» para cargarlo en este pedido (se suma a lo que ya tengas en el carro).</span></div>`;
}
/* Aviso una vez al día al abrir Rumbo */
function encAvisoDia(){
  try {
    const n = encPend().filter(encToca).length; if (!n) return;
    const k = KEY+'_encAviso'; if (localStorage.getItem(k)===hoy()) return; localStorage.setItem(k, hoy());
    setTimeout(()=>{ toast('📦 Hoy toca entregar '+plural(n,'encargo')+' de WhatsApp. Míralos en Inicio.', 7000); try{ navigator.vibrate && navigator.vibrate([120,80,120]); }catch(_){} }, 900);
  } catch(_){}
}

function encAccion(a, el){
  const id = el.dataset.id, e = id && encargos().find(x=>x.id===id);
  switch (a){
    case 'enc-modo': carro.encargo = !!el.dataset.k; if (carro.encargo && carro.encPara==null) carro.encPara = encParaDef(cli(carro.clienteId)); persistirBorrador(); render(); return true;
    case 'enc-entregar': if (!e || e.estado!=='pendiente'){ toast('Ese encargo ya no está pendiente.'); render(); return true; } if (el.closest('#panel')) $('#panel').hidden = true; encCargar(e); return true;
    case 'enc-ver': encVer = encVer===id ? null : id; render(); return true;
    case 'enc-todos': encTodos = true; render(); return true;
    case 'enc-ir': if (vistaActual()!=='inicio') irA('inicio'); setTimeout(()=>document.getElementById('encargos')?.scrollIntoView({behavior:'smooth', block:'start'}), 80); return true;
    case 'enc-anular': if (!e) return true;
      confirmar('Anular encargo '+encNro(e), 'Se quita el encargo de '+(cli(e.clienteId)?.nombre||'')+' por '+clp(e.total)+'. No mueve stock ni ventas (nunca fue venta).', ()=>{
        e.estado = 'anulado'; e.cierre = {fecha:new Date().toISOString(), por:DB.actual, motivo:'anulado'}; guardar(); render(); toast('Encargo '+encNro(e)+' anulado.'); }, 'Anular encargo');
      return true;
  }
  return false;
}
document.addEventListener('change', ev=>{
  if (!carro) return;
  if (ev.target.id==='enc-para'){ carro.encPara = ev.target.value; persistirBorrador(); }
  if (ev.target.id==='enc-nota'){ carro.encNota = ev.target.value; persistirBorrador(); }
});
