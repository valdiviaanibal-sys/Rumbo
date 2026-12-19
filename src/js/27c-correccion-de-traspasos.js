/* ================= Corrección de traspasos por el administrador (2.164) =================
   Corrige un traspaso ya hecho (enviado o recibido): cambiar ruta de origen o destino, cambiar cantidades,
   quitar productos, cambiar un producto por otro o agregar productos. También anula un traspaso recibido.
   Cómo cuadra el stock: se calcula lo que el traspaso movió en cada camión (antes) y lo que debería haber movido
   (después), y se aplica solo la diferencia. Incluye las recepciones con diferencias.
   Antes de aplicar muestra cuánto cambia el stock de cada camión, y no deja que un camión quede en negativo.
   Cada corrección queda registrada: quién, cuándo, por qué, y qué cambió. */
const TRC_MOTIVOS = ['Ruta equivocada','Producto equivocado','Cantidad equivocada','Traspaso duplicado','Otro'];
let trcSt = null;
const trcPuede = t => esAdmin() && !!t && (t.estado==='enviado' || t.estado==='recibido');

/* lo que un traspaso movió en cada camión: {vid:{sku:{f, t}}} (f = físico, t = en tránsito) */
function trcEfecto(o){
  const E = {}, add = (vid, sku, f, tr) => { if (!vid || !trLocal(vid)) return; const s = ((E[vid] ||= {})[sku] ||= {f:0, t:0}); s.f += f; s.t += tr; };
  if (o.estado==='enviado') o.items.forEach(x=>{ add(o.origenId, x.sku, -x.uds, 0); add(o.destinoId, x.sku, 0, x.uds); });
  else if (o.estado==='recibido') o.items.forEach(x=>{ const r = o.recibido && o.recibido[x.sku]!=null ? o.recibido[x.sku] : x.uds; add(o.origenId, x.sku, -x.uds + (x.uds - r), 0); add(o.destinoId, x.sku, r, 0); });
  return E;
}
function trcDelta(a, b){
  const D = [], vids = new Set([...Object.keys(a), ...Object.keys(b)]);
  vids.forEach(vid=>{ const skus = new Set([...Object.keys(a[vid]||{}), ...Object.keys(b[vid]||{})]);
    skus.forEach(sku=>{ const x = (a[vid]||{})[sku] || {f:0,t:0}, y = (b[vid]||{})[sku] || {f:0,t:0}, df = y.f - x.f, dt = y.t - x.t;
      if (df || dt){ const fis = stkVer(vid, sku).fisico||0; D.push({vid, sku, df, dt, fis, queda: fis + df}); } }); });
  return D.sort((p,q)=>(vend(p.vid)?.ruta||'').localeCompare(vend(q.vid)?.ruta||'') || p.sku.localeCompare(q.sku));
}
const trcSnap = t => ({origenId:t.origenId, origen:{...t.origen}, destinoId:t.destinoId, destino:{...t.destino}, estado:t.estado, items:t.items.map(x=>({...x})), recibido:t.recibido?{...t.recibido}:null});
/* el traspaso como quedaría con lo que hay en el editor */
function trcDespues(t){
  const s = trcSt, items = s.items.filter(x=>x.uds>0).map(x=>({sku:x.sku, desc:prod(x.sku)?.desc||x.desc, uds:Math.floor(x.uds), precio:x.precio!=null?x.precio:(Number(prod(x.sku)?.precio)||0)}));
  const ve = id => vend(id), o = ve(s.origenId), d = ve(s.destinoId);
  return {origenId:s.origenId, origen: o ? {nombre:o.nombre, ruta:o.ruta||'', rut:o.rut||''} : {...t.origen},
    destinoId:s.destinoId, destino: d ? {nombre:d.nombre, ruta:d.ruta||'', rut:d.rut||''} : {...t.destino},
    estado: s.anular ? 'anulado' : t.estado, items, recibido:null};
}

