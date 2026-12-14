/* ================= 2.117: Llegó lo que pidieron (cerrar el ciclo de la venta perdida) ================= */
function compraDespues(cid, sku, desde){ return DB.pedidos.find(p=>vigente(p) && !p.anterior && p.clienteId===cid && p.fecha>desde && p.items.some(l=>l.sku===sku)); }
function llegoGrupos(){
  const desde = desdeDias(30), M = new Map();
  perdidasDe(DB.actual, desde).forEach(r=>{ if (r.descartado || r.org==='habitual') return; const p = prod(r.sku), c = cli(r.cid); if (!p || !c) return;
    const st = stkVenta(r.sku).fisico; if (st<=0) return; if (compraDespues(r.cid, r.sku, r.fecha||r.dia)) return;
    let g = M.get(c.id); if (!g){ g = {c, L:[], monto:0, avisado:null, dias:0}; M.set(c.id, g); }
    const ya = g.L.find(x=>x.p.sku===r.sku); if (ya){ ya.uds += r.uds; ya.rs.push(r); } else g.L.push({p, r, rs:[r], uds:r.uds, st});
    g.monto += r.uds*(r.precio||p.precio||0); if (r.avisado && (!g.avisado || r.avisado>g.avisado)) g.avisado = r.avisado;
    const d = Math.round((Date.now()-new Date(r.fecha||r.dia).getTime())/DIA_MS); g.dias = Math.max(g.dias, d); });
  return [...M.values()].sort((a,b)=>(!!a.avisado-!!b.avisado) || b.monto-a.monto);
}
function recuperadoMes(){
  const mk = mesClave(new Date()); let t = 0, n = 0;
  (DB.perdidas||[]).filter(r=>r.vid===DB.actual && r.avisado).forEach(r=>{ const p = compraDespues(r.cid, r.sku, r.avisado); if (p && mesClave(new Date(p.fecha))===mk){ const l = p.items.find(x=>x.sku===r.sku); t += lineaSubtotal(l); n++; } });
  return {t, n};
}
function textoLlego(g){
  const nom = g.c.contacto ? g.c.contacto.split(' ')[0] : g.c.nombre;
  return 'Hola '+nom+' 👋 ¡Buenas noticias! Ya llegó lo que me pediste y no tenía:\n'+g.L.map(x=>'• '+x.p.desc).join('\n')+'\n¿Te lo dejo en tu próximo pedido? Respóndeme con la cantidad y te lo llevo.\n— '+((yo()||{}).nombre||'');
}
function cardLlego(){
  const G = llegoGrupos(), R = recuperadoMes();
  if (!G.length && !R.n) return '';
  return `<section class="card lg"><details class="ocultable" data-k="llego" ${seccionAbierta('llego', false)?'open':''}><summary class="row between"><div class="lg-h"><span class="lg-ic" aria-hidden="true">📣</span><div><h2>Llegó lo que pidieron</h2><p class="xs muted">${G.length?`<b>${G.length}</b> por avisar · <b>${clp(G.reduce((a,g)=>a+g.monto,0))}</b> por recuperar`:'Clientes que pidieron algo sin stock y hoy lo tienes.'}</p></div></div><span class="oc-t"><span class="oc-b" aria-hidden="true"></span></span></summary>
    <div class="lg-k"><div><b>${G.length}</b><span>por avisar</span></div><div><b>${clp(G.reduce((a,g)=>a+g.monto,0))}</b><span>por recuperar</span></div><div class="ok"><b>${clp(R.t)}</b><span>recuperado este mes</span></div></div>
    ${G.length?`<ul class="lg-l">${G.map(g=>{ const cel = g.c.fono && esCelular(g.c.fono); return `<li class="lg-it ${g.avisado?'av':''}">
      <div class="lg-t"><b>${esc(g.c.nombre)}</b><span class="xs muted">${g.avisado?'✓ Avisado '+esc(fechaHoraCorta(g.avisado).slice(0,5)):'Lo pidió hace '+plural(g.dias,'día')} · ${clp(g.monto)}</span></div>
      <div class="lg-ps">${g.L.map(x=>`<span class="lg-p">${fotoHtml(x.p.sku,28)}<span>${esc(x.p.desc)}<small>pidió ${x.p.disp>1?stockDU(x.uds,x.p.disp,envDe(x.p)):x.uds+' un'} · hay ${x.p.disp>1?stockDU(x.st,x.p.disp,envDe(x.p)):x.st+' un'}</small></span></span>`).join('')}</div>
      <div class="vx-acc lg-acc">${cel?`<a class="vx-b pri" href="https://wa.me/${fonoDig(g.c.fono)}?text=${encodeURIComponent(textoLlego(g))}" target="_blank" rel="noopener" data-a="lg-avisar" data-id="${esc(g.c.id)}"><i aria-hidden="true">💬</i>${g.avisado?'Avisar de nuevo':'Avisar'}</a>`:''}<button type="button" class="vx-b ${cel?'':'pri'}" data-a="lg-pedido" data-id="${esc(g.c.id)}"><i aria-hidden="true">🛒</i>Cargar pedido</button><button type="button" class="vx-b mal" data-a="lg-descartar" data-id="${esc(g.c.id)}"><i aria-hidden="true">✕</i>Descartar</button></div></li>`; }).join('')}</ul>`:'<p class="small muted" style="margin:0">Nada pendiente por avisar. ✓</p>'}
    ${R.n?`<p class="xs muted" style="margin:0">Recuperado = lo que esos clientes compraron después de tu aviso (${plural(R.n,'producto')} este mes).</p>`:''}</details></section>`;
}
