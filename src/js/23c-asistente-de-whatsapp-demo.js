/* ================= 2.176: Asistente de WhatsApp (DEMO) =================
   Simulador del bot que atendería a los clientes por WhatsApp. Funciona dentro de Rumbo, sin internet y sin costo:
   tú escribes como el cliente y el asistente responde con los datos reales de la app.
   · «¿Cuánto debo?»       → saldo, documentos pendientes y estado de cuenta en PDF.
   · «Precio del pan»      → precio para ESE cliente (especial u oferta), disponible o no.
   · «Ofertas / catálogo»  → ofertas vigentes.
   · «Quiero 10 bauducco y 2 cajas de tic tac» → borrador de pedido. NUNCA factura solo:
       queda en la bandeja «Por aprobar»; al aprobar se convierte en ENCARGO (no es venta hasta entregarlo y facturarlo).
   · «¿Cuándo pasan?»      → próximo día de ruta y vendedor.
   · «Hablar con alguien»  → deriva al vendedor (queda marcado en la bandeja).
   DB.wbPedidos = [{id, nro, creado, clienteId, items, neto, iva, total, para, estado:'por-aprobar'|'aprobado'|'rechazado', encargoId, demo:true}]
   DB.wbAvisos  = [{id, creado, clienteId, texto, visto}] */
const wbPedidos = () => (DB.wbPedidos ||= []);
const wbAvisos = () => (DB.wbAvisos ||= []);
const wbNro = b => 'B-'+String(b.nro||0).padStart(4,'0');
const wbVisible = cid => { const c = cli(cid); return !!c && (esAdmin() || !yo()?.ruta || c.ruta===yo().ruta); };
const wbPorAprobar = () => wbPedidos().filter(b=>b.estado==='por-aprobar' && wbVisible(b.clienteId));
const wbAvisosPend = () => wbAvisos().filter(a=>!a.visto && wbVisible(a.clienteId));
const wbPendTotal = () => wbPorAprobar().length + wbAvisosPend().length;
let wbSt = {cid:'', msgs:[], ctx:{}, tab:'chat', fallos:0};

/* ---------- texto ---------- */
const wbN = s => String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const WB_STOP = new Set('de del la las el los un una unos unas y o para por con sin que me mi mis tu te se al lo le les a en es hay tiene tienen quiero necesito mandame mandeme envia enviame enviar traeme traer favor porfa porfavor pedido pedir precio precios cuanto cuesta cuestan vale valen sale salen hola buenas buenos dias tardes noches gracias quisiera puedes podrias seria'.split(' '));
const wbToks = s => wbN(s).replace(/[^a-z0-9ñ ]/g,' ').split(/\s+/).filter(t=>t.length>=3 && !WB_STOP.has(t) && !/^\d+$/.test(t));
const wbFmt = s => esc(s).replace(/\*([^*\n]+)\*/g,'<b>$1</b>').replace(/(^|\s)_([^_\n]+)_/g,'$1<i>$2</i>').replace(/\n/g,'<br>');
const wbHora = d => new Date(d).toLocaleTimeString('es-CL',{hour:'2-digit', minute:'2-digit', hour12:false});
const wbEmp = () => (DB.empresa||{}).razon || 'tu distribuidora';
const wbVendDe = c => { const V = DB.vendedores.filter(v=>v.ruta && v.ruta===c?.ruta); return V.find(v=>v.rol!=='admin') || V[0] || yo() || {}; };

/* ---------- búsqueda de productos ---------- */
const wbBuscar = (q, max) => wbBuscarS(q, max).map(x=>x.p);
function wbBuscarS(q, max){
  const T = wbToks(q); if (!T.length) return [];
  return DB.productos.filter(p=>p.precio>0).map(p=>{
    const W = wbN(p.desc+' '+(p.marca||'')+' '+(p.cat||'')).replace(/[^a-z0-9ñ ]/g,' ').split(/\s+/).filter(Boolean);
    let s = 0; T.forEach(t=>{ const r = t.replace(/(es|s)$/,''); if (W.some(w=>w===t)) s += 3; else if (W.some(w=>w.startsWith(r) || (r.length>=4 && w.includes(r)))) s += 2; });
    if (String(p.sku)===String(q).trim()) s += 10;
    return {p, s: s ? s + (ofertaActiva(p)?0.2:0) : 0};
  }).filter(x=>x.s>=Math.min(3, T.length*2)).sort((a,b)=>b.s-a.s).slice(0, max||5);
}
/* stock disponible en el camión del vendedor de la ruta del cliente (descuenta lo apartado por entregas pendientes) */
function wbStock(cid, sku){ const v = wbVendDe(cli(cid)), vid = v.id || DB.actual; const s = stkVer(vid, sku); return Math.max(0, (s.fisico||0) - (typeof pteReservado==='function' ? pteReservado(vid, sku) : 0)); }
function wbProdCard(p, cid){
  const pc = precioCliente(p, cid), st = wbStock(cid, p.sku);
  return {sku:p.sku, desc:p.desc, precio:pc.precio, tipo:pc.tipo, antes: pc.precio<p.precio ? p.precio : 0, disp: p.disp>1 ? p.disp : 0, ok: st>0};
}

