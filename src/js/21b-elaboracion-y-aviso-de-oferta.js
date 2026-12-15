/* ================= 2.144: Fecha de elaboración, vida útil y aviso automático para pedir oferta =================
   Cada lote puede tener fecha de elaboración (opcional) además de la de vencimiento. Con las dos se calcula la vida
   útil restante. Rumbo avisa solo (Inicio y Vencimientos) cuando conviene pedir oferta:
   - con elaboración: queda VIDA_OFERTA % o menos de vida útil, o faltan VENC_URGENTE días o menos;
   - sin elaboración: faltan VENC_AVISO días o menos.
   No avisa si el lote ya tiene una solicitud pendiente o aprobada, o si no le quedan unidades. */
const VIDA_OFERTA = 30;
function diasEntre(a, b){ return Math.round((new Date(b+'T00:00:00') - new Date(a+'T00:00:00'))/DIA_MS); }
function vidaUtil(x){
  if (!x || !x.elab || !x.fecha) return null;
  const total = diasEntre(x.elab, x.fecha); if (!(total>0)) return null;
  const resta = vencDias(x.fecha), pct = Math.max(0, Math.min(100, Math.round(resta/total*100)));
  return { total, resta, pct, usada: Math.max(0, total - Math.max(0, resta)) };
}
function solDelLote(x){ return (DB.solOfertas||[]).find(s=>(s.estado==='pendiente'||s.estado==='aprobada') && (s.vencId ? s.vencId===x.id : (s.sku===x.sku && s.vid===(x.vid||DB.actual) && s.vence===x.fecha))); }
function vencConvieneOferta(x){
  if (!x || !((x.cant||0)>0)) return false;
  const d = vencDias(x.fecha), v = vidaUtil(x);
  return v ? (v.pct<=VIDA_OFERTA || d<=VENC_URGENTE) : d<=VENC_AVISO;
}
function vencPideOferta(x){ return vencConvieneOferta(x) && !solDelLote(x); }
function vencParaOfertar(){ return vencMios().filter(vencPideOferta); }
function vidaUtilHtml(x){
  const v = vidaUtil(x);
  if (!v) return x.elab ? '' : `<p class="vu-sin xs muted">Sin fecha de elaboración: el aviso de oferta llega ${VENC_AVISO} días antes de vencer. Agrégala con «Editar» para un aviso según su vida útil.</p>`;
  const col = v.pct<=15 ? '#D92D20' : v.pct<=VIDA_OFERTA ? '#EA580C' : v.pct<=50 ? '#CA8A04' : '#0F9F78';
  return `<div class="vu" style="--c:${col}"><div class="vu-h"><span>Vida útil restante</span><b>${v.pct}%</b></div>
    <div class="vu-b" role="img" aria-label="Le queda el ${v.pct}% de su vida útil"><i style="width:${v.pct}%"></i><em style="left:${VIDA_OFERTA}%" aria-hidden="true"></em></div>
    <div class="vu-p xs"><span>Elaborado ${esc(fechaDMA(x.elab))}</span><span>${v.resta>0?plural(v.resta,'día')+' de '+v.total:'Sin vida útil restante'}</span></div></div>`;
}
/* Aviso en Inicio */
function tareaOfertas(){
  try { const L = vencParaOfertar(); if (!L.length) return null;
    const val = L.reduce((a,x)=>a+(x.cant||0)*(Number(prod(x.sku)?.precio)||0),0);
    return ['', '🏷️ '+(L.length===1 ? (prod(L[0].sku)?.desc||L[0].sku)+' necesita oferta: le queda poca vida útil' : L.length+' lotes necesitan oferta: les queda poca vida útil')+(val?' ('+clp(val)+' en riesgo)':'')+'.', '#stock', 'Pedir oferta']; } catch(_){ return null; }
}