function trcAbrir(id){
  const t = trLista().find(x=>x.id===id); if (!trcPuede(t)) return;
  trcSt = {id, origenId:t.origenId, destinoId:t.destinoId, items:t.items.map(x=>({sku:x.sku, desc:x.desc, uds:(t.estado==='recibido' && t.recibido && t.recibido[x.sku]!=null) ? t.recibido[x.sku] : x.uds, precio:x.precio})),
    motivo:'', nota:'', q:'', cambiar:null, anular:false, confAnular:false};
  trcPintar();
}
function trcPintar(){
  const s = trcSt; if (!s) return; const t = trLista().find(x=>x.id===s.id); if (!t){ trcSt = null; return; }
  const loc = DB.vendedores.filter(v=>v.activo!==false || v.id===t.origenId || v.id===t.destinoId);
  const opt = (sel, otro) => loc.map(v=>`<option value="${esc(v.id)}" ${v.id===sel?'selected':''} ${v.id===otro?'disabled':''}>${esc((v.ruta?v.ruta+' · ':'')+v.nombre)}</option>`).join('');
  const despues = trcDespues(t), D = trcDelta(trcEfecto(t), trcEfecto(despues)), malos = D.filter(x=>x.df<0 && x.queda<0);
  const cambioRuta = s.origenId!==t.origenId || s.destinoId!==t.destinoId;
  const res = s.q ? DB.productos.filter(p=>norm(p.desc+' '+p.sku+' '+(p.ean||'')).includes(norm(s.q))).slice(0,8) : [];
  const ruta = id => vend(id) ? (vend(id).ruta||vend(id).nombre) : '—';
  const pn = $('#panel'), pc = $('#panel-c'), y1 = pn.scrollTop, y2 = pc.scrollTop;
  pc.innerHTML = `<div class="trc" role="dialog" aria-labelledby="trc-t">
    <div class="row between"><div><p class="eyebrow" style="margin:0">Corrección de administrador</p><h2 id="trc-t" style="margin:0">${esc(t.nro)}</h2><span class="xs muted">${esc(TR_EST[t.estado][1])} · ${fechaHoraCorta(t.fecha)}${t.correcciones?.length?' · corregido '+plural(t.correcciones.length,'vez','veces'):''}</span></div><button class="btn sm ghost" type="button" data-a="trc-cerrar" aria-label="Cerrar">✕</button></div>
    ${t.externo?'<p class="notice info small" style="margin:0">Este traspaso vino de otro teléfono: el origen no está en esta app, así que solo se corrige lo que entró a tu camión.</p>':''}
    <fieldset class="trc-f" ${s.anular?'disabled':''}><legend>Rutas</legend>
      <div class="trc-rt"><label class="field"><span>Origen (sale de)</span><select class="input" id="trc-o" ${t.externo?'disabled':''}>${t.externo?`<option>${esc((t.origen.ruta?t.origen.ruta+' · ':'')+t.origen.nombre)} (otro teléfono)</option>`:opt(s.origenId, s.destinoId)}</select></label>
      ${t.externo?'':'<button class="btn sm trc-sw" type="button" data-a="trc-inv" aria-label="Invertir origen y destino" title="Invertir">⇅</button>'}
      <label class="field"><span>Destino (entra a)</span><select class="input" id="trc-d" ${!trLocal(t.destinoId)&&!t.externo?'':''}>${!trLocal(t.destinoId)&&!t.externo?`<option value="${esc(t.destinoId)}" selected>${esc(t.destino.nombre)} (otro teléfono)</option>`:''}${opt(s.destinoId, s.origenId)}</select></label></div>
      ${cambioRuta?`<p class="trc-chg small">Ruta: <s>${esc(ruta(t.origenId)||t.origen.ruta)} → ${esc(ruta(t.destinoId)||t.destino.ruta)}</s> <b>${esc(ruta(s.origenId))} → ${esc(ruta(s.destinoId))}</b></p>`:''}
    </fieldset>
    <fieldset class="trc-f" ${s.anular?'disabled':''}><legend>Productos ${t.estado==='recibido'?'(lo que realmente pasó)':''}</legend>
      <ul class="trc-ls">${s.items.map((x,i)=>{ const ant = t.items.find(y=>y.sku===x.sku), au = ant ? ((t.estado==='recibido'&&t.recibido&&t.recibido[x.sku]!=null)?t.recibido[x.sku]:ant.uds) : 0, chg = !ant ? 'nuevo' : x.uds!==au ? 'chg' : '';
        return `<li class="trc-it ${x.uds<=0?'off':''} ${chg}"><span class="trc-ph">${fotoHtml(x.sku,40)||'<i aria-hidden="true">'+esc(String(x.desc||'?').charAt(0))+'</i>'}</span><div class="trc-in"><b>${esc(prod(x.sku)?.desc||x.desc)}</b><span class="xs muted">SKU ${esc(x.sku)}${chg==='nuevo'?' · <b class="trc-nv">agregado</b>':chg?' · antes '+au.toLocaleString('es-CL')+' un':''}${x.uds<=0?' · <b>se quita</b>':''}</span>
          <div class="row" style="gap:6px;margin-top:4px"><button class="btn sm ghost" type="button" data-a="trc-cambiar" data-i="${i}">${s.cambiar===i?'Cancelar cambio':'Cambiar producto'}</button></div></div>
          <div class="trc-q"><button type="button" data-a="trc-menos" data-i="${i}" aria-label="Uno menos">−</button><input class="input num" type="number" inputmode="numeric" min="0" data-trcq="${i}" value="${x.uds}" aria-label="Unidades de ${esc(x.desc)}"><button type="button" data-a="trc-mas" data-i="${i}" aria-label="Uno más">+</button></div>
          <button class="trc-x" type="button" data-a="trc-quitar" data-i="${i}" aria-label="Quitar ${esc(x.desc)}">${x.uds<=0?'↺':'✕'}</button></li>`; }).join('')}</ul>
      <div class="trc-bus"><label class="xs muted" for="trc-q">${s.cambiar!=null?'Elige el producto correcto para reemplazar «'+esc(prod(s.items[s.cambiar].sku)?.desc||s.items[s.cambiar].desc)+'»':'Agregar un producto'}</label><input class="input" id="trc-q" type="search" autocomplete="off" placeholder="Buscar por nombre, SKU o código" value="${esc(s.q)}">
        <div class="trc-res">${res.map(p=>`<button type="button" class="tr-op" data-a="trc-pick" data-sku="${esc(p.sku)}">${fotoHtml(p.sku,32)}<span><b>${esc(p.desc)}</b><span class="xs muted">SKU ${esc(p.sku)}${trLocal(s.origenId)?' · stock '+esc(ruta(s.origenId))+': '+(stkVer(s.origenId,p.sku).fisico||0).toLocaleString('es-CL'):''}</span></span></button>`).join('') || (s.q?'<div class="xs muted" style="padding:6px">Sin resultados.</div>':'')}</div></div>
    </fieldset>
    <fieldset class="trc-f"><legend>¿Por qué se corrige? *</legend>
      <div class="chips">${TRC_MOTIVOS.map(m=>`<button class="chip" type="button" data-a="trc-mot" data-v="${esc(m)}" aria-pressed="${s.motivo===m}">${esc(m)}</button>`).join('')}</div>
      <textarea class="input" id="trc-nota" rows="2" placeholder="Detalle (opcional): qué pasó">${esc(s.nota)}</textarea></fieldset>
    <section class="trc-imp" aria-live="polite"><h3>${s.anular?'Al anular, el stock queda así':'Cómo cambia el stock'}</h3>
      ${D.length?`<ul>${D.map(x=>`<li class="${x.df<0&&x.queda<0?'mal':''}"><span class="trc-rr">${trChip(vend(x.vid)?.ruta||'')}<span class="xs">${esc(vend(x.vid)?.nombre||'')}</span></span><span class="trc-pd">${esc(prod(x.sku)?.desc||x.sku)}</span><span class="trc-dv ${x.df>0||x.dt>0?'up':'dn'}">${x.df?(x.df>0?'+':'')+x.df.toLocaleString('es-CL')+' un':''}${x.dt?' '+(x.dt>0?'+':'')+x.dt.toLocaleString('es-CL')+' en camino':''}</span><span class="xs muted">${x.df?'queda '+x.queda.toLocaleString('es-CL'):''}</span></li>`).join('')}</ul>`:'<p class="small muted" style="margin:0">Sin cambios todavía.</p>'}
      ${malos.length?`<p class="trc-err small" role="alert">No se puede: ${malos.map(x=>esc(vend(x.vid)?.ruta||vend(x.vid)?.nombre||'')+' quedaría con '+x.queda.toLocaleString('es-CL')+' de '+esc(prod(x.sku)?.desc||x.sku)).join(' · ')}. Corrige primero su stock o ajusta la cantidad.</p>`:''}</section>
    <div class="trc-acc"><button class="btn primary" type="button" data-a="trc-ok" ${(!D.length&&!cambioRuta)||malos.length?'disabled':''}>${s.anular?'Anular traspaso':'Aplicar corrección'}</button>
      <button class="btn ${s.anular?'':'ghost'}" type="button" data-a="trc-anular">${s.anular?'No anular':'Anular este traspaso'}</button>
      <button class="btn ghost" type="button" data-a="trc-cerrar">Cancelar</button></div>
  </div>`;
  pn.hidden = false; pn.scrollTop = y1; pc.scrollTop = y2;
}
function trcAplicar(){
  const s = trcSt, t = trLista().find(x=>x.id===s.id); if (!s || !trcPuede(t)) return;
  if (!s.motivo) return toast('Elige por qué se corrige el traspaso.');
  if (!s.anular && s.origenId===s.destinoId) return toast('El origen y el destino no pueden ser el mismo vendedor.');
  const despues = trcDespues(t);
  if (!s.anular && !despues.items.length) return toast('Quedó sin productos. Si el traspaso no correspondía, usa «Anular este traspaso».');
  const D = trcDelta(trcEfecto(t), trcEfecto(despues)), malo = D.find(x=>x.df<0 && x.queda<0);
  if (malo) return toast('No se puede: un camión quedaría con stock negativo.');
  const antes = trcSnap(t), nota = 'corrección '+t.nro+': '+s.motivo;
  D.forEach(x=>movStock(x.vid, x.sku, 'traspaso-correccion', x.df, x.dt, t.id, nota));
  Object.assign(t, {origenId:despues.origenId, origen:despues.origen, destinoId:despues.destinoId, destino:despues.destino, items: s.anular ? t.items : despues.items});
  if (s.anular){ t.estado = 'anulado'; t.fin = {fecha:new Date().toISOString(), por:DB.actual}; }
  delete t.recibido; delete t.dif;
  const reg = {fecha:new Date().toISOString(), por:DB.actual, motivo:s.motivo, nota:String(s.nota||'').trim(), anulado:!!s.anular, antes, despues:trcSnap(t), mov:D.map(x=>({vid:x.vid, sku:x.sku, df:x.df, dt:x.dt}))};
  (t.correcciones ||= []).push(reg);
  t.editado = (t.editado||0)+1; t.fechaEdit = reg.fecha; t.editadoPor = DB.actual;
  guardar(); trcSt = null; $('#panel').hidden = true; trSt.ultimo = t.id; trExp.add(t.id); render();
  trcAviso(t, reg);
}
/* aviso a los vendedores afectados */
function trcTexto(t, r){
  const a = r.antes, d = r.despues, L = ['*CORRECCIÓN DE TRASPASO '+t.nro+'*', 'Corregido por '+(vend(r.por)?.nombre||'administrador')+' · '+fechaHoraCorta(r.fecha), 'Motivo: '+r.motivo+(r.nota?' — '+r.nota:''), ''];
  if (r.anulado) L.push('❌ El traspaso quedó *ANULADO*. El stock volvió a cada camión.');
  if (a.origenId!==d.origenId || a.destinoId!==d.destinoId) L.push('Ruta: ~'+(a.origen.ruta||a.origen.nombre)+' → '+(a.destino.ruta||a.destino.nombre)+'~ ➜ *'+(d.origen.ruta||d.origen.nombre)+' → '+(d.destino.ruta||d.destino.nombre)+'*');
  if (!r.anulado){ L.push('', '*Productos que quedan:*'); d.items.forEach(x=>{ const o = a.items.find(y=>y.sku===x.sku), ou = o ? (a.recibido&&a.recibido[x.sku]!=null?a.recibido[x.sku]:o.uds) : 0; L.push('• '+x.desc+' — *'+x.uds+' un*'+(ou!==x.uds?' (antes '+ou+')':'')); });
    a.items.filter(y=>!d.items.find(x=>x.sku===y.sku)).forEach(y=>L.push('• ~'+y.desc+'~ — quitado')); }
  L.push('', '*Cómo cambia tu stock:*'); r.mov.forEach(m=>L.push((vend(m.vid)?.ruta||vend(m.vid)?.nombre||'')+': '+(prod(m.sku)?.desc||m.sku)+' '+(m.df?(m.df>0?'+':'')+m.df+' un':'')+(m.dt?' '+(m.dt>0?'+':'')+m.dt+' en camino':'')));
  L.push('', 'Ya quedó ajustado en Rumbo. Si llevas otra copia del stock, corrígela igual.');
  return L.join('\n');
}
function trcAviso(t, r){
  const ids = [...new Set([r.antes.origenId, r.antes.destinoId, r.despues.origenId, r.despues.destinoId])].filter(id=>id && vend(id) && id!==DB.actual);
  $('#panel-c').innerHTML = `<div class="fp-av"><div class="fp-check" aria-hidden="true"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>
    <h2>${r.anulado?'Traspaso anulado':'Traspaso corregido'}</h2><p class="fp-cli">${esc(t.nro)} · ${esc(r.motivo)}</p>
    <ul class="fp-ls">${r.mov.map(m=>`<li><div><b>${esc(vend(m.vid)?.ruta||'')} · ${esc(prod(m.sku)?.desc||m.sku)}</b><span>${esc(vend(m.vid)?.nombre||'')}</span></div><div class="r"><b class="${m.df>0||m.dt>0?'ok':'bad'}">${m.df?(m.df>0?'+':'')+m.df.toLocaleString('es-CL')+' un':''}${m.dt?' '+(m.dt>0?'+':'')+m.dt+' en camino':''}</b></div></li>`).join('') || '<li><div><b>Sin cambios de stock</b><span>Solo cambió la ruta registrada</span></div></li>'}</ul>
    ${ids.length?`<p class="small muted" style="margin:0">Avisa a los vendedores afectados:</p>${ids.map(id=>{ const v = vend(id), f = v.fono && esCelular(v.fono) ? fonoDig(v.fono) : ''; return `<a class="btn wa block" target="_blank" rel="noopener" href="https://wa.me/${f}?text=${encodeURIComponent(trcTexto(t, r))}">${WA_ICO}Avisar a ${esc(v.nombre)}${v.ruta?' ('+esc(v.ruta)+')':''}</a>`; }).join('')}`:''}
    <div class="row" style="justify-content:flex-end"><button class="btn primary" type="button" data-a="panel-cerrar">Listo</button></div></div>`;
  $('#panel').hidden = false;
}
/* historial de correcciones dentro de la tarjeta del traspaso */
function trcHistHtml(t){
  if (!t.correcciones?.length) return '';
  return `<details class="trc-h"><summary>🛠 ${plural(t.correcciones.length,'corrección','correcciones')} del administrador</summary><ol>${t.correcciones.slice().reverse().map(r=>{
    const a = r.antes, d = r.despues, rt = a.origenId!==d.origenId || a.destinoId!==d.destinoId;
    return `<li><b>${fechaHoraCorta(r.fecha)}</b> · ${esc(vend(r.por)?.nombre||'admin')} · ${esc(r.motivo)}${r.nota?' — '+esc(r.nota):''}${r.anulado?' · <b>anulado</b>':''}
      ${rt?`<div class="xs">Ruta: <s>${esc(a.origen.ruta||a.origen.nombre)} → ${esc(a.destino.ruta||a.destino.nombre)}</s> → <b>${esc(d.origen.ruta||d.origen.nombre)} → ${esc(d.destino.ruta||d.destino.nombre)}</b></div>`:''}
      ${r.mov.length?`<div class="xs muted">${r.mov.map(m=>esc(vend(m.vid)?.ruta||'')+' '+esc(prod(m.sku)?.desc||m.sku)+' '+(m.df?(m.df>0?'+':'')+m.df:'')+(m.dt?' ('+(m.dt>0?'+':'')+m.dt+' en camino)':'')).join(' · ')}</div>`:''}</li>`; }).join('')}</ol></details>`;
}
function trcAccion(a, el){
  const s = trcSt; const i = el.dataset.i!=null ? +el.dataset.i : -1;
  switch (a){
    case 'trc-abrir': trcAbrir(el.dataset.id); return true;
    case 'trc-cerrar': trcSt = null; $('#panel').hidden = true; return true;
    case 'trc-inv': { const o = s.origenId; s.origenId = s.destinoId; s.destinoId = o; trcPintar(); return true; }
    case 'trc-mas': s.items[i].uds = (s.items[i].uds||0)+1; trcPintar(); return true;
    case 'trc-menos': s.items[i].uds = Math.max(0,(s.items[i].uds||0)-1); trcPintar(); return true;
    case 'trc-quitar': { const t = trLista().find(x=>x.id===s.id), x = s.items[i]; if (x.uds>0){ x.prev = x.uds; x.uds = 0; } else { const o = t.items.find(y=>y.sku===x.sku); x.uds = x.prev || o?.uds || 1; } trcPintar(); return true; }
    case 'trc-cambiar': s.cambiar = s.cambiar===i ? null : i; s.q = ''; trcPintar(); setTimeout(()=>$('#trc-q')?.focus(), 30); return true;
    case 'trc-pick': { const p = prod(el.dataset.sku); if (!p) return true; const ya = s.items.findIndex(x=>x.sku===p.sku);
      if (s.cambiar!=null){ const v = s.items[s.cambiar]; if (ya>=0 && ya!==s.cambiar){ s.items[ya].uds += v.uds; v.uds = 0; } else { s.items[s.cambiar] = {sku:p.sku, desc:p.desc, uds:v.uds||1, precio:Number(p.precio)||0}; } s.cambiar = null; }
      else if (ya>=0) s.items[ya].uds = (s.items[ya].uds||0)+1; else s.items.push({sku:p.sku, desc:p.desc, uds:1, precio:Number(p.precio)||0});
      s.q = ''; trcPintar(); return true; }
    case 'trc-mot': s.motivo = el.dataset.v; trcPintar(); return true;
    case 'trc-anular': s.anular = !s.anular; trcPintar(); return true;
    case 'trc-ok': if (s.anular){ confirmar('Anular '+(trLista().find(x=>x.id===s.id)?.nro||''), 'Se devuelve todo el stock que movió este traspaso. Queda registrado como anulado por corrección.', trcAplicar, 'Anular'); } else trcAplicar(); return true;
  }
  return false;
}
/* cambios en los campos del editor (sin perder el foco al escribir) */
document.addEventListener('change', e=>{ if (!trcSt) return; const el = e.target;
  if (el.id==='trc-o'){ trcSt.origenId = el.value; trcPintar(); }
  else if (el.id==='trc-d'){ trcSt.destinoId = el.value; trcPintar(); }
  else if (el.dataset && el.dataset.trcq!=null){ trcSt.items[+el.dataset.trcq].uds = Math.max(0, Math.floor(Number(el.value)||0)); trcPintar(); } });
document.addEventListener('input', e=>{ if (!trcSt) return; const el = e.target;
  if (el.id==='trc-nota') trcSt.nota = el.value;
  else if (el.id==='trc-q'){ trcSt.q = el.value; const pos = el.selectionStart; trcPintar(); const n = $('#trc-q'); if (n){ n.focus(); try { n.setSelectionRange(pos,pos); } catch(_){} } } });