/* ---------- pedido en lenguaje natural ---------- */
const WB_ENV = /^(cajas?|cj|displays?|disp|dsp|paquetes?|tiras?|unidades?|unid|un|u)\b\.?/;
function wbParsePedido(txt){
  const limpio = wbN(txt).replace(/\b(quiero|necesito|quisiera|mandame|mandeme|enviame|traeme|me puedes|podrias|pedido|pedir|hola|porfa|por favor|favor|gracias)\b/g,' ');
  const partes = limpio.split(/,|;|\n|\+|\by\b|\btambien\b/).map(s=>s.trim()).filter(Boolean), items = [], noEnc = [], amb = [];
  partes.forEach(pt=>{
    const m = pt.match(/^(\d{1,4})\s*(.*)$/) || pt.match(/^(una?|dos|tres|cuatro|cinco|seis|diez|doce)\s+(.*)$/); if (!m) return;
    const NUM = {un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,diez:10,doce:12};
    let cant = /^\d+$/.test(m[1]) ? +m[1] : NUM[m[1]], resto = m[2].trim(), env = '';
    const e = resto.match(WB_ENV); if (e){ env = e[1]; resto = resto.slice(e[0].length).trim(); }
    resto = resto.replace(/^de\s+/,'');
    if (!cant || !resto) return;
    const L = wbBuscarS(resto, 6); if (!L.length){ noEnc.push(resto); return; }
    const top = L.filter(x=>Math.floor(x.s)===Math.floor(L[0].s));
    if (top.length>1){ amb.push({cant, env, q:resto, ops:top.slice(0,4).map(x=>x.p.sku)}); return; }
    const p = L[0].p, modo = wbModo(env, p);
    const ex = items.find(l=>l.sku===p.sku && l.modo===modo); if (ex) ex.cant += cant; else items.push({sku:p.sku, cant, modo});
  });
  return {items, noEnc, amb};
}
const wbModo = (env, p) => /^(caj|cj|disp|dsp|paq|tir)/.test(env||'') && p.disp>1 ? 'display' : 'unidad';
function wbSumar(lst){ const prev = wbSt.ctx.carro || []; lst.forEach(x=>{ const ex = prev.find(l=>l.sku===x.sku && l.modo===x.modo); if (ex) ex.cant += x.cant; else prev.push(x); }); wbSt.ctx.carro = prev; }
function wbPreguntaAmb(){
  const a = wbSt.ctx.amb[0], ops = a.ops.map(prod).filter(Boolean);
  return {t:'Tengo varias opciones de _'+a.q+'_ 🤔 ¿Cuál quieres? ('+(a.env?a.cant+' '+a.env:a.cant+' un')+')\n\n'+ops.map(p=>'• '+p.desc+' — '+clp(precioCliente(p, wbSt.cid).precio)).join('\n'), chips: ops.map(p=>p.desc).concat(['Ninguno'])};
}
function wbMostrarCarro(c, noEnc){
  const its = wbArmarItems(wbSt.ctx.carro||[], c.id); if (!its.length) return [{t:'Todavía no tengo productos en tu pedido. ¿Qué te mando?'}];
  const sinStock = its.filter(l=>wbStock(c.id, l.sku) < unidadesItem(l.cant,l.modo,l.disp));
  return [{t:'🛒 *Tu pedido*', card:{tipo:'carro', total:totales(its).total, lineas:its.map(l=>({sku:l.sku, desc:l.desc, cant: l.modo==='display' ? l.cant+' '+envNom(l,l.cant)+' x'+l.disp+' ('+unidadesItem(l.cant,l.modo,l.disp)+' un)' : l.cant+' un', pu: l.precio, sub:lineaSubtotal(l), falta: sinStock.includes(l)}))},
    pie:(noEnc&&noEnc.length?'❓ No encontré: '+noEnc.map(x=>'_'+x+'_').join(', ')+'. ¿Me lo describes de otra forma?\n\n':'')+'¿Lo confirmo? También puedes agregar más productos.', chips:['✅ Confirmar pedido','➕ Agregar más','❌ Cancelar']}];
}
function wbArmarItems(lst, cid){
  return lst.map(x=>{ const p = prod(x.sku); if (!p) return null; const pc = precioCliente(p, cid);
    return Object.assign({sku:p.sku, desc:p.desc, cant:x.cant, modo:x.modo, disp:p.disp||1, precio:pc.precio}, pc.precio<p.precio?{precioLista:p.precio}:{}, pc.tipo==='especial'?{especial:true}:{}, p.promo?{promo:{n:p.promo.n, m:p.promo.m}}:{});
  }).filter(Boolean);
}

