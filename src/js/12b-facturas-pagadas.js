/* ================= Facturas pagadas (2.162) =================
   · Aviso grande al completar el pago de una factura (no un mensaje que se pierde): qué se pagó, cuándo, con qué,
     en cuántos días, si fue a tiempo, y la deuda que le queda al cliente. Con botón para avisarle por WhatsApp.
   · Sello «PAGADA» en Documentos y en el detalle de la factura.
   · Bandeja «Facturas pagadas» en Inicio con las nuevas desde la última vez que se revisó.
   · Si alguien intenta cobrar una factura que ya está pagada, se avisa con el detalle del pago (evita cobrar dos veces). */
const fpFecha = p => p.cobro?.fecha || (p.abonos||[]).map(a=>a.fecha).sort().pop() || null;
/* pagada después de la venta: crédito o venta con saldo que se cobró más tarde (las ventas pagadas al momento no son «aviso») */
const fpEsEvento = p => !!p && vigente(p) && p.pagado && !!p.cobro && !p.pagadoDev && !!fpFecha(p);
function fpMedios(p){
  const s = new Set((p.abonos||[]).filter(a=>!a.previo).map(a=>a.pago)); if (!s.size && p.cobro) s.add(p.cobro.pago);
  return [...s].map(m=>m==='manual' ? 'marcada a mano' : (MEDIOS[m]||m)).join(' + ') || '—';
}
const fpDMA = iso => iso ? fechaDMA(fechaLocal(iso)) : '—';
const fpDiaN = iso => new Date(fechaLocal(iso)+'T12:00:00').getTime();
/* días que tardó en pagar y si fue dentro del plazo */
function fpPlazo(p){
  const f = fpFecha(p); if (!f) return null;
  const dias = Math.max(0, Math.round((fpDiaN(f) - fpDiaN(p.fecha))/864e5));
  const v = venceDe(p), atraso = v ? Math.round((fpDiaN(f) - new Date(v).setHours(12,0,0,0))/864e5) : 0;
  return {dias, atraso, txt: dias===0 ? 'pagada el mismo día' : 'pagada en '+plural(dias,'día'), ok: atraso<=0};
}
const fpVisto = () => { try { return localStorage.getItem(KEY+'_fpvisto') || ''; } catch(_){ return ''; } };
const fpMarcarVisto = () => { try { localStorage.setItem(KEY+'_fpvisto', new Date().toISOString()); } catch(_){} };
function fpVisibles(dias){
  const u = yo(), desde = Date.now() - (dias||7)*864e5;
  return DB.pedidos.filter(p=>fpEsEvento(p) && new Date(fpFecha(p)).getTime()>=desde && (esAdmin() || p.vendedorId===DB.actual || p.cobro?.vendedorId===DB.actual || (u?.ruta && cli(p.clienteId)?.ruta===u.ruta)))
    .sort((a,b)=>fpFecha(b).localeCompare(fpFecha(a)));
}
const fpNuevas = () => { const v = fpVisto(); return fpVisibles(7).filter(p=>!v || fpFecha(p) > v); };

/* sello reutilizable */
const fpSello = (p, chico) => `<span class="fp-sello${chico?' sm':''}" title="Pagada el ${esc(fpDMA(fpFecha(p)))}">${chico?'✓ Pagada '+esc(fechaDM(fpFecha(p))):'PAGADA'}</span>`;

/* tarjeta de detalle (factura abierta) */
function fpDetalleHtml(p){
  if (!fpEsEvento(p)) return '';
  const pl = fpPlazo(p), quien = vend(p.cobro?.vendedorId)?.nombre;
  return `<section class="card fp-card" aria-label="Factura pagada"><div class="fp-cab"><span class="fp-sello">PAGADA</span><div><b>${esc(fpDMA(fpFecha(p)))}</b><span>${esc(fpMedios(p))}${quien?' · cobró '+esc(quien):''}</span></div></div>
    <div class="fp-res"><div class="fp-tot2"><small>Total pagado</small><b>${clp(p.total)}</b></div>
      <div class="fp-tags"><span class="fp-tag">${pl.dias===0?'Pagó el mismo día':'Pagó en '+plural(pl.dias,'día')}</span><span class="fp-tag ${pl.ok?'ok':'bad'}">${pl.ok?'A tiempo':plural(pl.atraso,'día')+' de atraso'}</span></div></div>
    ${p.abonos?.filter(a=>!a.previo).length>1?`<p class="xs muted" style="margin:0">Pagada en ${plural(p.abonos.filter(a=>!a.previo).length,'abono')}.</p>`:''}
    <button class="btn sm fp-wa" type="button" data-a="fp-wa" data-id="${esc(p.id)}">${WA_ICO||''}Avisar al cliente</button></section>`;
}
const WA_ICO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="margin-right:6px"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';

