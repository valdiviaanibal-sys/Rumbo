/* ================= Devoluciones ligadas a la factura ================= */
const DEV_MOT = {vencido:'Vencido', danado:'Dañado o quebrado', buen:'En buen estado (vuelve al stock)', error:'Error en el pedido', otro:'Otro'};
let devSt = null;
const udsDevueltas = (p, sku) => (p.devoluciones||[]).filter(d=>!d.anulada).reduce((a,d)=>a+(d.items.find(x=>x.sku===sku)?.uds||0),0);
const precioEfectivo = l => Math.round(lineaSubtotal(l) / Math.max(1, unidadesItem(l.cant, l.modo, l.disp)));
function leerDevForm(){
  if (!devSt) return;
  document.querySelectorAll('[data-devq]').forEach(i=>{ devSt.items[i.dataset.devq] = i.value; });
  const m = $('#dev-mot'), n = $('#dev-nota'); if (m) devSt.motivo = m.value; if (n) devSt.nota = n.value;
}
function secDevol(p){
  const D = p.devoluciones||[], dv = devuelto(p);
  const lista = D.length ? `<ul class="hist">${D.slice().reverse().map(d=>`<li><div class="row between"><b>${fechaHoraCorta(d.fecha)} · ${esc(DEV_MOT[d.motivo]||d.motivo)}</b><span class="tnum">${d.anulada?`<s>${clp(d.total)}</s>`:`<b>−${clp(d.total)}</b>`}</span></div>
      <div class="xs muted">${d.items.map(x=>esc(x.desc)+' · '+x.uds.toLocaleString('es-CL')+' un').join(' · ')}${d.nota?' · '+esc(d.nota):''}</div>
      <div class="row" style="align-items:center;gap:8px">${d.anulada?'<span class="pill neutral">Anulada</span>':d.nc?`<span class="pill ok">Nota de crédito N° ${esc(d.nc)}</span>`:`<span class="pill warn">Nota de crédito pendiente</span><input class="input" style="max-width:160px" id="nc-${esc(d.id)}" inputmode="numeric" placeholder="N° nota de crédito" aria-label="N° de la nota de crédito"><button class="btn sm" type="button" data-a="dev-nc" data-id="${esc(p.id)}" data-d="${esc(d.id)}">Registrar</button>`}
        ${d.fotoId?`<button class="btn sm ghost" type="button" data-a="ver-comp" data-f="${esc(d.fotoId)}" data-t="${esc('Devolución · '+docEtiqueta(p))}">Ver foto</button>`:''}${!d.anulada&&!d.nc?`<button class="btn sm ghost" type="button" data-a="dev-anular" data-id="${esc(p.id)}" data-d="${esc(d.id)}">Anular</button>`:''}</div></li>`).join('')}</ul>` : '';
  if (!devSt || devSt.id!==p.id) return `<section class="card"><div class="row between"><h2>Devoluciones</h2>${dv?`<span class="pill warn">−${clp(dv)}</span>`:''}</div>
    ${lista || '<p class="small muted">Si el cliente devuelve productos de esta venta (vencidos, dañados o por error), regístralos aquí: se descuentan de lo que debe y quedan anotados para la nota de crédito.</p>'}
    <div class="row"><button class="btn sm" type="button" data-a="dev-nueva" data-id="${esc(p.id)}">Registrar devolución</button></div></section>`;
  return `<section class="card"><h2>Registrar devolución</h2><p class="small muted">Escribe las <b>unidades</b> que devuelve. Máximo: lo vendido menos lo ya devuelto.</p>
    ${p.items.map(l=>{ const vend = unidadesItem(l.cant,l.modo,l.disp), max = vend - udsDevueltas(p,l.sku); return `<div class="total-line"><span>${esc(l.desc)}<br><span class="xs muted">Vendido ${vend.toLocaleString('es-CL')} un · ${clp(precioEfectivo(l))} c/u${max<vend?' · ya devuelto '+(vend-max).toLocaleString('es-CL')+' un':''}</span></span><input class="input num" style="max-width:90px" data-devq="${esc(l.sku)}" inputmode="numeric" placeholder="0" value="${esc(devSt.items[l.sku]||'')}" ${max>0?'':'disabled'} aria-label="Unidades devueltas de ${esc(l.desc)}"></div>`; }).join('')}
    <div class="field"><label for="dev-mot">Motivo</label><select class="input" id="dev-mot">${Object.entries(DEV_MOT).map(([k,t])=>`<option value="${k}" ${devSt.motivo===k?'selected':''}>${t}</option>`).join('')}</select><span class="xs muted">Vencido, dañado u otro: queda como merma (no vuelve a tu stock). En buen estado: vuelve a tu stock.</span></div>
    <div class="field"><label for="dev-nota">Nota (opcional)</label><input class="input" id="dev-nota" value="${esc(devSt.nota||'')}" placeholder="Ej: vencido el 20/11"></div>
    <div class="field"><span class="lbl">Foto (opcional)</span><div class="row"><label class="btn sm" for="dev-foto">${devSt.foto?'Cambiar foto':'Tomar foto'}</label>${devSt.foto?'<span class="pill ok">Foto lista</span>':''}</div><input type="file" id="dev-foto" accept="image/*" capture="environment" hidden></div>
    <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-a="dev-cancelar">Cancelar</button><button class="btn primary" type="button" data-a="dev-guardar" data-id="${esc(p.id)}">Guardar devolución</button></div></section>`;
}