/* ---------- motor de respuestas ---------- */
const WB_MENU = ['💰 ¿Cuánto debo?', '🔥 Ofertas', '🛒 Hacer un pedido', '🚚 ¿Cuándo pasan?', '👤 Hablar con el vendedor'];
function wbBienvenida(c){
  const v = wbVendDe(c), nom = (c.contacto||c.nombre||'').split(' ')[0];
  return {t:'¡Hola '+nom+'! 👋 Soy el asistente de *'+wbEmp()+'*.\nTe atiendo las 24 horas. Puedo ayudarte con:\n\n💰 Tu saldo y estado de cuenta\n🔥 Ofertas y precios\n🛒 Tomar tu pedido\n🚚 Cuándo pasa '+(v.nombre?'*'+v.nombre.split(' ')[0]+'*':'tu vendedor')+'\n\nEscríbeme como le escribirías a tu vendedor 🙂', chips: WB_MENU};
}
function wbResponder(txt){
  const c = cli(wbSt.cid); if (!c) return [{t:'Elige un cliente para simular.'}];
  const n = wbN(txt), ctx = wbSt.ctx, R = [];
  /* eligiendo entre opciones parecidas */
  if (ctx.amb && ctx.amb.length){
    const a = ctx.amb[0], p = a.ops.map(prod).filter(Boolean).find(x=>wbN(x.desc)===n) || (wbBuscar(txt,1)[0] && a.ops.includes(wbBuscar(txt,1)[0].sku) ? wbBuscar(txt,1)[0] : null);
    if (p || /^ninguno|^ninguna|^otro/.test(n)){
      ctx.amb.shift(); if (p) wbSumar([{sku:p.sku, cant:a.cant, modo:wbModo(a.env, p)}]);
      if (ctx.amb.length) return [wbPreguntaAmb()];
      return (ctx.carro||[]).length ? wbMostrarCarro(c) : [{t:'Ok. ¿Qué otro producto te mando?'}];
    }
    ctx.amb = null;
  }
  /* respuestas dentro de un pedido en curso */
  if (ctx.carro){
    if (/^(si|sí|ok|dale|confirmo|confirmar|listo|ya|correcto|perfecto)\b|✅/.test(n) || /confirm/.test(n)) return wbConfirmar(c);
    if (/cancel|no gracias|^no\b|anula|olvida/.test(n)) { ctx.carro = null; return [{t:'Listo, cancelé el pedido. ¿Te ayudo con algo más?', chips:WB_MENU}]; }
  }
  if (/hablar|vendedor|humano|persona|alguien|llamar|reclamo|problema/.test(n) && !/cuando/.test(n)){
    const v = wbVendDe(c); wbAvisos().push({id:uid(), creado:new Date().toISOString(), clienteId:c.id, texto:txt, visto:false}); guardar(); wbSt.fallos = 0;
    return [{t:'Claro 🙌 Le avisé a *'+(v.nombre||'tu vendedor')+'*'+(v.fono?' ('+v.fono+')':'')+'. Te va a escribir apenas pueda.\nMientras, ¿te ayudo con algo más?', chips:WB_MENU.slice(0,4)}];
  }
  if (/debo|deuda|saldo|cuenta|pagar|pendiente|factura|vencid/.test(n)){
    const d = deudaInfo(c.id); wbSt.fallos = 0;
    if (!d || !d.total) return [{t:'🎉 Tu cuenta está *al día*: no tienes facturas pendientes. ¡Gracias por tu puntualidad!', chips:['🔥 Ofertas','🛒 Hacer un pedido']}];
    const h0 = new Date().setHours(0,0,0,0);
    R.push({t:'Este es tu saldo pendiente 👇', card:{tipo:'saldo', total:d.total, vencido:d.vencido||0, mas: Math.max(0, d.pend.length-5),
      docs: d.pend.slice(0,5).map(p=>{ const v = venceDe(p), dd = v ? Math.round((h0-v)/DIA_MS) : 0; return {doc:docEtiqueta(p), fecha:fechaDMA(fechaLocal(p.fecha)), monto:saldoPed(p), venc: dd>0 ? 'Vencida hace '+plural(dd,'día') : (v ? 'Vence el '+fechaDMA(fechaLocal(new Date(v).toISOString())) : ''), mal: dd>0}; })}});
    R.push({doc:{tipo:'cta', nombre:'Estado_de_cuenta_'+String(c.nombre).replace(/[^\w]+/g,'_').slice(0,24)+'.pdf', det:plural(d.pend.length,'documento')+' · '+clp(d.total)}});
    R.push({t:'Puedes pagar por transferencia o a tu vendedor en la próxima visita. ¿Algo más?', chips:['🚚 ¿Cuándo pasan?','👤 Hablar con el vendedor']});
    return R;
  }
  if (/cuando|pasan|vienen|visita|llegan|dia de ruta|que dia|horario|reparto/.test(n)){
    const v = wbVendDe(c), f = proxVisita(c); wbSt.fallos = 0;
    const dias = (c.dias||[]).map(d=>DIAS[d]).join(' y ');
    return [{t: f ? '🚚 *'+(v.nombre||'Tu vendedor')+'* pasa '+(f===hoy()?'*hoy*':'el *'+encDiaTx(f)+'*')+'.'+(dias?'\nTu día de ruta: '+dias+'.':'')+'\n\nSi quieres, déjame tu pedido ahora y te lo lleva ese día 📦' : 'Todavía no tienes un día de ruta asignado. Le aviso a tu vendedor para coordinar.', chips:['🛒 Hacer un pedido','💰 ¿Cuánto debo?']}];
  }
  if (/oferta|promo|descuento|catalogo|liquidacion|novedad/.test(n)){
    wbSt.fallos = 0;
    const of = DB.productos.filter(p=>ofertaActiva(p) || precioCliente(p,c.id).tipo==='especial').slice(0,6);
    if (!of.length) return [{t:'Por ahora no hay ofertas vigentes. Pregúntame por cualquier producto y te digo su precio 🙂', chips:['🛒 Hacer un pedido']}];
    return [{t:'🔥 *Ofertas para ti esta semana*', card:{tipo:'prods', items:of.map(p=>wbProdCard(p, c.id))}, pie:'Para pedir, escribe por ejemplo:\n_'+wbEjemplo()+'_', chips:['🛒 Hacer un pedido']}];
  }
  /* pedido con cantidades */
  const pp = /\d|\b(una?|dos|tres|cuatro|cinco|seis|diez|doce)\s+\w/.test(n) ? wbParsePedido(txt) : {items:[], noEnc:[], amb:[]};
  if (pp.items.length || pp.amb.length){
    wbSt.fallos = 0; wbSumar(pp.items);
    if (pp.amb.length){ ctx.amb = pp.amb; ctx.noEnc = pp.noEnc;
      return (pp.items.length ? [{t:'Anoté '+pp.items.map(x=>x.cant+' '+(prod(x.sku)?.desc||'')).join(', ')+' ✍️'}] : []).concat([wbPreguntaAmb()]); }
    return wbMostrarCarro(c, pp.noEnc);
  }
  if (/pedido|pedir|comprar|encargar|agregar/.test(n)){
    wbSt.fallos = 0;
    return [{t:'¡Perfecto! 🛒 Escríbeme los productos con su cantidad, todo en un mensaje.\nPor ejemplo:\n_'+wbEjemplo()+'_', chips:[]}];
  }
  /* precio de un producto */
  const enc = wbBuscar(txt, 4);
  if (enc.length){
    wbSt.fallos = 0;
    return [{t: enc.length>1 ? 'Encontré '+enc.length+' productos:' : 'Aquí está 👇', card:{tipo:'prods', items:enc.map(p=>wbProdCard(p, c.id))}, pie:'¿Cuántos te mando? Escribe por ejemplo _6 '+enc[0].desc.split(' ').slice(0,2).join(' ').toLowerCase()+'_', chips:['🛒 Hacer un pedido']}];
  }
  if (/^(hola|buen|hey|alo|ola|saludos)/.test(n)) return [wbBienvenida(c)];
  if (/gracias|chao|adios|nos vemos/.test(n)) return [{t:'¡De nada! 🙌 Que tengas un buen día. Aquí estoy cuando me necesites.'}];
  wbSt.fallos++;
  if (wbSt.fallos>=2){ wbSt.fallos = 0; const v = wbVendDe(c); wbAvisos().push({id:uid(), creado:new Date().toISOString(), clienteId:c.id, texto:txt, visto:false}); guardar();
    return [{t:'Disculpa, no logro entenderte 🙏 Le pasé tu mensaje a *'+(v.nombre||'tu vendedor')+'* para que te responda directamente.', chips:WB_MENU.slice(0,3)}]; }
  return [{t:'No te entendí bien 🤔 Puedes preguntarme por tu saldo, ofertas, precios de un producto, o hacer un pedido.', chips:WB_MENU}];
}
function wbEjemplo(){
  const P = DB.productos.filter(p=>p.precio>0), a = P.find(p=>!(p.disp>1) && /pan|galleta|bebida|leche|arroz|aceite|azucar|fideo/i.test(p.desc)) || P[3] || P[0], b = P.find(p=>p.disp>1 && p!==a) || P[1];
  const corto = p => p ? p.desc.split(' ').slice(0,2).join(' ').toLowerCase() : 'galletas';
  return '10 '+corto(a)+' y 2 cajas de '+corto(b);
}
function wbConfirmar(c){
  const its = wbArmarItems(wbSt.ctx.carro||[], c.id); wbSt.ctx.carro = null;
  if (!its.length) return [{t:'No tengo productos en tu pedido todavía. ¿Qué te mando?'}];
  const t = totales(its); DB.wbSeq = (DB.wbSeq||0)+1;
  const b = {id:uid(), nro:DB.wbSeq, creado:new Date().toISOString(), clienteId:c.id, items:its, neto:t.neto, iva:t.iva, total:t.total, para: proxVisita(c) || '', estado:'por-aprobar', demo:true};
  wbPedidos().push(b); guardar(); wbBadge();
  const v = wbVendDe(c);
  return [{t:'✅ *Pedido recibido · '+wbNro(b)+'*\nTotal estimado *'+clp(t.total)+'*.\n\n'+(v.nombre?'*'+v.nombre.split(' ')[0]+'*':'Tu vendedor')+' lo revisa y te lo lleva '+(b.para?(b.para===hoy()?'*hoy*':'el *'+encDiaTx(b.para)+'*'):'en tu próxima visita')+'. La factura se emite al entregar.\n\n¡Gracias por tu pedido! 🙌'}];
}

