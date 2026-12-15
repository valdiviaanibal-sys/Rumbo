/* ================= 2.121: Toma de inventario (conteo físico con avance, reporte y ajuste) ================= */
let ctVista = 'contar', ctFiltro = 'pend', ctRepFiltro = 'dif', ctRepOrden = 'valor', ctVer = null, ctT = null;
const hsh32 = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h<<5)+h+t.charCodeAt(i))>>>0; return h.toString(36); };
const ctVU = p => p ? (Number(p.costo)>0 ? Number(p.costo) : Number(p.precio)||0) : 0;
function ctBorr(crear){ DB.conteoBorr ||= {}; let b = DB.conteoBorr[DB.actual]; if (!b && crear){ b = DB.conteoBorr[DB.actual] = {id:uid(), inicio:new Date().toISOString(), vals:{}, extra:[]}; } return b; }
function ctUds(v, p){ if (!v) return null; const c = v.c===''||v.c==null ? 0 : Number(v.c), u = v.u===''||v.u==null ? 0 : Number(v.u); if ((v.c===''||v.c==null) && (v.u===''||v.u==null)) return null; return (c||0)*(Number(p?.disp)||1) + (u||0); }
function ctUniverso(){
  const mio = DB.stock[DB.actual]||{}, b = ctBorr(), S = new Set();
  DB.productos.forEach(p=>{ if ((mio[p.sku]?.fisico||0)>0) S.add(p.sku); });
  if (b){ Object.keys(b.vals).forEach(k=>S.add(k)); (b.extra||[]).forEach(k=>S.add(k)); }
  return ordenCat(DB.productos.filter(p=>S.has(p.sku)));
}
function ctLinea(p){
  const b = ctBorr(), mio = DB.stock[DB.actual]||{}, sis = mio[p.sku]?.fisico||0, v = b?.vals[p.sku], fis = ctUds(v, p), vu = ctVU(p);
  const dif = fis==null ? null : fis - sis;
  return {p, sku:p.sku, desc:p.desc, sistema:sis, contado:fis, dif, vu, valor: dif==null ? 0 : dif*vu, v};
}
function ctResumen(L){
  const c = L.filter(x=>x.contado!=null), d = c.filter(x=>x.dif!==0), f = d.filter(x=>x.dif<0), so = d.filter(x=>x.dif>0);
  return {n:L.length, cont:c.length, dif:d.length, ok:c.length-d.length, nF:f.length, nS:so.length, fU:f.reduce((a,x)=>a-x.dif,0), fV:f.reduce((a,x)=>a-x.valor,0), sU:so.reduce((a,x)=>a+x.dif,0), sV:so.reduce((a,x)=>a+x.valor,0),
    exact: c.length ? Math.round((c.length-d.length)/c.length*100) : 0, pct: L.length ? Math.round(c.length/L.length*100) : 0};
}
function ctEstado(x){ return x.contado==null ? ['pend','Por contar'] : x.dif===0 ? ['ok','✓ Cuadra'] : x.dif<0 ? ['fal','Faltan '+(-x.dif).toLocaleString('es-CL')+' un · −'+clp(-x.valor)] : ['sob','Sobran '+x.dif.toLocaleString('es-CL')+' un · +'+clp(x.valor)]; }
function ctCabeza(R){
  const pc = n => R.n ? (n/R.n*100).toFixed(2)+'%' : '0%', neto = R.sV-R.fV;
  return `<div class="ct-hero"><div class="ct-ring" style="--p:${R.pct}" role="img" aria-label="${R.cont} de ${R.n} contados"><b>${R.pct}%</b></div>
      <div class="ct-ht"><b>${R.cont.toLocaleString('es-CL')} <small>de ${R.n.toLocaleString('es-CL')} contados</small></b><span>${R.n-R.cont ? 'Faltan '+plural(R.n-R.cont,'producto')+' por contar' : '✓ Contaste todo'}</span>
        <div class="ct-sb" aria-hidden="true"><i class="ok" style="width:${pc(R.ok)}"></i><i class="fal" style="width:${pc(R.nF)}"></i><i class="sob" style="width:${pc(R.nS)}"></i></div></div></div>
    <div class="ct-hk"><div class="k-ok"><span>✓ Cuadran</span><b>${R.ok}</b></div><div class="k-fal"><span>↓ Faltan</span><b>${R.fU.toLocaleString('es-CL')} un</b><small>${R.fV?'−'+clp(R.fV):'—'}</small></div><div class="k-sob"><span>↑ Sobran</span><b>${R.sU.toLocaleString('es-CL')} un</b><small>${R.sV?'+'+clp(R.sV):'—'}</small></div>${R.cont?`<div class="k-net"><span>Neto</span><b>${neto<0?'−':neto>0?'+':''}${clp(Math.abs(neto))}</b><small>exactitud ${R.exact}%</small></div>`:''}</div>`;
}
function ctCats(L){
  const M = new Map(); L.forEach(x=>{ const c = catDe(x.p); const m = M.get(c) || {c, n:0, k:0, d:0}; m.n++; if (x.contado!=null){ m.k++; if (x.dif) m.d++; } M.set(c, m); });
  return [...M.values()];
}
function ctCard(x){
  const p = x.p, env = envDe(p), d = Number(p.disp)||1, [k, t] = ctEstado(x), v = x.v||{};
  return `<li class="ct ${k}" data-ct="${esc(p.sku)}">
    <div class="ct-top">${fotoHtml(p.sku,48)||'<span class="ct-sf" aria-hidden="true">📦</span>'}<div class="ct-tx"><b>${esc(nomProd(p.desc))}</b><span class="ct-m">SKU ${esc(p.sku)} · Sistema <b>${x.sistema.toLocaleString('es-CL')} un</b>${d>1?' ('+stockDU(x.sistema,d,env)+')':''}</span></div></div>
    <div class="ct-in">${d>1?`<label><span>${envTit(p)}s ×${d}</span><input class="input num" inputmode="numeric" data-ctc="${esc(p.sku)}" enterkeyhint="next" value="${esc(v.c??'')}" placeholder="0" aria-label="${envTit(p)}s de ${esc(p.desc)}"></label><i aria-hidden="true">+</i>`:''}<label><span>${d>1?'Sueltas':'Unidades'}</span><input class="input num" inputmode="numeric" data-ctu="${esc(p.sku)}" enterkeyhint="next" value="${esc(v.u??'')}" placeholder="0" aria-label="Unidades sueltas de ${esc(p.desc)}"></label><i aria-hidden="true">=</i><div class="ct-tot"><span>Físico</span><b data-cttot>${x.contado==null?'—':x.contado.toLocaleString('es-CL')+' un'}</b></div></div>
    <div class="ct-pie"><span class="ct-est" data-ctest>${esc(t)}</span><span class="ct-q"><button type="button" class="btn sm" data-a="ct-igual" data-sku="${esc(p.sku)}">= Sistema</button><button type="button" class="btn sm" data-a="ct-cero" data-sku="${esc(p.sku)}">0</button>${x.contado!=null?`<button type="button" class="btn sm ghost" data-a="ct-borrar" data-sku="${esc(p.sku)}" aria-label="Borrar conteo de ${esc(p.desc)}">✕</button>`:''}</span></div></li>`;
}
function ctListaHtml(){
  const L = ctUniverso().map(ctLinea), n = norm(conteoQ||'');
  let V = L.filter(x=>ctFiltro==='pend' ? x.contado==null : ctFiltro==='cont' ? x.contado!=null : ctFiltro==='dif' ? x.contado!=null && x.dif!==0 : true);
  if (n){ const enU = new Set(L.map(x=>x.sku)); V = L.filter(x=>norm(textoBusq(x.p)).includes(n)); DB.productos.filter(p=>!enU.has(p.sku) && norm(textoBusq(p)).includes(n)).slice(0,20).forEach(p=>V.push(ctLinea(p))); }
  if (!V.length) return `<p class="ct-vac">${ctFiltro==='pend'&&!n?'✓ Contaste todo. Revisa el <b>Reporte</b> y aplica el ajuste.':'Nada en este filtro.'}</p>`;
  let cat = '', out = '';
  V.forEach(x=>{ const c = catDe(x.p); if (c!==cat){ cat = c; const tc = L.filter(y=>catDe(y.p)===c), cc = tc.filter(y=>y.contado!=null).length; out += `<li class="ct-cat" id="ctc-${esc(hsh32(c))}"><b>${esc(c)}</b><span class="${cc===tc.length?'done':''}">${cc===tc.length?'✓ ':''}${cc}/${tc.length}</span></li>`; } out += ctCard(x); });
  return `<ul class="ct-l">${out}</ul>`;
}
function vConteo(){
  const b = ctBorr(), L = ctUniverso().map(ctLinea), R = ctResumen(L);
  const tabs = `<div class="seg" role="group" aria-label="Conteo">${[['contar','Contar'],['reporte','Reporte'+(R.cont?' · '+R.cont:'')],['hist','Historial']].map(([k,t])=>`<button type="button" data-a="ct-vista" data-v="${k}" aria-pressed="${ctVista===k}"${k==='reporte'?' id="ct-tab-r"':''}>${t}</button>`).join('')}</div>`;
  if (ctVista==='hist') return tabs + ctHistorial();
  if (ctVista==='reporte') return tabs + ctReporte(ctVer ? (DB.conteos||[]).find(c=>c.id===ctVer) : null);
  const cats = ctCats(L); setTimeout(()=>{ const h = document.querySelector('header.top'); if (h) document.documentElement.style.setProperty('--hdr', h.offsetHeight+'px'); }, 0);
  return tabs + `<section class="card ct-c"><div class="ct-h" id="ct-head">${ctCabeza(R)}</div>
    <div class="ct-info"><span>${b?'🕒 Iniciado '+esc(fechaHoraCorta(b.inicio))+' · se guarda solo':'Escribe lo que hay en el camión. Se guarda solo.'}</span>${b?'<button type="button" class="lnk" data-a="ct-descartar">Descartar</button>':''}</div>
    <div class="ct-tools"><div class="cl-search"><label class="sr" for="cv-q">Buscar producto</label><input id="cv-q" type="search" class="input" placeholder="🔍 Buscar nombre o SKU" value="${esc(conteoQ)}"></div>
    <div class="ct-fl" role="group" aria-label="Filtro">${[['pend','Por contar',R.n-R.cont],['cont','Contados',R.cont],['dif','Diferencias',R.dif],['todos','Todos',R.n]].map(([k,t,n])=>`<button type="button" class="${ctFiltro===k?'on':''} f-${k}" data-a="ct-filtro" data-v="${k}" aria-pressed="${ctFiltro===k}"><b>${n}</b><span>${t}</span></button>`).join('')}</div>
    ${cats.length>1?`<div class="ct-cn" aria-label="Ir a categoría">${cats.map(c=>`<button type="button" data-a="ct-cat" data-k="${esc(hsh32(c.c))}" class="${c.k===c.n?'done':c.d?'dif':''}"><span>${esc(c.c)}</span><em>${c.k}/${c.n}</em><i style="width:${Math.round(c.k/c.n*100)}%"></i></button>`).join('')}</div>`:''}</div>
    <div id="cv-lista">${ctListaHtml()}</div></section>
    <div class="ct-fab"><button type="button" class="ct-fab-b" data-a="ct-vista" data-v="reporte" ${R.cont?'':'disabled'}><span class="ct-fab-i" aria-hidden="true">📋</span><span class="ct-fab-t"><b>Ver reporte</b><small id="ct-fab-s">${R.cont?R.cont+' contados · '+R.dif+' con diferencia':'Cuenta al menos un producto'}</small></span><span aria-hidden="true">›</span></button></div>`;
}
function ctLineasDe(C){ // C = conteo guardado, o null para el borrador
  if (C) return C.lineas.map(l=>({...l, p:prod(l.sku), vu: l.vu ?? ctVU(prod(l.sku)), valor: l.valor ?? l.dif*ctVU(prod(l.sku))})).concat((C.noContados||[]).map(n=>({sku:n.sku, desc:n.desc, sistema:n.sistema, contado:null, dif:null, valor:0, p:prod(n.sku)})));
  return ctUniverso().map(ctLinea);
}
function ctReporte(C){
  const L = ctLineasDe(C), R = ctResumen(L), u = C ? vend(C.vendedorId) : yo();
  const sinDif = ctRepFiltro==='dif' && !R.dif && R.cont; if (sinDif) ctRepFiltro = 'ok';
  let V = L.filter(x=>ctRepFiltro==='dif' ? x.contado!=null && x.dif!==0 : ctRepFiltro==='fal' ? x.dif<0 : ctRepFiltro==='sob' ? x.dif>0 : ctRepFiltro==='nc' ? x.contado==null : ctRepFiltro==='ok' ? x.dif===0 : true);
  V = V.slice().sort((a,b)=>ctRepOrden==='valor' ? Math.abs(b.valor||0)-Math.abs(a.valor||0) || String(a.desc).localeCompare(b.desc) : ctRepOrden==='sku' ? String(a.sku).localeCompare(String(b.sku),'es',{numeric:true}) : String(a.desc).localeCompare(b.desc));
  const neto = R.sV - R.fV;
  return `<section class="card ct-r">
    <div class="ct-rh"><div><p class="eyebrow">${C?'Conteo aplicado':'Borrador sin aplicar'}</p><h2>Reporte de conteo</h2><p class="xs muted" style="margin:0">${esc(u?.nombre||'')}${u?.ruta?' · Ruta '+esc(u.ruta):''} · ${esc(fechaHoraCorta(C?C.fecha:new Date().toISOString()))}</p></div>${C?'<span class="pill ok">Aplicado</span>':'<span class="pill warn">Pendiente</span>'}</div>
    <div class="ct-kpi"><div><span>Contados</span><b>${R.cont}<small>/${R.n}</small></b><i class="pb"><em style="width:${R.pct}%"></em></i></div><div><span>Exactitud</span><b class="${R.exact>=95?'ok':R.exact>=85?'':'fal'}">${R.exact}%</b><small>${R.ok} cuadran</small></div>
      <div><span>Faltante</span><b class="fal">${R.fU.toLocaleString('es-CL')} un</b><small>−${clp(R.fV)}</small></div><div><span>Sobrante</span><b class="sob">${R.sU.toLocaleString('es-CL')} un</b><small>+${clp(R.sV)}</small></div><div class="w2"><span>Diferencia neta</span><b class="${neto<0?'fal':neto>0?'sob':'ok'}">${neto<0?'−':neto>0?'+':''}${clp(Math.abs(neto))}</b><small>valorizado a ${DB.productos.some(p=>Number(p.costo)>0)?'costo (o precio si no hay costo)':'precio de venta'}</small></div></div>
    ${sinDif?`<div class="ct-okb">✓ <b>Sin diferencias.</b> Los ${R.cont} productos contados cuadran con el sistema.</div>`:''}
    <div class="ct-rf"><div class="seg-mini" role="group" aria-label="Mostrar">${[['dif','Diferencias',R.dif],['fal','Faltantes',L.filter(x=>x.dif<0).length],['sob','Sobrantes',L.filter(x=>x.dif>0).length],['ok','Cuadran',R.ok],['nc','No contados',R.n-R.cont],['todos','Todos',R.n]].map(([k,t,n])=>`<button type="button" class="${ctRepFiltro===k?'on':''}" data-a="ct-rf" data-v="${k}">${t} · ${n}</button>`).join('')}</div>
      <label class="ct-ord"><span class="sr">Ordenar</span><select class="input" data-a-ch="ct-ord">${[['valor','Mayor diferencia $'],['desc','Descripción'],['sku','SKU']].map(([k,t])=>`<option value="${k}" ${ctRepOrden===k?'selected':''}>${t}</option>`).join('')}</select></label></div>
    <div class="ct-tw"><table class="ct-t"><thead><tr><th>Producto</th><th class="n" title="Sistema">Sist.</th><th class="n">Físico</th><th class="n">Dif.</th></tr></thead>
      <tbody>${V.length?V.map(x=>`<tr class="${x.contado==null?'nc':x.dif<0?'fal':x.dif>0?'sob':'ok'}"><td class="p">${esc(nomProd(x.desc))}<small>${esc(x.sku)}</small></td><td class="n" data-l="Sistema">${x.sistema.toLocaleString('es-CL')}</td><td class="n" data-l="Físico">${x.contado==null?'—':x.contado.toLocaleString('es-CL')}</td><td class="n d" data-l="Diferencia">${x.dif==null?'—':x.dif===0?'✓ 0':(x.dif>0?'+':'')+x.dif.toLocaleString('es-CL')+' un'}${x.dif?`<small>${(x.valor>0?'+':'−')+clp(Math.abs(x.valor))}</small>`:''}</td></tr>`).join(''):`<tr><td colspan="4" class="ct-vt">Nada en este filtro.</td></tr>`}</tbody>
      <tfoot><tr><td class="p">Total · ${plural(V.length,'producto')}</td><td class="n" data-l="Sistema">${V.reduce((a,x)=>a+x.sistema,0).toLocaleString('es-CL')}</td><td class="n" data-l="Físico">${V.filter(x=>x.contado!=null).reduce((a,x)=>a+x.contado,0).toLocaleString('es-CL')}</td><td class="n d" data-l="Diferencia">${(()=>{ const t = V.reduce((a,x)=>a+(x.dif||0),0); return (t>0?'+':'')+t.toLocaleString('es-CL')+' un'; })()}<small>${(()=>{ const t = V.reduce((a,x)=>a+(x.valor||0),0); return (t<0?'−':t>0?'+':'')+clp(Math.abs(t)); })()}</small></td></tr></tfoot></table></div>
    <div class="vx-acc ct-exp"><button type="button" class="vx-b" data-a="ct-xlsx" data-id="${esc(C?.id||'')}"><i aria-hidden="true">📊</i>Excel</button><button type="button" class="vx-b" data-a="ct-pdf" data-id="${esc(C?.id||'')}"><i aria-hidden="true">📄</i>PDF</button><a class="vx-b" href="https://wa.me/?text=${encodeURIComponent(ctTexto(C))}" target="_blank" rel="noopener"><i aria-hidden="true">💬</i>WhatsApp</a></div>
    ${C?`<button type="button" class="btn block" data-a="ct-volver">← Volver al historial</button>`:`<div class="ct-apl"><p class="small" style="margin:0">Al aplicar, el stock de los <b>${R.cont} productos contados</b> queda igual a lo físico${R.dif?' ('+plural(R.dif,'ajuste')+')':''}. ${R.n-R.cont?'Los '+(R.n-R.cont)+' no contados no se tocan.':''}</p><button type="button" class="btn primary block" data-a="cv-aplicar" ${R.cont?'':'disabled'}>Aplicar ajuste al stock</button><button type="button" class="btn block" data-a="ct-vista" data-v="contar">← Seguir contando</button></div>`}
  </section>`;
}
function ctHistorial(){
  const H = (DB.conteos||[]).filter(c=>esAdmin()||c.vendedorId===DB.actual).slice().reverse();
  if (!H.length) return '<section class="card"><p class="small muted" style="margin:0">Aún no hay conteos aplicados.</p></section>';
  return `<section class="card"><h2>Conteos aplicados</h2><ul class="ct-h-l">${H.map(c=>{ const R = ctResumen(ctLineasDe(c)), neto = R.sV-R.fV; return `<li><button type="button" data-a="ct-abrir" data-id="${esc(c.id)}"><div><b>${esc(fechaHoraCorta(c.fecha))}</b><span>${esc(vend(c.vendedorId)?.nombre||'')} · ${R.cont} contados · exactitud ${R.exact}%</span></div><div class="r"><b class="${neto<0?'fal':neto>0?'sob':'ok'}">${neto<0?'−':neto>0?'+':''}${clp(Math.abs(neto))}</b><span>${R.fU?'−'+R.fU.toLocaleString('es-CL')+' un':''}${R.fU&&R.sU?' · ':''}${R.sU?'+'+R.sU.toLocaleString('es-CL')+' un':''}${!R.fU&&!R.sU?'Todo cuadró':''}</span></div></button></li>`; }).join('')}</ul></section>`;
}
function ctTexto(C){
  const L = ctLineasDe(C), R = ctResumen(L), u = C ? vend(C.vendedorId) : yo(), D = L.filter(x=>x.dif).sort((a,b)=>a.valor-b.valor);
  const T = ['*📋 CONTEO DE STOCK'+(C?'':' (borrador)')+'*', (u?.nombre||'')+(u?.ruta?' · Ruta '+u.ruta:'')+' · '+fechaHoraCorta(C?C.fecha:new Date().toISOString()), '',
    'Contados: '+R.cont+' de '+R.n+' · Exactitud '+R.exact+'%', 'Faltante: '+R.fU.toLocaleString('es-CL')+' un (−'+clp(R.fV)+')', 'Sobrante: '+R.sU.toLocaleString('es-CL')+' un (+'+clp(R.sV)+')', '*Neto: '+(R.sV-R.fV<0?'−':'+')+clp(Math.abs(R.sV-R.fV))+'*'];
  if (D.length){ T.push('', '*Diferencias*'); D.slice(0,40).forEach(x=>T.push('• '+x.sku+' '+nomProd(x.desc)+': sistema '+x.sistema+' · físico '+x.contado+' · '+(x.dif>0?'+':'')+x.dif+' un ('+(x.valor<0?'−':'+')+clp(Math.abs(x.valor))+')')); if (D.length>40) T.push('… y '+(D.length-40)+' más (ver Excel o PDF)'); }
  return T.join('\n');
}
function ctXlsx(C){
  if (typeof XLSX==='undefined') return toast('No se pudo cargar el generador de Excel. Revisa tu conexión.');
  const L = ctLineasDe(C), R = ctResumen(L), u = C ? vend(C.vendedorId) : yo();
  const filas = [['Conteo de stock'+(C?'':' (borrador)')], ['Vendedor', u?.nombre||'', 'Ruta', u?.ruta||''], ['Fecha', fechaHoraCorta(C?C.fecha:new Date().toISOString())], ['Contados', R.cont+' de '+R.n, 'Exactitud', R.exact+'%'], [],
    ['SKU','Descripción','Categoría','Sistema (un)','Físico (un)','Diferencia (un)','Valor unitario','Diferencia ($)','Estado']];
  ordenCat(L.map(x=>x.p).filter(Boolean)); L.slice().sort((a,b)=>String(catDe(a.p||{})).localeCompare(catDe(b.p||{})) || String(a.desc).localeCompare(b.desc)).forEach(x=>filas.push([x.sku, x.desc, x.p?catDe(x.p):'', x.sistema, x.contado==null?'':x.contado, x.dif==null?'':x.dif, x.vu||0, x.dif==null?'':Math.round(x.valor), x.contado==null?'No contado':x.dif===0?'Cuadra':x.dif<0?'Falta':'Sobra']));
  filas.push([], ['', 'Faltante', '', '', '', -R.fU, '', -Math.round(R.fV)], ['', 'Sobrante', '', '', '', R.sU, '', Math.round(R.sV)], ['', 'Neto', '', '', '', R.sU-R.fU, '', Math.round(R.sV-R.fV)]);
  const wb = libro('Conteo', filas); wb.Sheets.Conteo['!cols'] = [{wch:12},{wch:42},{wch:18},{wch:12},{wch:12},{wch:14},{wch:13},{wch:14},{wch:11}];
  const nombre = 'conteo_'+(u?.ruta||'ruta')+'_'+fechaLocal(C?C.fecha:new Date().toISOString())+'.xlsx';
  const buf = XLSX.write(wb, {bookType:'xlsx', type:'array'});
  return entregarArchivo(new Blob([buf], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), nombre, {titulo:'El Excel del conteo'});
}
function pdfConteo(C){
  const W = 595, H = 842, M = 32, CW = W-2*M, MAPA = {'−':'-','→':'->','…':'...','’':"'",'–':'-','—':'-','·':'-','✓':'OK'};
  const enc = s => { let o=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ o+=m; continue; } const c = ch.charCodeAt(0); o += (c<32?' ':(c<256?ch:'?')); } return o; };
  const wid = (s,b,sz) => { let t=0; for (const ch of enc(s)){ const c = ch.normalize('NFD')[0].charCodeAt(0); t += (c>=32 && c<=126 ? HELV[b?'b':'r'][c-32] : 556); } return t/1000*sz; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const pags = []; let P, y;
  const rect = (x,yt,w,h,c)=>P.push(rgb(c)+' rg '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f');
  const hl = (x1,x2,yt,c,wd)=>P.push(rgb(c)+' RG '+(wd||0.6)+' w '+x1.toFixed(1)+' '+(H-yt).toFixed(1)+' m '+x2.toFixed(1)+' '+(H-yt).toFixed(1)+' l S');
  const tx = (s,x,yb,o)=>{ o=o||{}; const sz=o.s||9, b=!!o.b; s = String(s); const w = wid(s,b,sz); const xx = o.al==='r'?x-w:(o.al==='c'?x-w/2:x); P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+rgb(o.c||'#1b2333')+' rg '+xx.toFixed(1)+' '+(H-yb).toFixed(1)+' Td ('+esc2(s)+') Tj ET'); };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const L = ctLineasDe(C), R = ctResumen(L), u = C ? vend(C.vendedorId) : yo(), f = fechaHoraCorta(C?C.fecha:new Date().toISOString());
  const X = [M, M+64, M+300, M+352, M+402, M+448, W-M];
  const cab = ()=>{ rect(M,y,CW,18,'#0f1b3d'); [['SKU',X[0]+5,'l'],['Descripción',X[1]+4,'l'],['Sistema',X[3]-5,'r'],['Físico',X[4]-5,'r'],['Dif.',X[5]-5,'r'],['Dif. $',X[6]-5,'r']].forEach(([t,x,a])=>tx(t,x,y+12.5,{s:8,b:1,c:'#ffffff',al:a})); y += 18; };
  const nueva = ()=>{ P = []; pags.push(P); if (pags.length>1){ rect(0,0,W,24,'#0f1b3d'); tx('CONTEO DE STOCK - '+(u?.nombre||'')+' - '+f,M,16,{s:8,b:1,c:'#ffffff'}); y = 36; cab(); } else y = 0; };
  nueva(); rect(0,0,W,96,'#0f1b3d'); tx('TOMA DE INVENTARIO'+(C?'':' - BORRADOR'),M,28,{s:8,b:1,c:'#9db2ff'}); tx('Reporte de conteo de stock',M,52,{s:19,b:1,c:'#ffffff'});
  tx((u?.nombre||'')+(u?.ruta?' - Ruta '+u.ruta:'')+' - '+f,M,70,{s:10,c:'#b7c3e6'}); tx((DB.empresa&&DB.empresa.razon?DB.empresa.razon:'')+'',M,85,{s:8.5,c:'#8fa2d8'});
  y = 110; const kp = [['CONTADOS', R.cont+' de '+R.n,'#1b2333'],['EXACTITUD',R.exact+'%','#1b2333'],['FALTANTE','-'+R.fU.toLocaleString('es-CL')+' un / -'+clp(R.fV),'#b42318'],['SOBRANTE','+'+R.sU.toLocaleString('es-CL')+' un / +'+clp(R.sV),'#b54708'],['NETO',(R.sV-R.fV<0?'-':'+')+clp(Math.abs(R.sV-R.fV)),R.sV-R.fV<0?'#b42318':'#067647']];
  const kw = CW/kp.length; kp.forEach(([a,b,c],i)=>{ const x = M+i*kw; rect(x+2,y,kw-4,40,'#f3f6fc'); tx(a,x+9,y+14,{s:7,b:1,c:'#6b7589'}); tx(cortar(b,kw-16,true,9.5),x+9,y+31,{s:9.5,b:1,c}); }); y += 54;
  cab();
  const ord = L.slice().sort((a,b)=>(a.contado==null)-(b.contado==null) || Math.abs(b.valor||0)-Math.abs(a.valor||0) || String(a.desc).localeCompare(b.desc));
  ord.forEach((x,i)=>{ if (y+16 > H-M-16){ nueva(); } if (i%2) rect(M,y,CW,15,'#f7f9fc'); const col = x.contado==null?'#8a93a6':x.dif<0?'#b42318':x.dif>0?'#b54708':'#067647';
    tx(cortar(x.sku,58,false,8),X[0]+5,y+10.5,{s:8}); tx(cortar(nomProd(x.desc),226,false,8),X[1]+4,y+10.5,{s:8}); tx(x.sistema.toLocaleString('es-CL'),X[3]-5,y+10.5,{s:8,al:'r'}); tx(x.contado==null?'-':x.contado.toLocaleString('es-CL'),X[4]-5,y+10.5,{s:8,al:'r',b:1});
    tx(x.dif==null?'-':(x.dif>0?'+':'')+x.dif.toLocaleString('es-CL'),X[5]-5,y+10.5,{s:8,al:'r',b:1,c:col}); tx(x.dif?((x.valor>0?'+':'-')+clp(Math.abs(x.valor))):x.dif===0?'OK':'-',X[6]-5,y+10.5,{s:8,al:'r',b:1,c:col}); y += 15; });
  hl(M,W-M,y+2,'#0f1b3d',0.8); y += 30; if (y > H-M-60){ nueva(); y += 20; }
  hl(M,M+200,y,'#1b2333',0.8); tx('Firma vendedor',M,y+12,{s:8,c:'#6b7589'}); hl(W-M-200,W-M,y,'#1b2333',0.8); tx('Firma supervisor / bodega',W-M-200,y+12,{s:8,c:'#6b7589'});
  pags.forEach((pg,i)=>{ P = pg; tx('Rumbo '+VERSION+' - conteo de stock - pagina '+(i+1)+' de '+pags.length,W/2,H-16,{s:7.5,c:'#8a93a6',al:'c'}); });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  pags.forEach(pg=>{ const cont = pg.join('\n'), pn = objs.length+1; kids.push(pn+' 0 R'); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>'); objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  return pdf;
}
async function ctPdf(C){
  const u = C ? vend(C.vendedorId) : yo(), pdf = pdfConteo(C), nombre = 'conteo_'+(u?.ruta||'ruta')+'_'+fechaLocal(C?C.fecha:new Date().toISOString())+'.pdf';
  await entregarArchivo(pdfBlob(pdf), nombre, {titulo:'El reporte de conteo', detalle: C ? 'conteo aplicado' : 'borrador'});
}
function ctRefrescar(sku){
  const p = prod(sku), li = document.querySelector('[data-ct="'+CSS.escape(sku)+'"]'); if (!p || !li) return;
  const x = ctLinea(p), [k, t] = ctEstado(x); li.className = 'ct '+k; li.querySelector('[data-cttot]').textContent = x.contado==null ? '—' : x.contado.toLocaleString('es-CL')+' un'; li.querySelector('[data-ctest]').textContent = t;
  const R = ctResumen(ctUniverso().map(ctLinea)), h = document.getElementById('ct-head'); if (h) h.innerHTML = ctCabeza(R);
  const fs = document.getElementById('ct-fab-s'), fb = fs && fs.closest('button'); if (fs){ fs.textContent = R.cont ? R.cont+' contados · '+R.dif+' con diferencia' : 'Cuenta al menos un producto'; fb.disabled = !R.cont; }
  const tr = document.getElementById('ct-tab-r'); if (tr) tr.textContent = 'Reporte'+(R.cont?' · '+R.cont:'');
  clearTimeout(ctT); ctT = setTimeout(guardar, 400);
}
function vMerma(){
  const u = yo(); if (!u) return sinVendedor();
  return `<header class="cl-head"><div><p class="eyebrow">Ruta ${esc(u.ruta||'—')} · ${esc(u.nombre)}</p><h1>Merma y conteo</h1></div></header>
  <div class="seg" role="group" aria-label="Sección" style="margin-bottom:12px">${[['registro','Registrar merma'],['conteo','Conteo de stock'+(ctBorr()&&Object.keys(ctBorr().vals).length?' ●':'')],['reporte','Reporte de merma']].map(([k,t])=>`<button type="button" data-a="mer-tab" data-v="${k}" aria-pressed="${mermaTab===k}">${t}</button>`).join('')}</div>
  ${mermaTab==='conteo' ? vConteo() : mermaTab==='reporte' ? vMermaReporte() : vMermaRegistro()}`;
}
document.addEventListener('input', e=>{
  const t = e.target; if (!t || !t.id && !(t.dataset && (t.dataset.ctc || t.dataset.ctu))) return;
  if (t.id==='mer-q'){ const s = $('#mer-sku'); if (s) s.innerHTML = opcionesMerma(t.value); }
  else if (t.id==='cv-q'){ conteoQ = t.value; const l = $('#cv-lista'); if (l) l.innerHTML = ctListaHtml(); }
  else if (t.dataset && (t.dataset.ctc || t.dataset.ctu)){ const sku = t.dataset.ctc || t.dataset.ctu, b = ctBorr(true), v = b.vals[sku] || {}; const n = t.value.replace(/[^0-9]/g,''); if (n!==t.value) t.value = n;
    v[t.dataset.ctc?'c':'u'] = n; v.t = Date.now(); if ((v.c==null||v.c==='') && (v.u==null||v.u==='')) delete b.vals[sku]; else b.vals[sku] = v; if (!b.extra.includes(sku) && !((DB.stock[DB.actual]||{})[sku]?.fisico>0)) b.extra.push(sku); ctRefrescar(sku); }
});
/* Crédito del cliente: avisa si ya tiene deuda vencida o si la venta pasa su límite */
function avisoCredito(cid, total){
  const c = cli(cid); if (!c) return '';
  const h0 = new Date(); h0.setHours(0,0,0,0);
  const ab = DB.pedidos.filter(p=>vigente(p) && p.clienteId===cid && !p.pagado);
  const deuda = ab.reduce((a,p)=>a+saldoPed(p),0), venc = ab.filter(p=>venceDe(p)<h0.getTime()).reduce((a,p)=>a+saldoPed(p),0);
  const m = [];
  if (venc>0) m.push(c.nombre+' tiene '+clp(venc)+' vencido.');
  if (Number(c.limite)>0 && deuda+total>Number(c.limite)) m.push('Con esta venta su deuda sería '+clp(deuda+total)+' y su límite es '+clp(c.limite)+'.');
  return m.join(' ');
}
const clpG = v => v<0 ? '−'+clp(-v) : clp(v);
const promoTag = p => (p && p.promo ? `<span class="tag oferta">Lleva ${p.promo.n} paga ${p.promo.m}</span>` : '') + (p && p.vol ? `<span class="tag oferta">${esc(volTxt(p))}</span>` : '');

