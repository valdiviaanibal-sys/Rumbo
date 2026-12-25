/* ================= Movimientos de caja ================= */
const CAJA_TIPOS = {
  deposito:{t:'Depósito en banco', ayuda:'Efectivo que depositaste en el banco.', num:'N° de comprobante', comp:true},
  unired:{t:'Unired', ayuda:'Efectivo depositado en Unired.', num:'N° de operación', comp:true},
  cajavecina:{t:'Caja Vecina', ayuda:'Efectivo depositado en Caja Vecina. Copia el terminal y el N° de transacción del comprobante.', num:'N° de transacción', comp:true, terminal:true},
  traspaso:{t:'Transferencia de vendedor', ayuda:'Efectivo que transfieres a otro vendedor.', num:'N° de documento (opcional)', comp:false},
  gasto:{t:'Gasto', ayuda:'Gasto pagado con el efectivo de la caja.', num:'N° de boleta (opcional)', comp:false},
  rendicion:{t:'Rendición de efectivo', ayuda:'Efectivo que entregaste a la empresa (rendición del día). Deja la caja en $0.', num:'N° de rendición (opcional)', comp:false}
};
const CAJA_GASTOS = ['Estacionamiento','Vulcanizadora','Combustible','Peaje','Alimentación','Otro'];
const cajaOk = m => !m.anulado && m.estado!=='cupon';
const cuponesPend = vid => DB.caja.filter(m=>!m.anulado && m.estado==='cupon' && m.vendedorId===vid);
function efectivoVentas(vid, dia){
  let s = 0;
  DB.pedidos.filter(vigente).forEach(p=>{
    if (p.abonos?.length){ p.abonos.forEach(a=>{ if (!a.previo && a.vendedorId===vid && a.pago==='efectivo' && (!dia || fechaLocal(a.fecha)===dia)) s += a.monto; }); return; }
    if (p.pagado && !p.cobro && p.vendedorId===vid && p.pago==='efectivo' && (!dia || fechaLocal(p.fecha)===dia)) s += p.total;
    if (p.cobro && p.cobro.vendedorId===vid && p.cobro.pago==='efectivo' && (!dia || fechaLocal(p.cobro.fecha)===dia)) s += p.total;
  });
  return s;
}
function cajaResumen(vid, dia){
  const ms = DB.caja.filter(m=>cajaOk(m) && (!dia || fechaLocal(m.fecha)===dia));
  const sal = ms.filter(m=>m.vendedorId===vid).reduce((a,m)=>a+m.monto,0);
  const ent = ms.filter(m=>m.tipo==='traspaso' && m.destinoId===vid).reduce((a,m)=>a+m.monto,0);
  const ventas = efectivoVentas(vid, dia);
  return {ventas, ent, sal, saldo: ventas+ent-sal};
}
let cajSt = null, cajRango = '1', cajVer = 'mio';
const cajaNuevo = () => ({tipo:'deposito', monto:'', numero:'', nota:'', foto:null, destino:'', cat:'Estacionamiento', via:'cupon', cupon:null, cuponId:null, terminal:''});
function validarCaja(st){
  const T = CAJA_TIPOS[st.tipo]; const m = parsePrecio(st.monto);
  if (!m || m<=0) return 'Escribe el monto en pesos.';
  if (st.tipo==='traspaso' && !st.destino) return 'Elige el vendedor que recibe el efectivo.';
  if (st.tipo==='gasto' && st.cat==='Otro' && !String(st.nota||'').trim()) return 'Escribe en el detalle en qué fue el gasto.';
  if (T.terminal && !String(st.terminal||'').trim()) return 'Falta el N° de terminal.';
  if (T.comp){
    if (!String(st.numero||'').trim()) return 'Falta el '+T.num.replace(/^N°/,'número').toLowerCase()+'.';
    if (!st.foto) return 'Falta la foto del comprobante.';
    const u = DB.caja.find(x=>cajaOk(x) && x.tipo===st.tipo && norm(x.numero)===norm(st.numero) && (!T.terminal || norm(x.terminal)===norm(st.terminal)));
    if (u) return 'Ese número ya está registrado en un movimiento del '+fechaCorta(u.fecha)+'. Revisa el comprobante.';
  }
  return '';
}
function guardarCaja(){ return unaVez('caja', guardarCaja_); }
async function guardarCaja_(){
  const st = cajSt; const id = uid(); const fotoId = st.foto ? 'k_'+id : null;
  if (fotoId) await FOTOS.put(fotoId, st.foto);
  const datos = {fecha:new Date().toISOString(), vendedorId:DB.actual, tipo:st.tipo, monto:parsePrecio(st.monto), numero:String(st.numero||'').trim(), terminal: CAJA_TIPOS[st.tipo].terminal ? String(st.terminal||'').trim() : '', nota:String(st.nota||'').trim(), cat: st.tipo==='gasto' ? st.cat : '', destinoId: st.tipo==='traspaso' ? st.destino : '', fotoId};
  const previo = st.cuponId ? DB.caja.find(x=>x.id===st.cuponId && x.estado==='cupon') : null;
  let mov;
  if (previo){ mov = Object.assign(previo, datos, {estado:'depositado', fechaCupon:previo.fecha, nota: datos.nota || 'Pagado con cupón Unired.cl'}); }
  else { mov = Object.assign({id}, datos, st.tipo==='unired' ? {via:st.via} : {}); DB.caja.push(mov); }
  guardar();
  const t = CAJA_TIPOS[st.tipo].t; cajSt = cajaNuevo(); cajSt.tipo = st.tipo; render();
  toast('Movimiento registrado: '+t.toLowerCase()+' '+clp(mov.monto)+'.');
}
function etiquetaCaja(m){
  const T = CAJA_TIPOS[m.tipo]||{t:m.tipo};
  if (m.tipo==='gasto') return 'Gasto · '+(m.cat||'Otro');
  if (m.tipo==='traspaso') return 'Transferencia a '+(vend(m.destinoId)?.nombre||'otro vendedor');
  return T.t;
}
function campoFoto(ctx, foto, ayuda){
  return `<div class="field"><span class="lbl">Foto del comprobante</span>
    ${foto?`<div class="fc-row">${fotoCuadro(foto)}<div class="fc-acc"><span class="pill ok">✓ Foto cargada</span><span class="xs muted">Toca la foto para revisarla</span><label class="btn sm" for="${ctx}-foto">Cambiar foto</label><button class="btn sm danger" type="button" data-a="quitar-foto" data-ctx="${ctx}">Quitar</button></div></div>`
    :`<div class="foto-dos"><label class="btn primary" for="${ctx}-foto-cam"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tomar foto</label><label class="btn" for="${ctx}-foto"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/></svg>Desde la galería</label></div><span class="xs muted">${esc(ayuda)}</span>`}
    <input type="file" id="${ctx}-foto-cam" data-foto="${ctx}" accept="image/*" capture="environment" hidden><input type="file" id="${ctx}-foto" data-foto="${ctx}" accept="image/*" hidden></div>`;
}
function guardarCupon(){ return unaVez('cupon', guardarCupon_); }
async function guardarCupon_(){
  const st = cajSt; const m = parsePrecio(st.monto);
  if (!m || m<=0){ toast('Escribe primero el monto del depósito.'); $('#caja-monto')?.focus(); return; }
  if (!st.cupon){ toast('Sube la imagen del cupón.'); return; }
  const id = uid(); const fid = 'u_'+id; await FOTOS.put(fid, st.cupon);
  DB.caja.push({id, fecha:new Date().toISOString(), vendedorId:DB.actual, tipo:'unired', via:'cupon', estado:'cupon', monto:m, numero:'', nota:'Cupón Unired.cl', cat:'', destinoId:'', fotoId:null, cuponFotoId:fid});
  guardar(); cajSt = cajaNuevo(); cajSt.tipo = 'unired'; render(); window.scrollTo({top:0,behavior:'smooth'});
  toast('Cupón guardado. Muéstralo en caja y después registra el comprobante.');
}
function guiaUnired(st, u, saldo){
  const via = st.via||'cupon';
  const montoTxt = String(parsePrecio(st.monto)||Math.max(0,saldo)||'');
  const seg = `<div class="seg" role="group" aria-label="Cómo depositas en Unired"><button type="button" data-a="caja-via" data-v="cupon" aria-pressed="${via==='cupon'}">Cupón Unired.cl</button><button type="button" data-a="caja-via" data-v="totem" aria-pressed="${via==='totem'}">Tótem</button></div>`;
  if (via==='totem') return `<div class="ur" style="grid-column:1/-1">${seg}<p class="xs muted">Deposita en el tótem Unired y registra abajo el N° de operación y la foto del comprobante.</p></div>`;
  if (st.cuponId){ const c = DB.caja.find(x=>x.id===st.cuponId);
    return `<div class="ur" style="grid-column:1/-1">${seg}<div class="ur-pago"><span>Registrando el pago del cupón de <b class="tnum">${clp(c?.monto)}</b> generado el ${c?fechaCorta(c.fecha)+' '+hora(c.fecha):''}. Completa el N° de operación y la foto del comprobante que te entregaron en caja.</span><button class="btn sm ghost" type="button" data-a="caja-cupon-cancelar">Cancelar</button></div></div>`; }
  return `<div class="ur" style="grid-column:1/-1">${seg}
    <ol class="ur-pasos">
      <li><b>Genera el cupón en Unired.cl</b><span>En «Agregar cuenta» elige <b>ICB (Recaudación)</b>, pega tu Código Vendedor y tu RUT, y luego el monto. Si entras con tu cuenta Unired, la cuenta ICB queda guardada y la próxima vez solo pones el monto.</span>
        <div class="row" style="gap:6px"><a class="btn sm" href="https://www.unired.cl" target="_blank" rel="noopener">Abrir Unired.cl ↗</a>
        ${montoTxt?`<button class="btn sm ghost" type="button" data-a="copiar-txt" data-t="${esc(montoTxt)}">Copiar monto <span class="tnum">${clp(montoTxt)}</span></button>`:''}
        ${u.unired?`<button class="btn sm ghost" type="button" data-a="copiar-txt" data-t="${esc(u.unired)}">Copiar código ${esc(u.unired)}</button>`:''}
        ${u.rut?`<button class="btn sm ghost" type="button" data-a="copiar-txt" data-t="${esc(normRut(u.rut).replace(/^(.*)(.)$/,'$1-$2'))}">Copiar RUT ${esc(u.rut)}</button>`:''}</div>
        ${!u.unired||!u.rut?`<span class="xs muted">Para copiar ${!u.unired&&!u.rut?'tu código y RUT':!u.unired?'tu Código Vendedor':'tu RUT'} con un toque, agrégalo en Vendedores (ficha del vendedor).</span>`:''}</li>
      <li><b>Guarda el cupón aquí</b><span>Sube la captura o foto del cupón con el código de barras. Queda en la app para mostrarlo en caja, aunque no tengas señal.</span>
        ${st.cupon?`<div class="row" style="align-items:flex-start;gap:10px">${fotoCuadro(st.cupon, {titulo:'Cupón Unired'})}<div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm primary" type="button" data-a="caja-cupon">Guardar cupón pendiente</button><label class="btn sm ghost" for="cupon-foto">Cambiar imagen</label></div></div>`
        :`<label class="btn sm" for="cupon-foto" style="align-self:flex-start">Subir cupón</label>`}
        <input type="file" id="cupon-foto" data-cupon="1" accept="image/*" hidden></li>
      <li><b>Paga en caja</b><span>Muestra el cupón en Unimarc, Alvi o Súper 10 y paga en efectivo. Después toca «Ya pagué» y registra el comprobante.</span>
        <a class="small" href="https://www.google.com/maps/search/${encodeURIComponent('Unimarc OR Alvi OR "Super 10" '+(u.comuna||'Punta Arenas'))}" target="_blank" rel="noopener">Ver locales en el mapa ↗</a></li>
    </ol></div>`;
}
function bannerCupones(){
  const cs = cuponesPend(DB.actual); if (!cs.length) return '';
  return `<section class="ur-pend" aria-label="Cupones Unired pendientes">${cs.map(c=>`<div class="deuda">
    <span class="deuda-i" aria-hidden="true">$</span>
    <div class="deuda-t"><b>Cupón Unired por pagar · <span class="tnum">${clp(c.monto)}</span></b><span>Generado el ${fechaCorta(c.fecha)} a las ${hora(c.fecha)}. El efectivo sigue en tu caja hasta que registres el comprobante.</span></div>
    <div class="row" style="gap:6px;grid-column:2"><button class="btn sm" type="button" data-a="ver-comp" data-f="${esc(c.cuponFotoId)}" data-t="${esc('Cupón Unired · '+clp(c.monto)+' · muéstralo en caja')}">Mostrar cupón</button><button class="btn sm ghost" type="button" data-a="caja-pagar-cupon" data-id="${esc(c.id)}">Ya pagué</button></div>
  </div>`).join('')}</section>`;
}
function vCaja(){
  const u = yo(); if (!u) return sinVendedor();
  if (!cajSt) cajSt = cajaNuevo();
  const st = cajSt, T = CAJA_TIPOS[st.tipo];
  const soloCupon = st.tipo==='unired' && (st.via||'cupon')==='cupon' && !st.cuponId;
  const h = cajaResumen(DB.actual, hoy()), tot = cajaResumen(DB.actual);
  const otros = DB.vendedores.filter(v=>v.activo && v.id!==DB.actual);
  const todos = esAdmin() && cajVer==='todos';
  const d0 = new Date(); d0.setHours(0,0,0,0);
  const desde = cajRango==='todo' ? 0 : d0.getTime() - (Number(cajRango)-1)*86400000;
  const lista = DB.caja.filter(m=>new Date(m.fecha).getTime()>=desde && (todos || m.vendedorId===DB.actual || m.destinoId===DB.actual)).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const propios = lista.filter(m=>cajaOk(m) && m.vendedorId===DB.actual);
  const porTipo = Object.keys(CAJA_TIPOS).map(k=>[k, propios.filter(m=>m.tipo===k).reduce((a,m)=>a+m.monto,0)]).filter(x=>x[1]>0);
  const negativo = tot.saldo<0;
  return `<header class="cl-head"><div><p class="eyebrow">Ruta ${esc(u.ruta||'—')} · ${esc(u.nombre)}</p><h1>Movimientos de caja</h1></div></header>
  <section class="grid-kpi" aria-label="Resumen de caja">
    <div class="kpi"><span class="kpi-h"><span class="kpi-i ${negativo?'w':'o'}">${ico('caja',16)}</span>Efectivo en tu poder</span><b style="${negativo?'color:var(--warn-strong)':''}">${clp(tot.saldo)}</b><span>Ventas en efectivo menos salidas</span></div>
    <div class="kpi"><span class="kpi-h"><span class="kpi-i">${ico('cobro',16)}</span>Cobrado hoy</span><b>${clp(h.ventas)}</b><span>Ventas y cobros en efectivo${h.ent?' · + '+clp(h.ent)+' recibido':''}</span></div>
    <div class="kpi" style="grid-column:1/-1"><span class="kpi-h"><span class="kpi-i w">${ico('doc',16)}</span>Salidas de hoy</span><b>${clp(h.sal)}</b><span>Depósitos, traspasos y gastos</span></div>
  </section>
  ${bannerCupones()}
  <section class="card" id="caja-form"><h2>Nuevo movimiento</h2>
    <form id="f-caja" class="form-grid" novalidate>
      <div class="field" style="grid-column:1/-1"><span class="lbl">Tipo de movimiento</span><div class="chips">${Object.keys(CAJA_TIPOS).map(k=>`<button class="chip" type="button" data-a="caja-tipo" data-k="${k}" aria-pressed="${st.tipo===k}">${CAJA_TIPOS[k].t}</button>`).join('')}</div><span class="xs muted">${T.ayuda}</span></div>
      ${st.tipo==='gasto'?`<div class="field" style="grid-column:1/-1"><span class="lbl">En qué fue</span><div class="chips">${CAJA_GASTOS.map(c=>`<button class="chip" type="button" data-a="caja-cat" data-k="${esc(c)}" aria-pressed="${st.cat===c}">${c}</button>`).join('')}</div></div>`:''}
      ${st.tipo==='traspaso'?(otros.length?`<div class="field"><label for="caja-destino">Vendedor que recibe</label><select class="input" id="caja-destino" data-caj="destino"><option value="">Elegir vendedor…</option>${otros.map(v=>`<option value="${esc(v.id)}" ${st.destino===v.id?'selected':''}>${esc(v.nombre)}${v.ruta?' · '+esc(v.ruta):''}</option>`).join('')}</select></div>`:'<p class="notice" style="grid-column:1/-1">No hay otros vendedores activos. Agrégalos en Vendedores.</p>'):''}
      <div class="field"><label for="caja-monto">Monto</label><input class="input num" id="caja-monto" data-caj="monto" inputmode="numeric" autocomplete="off" value="${esc(st.monto)}" placeholder="Ej: 50.000"></div>
      ${st.tipo==='unired'?guiaUnired(st, u, tot.saldo):''}
      ${soloCupon?`<p class="xs muted" style="grid-column:1/-1">Cuando pagues el cupón en caja, toca «Ya pagué» y registra el comprobante. Si ya pagaste sin guardar el cupón, elige «Tótem» para registrarlo directo.</p>`:`
      ${T.terminal?`<div class="field"><label for="caja-terminal">Terminal</label><input class="input tnum" id="caja-terminal" data-caj="terminal" autocomplete="off" value="${esc(st.terminal)}" placeholder="Ej: 0045821"></div>`:''}
      <div class="field"><label for="caja-numero">${T.num}</label><input class="input" id="caja-numero" data-numero="cj" autocomplete="off" value="${esc(st.numero)}" placeholder="Ej: 482913"></div>
      <div class="field" style="grid-column:1/-1"><label for="caja-nota">Detalle${st.tipo==='gasto'&&st.cat==='Otro'?'':' (opcional)'}</label><input class="input" id="caja-nota" data-caj="nota" autocomplete="off" value="${esc(st.nota)}" placeholder="${st.tipo==='gasto'?'Ej: Estacionamiento Plaza de Armas':'Ej: Depósito de la semana'}"></div>
      <div style="grid-column:1/-1">${campoFoto('cj', st.foto, T.comp?'Foto del comprobante o voucher (obligatoria)':'Foto de la boleta o comprobante (opcional)')}</div>
      <div class="cl-actions" style="grid-column:1/-1"><button class="btn primary" type="submit">Registrar movimiento</button></div>
      `}
    </form>
  </section>
  <section class="card">
    <div class="row between"><h2>Movimientos</h2>${esAdmin()?`<div class="seg" role="group" aria-label="Qué caja ver"><button type="button" data-a="caja-ver" data-v="mio" aria-pressed="${!todos}">Mi caja</button><button type="button" data-a="caja-ver" data-v="todos" aria-pressed="${todos}">Todas las rutas</button></div>`:''}</div>
    <div class="seg" role="group" aria-label="Período">${[['1','Hoy'],['7','7 días'],['30','30 días'],['todo','Todo']].map(([k,t])=>`<button type="button" data-a="caja-rango" data-v="${k}" aria-pressed="${cajRango===k}">${t}</button>`).join('')}</div>
    ${!todos&&porTipo.length?`<div class="row" style="gap:6px">${porTipo.map(([k,v])=>`<span class="pill neutral">${CAJA_TIPOS[k].t} ${clp(v)}</span>`).join('')}</div>`:''}
    ${todos?resumenCajaVendedores():''}
    ${lista.length?`<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Movimiento</th><th class="r">Monto</th></tr></thead><tbody>${lista.slice(0,300).map(m=>filaCaja(m,todos)).join('')}</tbody></table></div>`:'<div class="empty"><h3>Sin movimientos</h3><p>Registra aquí depósitos, traspasos y gastos de la caja.</p></div>'}
    ${enMarco||!lista.length?'':'<button class="btn sm ghost" type="button" data-a="caja-excel" style="align-self:flex-start">Exportar a Excel</button>'}
  </section>`;
}
function resumenCajaVendedores(){
  const filas = DB.vendedores.filter(v=>v.activo && v.rol!=='admin').map(v=>({v, r:cajaResumen(v.id, hoy()), t:cajaResumen(v.id)}));
  return `<div class="table-wrap"><table><thead><tr><th>Vendedor</th><th class="r">Cobrado hoy</th><th class="r">Salidas hoy</th><th class="r">En su poder</th></tr></thead><tbody>${filas.map(f=>`<tr><td>${esc(f.v.nombre)}<div class="xs muted">Ruta ${esc(f.v.ruta||'')}</div></td><td class="r num">${clp(f.r.ventas)}</td><td class="r num">${clp(f.r.sal)}</td><td class="r num"><b ${f.t.saldo<0?'style="color:var(--warn-strong)"':''}>${clp(f.t.saldo)}</b></td></tr>`).join('')}</tbody></table></div>`;
}
function filaCaja(m, todos){
  const recibe = m.tipo==='traspaso' && m.destinoId===DB.actual && m.vendedorId!==DB.actual && !todos;
  const v = vend(m.vendedorId);
  const etiqueta = recibe ? 'De '+(v?.nombre||'otro vendedor') : m.estado==='cupon' ? 'Unired · cupón por pagar' : etiquetaCaja(m)+(m.fechaCupon?' (cupón web)':'');
  const esCupon = m.estado==='cupon' && !m.anulado;
  const puedeAnular = (cajaOk(m) || esCupon) && (esAdmin() || (m.vendedorId===DB.actual && (esCupon || fechaLocal(m.fecha)===hoy())));
  const tit = etiqueta+' · '+clp(m.monto)+(m.terminal?' · Terminal '+m.terminal:'')+(m.numero?' · N° '+m.numero:'');
  return `<tr ${m.anulado?'style="opacity:.55"':''}><td style="white-space:nowrap">${new Date(m.fecha).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit'})}<div class="xs muted">${hora(m.fecha)}</div></td>
    <td><span style="${m.anulado?'text-decoration:line-through':''}">${esc(etiqueta)}</span>${todos&&v?`<div class="xs muted">${esc(v.nombre)} · ${esc(v.ruta||'')}</div>`:''}${m.nota?`<div class="xs muted">${esc(m.nota)}</div>`:''}${m.numero||m.terminal?`<div class="xs muted tnum">${m.terminal?'Terminal '+esc(m.terminal)+' · ':''}N° ${esc(m.numero)}</div>`:''}${m.anulado?'<div><span class="pill neutral">Anulado</span></div>':''}<div class="row" style="gap:6px;margin-top:6px;align-items:center">${esCupon?`<button class="btn sm ghost" type="button" data-a="ver-comp" data-f="${esc(m.cuponFotoId)}" data-t="${esc('Cupón Unired · '+clp(m.monto))}">Mostrar cupón</button><button class="btn sm ghost" type="button" data-a="caja-pagar-cupon" data-id="${esc(m.id)}">Ya pagué</button>`:''}${m.fotoId?`<button class="btn sm ghost" type="button" data-a="ver-comp" data-f="${esc(m.fotoId)}" data-t="${esc(tit)}"${compI({monto:m.monto, medio:etiquetaCaja(m), numero:m.numero, fecha:m.fecha})}>Ver comprobante</button>`:''}${puedeAnular?`<div class="cmenu-wrap"><button class="btn sm ghost icon" type="button" data-a="cli-menu" data-id="k-${esc(m.id)}" aria-haspopup="menu" aria-expanded="${menuCli==='k-'+m.id}" aria-label="Más acciones">${ico('dots',18)}</button>${menuCli==='k-'+m.id?`<div class="cmenu" role="menu"><button role="menuitem" class="danger" type="button" data-a="caja-anular" data-id="${esc(m.id)}">${esCupon?'Anular cupón':'Anular movimiento'}</button></div>`:''}</div>`:''}</div></td>
    <td class="r num" style="white-space:nowrap"><b class="tnum" style="color:${recibe?'var(--ok-fg)':m.estado==='cupon'?'var(--soft)':'inherit'}">${m.estado==='cupon'?'':recibe?'+ ':'− '}${clp(m.monto)}</b></td></tr>`;
}