/* ---------- aprobar / rechazar ---------- */
function wbAprobar(id){
  const b = wbPedidos().find(x=>x.id===id); if (!b || b.estado!=='por-aprobar') return;
  const c = cli(b.clienteId); if (!c){ toast('El cliente ya no existe.'); return; }
  const its = wbArmarItems(b.items.map(l=>({sku:l.sku, cant:l.cant, modo:l.modo})), c.id); if (!its.length){ toast('Los productos de este pedido ya no existen.'); return; }
  const t = totales(its), v = wbVendDe(c); DB.encSeq = (DB.encSeq||0)+1;
  const e = {id:uid(), nro:DB.encSeq, creado:new Date().toISOString(), vendedorId:v.id||DB.actual, clienteId:c.id, items:its, neto:t.neto, iva:t.iva, total:t.total,
    para: b.para && b.para>=hoy() ? b.para : (encParaDef(c) || hoy()), nota:'Pedido del asistente de WhatsApp '+wbNro(b)+(b.demo?' (demo)':''), estado:'pendiente', origen:'bot'};
  encargos().push(e); Object.assign(b, {estado:'aprobado', encargoId:e.id, aprobado:{fecha:new Date().toISOString(), por:DB.actual}}); guardar(); wbBadge();
  if (wbSt.cid===c.id) wbPush({de:'bot', t:'👍 *'+(v.nombre||'Tu vendedor').split(' ')[0]+'* aprobó tu pedido '+wbNro(b)+'. Queda como encargo *'+encNro(e)+'* para el *'+encDiaTx(e.para)+'*.'});
  toast('Aprobado: encargo '+encNro(e)+' de '+c.nombre+' para '+encDiaTx(e.para)+'. Aparecerá en Inicio el día de entrega.', 7000);
  wbPintarBandeja();
}
function wbRechazar(id){
  const b = wbPedidos().find(x=>x.id===id); if (!b) return; b.estado = 'rechazado'; b.rechazo = {fecha:new Date().toISOString(), por:DB.actual}; guardar(); wbBadge();
  if (wbSt.cid===b.clienteId) wbPush({de:'bot', t:'Tu pedido '+wbNro(b)+' no pudo ser confirmado. Tu vendedor te escribirá para coordinarlo 🙏'});
  toast('Pedido '+wbNro(b)+' rechazado.'); wbPintarBandeja();
}

