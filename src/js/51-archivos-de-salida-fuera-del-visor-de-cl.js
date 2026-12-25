/* ================= Archivos de salida (fuera del visor de Claude) ================= */
function excelListo(){ if (typeof XLSX!=='undefined') return true; toast('No se pudo cargar el generador de Excel. Conéctate a internet, cierra Rumbo y vuelve a abrirlo.', 7000); return false; }
function exportarProductos(){
  if (!excelListo()) return;
  const cab = ['Categoría','Familia','Código (SKU)','Descripción','Envase (Caja o Display)','Unidades por envase','Se vende por','Precio unit. IVA incl.'];
  const V = {ambos:'Ambos', envase:'Solo envase', unidad:'Solo unidades'};
  const filas = ordenCat(DB.productos.slice()).map(p=>[catDe(p), famDe(p), p.sku, p.desc, envTit(p), Number(p.disp)||1, V[ventaDe(p)], p.precio]);
  XLSX.writeFile(libro('Productos',[cab].concat(filas)), 'productos_ruta_app_'+hoy()+'.xlsx');
}
function bajar(blob, nombre){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();},500); }
function libro(hoja, filas){ const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), hoja); return wb; }
function descargarPlantilla(kind){
  if (!excelListo()) return;
  if (kind==='clientes') XLSX.writeFile(libro('Clientes',[['Código','Nombre','RUT','Dirección','Día de visita','Ruta','Días de crédito'],['1001','Almacén Doña Rosa','76.123.456-7','Av. Colón 123','Lunes y Jueves','C89',7]]), 'plantilla_clientes_ruta_app.xlsx');
  else if (kind==='precios') XLSX.writeFile(libro('Precios',[['SKU','Descripción','Precio con IVA']].concat(DB.productos.map(p=>[p.sku,p.desc,listaAct(p)]))), 'precios_ruta_app_'+hoy()+'.xlsx');
  else if (kind==='stock') XLSX.writeFile(libro('Stock',[['SKU','Descripción','Cantidad','Ruta']].concat(DB.productos.length ? DB.productos.map(p=>[p.sku,p.desc,'',yo()?.ruta||'']) : [['10045','Galleta soda 140 g',10,'C89']])), 'plantilla_stock_ruta_app.xlsx');
  else XLSX.writeFile(libro('Productos',[['Categoría','Familia','Código','Descripción','Unidad de venta','Precio con IVA'],['Marco Polo','Galletas','10045','Galleta soda 140 g','D24',9360],['Marco Polo','Papas fritas','10046','Papas fritas 100 g','UN',990]]), 'plantilla_productos_ruta_app.xlsx');
}
function exportarPedidos(){
  if (!excelListo()) return;
  const filas = [['Fecha','Vendedor','Ruta','Cliente','SKU','Descripción','Modo','Cantidad',(preciosConIva()?'Precio unit. IVA incl.':'Precio unit. neto'),(preciosConIva()?'Subtotal IVA incl.':'Subtotal neto'),'Medio de pago','N° operación','Documento','Pagado','Fecha de cobro']];
  DB.pedidos.filter(vigente).forEach(p=>p.items.forEach(l=>filas.push([new Date(p.fecha).toLocaleString('es-CL'),vend(p.vendedorId)?.nombre||'',vend(p.vendedorId)?.ruta||'',cli(p.clienteId)?.nombre||'',l.sku,l.desc,l.modo,l.cant,l.precio,lineaSubtotal(l),MEDIOS[p.cobro?.pago||p.pago]||p.pago,(p.cobro||p.pagoInfo||{}).numero||'',p.doc,p.pagado?'Sí':'No',p.cobro?new Date(p.cobro.fecha).toLocaleString('es-CL'):''])));
  XLSX.writeFile(libro('Pedidos',filas), 'pedidos_ruta_app_'+hoy()+'.xlsx');
}
const nombreArchivoDoc = p => (p.doc==='pendiente'?'nota_venta':p.doc==='boleta'?'boleta':'factura')+'_'+(p.dte?.folio||nroDoc(p))+'_'+String(cli(p.clienteId)?.nombre||'cliente').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'_').slice(0,24);
/* PDF profesional del documento de venta (A4, vectorial, sin librerías): datos del cliente, detalle con
   estado de entrega por producto (ENTREGADO / PENDIENTE), totales, pago y acuse de recibo (Ley 19.983). */
