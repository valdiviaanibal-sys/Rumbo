/* ================= Inicio (tablero) ================= */
/* Mi mes: avance contra la meta mensual, proyección y comisión estimada. Días hábiles = lunes a sábado. */
function mesVendedor(vid){
  const v = vend(vid) || {}, n = new Date(), ini = new Date(n.getFullYear(), n.getMonth(), 1), fin = new Date(n.getFullYear(), n.getMonth()+1, 1);
  const ps = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===vid && new Date(p.fecha)>=ini && new Date(p.fecha)<fin);
  const venta = ps.reduce((a,p)=>a+p.total,0), neto = ps.reduce((a,p)=>a+(p.neto||0),0);
  let tot = 0, trans = 0; const h0 = new Date(); h0.setHours(0,0,0,0);
  for (let d = new Date(ini); d < fin; d.setDate(d.getDate()+1)){ if (d.getDay()!==0){ tot++; if (d <= h0) trans++; } }
  const metaMes = v.metaMes || (v.meta ? v.meta*tot : 0), quedan = tot - trans;
  const proy = trans ? Math.round(venta/trans*tot) : 0, falta = Math.max(0, metaMes - venta);
  return {tot, trans, mes: n.toLocaleDateString('es-CL',{month:'long'}), venta, neto, n:ps.length, metaMes, metaAuto: !v.metaMes && !!v.meta, pc: metaMes ? Math.round(venta/metaMes*100) : 0, proy, falta, quedan, porDia: quedan ? Math.round(falta/quedan) : falta, comPct: v.comPct||0, com: v.comPct ? Math.round(neto*v.comPct/100) : 0};
}
function cardMes(vid){
  const M = mesVendedor(vid);
  if (!M.metaMes && !M.comPct) return `<section class="card"><h2>Mi mes</h2><p class="small muted">Vendido en ${esc(M.mes)}: <b>${clp(M.venta)}</b> en ${plural(M.n,'pedido')}. ${esAdmin()?'Define la meta mensual y la comisión en Vendedores.':'Pide al administrador que defina tu meta y tu comisión.'}</p></section>`;
  const ok = M.proy >= M.metaMes;
  return `<section class="card" id="mi-mes"><div class="row between"><h2>Mi mes · ${esc(M.mes)}</h2>${M.metaMes?`<span class="pill ${M.pc>=100?'ok':ok?'info':'warn'}">${M.pc}% de la meta</span>`:''}</div>
    ${M.metaMes?`<div class="cl-prog" role="img" aria-label="${M.pc}% de la meta mensual"><i style="width:${Math.min(100,M.pc)}%"></i></div>`:''}
    <div class="total-line"><span>Vendido</span><b class="num">${clp(M.venta)}</b></div>
    ${M.metaMes?`<div class="total-line"><span>Meta mensual${M.metaAuto?' <span class="xs muted">(meta diaria × días hábiles)</span>':''}</span><span class="num">${clp(M.metaMes)}</span></div>
    <div class="total-line"><span>Proyección a fin de mes</span><b class="num" style="color:var(--${ok?'ok':'warn'}-strong, inherit)">${clp(M.proy)}</b></div>
    ${M.falta?`<p class="small">${M.quedan?`Te faltan <b>${clp(M.falta)}</b>: <b>${clp(M.porDia)}</b> por día en los ${plural(M.quedan,'día hábil','días hábiles')} que quedan.`:`Quedaron <b>${clp(M.falta)}</b> para la meta.`}</p>`:`<p class="small"><b>¡Meta cumplida!</b></p>`}`:''}
    ${M.comPct?`<div class="total-line"><span>Comisión estimada <span class="xs muted">(${String(M.comPct).replace('.',',')}% de ${clp(M.neto)} neto)</span></span><b class="num">${clp(M.com)}</b></div>`:''}
    <p class="xs muted">Días hábiles: lunes a sábado. La comisión es una estimación: no considera devoluciones ni reglas especiales de tu contrato.</p></section>`;
}