/* mensaje al cliente */
function fpTextoCliente(ps){
  const c = cli(ps[0].clienteId) || {}, e = DB.empresa || {}, deuda = deudaCliente(ps[0].clienteId);
  const L = ['Hola '+(c.nombre||'')+', te confirmamos que recibimos tu pago ✅', ''];
  ps.forEach(p=>L.push('*'+docEtiqueta(p)+'* del '+fpDMA(p.fecha)+' por '+clp(p.total)+' — *PAGADA* el '+fpDMA(fpFecha(p))+' ('+fpMedios(p)+').'));
  L.push('', deuda>0 ? 'Saldo pendiente en tu cuenta: *'+clp(deuda)+'*.' : 'Tu cuenta quedó *al día*. ¡Gracias por tu puntualidad!');
  L.push('', '¡Gracias por tu preferencia!'+(e.nombre?' · '+e.nombre:'')+(yo()?.nombre?' · '+yo().nombre:''));
  return L.join('\n');
}
function fpUrlWa(ps){ const c = cli(ps[0].clienteId) || {}; const f = c.fono && esCelular(c.fono) ? fonoDig(c.fono) : ''; return 'https://wa.me/'+f+'?text='+encodeURIComponent(fpTextoCliente(ps)); }

/* aviso grande al completar el pago */
function fpAviso(ps, extra){
  ps = (ps||[]).filter(Boolean); if (!ps.length) return;
  const c = cli(ps[0].clienteId) || {}, deuda = deudaCliente(ps[0].clienteId), tot = ps.reduce((a,p)=>a+p.total,0);
  try { navigator.vibrate && navigator.vibrate([40,60,40]); } catch(_){}
  $('#panel-c').innerHTML = `<div class="fp-av" role="status" aria-live="assertive">
    <div class="fp-check" aria-hidden="true"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>
    <h2>${ps.length===1 ? 'Pago completo' : plural(ps.length,'factura pagada','facturas pagadas')}</h2><div style="text-align:center;margin-top:-4px">${fpSello(ps[0])}</div>
    <p class="fp-cli">${esc(c.nombre||'—')}${c.rut?' · '+esc(c.rut):''}</p>
    <ul class="fp-ls">${ps.map(p=>{ const pl = fpPlazo(p); return `<li><div><b>${esc(docEtiqueta(p))}</b><span>Emitida el ${esc(fpDMA(p.fecha))} · ${esc(pl.txt)}</span></div><div class="r"><b>${clp(p.total)}</b><span class="${pl.ok?'ok':'bad'}">${pl.ok?'A tiempo':plural(pl.atraso,'día')+' de atraso'}</span></div></li>`; }).join('')}</ul>
    ${ps.length>1?`<div class="fp-tot"><span>Total de facturas pagadas</span><b>${clp(tot)}</b></div>`:''}
    ${extra?`<p class="small muted" style="margin:0">${esc(extra)}</p>`:''}
    <div class="fp-deuda ${deuda>0?'':'ok'}">${deuda>0?`Al cliente le queda una deuda de <b>${clp(deuda)}</b>.`:'🎉 El cliente quedó <b>al día</b>: no debe nada.'}</div>
    <a class="btn wa block" href="${fpUrlWa(ps)}" target="_blank" rel="noopener">${WA_ICO}Avisar al cliente por WhatsApp</a>
    <div class="row" style="justify-content:space-between">${ps.length===1?`<button class="btn" type="button" data-a="fp-ver" data-id="${esc(ps[0].id)}">Ver factura</button>`:'<span></span>'}<button class="btn primary" type="button" data-a="panel-cerrar">Listo</button></div></div>`;
  $('#panel').hidden = false;
  setTimeout(()=>{ const b = document.querySelector('#panel .fp-av .btn.primary'); b && b.focus(); }, 60);
}
/* intento de cobrar algo que ya está pagado */
function fpYaPagada(p){
  const pl = fpPlazo(p) || {txt:'', ok:true}, quien = vend(p.cobro?.vendedorId)?.nombre;
  $('#panel-c').innerHTML = `<div class="fp-av fp-ya" role="alertdialog" aria-label="Factura ya pagada">
    <div class="fp-check info" aria-hidden="true">!</div>
    <h2>Esta factura ya está pagada</h2>
    <p class="fp-cli">${esc(docEtiqueta(p))} · ${esc(cli(p.clienteId)?.nombre||'—')}</p>
    <div class="fp-kpi"><div><small>Pagada el</small><b>${esc(fpDMA(fpFecha(p)))}</b></div><div><small>Con</small><b>${esc(fpMedios(p))}</b></div><div><small>Total</small><b>${clp(p.total)}</b></div></div>
    <p class="small muted" style="margin:0">${quien?'La cobró '+esc(quien)+'. ':''}No registres otro pago: si el cliente te volvió a pagar, es un pago de más.</p>
    <div class="row" style="justify-content:space-between"><button class="btn" type="button" data-a="fp-ver" data-id="${esc(p.id)}">Ver factura</button><button class="btn primary" type="button" data-a="panel-cerrar">Entendido</button></div></div>`;
  $('#panel').hidden = false;
}