function pdfDoc(p){
  const W = 595, H = 842, M = 36, CW = W-2*M, e = DB.empresa || {}, c = cli(p.clienteId) || {}, v = vend(p.vendedorId) || {};
  const MAPA = {'−':'-','→':'->','…':'...','’':"'",'–':'-','—':'-','·':'-','“':'"','”':'"','•':'\x95'};
  const enc = s => { let o=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ o+=m; continue; } const k = ch.charCodeAt(0); o += (k<32?' ':(k<256?ch:'?')); } return o; };
  const wid = (s,b,sz) => { let t=0; for (const ch of enc(s)){ const k = ch.normalize('NFD')[0].charCodeAt(0); t += (k>=32 && k<=126 ? HELV[b?'b':'r'][k-32] : 556); } return t/1000*sz; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const pags = []; let P, y;
  const rect = (x,yt,w,h,col)=>P.push(rgb(col)+' rg '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f');
  const caja = (x,yt,w,h,col,wd)=>P.push(rgb(col)+' RG '+(wd||0.7)+' w '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re S');
  const hl = (x1,x2,yt,col,wd)=>P.push(rgb(col)+' RG '+(wd||0.6)+' w '+x1.toFixed(1)+' '+(H-yt).toFixed(1)+' m '+x2.toFixed(1)+' '+(H-yt).toFixed(1)+' l S');
  const tx = (s,x,yb,o)=>{ o=o||{}; const sz=o.s||9.5, b=!!o.b; s = String(s); const w = wid(s,b,sz)+(o.tc?o.tc*enc(s).length:0); const xx = o.al==='r'?x-w:(o.al==='c'?x-w/2:x); P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+(o.tc?o.tc+' Tc ':'')+rgb(o.c||'#1b2333')+' rg '+xx.toFixed(1)+' '+(H-yb).toFixed(1)+' Td ('+esc2(s)+') Tj ET'+(o.tc?' 0 Tc':'')); return w; };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const lineas = (s,mx,b,sz,max)=>{ const out=[]; let l=''; String(s).split(/\s+/).forEach(w=>{ const t = l?l+' '+w:w; if (wid(t,b,sz)<=mx) l=t; else { if (l) out.push(l); l=w; } }); if (l) out.push(l); return max && out.length>max ? out.slice(0,max-1).concat([cortar(out.slice(max-1).join(' '),mx,b,sz)]) : out; };
  const pill = (t,x,yc,bg,fg)=>{ const w = wid(t,true,7)+12; rect(x-w,yc-7,w,13,bg); tx(t,x-w/2,yc+2.6,{s:7,b:1,c:fg,al:'c'}); return w; };

  const titulo = dteOficial(p) ? (p.doc==='boleta'?'BOLETA':'FACTURA')+' ELECTRONICA' : p.doc==='pendiente' ? 'NOTA DE VENTA' : 'COMPROBANTE DE VENTA';
  const numero = dteOficial(p) ? p.dte.folio : nroDoc(p);
  const en = entregaDe(p), anterior = !!p.anterior;
  const nPend = anterior ? 0 : p.items.filter(l=>lineaPend(p,l)).length, nEnt = p.items.length - nPend;
  const udsTot = p.items.reduce((a,l)=>a+unidadesItem(l.cant,l.modo,l.disp),0), udsPend = p.items.filter(l=>lineaPend(p,l)).reduce((a,l)=>a+udsPendLinea(p,l),0);
  const fFecha = d => new Date(d).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-');
  const fHora = d => new Date(d).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
  const m = p.cobro?.pago || p.pago, info = p.cobro || p.pagoInfo || {};

  /* columnas del detalle */
  const C = {sku:M+8, desc:M+70, cant:M+300, pu:M+372, tot:M+446, est:W-M-6};
  const cabTabla = ()=>{ rect(M,y,CW,20,'#0f1b3d'); [['SKU',C.sku,'l'],['DESCRIPCION',C.desc,'l'],['CANTIDAD',C.cant,'r'],['P. UNIT.',C.pu,'r'],['TOTAL',C.tot,'r'],['ESTADO',C.est,'r']].forEach(([t,x,al])=>tx(t,x,y+13.5,{s:7.5,b:1,c:'#ffffff',al,tc:0.4})); y += 22; };
  const nueva = (conCab)=>{ P = []; pags.push(P); if (pags.length>1){ rect(0,0,W,28,'#0f1b3d'); tx(titulo+' N° '+numero+'  -  '+(c.nombre||''),M,18,{s:9,b:1,c:'#ffffff'}); tx('continuación',W-M,18,{s:8,c:'#9db2ff',al:'r'}); y = 44; if (conCab) cabTabla(); } };

  /* ---- encabezado ---- */
  nueva(); rect(0,0,W,112,'#0f1b3d');
  tx(cortar(e.razon||'Nombre de la empresa',300,true,17),M,40,{s:17,b:1,c:'#ffffff'});
  let ye = 56; [e.rut?'RUT '+e.rut:'', e.giro||'', [e.dir,e.comuna].filter(Boolean).join(', '), e.fono?'Fono '+e.fono:''].filter(Boolean).forEach(t=>{ tx(cortar(t,300,false,8.5),M,ye,{s:8.5,c:'#b7c3e6'}); ye += 11.5; });
  const bx = W-M-196; rect(bx,16,196,82,'#ffffff'); caja(bx+3,19,190,76,dteOficial(p)?'#c2410c':'#0f1b3d',1.2);
  tx(titulo,bx+98,40,{s:titulo.length>18?10:11.5,b:1,c:'#0f1b3d',al:'c'}); tx('N° '+numero,bx+98,62,{s:15,b:1,c:dteOficial(p)?'#c2410c':'#0f1b3d',al:'c'});
  tx(fFecha(p.fecha)+'  -  '+fHora(p.fecha)+' hrs',bx+98,79,{s:8.5,c:'#4a5468',al:'c'});
  tx(p.doc==='pendiente'?'PENDIENTE DE FACTURAR':p.dte?.manual?(p.doc==='boleta'?'Boleta':'Factura')+' electronica N° '+p.dte.folio:dteOficial(p)?'Timbre electronico SII':'Documento interno',bx+98,91,{s:7,b:1,c:p.doc==='pendiente'?'#b45309':'#6b7589',al:'c'});
  y = 126;
  /* 2.175: franja PAGADA (comprobante de pago para el cliente) */
  if (p.pagado && vigente(p)){
    const fP = typeof fpFecha==='function' ? fpFecha(p) : null, med = typeof fpMedios==='function' ? fpMedios(p) : (MEDIOS[m]||m||'');
    rect(0,112,W,26,'#118544'); rect(M,118,62,14,'#ffffff'); tx('PAGADA',M+31,128.3,{s:8.5,b:1,c:'#118544',al:'c',tc:0.8});
    tx('Pago recibido'+(fP?' el '+fFecha(fP):'')+(med&&med!=='—'?'  -  '+med:'')+'  -  '+clp(p.total),M+72,128.6,{s:8.5,b:1,c:'#ffffff'});
    if (!p.dte?.folio && typeof deudaCliente==='function'){ const dq = deudaCliente(p.clienteId); tx(dq>0?'Saldo de la cuenta: '+clp(dq):'Cuenta al dia',W-M,128.6,{s:8,c:'#d7f3e2',al:'r'}); }
    y = 150;
  }

  /* ---- cliente y venta ---- */
  const hB = 96, wB = (CW-10)/2;
  const bloque = (x,tit,filas)=>{ rect(x,y,wB,hB,'#f3f6fc'); rect(x,y,3,hB,'#2f54eb'); tx(tit,x+12,y+15,{s:7.5,b:1,c:'#2f54eb',tc:0.6}); let yy = y+31;
    filas.forEach(([k,val,b],i)=>{ if (i===0 && !k){ tx(cortar(val,wB-24,true,11),x+12,yy,{s:11,b:1}); yy += 15; return; } const wk = tx(k,x+12,yy,{s:8,c:'#6b7589'}); tx(cortar(val,wB-30-wk,!!b,8.5),x+16+wk,yy,{s:8.5,b:!!b}); yy += 12; }); };
  bloque(M,'CLIENTE',[['',c.nombre||'Cliente'], ['Código:',c.codigo||'-'], ['RUT:',c.rut||'-'], ['Dirección:',[c.dir,c.comuna].filter(Boolean).join(', ')||'-'], ['Teléfono:',c.fono||'-']]);
  bloque(M+wB+10,'VENTA Y DESPACHO',[['Vendedor:',(v.nombre||'-')+(v.ruta?' - Ruta '+v.ruta:'')], ['Condición:',Number(c.credito)?'Crédito '+c.credito+' días':'Contado'], ['Forma de pago:',MEDIOS[m]||m||'-'], ['Documento:',docNom(p)+(p.dte?.folio?' N° '+p.dte.folio:'')], ['Entrega:',anterior?'-':en.estado==='pendiente'?(nEnt?'Parcial':'Pendiente')+(en.prometida?' - comprometida '+fechaDMA(en.prometida):''):'Entregado '+fFecha(en.fecha||p.fecha),true]]);
  y += hB+12;

  /* ---- franja de estado de entrega ---- */
  if (!anterior){
    const [bg,fg,t1,t2] = nPend===0 ? ['#e8f6ee','#13703f','ENTREGA COMPLETA','Todos los productos fueron entregados'+(en.fecha?' el '+fFecha(en.fecha)+' a las '+fHora(en.fecha):'')+'.']
      : nEnt===0 ? ['#fff4e5','#9a4a06','PENDIENTE DE ENTREGA',plural(nPend,'producto')+' ('+udsPend.toLocaleString('es-CL')+' un) por entregar'+(en.prometida?'. Fecha comprometida: '+fechaDMA(en.prometida):'')+'.']
      : ['#fff4e5','#9a4a06','ENTREGA PARCIAL',nEnt+' de '+p.items.length+' productos entregados; '+plural(nPend,'producto')+' ('+udsPend.toLocaleString('es-CL')+' un) pendiente'+(nPend===1?'':'s')+(en.prometida?'. Se entregará el '+fechaDMA(en.prometida):'')+'.'];
    rect(M,y,CW,26,bg); rect(M,y,4,26,fg); const w1 = tx(t1,M+14,y+16.5,{s:9,b:1,c:fg,tc:0.5}); tx(cortar(t2,CW-w1-36,false,8.5),M+26+w1,y+16.5,{s:8.5,c:fg}); y += 36;
  }

  /* ---- detalle ---- */
  tx('DETALLE DE PRODUCTOS',M,y+2,{s:8,b:1,c:'#6b7589',tc:0.8}); y += 10; cabTabla();
  p.items.forEach((l,i)=>{
    const pr = prod(l.sku), uds = unidadesItem(l.cant,l.modo,l.disp), pend = !anterior && lineaPend(p,l);
    const notas = [l.promo?'Promo lleva '+l.promo.n+' paga '+l.promo.m:'', l.volumen?'Precio por volumen':'', l.precioLista>l.precio?'Oferta -'+pctTxt(pctDesc(l.precioLista,l.precio)):''].filter(Boolean).join('  -  ');
    const dL = lineas(l.desc, C.cant-C.desc-62, false, 8.5, 2), hF = Math.max(26, 10+dL.length*10.5+(notas?10:0));
    if (y+hF > H-60){ nueva(true); }
    if (i%2) rect(M,y,CW,hF,'#f7f9fc');
    const yb = y+14;
    tx(l.sku||'-',C.sku,yb,{s:8,c:'#4a5468'});
    dL.forEach((t,k)=>tx(t,C.desc,yb+k*10.5,{s:8.5,b:k===0&&false}));
    if (notas) tx(cortar(notas,C.cant-C.desc-62,false,7),C.desc,yb+dL.length*10.5,{s:7,c:'#c2410c'});
    const cTxt = l.modo==='display' ? l.cant+' '+envAb(envDe(pr),l.cant)+' x'+l.disp : uds.toLocaleString('es-CL')+' un';
    const xp = preciosLinea(l);
    tx(xp&&xp.inferido ? l.cant+' '+envAb(envDe(pr),l.cant)+' x'+xp.disp : cTxt,C.cant,yb,{s:8.5,b:1,al:'r'}); if (l.modo==='display') tx((xp&&xp.inferido ? l.cant*xp.disp : uds).toLocaleString('es-CL')+' un',C.cant,yb+10,{s:7,c:'#6b7589',al:'r'});
    if (xp){ tx(clpU(xp.pUnit)+' c/u',C.pu,yb,{s:8.5,al:'r'}); tx(xp.env+' '+clp(xp.pDisp),C.pu,yb+10,{s:7,c:'#6b7589',al:'r'}); }
    else { tx(clp(l.precio),C.pu,yb,{s:8.5,al:'r'}); tx('c/u',C.pu,yb+10,{s:7,c:'#6b7589',al:'r'}); }
    tx(clp(lineaSubtotal(l)),C.tot,yb,{s:8.5,b:1,al:'r'});
    if (!anterior){ const pu = pteU(p,l.sku); pill(pu?'FALTAN '+pu+' UN':pend?'PENDIENTE':'ENTREGADO',C.est,yb-3,pend?'#fde7c7':'#d8f2e2',pend?'#9a4a06':'#13703f'); }
    y += hF; hl(M,W-M,y,'#e3e8f2',0.5);
  });
  y += 8;

  /* ---- resumen y totales ---- */
  if (y+150 > H-50) nueva(false);
  const yR = y, wT = 210, xT = W-M-wT;
  const kp = [['PRODUCTOS',String(p.items.length)],['UNIDADES',udsTot.toLocaleString('es-CL')]].concat(anterior?[]:[['ENTREGADOS',nEnt+' / '+p.items.length],['PENDIENTES',nPend?udsPend.toLocaleString('es-CL')+' un':'0']]);
  const wk = (xT-M-12-(kp.length-1)*6)/kp.length;
  kp.forEach(([k,val],i)=>{ const x = M+i*(wk+6); rect(x,yR,wk,40,i===3&&nPend?'#fff4e5':'#f3f6fc'); tx(k,x+8,yR+14,{s:6.5,b:1,c:'#6b7589',tc:0.4}); tx(val,x+8,yR+31,{s:12,b:1,c:i===3&&nPend?'#9a4a06':'#0f1b3d'}); });
  /* pago */
  let yp = yR+56; tx('PAGO',M,yp,{s:7.5,b:1,c:'#2f54eb',tc:0.6}); yp += 13;
  const pagoL = [ (MEDIOS[m]||m||'-')+(info.numero?'  -  N° operación '+info.numero:''), txtPagador(info)?'Transfiere: '+txtPagador(info):'',
    p.pagado ? 'Estado: PAGADO' : 'Estado: POR PAGAR  -  saldo '+clp(saldoPed(p))+(venceDe(p)?'  -  vence el '+fFecha(venceDe(p)):'') ];
  (p.abonos||[]).forEach(a=>pagoL.push('Abono '+fFecha(a.fecha)+': '+clp(a.monto)+' ('+(MEDIOS[a.pago]||a.pago)+')'));
  pagoL.filter(Boolean).forEach(t=>{ tx(cortar(t,xT-M-16,/^Estado/.test(t),8.5),M,yp,{s:8.5,b:/^Estado/.test(t),c:/POR PAGAR/.test(t)?'#b42318':'#1b2333'}); yp += 12; });
  /* totales */
  let yt = yR; rect(xT,yt,wT,6+16*2+30+(devuelto(p)?16:0)+(!p.pagado&&saldoPed(p)!==p.total?16:0),'#f3f6fc'); yt += 18;
  const fila = (k,val,o)=>{ tx(k,xT+12,yt,{s:9,c:'#4a5468',...(o||{})}); tx(val,W-M-12,yt,{s:9,al:'r',...(o||{})}); yt += 16; };
  fila('Neto',clp(p.neto)); fila('IVA 19%',clp(p.iva));
  rect(xT,yt-8,wT,28,'#0f1b3d'); tx('TOTAL',xT+12,yt+10,{s:10,b:1,c:'#ffffff'}); tx(clp(p.total),W-M-12,yt+11,{s:15,b:1,c:'#ffffff',al:'r'}); yt += 34;
  if (devuelto(p)) fila('Devoluciones','-'+clp(devuelto(p)),{c:'#9a4a06'});
  if (!p.pagado && saldoPed(p)!==p.total) fila('Saldo por pagar',clp(saldoPed(p)),{b:1,c:'#b42318'});
  y = Math.max(yp, yt) + 10;

  /* ---- pendientes de entrega (lista clara) ---- */
  if (nPend){
    const L = p.items.filter(l=>lineaPend(p,l)), hP = 26+L.length*12;
    if (y+hP > H-60) nueva(false);
    caja(M,y,CW,hP,'#f0b46a',0.9); tx('PRODUCTOS PENDIENTES DE ENTREGA'+(en.prometida?'  -  fecha comprometida '+fechaDMA(en.prometida):''),M+10,y+15,{s:8,b:1,c:'#9a4a06',tc:0.4});
    let yy = y+28; L.forEach(l=>{ tx('•  '+cortar(l.desc,CW-140,false,8.5),M+12,yy,{s:8.5}); tx(pteU(p,l.sku) ? 'faltan '+pteU(p,l.sku)+' de '+pteDe(p,l.sku).total+' un' : (l.modo==='display'?l.cant+' '+envAb(envDe(prod(l.sku)),l.cant)+' x'+l.disp:unidadesItem(l.cant,l.modo,l.disp)+' un'),W-M-12,yy,{s:8.5,b:1,al:'r'}); yy += 12; });
    y += hP+12;
  }

  /* ---- acuse de recibo ---- */
  if (DB.impresora.acuse !== false){
    if (y+92 > H-46) nueva(false);
    tx('ACUSE DE RECIBO',M,y+8,{s:8,b:1,c:'#6b7589',tc:0.8}); y += 30;
    const campos = ['Nombre','RUN','Fecha','Firma'], wc = (CW-30)/4;
    campos.forEach((k,i)=>{ const x = M+i*(wc+10); hl(x,x+wc,y,'#8a93a6',0.7); tx(k,x,y+11,{s:7.5,c:'#6b7589'}); });
    y += 24;
    lineas('El acuse de recibo que se declara en este acto, de acuerdo a lo dispuesto en la letra b) del Art. 4° y la letra c) del Art. 5° de la Ley 19.983, acredita que la entrega de mercaderías o servicio(s) prestado(s) ha(n) sido recibido(s)'+(nPend?', salvo los productos indicados como pendientes de entrega':'')+'.',CW,false,7).forEach(t=>{ tx(t,M,y,{s:7,c:'#8a93a6'}); y += 9; });
  }
  /* ---- pie ---- */
  const nota = dteOficial(p) ? 'Timbre Electronico SII - Verifique documento: www.sii.cl' : p.doc==='pendiente' ? 'Nota de venta sin valor tributario. La factura o boleta se emite por el sistema de facturacion.' : 'Documento sin valor tributario. La factura electronica se emite por el sistema de facturacion.';
  pags.forEach((pg,i)=>{ P = pg; hl(M,W-M,H-40,'#d5dbe8',0.6); tx(nota,M,H-28,{s:7,c:'#6b7589'}); tx((e.razon||'')+'  -  Rumbo '+VERSION+'  -  página '+(i+1)+' de '+pags.length,W-M,H-28,{s:7,c:'#8a93a6',al:'r'}); tx('Gracias por su compra',M,H-18,{s:7.5,b:1,c:'#2f54eb'}); });

  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  pags.forEach(pg=>{ const cont = pg.join('\n'), pn = objs.length+1; kids.push(pn+' 0 R'); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>'); objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  const bytes = new Uint8Array(pdf.length); for (let i=0;i<pdf.length;i++) bytes[i] = pdf.charCodeAt(i)&255;
  return new Blob([bytes], {type:'application/pdf'});
}
function exportarDocs(){
  if (!excelListo()) return;
  const desde = docRango==='todo' ? 0 : Date.now() - Number(docRango)*86400000;
  const filas = [['N° documento','Fecha','Tipo','Cliente','RUT','Neto','IVA','Total','Forma de pago','N° operación','RUT transferente','Banco','Pagado','Con foto','Abonado','Saldo','Entrega']];
  DB.pedidos.filter(p=>(esAdmin() || p.vendedorId===DB.actual) && new Date(p.fecha).getTime()>=desde && (!docCli || p.clienteId===docCli) && (!docTipo || (p.doc||'factura')===docTipo)).sort((a,b)=>a.fecha.localeCompare(b.fecha))
    .forEach(p=>filas.push([p.dte?.folio||nroDoc(p),new Date(p.fecha).toLocaleString('es-CL'),docNom(p),cli(p.clienteId)?.nombre||'',cli(p.clienteId)?.rut||'',p.neto,p.iva,p.total,MEDIOS[p.cobro?.pago||p.pago]||'',(p.cobro||p.pagoInfo||{}).numero||'',(p.cobro||p.pagoInfo||{}).rut||'',(p.cobro||p.pagoInfo||{}).banco||'',p.pagado?'Sí':'No',p.docFotoId?'Sí':'No',abonado(p)||'',p.pagado?0:saldoPed(p),entregaDe(p).estado==='pendiente'?'Pendiente':'Entregado']));
  XLSX.writeFile(libro('Documentos',filas), 'documentos_ruta_app_'+hoy()+'.xlsx');
}
function exportarCaja(){
  if (!excelListo()) return;
  const filas = [['Fecha','Vendedor','Ruta','Movimiento','Detalle','Destino','Monto','Terminal','N° comprobante / transacción','Con foto','Estado']];
  DB.caja.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(m=>filas.push([new Date(m.fecha).toLocaleString('es-CL'),vend(m.vendedorId)?.nombre||'',vend(m.vendedorId)?.ruta||'',(CAJA_TIPOS[m.tipo]||{}).t||m.tipo,[m.cat,m.nota].filter(Boolean).join(' · '),m.tipo==='traspaso'?(vend(m.destinoId)?.nombre||''):'',m.monto,m.terminal||'',m.numero||'',m.fotoId?'Sí':'No',m.anulado?'Anulado':'Vigente']));
  XLSX.writeFile(libro('Caja',filas), 'caja_ruta_app_'+hoy()+'.xlsx');
}
function exportarAbast(a){
  if (!a || !excelListo()) return;
  const v = vend(a.vendedorId);
  const filas = [['Ruta','Vendedor','Fecha','SKU','Descripción','Cantidad pedida','Unidad','Total unidades','Cantidad recibida']].concat(a.lineas.map(l=>[v?.ruta||'',v?.nombre||'',new Date(a.envio).toLocaleString('es-CL'),l.sku,l.desc,l.cant,l.modo==='unidad'?'Unidad':'Display',l.cant*abU(l),a.recibido?.[l.sku] ?? '']));
  XLSX.writeFile(libro('Abastecimiento',filas), 'abastecimiento_'+(v?.ruta||'')+'_'+fechaLocal(a.envio)+'.xlsx');
}

