/* ================= Interfaz general ================= */
const ICONS = {
  inicio:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  jornada:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  clientes:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.5a6.5 6.5 0 0 1 3 5.5"/>',
  pedido:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12L22 7H6"/>',
  abast:'<path d="M1 6h13v10H1zM14 10h4l3 3v3h-7"/><circle cx="5" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  check:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v2h6V3M9 12l2 2 4-4"/>',
  productos:'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  vendedores:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  perfil:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  ayuda:'<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.4-2.6 4"/><path d="M12 17.2h.01"/>',
  doc:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>',
  bono:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
  cobro:'<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>',
  dots:'<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
  stock:'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  caja:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  dash:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  mas:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  traspaso:'<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
  catalogo:'<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3"/><path d="M8.5 8h6M8.5 11.5h4"/>',
  cobranza:'<circle cx="12" cy="12" r="9"/><path d="M14.8 9.2c-.5-.8-1.6-1.4-2.8-1.4-1.6 0-2.8.9-2.8 2.1 0 2.8 5.8 1.5 5.8 4.3 0 1.2-1.3 2.1-3 2.1-1.3 0-2.5-.6-3-1.5M12 6v1.8M12 16.3V18"/>',
  cierre:'<rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><path d="M9.5 15.8l1.8 1.8 3.4-3.6"/>',
  equipo:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17.5 8.5l1.2 1.2 2.6-2.7M17 14.5a5.5 5.5 0 0 1 4.5 5.5"/>',
  camion:'<path d="M1 6h13v10H1zM14 10h4l3 3v3h-7"/><circle cx="5" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  chev:'<path d="M9 6l6 6-6 6"/>'
};
const ico = (k,s=20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
const VISTAS = [
  ['dashboard','Dashboard','dash','Día'],['panel','Avance del mes','dash','Día'],['inicio','Inicio','inicio','Día'],['jornada','Jornada','jornada','Día'],['clientes','Clientes del día','clientes','Día'],['pedido','Nuevo pedido','pedido','Día'],
  ['abastecimiento','Abastecimiento','abast','Día'],['stock','Mi stock','stock','Día'],['merma','Merma y conteo','stock','Día'],['caja','Movimientos de caja','caja','Día'],['cobranza','Cobranza','cobranza','Día'],['perdidas','Venta perdida','stock','Día'],['competencia','Exhibición y competencia','catalogo','Día'],['catalogo','Catálogo para clientes','catalogo','Día'],['traspasos','Traspasos de stock','traspaso','Día'],['cierre','Cierre de jornada','cierre','Día'],['recorrido','Recorrido GPS','jornada','Día'],['mapa','Mapa de la ruta','jornada','Día'],['documentos','Documentos emitidos','doc','Día'],['checklist','Check List Flota','check','Día'],
  ['productos','Productos y precios','productos','Administración'],['vendedores','Vendedores','equipo','Administración'],['perfil','Perfil y respaldo','perfil','Administración'],['ayuda','Ayuda y manual','ayuda','Ayuda']
];
function pendientes(){
  return {
    jornada: !!yo() && !jornadaAbierta(),
    checklist: !!yo() && (!checklistSemana() || DB.ck.cola.length>0),
    abastecimiento: !!(abastBorrador()?.lineas.length)
  };
}
function navs(actual){
  const pen = pendientes();
  let html = '', grp = '';
  VISTAS.filter(v=>esAdmin() || !SOLO_ADMIN.includes(v[0])).forEach(([k,t,i,g])=>{
    if (g!==grp){ grp=g; html += `<div class="grp">${g}</div>`; }
    html += `<a class="nav-a" href="#${k}" ${k===actual?'aria-current="page"':''}>${ico(i)}${t}${pen[k]?'<span class="badge pill warn">!</span>':''}</a>`;
  });
  $('#side').innerHTML = html;
  const abajo = [['inicio','Inicio','inicio'],['clientes','Clientes','clientes'],['pedido','Pedido','pedido'],['abastecimiento','Abastec.','abast'],['mas','Más','mas']];
  const enMas = ['mas','ayuda','recorrido','mapa','bono','stock','merma','caja','jornada','documentos','checklist','productos','vendedores','perfil'].includes(actual);
  $('#bottom').innerHTML = abajo.map(([k,t,i])=>{
    const cur = k===actual || (k==='mas' && enMas) || (k==='inicio' && (actual==='dashboard' || actual==='panel'));
    const dot = (k==='abastecimiento' && pen.abastecimiento) || (k==='mas' && (pen.jornada||pen.checklist));
    if (k==='pedido') return `<a href="#${k}" class="fab" ${cur?'aria-current="page"':''}><span class="fab-i">${ico(i,24)}</span>${t}</a>`;
    return `<a href="#${k}" ${cur?'aria-current="page"':''}>${ico(i,22)}${t}${dot?'<span class="dotbadge" aria-label="Hay pendientes"></span>':''}</a>`;
  }).join('');
}
function selUsuario(){
  const s = sesionUser(); if (!s){ $('#who').innerHTML=''; return; }
  const act = DB.vendedores.filter(v=>v.activo);
  $('#who').innerHTML = (esAdmin()
    ? `<select id="usuario" class="input" style="min-height:40px" aria-label="Ver la app como">${act.map(v=>`<option value="${esc(v.id)}" ${v.id===DB.actual?'selected':''}>${v.id===s.id?'Yo · ':''}${esc(v.nombre)}${v.ruta?' · '+esc(v.ruta):''}</option>`).join('')}</select>`
    : `<span class="who-name"><span class="avatar" aria-hidden="true">${esc((s.ruta||s.nombre).slice(0,3))}</span><span>${esc(s.nombre)} · ${esc(s.ruta)}</span></span>`)
    + `<button class="btn sm" type="button" data-a="salir">Salir</button>`;
}
let toastT;
function toast(msg, ms=2800){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,ms); }
function confirmar(titulo, texto, ok, etiqueta='Confirmar', cancelar='Cancelar'){
  $('#modal-t').textContent=titulo; $('#modal-p').textContent=texto; $('#modal-si').textContent=etiqueta; $('#modal-no').textContent=cancelar;
  const m=$('#modal'); m.hidden=false; $('#modal-si').focus();
  const cerrar=()=>{m.hidden=true; $('#modal-si').onclick=null; $('#modal-no').onclick=null;};
  $('#modal-no').onclick=cerrar; $('#modal-si').onclick=()=>{cerrar(); ok();};
}
function copiar(texto, boton){
  const ok = () => toast('Copiado. Pégalo donde lo necesites.');
  const falla = () => { const ta = document.createElement('textarea'); ta.value = texto; ta.className='input'; ta.rows=6; ta.readOnly = true; boton.insertAdjacentElement('afterend', ta); ta.focus(); ta.select(); toast('Selecciona el texto y cópialo.'); };
  try { navigator.clipboard.writeText(texto).then(ok, falla); } catch(e){ falla(); }
}
function sinVendedor(){
  return `<div class="card"><div class="empty"><h3>Primero agrega un vendedor</h3><p>La app trabaja a nombre del vendedor elegido arriba.</p><a class="btn primary" href="#vendedores">Agregar vendedor</a></div></div>`;
}

