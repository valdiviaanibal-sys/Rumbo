/* ================= Clientes del día ================= */
/* ===== 2.41: checklist mensual de clientes que compran =====
   Se marca solo cuando el cliente tiene un pedido vigente en el mes; a mano se puede forzar marcado o desmarcado.
   DB.cobMes = { 'AAAA-MM': { clienteId: true|false } }  (solo las excepciones al marcado automático) */
const mesClave = d => { d = new Date(d); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); };
let cobMesSel = '', cobFiltro = 'faltan';
const cobMesActual = () => cobMesSel || (cobMesSel = mesClave(new Date()));
const cobMesTxt = k => { const [y,m] = k.split('-').map(Number); return new Date(y,m-1,1).toLocaleDateString('es-CL',{month:'long',year:'numeric'}); };
const cobMesMover = (k,d) => { const [y,m] = k.split('-').map(Number); return mesClave(new Date(y,m-1+d,1)); };
function cobEstado(c, k){
  const ped = DB.pedidos.filter(p=>p.clienteId===c.id && vigente(p) && !p.anterior && mesClave(p.fecha)===k);
  const auto = ped.length>0, raw = (DB.cobMes||{})[k]?.[c.id];
  /* 2.97: una venta hecha después de desmarcar a mano vuelve a marcar al cliente (antes el desmarcado ganaba siempre) */
  let ov = raw && typeof raw==='object' ? raw.v : raw;
  if (ov===false && auto){ const t = raw && typeof raw==='object' ? raw.t : ''; const ult = ped.map(p=>p.fecha).sort().pop(); if (!t || ult > t) ov = undefined; }
  return {ped, auto, ov, marcado: ov!==undefined ? ov : auto, manual: ov!==undefined};
}
/* 2.97: explica por qué un cliente no aparece con compra */
function cobPorQue(c, k){
  const n = norm(c.nombre).split(' ').filter(w=>w.length>2).slice(0,2).join(' ');
  const mes = p => mesClave(p.fecha)===k;
  const anul = DB.pedidos.filter(p=>p.clienteId===c.id && mes(p) && !vigente(p));
  const ant = DB.pedidos.filter(p=>p.clienteId===c.id && mes(p) && vigente(p) && p.anterior);
  const dup = DB.clientes.filter(x=>x.id!==c.id && n && norm(x.nombre).includes(n) && DB.pedidos.some(p=>p.clienteId===x.id && vigente(p) && !p.anterior && mes(p)));
  const L = [];
  anul.forEach(p=>L.push('Tiene el pedido '+nroDoc(p)+' del '+fechaDM(fechaLocal(p.fecha))+' anulado: no cuenta.'));
  ant.forEach(p=>L.push('El documento '+nroDoc(p)+' se cargó como deuda anterior (Cobranza → Agregar factura): no cuenta como venta.'));
  dup.forEach(x=>L.push('La venta quedó en otro cliente con nombre parecido: «'+x.nombre+'»'+(x.codigo?' ('+x.codigo+')':'')+(x.ruta!==c.ruta?' · ruta '+x.ruta:'')+'.'));
  if (!L.length) L.push('No hay ninguna venta de este cliente en este teléfono este mes. Si la hiciste en otro teléfono, o en la app instalada y no en Chrome, la venta está guardada allá.');
  return `<div class="cob-pq">${L.map(t=>'<span>• '+esc(t)+'</span>').join('')}${dup.length?`<button class="btn sm" type="button" data-a="cta-cli" data-id="${esc(dup[0].id)}">Ver «${esc(dup[0].nombre)}»</button>`:''}</div>`;
}
function panelMes(base){
  const k = cobMesActual(), actual = k===mesClave(new Date());
  const filas = base.map(c=>({c, e:cobEstado(c,k)}));
  const n = filas.length, ok = filas.filter(x=>x.e.marcado).length, pct = n ? Math.round(ok/n*100) : 0;
  const q = norm(qCli);
  let ver = filas.filter(x=>cobFiltro==='todos' || (cobFiltro==='faltan' ? !x.e.marcado : x.e.marcado));
  if (q) ver = ver.filter(x=>norm([x.c.codigo,x.c.nombre,x.c.rut].join(' ')).includes(q));
  ver.sort((a,b)=>String(a.c.nombre).localeCompare(String(b.c.nombre),'es'));
  const venta = filas.reduce((t,x)=>t+x.e.ped.reduce((a,p)=>a+p.total,0),0);
  const meta = Number(DB.metaCobPct)||70, need = Math.ceil(n*meta/100), faltaMeta = Math.max(0, need-ok), cumple = n>0 && ok>=need;
  return `<section class="cl-panel" aria-labelledby="mes-t">
    <div class="mes-nav"><button class="btn sm" type="button" data-a="cob-mes" data-d="-1" aria-label="Mes anterior">‹</button><b id="mes-t">${esc(cobMesTxt(k))}</b><button class="btn sm" type="button" data-a="cob-mes" data-d="1" aria-label="Mes siguiente" ${actual?'disabled':''}>›</button></div>
    <div class="mes-big"><b class="tnum">${ok}</b><span>de ${n} clientes compraron · ${pct}%</span></div>
    <div class="mes-meta" style="margin-top:18px"><div class="cl-prog" role="progressbar" aria-label="Clientes que compraron en el mes" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${ok}"><i style="width:${pct}%"></i></div><span class="mes-mark" style="left:${meta}%" data-t="Meta ${meta}%"></span></div>
    <p style="margin:10px 0 0"><span class="mes-st ${cumple?'ok':'no'}">${cumple?'✓ Meta cumplida':'Faltan '+plural(faltaMeta,'cliente')+' para la meta'}</span> <span class="xs muted">Meta: ${need} de ${n} clientes (${meta}%)</span></p>
    <p class="xs muted" style="margin:8px 0 0">Cada cliente cuenta una sola vez aunque compre varias veces; sus ventas sí se suman. Venta del mes: <b>${clp(venta)}</b></p>
    ${esAdmin()?`<div class="row" style="margin-top:8px;align-items:center;gap:8px"><label class="xs muted" for="meta-cob">Meta de clientes (%)</label><input class="input num" id="meta-cob" inputmode="numeric" value="${meta}" style="max-width:80px;text-align:right"></div>`:''}
    <div class="seg" role="group" aria-label="Filtro" style="margin:10px 0">${[['faltan','Faltan ('+(n-ok)+')'],['compraron','Compraron ('+ok+')'],['todos','Todos']].map(([v,t])=>`<button type="button" data-a="cob-filtro" data-v="${v}" aria-pressed="${cobFiltro===v}">${t}</button>`).join('')}</div>
    <div class="cl-search"><label class="sr" for="q-cli">Buscar cliente</label><input id="q-cli" type="search" value="${esc(qCli)}" placeholder="Buscar cliente" autocomplete="off"></div>
    <ul class="mes-ls">${ver.length ? ver.map(({c,e})=>{ const ult = e.ped.map(p=>p.fecha).sort().pop();
      return `<li><button type="button" class="mes-ck" data-a="cob-toggle" data-id="${esc(c.id)}" aria-pressed="${e.marcado}" aria-label="${e.marcado?'Desmarcar':'Marcar'} ${esc(c.nombre)}">${e.marcado?'✓':''}</button>
      <div><span class="nm">${esc(c.nombre)}</span><small>${e.manual ? (e.marcado?'Marcado a mano':'Desmarcado a mano')+(e.auto?' · tiene '+plural(e.ped.length,'pedido'):'') : e.auto ? 'Automático · '+plural(e.ped.length,'pedido')+' · último '+new Date(ult).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit'}) : 'Sin compras este mes'}${todasRutas?' · Ruta '+esc(c.ruta):''}</small></div>
      <span class="mt tnum">${e.ped.length?clp(e.ped.reduce((a,p)=>a+p.total,0)):''}</span>${q&&!e.marcado?cobPorQue(c,k):''}</li>`; }).join('') : `<li style="display:block;padding:18px 0;color:var(--muted)">${cobFiltro==='faltan'?'No falta ningún cliente.':'Sin clientes en esta lista.'}</li>`}</ul>
    <p class="xs muted">Se marca solo cuando el cliente tiene un pedido en el mes. Toca la casilla para marcarlo o desmarcarlo a mano (por ejemplo, si compró por otro medio).</p>
  </section>`;
}
let diaSel = null, todasRutas = false, motivoPara = null, editCli = null, qCli = '', ordenMode = false;
/* Orden de visita por ruta y día: DB.orden['C89|3'] = [ids de clientes]. Los que no están en la lista quedan al final. */
const claveOrden = (ruta, dia) => (ruta||'todas')+'|'+dia;
function ordenarVisita(lista, ruta, dia){ const o = (DB.orden||{})[claveOrden(ruta,dia)]; if (!o || !o.length) return lista; const ix = new Map(o.map((id,i)=>[id,i])); return lista.map((c,i)=>({c,i})).sort((a,b)=>(ix.has(a.c.id)?ix.get(a.c.id):1e6+a.i)-(ix.has(b.c.id)?ix.get(b.c.id):1e6+b.i)).map(x=>x.c); }
const distKm = (a,b) => { const R=6371, dLat=(b.lat-a.lat)*Math.PI/180, dLng=(b.lng-a.lng)*Math.PI/180, x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2; return 2*R*Math.asin(Math.sqrt(x)); };
function ordenCercania(lista, desde){ const con = lista.filter(c=>c.geo), sin = lista.filter(c=>!c.geo), out = []; let pos = desde || con[0]?.geo; const resto = con.slice(); while (resto.length){ let k = 0, dmin = Infinity; resto.forEach((c,i)=>{ const d = distKm(pos, c.geo); if (d<dmin){ dmin = d; k = i; } }); const c = resto.splice(k,1)[0]; out.push(c); pos = c.geo; } return {lista: out.concat(sin), con: con.length, sin: sin.length}; }
const MOTIVOS = ['Local cerrado','Término de giro','Tiene stock','Sin dinero','Debe factura','No estaba el encargado','Otro'];
let cliDet = new Set(), cliSig = null;
let menuCli = null, precCli = null, pcSolo = false, ctaCli = null, ctaForm = false;
function pedidosAjustables(cid){ return DB.pedidos.filter(p=>p.clienteId===cid && vigente(p) && !p.cobro && !p.abonos?.length && fechaLocal(p.fecha)===hoy()); }
function textoAbonoLote(c, lote){
  const e = DB.empresa, filas = []; DB.pedidos.forEach(p=>(p.abonos||[]).forEach(a=>{ if (a.lote===lote) filas.push({p,a}); }));
  if (!filas.length) return '';
  const a0 = filas[0].a, total = filas.reduce((t,x)=>t+x.a.monto,0), deuda = deudaCliente(c.id), v = vend(a0.vendedorId) || {};
  const f = new Date(a0.fecha), fm = f.toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'})+' · '+f.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
  const L = []; if (e.razon) L.push('*'+e.razon.toUpperCase()+'*'); if (e.rut) L.push('RUT '+e.rut); if (L.length) L.push('');
  L.push('*COMPROBANTE DE ABONO*','Fecha: '+fm,'──────────────','*DATOS DEL CLIENTE*','Cliente: '+(c.nombre||'—')); if (c.rut) L.push('RUT: '+c.rut); if (c.codigo) L.push('Código: '+c.codigo);
  L.push('──────────────','*APLICADO A*'); filas.forEach(({p,a})=>L.push('• '+docEtiqueta(p)+' ('+new Date(p.fecha).toLocaleDateString('es-CL')+'): '+clp(a.monto)+(p.pagado?' ✅ pagada':' · saldo '+clp(saldoPed(p)))));
  L.push('──────────────','*ABONO*','Monto abonado: *'+clp(total)+'*','Forma de pago: '+(MEDIOS[a0.pago]||a0.pago)+(a0.numero?' · N° '+a0.numero:''), ...(txtPagador(a0)?['Transfiere: '+txtPagador(a0)]:[]), deuda>0 ? '*Deuda pendiente: '+clp(deuda)+'*' : '✅ *Cuenta al día*','','Gracias por su pago.'); if (v.nombre) L.push('Recibido por *'+v.nombre+'*'+(v.fono?' · '+v.fono:''));
  return L.join('\n');
}
/* 2.83: historial de compras del cliente (todas las ventas, pagadas o no) */
let ctaHistN = 15;
function histComprasHtml(c){
  const ps = DB.pedidos.filter(p=>p.clienteId===c.id && !p.anterior).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  if (!ps.length) return `<section class="card"><h2>Historial de compras</h2><p class="small muted">Este cliente aún no tiene compras registradas en la app.</p></section>`;
  const vig = ps.filter(vigente), now = new Date();
  const meses = []; for (let i=5;i>=0;i--){ const d = new Date(now.getFullYear(), now.getMonth()-i, 1); meses.push({k:mesClave(d), t:d.toLocaleDateString('es-CL',{month:'short'}).replace('.',''), v:0, n:0}); }
  vig.forEach(p=>{ const m = meses.find(x=>x.k===mesClave(new Date(p.fecha))); if (m){ m.v += p.total; m.n++; } });
  const tot6 = meses.reduce((a,m)=>a+m.v,0), n6 = meses.reduce((a,m)=>a+m.n,0);
  const ult = vig[0], dias = ult ? Math.round((Date.now()-new Date(ult.fecha).getTime())/DIA_MS) : null;
  const fechas = vig.slice(0,8).map(p=>new Date(p.fecha).getTime()); const frec = fechas.length>1 ? Math.round((fechas[0]-fechas[fechas.length-1])/DIA_MS/(fechas.length-1)) : null;
  const prods = {}; vig.filter(p=>Date.now()-new Date(p.fecha).getTime() < 180*DIA_MS).forEach(p=>p.items.forEach(l=>{ const o = prods[l.sku] ||= {sku:l.sku, desc:l.desc, un:0, v:0, veces:0, ult:p.fecha}; const pr = prod(l.sku); o.un += unidadesItem(l.cant, l.modo, l.disp || pr?.disp || 1); o.v += lineaSubtotal(l); o.veces++; if (p.fecha > o.ult) o.ult = p.fecha; }));
  const top = Object.values(prods).sort((a,b)=>b.v-a.v).slice(0,8);
  const est = p => p.anulado ? '<span class="tag venc">Anulada</span>' : p.pagado || saldoPed(p)<=0 ? '<span class="tag ok">Pagada</span>' : venceDe(p) < new Date().setHours(0,0,0,0) ? '<span class="tag venc">Vencida</span>' : '<span class="tag debe">Pendiente</span>';
  return `<section class="card" id="ficha-docs"><div class="row between"><h2>Documentos y compras</h2><span class="small muted">${plural(vig.length,'documento')}</span></div>
    <div class="cob"><div><span class="dk-t">Últimos 6 meses</span><b class="tnum">${clp(tot6)}</b><span class="muted small">${plural(n6,'compra')} · prom. ${n6?clp(Math.round(tot6/n6)):'—'}</span></div>
      <div><span class="dk-t">Última compra</span><b class="tnum">${ult?fechaCorta(ult.fecha):'—'}</b><span class="muted small">${dias===null?'':dias===0?'hoy':dias===1?'ayer':'hace '+dias+' días'}${frec?' · compra cada ~'+frec+' días':''}</span></div></div>
    ${svgColumnas(meses.map(m=>({t:m.t, v:m.v, n:m.n?plural(m.n,'compra'):'', col:m.k===mesClave(now)?'var(--c1)':'var(--c2)'})), clpK)}
    ${top.length?`<h3 style="margin:10px 0 4px;font-size:15px">Lo que más compra <span class="xs muted">(6 meses)</span></h3><div class="chb">${top.map(x=>`<div class="chb-f"><div class="chb-t"><span>${esc(x.desc)}</span><b class="tnum">${clp(x.v)}</b></div><span class="xs muted">${numTxt(x.un,0)} un. · ${plural(x.veces,'vez','veces')} · última ${fechaDM(x.ult)}</span></div>`).join('')}</div>`:''}
    <h3 style="margin:14px 0 4px;font-size:15px">Todos los documentos (boletas, facturas y notas de venta)</h3>
    <ul class="hist">${ps.slice(0,ctaHistN).map(p=>`<li><div class="row between"><b>${esc(docEtiqueta(p))}</b><span class="tnum"><b>${clp(p.total)}</b></span></div>
      <div class="row between xs muted" style="align-items:center"><span>${fechaCorta(p.fecha)} · ${plural(p.items.length,'producto')} · ${esc(MEDIOS[p.pago]||p.pago||'')}${pendEntrega(p)?' · <b>entrega pendiente</b>':''}</span>${est(p)}</div>
      <div class="row"><button class="btn sm ghost" type="button" data-a="doc-ver" data-id="${esc(p.id)}">Ver detalle</button></div></li>`).join('')}</ul>
    ${ps.length>ctaHistN?`<button class="btn soft" type="button" data-a="cta-hist-mas" style="width:100%">Ver ${Math.min(15,ps.length-ctaHistN)} más (de ${ps.length})</button>`:''}
  </section>`;
}
/* ===== 2.95: solicitudes al bot de clientes SAP (Telegram) ===== */
const BOT_MOTIVOS = ['Termino de giro','Negocio cerrado','Cambio de razón social','Cierre de sucursal','Cliente no compra','Clausurado','Cliente de temporada','Cliente duplicado','Remodelación','Siniestrado'];
const BOT_EST = {enviada:['#2563EB','Enviada'], aprobada:['#16A34A','Aprobada'], rechazada:['#DC2626','Rechazada'], borrador:['#94A3B8','Sin enviar']};
let botSt = {baja:null, motivo:'', nota:'', alta:false, f:'todas'};
const botUser = () => String(DB.botSap || 'bot_clientes_ct').replace(/^@/,'').trim();
const botUrl = () => 'https://t.me/'+encodeURIComponent(botUser());
const botLista = () => (DB.solSap ||= []);
const botIdHtml = s => s.botId ? `<span class="bot-id" title="N° de solicitud del bot">#${esc(s.botId)}</span>` : (s.estado==='enviada' ? `<div class="bot-pegar"><input class="input" id="bid-${esc(s.id)}" placeholder="Pega aquí la respuesta del bot o el #código" aria-label="N° de solicitud del bot"><button class="btn sm" type="button" data-a="bot-id" data-id="${esc(s.id)}">Guardar N°</button></div>` : '');
const botMias = () => botLista().filter(s=>esAdmin() || s.vid===DB.actual);
const botPendCli = cid => botLista().find(s=>s.cid===cid && s.tipo==='baja' && (s.estado==='enviada' || s.estado==='aprobada'));
function botUltCompra(cid){ let u = ''; DB.pedidos.forEach(p=>{ if (p.clienteId===cid && vigente(p) && !p.anterior && p.fecha>u) u = p.fecha; }); return u; }
function botTxtAlta(a){
  return ['Nuevo cliente', 'Nombre: '+(a.nombre||''), 'RUT: '+(a.rut||''), 'Dirección: '+(a.dir||''), 'Comuna: '+(a.comuna||''), 'Teléfono: '+(a.fono||''), 'Giro: '+(a.giro||''), 'Contacto: '+(a.contacto||''), 'Ruta: '+((yo()||{}).ruta||'')].filter(l=>!/: $/.test(l)).join('\n');
}

/* En la ficha del cliente */
function fichaBotSap(c){
  const s = botPendCli(c.id), abierto = botSt.baja===c.id;
  if (s) return `<section class="card bot-f" style="--c:${BOT_EST[s.estado][0]}"><div class="row between"><b>Inactivación en SAP</b><span class="bot-est">${BOT_EST[s.estado][1]}</span></div>
    <p class="xs muted" style="margin:4px 0 8px">Pedida el ${fechaHoraCorta(s.fecha)} · motivo: ${esc(s.motivo)}${s.nota?' · '+esc(s.nota):''}</p>
    ${botIdHtml(s)}${s.estado==='enviada'?`<p class="xs muted" style="margin:6px 0 8px">Para ver si ya la aprobaron, escribe <b>/mis_solicitudes</b> en el bot.</p>`:''}
    ${s.estado==='enviada'?`<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" type="button" data-a="bot-est" data-id="${esc(s.id)}" data-v="aprobada">Aprobada</button><button class="btn sm ghost" type="button" data-a="bot-est" data-id="${esc(s.id)}" data-v="rechazada">Rechazada</button><a class="btn sm ghost" href="${botUrl()}" target="_blank" rel="noopener">Abrir bot</a></div>`:''}</section>`;
  if (!abierto) return `<section class="card bot-f" style="--c:#64748B"><div class="row between" style="gap:8px"><div><b>Dar de baja en SAP</b><p class="xs muted" style="margin:2px 0 0">Prepara la solicitud y la envías al supervisor por el bot de Telegram.</p></div><button class="btn sm" type="button" data-a="bot-baja" data-id="${esc(c.id)}">Pedir inactivación</button></div></section>`;
  const uc = botUltCompra(c.id);
  return `<section class="card bot-f" style="--c:#DC2626"><b>Pedir inactivación en SAP</b>
    <p class="xs muted" style="margin:2px 0 8px">${c.codigo?'Código '+esc(c.codigo):'<span style="color:#DC2626">Este cliente no tiene código SAP en la app: agrégalo en «Editar» o escríbelo en el bot.</span>'} · ${uc?'última compra en la app el '+fechaDMA(fechaLocal(uc)):'sin compras registradas en la app'}</p>
    <span class="lbl">Motivo</span><div class="sg-chips" style="margin:4px 0 8px">${BOT_MOTIVOS.map(m=>`<button type="button" data-a="bot-mot" data-v="${esc(m)}" aria-pressed="${botSt.motivo===m}">${esc(m)}</button>`).join('')}</div>
    <div class="field"><label for="bot-nota">Detalle (opcional)</label><input class="input" id="bot-nota" value="${esc(botSt.nota)}" placeholder="Solo para tu registro en la app"></div>
    <ol class="bot-pasos"><li>Toca <b>Copiar código y abrir bot</b>.</li><li>En el bot, elige <b>/inactivar_cliente</b> en el Menú.</li><li>Pega el código <b>${esc(c.codigo||'')}</b> y envíalo.</li><li>Cuando pregunte «¿Por qué se inactiva?», toca el botón <b>${esc(botSt.motivo||'del motivo')}</b>.</li></ol>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn primary" type="button" data-a="bot-baja-ir" data-id="${esc(c.id)}">Copiar código y abrir bot</button><button class="btn ghost" type="button" data-a="bot-baja-x">Cancelar</button></div></section>`;
}

/* Tarjeta en Clientes */
function cardBotSap(base){
  const L = botMias().slice().sort((a,b)=>b.fecha.localeCompare(a.fecha)), env = L.filter(s=>s.estado==='enviada').length;
  const lim = Date.now() - 90*DIA_MS;
  const cand = base.filter(c=>!botPendCli(c.id)).map(c=>({c, u:botUltCompra(c.id)})).filter(x=>x.u && new Date(x.u).getTime() < lim).sort((a,b)=>a.u.localeCompare(b.u)).slice(0,8);
  const ver = botSt.f==='todas' ? L : L.filter(s=>s.estado===botSt.f);
  return `<details class="card vc" id="botsap" data-pl="botsap" ${plegAbierto('botsap')?'open':''}>
    <summary class="vc-sum"><span class="vc-ic" style="--c:#229ED9" aria-hidden="true">✈️</span><span class="vc-t"><b>Altas y bajas en SAP</b><span class="xs muted">Bot de Telegram @${esc(botUser())}${L.length?' · '+plural(L.length,'solicitud','solicitudes'):''}</span></span>${env?`<span class="vc-alerta" style="background:#2563EB">${env}</span>`:''}<span class="vc-fl" aria-hidden="true">›</span></summary>
    <div class="vc-cuerpo">
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm primary" type="button" data-a="bot-alta">${botSt.alta?'Cerrar':'+ Solicitar cliente nuevo'}</button><a class="btn sm" href="${botUrl()}" target="_blank" rel="noopener">Abrir bot</a></div>
      ${botSt.alta?`<div class="bot-alta"><p class="xs muted" style="margin:0">Llena lo que tengas. Al tocar el botón se copian los datos y se abre el bot: elige <b>/nuevo_cliente</b> y pega los datos, o envíale la foto de la boleta o factura.</p>
        <div class="grid2">${[['nombre','Nombre o razón social'],['rut','RUT'],['dir','Dirección'],['comuna','Comuna'],['fono','Teléfono'],['giro','Giro'],['contacto','Contacto']].map(([k,t])=>`<div class="field"><label for="ba-${k}">${t}</label><input class="input" id="ba-${k}" ${k==='comuna'?'value="Punta Arenas"':''}></div>`).join('')}</div>
        <button class="btn primary" type="button" data-a="bot-alta-ir">Copiar datos y abrir bot</button></div>`:''}
      ${cand.length?`<div><span class="lbl">Para revisar baja · sin compras hace más de 90 días</span><ul class="bot-cand">${cand.map(({c,u})=>`<li><div style="min-width:0"><b>${esc(c.nombre)}</b><span class="xs muted">${c.codigo?esc(c.codigo)+' · ':''}última compra ${fechaDMA(fechaLocal(u))}</span></div><button class="btn sm" type="button" data-a="bot-baja" data-id="${esc(c.id)}" data-ir="1">Pedir baja</button></li>`).join('')}</ul></div>`:''}
      ${L.length?`<div class="seg vc-seg" role="group" aria-label="Filtrar">${[['todas','Todas ('+L.length+')'],...['enviada','aprobada','rechazada'].filter(e=>L.some(s=>s.estado===e)).map(e=>[e,BOT_EST[e][1]+'s ('+L.filter(s=>s.estado===e).length+')'])].map(([v,t])=>`<button type="button" data-a="bot-f" data-v="${v}" aria-pressed="${botSt.f===v}">${t}</button>`).join('')}</div>
      <ul class="vc-lista">${ver.map(s=>`<li class="bot-it" style="--c:${BOT_EST[s.estado][0]}"><div class="row between" style="gap:8px;flex-wrap:nowrap;align-items:flex-start"><div style="min-width:0"><b>${s.tipo==='baja'?'Baja':'Alta'} · ${esc(s.nombre)}</b><span class="xs muted" style="display:block">${s.codigo?esc(s.codigo)+' · ':''}${fechaHoraCorta(s.fecha)}${s.motivo?' · '+esc(s.motivo):''}${esAdmin()&&vend(s.vid)?' · '+esc(vend(s.vid).ruta||vend(s.vid).nombre):''}</span></div><span class="bot-est">${BOT_EST[s.estado][1]}</span></div>
        ${botIdHtml(s)}
        <div class="row" style="gap:6px;flex-wrap:wrap">${s.estado==='enviada'?`<button class="btn sm" type="button" data-a="bot-est" data-id="${esc(s.id)}" data-v="aprobada">Aprobada</button><button class="btn sm ghost" type="button" data-a="bot-est" data-id="${esc(s.id)}" data-v="rechazada">Rechazada</button>`:`<button class="btn sm ghost" type="button" data-a="bot-est" data-id="${esc(s.id)}" data-v="enviada">Volver a enviada</button>`}<button class="btn sm ghost" type="button" data-a="bot-quitar" data-id="${esc(s.id)}">Quitar</button></div></li>`).join('')||'<li class="xs muted">Nada en este grupo.</li>'}</ul>`:'<p class="xs muted" style="margin:0">Las solicitudes que hagas aparecen aquí para seguir si el supervisor las aprobó.</p>'}
      <details class="mini"><summary class="small"><b>Nombre del bot</b></summary><div class="row" style="gap:6px;margin-top:8px"><input class="input" id="bot-user" value="${esc(botUser())}" style="flex:1"><button class="btn sm" type="button" data-a="bot-user">Guardar</button></div></details>
    </div></details>`;
}

async function botAccion(a, el){
  const id = el.dataset.id;
  switch(a){
    case 'bot-baja': botSt.baja = id; botSt.motivo = ''; botSt.nota = ''; if (el.dataset.ir){ ctaHistN = 15; menuCli = null; ctaCli = id; ctaForm = false; render(); setTimeout(()=>document.querySelector('.bot-f')?.scrollIntoView({block:'center'}), 60); } else render(); return true;
    case 'bot-baja-x': botSt.baja = null; render(); return true;
    case 'bot-mot': botSt.motivo = el.dataset.v; botSt.nota = $('#bot-nota')?.value || botSt.nota; render(); return true;
    case 'bot-baja-ir': { const c = cli(id); if (!c) return true; if (!botSt.motivo){ toast('Elige el motivo de la baja.'); return true; }
      const nota = ($('#bot-nota')?.value||'').trim();
      try { await navigator.clipboard.writeText(c.codigo || c.nombre); } catch(_){}
      window.open(botUrl(), '_blank', 'noopener');
      botLista().push({id:uid(), tipo:'baja', cid:c.id, codigo:c.codigo||'', nombre:c.nombre, motivo:botSt.motivo, nota, vid:DB.actual, fecha:new Date().toISOString(), estado:'enviada'});
      botSt.baja = null; guardar(); render(); toast((c.codigo?'Código '+c.codigo+' copiado. ':'')+'En el bot elige /inactivar_cliente y pégalo.', 7000); return true; }
    case 'bot-alta': botSt.alta = !botSt.alta; render(); return true;
    case 'bot-alta-ir': { const d = {}; ['nombre','rut','dir','comuna','fono','giro','contacto'].forEach(k=>d[k] = ($('#ba-'+k)?.value||'').trim());
      if (!d.nombre){ toast('Escribe al menos el nombre del cliente.'); return true; }
      try { await navigator.clipboard.writeText(botTxtAlta(d)); } catch(_){}
      window.open(botUrl(), '_blank', 'noopener');
      botLista().push({id:uid(), tipo:'alta', nombre:d.nombre, rut:d.rut, datos:d, vid:DB.actual, fecha:new Date().toISOString(), estado:'enviada'});
      botSt.alta = false; guardar(); render(); toast('Datos copiados. En el bot elige /nuevo_cliente y pégalos.', 7000); return true; }
    case 'bot-est': { const s = botLista().find(x=>x.id===id); if (!s) return true; s.estado = el.dataset.v; s.fechaEst = new Date().toISOString();
      if (s.tipo==='baja' && s.cid && cli(s.cid)){ const c = cli(s.cid); if (s.estado==='aprobada') c.sapBaja = s.fechaEst; else delete c.sapBaja; }
      guardar(); render(); toast('Solicitud marcada como '+BOT_EST[s.estado][1].toLowerCase()+'.'); return true; }
    case 'bot-quitar': confirmar('Quitar solicitud', 'Se borra solo de esta lista. No cambia nada en SAP ni en el bot.', ()=>{ DB.solSap = botLista().filter(x=>x.id!==id); guardar(); render(); }, 'Quitar'); return true;
    case 'bot-f': botSt.f = el.dataset.v; render(); return true;
    case 'bot-id': { const s = botLista().find(x=>x.id===id); if (!s) return true; const t = ($('#bid-'+id)?.value||'').trim();
      const m = t.match(/#\s*([0-9a-f]{6,})/i) || t.match(/\b([0-9a-f]{8,})\b/i);
      if (!m){ toast('No encontré el número. Pega el mensaje «Solicitud … #0a384df37e8f enviada…» o solo el código.'); return true; }
      s.botId = m[1].toLowerCase(); guardar(); render(); toast('N° de solicitud #'+s.botId+' guardado.'); return true; }
    case 'bot-user': { const v = ($('#bot-user')?.value||'').replace(/^@/,'').trim(); if (!/^[A-Za-z0-9_]{4,}$/.test(v)){ toast('Escribe el usuario del bot, por ejemplo bot_clientes_ct.'); return true; } DB.botSap = v; guardar(); render(); toast('Bot guardado: @'+v); return true; }
  }
  return false;
}

function vCuentaCli(c){
  const d = deudaInfo(c.id), pend = d ? d.pend : [], h0 = new Date().setHours(0,0,0,0);
  const lotes = {}; DB.pedidos.filter(p=>p.clienteId===c.id).forEach(p=>(p.abonos||[]).forEach(a=>{ const k = a.lote||a.id; (lotes[k] ||= {k, lote:a.lote, fecha:a.fecha, pago:a.pago, numero:a.numero, rut:a.rut, banco:a.banco, fotoId:a.fotoId, monto:0, docs:[], vendedorId:a.vendedorId, pid:p.id, aid:a.id}); lotes[k].monto += a.monto; lotes[k].docs.push(docEtiqueta(p)); }));
  const hist = Object.values(lotes).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const hoyISO = new Date().toISOString().slice(0,10);
  return `<div><button class="btn sm" type="button" data-a="cta-volver">← Volver</button>
    <p class="eyebrow" style="margin-top:12px">Ficha del cliente</p><h1>${esc(c.nombre)}</h1><p class="muted small">${[c.rut?'RUT '+esc(c.rut):'', c.codigo?'Cód. '+esc(c.codigo):'', textoCond(c)].filter(Boolean).join(' · ')}${c.sapBaja?' <span class="pill" style="background:#FEE2E2;color:#991B1B">Inactivado en SAP</span>':''}</p></div>
  <section class="card ficha-d"><div class="ficha-g">
      <div><span class="dk-t">Dirección</span><b>${esc([c.dir,c.comuna].filter(Boolean).join(', ')||'—')}</b></div>
      <div><span class="dk-t">Teléfono</span><b>${c.fono?esc(c.fono):'—'}</b></div>
      <div><span class="dk-t">Ruta y días de visita</span><b>${esc([c.ruta, (c.dias||[]).map(d=>DIAS[d]).join(', ')||'sin días'].filter(Boolean).join(' · '))}</b></div>
      <div><span class="dk-t">Ubicación</span><b>${c.geo?'Guardada'+(c.geo.auto?' (automática)':''):'Sin ubicación'}</b></div>
      ${c.contacto?`<div><span class="dk-t">Contacto</span><b>${esc(c.contacto)}</b></div>`:''}${c.email?`<div><span class="dk-t">Correo</span><b>${esc(c.email)}</b></div>`:''}
    </div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary sm" type="button" data-a="vender" data-id="${esc(c.id)}">Tomar pedido</button>
      ${c.fono&&esCelular(c.fono)?`<a class="btn sm" href="https://wa.me/${fonoDig(c.fono)}" target="_blank" rel="noopener">WhatsApp</a>`:''}${c.fono?`<a class="btn sm" href="tel:${esc(String(c.fono).replace(/[^\d+]/g,''))}">Llamar</a>`:''}
      ${c.geo?`<a class="btn sm" href="https://waze.com/ul?ll=${c.geo.lat},${c.geo.lng}&navigate=yes" target="_blank" rel="noopener">Waze</a>`:''}
      <button class="btn sm" type="button" data-a="ficha-docs">Ver documentos (${DB.pedidos.filter(p=>p.clienteId===c.id && !p.anterior).length}) ↓</button></div></section>
  ${fichaBotSap(c)}
  <section class="card"><div class="cob"><div><span class="dk-t">Por cobrar</span><b class="tnum">${clp(d?d.total:0)}</b><span class="muted small">${plural(d?d.n:0,'factura')}</span></div>
    <div><span class="dk-t">Vencido</span><b class="tnum" style="color:${d&&d.vencido?'#D92D20':'inherit'}">${clp(d?d.vencido:0)}</b><span class="muted small">${d&&d.nVenc?plural(d.nVenc,'factura'):'Nada vencido'}</span></div></div>
    <div class="row"><button class="btn primary" type="button" data-a="cta-abonar" data-id="${esc(c.id)}" ${d?'':'disabled'}>Abonar a la cuenta</button><button class="btn" type="button" data-a="cta-factura-nueva">${ctaForm?'Cerrar formulario':'Agregar factura pendiente'}</button></div>
    ${d?`<div class="row"><button class="btn sm" type="button" data-a="cta-pdf" data-id="${esc(c.id)}">Estado de cuenta (PDF)</button><a class="btn sm ghost" href="https://wa.me/${c.fono&&esCelular(c.fono)?fonoDig(c.fono):''}?text=${encodeURIComponent(textoEstadoCta(c))}" target="_blank" rel="noopener">Resumen por WhatsApp</a></div>`:''}
    ${d?'':'<p class="small muted">Este cliente no tiene facturas pendientes. Las ventas a crédito aparecen aquí solas. Si tiene una deuda anterior, agrégala como factura pendiente.</p>'}</section>
  ${ctaForm?`<section class="card"><h2>Agregar factura pendiente</h2><p class="small muted">Para deudas que el cliente ya tenía antes de usar la app. No suma a las ventas ni mueve stock: solo queda como deuda por cobrar.</p>
    <div class="field"><label for="cf-folio">N° de factura</label><input class="input" id="cf-folio" autocomplete="off" placeholder="Ej: 123456"></div>
    <div class="field"><label for="cf-fecha">Fecha de la factura</label><input class="input" id="cf-fecha" type="date" value="${hoyISO}" max="${hoyISO}"></div>
    <div class="field"><label for="cf-monto">Monto total (IVA incluido)</label><input class="input num" id="cf-monto" inputmode="numeric" autocomplete="off" placeholder="$0"></div>
    <div class="field"><label for="cf-abonado">Ya abonado antes (opcional)</label><input class="input num" id="cf-abonado" inputmode="numeric" autocomplete="off" placeholder="$0"></div>
    <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-a="cta-factura-nueva">Cancelar</button><button class="btn primary" type="button" data-a="cta-factura-guardar" data-id="${esc(c.id)}">Guardar factura</button></div></section>`:''}
  <section class="card"><h2>Facturas pendientes</h2>${pend.length?`<ul class="hist">${pend.map(p=>{ const venc = venceDe(p) < h0; return `<li><div class="row between"><b>${esc(docEtiqueta(p))}${p.anterior?' <span class="tag">Anterior</span>':''}</b><span class="tnum"><b>${clp(saldoPed(p))}</b></span></div>
      <div class="xs muted">${fechaCorta(p.fecha)} · total ${clp(p.total)}${p.abonos?.length?' · abonado '+clp(abonado(p)):''} · ${venc?'<b style="color:#D92D20">vencida</b>':'vence el '+fechaDM(venceDe(p))}</div>
      <div class="row"><button class="btn sm" type="button" data-a="cobrar" data-id="${esc(p.id)}">Abonar a esta</button><button class="btn sm ghost" type="button" data-a="doc-ver" data-id="${esc(p.id)}">Ver</button></div></li>`; }).join('')}</ul>`:'<p class="small muted">Sin facturas pendientes.</p>'}</section>
  ${histComprasHtml(c)}
  <section class="card"><h2>Historial de abonos</h2>${hist.length?`<ul class="hist">${hist.map(h=>`<li><div class="row between"><b>${fechaHora(h.fecha)}</b><span class="tnum"><b>${clp(h.monto)}</b></span></div>
      <div class="xs muted">${esc(MEDIOS[h.pago]||h.pago)}${h.numero?' · N° '+esc(h.numero):''}${txtPagador(h)?' · '+esc(txtPagador(h)):''} · ${esc(vend(h.vendedorId)?.nombre||'—')} · ${esc(h.docs.join(', '))}</div>
      <div class="row">${h.fotoId?`<button class="btn sm" type="button" data-a="ver-comp" data-f="${esc(h.fotoId)}" data-t="${esc(c.nombre+' · abono '+clp(h.monto))}"${compI({monto:h.monto, medio:MEDIOS[h.pago]||h.pago, numero:h.numero, fecha:h.fecha, pagador:txtPagador(h)})}>Ver comprobante</button>`:''}<a class="btn sm" href="https://wa.me/${c.fono&&esCelular(c.fono)?fonoDig(c.fono):''}?text=${encodeURIComponent(h.lote?textoAbonoLote(c,h.lote):textoAbono(DB.pedidos.find(p=>p.id===h.pid),DB.pedidos.find(p=>p.id===h.pid).abonos.find(a=>a.id===h.aid)))}" target="_blank" rel="noopener">WhatsApp</a></div></li>`).join('')}</ul>`:'<p class="small muted">Aún no hay abonos.</p>'}</section>`;
}
function vPreciosCli(c){
  const peds = pedidosAjustables(c.id);
  const filas = DB.productos.filter(p=>!pcSolo || precioEsp(c,p.sku)).map(p=>{ const e = precioEsp(c,p.sku), of = ofertaActiva(p);
    return `<tr data-t="${esc(norm(p.sku+' '+p.desc))}" class="${e?'pc-on':''}"><td>${esc(p.desc)}<div class="xs muted">SKU ${esc(p.sku)} · Display ×${p.disp}</div></td>
      <td class="r num">${clp(p.precio)}${of?`<div class="xs" style="color:var(--accent-ink)">Oferta ${clp(p.oferta)}</div>`:''}</td>
      <td class="r"><input class="input num pc-in" inputmode="numeric" data-pc="${esc(p.sku)}" value="${e||''}" placeholder="—" aria-label="Precio especial de ${esc(p.desc)} por unidad"></td>
      <td class="r small" id="pc-pct-${esc(p.sku)}">${pcTexto(p, e)}</td></tr>`; }).join('');
  return `<div><button class="btn sm" type="button" data-a="pc-volver">← Volver</button>
    <p class="eyebrow" style="margin-top:12px">Precios especiales</p><h1>${esc(c.nombre)}</h1><p class="muted small">${[c.codigo?'Cód. '+esc(c.codigo):'', esc(c.dir||''), esc(c.comuna||'')].filter(Boolean).join(' · ')}</p></div>
  <p class="notice info">Escribe el precio por <b>unidad</b> (${preciosConIva()?'IVA incluido':'neto'}) que paga este cliente. Deja vacío para usar el precio de lista. Si hay una oferta más baja, el cliente paga la oferta.${peds.length?` <b>Al guardar ${peds.length===1?'se ajusta solo el pedido':'se ajustan solos los '+peds.length+' pedidos'} que este cliente ya tiene hoy.</b>`:''}</p>
  <section class="card"><div class="row between"><input class="input" id="pc-q" placeholder="Buscar producto o SKU" style="flex:1 1 220px"><label class="row small" style="gap:8px;cursor:pointer"><input type="checkbox" id="pc-solo" ${pcSolo?'checked':''} style="width:20px;height:20px;accent-color:var(--accent)">Solo con precio especial (${nEsp(c)})</label></div>
    <div class="table-wrap"><table class="pc-tab"><thead><tr><th>Producto</th><th class="r">Precio lista</th><th class="r">Precio especial</th><th class="r">Diferencia</th></tr></thead><tbody>${filas||'<tr><td colspan="4" class="muted">Este cliente aún no tiene precios especiales.</td></tr>'}</tbody></table></div>
  </section>
  <div class="sticky-save"><button class="btn ghost" type="button" data-a="pc-volver">Cancelar</button><button class="btn primary" type="button" data-a="pc-guardar" data-id="${esc(c.id)}">Guardar precios</button></div>`;
}
function pcTexto(p, e){
  if (!e) return '<span class="muted">Lista</span>';
  if (e===p.precio) return '<span class="muted">Igual a lista</span>';
  const ofGana = ofertaActiva(p) && p.oferta < e;
  return (e<p.precio ? `<span class="pill ok">−${pctTxt(pctDesc(p.precio,e))}</span>` : `<span class="pill warn">+${pctTxt(Math.round((e/p.precio-1)*1000)/10)} sobre lista</span>`)+(ofGana?'<div class="xs muted">Gana la oferta</div>':'');
}
function guardarPreciosCli(c){
  const nuevo = Object.assign({}, c.precios||{}); let malo = '';
  document.querySelectorAll('[data-pc]').forEach(i=>{ const v = String(i.value).trim(); if (!v){ delete nuevo[i.dataset.pc]; return; } const n = parsePrecio(v); if (!(n>0)){ malo = i.dataset.pc; return; } nuevo[i.dataset.pc] = n; });
  if (malo){ toast('Revisa el precio de SKU '+malo+': debe ser un número mayor que 0.'); document.querySelector('[data-pc="'+malo+'"]')?.focus(); return; }
  const antes = c.precios||{}, cambiados = [...new Set([...Object.keys(antes),...Object.keys(nuevo)])].filter(k=>(antes[k]||0)!==(nuevo[k]||0));
  if (!cambiados.length){ toast('No hay cambios.'); return; }
  aplicarMapaCli(c, nuevo, cambiados, ()=>{ precCli = null; render(); });
}
function aplicarMapaCli(c, nuevo, cambiados, alFinal){
  const peds = pedidosAjustables(c.id).filter(p=>!(carro && carro.editId===p.id)).map(p=>{ const its = p.items.map(l=>{ if (!cambiados.includes(l.sku)) return l; const pr = prod(l.sku); if (!pr) return l; const pc = precioCliente(pr, c.id, nuevo); const n = Object.assign({}, l, {precio:pc.precio}); delete n.precioLista; delete n.especial; if (pc.precio<pr.precio) n.precioLista = pr.precio; if (pc.tipo==='especial') n.especial = true; return n; });
    return {p, its, t:totales(its)}; }).filter(x=>x.t.total!==x.p.total);
  const aplicar = ()=>{
    c.precios = nuevo; const ahora = new Date().toISOString();
    peds.forEach(({p,its,t})=>{
      const notas = its.filter((l,i)=>l.precio!==p.items[i].precio).map((l,i)=>l.desc+': '+clp(p.items.find(x=>x.sku===l.sku).precio)+' → '+clp(l.precio)+' c/u');
      const snap = q => ({total:q.total, pago:q.pago, doc:q.doc, items:q.items.map(l=>({sku:l.sku,desc:l.desc,cant:l.cant,modo:l.modo}))});
      const antesP = snap(p);
      Object.assign(p, {items:its, neto:t.neto, iva:t.iva, total:t.total});
      (p.ediciones ||= []).push({fecha:ahora, por:DB.actual, antes:antesP, despues:snap(p), nota:'Precio especial aplicado. '+notas.join(' · ')});
    });
    if (carro && carro.clienteId===c.id && carro.precios) cambiados.forEach(k=>delete carro.precios[k]);
    guardar(); alFinal();
    toast('Precios especiales guardados ('+plural(nEsp(c),'producto')+').'+(peds.length?' '+plural(peds.length,'pedido')+' de hoy ajustado'+(peds.length>1?'s':'')+'.':''));
  };
  if (peds.length) confirmar('Ajustar pedidos de hoy', 'Este cliente ya tiene '+plural(peds.length,'pedido')+' hoy. Se recalcularán automáticamente: '+peds.map(x=>nroDoc(x.p)+' '+clp(x.p.total)+' → '+clp(x.t.total)).join('; ')+'.', aplicar, 'Guardar y ajustar');
  else aplicar();
}
function vClientes(){
  const u = yo(); if (!u) return sinVendedor();
  if (ctaCli){ const c = cli(ctaCli); if (c) return vCuentaCli(c); ctaCli = null; }
  if (precCli){ const c = cli(precCli); if (c && esAdmin()) return vPreciosCli(c); precCli = null; }
  if (diaSel===null) diaSel = hoyDia();
  const ruta = (todasRutas && esAdmin()) || !u.ruta ? null : u.ruta;
  const vis = visitasHoy();
  const base = DB.clientes.filter(c=>!ruta||c.ruta===ruta);
  let lista = diaSel==='todos' || diaSel==='mes' ? base : diaSel==='riesgo' ? base.filter(c=>riesgoCliente(c).length) : ordenarVisita(clientesDelDia(diaSel, ruta).concat(clientesFueraDia(diaSel, ruta)), ruta, diaSel);
  const q = norm(qCli); if (q) lista = lista.filter(c=>norm([c.codigo,c.nombre,c.rut,c.dir,c.comuna,c.fono].join(' ')).includes(q));
  const esHoy = diaSel===hoyDia();
  const hechos = lista.filter(c=>vis[c.id]).length;
  cliSig = esHoy && typeof diaSel==='number' ? (lista.find(c=>!vis[c.id] && !fueraDeDia(c))||{}).id : null;
  const sinDia = base.filter(c=>!c.dias.length).length;
  const conteo = d => clientesDelDia(d, ruta).length + clientesFueraDia(d, ruta).length;
  const c = editCli ? cli(editCli) : null;
  const titulo = diaSel==='mes' ? 'Compras del mes' : diaSel==='todos' ? 'Todos los clientes' : diaSel==='riesgo' ? 'Clientes en riesgo' : DIAS[diaSel]+(esHoy?' · hoy':'');
  const nRiesgo = base.filter(c=>riesgoCliente(c).length).length;
  const conGeo = lista.filter(c=>c.geo && !vis[c.id]);
  /* Google Maps acepta hasta 10 paradas por enlace: rutas largas se dividen en tramos */
  const tramos = []; for (let k = 0; k < conGeo.length; k += 10) tramos.push(conGeo.slice(k, k+10));
  const urlTramo = (T, desde) => 'https://www.google.com/maps/dir/?api=1'+(desde?'&origin='+desde.geo.lat+','+desde.geo.lng:'')+'&destination='+T[T.length-1].geo.lat+','+T[T.length-1].geo.lng+(T.length>1?'&waypoints='+T.slice(0,-1).map(c=>c.geo.lat+','+c.geo.lng).join('%7C'):'')+'&travelmode=driving';
  const urlRuta = tramos.length ? urlTramo(tramos[0]) : '';
  const kmRuta = conGeo.slice(1).reduce((a,c,k)=>a+distKm(conGeo[k].geo, c.geo), 0);
  const sinGeo = esHoy && typeof diaSel==='number' ? lista.filter(c=>!c.geo && !vis[c.id]).length : 0;
  const sigC = cliSig ? cli(cliSig) : null;
  const vacio = !base.length
    ? `<div class="empty"><h3>Aún no tienes clientes</h3><p>Cárgalos desde Excel o agrégalos con el formulario.</p><button class="btn sm" type="button" data-a="ir-form-cli">Agregar cliente</button></div>`
    : q ? `<div class="empty"><h3>Sin resultados para «${esc(qCli)}»</h3><p>Busca por nombre, código, RUT, dirección, comuna o teléfono.</p><button class="btn sm ghost" type="button" data-a="limpiar-q">Limpiar búsqueda</button></div>`
    : `<div class="empty"><h3>Nadie para el ${esc(String(DIAS[diaSel]||'').toLowerCase())}</h3><p>Asigna días desde Editar, o revisa la lista completa.</p><button class="btn sm ghost" type="button" data-a="dia" data-d="todos">Ver todos</button></div>`;
  return `<header class="cl-head"><div><p class="eyebrow">${todasRutas&&esAdmin()?'Todas las rutas':'Ruta '+esc(u.ruta)}</p><h1>Clientes</h1></div>
    ${esAdmin()?`<div class="seg" role="group" aria-label="Rutas"><button type="button" data-a="rutas-cli" data-v="0" aria-pressed="${!todasRutas}">Mi ruta</button><button type="button" data-a="rutas-cli" data-v="1" aria-pressed="${todasRutas}">Todas</button></div>`:''}</header>
  <nav class="cl-days" aria-label="Día de visita">
    ${[1,2,3,4,5,6,7].map(d=>`<button type="button" data-a="dia" data-d="${d}" aria-pressed="${diaSel===d}" ${d===hoyDia()?'aria-current="date"':''}><span>${DIAS_C[d]}</span><b>${conteo(d)}</b></button>`).join('')}
    <button type="button" data-a="dia" data-d="todos" aria-pressed="${diaSel==='todos'}"><span>Todos</span><b>${base.length}</b></button>
    <button type="button" data-a="dia" data-d="riesgo" aria-pressed="${diaSel==='riesgo'}"><span>Riesgo</span><b>${nRiesgo}</b></button>
    <button type="button" data-a="dia" data-d="mes" aria-pressed="${diaSel==='mes'}"><span>Mes</span><b>${base.filter(c=>cobEstado(c,mesClave(new Date())).marcado).length}/${base.length}</b></button>
  </nav>
  ${diaSel==='mes' ? panelMes(base) : `<section class="cl-panel" aria-labelledby="cl-tit">
    <div class="cl-bar"><h2 id="cl-tit">${titulo}</h2>${lista.length?`<span class="cl-count">${esHoy?`<b>${hechos}</b>/${lista.length} visitados`:plural(lista.length,'cliente')}</span>`:''}</div>
    ${esHoy&&lista.length?`<div class="cl-prog" role="progressbar" aria-label="Clientes visitados" aria-valuemin="0" aria-valuemax="${lista.length}" aria-valuenow="${hechos}"><i style="width:${Math.round(hechos/lista.length*100)}%"></i></div>`:''}
    <div class="cl-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><label class="sr" for="q-cli">Buscar cliente</label><input id="q-cli" type="search" value="${esc(qCli)}" placeholder="Cliente, RUT, comuna o teléfono" autocomplete="off"></div>
    ${typeof diaSel==='number'&&lista.length>1&&!q?`<div class="row cl-acc" style="margin:6px 0">${ordenMode?`<button class="btn sm primary" type="button" data-a="ord-cerca">Ordenar por cercanía (desde donde estoy)</button><button class="btn sm" type="button" data-a="ord-modo">Listo</button>`:`<button class="btn sm" type="button" data-a="ord-modo">Ordenar visitas</button><a class="btn sm ghost" href="#mapa">Mapa</a><a class="btn sm ghost" href="#recorrido">Mi recorrido</a>${tramos.length===1?`<a class="btn sm ghost" href="${urlRuta}" target="_blank" rel="noopener">Ver ruta en Google Maps</a>`:tramos.map((T,k)=>`<a class="btn sm ghost" href="${urlTramo(T, k?tramos[k-1][tramos[k-1].length-1]:null)}" target="_blank" rel="noopener">Ruta tramo ${k+1} (${k*10+1}-${k*10+T.length})</a>`).join('')}`}</div>
    ${!ordenMode&&conGeo.length>1?`<p class="cl-hint">${plural(conGeo.length,'visita pendiente','visitas pendientes')} con ubicación · recorrido aprox. ${numTxt(kmRuta,1)} km en línea recta${sinGeo?' · '+plural(sinGeo,'cliente')+' sin ubicación (guárdala desde el menú ⋯ cuando estés en el local)':''}.</p>`:''}
    ${esHoy&&sigC&&!ordenMode?`<div class="sig-bar"><div><span class="xs">Siguiente visita</span><b>${esc(sigC.nombre)}</b><span class="xs">${esc([sigC.dir,sigC.comuna].filter(Boolean).join(', '))}</span></div><div class="row" style="gap:6px">${sigC.geo?`<a class="btn sm" href="https://waze.com/ul?ll=${sigC.geo.lat},${sigC.geo.lng}&navigate=yes" target="_blank" rel="noopener">Waze</a><a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${sigC.geo.lat},${sigC.geo.lng}" target="_blank" rel="noopener">Maps</a>`:`<button class="btn sm" type="button" data-a="cli-geo" data-id="${esc(sigC.id)}">Guardar ubicación</button>`}</div></div>`:''}${ordenMode?`<p class="xs muted">Usa Subir/Bajar o el orden por cercanía. Para ordenar por cercanía, primero guarda la ubicación de cada cliente (menú ⋯ → Guardar ubicación, estando en el local). ${plural(lista.filter(c=>c.geo).length,'cliente')} de ${lista.length} con ubicación.</p>`:''}`:''}
    ${diaSel==='riesgo'?`<p class="cl-hint">Clientes que pasaron su frecuencia habitual de compra o con 2 o más visitas seguidas sin compra.</p>`:''}
    ${sinDia&&diaSel!=='todos'&&!q?`<p class="cl-hint">${plural(sinDia,'cliente')} sin día de visita: aparecen solo en Todos.</p>`:''}
    <ul class="cl-list" role="list">
    ${lista.length?lista.map((c,i)=>filaCliente(c,i,vis[c.id],esHoy)).join(''):`<li class="cl-empty">${vacio}</li>`}
    </ul>
  </section>`}
  ${diaSel!=='mes'?cardBotSap(base):''}
  ${esAdmin()?vImportar('clientes'):''}
  ${c ? formCliente(c,u) : `<details class="pleg cli-addf" id="cli-addf" ${!DB.clientes.length?'open':''}><summary><span><b>+ Agregar cliente</b><span class="small muted">Nombre, RUT, dirección y días de visita</span></span>${CHEV}</summary>${formCliente(c,u)}</details>`}`;
}
const CONDICIONES = [[0,'Contado'],[7,'Crédito 7 días'],[15,'Crédito 15 días'],[21,'Crédito 21 días'],[30,'Crédito 30 días'],[45,'Crédito 45 días'],[60,'Crédito 60 días']];
const textoCond = c => c.credito ? 'Crédito '+c.credito+' días' : 'Contado';
function vendCli(c){ return vend(c.vendedorId) || DB.vendedores.filter(v=>v.activo!==false && v.ruta===c.ruta).sort((a,b)=>(a.rol==='admin')-(b.rol==='admin'))[0] || null; }
const nomVendCli = c => vendCli(c)?.nombre || c.vendedorTxt || '';
const fechaHora = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'})+' '+d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}); };
const esSucursal = c => DB.clientes.some(x=>x.id!==c.id && norm(x.nombre)===norm(c.nombre));
function filaCliente(c,i,v,esHoy){
  const deuda = deudaCliente(c.id);
  const tienePed = DB.pedidos.some(p=>p.clienteId===c.id);
  const abierto = menuCli===c.id;
  const marca = v ? (v.estado==='venta'?'ok':'warn') : '';
  const meta = [c.rut?'RUT '+esc(c.rut):'', c.codigo?'Cód. '+esc(c.codigo):''].filter(Boolean).join(' · ');
  const lugar = [esc(c.dir||''), esc(c.comuna||'')].filter(Boolean).join(', ');
  const nv = nomVendCli(c);
  const extra = [esc(textoDias(c.dias)), textoCond(c), nv?'Vendedor '+esc(nv):'', todasRutas?'Ruta '+esc(c.ruta):''].filter(Boolean).join(' · ');
  const deudor = deuda ? DB.pedidos.filter(p=>vigente(p)&&p.clienteId===c.id&&!p.pagado).sort((x,y)=>x.fecha.localeCompare(y.fecha))[0] : null;
  const comprasHoy = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.clienteId===c.id && fechaLocal(p.fecha)===hoy());
  const compro = comprasHoy.length>0 || v?.estado==='venta';
  const totHoy = comprasHoy.reduce((a,p)=>a+p.total,0);
  const det = cliDet.has(c.id), rg = riesgoCliente(c), di = deuda ? deudaInfo(c.id) : null;
  const sig = esHoy && !v && cliSig===c.id;
  const est = compro ? 'ok' : v ? 'no' : di && di.nVenc ? 'venc' : di ? 'debe' : sig ? 'sig' : '';
  const linea = [
    v ? (v.estado==='venta' ? `<span class="tag ok">Compró${totHoy?' '+clp(totHoy):''}${comprasHoy.length>1?' · '+comprasHoy.length+' pedidos':''} · ${hora(v.hora)}</span>` : `<span class="tag no"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>No compró${v.motivo?' · '+esc(v.motivo):''}</span>`) : sig ? '<span class="tag sig">Siguiente</span>' : '',
    encTagHtml(c.id), pteTagCli(c.id),
    di ? `<span class="tag ${di.nVenc?'venc':'debe'}">${di.nVenc?'Vencida':'Debe'} ${clp(deuda)} · ${di.nVenc?'hace '+plural(di.atraso,'día'):esc(textoVence(di))}</span>` : '',
    (()=>{ if (rg.length || v) return ''; const H = habitoCliente(c.id); return H.n>=2 && H.cada && H.dias!=null && H.dias>=H.cada ? `<span class="tag sig" title="Suele comprar cada ${H.cada} días">Toca comprar · hace ${H.dias} d</span>` : ''; })(),
    rg.length ? (diaSel==='riesgo' ? `<span class="tag riesgo" style="white-space:normal">⚠ ${esc(rg.join(' · '))}</span>` : '<span class="tag riesgo">⚠ En riesgo</span>') : '',
    (()=>{ const S = scoreCliente(c); return S ? `<span class="tag sc-tag-l sc-${S.letra}" title="Puntaje del cliente">${S.letra} · ${S.pts}</span>` : ''; })(),
    c.comuna ? `<span class="muted">${esc(c.comuna)}</span>` : ''].filter(Boolean).join(' ');
  return `<li data-flip-id="cli-${esc(c.id)}" class="cli cli-c ${est?'est-'+est:''} ${v?'hecho':''}${compro?' compro':''}">
    <span class="cli-num ${compro?'ok':v?'nc':marca}${sig?' sig':''}" ${compro?'title="Compró hoy"':v?'title="No compró: visita cerrada"':''} aria-hidden="true">${compro?ico('pedido',14):(v?'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="15" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>':i+1)}</span>
    <div class="cli-main">
      <button type="button" class="cli-name cli-nb" data-a="cli-det" data-id="${esc(c.id)}" aria-expanded="${det}">${esc(c.nombre)}${diaSel===hoyDia()&&fueraDeDia(c)?` <span class="tag fuera">Fuera de día${c.dias.length?' · '+esc(textoDias(c.dias)):''}</span>`:''}${esSucursal(c)?' <span class="tag">Sucursal</span>':''}${nEsp(c)?` <span class="tag esp">Precios especiales · ${nEsp(c)}</span>`:''}<span class="cli-chev" aria-hidden="true">${det?'▴':'▾'}</span></button>
      ${linea?`<p class="cli-line">${linea}</p>`:''}
    </div>
    ${c.fono?`<a class="cli-call" href="tel:+${fonoDig(c.fono)}" aria-label="Llamar a ${esc(c.nombre)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg></a>`:'<span></span>'}
      ${det?`<div class="cli-det cli-det-full">
        ${scoreHtml(c)}
        ${rg.length?`<p class="cli-meta"><span class="pill warn" style="white-space:normal;max-width:100%;height:auto;line-height:1.35">⚠ ${esc(rg.join(' · '))}</span></p>`:''}
        ${meta?`<p class="cli-meta tnum">${meta}</p>`:''}
        ${c.giro?`<p class="cli-meta">${esc(c.giro)}</p>`:''}
        ${(()=>{ const au = (DB.auditorias||[]).filter(x=>x.cid===c.id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0]; return au?`<p class="cli-meta">Última revisión de exhibición: ${fechaDMA(au.dia)}${au.precios.length?' · '+plural(au.precios.length,'precio')+' de competencia':''}</p>`:''; })()}
        ${lugar?`<p class="cli-meta">${lugar}</p>`:''}
        <p class="cli-meta">${extra}${c.fono?` · <a class="cli-tel" href="tel:+${fonoDig(c.fono)}">${esc(c.fono)}</a>`:''}</p>
      </div>`:''}
    ${ordenMode && typeof diaSel==='number'?`<div class="cli-act"><button class="btn sm" type="button" data-a="ord-mv" data-id="${esc(c.id)}" data-d="-1" aria-label="Subir a ${esc(c.nombre)}">↑ Subir</button><button class="btn sm" type="button" data-a="ord-mv" data-id="${esc(c.id)}" data-d="1" aria-label="Bajar a ${esc(c.nombre)}">↓ Bajar</button>${c.geo?'<span class="xs muted">📍 con ubicación</span>':'<span class="xs muted">Sin ubicación</span>'}</div>`:`<div class="cli-act">
      <button class="btn sm ${esHoy&&!v?'primary':'soft'}" type="button" data-a="vender" data-id="${esc(c.id)}">Tomar pedido</button>
      <button class="btn sm ${deuda?'':'ghost'}" type="button" data-a="cta-cli" data-id="${esc(c.id)}">${deuda?'Abonar':'Cuenta'}</button>
      ${esHoy&&!v?`<button class="btn sm ghost" type="button" data-a="nocompra" data-id="${esc(c.id)}">No compró</button>`:''}
      <div class="cmenu-wrap">
        <button class="btn sm ghost icon" type="button" data-a="cli-menu" data-id="${esc(c.id)}" aria-haspopup="menu" aria-expanded="${abierto}" aria-label="Más acciones para ${esc(c.nombre)}">${ico('dots',18)}</button>
        ${abierto?`<div class="cmenu" role="menu" aria-label="Acciones de ${esc(c.nombre)}"><div class="cmenu-h" aria-hidden="true">${esc(c.nombre)}</div>
          ${c.fono?`<a role="menuitem" href="tel:+${fonoDig(c.fono)}">Llamar</a><a role="menuitem" href="https://wa.me/${fonoDig(c.fono)}" target="_blank" rel="noopener">WhatsApp</a>`:''}
          <button role="menuitem" type="button" data-a="cta-cli" data-id="${esc(c.id)}">Cuenta y abonos${deuda?' ('+clp(deuda)+')':''}</button>
          ${tienePed?`<button role="menuitem" type="button" data-a="doc-cliente" data-id="${esc(c.id)}">Ver documentos</button>`:''}
          ${v&&esHoy?`<button role="menuitem" type="button" data-a="deshacer-visita" data-id="${esc(c.id)}">Deshacer visita</button>`:''}
          <button role="menuitem" type="button" data-a="cli-geo" data-id="${esc(c.id)}">${c.geo?'Actualizar ubicación (estoy en el local)':'Guardar ubicación (estoy en el local)'}</button>
          ${c.geo?`<a role="menuitem" href="https://www.google.com/maps/dir/?api=1&destination=${c.geo.lat},${c.geo.lng}" target="_blank" rel="noopener">Cómo llegar (Google Maps)</a><a role="menuitem" href="https://waze.com/ul?ll=${c.geo.lat},${c.geo.lng}&navigate=yes" target="_blank" rel="noopener">Ir con Waze</a>`:''}
          <button role="menuitem" type="button" data-a="aud-abrir" data-id="${esc(c.id)}">Foto de exhibición y competencia</button>
          <button role="menuitem" type="button" data-a="editar-cli" data-id="${esc(c.id)}">Editar cliente</button>
          ${esAdmin()?`<button role="menuitem" type="button" data-a="precios-cli" data-id="${esc(c.id)}">Precios especiales${nEsp(c)?' ('+nEsp(c)+')':''}</button>`:''}
          ${esAdmin()?`<hr><button role="menuitem" class="danger" type="button" data-a="borrar-cli" data-id="${esc(c.id)}">Eliminar cliente</button>`:''}
        </div>`:''}
      </div>${abierto?'<div class="cmenu-fondo" aria-hidden="true"></div>':''}
    </div>`}
    ${motivoPara===c.id?`<div class="cli-why"><span class="lbl">¿Por qué no compró?</span>${deudaCliente(c.id)>0?`<span class="xs muted">Este cliente tiene ${clp(deudaCliente(c.id))} pendiente de pago.</span>`:''}<div class="chips">${MOTIVOS.map(m=>`<button type="button" class="chip" data-a="motivo" data-id="${esc(c.id)}" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div></div>`:''}
  </li>`;
}
function formCliente(c,u){
  const com = c ? c.comuna : 'Punta Arenas';
  const opcCom = COMUNAS.concat(com && !COMUNAS.includes(com) ? [com] : []);
  return `<section class="card cl-form" id="form-cli" aria-labelledby="fc-tit"><div class="cl-bar"><h2 id="fc-tit">${c?'Editar cliente':'Agregar cliente'}</h2>${c?`<span class="cl-count">${esc(c.nombre)}</span>`:''}</div>
    <form id="f-cli" novalidate>
      <fieldset><legend>Identificación</legend><div class="form-grid">
        <div class="field" style="grid-column:1/-1"><label for="c-nombre">Nombre o razón social</label><input class="input" id="c-nombre" required value="${esc(c?.nombre)}" autocomplete="off"></div>
        <div class="field"><label for="c-codigo">Código</label><input class="input tnum" id="c-codigo" value="${esc(c?.codigo)}" autocomplete="off"></div>
        <div class="field"><label for="c-rut">RUT</label><input class="input tnum" id="c-rut" value="${esc(c?.rut)}" placeholder="12.345.678-9" autocomplete="off"></div>
        <div class="field" style="grid-column:1/-1"><label for="c-giro">Giro</label><input class="input" id="c-giro" value="${esc(c?.giro)}" placeholder="Ej: Almacén de abarrotes"></div>
        ${c?`<p class="cl-hint" style="grid-column:1/-1">Registrado: <b class="tnum">${c.creado?fechaHora(c.creado):'sin fecha'}</b>${c.modificado?` · Última modificación: <b class="tnum">${fechaHora(c.modificado)}</b>`:''}</p>`:''}
      </div></fieldset>
      <fieldset><legend>Contacto y ubicación</legend><div class="form-grid">
        <div class="field"><label for="c-fono">Teléfono</label><input class="input tnum" id="c-fono" type="tel" inputmode="tel" autocomplete="off" value="${esc(c?.fono)}" placeholder="+56 9 1234 5678"></div>
        <div class="field"><label for="c-comuna">Comuna</label><select class="input" id="c-comuna"><option value="">Sin comuna</option>${opcCom.map(x=>`<option ${com===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
        <div class="field" style="grid-column:1/-1"><label for="c-dir">Dirección (sucursal)</label><input class="input" id="c-dir" value="${esc(c?.dir)}" placeholder="Calle y número"><span class="cl-hint">Si el cliente tiene varias sucursales, agrega cada una como cliente aparte con su propia dirección.</span></div>
      </div></fieldset>
      <fieldset><legend>Ruta y condiciones</legend><div class="form-grid">
        <div class="field"><label for="c-vend">Vendedor</label><select class="input" id="c-vend"><option value="">Según la ruta${c&&!c.vendedorId&&nomVendCli(c)?' ('+esc(nomVendCli(c))+')':''}</option>${DB.vendedores.filter(x=>x.activo!==false).map(x=>`<option value="${esc(x.id)}" ${c?.vendedorId===x.id?'selected':''}>${esc(x.nombre)}${x.ruta?' · '+esc(x.ruta):''}</option>`).join('')}</select></div>
        <div class="field"><label for="c-ruta">Ruta</label><select class="input" id="c-ruta">${DB.rutas.map(r=>`<option ${(c?c.ruta:u.ruta)===r?'selected':''}>${esc(r)}</option>`).join('')}</select></div>
        <div class="field"><label for="c-cred">Condición de pago</label><select class="input" id="c-cred">${CONDICIONES.concat(c&&c.credito&&!CONDICIONES.some(x=>x[0]===c.credito)?[[c.credito,'Crédito '+c.credito+' días']]:[]).map(([v,t])=>`<option value="${v}" ${(c?.credito||0)===v?'selected':''}>${t}</option>`).join('')}</select></div>
        <div class="field"><label for="c-limite">Límite de crédito (monto, opcional)</label><input class="input num" id="c-limite" inputmode="numeric" value="${c&&c.limite>0?c.limite:''}" placeholder="Sin límite"></div>
        <div class="field" style="grid-column:1/-1"><span class="lbl" id="c-dias-l">Días de visita</span><div class="cl-week" role="group" aria-labelledby="c-dias-l">
          ${[1,2,3,4,5,6,7].map(d=>`<label><input type="checkbox" name="c-dia" value="${d}" ${(c?c.dias:[diaSel==='todos'?hoyDia():diaSel]).includes(d)?'checked':''}><span title="${DIAS[d]}">${DIAS_C[d]}</span></label>`).join('')}
        </div></div>
      </div></fieldset>
      <div class="cl-actions">${c&&esAdmin()?`<button class="btn ghost danger-tx" type="button" data-a="borrar-cli" data-id="${esc(c.id)}" style="margin-right:auto">Eliminar cliente</button>`:''}${c?'<button class="btn ghost" type="button" data-a="cancelar-cli">Cancelar</button>':''}<button class="btn primary" type="submit">${c?'Guardar cambios':'Agregar cliente'}</button></div>
    </form></section>`;
}


/* 2.170: en el teléfono el menú ⋯ se muestra como hoja inferior. La vista tiene una animación con transform que
   encierra a los elementos fixed, por eso el menú y su fondo se mueven al body después de cada render. */
function cmenuPortal(){
  document.querySelectorAll('body > .cmenu, body > .cmenu-fondo').forEach(x=>x.remove());
  if (!matchMedia('(max-width:719px)').matches) return;
  const m = document.querySelector('main .cmenu'); if (!m) return;
  const f = document.querySelector('main .cmenu-fondo');
  if (f) document.body.appendChild(f); document.body.appendChild(m);
}
