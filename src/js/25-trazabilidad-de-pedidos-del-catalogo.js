/* ================= 2.114: Trazabilidad de pedidos del catálogo ================= */
function pedIdent(txt){
  const m = String(txt||'').match(/#RA:\S*?~([A-Za-z0-9_-]+)/); if (!m) return null;
  try { let b = m[1].replace(/-/g,'+').replace(/_/g,'/'); b += '='.repeat((4-b.length%4)%4); const o = JSON.parse(decodeURIComponent(escape(atob(b)))); return o && typeof o==='object' ? o : null; } catch(e){ return null; }
}
const ID_STOP = new Set('almacen minimarket minimercado market mini botilleria negocio comercial comercializadora distribuidora sociedad spa ltda limitada eirl cia y e de del la las el los don dona sr sra local supermercado super kiosco bazar emporio panaderia pasaje psje pje calle avenida av villa poblacion pobl block depto dpto numero nro sitio casa'.split(' '));
const idTok = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w && !ID_STOP.has(w));
function idDice(A, B){
  if (!A || !B) return 0; if (A===B) return 1; if (A.length<2 || B.length<2) return 0;
  const bg = t => { const m = new Map(); for (let i = 0; i < t.length-1; i++){ const g = t.slice(i,i+2); m.set(g,(m.get(g)||0)+1); } return m; };
  const x = bg(A), y = bg(B); let inter = 0; x.forEach((n,g)=>{ inter += Math.min(n, y.get(g)||0); }); return 2*inter/((A.length-1)+(B.length-1));
}
function idSim(a, b){
  const ta = idTok(a), tb = idTok(b); if (!ta.length || !tb.length) return 0;
  let s = idDice(ta.join(' '), tb.join(' '));
  const [cor, lar] = ta.length<=tb.length ? [ta,tb] : [tb,ta]; if (cor.every(w=>lar.some(z=>z===w || (w.length>3 && idDice(w,z)>0.8)))) s = Math.max(s, 0.9);
  return Math.min(1, s);
}
function idSimDir(a, b){
  const num = t => (String(t||'').match(/\d+/g)||[]), na = num(a), nb = num(b);
  let s = idSim(String(a).replace(/\d+/g,' '), String(b).replace(/\d+/g,' '));
  if (na.length && nb.length) s = na.some(n=>nb.includes(n)) ? Math.min(1, s*0.7+0.3) : s*0.5;
  else if (na.length || nb.length) s *= 0.55;
  return s;
}
const dirSimCli = (d, c) => c.dir ? idSimDir(String(d).split(',')[0], c.dir) : c.comuna ? 0.3*idSim(d, c.comuna) : 0;
const idKey = ide => normRut(ide.r).length>=7 ? 'r:'+normRut(ide.r)+'|'+idTok(ide.d).join('') : 'n:'+idTok(ide.n).join('')+'|'+idTok(ide.d).join('');
function candidatosPed(ide, cod){
  const out = new Map(); const add = (c, pts, por) => { if (!c) return; const o = out.get(c.id); if (!o || o.pts<pts) out.set(c.id, {c, pts, por}); };
  if (cod) add(DB.clientes.find(x=>x.codigo && norm(x.codigo)===norm(cod)), 100, 'código '+cod);
  if (ide){
    const al = (DB.aliasPed||{})[idKey(ide)]; if (al) add(cli(al), 97, 'ya lo confirmaste antes');
    const r = normRut(ide.r);
    if (r.length>=7){ const mis = DB.clientes.filter(x=>normRut(x.rut)===r);
      mis.forEach(c=>{ if (mis.length===1) return add(c, 98, 'mismo RUT'); const sd = ide.d ? dirSimCli(ide.d, c) : 0; add(c, 88+Math.round(9*sd), 'mismo RUT · dirección '+Math.round(sd*100)+'%'); }); }
    if (ide.n) DB.clientes.forEach(c=>{ const sn = idSim(ide.n, c.nombre); if (sn<0.45) return; const sd = ide.d ? dirSimCli(ide.d, c) : 0;
      const pts = Math.min(94, Math.round(ide.d ? 62*sn+38*sd : 85*sn)); if (pts>=50) add(c, pts, 'nombre '+Math.round(sn*100)+'%'+(ide.d?' · dirección '+Math.round(sd*100)+'%':'')); });
  }
  return [...out.values()].sort((a,b)=>b.pts-a.pts).slice(0,3);
}
function pedOrigen(ide, como, aprender){
  carro.origen = {tipo:'catalogo', id:ide.id||'', t:ide.t||null, datos:{n:ide.n||'', r:ide.r||'', d:ide.d||'', o:ide.o||''}, como:como||'elegido a mano', por:DB.actual, recibido:new Date().toISOString()};
  if (!aprender) return;
  (DB.aliasPed ||= {})[idKey(ide)] = carro.clienteId;
  const c = cli(carro.clienteId); if (c && !c.rut && rutValido(ide.r)) c.rut = rutFmt(ide.r);
  guardar();
}
function crearCliPed(ide){
  const u = yo(), ahora = new Date().toISOString();
  const d = {nombre:String(ide.n||'Cliente del catálogo').trim(), codigo:'', rut:rutValido(ide.r)?rutFmt(ide.r):'', dir:String(ide.d||'').trim(), comuna:'', fono:'', giro:'', ruta:u?.ruta||'', vendedorId:u?.id||'', credito:0, limite:0, dias:[], creado:ahora, modificado:ahora, alta:'catalogo'};
  const dup = DB.clientes.find(x=>cliKey(x)===cliKey(d)); if (dup) return dup;
  const c = Object.assign({id:uid()}, d); DB.clientes.push(c); guardar(); return c;
}
function recibirPedCat(txt, forzar){
  txt = conRa(txt);
  const ide = pedIdent(txt), m = String(txt).match(/#RA:(?:([^:\s~]+):)?/), cr = m?.[1] || (String(txt).match(/#RL:(\S+)/)?.[1]), cod = cr && cr!=='-' ? cr : '';
  if (ide?.id && !forzar){ const dp = DB.pedidos.find(p=>p.origen?.id===ide.id && !p.anulado);
    if (dp) return qrAviso('Este pedido ya se ingresó', `<div class="notice">El pedido N° <b>${esc(ide.id)}</b> se ingresó el ${esc(fechaHoraCorta(dp.origen.recibido||dp.fecha))} como <b>${esc(nroDoc(dp))}</b> de <b>${esc(cli(dp.clienteId)?.nombre||'')}</b> (${clp(dp.total)}).</div><p class="small muted">Si el cliente lo mandó dos veces (texto y QR), no hagas nada.</p>`,
      [{t:'Ver ese pedido', fn:()=>{ docSel = dp.id; docVolver = vistaActual(); docAbrir = true; irA('documentos'); }}, {t:'Cargarlo de nuevo igual', fn:()=>recibirPedCat(txt, true)}]); }
  const L = candidatosPed(ide, cod), top = L[0], seg = L[1];
  if (top && (top.pts>=100 || (top.pts>=95 && !(seg && seg.pts>=95)))) return qrCargarPedido(top.c.id, txt, 'reconocido por '+top.por);
  if (!ide && carro?.clienteId && !carro.editId) return qrCargarPedido(carro.clienteId, txt, 'cargado en el pedido abierto');
  const abierto = carro?.clienteId && !carro.editId && !L.some(x=>x.c.id===carro.clienteId) ? cli(carro.clienteId) : null;
  const rv = ide && ide.r ? rutValido(ide.r) : null;
  const html = (ide ? `<div class="idp-cli"><p class="eyebrow">Lo que escribió el cliente</p><b>${esc(ide.n||'—')}</b>
      <span>${ide.r?`RUT ${esc(rutFmt(ide.r))} ${rv?'<span class="pill ok">válido</span>':'<span class="pill warn">dígito no calza</span>'}`:'Sin RUT'}</span>
      <span>${esc(ide.d||'Sin dirección')}</span>${ide.o?`<span class="xs">Obs.: ${esc(ide.o)}</span>`:''}<span class="xs muted">N° ${esc(ide.id||'—')}${ide.t?' · enviado '+esc(fechaHoraCorta(new Date(ide.t).toISOString())):''}</span></div>`
    : `<div class="notice">Este pedido no trae datos del cliente${cod?' (código '+esc(cod)+' no existe en este teléfono)':''}. Es de un catálogo antiguo.</div>`)
    + (L.length ? `<p class="eyebrow" style="margin-top:12px">Clientes parecidos en tu base</p><div class="idp-l">${L.map(x=>`<div class="idp-c"><div><b>${esc(x.c.nombre)}</b><span class="xs muted">${[x.c.codigo?'Cód. '+esc(x.c.codigo):'', x.c.rut?'RUT '+esc(rutFmt(x.c.rut)):'', esc([x.c.dir,x.c.comuna].filter(Boolean).join(', '))].filter(Boolean).join(' · ')}</span><span class="xs">Coincide: ${esc(x.por)}</span></div><span class="idp-p ${x.pts>=85?'ok':x.pts>=70?'mid':''}"><b>${x.pts}%</b></span></div>`).join('')}</div>`
      : ide ? '<p class="small muted" style="margin-top:10px">No encontré un cliente parecido. Si es nuevo, créalo con estos datos.</p>' : '');
  const bot = L.map(x=>({t:'Es '+x.c.nombre+(x.c.codigo?' · Cód. '+x.c.codigo:x.c.dir?' · '+x.c.dir:''), fn:()=>qrCargarPedido(x.c.id, txt, 'confirmado a mano ('+x.por+')')}));
  if (abierto) bot.push({t:'Cargar en '+abierto.nombre+' (pedido abierto)', fn:()=>qrCargarPedido(abierto.id, txt, 'cargado en el pedido abierto')});
  if (ide?.n) bot.push({t:'Crear cliente nuevo: '+ide.n, fn:()=>{ const c = crearCliPed(ide); qrCargarPedido(c.id, txt, 'cliente nuevo creado desde el pedido'); }});
  bot.push({t:'Buscar en mi lista de clientes', fn:()=>{ qrPedPend = txt; irA('clientes'); toast('Elige el cliente: al abrir su pedido se carga solo.', 7000); }});
  qrAviso('¿De quién es este pedido?', html, bot);
}
function origenBanner(){
  const o = carro?.origen; if (!o || carro.paso!==2) return '';
  const c = cli(carro.clienteId), d = o.datos||{}, otro = d.r && c?.rut && rutValido(d.r) && normRut(d.r)!==normRut(c.rut);
  return `<div class="idp-ban ${otro?'warn':''}" role="status"><b>📲 Pedido del catálogo${o.id?' · N° '+esc(o.id):''}</b><span>${esc(o.como)}</span>${d.n||d.r||d.d?`<span class="xs">El cliente escribió: ${esc([d.n, d.r?'RUT '+rutFmt(d.r):'', d.d].filter(Boolean).join(' · '))}</span>`:''}${otro?'<span class="xs"><b>Ojo: el RUT no es el de este cliente.</b></span>':''}</div>`;
}
function secTraza(p){
  const o = p.origen; if (!o) return '';
  const d = o.datos||{}, c = cli(p.clienteId)||{}, en = entregaDe(p), otro = d.r && c.rut && rutValido(d.r) && normRut(d.r)!==normRut(c.rut);
  const pasos = [
    {t:'Enviado por el cliente', f:o.t?new Date(o.t).toISOString():null, d:'Catálogo por WhatsApp'+(o.id?' · N° '+o.id:''), ok:true},
    {t:'Recibido en Rumbo', f:o.recibido, d:vend(o.por)?.nombre||'', ok:true},
    {t:'Cliente identificado', d:o.como, ok:true},
    {t:'Pedido guardado', f:p.ingresado||p.fecha, d:nroDoc(p)+' · '+clp(p.total), ok:true},
    p.confirmado ? {t:'Confirmado al cliente', f:p.confirmado.fecha, d:'Por WhatsApp · '+(vend(p.confirmado.por)?.nombre||''), ok:true} : {t:'Confirmación al cliente', d:'Aún no se envía', ok:false},
    p.anulado ? {t:'Anulado', f:p.anulado.fecha, d:p.anulado.motivo, mal:true} : en.estado==='pendiente' ? {t:'Entrega pendiente', d:en.prometida?'Comprometida para el '+fechaDMA(en.prometida):'Sin fecha comprometida', ok:false} : {t:'Entregado', f:en.fecha||p.fecha, d:vend(en.por)?.nombre||'', ok:true}];
  return `<details class="card pleg-f" data-pl="traza"${plegAbierto('traza')?' open':''}><summary><b>🧭 Trazabilidad del pedido</b><span class="pill info">Catálogo</span></summary>
    <ol class="trz">${pasos.map(x=>`<li class="${x.mal?'mal':x.ok?'ok':'pend'}"><i aria-hidden="true"></i><div><b>${esc(x.t)}</b>${x.f?`<span class="xs muted">${esc(fechaHoraCorta(x.f))}</span>`:''}${x.d?`<span class="xs">${esc(x.d)}</span>`:''}</div></li>`).join('')}</ol>
    <div class="idp-cli"><p class="eyebrow">Lo que escribió el cliente</p><b>${esc(d.n||'—')}</b><span>${d.r?'RUT '+esc(rutFmt(d.r)):'Sin RUT'}</span><span>${esc(d.d||'Sin dirección')}</span>${d.o?`<span class="xs">Obs.: ${esc(d.o)}</span>`:''}</div>
    ${otro?`<p class="notice small">El RUT que escribió el cliente (${esc(rutFmt(d.r))}) no es el de ${esc(c.nombre)} (${esc(rutFmt(c.rut))}). Revisa si el pedido quedó en el cliente correcto.</p>`:''}</details>`;
}

