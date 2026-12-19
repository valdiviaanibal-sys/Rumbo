/* ================= Traspasos de stock entre vendedores ================= 
   DB.traspasos = [{id, nro, fecha, origenId, origen:{nombre,ruta}, destinoId, destino:{nombre,ruta}, items:[{sku,desc,uds}], nota, estado:'enviado'|'recibido'|'rechazado'|'anulado', fin:{fecha,por}, externo}]
   Cada teléfono guarda sus datos: el traspaso viaja por WhatsApp con una línea «#RT:…» que el otro gestor pega en su app.
   Envío: −físico al que envía (+tránsito al que recibe si está en este mismo teléfono). Recepción: +físico. Rechazo/anulación: se devuelve. */
const TR_MOTIVOS = ['Reposición de stock','Préstamo','Devolución','Ajuste entre rutas','Otro'];
let trSt = {tab:'nuevo', destino:'', q:'', items:{}, nota:'', motivo:TR_MOTIVOS[0], ultimo:null};
const trLista = () => DB.traspasos || (DB.traspasos = []);
// Editar traspasos: el que envió puede corregir uno "Por recibir"; el administrador puede corregir también uno ya "Recibido".
// Lo que ese traspaso ya movió del camión de origen cuenta como disponible al editar.
const trLocal = id => !!(id && vend(id));
const trEditable = t => !!t && !t.externo && (t.estado==='recibido' || t.estado==='enviado') && trLocal(t.origenId) && (esAdmin() || (t.estado==='enviado' && t.origenId===DB.actual));
const trEdTr = () => { const t = trSt.editId ? trLista().find(x=>x.id===trSt.editId) : null; return trEditable(t) ? t : null; };
const trOri = () => trEdTr()?.origenId || (esAdmin() && trSt.origen && vend(trSt.origen) ? trSt.origen : DB.actual);
const trDisp = sku => (stkVer(trOri(), sku).fisico||0) + (trEdTr()?.items.find(x=>x.sku===sku)?.uds || 0);
function trMover(t, items, signo, nota){
  items.forEach(x=>{ const u = x.uds*signo;
    if (trLocal(t.origenId)) movStock(t.origenId, x.sku, signo>0?'traspaso-salida':'traspaso-edicion', -u, 0, t.id, nota);
    if (trLocal(t.destinoId)) movStock(t.destinoId, x.sku, signo>0?'traspaso-entrada':'traspaso-edicion', t.estado==='recibido'?u:0, t.estado==='recibido'?0:u, t.id, nota); });
}
/* 2.90: traspasos valorizados (precio de lista guardado al crear el traspaso) */
const trPrecio = x => x.precio!=null ? x.precio : (prod(x.sku)?.precio || 0);
const trSub = x => x.uds * trPrecio(x);
const trTot = t => totales(t.items.map(x=>({cant:x.uds, modo:'unidad', precio:trPrecio(x)})));
const TR_COLOR = {porautorizar:'#7C3AED', enviado:'#EF9F27', recibido:'#12a150', rechazado:'#9a988f', anulado:'#9a988f'};
const TR_RUTA_FIJO = {C88:'#D85A30', C89:'#2563EB', C90:'#0F9F78'}, TR_RUTA_PAL = ['#D4537E','#B45309','#0891B2','#65A30D','#DC2626','#0E7490','#A16207','#BE185D'];
function trColorRuta(r){ r = String(r||'').toUpperCase().trim(); if (TR_RUTA_FIJO[r]) return TR_RUTA_FIJO[r]; let h = 0; for (const c of r) h = (h*31 + c.charCodeAt(0))>>>0; return TR_RUTA_PAL[h % TR_RUTA_PAL.length]; }
const trChip = r => `<span class="trr" style="--h:${trColorRuta(r)}">${esc(r||'—')}</span>`;
const trRutaHtml = (o,d) => `<div class="trx-ruta">${trChip(o)}<span class="fl" aria-label="hacia">→</span>${trChip(d)}</div>`;
const trVisibles = () => trLista().filter(t=>esAdmin() || t.origenId===DB.actual || t.destinoId===DB.actual);
const trEsNuevo = t => t.id===trSt.ultimo || (t.estado!=='anulado' && t.estado!=='rechazado' && t.origenId===DB.actual && Date.now()-new Date(t.fecha).getTime() < 3600e3);
function trFotos(t){
  if (!verFotos()) return '';
  const con = t.items.filter(x=>FP[x.sku]); if (!con.length) return '';
  return `<div class="trx-fotos">${con.slice(0,5).map(x=>`<img src="${FP[x.sku]}" alt="${esc(x.desc)}" title="${esc(x.desc)}" loading="lazy">`).join('')}${t.items.length>5?`<span>+${t.items.length-5}</span>`:''}</div>`;
}
function trLinea(t){
  const off = t.estado==='anulado' || t.estado==='rechazado', rec = t.estado==='recibido';
  const paso = (ok,ic,txt) => `<span class="${ok?'ok':''}">${ic} ${txt}</span>`;
  if (off) return `<div class="trx-tl">${paso(true,'✓','Creado')}<i class="ok"></i>${paso(true,'✕',t.estado==='anulado'?'Anulado':'Rechazado')}</div>`;
  if (t.estado==='porautorizar') return `<div class="trx-tl">${paso(true,'✓','Creado')}<i></i>${paso(false,'🛡️','Por autorizar')}<i></i>${paso(false,'◷','Enviado')}</div>`;
  const au = t.aut && !t.aut.pend && t.aut.modo!=='auto';
  return `<div class="trx-tl">${paso(true,'✓','Creado')}<i class="ok"></i>${au?paso(true,'✓','Autorizado')+'<i class="ok"></i>':''}${paso(true,'✓','Enviado')}<i class="${rec?'ok':''}"></i>${paso(rec, rec?'✓':'◷', rec?'Recibido':'Por recibir')}</div>`;
}
function trResumen(){
  const L = trVisibles().filter(t=>t.estado!=='anulado' && t.estado!=='rechazado'), h = hoy(), m = h.slice(0,7);
  const hoyL = L.filter(t=>fechaLocal(t.fecha)===h), pend = trLista().filter(t=>t.estado==='enviado' && (t.destinoId===DB.actual || (esAdmin() && trLocal(t.destinoId)))).length;
  const uds = hoyL.reduce((a,t)=>a+t.items.reduce((b,x)=>b+x.uds,0),0), mesL = L.filter(t=>fechaLocal(t.fecha).slice(0,7)===m);
  const nAutK = trLista().filter(t=>t.estado==='porautorizar' && (esAdmin() || t.origenId===DB.actual)).length;
  return `<div class="trx-k">${nAutK?`<div><span>Por autorizar</span><b style="color:#7C3AED">${nAutK}</b></div>`:''}<div><span>Por recibir</span><b class="${pend?'am':''}">${pend}</b></div><div><span>Hoy</span><b>${hoyL.length} <small>${uds.toLocaleString('es-CL')} un</small></b><small>${clp(hoyL.reduce((a,t)=>a+trTot(t).total,0))}</small></div><div><span>Este mes</span><b>${mesL.length}</b><small>${clp(mesL.reduce((a,t)=>a+trTot(t).total,0))}</small></div></div>`;
}
function trBorrador(){
  if (trEdTr()) return '';
  const sel = Object.entries(trSt.items).filter(([,x])=>x.cant>0); if (!sel.length) return '';
  const o = vend(trOri())||yo()||{}, d = trSt.destino==='__self' ? {ruta:o.ruta} : trSt.destino==='__ext' ? (trSt.ext||{}) : (vend(trSt.destino)||{});
  const uds = sel.reduce((a,[,x])=>a+x.cant,0);
  return `<section class="trx-draft" aria-label="Traspaso en preparación"><div class="row between"><span class="trx-tag">EN PREPARACIÓN · AÚN NO CONFIRMADO</span><span class="small"><b>${plural(sel.length,'producto')} · ${uds.toLocaleString('es-CL')} un · ${clp(trTot({items:sel.map(([sku,x])=>({sku, uds:x.cant, precio:Number(prod(sku)?.precio)||0}))}).total)}</b></span></div>
    ${trRutaHtml(o.ruta, d.ruta||'?')}
    <div class="row">${trSt.tab!=='nuevo'?`<button class="btn sm primary" type="button" data-a="tr-tab" data-v="nuevo">Continuar</button>`:''}<button class="btn sm ghost" type="button" data-a="tr-descartar">Descartar</button></div></section>`;
}
function trTotHtml(t){ const T = trTot(t); return `<div class="tr-tot"><div><span>Neto</span><b>${clp(T.neto)}</b></div><div><span>IVA 19%</span><b>${clp(T.iva)}</b></div><div class="g"><span>Total</span><b>${clp(T.total)}</b></div></div>`; }
const trPend = () => trLista().filter(t=>t.estado==='enviado' && t.destinoId===DB.actual);
const TR_EST = {porautorizar:['warn','Por autorizar'], enviado:['warn','Por recibir'], recibido:['ok','Recibido'], rechazado:['neutral','Rechazado'], anulado:['neutral','Anulado']};
function codigoTraspaso(t){
  const o = {v:1, id:t.id, n:t.nro, f:t.fecha, o:t.origen, d:t.destino, i:t.items.map(x=>[x.sku, x.uds, x.desc]), t:t.nota||''};
  return '#RT:'+btoa(unescape(encodeURIComponent(JSON.stringify(o))));
}
function leerCodigoTraspaso(txt){
  const m = String(txt||'').match(/#RT:([A-Za-z0-9+/=]+)/); if (!m) return null;
  try { return JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch(e){ return null; }
}
function textoTraspaso(t){
  const e = DB.empresa || {}, f = new Date(t.fecha), SEP = '- - - - - - - - - - - - - - - - -';
  const fecha = String(f.getDate()).padStart(2,'0')+'/'+String(f.getMonth()+1).padStart(2,'0')+'/'+f.getFullYear();
  const horaTx = String(f.getHours()).padStart(2,'0')+':'+String(f.getMinutes()).padStart(2,'0');
  const estado = t.estado==='anulado' ? '❌ Anulado' : t.estado==='rechazado' ? '❌ Rechazado' : '✅ Entregado';
  const L = ['*TRASPASO N° '+t.nro+'*', 'Fecha: '+fecha+'   Hora: '+horaTx, 'Motivo: '+(t.motivo||'Reposición de stock')];
  if (t.nota) L.push('Nota: '+t.nota);
  if (t.editado){ const fe = new Date(t.fechaEdit||t.fecha); L.push('⚠️ *CORREGIDO* el '+String(fe.getDate()).padStart(2,'0')+'/'+String(fe.getMonth()+1).padStart(2,'0')+' '+String(fe.getHours()).padStart(2,'0')+':'+String(fe.getMinutes()).padStart(2,'0')+' · reemplaza el mensaje anterior'); }
  if (t.ajuste) L.push('', '*AJUSTE DE STOCK*');
  L.push('', '*ORIGEN*', 'Realiza el traspaso: '+(t.origen.nombre||'—'), 'Ruta: '+(t.origen.ruta||'—'));
  { const rutO = t.origen.rut || vend(t.origenId)?.rut; if (rutO) L.push('RUT: '+rutO); }
  L.push('', '*DESTINO*', 'Recibe: '+(t.destino.nombre||'—'), 'Ruta: '+(t.destino.ruta||'—'));
  const rutD = t.destino.rut || vend(t.destinoId)?.rut; if (rutD) L.push('RUT: '+rutD);
  if (t.estado==='recibido' && t.fin){ const ff = new Date(t.fin.fecha), q = vend(t.fin.por); L.push('Recepción confirmada: '+String(ff.getDate()).padStart(2,'0')+'/'+String(ff.getMonth()+1).padStart(2,'0')+'/'+ff.getFullYear()+' '+String(ff.getHours()).padStart(2,'0')+':'+String(ff.getMinutes()).padStart(2,'0')+(q&&t.fin.por!==t.destinoId?' (registrada por '+q.nombre+')':'')); }
  L.push(SEP, '', '*DETALLE DE PRODUCTOS*');
  t.items.forEach((x,i)=>L.push('', '*'+(i+1)+'. '+x.desc+'*', 'SKU: '+x.sku, 'Cantidad: '+x.uds.toLocaleString('es-CL')+' und.', 'Precio unitario: '+clp(trPrecio(x)), 'Total línea: '+clp(trSub(x)), 'Estado: '+estado));
  { const T = trTot(t); L.push('', SEP, '*TOTAL UNIDADES: '+t.items.reduce((a,x)=>a+x.uds,0).toLocaleString('es-CL')+'*', 'Neto: '+clp(T.neto), 'IVA 19%: '+clp(T.iva), '*TOTAL: '+clp(T.total)+'*', SEP); }
  const pie = [e.razon, e.web].filter(Boolean).join(' - ').toUpperCase(); if (pie) L.push('', '_'+pie+'_');
  if (t.estado!=='porautorizar' && !t.externo){ const u = yo()||{}; L.push('', '👉 *Cargar con un toque:* '+qrUrl(qrCodificarSync({k:'tr', v:1, id:'w-'+t.id, ts:Date.now(), de:{id:DB.actual, n:u.nombre||'', r:u.ruta||'', rol:u.rol||''}, d:trObjQR(t)}))); }
  return L.join('\n');
}
/* Lee un traspaso desde el mensaje de WhatsApp (formato de texto) o desde el código antiguo «#RT:» */
function leerTraspaso(txt){
  const viejo = leerCodigoTraspaso(txt); if (viejo) return viejo;
  const t = String(txt||'').replace(/\r/g,'');
  const nro = (t.match(/TRASPASO\s+N[°ºo]?\.?\s*\*?\s*([A-Z0-9][A-Z0-9-]*)/i)||[])[1]; if (!nro) return null;
  const sec = n => { const i = t.search(new RegExp('\\*\\s*'+n+'\\s*\\*','i')); return i<0 ? '' : t.slice(i, i+500); };
  const campo = (x,k) => ((x.match(new RegExp('^\\s*'+k+'\\s*:\\s*(.+)$','mi'))||[])[1]||'').trim();
  const o = sec('ORIGEN').split(/\*\s*DESTINO\s*\*/i)[0], d = sec('DESTINO').split(/DETALLE DE PRODUCTOS/i)[0];
  const fm = t.match(/Fecha:\s*(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/), hm = t.match(/Hora:\s*(\d{1,2}):(\d{2})/);
  const fecha = fm ? new Date(+fm[3], +fm[2]-1, +fm[1], hm?+hm[1]:12, hm?+hm[2]:0).toISOString() : new Date().toISOString();
  const items = []; const re = /\*\s*\d+\.\s*([^*\n]+?)\s*\*\s*\n\s*SKU:\s*(\S+)\s*\n\s*Cantidad:\s*([\d.,]+)[^\n]*(?:\n\s*Precio unitario:\s*\$?\s*([\d.]+))?/gi; let m;
  while ((m = re.exec(t))) items.push([m[2], Number(m[3].replace(/[.,]/g,''))||0, m[1].trim(), m[4]!=null ? Number(m[4].replace(/\./g,'')) : null]);
  const oRuta = campo(o,'Ruta');
  return {v:2, id:'tr:'+norm(oRuta)+':'+nro, n:nro, f:fecha, o:{nombre:campo(o,'(?:Gestor|Realiza el traspaso)'), ruta:oRuta, rut:campo(o,'RUT')}, d:{nombre:campo(d,'(?:Gestor|Recibe)'), ruta:campo(d,'Ruta'), rut:campo(d,'RUT')}, i:items, t:campo(t,'Nota'), motivo:campo(t,'Motivo')};
}
function urlWaTraspaso(t){ const v = vend(t.destinoId); const f = v?.fono && esCelular(v.fono) ? fonoDig(v.fono) : ''; return 'https://wa.me/'+f+'?text='+encodeURIComponent(textoTraspaso(t)); }
function trDestino(){
  if (trSt.destino==='__self'){ const o = vend(trOri())||yo(); return o ? {id:'', nombre:o.nombre, ruta:o.ruta||'', rut:o.rut||'', mismo:true} : null; }
  if (trSt.destino==='__ext'){ const e = trSt.ext||{}; const nombre = String(e.nombre||'').trim(); if (!nombre) return null; return {id:'', nombre, ruta:String(e.ruta||'').trim().toUpperCase(), rut:String(e.rut||'').trim()}; }
  const d = vend(trSt.destino); return d ? {id:d.id, nombre:d.nombre, ruta:d.ruta||'', rut:d.rut||''} : null;
}
/* 2.112: autorización de traspasos. Reglas automáticas; si no se cumplen queda «Por autorizar» (sin mover stock) hasta que el administrador lo apruebe
   aquí mismo o con un código de 6 dígitos enviado por WhatsApp. */
const TR_AUT0 = {on:true, monto:150000, mismaRuta:true, rutas:[], diario:0};
const trAut = () => Object.assign({}, TR_AUT0, DB.trAut||{});
function trReglaAuto(t){
  const R = trAut(), tot = trTot(t).total, ro = norm(t.origen?.ruta), rd = norm(t.destino?.ruta);
  if (!R.on) return {ok:true, regla:'Autorización automática siempre'};
  if (esAdmin()) return {ok:true, regla:'Creado por el administrador'};
  if (t.ajuste) return {ok:true, regla:'Ajuste del administrador'};
  if (R.mismaRuta && ro && ro===rd) return {ok:true, regla:'Misma ruta ('+t.origen.ruta+')'};
  if ((R.rutas||[]).some(par=>{ const [a,b] = par.split('-').map(norm); return (a===ro && b===rd) || (a===rd && b===ro); })) return {ok:true, regla:'Rutas autorizadas '+t.origen.ruta+' ↔ '+t.destino.ruta};
  if (R.diario){ const hoyTot = trLista().filter(x=>x.origenId===t.origenId && x.id!==t.id && fechaLocal(x.fecha)===hoy() && ['enviado','recibido'].includes(x.estado)).reduce((a,x)=>a+trTot(x).total,0);
    if (hoyTot + tot > R.diario) return {ok:false, motivo:'Supera el tope diario de '+clp(R.diario)+' (hoy lleva '+clp(hoyTot)+')'}; }
  if (R.monto && tot <= R.monto) return {ok:true, regla:'Bajo '+clp(R.monto)};
  return {ok:false, motivo:'Supera '+clp(R.monto)+' (vale '+clp(tot)+')'};
}
/* código de autorización: depende del número, el total y las unidades, así cualquier cambio lo invalida */
function trCodigoAut(t){ const base = 'RA-AUT|'+t.nro+'|'+Math.round(trTot(t).total)+'|'+t.items.map(x=>x.sku+':'+x.uds).join(','); let h = 2166136261; for (let i=0;i<base.length;i++){ h ^= base.charCodeAt(i); h = Math.imul(h, 16777619)>>>0; } return String(h % 1000000).padStart(6,'0'); }
function trAutorizar(t, modo){
  if (t.estado!=='porautorizar') return 'Este traspaso ya no está por autorizar.';
  const falta = t.items.find(x=>trLocal(t.origenId) && x.uds > (stkVer(t.origenId,x.sku).fisico||0));
  if (falta) return 'Ya no hay stock suficiente de «'+falta.desc+'» en el camión de '+t.origen.nombre+'. Edita el traspaso.';
  t.estado = 'enviado'; t.aut = {modo, por:DB.actual, fecha:new Date().toISOString(), regla: modo==='codigo'?'Código del administrador':'Autorizado por '+(yo()?.nombre||'administrador'), motivo:t.aut?.motivo};
  trMover(t, t.items, 1, 'autorizado'); guardar(); return '';
}
function trTextoSolicitud(t){
  const T = trTot(t);
  return ['*SOLICITUD DE AUTORIZACIÓN · TRASPASO '+t.nro+'*', t.origen.ruta+' '+t.origen.nombre+' → '+t.destino.ruta+' '+t.destino.nombre, 'Motivo: '+(t.motivo||'—')+(t.nota?' · '+t.nota:''), '',
    ...t.items.map(x=>'• '+x.desc+' · '+x.uds.toLocaleString('es-CL')+' un · '+clp(trSub(x))), '', 'Total: '+clp(T.total)+' · '+(t.aut?.motivo||''), '',
    'Para autorizar: en Rumbo → Traspasos → Recibir, pega este mensaje.', '#RTA:'+btoa(unescape(encodeURIComponent(JSON.stringify({n:t.nro, i:t.items.map(x=>[x.sku,x.uds,x.desc,trPrecio(x)]), o:t.origen, d:t.destino, t:Math.round(T.total)}))))].join('\n');
}
function trLeerSolicitud(txt){
  const m = String(txt||'').match(/#RTA:([A-Za-z0-9+/=]+)/); if (!m) return null;
  try { const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); return {nro:o.n, origen:o.o, destino:o.d, items:o.i.map(([sku,uds,desc,precio])=>({sku,uds,desc,precio}))}; } catch(e){ return null; }
}
const trAdminFono = () => { const a = DB.vendedores.find(v=>v.rol==='admin' && v.fono && esCelular(v.fono)); return a ? fonoDig(a.fono) : ''; };
let trSolSt = null;
function cardTrAutorizarExt(){
  if (!esAdmin()) return '';
  const o = trSolSt;
  return `<section class="card tra-ext"><div class="row between"><h2>Autorizar un traspaso de otro teléfono</h2><span class="tra-pill">Administrador</span></div>
    <p class="xs muted" style="margin:0">Pega la solicitud que te llegó por WhatsApp. La app te da un código de 6 dígitos para responder.</p>
    <textarea class="input" id="tra-pegar" rows="3" placeholder="Pega aquí el mensaje que empieza con «SOLICITUD DE AUTORIZACIÓN»"></textarea>
    <button class="btn" type="button" data-a="tra-leer">Leer solicitud</button>
    ${o?`<div class="tra-sol">${trRutaHtml(o.origen?.ruta, o.destino?.ruta)}<div class="trx-meta">${esc(o.origen?.nombre||'')} → ${esc(o.destino?.nombre||'')} · ${esc(o.nro)}</div>
      <ul class="tr-its">${o.items.map(x=>`<li>${fotoHtml(x.sku,36)}<span class="tr-it-d">${esc(x.desc)}</span><span class="tr-it-v"><b>${x.uds.toLocaleString('es-CL')} un</b><span>${clp(x.uds*(x.precio||0))}</span></span></li>`).join('')}</ul>
      <div class="trx-val"><span>Total</span><b>${clp(trTot(o).total)}</b></div>
      <div class="tra-cod"><span class="xs muted">Código de autorización</span><b class="tnum">${trCodigoAut(o).replace(/(\d{3})(\d{3})/,'$1 $2')}</b></div>
      <div class="row"><a class="btn primary" href="https://wa.me/?text=${encodeURIComponent('✅ Traspaso '+o.nro+' AUTORIZADO. Código: '+trCodigoAut(o))}" target="_blank" rel="noopener">Enviar código por WhatsApp</a><button class="btn ghost" type="button" data-a="tra-limpiar">Listo</button></div></div>`:''}
  </section>`;
}
function cardTrReglas(){
  if (!esAdmin()) return '';
  const R = trAut();
  return `<details class="card vc" data-pl="tr-reglas" ${plegAbierto('tr-reglas')?'open':''}><summary class="vc-sum"><span class="vc-ic" style="--c:#7C3AED" aria-hidden="true">🛡️</span><span class="vc-t"><b>Reglas de autorización</b><span class="xs muted">${R.on?'Automático '+[R.monto?'bajo '+clp(R.monto):'', R.mismaRuta?'misma ruta':'', (R.rutas||[]).length?plural(R.rutas.length,'par de rutas','pares de rutas'):'', R.diario?'tope diario '+clp(R.diario):''].filter(Boolean).join(' · '):'Apagado: todo se autoriza solo'}</span></span><span class="vc-fl" aria-hidden="true">›</span></summary>
    <div class="vc-cuerpo">
      <label class="tra-sw"><input type="checkbox" id="tra-on" ${R.on?'checked':''}><span><b>Pedir autorización</b><br><span class="xs muted">Los traspasos de vendedores que no cumplan las reglas quedan «Por autorizar» y no mueven stock hasta que los apruebes.</span></span></label>
      <div class="field"><label for="tra-monto">Se autoriza solo si vale hasta</label><input class="input num" id="tra-monto" inputmode="numeric" value="${R.monto||''}" placeholder="Ej: 150000"></div>
      <label class="tra-sw"><input type="checkbox" id="tra-misma" ${R.mismaRuta?'checked':''}><span><b>Siempre dentro de la misma ruta</b><br><span class="xs muted">Ej: C92 → C92 (otro camión o teléfono).</span></span></label>
      <div class="field"><label for="tra-rutas">Rutas que se autorizan siempre entre sí</label><input class="input" id="tra-rutas" value="${esc((R.rutas||[]).join(', '))}" placeholder="Ej: C88-C89, C89-C90"></div>
      <div class="field"><label for="tra-diario">Tope diario por vendedor (opcional)</label><input class="input num" id="tra-diario" inputmode="numeric" value="${R.diario||''}" placeholder="Sin tope"></div>
      <p class="xs muted" style="margin:0">El administrador siempre se autoriza solo. En los teléfonos de los vendedores, entra una vez como administrador para que tomen estas reglas.</p>
    </div></details>`;
}
function enviarTraspaso(){
  const ted = trEdTr(), oid = trOri(), u = vend(oid) || yo(), d = ted && ted.estado==='recibido' ? {id:ted.destinoId, nombre:ted.destino.nombre, ruta:ted.destino.ruta||'', rut:ted.destino.rut||''} : trDestino();
  if (!d) return toast(trSt.destino==='__ext' ? 'Escribe el nombre del vendedor que recibe.' : 'Elige el vendedor que recibe.');
  if (d.id===oid) return toast('El destino no puede ser el mismo vendedor que envía.');
  const its = Object.entries(trSt.items).map(([sku,x])=>{ const p = prod(sku); return p && x.cant>0 ? {sku, desc:p.desc, uds:Math.floor(x.cant), precio:Number(p.precio)||0} : null; }).filter(Boolean);
  if (!its.length) return toast('Agrega al menos un producto con cantidad.');
  const falta = trSt.ajuste && esAdmin() ? null : its.find(x=>x.uds > trDisp(x.sku));
  if (falta) return toast('No hay stock suficiente de '+falta.desc+' en el camión de '+u.nombre+' (disponible '+trDisp(falta.sku).toLocaleString('es-CL')+' un, pediste '+falta.uds.toLocaleString('es-CL')+' un).', 6000);
  if (ted){
    if (ted.estado==='recibido' && trLocal(ted.destinoId)){
      const sk = new Set([...ted.items.map(x=>x.sku), ...its.map(x=>x.sku)]);
      for (const k of sk){ const ant = ted.items.find(x=>x.sku===k)?.uds||0, nue = its.find(x=>x.sku===k)?.uds||0, fis = stkVer(ted.destinoId,k).fisico||0;
        if (fis - ant + nue < 0) return toast('«'+(prod(k)?.desc||k)+'»: '+ted.destino.nombre+' ya no tiene ese stock (tiene '+fis.toLocaleString('es-CL')+' un y se le quitarían '+(ant-nue).toLocaleString('es-CL')+'). Corrige primero su stock.', 8000); }
    }
    trMover(ted, ted.items, -1, 'edición: se devuelve');
    ted.items = its; ted.destinoId = d.id; ted.destino = {nombre:d.nombre, ruta:d.ruta, rut:d.rut};
    ted.motivo = trSt.motivo||TR_MOTIVOS[0]; ted.nota = String(trSt.nota||'').trim(); ted.editado = (ted.editado||0)+1; ted.fechaEdit = new Date().toISOString(); ted.editadoPor = DB.actual;
    trMover(ted, its, 1, 'editado');
    guardar(); trSt = {tab:'historial', destino:'', q:'', items:{}, nota:'', motivo:TR_MOTIVOS[0], ultimo:ted.id};
    render(); toast('Traspaso '+ted.nro+' corregido y el stock quedó ajustado. '+(ted.estado==='enviado'?'Vuelve a enviarlo por WhatsApp a '+d.nombre+' y avísale que usa el nuevo mensaje.':'Avísale a '+d.nombre+' si necesita corregir su copia.'), 9000); return;
  }
  DB.seqTr = (DB.seqTr||0)+1;
  const ahora = new Date(), ymd = ahora.getFullYear()+String(ahora.getMonth()+1).padStart(2,'0')+String(ahora.getDate()).padStart(2,'0');
  const t = {id:uid(), nro:'TR-'+ymd+'-'+String(DB.seqTr).padStart(4,'0'), fecha:ahora.toISOString(), origenId:oid, origen:{nombre:u.nombre, ruta:u.ruta||'', rut:u.rut||''}, destinoId:d.id, destino:{nombre:d.nombre, ruta:d.ruta, rut:d.rut}, items:its, ajuste:!!(trSt.ajuste&&esAdmin()), motivo:trSt.motivo||TR_MOTIVOS[0], nota:String(trSt.nota||'').trim(), estado:'enviado'};
  const ra = trReglaAuto(t);
  if (!ra.ok){ t.estado = 'porautorizar'; t.aut = {pend:true, motivo:ra.motivo}; trLista().push(t); guardar();
    trSt = {tab:'historial', destino:'', q:'', items:{}, nota:'', motivo:TR_MOTIVOS[0], ultimo:t.id};
    render(); toast('Traspaso '+t.nro+' queda POR AUTORIZAR: '+ra.motivo+'. El stock no se mueve hasta que el administrador lo apruebe.', 8000); return; }
  t.aut = {modo:'auto', regla:ra.regla, fecha:t.fecha};
  trMover(t, its, 1, d.id ? 'a '+d.nombre : 'a '+d.nombre+' (otro teléfono)');
  trLista().push(t); guardar();
  const directo = trDirecto(); if (directo) cerrarTraspaso(t,'recibido');
  trSt = {tab:'historial', destino:'', q:'', items:{}, nota:'', motivo:TR_MOTIVOS[0], ultimo:t.id};
  render(); toast(directo ? 'Traspaso '+t.nro+' listo: el stock ya pasó de '+(u.ruta||u.nombre)+' a '+(d.ruta||d.nombre)+'.' : 'Traspaso '+t.nro+' registrado. Envíalo por WhatsApp a '+d.nombre+'.', 6000);
}
function cerrarTraspaso(t, estado, rec){
  if (t.estado!=='enviado') return;
  const dl = trLocal(t.destinoId);
  if (estado==='recibido'){ t.items.forEach(x=>{ const r = rec && rec[x.sku]!=null ? Math.max(0, Math.min(x.uds, Math.floor(rec[x.sku]))) : x.uds, dif = x.uds - r;
      if (dl) movStock(t.destinoId, x.sku, 'traspaso-entrada', r, -x.uds, t.id, dif?'recibido '+r+' de '+x.uds:'recibido');
      if (dif && trLocal(t.origenId)) movStock(t.origenId, x.sku, 'traspaso-diferencia', dif, 0, t.id, 'no llegó al destino: vuelve'); });
    if (rec){ t.recibido = Object.fromEntries(t.items.map(x=>[x.sku, rec[x.sku]!=null ? Math.max(0, Math.min(x.uds, Math.floor(rec[x.sku]))) : x.uds])); t.dif = t.items.filter(x=>t.recibido[x.sku]<x.uds).length; } }
  else t.items.forEach(x=>{ if (dl) movStock(t.destinoId, x.sku, 'traspaso-'+estado, 0, -x.uds, t.id, estado); movStock(t.origenId, x.sku, 'traspaso-'+estado, x.uds, 0, t.id, 'devuelto'); });
  t.estado = estado; t.fin = {fecha:new Date().toISOString(), por:DB.actual}; guardar();
}
function recibirPegado(txt){
  const o = leerTraspaso(txt);
  if (!o) return {error:'No reconocí el traspaso. Pega el mensaje completo, desde «TRASPASO N°» hasta el final.'};
  return recibirObj(o);
}
function recibirObj(o){
  const u = yo();
  if (!o.i.length) return {error:'El mensaje no trae productos (faltan las líneas SKU y Cantidad).'};
  const ya = trLista().find(t=>t.id===o.id || (t.nro===o.n && norm(t.origen?.ruta)===norm(o.o?.ruta) && (t.externo || t.destinoId===DB.actual)));
  if (ya){ if (ya.estado==='enviado' && ya.destinoId===DB.actual){ cerrarTraspaso(ya,'recibido'); return {ok:ya}; } return {error:'Este traspaso ('+o.n+') ya estaba registrado como '+TR_EST[ya.estado][1].toLowerCase()+'.'}; }
  if (o.d?.ruta && u.ruta && norm(o.d.ruta)!==norm(u.ruta) && !esAdmin()) return {error:'Este traspaso es para la ruta '+o.d.ruta+', no para la tuya ('+u.ruta+').'};
  const items = [], no = [];
  o.i.forEach(([sku,uds,desc,pr])=>{ if (prod(sku)) items.push({sku, desc:prod(sku).desc, uds:Number(uds)||0, precio: pr!=null ? pr : (Number(prod(sku).precio)||0)}); else no.push(desc||sku); });
  if (!items.length) return {error:'Ninguno de los productos existe en tu catálogo.'};
  const t = {id:o.id, nro:o.n, fecha:o.f, origenId:'', origen:o.o||{nombre:'Otro vendedor',ruta:''}, destinoId:DB.actual, destino:{nombre:u.nombre, ruta:u.ruta||''}, items, motivo:o.motivo||'', nota:o.t||'', estado:'recibido', fin:{fecha:new Date().toISOString(), por:DB.actual}, externo:true};
  items.forEach(x=>movStock(DB.actual, x.sku, 'traspaso-entrada', x.uds, 0, t.id, 'de '+t.origen.nombre));
  trLista().push(t); guardar();
  return {ok:t, no};
}

/* 2.49: origen y destino con búsqueda, par de rutas y 4 fichas */
const trAdmOri = () => esAdmin() && !trEdTr();
function trPares(otros){
  const ori = trOri(), act = DB.vendedores.filter(v=>v.activo!==false);
  const fuentes = trAdmOri() ? act : act.filter(v=>v.id===ori);
  const pares = []; fuentes.forEach(o=>{ pares.push([o,null]); act.forEach(d=>{ if (o.id!==d.id) pares.push([o,d]); }); });
  const val = trSt.destino && trSt.destino!=='__ext' ? ori+'|'+trSt.destino : '';
  const opPar = ([o,d]) => d ? [o.id+'|'+d.id, (o.ruta||o.nombre)+' → '+(d.ruta||d.nombre)+'  ('+o.nombre+' → '+d.nombre+')'] : [o.id+'|__self', (o.ruta||o.nombre)+' → '+(o.ruta||o.nombre)+'  (misma ruta, otro teléfono o camión)'];
  const nm = v => (v.ruta?v.ruta+' ':'')+'· '+v.nombre;
  return `<div class="field"><label for="tr-par">Traspaso rápido (par de rutas)</label><select class="input" id="tr-par"><option value="">— Seleccionar par de rutas —</option>${pares.map(pp=>{ const [v,t] = opPar(pp); return `<option value="${esc(v)}" ${val===v?'selected':''}>${esc(t)}</option>`; }).join('')}</select></div>
  <div class="tr-od">
    <div class="field"><label for="tr-qo">Origen (quién realiza)</label><input class="input" id="tr-qo" type="search" autocomplete="off" ${trAdmOri()?'':'readonly'} value="${esc(trSt.qo!=null?trSt.qo:((vend(ori)||{}).nombre||''))}" placeholder="Buscar gestor origen…"><div class="tr-sug" id="tr-sug-o">${trSug('o')}</div></div>
    ${trAdmOri()?`<button type="button" class="btn sm tr-inv" data-a="tr-inv" aria-label="Invertir origen y destino" title="Invertir">⇄</button>`:''}
    <div class="field"><label for="tr-qd">Destino (quién recibe)</label><input class="input" id="tr-qd" type="search" autocomplete="off" value="${esc(trSt.qd!=null?trSt.qd:(trSt.destino==='__ext'?((trSt.ext||{}).nombre||''):trSt.destino==='__self'?((vend(ori)||{}).nombre||'')+' (misma ruta)':((vend(trSt.destino)||{}).nombre||'')))}" placeholder="Buscar gestor destino…"><div class="tr-sug" id="tr-sug-d">${trSug('d')}</div></div>
  </div>`;
}
function trSug(k){
  const ori = trOri(), q = norm(k==='o'?trSt.qo:trSt.qd);
  if (k==='o' && !trAdmOri()) return '';
  if (!q && !(k==='d' && !trSt.destino)) return '';
  const sel = k==='o' ? ori : trSt.destino;
  if (q && (vend(sel) && norm(vend(sel).nombre)===q)) return '';
  let L = DB.vendedores.filter(v=>v.activo!==false && v.id!==(k==='o'?trSt.destino:ori) && (!q || norm(v.nombre+' '+(v.ruta||'')).includes(q)));
  const items = L.slice(0,8).map(v=>`<button type="button" class="tr-op" data-a="tr-pick" data-k="${k}" data-id="${esc(v.id)}"><b>${esc(v.nombre)}</b><span class="xs muted">Ruta ${esc(v.ruta||'—')}</span></button>`);
  if (k==='d'){ const ov = vend(ori); if (ov) items.push(`<button type="button" class="tr-op" data-a="tr-pick" data-k="d" data-id="__self"><b>🔁 Misma ruta ${esc(ov.ruta||'')} (otro teléfono o camión)</b><span class="xs muted">Se envía por WhatsApp y se recibe pegando el mensaje</span></button>`); }
  if (k==='d') items.push(`<button type="button" class="tr-op" data-a="tr-pick" data-k="d" data-id="__ext"><b>➕ Otro vendedor (no está en esta app)</b><span class="xs muted">Escribe nombre y ruta</span></button>`);
  return items.join('') || '<div class="xs muted" style="padding:8px">Sin resultados.</div>';
}
const trDirecto = () => esAdmin() && !trEdTr() && trSt.destino && trSt.destino!=='__ext' && trLocal(trSt.destino) && trLocal(trOri()) && trSt.directo!==false;
function trDirectoOpc(ted){
  if (ted || !(esAdmin() && trSt.destino && trSt.destino!=='__ext' && trLocal(trSt.destino) && trLocal(trOri()))) return '';
  return `<label class="row" style="gap:8px;align-items:flex-start;margin:8px 0"><input type="checkbox" id="tr-directo" ${trSt.directo!==false?'checked':''} style="margin-top:3px"><span class="small"><b>Pasar el stock de inmediato</b> · las dos rutas están en esta app, así que no hace falta WhatsApp ni confirmar la recepción: el stock sale de ${esc((vend(trOri())||{}).ruta||'origen')} y entra a ${esc((vend(trSt.destino)||{}).ruta||'destino')} al confirmar.</span></label>`;
}
function trCuatro(ted){
  const o = vend(trOri()) || yo() || {}, rec = ted && ted.estado==='recibido';
  let d;
  if (rec) d = {nombre:ted.destino.nombre, ruta:ted.destino.ruta};
  else if (trSt.destino==='__ext') d = {nombre:(trSt.ext||{}).nombre, ruta:(trSt.ext||{}).ruta};
  else if (trSt.destino==='__self') d = {nombre:(o.nombre||'')+' (otro teléfono)', ruta:o.ruta};
  else d = vend(trSt.destino) || {};
  const f = (t,v,c) => `<div class="tr-ficha ${c||''}"><span>${t}</span><b>${esc(v||'—')}</b></div>`;
  return `<div class="tr-4">${f('Ruta origen',o.ruta)}${f('Gestor origen',o.nombre)}${f('Ruta destino',d.ruta,'d')}${f('Gestor destino',d.nombre,'d')}</div>`;
}
function filaTraspaso(t){
  const [, lbl] = TR_EST[t.estado], sale = t.origenId===DB.actual || (esAdmin() && trLocal(t.origenId)), uds = t.items.reduce((a,x)=>a+x.uds,0);
  const off = t.estado==='anulado' || t.estado==='rechazado', nuevo = !off && trEsNuevo(t);
  return `<li class="trx-c ${off?'off':''} ${nuevo?'nuevo':''}" style="--e:${TR_COLOR[t.estado]||'#9a988f'}">
    <div class="trx-top"><div style="min-width:0"><span class="trx-nro">${esc(t.nro)}</span> ${nuevo?'<span class="trx-tag">NUEVO</span>':''}${t.ajuste?' <span class="pill warn">Ajuste</span>':''}</div><span class="trx-est">${lbl}</span></div>
    ${trRutaHtml(t.origen.ruta, t.destino.ruta)}
    <div class="trx-meta">${esc(t.origen.nombre||'—')} → ${esc(t.destino.nombre||'—')} · ${fechaHoraCorta(t.fecha)} · <b>${uds.toLocaleString('es-CL')} un</b> en ${plural(t.items.length,'producto')}</div>
    <div class="trx-val"><span>Valor del traspaso</span><b>${clp(trTot(t).total)}</b></div>
    ${t.estado==='porautorizar'?`<div class="tra-box"><b>🛡️ Por autorizar</b><span class="xs">${esc(t.aut?.motivo||'Necesita autorización')}. El stock aún no se mueve.</span></div>`:t.aut&&!t.aut.pend?`<div class="tra-ok xs">🛡️ ${t.aut.modo==='auto'?'Autorizado automático':'Autorizado'} · ${esc(t.aut.regla||'')}${t.aut.modo!=='auto'&&t.aut.fecha?' · '+fechaHoraCorta(t.aut.fecha):''}</div>`:''}
    ${t.dif?`<div class="tra-box dif"><b>⚠ Recepción con diferencias</b><span class="xs">${t.items.filter(x=>t.recibido[x.sku]<x.uds).map(x=>esc(x.desc)+': llegaron '+t.recibido[x.sku]+' de '+x.uds).join(' · ')}. Lo que no llegó volvió a ${esc(t.origen.nombre||'origen')}.</span></div>`:''}
    ${trSt.recDif===t.id?`<div class="tra-rd"><b class="small">¿Cuánto llegó de cada producto?</b>${t.items.map(x=>`<label class="tra-rdl"><span>${esc(x.desc)} <span class="xs muted">envió ${x.uds}</span></span><input class="input num" type="number" inputmode="numeric" min="0" max="${x.uds}" data-trrec="${esc(x.sku)}" value="${x.uds}"></label>`).join('')}<div class="row"><button class="btn sm primary" type="button" data-a="tr-rec-ok" data-id="${esc(t.id)}">Confirmar lo recibido</button><button class="btn sm ghost" type="button" data-a="tr-rec-dif" data-id="">Cancelar</button></div></div>`:''}
    ${trFotos(t)}
    ${trLinea(t)}
    ${t.estado==='recibido'&&t.fin?`<div class="trx-meta">Recepción confirmada ${fechaHoraCorta(t.fin.fecha)}${vend(t.fin.por)&&t.fin.por!==t.destinoId?' · registrada por '+esc(vend(t.fin.por).nombre):''}</div>`:off&&t.fin?`<div class="trx-meta">${lbl} ${fechaHoraCorta(t.fin.fecha)} · el stock volvió a ${esc(t.origen.nombre||'quien envió')}</div>`:''}
    <details ${t.items.length<=3&&!off?'open':''}><summary>Ver ${t.items.length===1?'el producto':'los '+t.items.length+' productos'}</summary><ul class="tr-its">${t.items.map(x=>`<li>${fotoHtml(x.sku,40)}<span class="tr-it-d">${esc(x.desc)} <span class="xs muted">SKU ${esc(x.sku)} · ${clp(trPrecio(x))} c/u</span></span><span class="tr-it-v"><b>${x.uds.toLocaleString('es-CL')} un</b><span>${clp(trSub(x))}</span></span></li>`).join('')}</ul>${trTotHtml(t)}</details>
    ${trcHistHtml(t)}
    ${t.editado?`<p class="xs" style="margin:0"><span class="pill warn">Corregido ${t.editado>1?t.editado+' veces':''}</span> <span class="muted">Avísale al otro vendedor.</span></p>`:''}${t.motivo||t.nota?`<p class="xs muted" style="margin:0">${[t.motivo?'Motivo: '+esc(t.motivo):'', t.nota?'Nota: '+esc(t.nota):''].filter(Boolean).join(' · ')}</p>`:''}
    <div class="row tr-acc">${sale&&!t.externo&&t.estado==='enviado'?`<button class="btn sm primary" type="button" data-a="tr-qr" data-id="${esc(t.id)}">${QR_ICO}QR</button><button class="btn sm" type="button" data-a="qr-escanear">Escanear acuse</button>`:''}${t.externo&&t.estado==='recibido'?`<button class="btn sm" type="button" data-a="tr-acuse" data-id="${esc(t.id)}">${QR_ICO}QR de acuse</button>`:''}${sale&&!t.externo&&!off&&t.estado!=='porautorizar'?`<button class="btn sm ${t.id===trSt.ultimo?'primary':''}" type="button" data-a="tr-wa" data-id="${esc(t.id)}">Enviar por WhatsApp</button><button class="btn sm ghost" type="button" data-a="tr-img" data-id="${esc(t.id)}">Guardar imagen</button>`:''}<button class="btn sm ${t.id===trSt.ultimo?'primary':''}" type="button" data-a="tr-pdf" data-id="${esc(t.id)}">Compartir PDF</button><button class="btn sm ghost" type="button" data-a="tr-pdf-bajar" data-id="${esc(t.id)}">Descargar PDF</button>
      ${t.estado==='porautorizar'&&esAdmin()?`<button class="btn sm primary" type="button" data-a="tra-ok" data-id="${esc(t.id)}">Autorizar</button><button class="btn sm" type="button" data-a="tra-no" data-id="${esc(t.id)}">Rechazar</button>`:''}
      ${t.estado==='porautorizar'&&!esAdmin()&&sale?`<a class="btn sm primary" href="https://wa.me/${trAdminFono()}?text=${encodeURIComponent(trTextoSolicitud(t))}" target="_blank" rel="noopener">Pedir autorización</a><button class="btn sm" type="button" data-a="tra-qr" data-id="${esc(t.id)}">${QR_ICO}QR de solicitud</button><button class="btn sm" type="button" data-a="qr-escanear">Escanear autorización</button><span class="tra-in"><input class="input" id="tra-c-${esc(t.id)}" inputmode="numeric" maxlength="7" placeholder="Código"><button class="btn sm" type="button" data-a="tra-cod" data-id="${esc(t.id)}">Validar</button></span>`:''}
      ${t.estado==='porautorizar'&&(sale||esAdmin())?`<button class="btn sm ghost" type="button" data-a="tra-anular" data-id="${esc(t.id)}">Anular</button>`:''}
      ${t.estado==='enviado'&&(t.destinoId===DB.actual||(esAdmin()&&trLocal(t.destinoId)))?`<button class="btn sm" type="button" data-a="tr-rec-dif" data-id="${esc(t.id)}">Llegó distinto</button><button class="btn sm primary" type="button" data-a="tr-recibir" data-id="${esc(t.id)}">Confirmar recepción</button><button class="btn sm" type="button" data-a="tr-rechazar" data-id="${esc(t.id)}">Rechazar</button>`:''}
      ${trcPuede(t)?`<button class="btn sm" type="button" data-a="trc-abrir" data-id="${esc(t.id)}">🛠 Corregir (ruta o productos)</button>`:trEditable(t)?`<button class="btn sm" type="button" data-a="tr-editar" data-id="${esc(t.id)}">Editar</button>`:''}
      ${t.estado==='enviado'&&sale&&!t.destinoId?`<button class="btn sm" type="button" data-a="tr-entregado" data-id="${esc(t.id)}">Marcar como recibido</button>`:''}
      ${t.estado==='enviado'&&(sale||esAdmin())?`<button class="btn sm ghost" type="button" data-a="tr-anular" data-id="${esc(t.id)}">Anular y devolver stock</button>`:''}</div>
  </li>`;
}
/* ===== Historial de traspasos por día (2.162) =====
   Días plegables con su resumen (cantidad, unidades, valor, enviados/recibidos, por recibir), filas compactas que se
   expanden con un toque, filtros, buscador, período, «Contraer todo / Expandir» y resumen del día por WhatsApp.
   Lo que eliges (días abiertos, filtros, vista) queda guardado en este teléfono. */
let trH = (()=>{ const d = {f:'todos', per:'30', q:'', det:false}; try { return Object.assign(d, JSON.parse(localStorage.getItem(KEY+'_trh')||'{}'), {q:''}); } catch(_){ return d; } })();
const trHGuardar = () => { try { localStorage.setItem(KEY+'_trh', JSON.stringify({f:trH.f, per:trH.per, det:trH.det})); } catch(_){} };
let trDiasAb = (()=>{ try { return JSON.parse(localStorage.getItem(KEY+'_trdia')||'{}'); } catch(_){ return {}; } })();
const trDiasGuardar = () => { try { const k = Object.keys(trDiasAb).sort().slice(-120), o = {}; k.forEach(x=>o[x]=trDiasAb[x]); trDiasAb = o; localStorage.setItem(KEY+'_trdia', JSON.stringify(o)); } catch(_){} };
const trExp = new Set();
const trDir = t => t.origenId===DB.actual ? 'sal' : t.destinoId===DB.actual ? 'ent' : 'otro';
const trOff = t => t.estado==='anulado' || t.estado==='rechazado';
const trPendT = t => t.estado==='enviado' || t.estado==='porautorizar';
const trUds = t => t.items.reduce((a,x)=>a+x.uds,0);
const TRH_F = [['todos','Todos'],['sal','Enviados'],['ent','Recibidos'],['pend','Por recibir'],['off','Anulados']];
const trHFiltro = (t, f) => f==='sal' ? trDir(t)==='sal' : f==='ent' ? trDir(t)==='ent' : f==='pend' ? trPendT(t) : f==='off' ? trOff(t) : true;
function trDiaEtq(d){
  const h = hoy(), ay = fechaLocal(new Date(Date.now()-864e5).toISOString());
  if (d===h) return ['Hoy', fechaDMA(d)]; if (d===ay) return ['Ayer', fechaDMA(d)];
  const f = new Date(d+'T12:00:00'), w = f.toLocaleDateString('es-CL',{weekday:'long'});
  return [w.charAt(0).toUpperCase()+w.slice(1)+' '+f.getDate(), f.toLocaleDateString('es-CL',{day:'numeric',month:'long'})+(f.getFullYear()!==new Date().getFullYear()?' de '+f.getFullYear():'')];
}
function trDiaStats(L){
  const v = L.filter(t=>!trOff(t));
  return {n:L.length, uds:v.reduce((a,t)=>a+trUds(t),0), val:v.reduce((a,t)=>a+trTot(t).total,0),
    sal:v.filter(t=>trDir(t)==='sal'), ent:v.filter(t=>trDir(t)==='ent'), pend:L.filter(trPendT).length, off:L.filter(trOff).length};
}
function trMini(t){
  const off = trOff(t), d = trDir(t), [, lbl] = TR_EST[t.estado], nuevo = !off && trEsNuevo(t);
  const flecha = d==='sal' ? '↑' : d==='ent' ? '↓' : '⇄', dtx = d==='sal' ? 'Enviado' : d==='ent' ? 'Recibido' : 'Entre rutas';
  return `<li class="trmini ${off?'off':''} ${nuevo?'nuevo':''}" style="--e:${TR_COLOR[t.estado]||'#9a988f'}"><button type="button" class="trmini-b" data-a="tr-exp" data-id="${esc(t.id)}" aria-expanded="false" aria-label="${esc(t.nro)}, ${dtx}, ${lbl}. Ver detalle">
    <span class="trmini-d ${d}" aria-hidden="true">${flecha}</span>
    <span class="trmini-m"><span class="trmini-l1"><b>${esc(t.nro)}</b><span class="trmini-h">${hora(t.fecha)}</span>${nuevo?'<span class="trx-tag">NUEVO</span>':''}</span><span class="trmini-l2">${trChip(t.origen.ruta)}<span aria-hidden="true">→</span>${trChip(t.destino.ruta)}<span class="trmini-n">${esc(d==='sal'?t.destino.nombre:d==='ent'?t.origen.nombre:(t.origen.nombre+' → '+t.destino.nombre))}</span></span></span>
    <span class="trmini-v"><b>${clp(trTot(t).total)}</b><small>${trUds(t).toLocaleString('es-CL')} un · ${plural(t.items.length,'prod.','prod.')}</small><span class="trmini-e">${lbl}</span></span></button></li>`;
}
function trFila(t){
  /* abiertos: el recién enviado (para mandar QR o WhatsApp), el que estás recibiendo con diferencias y los que abriste */
  const fresco = t.estado==='enviado' && trEsNuevo(t) && !trH.cerrados?.has(t.id);
  if (!trH.det && !trExp.has(t.id) && !fresco && t.id!==trSt.ultimo && t.id!==trSt.recDif) return trMini(t);
  return filaTraspaso(t).replace(/(<span class="trx-est">[^<]*<\/span>)/, `$1<button type="button" class="trx-min" data-a="tr-exp" data-id="${esc(t.id)}" aria-expanded="true" aria-label="Minimizar ${esc(t.nro)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></button>`);
}
function trDiaAbierto(d, L){
  if (L.some(t=>t.id===trSt.ultimo)) return true;
  if (trH.q) return true;
  if (trDiasAb[d]!=null) return trDiasAb[d]===1;
  return d===hoy() || L.some(trPendT);
}
function trDiaHtml(d, L){
  const [t1, t2] = trDiaEtq(d), s = trDiaStats(L), ab = trDiaAbierto(d, L);
  const sal = s.sal.reduce((a,t)=>a+trUds(t),0), ent = s.ent.reduce((a,t)=>a+trUds(t),0);
  return `<details class="trd ${d===hoy()?'hoy':''}" data-trd="${d}" ${ab?'open':''}><summary>
    <span class="trd-f"><b>${esc(t1)}</b><small>${esc(t2)}</small></span>
    <span class="trd-s"><span class="trd-n">${plural(s.n,'traspaso')}</span>${s.sal.length?`<span class="trd-io sal" title="Enviado">↑ ${sal.toLocaleString('es-CL')} un</span>`:''}${s.ent.length?`<span class="trd-io ent" title="Recibido">↓ ${ent.toLocaleString('es-CL')} un</span>`:''}${s.pend?`<span class="trd-p">${s.pend} por recibir</span>`:''}${s.off?`<span class="trd-o">${s.off} anulado${s.off>1?'s':''}</span>`:''}</span>
    <span class="trd-v"><b>${clp(s.val)}</b><small>${s.uds.toLocaleString('es-CL')} un</small></span>
    <span class="trd-ch" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></summary>
    <ul class="cob-lista trd-ls">${L.map(trFila).join('')}</ul>
    <div class="trd-acc"><button class="btn sm ghost" type="button" data-a="trd-wa" data-d="${d}">${WA_ICO}Resumen del día por WhatsApp</button>${L.length>1?`<button class="btn sm ghost" type="button" data-a="trd-exp" data-d="${d}">${L.every(t=>trExp.has(t.id))?'Minimizar todos':'Ver todos en detalle'}</button>`:''}</div></details>`;
}
function trHistorial(){
  const desde = trH.per==='todo' ? 0 : Date.now() - Number(trH.per)*864e5, q = norm(trH.q);
  const base = trVisibles().filter(t=>new Date(t.fecha).getTime()>=desde).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const bq = q ? base.filter(t=>norm([t.nro, t.origen.nombre, t.destino.nombre, t.origen.ruta, t.destino.ruta, t.motivo, t.nota, ...t.items.map(x=>x.desc+' '+x.sku)].join(' ')).includes(q)) : base;
  const lista = bq.filter(t=>trHFiltro(t, trH.f)), S = trDiaStats(lista);
  const dias = {}; lista.forEach(t=>{ (dias[fechaLocal(t.fecha)] ||= []).push(t); });
  const keys = Object.keys(dias).sort().reverse(), lim = fechaLocal(new Date(Date.now()-31*864e5).toISOString());
  const recientes = keys.filter(d=>d>=lim), viejos = keys.filter(d=>d<lim), meses = {};
  viejos.forEach(d=>(meses[d.slice(0,7)] ||= []).push(d));
  const salU = S.sal.reduce((a,t)=>a+trUds(t),0), entU = S.ent.reduce((a,t)=>a+trUds(t),0);
  return `<section class="trh">
    <div class="trh-bus"><label class="sr-only" for="trh-q">Buscar traspaso</label><input class="input" id="trh-q" type="search" value="${esc(trH.q)}" placeholder="Buscar N°, vendedor, ruta o producto" autocomplete="off"></div>
    <div class="trh-bar">
      <div class="chips trh-f" role="group" aria-label="Filtrar">${TRH_F.map(([k,t])=>{ const n = bq.filter(x=>trHFiltro(x,k)).length; return `<button class="chip" type="button" data-a="trh-f" data-v="${k}" aria-pressed="${trH.f===k}">${t}${k!=='todos'&&n?` · ${n}`:''}</button>`; }).join('')}</div>
      <div class="seg trh-per" role="group" aria-label="Período">${[['7','7 días'],['30','30 días'],['90','90 días'],['todo','Todo']].map(([k,t])=>`<button type="button" data-a="trh-per" data-v="${k}" aria-pressed="${trH.per===k}">${t}</button>`).join('')}</div>
      <div class="trh-kpi"><div><small>Traspasos</small><b>${S.n}</b></div><div><small>↑ Enviado</small><b>${salU.toLocaleString('es-CL')} un</b></div><div><small>↓ Recibido</small><b>${entU.toLocaleString('es-CL')} un</b></div><div><small>Valor</small><b>${clp(S.val)}</b></div></div>
      <div class="row between trh-ctl"><span class="xs muted">${plural(keys.length,'día')}${S.pend?' · <b style="color:var(--warn-strong)">'+S.pend+' por recibir</b>':''}</span><span class="row" style="gap:6px"><button class="btn sm" type="button" data-a="trh-todo" data-v="0">Contraer todo</button><button class="btn sm" type="button" data-a="trh-todo" data-v="1">Expandir días</button><button class="btn sm ${trH.det?'primary':''}" type="button" data-a="trh-det" aria-pressed="${trH.det}">${trH.det?'Vista compacta':'Vista detallada'}</button></span></div>
    </div>
    <div class="trh-ls">${keys.length ? recientes.map(d=>trDiaHtml(d, dias[d])).join('') + Object.keys(meses).sort().reverse().map(m=>{ const ds = meses[m], todos = ds.flatMap(d=>dias[d]), st = trDiaStats(todos), f = new Date(m+'-15T12:00:00'), nm = f.toLocaleDateString('es-CL',{month:'long',year:'numeric'});
        return `<details class="trd trmes" data-trd="m-${m}" ${trDiasAb['m-'+m]===1||trH.q?'open':''}><summary><span class="trd-f"><b>${esc(nm.charAt(0).toUpperCase()+nm.slice(1))}</b><small>${plural(ds.length,'día')}</small></span><span class="trd-s"><span class="trd-n">${plural(st.n,'traspaso')}</span></span><span class="trd-v"><b>${clp(st.val)}</b><small>${st.uds.toLocaleString('es-CL')} un</small></span><span class="trd-ch" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span></summary><div class="trmes-c">${ds.map(d=>trDiaHtml(d, dias[d])).join('')}</div></details>`; }).join('')
      : `<div class="card"><div class="empty"><h3>${base.length?'Sin resultados':'Sin traspasos'}</h3><p>${base.length?'Prueba con otro filtro, período o búsqueda.':'Los traspasos que envíes o recibas aparecen aquí.'}</p></div></div>`}</div>
  </section>`;
}
function trTextoDia(d){
  const L = trVisibles().filter(t=>fechaLocal(t.fecha)===d).sort((a,b)=>a.fecha.localeCompare(b.fecha)), s = trDiaStats(L), [t1, t2] = trDiaEtq(d), u = yo();
  const R = ['*TRASPASOS · '+t1.toUpperCase()+(t1===t2?'':' ('+t2+')')+'*', (u?.ruta?'Ruta '+u.ruta+' · ':'')+(u?.nombre||''), ''];
  L.forEach(t=>{ const [, lbl] = TR_EST[t.estado]; R.push((trDir(t)==='sal'?'↑ ':trDir(t)==='ent'?'↓ ':'⇄ ')+'*'+t.nro+'* '+hora(t.fecha)+' · '+(t.origen.ruta||'')+' → '+(t.destino.ruta||'')+' · '+trUds(t).toLocaleString('es-CL')+' un · '+clp(trTot(t).total)+' · '+lbl); });
  R.push('', 'Total: *'+plural(s.n,'traspaso')+'* · '+s.uds.toLocaleString('es-CL')+' un · *'+clp(s.val)+'*');
  if (s.sal.length) R.push('Enviado: '+s.sal.reduce((a,t)=>a+trUds(t),0).toLocaleString('es-CL')+' un'); if (s.ent.length) R.push('Recibido: '+s.ent.reduce((a,t)=>a+trUds(t),0).toLocaleString('es-CL')+' un');
  if (s.pend) R.push('⚠ '+s.pend+' por recibir');
  return R.join('\n');
}
/* el día queda como lo dejaste (se guarda al tocar el título, no al redibujar) */
document.addEventListener('click', e=>{ const sm = e.target.closest && e.target.closest('details.trd > summary'); if (!sm) return; const d = sm.parentElement; trDiasAb[d.dataset.trd] = d.open ? 0 : 1; trDiasGuardar(); }, true);
function trHAccion(a, el){
  switch (a){
    case 'tr-exp': { const id = el.dataset.id; if (el.getAttribute('aria-expanded')==='true'){ trExp.delete(id); (trH.cerrados ||= new Set()).add(id); } else { trExp.add(id); trH.cerrados?.delete(id); } if (trSt.ultimo===id && !trExp.has(id)) trSt.ultimo = null; render(); return true; }
    case 'trh-f': trH.f = el.dataset.v; trHGuardar(); render(); return true;
    case 'trh-per': trH.per = el.dataset.v; trHGuardar(); render(); return true;
    case 'trh-det': trH.det = !trH.det; if (!trH.det){ trExp.clear(); trSt.ultimo = null; } trHGuardar(); render(); return true;
    case 'trh-todo': { const v = +el.dataset.v; document.querySelectorAll('details.trd').forEach(d=>{ trDiasAb[d.dataset.trd] = v; }); if (!v){ trExp.clear(); trSt.ultimo = null; trH.cerrados = new Set(trVisibles().map(t=>t.id)); } trDiasGuardar(); render(); return true; }
    case 'trd-exp': { const L = trVisibles().filter(t=>fechaLocal(t.fecha)===el.dataset.d), todos = L.every(t=>trExp.has(t.id)); L.forEach(t=>todos ? trExp.delete(t.id) : trExp.add(t.id)); render(); return true; }
    case 'trd-wa': window.open('https://wa.me/?text='+encodeURIComponent(trTextoDia(el.dataset.d)), '_blank', 'noopener'); return true;
  }
  return false;
}

function vTraspasos(){
  const u = yo(); if (!u) return sinVendedor();
  const otros = DB.vendedores.filter(v=>v.id!==trOri() && (v.activo!==false || v.id===trSt.destino));
  const pend = trPend();
  const nAut = trLista().filter(t=>t.estado==='porautorizar' && (esAdmin() || t.origenId===DB.actual)).length;
  const tabs = [['nuevo','Enviar'],['recibir','Recibir'+(pend.length+nAut?' ('+(pend.length+nAut)+')':'')],['historial','Historial']];
  let cuerpo = '';
  if (trSt.tab==='nuevo'){
    const q = norm(trSt.q), ted = trEdTr();
    if (trSt.editId && !ted){ trSt.editId = null; }
    const ajuste = !!(trSt.ajuste && esAdmin()), conStock = ajuste ? DB.productos.slice() : DB.productos.filter(p=>trDisp(p.sku)>0);
    const lista = conStock.filter(p=>!q || norm(p.sku+' '+p.desc).includes(q)).slice(0,60);
    const sel = Object.entries(trSt.items).filter(([,x])=>x.cant>0);
    cuerpo = `${ted?`<section class="card" style="border-color:var(--accent)"><div class="row between"><div><h2>Editando ${esc(ted.nro)}</h2><p class="xs muted" style="margin:2px 0 0">Cambia productos, cantidades, destino, motivo o nota. El número del traspaso se mantiene.</p></div><button class="btn sm" type="button" data-a="tr-ed-cancel">Cancelar edición</button></div></section>`:''}<section class="card"><h2>1. Origen y destino</h2>
      ${ted&&ted.estado==='recibido'?`<p class="notice small">Ya fue recibido por <b>${esc(ted.destino.nombre)}</b>: el destino no se puede cambiar. Al guardar se ajusta el stock de ambos.</p>`:trPares(otros)}
      ${trCuatro(ted)}
      ${trSt.destino==='__self'&&!ted?`<p class="notice small">Traspaso dentro de la misma ruta: el stock sale de este teléfono al confirmar. Envía el mensaje por WhatsApp y, en el otro teléfono, pégalo en <b>Recibir</b> para sumarlo.</p>`:''}
      ${trDirectoOpc(ted)}
      ${trSt.destino==='__ext'?`<div class="form-grid"><div class="field" style="grid-column:1/-1"><label for="tr-ext-n">Nombre del vendedor que recibe</label><input class="input" id="tr-ext-n" value="${esc((trSt.ext||{}).nombre||'')}" placeholder="Ej.: Matías Montt"></div><div class="field"><label for="tr-ext-r">Ruta</label><input class="input" id="tr-ext-r" autocapitalize="characters" value="${esc((trSt.ext||{}).ruta||'')}" placeholder="C91"></div><div class="field"><label for="tr-ext-u">RUT (opcional)</label><input class="input" id="tr-ext-u" value="${esc((trSt.ext||{}).rut||'')}" placeholder="12.345.678-9"></div></div><p class="xs muted">Sale de ${esc((vend(trOri())||{}).nombre||'tu')} camión y queda registrado. Envíale el mensaje por WhatsApp para que lo reciba en su app.</p>`:''}
      <div class="field"><label for="tr-motivo">Motivo</label><select class="input" id="tr-motivo">${TR_MOTIVOS.map(m=>`<option ${m===trSt.motivo?'selected':''}>${m}</option>`).join('')}</select></div>
      <div class="field"><label for="tr-nota">Nota (opcional)</label><input class="input" id="tr-nota" value="${esc(trSt.nota)}" placeholder="Ej.: préstamo para cliente de la C88"></div></section>
    <section class="card"><h2>2. Productos</h2><p class="xs muted">Solo aparecen los productos que hay en el camión de ${esc((vend(trOri())||{}).nombre||'quien envía')}.</p>
      ${esAdmin()?`<label class="row" style="gap:8px;align-items:flex-start;margin:6px 0"><input type="checkbox" id="tr-ajuste" ${trSt.ajuste?'checked':''} style="margin-top:3px"><span class="small"><b>Ajuste de stock</b> · permitir productos que no están en el camión (solo movimiento de ajuste; el origen puede quedar en negativo)</span></label>`:''}<div class="field"><label for="tr-q">Buscar</label><input class="input" id="tr-q" type="search" value="${esc(trSt.q)}" placeholder="Nombre o SKU"></div>
      ${lista.length?`<ul class="cob-lista">${lista.map(p=>{ const it = trSt.items[p.sku] || {cant:0}, f = trDisp(p.sku);
        return `<li class="cbz ${it.cant?'sel':''}"><div class="row tr-pr">${fotoHtml(p.sku,52)}<div style="min-width:0;flex:1"><b>${esc(p.desc)}</b><div class="xs muted">SKU ${esc(p.sku)} · ${clp(Number(p.precio)||0)} c/u · Tienes <b>${f.toLocaleString('es-CL')} un</b>${p.disp>1?' (= '+fmtStock(f,p.disp,envDe(p))+')':''}</div></div></div>
        <div class="row"><span class="xs muted">Unidades a traspasar</span>
        <div class="stepper"><button type="button" class="btn sm" data-a="tr-cant" data-sku="${esc(p.sku)}" data-d="-1" aria-label="Quitar una unidad">−</button><input class="qty" type="number" inputmode="numeric" min="0" step="1" data-trq="${esc(p.sku)}" value="${it.cant}" aria-label="Unidades de ${esc(p.desc)} a traspasar"><button type="button" class="btn sm" data-a="tr-cant" data-sku="${esc(p.sku)}" data-d="1" aria-label="Agregar una unidad">+</button></div>
        ${it.cant>f?(ajuste?'<span class="pill warn">Ajuste: quedará en '+(f-it.cant).toLocaleString('es-CL')+' un</span>':'<span class="pill warn">Supera tu stock</span>'):''}</div></li>`; }).join('')}</ul>${conStock.length>60&&!q?'<p class="xs muted">Mostrando 60. Usa el buscador para encontrar otros.</p>':''}`:'<p class="small muted">'+(q?'Sin resultados.':'No tienes productos con stock en el camión.')+'</p>'}
    </section>
    <section class="card"><h2>3. Confirmar</h2>
      ${sel.length?`<ul class="tr-its">${sel.map(([sku,x])=>{ const p = prod(sku), it = {sku, uds:x.cant, precio:Number(p.precio)||0}; return `<li>${fotoHtml(sku,40)}<span class="tr-it-d">${esc(p.desc)} <span class="xs muted">SKU ${esc(sku)} · ${clp(it.precio)} c/u</span></span><span class="tr-it-v"><b>${x.cant.toLocaleString('es-CL')} un</b><span>${clp(trSub(it))}</span></span></li>`; }).join('')}</ul>${trTotHtml({items:sel.map(([sku,x])=>({sku, uds:x.cant, precio:Number(prod(sku).precio)||0}))})}<p class="small"><b>Total: ${sel.reduce((a,[,x])=>a+x.cant,0).toLocaleString('es-CL')} unidades</b> en ${plural(sel.length,'producto')}</p>`:'<p class="small muted">Aún no agregas productos.</p>'}
      <p class="xs muted">${ted?(ted.estado==='recibido'?'Al guardar, el stock de quien envió y de quien recibió se corrige con las nuevas cantidades.':'Al guardar, el stock se recalcula con los nuevos datos. Después vuelve a enviar el mensaje por WhatsApp.'):(trDirecto()?'Al confirmar, el stock sale de '+esc((vend(trOri())||{}).ruta||'origen')+' y entra de inmediato a '+esc((vend(trSt.destino)||{}).ruta||'destino')+'.':'Al confirmar, el stock sale de tu camión. El otro vendedor lo suma cuando confirma la recepción en su app.')}</p>
      <button class="btn primary block" type="button" data-a="tr-enviar" ${sel.length&&(trSt.destino&&(trSt.destino!=='__ext'||String((trSt.ext||{}).nombre||'').trim()))?'':'disabled'}>${ted?'Guardar cambios':'Confirmar traspaso'}</button></section>`;
  } else if (trSt.tab==='recibir'){
    const porAut = trLista().filter(t=>t.estado==='porautorizar' && (esAdmin() || t.origenId===DB.actual));
    cuerpo = `${porAut.length?`<section><div class="trx-grp" style="color:#7C3AED">🛡️ Por autorizar · ${porAut.length}</div><ul class="cob-lista" style="display:grid;gap:10px;padding:0;margin:0">${porAut.map(filaTraspaso).join('')}</ul></section>`:''}
    <section class="card qv-hero"><button type="button" class="qv-scan" data-a="qr-escanear"><span aria-hidden="true">${QR_ICO.replace('width="15" height="15"','width="30" height="30"').replace('margin-right:5px','margin:0')}</span><b>Escanear QR</b><small>Traspaso, acuse, solicitud o autorización</small></button><label class="btn" for="qr-img-in">Leer desde una imagen</label><input type="file" id="qr-img-in" accept="image/*" hidden></section>
    ${cardTrAutorizarExt()}
    ${pend.length?`<section><div class="trx-grp">Por recibir en este teléfono · ${pend.length}</div><ul class="cob-lista" style="display:grid;gap:10px;padding:0;margin:0">${pend.map(filaTraspaso).join('')}</ul></section>`:''}
    <section class="card"><h2>Recibir traspaso por WhatsApp</h2><p class="small muted">Pega el mensaje completo que te envió el otro gestor, desde «TRASPASO N°» hasta el final.</p>
      <div class="field"><label for="tr-pegar">Mensaje</label><textarea class="input" id="tr-pegar" rows="4" placeholder="*TRASPASO N° TR-…* … *TOTAL UNIDADES: …*"></textarea></div>
      <button class="btn primary" type="button" data-a="tr-pegar">Revisar y recibir</button><div id="tr-prev"></div></section>`;
  } else {
    cuerpo = trHistorial();
  }
  return `<section class="trx-h"><div><h1><span aria-hidden="true">⇄</span> Traspasos de stock</h1><p>Pasa productos entre camiones, en unidades. El efectivo se traspasa en Caja → Transferencia de vendedor.</p></div>${trResumen()}</section>
  ${trBorrador()}
  ${trSt.tab==='nuevo'?cardTrReglas():''}
  <div class="seg" role="group" aria-label="Traspasos">${tabs.map(([k,t])=>`<button type="button" data-a="tr-tab" data-v="${k}" aria-pressed="${trSt.tab===k}">${t}</button>`).join('')}</div>
  ${cuerpo}`;
}