/* ---------- vista ---------- */
function wbClientes(){ return DB.clientes.filter(c=>wbVisible(c.id)).sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre))); }
function wbBurbuja(m){
  if (m.doc) return `<div class="wb-m bot"><div class="wb-b wb-doc"><button type="button" class="wb-docb" data-a="wb-doc" data-k="${esc(m.doc.tipo)}"><span class="wb-pdf" aria-hidden="true">PDF</span><span><b>${esc(m.doc.nombre)}</b><small>${esc(m.doc.det||'')}</small></span></button><time>${wbHora(m.f)}</time></div></div>`;
  return `<div class="wb-m ${m.de==='yo'?'yo':'bot'}"><div class="wb-b${m.card?' wb-ancha':''}">${m.t?`<div class="wb-tx">${wbFmt(m.t)}</div>`:''}${m.card?wbCardHtml(m.card):''}${m.pie?`<div class="wb-tx wb-pie">${wbFmt(m.pie)}</div>`:''}<time>${wbHora(m.f)}${m.de==='yo'?' <span class="wb-ticks" aria-label="leído">✓✓</span>':''}</time></div></div>`;
}
function wbCardHtml(k){
  if (k.tipo==='prods') return `<div class="wb-pcs">${k.items.map(x=>`<div class="wb-pc">${fotoHtml(x.sku,52)}<div class="wb-pc-i"><b class="wb-pc-n">${esc(x.desc)}</b>
    <div class="wb-pc-p"><span class="wb-precio">${clp(x.precio)}</span><small>c/u</small>${x.tipo==='oferta'?`<span class="wb-tag of">OFERTA${x.antes?' −'+Math.round((1-x.precio/x.antes)*100)+'%':''}</span>`:x.tipo==='especial'?'<span class="wb-tag es">Precio especial</span>':''}</div>
    ${x.antes?`<s class="wb-antes">Antes ${clp(x.antes)}</s>`:''}${x.disp?`<span class="wb-pc-d">Display x${x.disp} · <b>${clp(x.precio*x.disp)}</b></span>`:''}
    <span class="wb-st ${x.ok?'ok':'no'}">${x.ok?'● Disponible':'● Consultar disponibilidad'}</span></div></div>`).join('')}</div>`;
  if (k.tipo==='carro') return `<div class="wb-rec">${k.lineas.map(l=>`<div class="wb-rl">${fotoHtml(l.sku,40)}<div class="wb-rl-i"><b>${esc(l.desc)}</b><span>${esc(l.cant)} · ${clp(l.pu)} c/u${l.falta?' · <em>confirmar stock</em>':''}</span></div><b class="wb-rl-s">${clp(l.sub)}</b></div>`).join('')}
    <div class="wb-rt"><span>Total estimado <small>IVA incl.</small></span><b>${clp(k.total)}</b></div></div>`;
  if (k.tipo==='saldo') return `<div class="wb-sal"><div class="wb-sal-h"><span>Saldo pendiente</span><b>${clp(k.total)}</b>${k.vencido?`<em>Vencido ${clp(k.vencido)}</em>`:''}</div>
    ${k.docs.map(d=>`<div class="wb-sd"><div><b>${esc(d.doc)}</b><span>Emitida el ${esc(d.fecha)}</span></div><div class="r"><b>${clp(d.monto)}</b>${d.venc?`<span class="${d.mal?'mal':''}">${esc(d.venc)}</span>`:''}</div></div>`).join('')}
    ${k.mas?`<p class="wb-sd-mas">… y ${plural(k.mas,'documento')} más</p>`:''}</div>`;
  return '';
}
const wbChips = ch => ch && ch.length ? `<div class="wb-chips" role="group" aria-label="Respuestas rápidas">${ch.map(x=>`<button type="button" class="wb-chip" data-a="wb-chip" data-k="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : '';
function wbBandejaHtml(){
  const P = wbPorAprobar().sort((a,b)=>b.creado.localeCompare(a.creado)), A = wbAvisosPend(), H = wbPedidos().filter(b=>b.estado!=='por-aprobar' && wbVisible(b.clienteId)).sort((a,b)=>b.creado.localeCompare(a.creado)).slice(0,8);
  const fila = b => { const c = cli(b.clienteId)||{}; return `<article class="wb-ped"><header><div><b>${esc(c.nombre||'—')}</b><span>${wbNro(b)} · ${esc(new Date(b.creado).toLocaleString('es-CL',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}))}${b.para?' · entregar '+esc(encDiaTx(b.para)):''}</span></div><b class="wb-tot">${clp(b.total)}</b></header>
    <ul>${b.items.map(l=>`<li><span>${esc(l.desc)}</span><b>${l.modo==='display'?l.cant+' '+esc(envNom(l,l.cant)):l.cant+' un'}</b></li>`).join('')}</ul>
    <div class="row"><button class="btn" type="button" data-a="wb-rechazar" data-id="${esc(b.id)}">Rechazar</button><button class="btn primary" type="button" data-a="wb-aprobar" data-id="${esc(b.id)}">✓ Aprobar → encargo</button></div></article>`; };
  return `<section class="wb-band">
    <p class="small muted" style="margin:0 0 10px">Nada se factura solo: lo que pide el cliente queda aquí. Al aprobar se convierte en <b>encargo</b> con alarma su día de ruta.</p>
    <h2 class="wb-h">Pedidos por aprobar${P.length?` <span class="wb-n">${P.length}</span>`:''}</h2>
    ${P.length ? P.map(fila).join('') : '<p class="muted small">Sin pedidos por aprobar. Simula uno en la pestaña Chat.</p>'}
    <h2 class="wb-h">Clientes que piden al vendedor${A.length?` <span class="wb-n">${A.length}</span>`:''}</h2>
    ${A.length ? A.map(a=>{ const c = cli(a.clienteId)||{}; return `<div class="wb-av"><div><b>${esc(c.nombre||'—')}</b><span>«${esc(String(a.texto).slice(0,90))}» · ${esc(wbHora(a.creado))}</span></div><div class="row">${c.fono&&esCelular(c.fono)?`<a class="btn sm" href="https://wa.me/${fonoDig(c.fono)}" target="_blank" rel="noopener">Escribirle</a>`:''}<button class="btn sm" type="button" data-a="wb-visto" data-id="${esc(a.id)}">Listo</button></div></div>`; }).join('') : '<p class="muted small">Nadie está esperando respuesta.</p>'}
    ${H.length?`<h2 class="wb-h">Historial</h2><ul class="wb-hist">${H.map(b=>`<li><span>${wbNro(b)} · ${esc(cli(b.clienteId)?.nombre||'—')}</span><b class="${b.estado==='aprobado'?'ok':'bad'}">${b.estado==='aprobado'?'Aprobado'+(b.encargoId?' · '+esc(encNro(encargos().find(e=>e.id===b.encargoId)||{})):''):'Rechazado'}</b></li>`).join('')}</ul>`:''}
    ${wbPedidos().length||wbAvisos().length?'<button class="btn sm" type="button" data-a="wb-limpiar" style="margin-top:14px">Borrar datos del demo</button>':''}
  </section>`;
}
function vAsistente(){
  const u = yo(); if (!u) return sinVendedor();
  const L = wbClientes(); if (!wbSt.cid || !wbVisible(wbSt.cid)) { wbSt.cid = L[0]?.id || ''; wbSt.msgs = []; wbSt.ctx = {}; }
  const c = cli(wbSt.cid);
  if (c && !wbSt.msgs.length){ const w = wbBienvenida(c); wbSt.msgs.push({de:'bot', t:w.t, f:new Date().toISOString()}); wbSt.chips = w.chips; }
  const np = wbPendTotal();
  setTimeout(wbAjustar, 0);
  return `<div class="wb wb-${wbSt.tab}">
    <div class="wb-top"><h1>Asistente de WhatsApp</h1><span class="wb-demo">DEMO</span></div>
    <p class="small muted" style="margin:-4px 0 10px">Escribe como si fueras el cliente. El asistente responde con los datos reales de Rumbo: saldos, precios, ofertas, día de ruta y pedidos.</p>
    <div class="seg wb-tabs" role="tablist"><button type="button" role="tab" data-a="wb-tab" data-k="chat" aria-pressed="${wbSt.tab==='chat'}">💬 Chat</button><button type="button" role="tab" data-a="wb-tab" data-k="band" aria-pressed="${wbSt.tab==='band'}">📥 Por aprobar${np?` <span class="wb-n">${np}</span>`:''}</button></div>
    ${wbSt.tab==='band' ? `<div id="wb-band">${wbBandejaHtml()}</div>` : `
    <div class="field wb-cli"><label for="wb-cli">Escribes como el cliente</label><select class="input" id="wb-cli" aria-label="Escribes como el cliente">${L.map(x=>`<option value="${esc(x.id)}"${x.id===wbSt.cid?' selected':''}>${esc(x.nombre)}${deudaCliente(x.id)>0?' · debe '+clp(deudaCliente(x.id)):''}</option>`).join('')}</select></div>
    <div class="wb-phone">
      <div class="wb-head"><span class="wb-av-ico" aria-hidden="true">${esc((wbEmp()[0]||'R').toUpperCase())}</span><div><b>${esc(wbEmp())}</b><small id="wb-estado">en línea</small></div><button type="button" class="wb-reset" data-a="wb-reiniciar" aria-label="Reiniciar conversación" title="Reiniciar conversación">↺</button></div>
      <div class="wb-msgs" id="wb-msgs" aria-live="polite">${wbSt.msgs.map(wbBurbuja).join('')}<div id="wb-chips-box">${wbChips(wbSt.chips)}</div></div>
      <form class="wb-in" id="wb-form" autocomplete="off"><input class="input" id="wb-in" placeholder="Escribe un mensaje" aria-label="Mensaje del cliente" enterkeyhint="send"><button type="submit" class="wb-send" aria-label="Enviar"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg></button></form>
    </div>
    <details class="wb-ej"><summary>Ideas para probar</summary><ul>${['¿Cuánto debo?','Precio del '+((DB.productos[0]?.desc||'pan').split(' ')[0].toLowerCase()),'¿Tienen ofertas?',wbEjemplo(),'¿Cuándo pasan?','Quiero hablar con alguien'].map(x=>`<li><button type="button" class="wb-chip" data-a="wb-chip" data-k="${esc(x)}">${esc(x)}</button></li>`).join('')}</ul></details>`}
  </div>`;
}
/* El chat ocupa justo el alto visible entre la barra superior y la barra inferior (también con el teclado abierto) */
function wbAjustar(fijar){
  const ph = $('.wb-phone'), cl = $('.wb-cli'); if (!ph || !cl) return;
  const vv = window.visualViewport, alto = vv ? vv.height : innerHeight;
  const top = document.querySelector('header.top'), hTop = top ? top.getBoundingClientRect().height : 0;
  const bot = $('#bottom'), hBot = bot && getComputedStyle(bot).display!=='none' && alto > 520 ? (innerHeight - bot.getBoundingClientRect().top) : 0;
  const hCli = cl.getBoundingClientRect().height;
  ph.style.height = Math.max(360, Math.round(alto - hTop - hBot - hCli - 22)) + 'px';
  if (fijar !== false){ const y = cl.getBoundingClientRect().top + scrollY - hTop - 6; window.scrollTo({top: Math.max(0, y)}); }
  wbScroll();
}
if (window.visualViewport) visualViewport.addEventListener('resize', ()=>{ if (location.hash==='#asistente' && wbSt.tab==='chat') wbAjustar(); });
addEventListener('resize', ()=>{ if (location.hash==='#asistente' && wbSt.tab==='chat') wbAjustar(false); });
function wbScroll(){ const m = $('#wb-msgs'); if (m) m.scrollTop = m.scrollHeight; }
function wbPush(m){
  m.f = m.f || new Date().toISOString(); wbSt.msgs.push(m);
  const box = $('#wb-msgs'); if (!box) return;
  $('#wb-chips-box')?.remove(); box.insertAdjacentHTML('beforeend', wbBurbuja(m)); wbScroll();
}
let wbOcupado = false;
async function wbEnviar(txt){
  txt = String(txt||'').trim(); if (!txt || wbOcupado || !wbSt.cid) return;
  wbOcupado = true; wbSt.chips = []; wbPush({de:'yo', t:txt}); const inp = $('#wb-in'); if (inp) inp.value = '';
  const box = $('#wb-msgs'), est = $('#wb-estado');
  box?.insertAdjacentHTML('beforeend', '<div class="wb-m bot" id="wb-typing"><div class="wb-b wb-dots" aria-label="escribiendo"><i></i><i></i><i></i></div></div>'); wbScroll(); if (est) est.textContent = 'escribiendo…';
  let R; try { R = wbResponder(txt); } catch(err){ console.warn('asistente', err); R = [{t:'Uy, tuve un problema para responder. Le aviso a tu vendedor 🙏'}]; }
  for (let i = 0; i < R.length; i++){
    await new Promise(r=>setTimeout(r, i ? 450 : 750));
    $('#wb-typing')?.remove(); const m = R[i]; wbPush({de:'bot', t:m.t, doc:m.doc, card:m.card, pie:m.pie});
    if (i < R.length-1){ box?.insertAdjacentHTML('beforeend', '<div class="wb-m bot" id="wb-typing"><div class="wb-b wb-dots"><i></i><i></i><i></i></div></div>'); wbScroll(); }
    if (m.chips) wbSt.chips = m.chips;
  }
  if (est) est.textContent = 'en línea';
  if (wbSt.chips?.length && box){ box.insertAdjacentHTML('beforeend', `<div id="wb-chips-box">${wbChips(wbSt.chips)}</div>`); wbScroll(); }
  wbOcupado = false; $('#wb-in')?.focus({preventScroll:true});
}
function wbPintarBandeja(){ const b = $('#wb-band'); if (b) b.innerHTML = wbBandejaHtml(); wbBadge(); }
function wbBadge(){ const n = wbPendTotal(); document.querySelectorAll('[data-a="wb-tab"][data-k="band"] .wb-n').forEach(x=>{ x.textContent = n; x.hidden = !n; }); }
function wbAccion(a, el){
  const id = el.dataset.id;
  switch(a){
    case 'wb-tab': wbSt.tab = el.dataset.k; render(); if (wbSt.tab==='chat') setTimeout(wbScroll, 0); return true;
    case 'wb-chip': { let k = el.dataset.k || ''; k = k.replace(/^[^\wáéíóúñ¿¡]+\s*/i,''); if (/^Agregar más$/i.test(k)){ wbPush({de:'bot', t:'Dale, escríbeme lo que quieres agregar con su cantidad 🙂'}); $('#wb-chips-box')?.remove(); $('#wb-in')?.focus(); return true; } wbEnviar(k); return true; }
    case 'wb-reiniciar': wbSt.msgs = []; wbSt.ctx = {}; wbSt.fallos = 0; render(); setTimeout(wbScroll, 0); return true;
    case 'wb-doc': { const c = cli(wbSt.cid); if (c && el.dataset.k==='cta'){ try { const b = pdfBlob(pdfEstadoCuenta(c)), u = URL.createObjectURL(b); const w = window.open(u, '_blank'); if (!w) bajar(b, 'estado_cuenta.pdf'); setTimeout(()=>URL.revokeObjectURL(u), 60000); } catch(err){ toast('No se pudo abrir el PDF.'); } } return true; }
    case 'wb-aprobar': wbAprobar(id); return true;
    case 'wb-rechazar': confirmar('Rechazar pedido', '¿Rechazar este pedido del asistente? El cliente recibirá un aviso de que su vendedor lo contactará.', ()=>wbRechazar(id)); return true;
    case 'wb-visto': { const x = wbAvisos().find(v=>v.id===id); if (x){ x.visto = true; guardar(); } wbPintarBandeja(); return true; }
    case 'wb-limpiar': confirmar('Borrar demo', 'Se borran los pedidos por aprobar y avisos del asistente (los encargos ya aprobados se mantienen).', ()=>{ DB.wbPedidos = []; DB.wbAvisos = []; guardar(); wbPintarBandeja(); toast('Datos del demo borrados.'); }); return true;
  }
  return false;
}
document.addEventListener('submit', e=>{ if (e.target && e.target.id==='wb-form'){ e.preventDefault(); wbEnviar($('#wb-in')?.value); } });
document.addEventListener('change', e=>{ if (e.target && e.target.id==='wb-cli'){ wbSt.cid = e.target.value; wbSt.msgs = []; wbSt.ctx = {}; wbSt.fallos = 0; render(); setTimeout(wbScroll, 0); } });
