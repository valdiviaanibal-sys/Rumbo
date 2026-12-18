/* ================= 2.115: Confirmación del pedido al cliente ================= */
let docConf = false;
const esRemoto = p => !!(p.origen || p.distancia);
const porConfirmar = () => DB.pedidos.filter(p=>esRemoto(p) && !p.confirmado && vigente(p) && !p.anterior && (esAdmin() || p.vendedorId===DB.actual) && Date.now()-new Date(p.ingresado||p.fecha).getTime() < 7*DIA_MS);
function partesConfirma(p){
  const va = p.items.filter(l=>!lineaPend(p,l)), otro = p.items.filter(l=>lineaPend(p,l)), f = p.faltas||{};
  const cantTx = l => { const u = unidadesItem(l.cant,l.modo,l.disp); return l.modo==='display' ? l.cant+' '+envAb(envDe(prod(l.sku)),l.cant)+(l.disp>1?' ('+u.toLocaleString('es-CL')+' un)':'') : u.toLocaleString('es-CL')+' un'; };
  const menos = Object.entries(f.menos||{}).map(([sku,n])=>({sku, desc:p.items.find(l=>l.sku===sku)?.desc||prod(sku)?.desc||sku, n})).filter(x=>x.n>0);
  return {va, otro, sin:f.sin||[], menos, cantTx, en:entregaDe(p)};
}
function textoConfirma(p){
  const c = cli(p.clienteId)||{}, u = vend(p.vendedorId)||{}, P = partesConfirma(p), L = [];
  const n = p.origen?.id ? 'N° '+p.origen.id : nroDoc(p), saludo = c.contacto ? c.contacto.split(' ')[0] : c.nombre;
  L.push('*✅ Pedido confirmado · '+n+'*', '', 'Hola '+(saludo||'')+', recibimos tu pedido'+(p.origen?.t?' del '+fechaDMA(fechaLocal(new Date(p.origen.t).toISOString())):'')+'. Así queda:');
  const lin = l => { const x = preciosLinea(l); return '• '+P.cantTx(l)+' '+l.desc+' — '+clp(lineaSubtotal(l))+(x?' _('+x.env+' '+clp(x.pDisp)+' · '+clpU(x.pUnit)+' c/u)_':''); };
  if (P.va.length){ L.push('', '*📦 Va en esta entrega ('+P.va.length+')*'); P.va.forEach(l=>L.push(lin(l))); }
  if (P.otro.length){ L.push('', '*⏳ Te lo llevamos '+(P.en.prometida?'el '+new Date(P.en.prometida+'T12:00:00').toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'}):'en la próxima visita')+' ('+P.otro.length+')*'); P.otro.forEach(l=>L.push(lin(l))); }
  if (P.menos.length){ L.push('', '*⚠️ Va menos de lo pedido*'); P.menos.forEach(x=>L.push('• '+x.desc+': faltaron '+x.n.toLocaleString('es-CL')+' un')); }
  if (P.sin.length){ L.push('', '*❌ Sin stock por ahora ('+P.sin.length+')*'); P.sin.forEach(x=>L.push('• '+x.desc)); L.push('_Te avisamos apenas llegue._'); }
  L.push('', '*Total: '+clp(p.total)+'*'+(p.pago?' · '+(MEDIOS[p.pago]||p.pago):'')+(p.pago==='credito'?' · vence el '+fechaDMA(fechaLocal(new Date(venceDe(p)).toISOString())):''));
  L.push('', 'Si algo no calza, responde este mensaje. ¡Gracias por tu compra!', '— '+(u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:''));
  return L.join('\n');
}
function urlWaConfirma(p){ const c = cli(p.clienteId)||{}; const f = c.fono && esCelular(c.fono) ? fonoDig(c.fono) : ''; return 'https://wa.me/'+f+'?text='+encodeURIComponent(textoConfirma(p)); }
function secConfirma(p){
  const c = cli(p.clienteId)||{}, P = partesConfirma(p), remoto = esRemoto(p), cel = c.fono && esCelular(c.fono), cf = p.confirmado;
  const nIt = (x, t, cls) => x ? `<div class="cf-k ${cls}"><b>${x}</b><span>${t}</span></div>` : '';
  return `<details class="card pleg-f cf" data-pl="conf"${plegAbierto('conf')||(remoto&&!cf)?' open':''}><summary><b>📲 Confirmación al cliente</b>${cf?`<span class="pill ok">Enviada ${esc(fechaHoraCorta(cf.fecha).slice(0,5))}</span>`:remoto?'<span class="pill warn">Por enviar</span>':'<span class="pill neutral">Opcional</span>'}</summary>
    <p class="xs muted" style="margin:6px 0 10px">${remoto?'Este pedido llegó por WhatsApp. El cliente no ve el picking: avísale qué va en la entrega, qué llega otro día y qué no hay.':'Envía al cliente el detalle de su pedido.'}</p>
    <div class="cf-kpi">${nIt(P.va.length,'van','ok')}${nIt(P.otro.length,'otro día','pe')}${nIt(P.menos.length,'con menos','me')}${nIt(P.sin.length,'sin stock','no')}<div class="cf-k tot"><b>${clp(p.total)}</b><span>${esc(MEDIOS[p.pago]||p.pago||'')}</span></div></div>
    <div class="cf-chat" aria-label="Vista previa del mensaje"><div class="cf-bur">${esc(textoConfirma(p)).replace(/\*([^*\n]+)\*/g,'<b>$1</b>').replace(/_([^_\n]+)_/g,'<i>$1</i>').replace(/\n/g,'<br>')}<span class="cf-hora">${new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})} ✓✓</span></div></div>
    ${cel?'':`<p class="notice small">${esc(c.nombre||'El cliente')} no tiene un celular válido en su ficha. WhatsApp se abrirá para que elijas el chat.</p>`}
    <div class="vx-acc dos"><a class="vx-b pri ancho" href="${esc(urlWaConfirma(p))}" target="_blank" rel="noopener" data-a="conf-marcar" data-id="${esc(p.id)}" data-via="wa"><i aria-hidden="true">💬</i>${cf?'Enviar de nuevo':'Enviar por WhatsApp'}</a><button class="vx-b" type="button" data-a="conf-marcar" data-id="${esc(p.id)}" data-via="copia"><i aria-hidden="true">📋</i>Copiar</button></div>
    ${cf?`<p class="xs muted" style="margin:8px 0 0">✓ Enviada el ${esc(fechaHoraCorta(cf.fecha))} por ${esc(vend(cf.por)?.nombre||'—')}. <button class="lnk" type="button" data-a="conf-quitar" data-id="${esc(p.id)}">Marcar como no enviada</button></p>`:''}
  </details>`;
}