/* bandeja en Inicio */
function cardFacturasPagadas(){
  if (!yo()) return '';
  const L = fpVisibles(7); if (!L.length) return '';
  const nv = fpNuevas(), ids = new Set(nv.map(p=>p.id)), h = hoy(), hoyL = L.filter(p=>fechaLocal(fpFecha(p))===h);
  const sum = a => a.reduce((t,p)=>t+p.total,0), aTiempo = L.filter(p=>fpPlazo(p).ok).length;
  return `<section class="card fp-in" aria-labelledby="fp-in-t"><div class="row between"><h2 id="fp-in-t"><span class="fp-dot" aria-hidden="true">✓</span>Facturas pagadas${nv.length?` <span class="fp-nv">${nv.length} nueva${nv.length>1?'s':''}</span>`:''}</h2>${nv.length?'<button class="btn sm ghost" type="button" data-a="fp-visto">Marcar como visto</button>':''}</div>
    <div class="fp-kpi"><div><small>Hoy</small><b>${hoyL.length} · ${clp(sum(hoyL))}</b></div><div><small>Últimos 7 días</small><b>${L.length} · ${clp(sum(L))}</b></div><div><small>A tiempo</small><b>${Math.round(aTiempo/L.length*100)}%</b></div></div>
    <ul class="fp-ls">${L.slice(0,5).map(p=>{ const pl = fpPlazo(p), q = vend(p.cobro?.vendedorId); return `<li class="${ids.has(p.id)?'nv':''}"><button type="button" data-a="fp-ver" data-id="${esc(p.id)}"><div><b>${esc(cli(p.clienteId)?.nombre||'—')}</b><span>${esc(docEtiqueta(p))} · ${esc(fechaHoraCorta(fpFecha(p)))} · ${esc(fpMedios(p))}${esAdmin()&&q?' · '+esc(q.ruta||q.nombre):''}</span></div><div class="r"><b>${clp(p.total)}</b><span class="${pl.ok?'ok':'bad'}">${pl.ok?'A tiempo':plural(pl.atraso,'día')+' tarde'}</span></div></button></li>`; }).join('')}</ul>
    ${L.length>5?`<a class="small" href="#documentos" data-a="doc-pagadas">Ver las ${L.length} facturas pagadas →</a>`:''}</section>`;
}
