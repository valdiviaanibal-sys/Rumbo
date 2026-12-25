/* ================= Correo automático del cierre =================
   La app no puede mandar correos sola: usa un pequeño script de Google (Apps Script) en tu cuenta Gmail,
   que recibe el resumen y lo envía. Si no hay internet, el correo queda en cola y sale cuando vuelva la señal. */
const correoCfg = () => DB.correoCierre || {};
const correoListo = () => { const c = correoCfg(); return !!(c.para && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url||'') && c.clave); };
const paraValido = t => String(t||'').split(/[,;\s]+/).filter(Boolean).every(x=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) && String(t||'').trim()!=='';
function codigoScript(clave){
  return `// Rumbo · envío del cierre del día (con respaldo en PDF adjunto). Pega esto en script.google.com (Nuevo proyecto).
const CLAVE = '${clave}';
function doPost(e){
  const d = JSON.parse(e.postData.contents || '{}');
  if (d.clave !== CLAVE) return ContentService.createTextOutput('clave incorrecta');
  // si el mismo correo llega dos veces, se envía una sola
  const memoria = CacheService.getScriptCache();
  if (d.id && memoria.get(d.id)) return ContentService.createTextOutput('ok');
  const op = { to: d.para, subject: d.asunto, body: d.cuerpo, name: 'Rumbo' };
  if (d.html) op.htmlBody = d.html;
  if (d.pdf) op.attachments = [Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', d.nombre || 'respaldo.pdf')];
  MailApp.sendEmail(op);
  if (d.id) memoria.put(d.id, '1', 21600);
  return ContentService.createTextOutput('ok');
}`;
}
function textoCorreoCierre(D, j){
  const u = D.u||{}, f = new Date(), dia = f.toLocaleDateString('es-CL',{weekday:'long'}), dm = String(f.getDate()).padStart(2,'0')+'-'+String(f.getMonth()+1).padStart(2,'0')+'-'+f.getFullYear();
  return ['CIERRE DE JORNADA', (u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:''), dia+' '+dm+'.', '', 'Hora de cierre: '+hora(j&&j.fin?j.fin:f), 'Enviado automáticamente por Rumbo '+VERSION+'.', '', 'Adjunto: respaldo del día en PDF'].join('\n');
}
/* PDF multipágina (A4, letra tipo máquina) a partir de texto: sin librerías, funciona sin internet */
function pdfTexto(texto, titulo){
  const MAPA = {'•':'-','━':'-','—':'-','–':'-','✅':'OK','⚠️':'!','⚠':'!','→':'->','…':'...','“':'"','”':'"','’':"'",'‘':"'"};
  const lim = s => { let o=''; for (const ch of s.replace(/\*/g,'')){ o += MAPA[ch] ?? (ch.charCodeAt(0)<256 && ch.charCodeAt(0)>=32 ? ch : (ch.charCodeAt(0)<32?' ':'?')); } return o; };
  const COLS = 96, lineas = [];
  String(texto).split('\n').forEach(l=>{ l = lim(l); if (!l.length){ lineas.push(''); return; } while (l.length>COLS){ let k = l.lastIndexOf(' ',COLS); if (k<COLS*0.5) k = COLS; lineas.push(l.slice(0,k)); l = (k===COLS?'':'    ')+l.slice(k).trimStart(); } lineas.push(l); });
  const W=595, H=842, M=40, fs=9, lh=11.5, porPag = Math.floor((H-M*2)/lh)-1;
  const pags = []; for (let i=0;i<lineas.length;i+=porPag) pags.push(lineas.slice(i,i+porPag)); if (!pags.length) pags.push(['']);
  const esc2 = s => s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'];
  const kids = [];
  pags.forEach((pl,i)=>{
    const pie = lim((titulo||'Rumbo')+'  -  pagina '+(i+1)+' de '+pags.length);
    const cont = 'BT /F1 '+fs+' Tf '+lh+' TL '+M+' '+(H-M-fs)+' Td\n'+pl.map(l=>'('+esc2(l)+') Tj T*').join('\n')+'\nET\nBT /F1 7 Tf '+M+' '+(M-14)+' Td ('+esc2(pie)+') Tj ET';
    const pn = objs.length+1; kids.push(pn+' 0 R');
    objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources << /Font << /F1 3 0 R >> >> >>');
    objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream');
  });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = [];
  objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xref = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';
  return pdf; /* cadena Latin-1: cada carácter = 1 byte */
}
const pdfBase64 = pdf => btoa(pdf);
/* Texto del respaldo del día: cierre + detalle de cada venta + stock */
/* ===== 2.52: cierre con formato de rendición (texto/PDF) y correo HTML ===== */
const PAGO_COD = {efectivo:'E', debito:'D', tarjeta:'TC', transferencia:'T', cajavecina:'CV', credito:'C'};
function datosRendicion(D, j){
  const f = new Date(), d = hoy(), u = D.u || {}, vid = u.id;
  const ant = (DB.jornadas||[]).filter(x=>x.vendedorId===vid && x.fin && fechaLocal(x.inicio)<d).sort((a,b)=>b.fin.localeCompare(a.fin))[0];
  const ventas = D.ventas.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)).map(p=>({folio:nroDoc(p), pago:PAGO_COD[p.pago]||'?', monto:p.total, fecha:p.fecha}));
  const anul = (DB.pedidos||[]).filter(p=>p.anulado && p.vendedorId===vid && fechaLocal(p.anulado.fecha)===d);
  const anuladas = anul.filter(p=>fechaLocal(p.fecha)===d).map(p=>({folio:nroDoc(p), pago:PAGO_COD[p.pago]||'?', monto:p.total, fecha:p.fecha}));
  const posteriores = anul.filter(p=>fechaLocal(p.fecha)!==d).map(p=>({folio:nroDoc(p), pago:PAGO_COD[p.pago]||'?', monto:p.total, fecha:p.anulado.fecha}));
  const recaud = D.cobros.map(x=>({folio:nroDoc(x.p), pago:PAGO_COD[x.pago]||'?', monto:x.monto, fecha:new Date().toISOString()}));
  const sum = a => a.reduce((s,x)=>s+x.monto,0);
  const deps = D.movs.filter(m=>['deposito','unired','cajavecina'].includes(m.tipo)).map(m=>({tipo:(CAJA_TIPOS[m.tipo]||{}).t||m.tipo, doc:m.numero||'', monto:m.monto, fecha:m.fecha}));
  const gastos = D.movs.filter(m=>m.tipo==='gasto');
  const trf = D.ventas.filter(p=>p.pago==='transferencia');
  const resumen = [], pagoVentas = (m)=>D.ventas.filter(p=>p.pago===m && p.pagado!==false);
  const efec = D.cajaDia.ventas, nEfec = D.ventas.filter(p=>p.pago==='efectivo').length + D.cobros.filter(x=>x.pago==='efectivo').length;
  const totDep = sum(deps), totGas = sum(gastos);
  const g = (m)=>({n:D.ventas.filter(p=>p.pago===m).length, v:D.ventas.filter(p=>p.pago===m).reduce((s,p)=>s+p.total,0)});
  resumen.push(['Efectivo', nEfec, efec], ['Cheque al día',0,0], ['Cheque a fecha',0,0], ['Tarjeta débito', g('debito').n, g('debito').v], ['Tarjeta crédito', g('tarjeta').n, g('tarjeta').v], ['Transferencia', g('transferencia').n, g('transferencia').v], ['Caja Vecina', g('cajavecina').n, g('cajavecina').v], ['GNET',0,0], ['Depósito', deps.length, totDep], ['E - D', null, efec-totDep], ['Gastos', gastos.length, totGas], ['E - D - G', null, efec-totDep-totGas], ['Crédito', D.credito.length, D.credito.reduce((s,p)=>s+saldoPed(p),0)]);
  const ruta = u.ruta||'', aVisitar = clientesDelDia(hoyDia(), ruta), idsDia = new Set(aVisitar.map(c=>c.id));
  const vis = visitasHoy(), idsVis = Object.keys(vis).filter(id=>cli(id));
  const fuera = idsVis.filter(id=>!idsDia.has(id)).length;
  const conV = D.conCompra.size, sinV = D.sinCompra.length;
  const efect = aVisitar.length ? Math.round(conV/aVisitar.length*100) : 0, meta = DB.metaEfectividad || 70;
  const hs = D.ventas.map(p=>new Date(p.fecha).getTime()).sort((a,b)=>a-b), atend = Math.max(1, conV + sinV);
  const prom = hs.length>1 ? Math.round((hs[hs.length-1]-hs[0])/60000/atend) : 0;
  const motivos = {}; D.sinCompra.forEach(x=>{ const m = x.motivo||'Sin motivo'; motivos[m] = (motivos[m]||0)+1; });
  return {codigo:d.replace(/-/g,'')+'-'+ruta, centro:(DB.empresa&&DB.empresa.centro)||'', ruta, nombre:u.nombre||'', fecha:f, anterior:ant?fechaDMA(fechaLocal(ant.inicio)):'', jornada:fechaDMA(d), cierre:j&&j.fin?hora(j.fin):hora(f),
    ventas, totVentas:sum(ventas), anuladas, totAnul:sum(anuladas), posteriores, totPost:sum(posteriores), recaud, totRec:sum(recaud), deps, trf, resumen, efec, totDep, totGas,
    kpi:{aVisitar:aVisitar.length, fuera, conV, sinV, total:D.total, efect, meta, primera:hs.length?hora(hs[0]):'—', ultima:hs.length?hora(hs[hs.length-1]):'—', prom, motivos, totMot:sinV}};
}
function textoRendicion(D, j){
  const R = datosRendicion(D, j), L = [], n = x=>Math.round(x).toLocaleString('es-CL'), p = (a,w)=>String(a).padEnd(w), q = (a,w)=>String(a).padStart(w);
  const dm = iso=>{ const x = new Date(iso); return String(x.getDate()).padStart(2,'0')+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getFullYear()).slice(2); };
  const tabla = (rows)=>{ if (!rows.length) return L.push('   (sin movimientos)'); rows.forEach(r=>L.push('   '+p(r.folio,16)+q(r.pago,4)+q(n(r.monto),14)+'   '+dm(r.fecha))); };
  const sec = t=>L.push('', '--- '+t+' '+'-'.repeat(Math.max(3,60-t.length)));
  L.push('PRE-RENDICION', '', 'CODIGO RENDICION   : '+R.codigo, 'CENTRO             : '+(R.centro||'-'), 'RUTA               : '+R.ruta+(R.nombre?'  ('+R.nombre+')':''), 'FECHA RENDICION    : '+R.fecha.toLocaleDateString('es-CL')+' '+R.fecha.toLocaleTimeString('es-CL',{hour12:false}), 'RENDICION ANTERIOR : '+(R.anterior||'-'), 'JORNADA            : '+R.jornada);
  sec('VENTA'); L.push('   '+p('#Folio',16)+q('T.Pago',4)+q('Monto',14)+'   Fecha'); tabla(R.ventas); L.push('   Totales: '+n(R.totVentas));
  sec('FACTURAS ANULADAS'); tabla(R.anuladas); L.push('   Totales: '+n(R.totAnul));
  sec('ANULACIONES POSTERIORES'); tabla(R.posteriores); L.push('   Totales: '+n(R.totPost));
  sec('PREVENTA FRIA'); L.push('   (sin movimientos)', '   Totales: 0');
  sec('RECAUDACION'); L.push('   '+p('Documento',16)+q('T.Pago',4)+q('Monto',14)+'   Fecha'); tabla(R.recaud); L.push('   Totales: '+n(R.totRec));
  sec('VALORES A RENDIR');
  R.deps.forEach(d=>L.push('   D:'+d.tipo.toUpperCase()+'  '+(d.doc?'N '+d.doc+'  ':'')+n(d.monto)+'   '+dm(d.fecha)));
  R.trf.forEach(t=>{ L.push('   TRANSFERENCIA  '+nroDoc(t)+'  '+n(t.total)+'   '+dm(t.fecha)); const i = t.cobro||t.pagoInfo||{}; if (txtPagador(i)) L.push('      Transfiere: '+txtPagador(i)); });
  L.push('   Total Efectivo: '+n(R.efec));
  sec('RESUMEN'); L.push('   '+p('Tipo Pago',20)+q('Cantidad',9)+q('Monto',14));
  R.resumen.forEach(r=>L.push('   '+p(r[0],20)+q(r[1]==null?'':r[1],9)+q(n(r[2]),14)));
  const k = R.kpi; sec('KPI');
  L.push('   '+p('Clientes a visitar hoy:',36)+q(k.aVisitar,8), '   '+p('Clientes visitados fuera de ruta:',36)+q(k.fuera,8), '   '+p('Clientes visitados con venta:',36)+q(k.conV,8), '   '+p('Clientes visitados sin venta:',36)+q(k.sinV,8), '   '+p('Monto total de ventas:',36)+q(n(k.total),8), '   '+p('Efectividad (provisoria, meta '+k.meta+'%):',36)+q(k.efect+'%',8), '   '+p('Hora de primera venta:',36)+q(k.primera,8), '   '+p('Hora ultima venta:',36)+q(k.ultima,8), '   '+p('Tiempo promedio por cliente (min):',36)+q(k.prom,8));
  L.push('', '   Cantidad total de motivos de No Venta:'); Object.entries(k.motivos).forEach(([m,c])=>L.push('     '+p(m,32)+q(c,6))); L.push('     '+p('Cantidad total:',32)+q(k.totMot,6));
  L.push('', '   Cantidad total de motivos de No Pago: 0');
  L.push('', '', '   Supervisor : ________________________', '', '   Rumbo '+VERSION);
  return L.join('\n');
}
function htmlCierre(D, j){
  const R = datosRendicion(D, j), k = R.kpi, F = "font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;", n = x=>clp(x);
  const row = (a,b,bold)=>`<tr><td style="padding:7px 0;border-bottom:1px solid #edf0f5;font-size:14px;color:#4a5468">${esc(a)}</td><td align="right" style="padding:7px 0;border-bottom:1px solid #edf0f5;font-size:14px;color:#1b2333;font-weight:${bold?700:500}">${esc(b)}</td></tr>`;
  const h = t=>`<div style="font-size:12px;color:#6b7589;font-weight:700;letter-spacing:.08em;margin:22px 0 2px">${esc(t)}</div>`;
  const tb = rows=>`<table width="100%" cellspacing="0" cellpadding="0" role="presentation">${rows}</table>`;
  const dif = (j&&j.cierre)?j.cierre.diferencia:null;
  const badge = dif==null ? '' : `<div style="margin-top:10px;display:inline-block;background:${dif===0?'#e6f6ec':'#fdeaea'};color:${dif===0?'#176a3a':'#a11d1d'};font-weight:700;font-size:13px;padding:6px 12px;border-radius:99px">${dif===0?'✔ Caja cuadrada':(dif>0?'Sobra '+n(dif):'Falta '+n(-dif))}</div>`;
  const ef = k.efect>=k.meta ? ['#e6f6ec','#176a3a'] : ['#fff4e0','#a15c00'];
  const medios = D.porMedio ? Object.entries(D.porMedio).map(([m,v])=>row(MEDIOS[m]||m, n(v))).join('') : '';
  const motivos = Object.entries(k.motivos).map(([m,c])=>row(m, String(c))).join('');
  const pend = [D.pendEnt.length?row('Entregas pendientes',String(D.pendEnt.length)):'', D.sinVisita.length?row('Clientes sin visitar', D.sinVisita.map(c=>c.nombre).join(', ')):'', D.cupones.length?row('Cupones Unired por pagar',String(D.cupones.length)):'', (D.traspasos||[]).length?row('Traspasos del día',String(D.traspasos.length)):''].join('');
  return `<div style="background:#eef1f6;padding:20px 0;${F}"><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;margin:auto;background:#ffffff;border:1px solid #dfe4ee;border-radius:14px"><tbody>
<tr><td style="background:#0f1b3d;padding:24px 28px;color:#ffffff;border-radius:14px 14px 0 0"><div style="font-size:11px;letter-spacing:.14em;color:#9db2ff;font-weight:700">CIERRE DE JORNADA · PRE-RENDICIÓN</div><div style="font-size:22px;font-weight:700;margin-top:6px">${esc(R.nombre)}${R.ruta?' · Ruta '+esc(R.ruta):''}</div><div style="font-size:13px;color:#b7c3e6;margin-top:2px">${esc(R.fecha.toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))} · cierre ${esc(R.cierre)}</div><div style="font-size:12px;color:#8fa2d8;margin-top:6px">Código ${esc(R.codigo)}${R.centro?' · Centro '+esc(R.centro):''}${R.anterior?' · Rendición anterior '+esc(R.anterior):''}</div></td></tr>
<tr><td style="padding:26px 28px 6px"><div style="font-size:12px;color:#6b7589;font-weight:700;letter-spacing:.08em">VENTAS DEL DÍA</div><div style="font-size:38px;font-weight:800;color:#0f1b3d;line-height:1.1">${n(D.total)}</div><div style="font-size:13px;color:#4a5468">${plural(D.ventas.length,'pedido')} · ticket promedio ${n(D.ventas.length?Math.round(D.total/D.ventas.length):0)}</div>${tb(medios)}</td></tr>
<tr><td style="padding:0 28px">${h('CAJA EN EFECTIVO')}${tb(row('Efectivo de ventas y cobros',n(R.efec))+row('Depósitos (Unired, banco, Caja Vecina)',R.totDep?'− '+n(R.totDep):n(0))+row('Gastos',R.totGas?'− '+n(R.totGas):n(0))+row('Efectivo que debe tener',n(D.cajaTot.saldo),true)+(j&&j.cierre?row('Efectivo contado',n(j.cierre.contado),true):''))}${badge}</td></tr>
<tr><td style="padding:0 28px">${h('COBRANZA DEL DÍA')}${tb(row('Cobros y abonos ('+D.cobros.length+')',n(D.totCobros),true)+row('Ventas a crédito hoy ('+D.credito.length+')',n(D.credito.reduce((a,p)=>a+saldoPed(p),0))))}</td></tr>
<tr><td style="padding:0 28px">${h('VISITAS Y EFECTIVIDAD')}<div style="display:inline-block;background:${ef[0]};color:${ef[1]};font-weight:700;font-size:13px;padding:6px 12px;border-radius:99px;margin:4px 0 4px">Efectividad ${k.efect}% · meta ${k.meta}% (provisoria)</div>${tb(row('Clientes a visitar hoy',String(k.aVisitar))+row('Visitados fuera de ruta',String(k.fuera))+row('Con venta · sin venta',k.conV+' · '+k.sinV)+row('Primera · última venta',k.primera+' · '+k.ultima)+row('Tiempo promedio por cliente',k.prom+' min'))}</td></tr>
${motivos?`<tr><td style="padding:0 28px">${h('MOTIVOS DE NO VENTA')}${tb(motivos+row('Total',String(k.totMot),true))}</td></tr>`:''}
${pend?`<tr><td style="padding:0 28px">${h('PENDIENTES')}${tb(pend)}</td></tr>`:''}
<tr><td style="padding:24px 28px 26px"><div style="background:#f3f6fc;border-radius:10px;padding:12px 14px;font-size:13px;color:#4a5468">📎 Adjunto: Pre-Rendición del día en PDF (ventas con folio, anulaciones, recaudación, valores a rendir, resumen por tipo de pago, KPI y traspasos).</div></td></tr>
<tr><td style="background:#f6f8fb;padding:14px 28px;font-size:11px;color:#8a93a6;border-radius:0 0 14px 14px">Enviado automáticamente por Rumbo ${esc(VERSION)}${DB.empresa&&DB.empresa.razon?' · '+esc(DB.empresa.razon):''}</td></tr></tbody></table></div>`;
}
function textoRespaldoDia(D, j){
  const L = [textoRendicion(D, j), '', '=== DETALLE DE VENTAS DEL DIA ==='];
  if (!D.ventas.length) L.push('Sin ventas hoy.');
  D.ventas.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach((p,i)=>{
    const c = cli(p.clienteId);
    L.push('', (i+1)+'. '+nroDoc(p)+' - '+(c?c.nombre:'Cliente')+(c&&c.rut?' ('+c.rut+')':'')+' - '+new Date(p.fecha).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'}));
    p.items.forEach(l=>L.push('     '+l.cant+' '+(l.modo==='unidad'?'un':'disp')+'  '+l.desc+'  '+clp(lineaSubtotal(l))));
    L.push('     Total '+clp(p.total)+' - '+(MEDIOS[p.pago]||p.pago)+(p.pagado?' - pagado':' - POR COBRAR '+clp(saldoPed(p))));
  });
  if (D.cobros.length){ L.push('', '=== COBROS Y ABONOS DEL DIA ==='); D.cobros.forEach(x=>L.push('  '+(cli(x.p.clienteId)?.nombre||'')+' - '+nroDoc(x.p)+' - '+clp(x.monto)+' - '+(MEDIOS[x.pago]||x.pago))); }
  if (D.movs.length){ L.push('', '=== MOVIMIENTOS DE CAJA ==='); D.movs.forEach(m=>L.push('  '+((CAJA_TIPOS[m.tipo]||{}).t||m.tipo)+' - '+[m.cat,m.nota].filter(Boolean).join(' / ')+' - '+clp(m.monto))); }
  if ((D.traspasos||[]).length){ L.push('', '=== TRASPASOS DEL DIA ===');
    D.traspasos.forEach(t=>{ const hh = x=>new Date(x).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'});
      L.push('', t.nro+' - '+((TR_EST[t.estado]||[])[1]||t.estado)+(t.ajuste?' - AJUSTE DE STOCK':'')+' - '+hh(t.fecha),
        '     Realiza: '+(t.origen.nombre||'-')+' (Ruta '+(t.origen.ruta||'-')+')', '     Recibe: '+(t.destino.nombre||'-')+' (Ruta '+(t.destino.ruta||'-')+')'+(t.estado==='recibido'&&t.fin?' - recepcion confirmada '+hh(t.fin.fecha):''));
      t.items.forEach(x=>L.push('     '+x.uds+' un  '+x.desc+' (SKU '+x.sku+')'));
      if (t.motivo||t.nota) L.push('     '+[t.motivo,t.nota].filter(Boolean).join(' - ')); }); }
  L.push('', 'Unidades en stock fisico al cierre: '+D.unidadesStock.toLocaleString('es-CL'), 'Generado por Rumbo '+VERSION+' el '+new Date().toLocaleString('es-CL'));
  return L.join('\n');
}
/* ===== 2.53: PDF del cierre con el mismo diseño del correo (vectorial, sin librerías) ===== */
const HELV = {r:'278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'.split(' ').map(Number),
  b:'278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'.split(' ').map(Number)};
function pdfCierre(D, j){
  const R = datosRendicion(D, j), K = R.kpi, W = 595, H = 842, M = 36, CW = W-2*M;
  const MAPA = {'−':'-','✔':'','→':'->','…':'...','“':'"','”':'"','’':"'",'‘':"'",'–':'-','—':'-','📎':'','✅':''};
  const enc = s => { let o=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ o+=m; continue; } const c = ch.charCodeAt(0); o += (c<32?' ':(c<256?ch:'?')); } return o; };
  const wid = (s,b,sz) => { let t=0; for (const ch of enc(s)){ const n = ch.normalize('NFD')[0], c = n.charCodeAt(0); t += (c>=32 && c<=126 ? HELV[b?'b':'r'][c-32] : 556); } return t/1000*sz; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const pags = []; let P, y;
  const rect = (x,yt,w,h,c)=>P.push(rgb(c)+' rg '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f');
  const rrect = (x,yt,w,h,r,c)=>{ const yb=H-yt-h, k=r*0.5523; P.push(rgb(c)+' rg '+[x+r,yb,'m',x+w-r,yb,'l',x+w-r+k,yb,x+w,yb+r-k,x+w,yb+r,'c',x+w,yb+h-r,'l',x+w,yb+h-r+k,x+w-r+k,yb+h,x+w-r,yb+h,'c',x+r,yb+h,'l',x+r-k,yb+h,x,yb+h-r+k,x,yb+h-r,'c',x,yb+r,'l',x,yb+r-k,x+r-k,yb,x+r,yb,'c'].map(v=>typeof v==='number'?v.toFixed(1):v).join(' ')+' f'); };
  const hl = (x1,x2,yt,c,wd)=>P.push(rgb(c)+' RG '+(wd||0.6)+' w '+x1.toFixed(1)+' '+(H-yt).toFixed(1)+' m '+x2.toFixed(1)+' '+(H-yt).toFixed(1)+' l S');
  const tx = (s,x,yb,o)=>{ o=o||{}; const sz=o.s||9.5, b=!!o.b; s = String(s); const w = wid(s,b,sz)+(o.tc||0)*s.length; const xx = o.al==='r'?x-w:(o.al==='c'?x-w/2:x);
    P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+rgb(o.c||'#1b2333')+' rg '+(o.tc||0)+' Tc '+xx.toFixed(1)+' '+(H-yb).toFixed(1)+' Td ('+esc2(s)+') Tj ET'); };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const nueva = ()=>{ P = []; pags.push(P); if (pags.length>1){ rect(0,0,W,26,'#0f1b3d'); tx('PRE-RENDICION '+R.codigo+(R.nombre?' · '+R.nombre:''),M,17,{s:8.5,b:1,c:'#ffffff'}); y = 44; } else y = 0; };
  const hay = h => { if (y+h > H-M-14) nueva(); };
  const sec = t => { hay(40); y += 16; tx(t.toUpperCase(),M,y+8,{s:8,b:1,c:'#6b7589',tc:0.8}); hl(M,W-M,y+13,'#c9d1e0',0.8); y += 19; };
  const kv = (a,b,bold,c)=>{ hay(18); tx(a,M,y+12,{s:9.5,c:'#4a5468'}); tx(b,W-M,y+12,{s:9.5,b:bold,al:'r',c:c||'#1b2333'}); hl(M,W-M,y+17,'#edf0f5'); y += 18; };
  const badge = (t,bg,fg)=>{ hay(26); const w = wid(t,1,9)+22; rrect(M,y+3,w,18,9,bg); tx(t,M+11,y+15,{s:9,b:1,c:fg}); y += 26; };
  const tabla = (cols, rows, tot)=>{ hay(34); let x = M; rect(M,y,CW,16,'#f3f6fc'); cols.forEach(c=>{ const xx = c.al==='r'?x+c.w-6:x+6; tx(c.t,xx,y+11,{s:8,b:1,c:'#6b7589',al:c.al}); x+=c.w; }); y += 16;
    if (!rows.length){ hay(16); tx('(sin movimientos)',M+6,y+11,{s:9,c:'#8a93a6'}); hl(M,W-M,y+16,'#edf0f5'); y += 16; }
    rows.forEach(r=>{ hay(16); let xx = M; cols.forEach((c,i)=>{ const v = cortar(r[i]??'',c.w-12,false,9); tx(v, c.al==='r'?xx+c.w-6:xx+6, y+11, {s:9,al:c.al}); xx+=c.w; }); hl(M,W-M,y+15,'#edf0f5'); y += 15; });
    if (tot!=null){ hay(18); tx('Totales',M+6,y+12,{s:9.5,b:1}); tx(tot,W-M-6,y+12,{s:9.5,b:1,al:'r'}); y += 18; } };
  nueva();
  /* cabecera */
  rect(0,0,W,104,'#0f1b3d');
  tx('CIERRE DE JORNADA · PRE-RENDICION',M,30,{s:8,b:1,c:'#9db2ff',tc:1});
  tx((R.nombre||'')+(R.ruta?' · Ruta '+R.ruta:''),M,54,{s:19,b:1,c:'#ffffff'});
  tx(R.fecha.toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · cierre '+R.cierre,M,72,{s:10,c:'#b7c3e6'});
  tx('Código '+R.codigo+(R.centro?' · Centro '+R.centro:'')+(R.anterior?' · Rendición anterior '+R.anterior:''),M,89,{s:8.5,c:'#8fa2d8'});
  y = 112;
  /* ventas */
  tx('VENTAS DEL DIA',M,y+14,{s:8,b:1,c:'#6b7589',tc:0.8}); y += 22;
  tx(clp(D.total),M,y+30,{s:32,b:1,c:'#0f1b3d'}); y += 38;
  tx(plural(D.ventas.length,'pedido')+' · ticket promedio '+clp(D.ventas.length?Math.round(D.total/D.ventas.length):0),M,y+8,{s:10,c:'#4a5468'}); y += 14;
  Object.entries(D.porMedio||{}).forEach(([m,v])=>kv(MEDIOS[m]||m, clp(v)));
  sec('Caja en efectivo');
  kv('Efectivo de ventas y cobros', clp(R.efec)); kv('Depósitos (Unired, banco, Caja Vecina)', R.totDep?'- '+clp(R.totDep):clp(0)); kv('Gastos', R.totGas?'- '+clp(R.totGas):clp(0)); kv('Efectivo que debe tener', clp(D.cajaTot.saldo), true);
  if (j && j.cierre){ kv('Efectivo contado', clp(j.cierre.contado), true); const dif = j.cierre.diferencia; badge(dif===0?'Caja cuadrada':(dif>0?'Sobra '+clp(dif):'Falta '+clp(-dif)), dif===0?'#e6f6ec':'#fdeaea', dif===0?'#176a3a':'#a11d1d'); }
  sec('Cobranza del día'); kv('Cobros y abonos ('+D.cobros.length+')', clp(D.totCobros), true); kv('Ventas a crédito hoy ('+D.credito.length+')', clp(D.credito.reduce((a,p)=>a+saldoPed(p),0)));
  sec('Visitas y efectividad'); badge('Efectividad '+K.efect+'% · meta '+K.meta+'% (provisoria)', K.efect>=K.meta?'#e6f6ec':'#fff4e0', K.efect>=K.meta?'#176a3a':'#a15c00');
  kv('Clientes a visitar hoy', K.aVisitar); kv('Visitados fuera de ruta', K.fuera); kv('Con venta · sin venta', K.conV+' · '+K.sinV); kv('Primera · última venta', K.primera+' · '+K.ultima); kv('Tiempo promedio por cliente', K.prom+' min');
  if (Object.keys(K.motivos).length){ sec('Motivos de no venta'); Object.entries(K.motivos).forEach(([m,c])=>kv(m,c)); kv('Total', K.totMot, true); }
  /* rendición */
  const cF = [{t:'# FOLIO',w:200},{t:'T. PAGO',w:70,al:'r'},{t:'MONTO',w:140,al:'r'},{t:'FECHA',w:CW-410,al:'r'}];
  const fd = iso=>{ const x = new Date(iso); return String(x.getDate()).padStart(2,'0')+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+x.getFullYear(); };
  const filas = a=>a.map(r=>[r.folio,r.pago,clp(r.monto),fd(r.fecha)]);
  nueva(); y = 44; tx('DETALLE DE LA PRE-RENDICIÓN',M,y+8,{s:13,b:1,c:'#0f1b3d'}); y += 14;
  sec('Venta'); tabla(cF, filas(R.ventas), clp(R.totVentas));
  sec('Facturas anuladas'); tabla(cF, filas(R.anuladas), clp(R.totAnul));
  sec('Anulaciones posteriores'); tabla(cF, filas(R.posteriores), clp(R.totPost));
  sec('Preventa fría'); tabla(cF, [], clp(0));
  sec('Recaudación'); tabla(cF, filas(R.recaud), clp(R.totRec));
  sec('Valores a rendir');
  tabla([{t:'TIPO',w:150},{t:'DOCUMENTO',w:150},{t:'MONTO',w:120,al:'r'},{t:'FECHA',w:CW-420,al:'r'}], R.deps.map(d=>[d.tipo,d.doc||'-',clp(d.monto),fd(d.fecha)]).concat(R.trf.map(t=>{ const i = t.cobro||t.pagoInfo||{}; return ['Transf.'+(i.rut?' '+i.rut:''),nroDoc(t)+(i.banco?' · '+i.banco:''),clp(t.total),fd(t.fecha)]; })));
  kv('Total efectivo', clp(R.efec), true);
  sec('Resumen por tipo de pago'); tabla([{t:'TIPO DE PAGO',w:260},{t:'CANTIDAD',w:110,al:'r'},{t:'MONTO',w:CW-370,al:'r'}], R.resumen.map(r=>[r[0], r[1]==null?'':String(r[1]), clp(r[2])]));
  sec('Indicadores (KPI)'); kv('Clientes a visitar hoy',K.aVisitar); kv('Clientes visitados fuera de ruta',K.fuera); kv('Clientes visitados con venta',K.conV); kv('Clientes visitados sin venta',K.sinV); kv('Monto total de ventas',clp(K.total)); kv('Efectividad (provisoria) · meta '+K.meta+'%',K.efect+'%'); kv('Hora de primera venta',K.primera); kv('Hora de última venta',K.ultima); kv('Tiempo promedio por cliente',K.prom+' min'); kv('Total motivos de no venta',K.totMot); kv('Total motivos de no pago',0);
  hay(70); y += 34; hl(M,M+210,y,'#1b2333',0.8); tx('Supervisor',M,y+13,{s:9,c:'#6b7589'}); hl(W-M-210,W-M,y,'#1b2333',0.8); tx('Gestor: '+(R.nombre||''),W-M-210,y+13,{s:9,c:'#6b7589'}); y += 22;
  /* detalle */
  nueva(); y = 44; tx('DETALLE DEL DÍA',M,y+8,{s:13,b:1,c:'#0f1b3d'}); y += 14;
  sec('Ventas'); if (!D.ventas.length) kv('Sin ventas hoy','');
  D.ventas.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(p=>{ const c = cli(p.clienteId); hay(34);
    rect(M,y,CW,17,'#f3f6fc'); tx(nroDoc(p)+' · '+cortar((c?c.nombre:'Cliente')+(c&&c.rut?' ('+c.rut+')':''),330,true,9),M+6,y+12,{s:9,b:1,c:'#0f1b3d'}); tx(clp(p.total)+' · '+(MEDIOS[p.pago]||p.pago)+(p.pagado?'':' · POR COBRAR '+clp(saldoPed(p))),W-M-6,y+12,{s:8.5,b:1,al:'r',c:p.pagado?'#1b2333':'#a15c00'}); y += 17;
    p.items.forEach(l=>{ hay(13); tx(l.cant+' '+(l.modo==='unidad'?'un':'disp')+'  '+cortar(l.desc,360,false,8.5),M+10,y+10,{s:8.5,c:'#4a5468'}); tx(clp(lineaSubtotal(l)),W-M-6,y+10,{s:8.5,al:'r',c:'#4a5468'}); y += 13; }); y += 4; });
  if (D.cobros.length){ sec('Cobros y abonos'); D.cobros.forEach(x=>kv((cli(x.p.clienteId)?.nombre||'')+' · '+nroDoc(x.p)+' · '+(MEDIOS[x.pago]||x.pago), clp(x.monto))); }
  if (D.movs.length){ sec('Movimientos de caja'); D.movs.forEach(m=>kv(((CAJA_TIPOS[m.tipo]||{}).t||m.tipo)+(m.cat||m.nota?' · '+[m.cat,m.nota].filter(Boolean).join(' / '):''), clp(m.monto))); }
  if ((D.traspasos||[]).length){ sec('Traspasos del día'); D.traspasos.forEach(t=>{ hay(44); rect(M,y,CW,17,'#f3f6fc'); tx(t.nro+' · '+((TR_EST[t.estado]||[])[1]||t.estado)+(t.ajuste?' · AJUSTE':''),M+6,y+12,{s:9,b:1,c:'#0f1b3d'}); y += 17; kv('Realiza', (t.origen.nombre||'-')+' (Ruta '+(t.origen.ruta||'-')+')'); kv('Recibe', (t.destino.nombre||'-')+' (Ruta '+(t.destino.ruta||'-')+')'); t.items.forEach(x=>{ hay(13); tx(x.uds+' un  '+cortar(x.desc,380,false,8.5),M+10,y+10,{s:8.5,c:'#4a5468'}); y += 13; }); y += 4; }); }
  sec('Stock'); kv('Unidades en el camión al cierre', D.unidadesStock.toLocaleString('es-CL'), true);
  if (D.sinVisita.length) kv('Clientes sin visitar', cortar(D.sinVisita.map(c=>c.nombre).join(', '),360,false,9.5));
  if (D.pendEnt.length) kv('Entregas pendientes', D.pendEnt.length);
  /* pie */
  pags.forEach((pg,i)=>{ P = pg; tx('Rumbo '+VERSION+' · '+R.codigo+' · página '+(i+1)+' de '+pags.length,W/2,H-18,{s:7.5,c:'#8a93a6',al:'c'}); });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  pags.forEach(pg=>{ const cont = pg.join('\n'), pn = objs.length+1; kids.push(pn+' 0 R');
    objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>'); objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  return pdf;
}
function adjuntoRespaldo(D, j){
  const u = D.u||{}, titulo = 'Respaldo '+(u.nombre||'')+(u.ruta?' Ruta '+u.ruta:'')+' '+hoy();
  try { return {pdf:pdfBase64(pdfCierre(D, j)), nombre:'respaldo_'+(u.ruta||'ruta')+'_'+hoy()+'.pdf'}; } catch(e){ return {}; }
}
/* 2.182: un correo solo cuenta como enviado si el script de Google responde «ok».
   - «clave incorrecta» u otra respuesta: queda en cola con el motivo.
   - No se pudo leer la respuesta aunque hay internet: queda «sin confirmar» y NO se reintenta solo (podría llegar repetido).
   - Nunca hay dos envíos a la vez. */
let _correoEnv = null;
function enviarCorreos(manual){ return _correoEnv || (_correoEnv = enviarCorreos_(manual===true).finally(()=>{ _correoEnv = null; })); }
async function enviarUno(c, m){
  const ab = new AbortController(), t = setTimeout(()=>ab.abort(), 45000);
  try {
    const r = await fetch(c.url, {method:'POST', signal:ab.signal, headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({id:m.id, clave:c.clave, para:m.para, asunto:m.asunto, cuerpo:m.cuerpo, html:m.html||'', pdf:m.pdf, nombre:m.nombre})});
    const x = (await r.text()).trim();
    if (r.ok && x==='ok') return 'ok';
    if (/clave incorrecta/i.test(x)) return 'La clave de Rumbo no es la misma que la del script de Google.';
    if (/quota|too many times|límite|demasiadas veces/i.test(x)) return 'Google alcanzó su límite de correos por hoy. Se reintentará mañana.';
    return 'El script de Google respondió con un error'+(r.ok?'':' ('+r.status+')')+'.';
  } catch(_){
    if (navigator.onLine===false) return 'sin-red';
    try { await conLimite(fetch(c.url, {mode:'no-cors', cache:'no-store'}).then(()=>1), 8000).then(x=>{ if (!x) throw 0; }); return 'dudoso'; } catch(_){ return 'sin-red'; }
  } finally { clearTimeout(t); }
}
async function enviarCorreos_(manual){
  const cola = DB.colaCorreo || []; if (!cola.length || !correoListo()) return 0;
  if (navigator.onLine===false){ DB.correoError = 'Sin internet.'; return 0; }
  const c = correoCfg(); let n = 0; DB.correoError = '';
  for (const m of cola.slice()){
    if (m.dudoso && !manual) continue;
    const r = await enviarUno(c, m);
    if (r==='ok'){ DB.colaCorreo = (DB.colaCorreo||[]).filter(x=>x.id!==m.id); (DB.correosEnviados ||= []).push({id:m.id, asunto:m.asunto, para:m.para, fecha:new Date().toISOString()}); DB.correosEnviados = DB.correosEnviados.slice(-30); n++; guardar(); continue; }
    m.intentos = (m.intentos||0)+1;
    if (r==='dudoso'){ m.dudoso = true; DB.correoError = 'No pudimos confirmar si el correo salió. Revisa tu bandeja antes de reenviarlo.'; continue; }
    DB.correoError = r==='sin-red' ? 'Sin internet.' : r; break;
  }
  guardar(); return n;
}
const correoMotivo = () => (DB.correoError||'Sin internet.')+' El correo quedó en cola.';
function encolarCorreoCierre(D, j){
  const c = correoCfg(); if (!c.para) return false;
  const u = D.u || {}, asunto = 'Cierre de jornada · '+(u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:'')+' · '+fechaDMA(hoy())+' · '+clp(D.total);
  (DB.colaCorreo ||= []).push(Object.assign({id:uid(), asunto, cuerpo:textoCorreoCierre(D, j), para:c.para, creado:new Date().toISOString()}, adjuntoRespaldo(D, j)));
  guardar(); return true;
}
function cardCorreo(){
  if (!esAdmin()) return '';
  const c = correoCfg(), cola = (DB.colaCorreo||[]).length, ult = (DB.correosEnviados||[]).slice(-1)[0];
  return `<section class="card" id="correo"><h2>Correo automático del cierre</h2>
    <p class="small muted">Al cerrar el día, el resumen (ventas, cobros, caja y visitas) se envía solo a estos correos, con el <b>respaldo del día en PDF adjunto</b> (detalle de cada venta, cobros y caja). Si no hay señal, queda en cola y sale cuando vuelva internet.</p>
    ${correoListo()?`<p class="small"><span class="pill ok">Activo</span> ${ult?'Último envío: '+esc(fechaHora(ult.fecha)):'Aún no se ha enviado ninguno.'}${cola?` · <b>${plural(cola,'correo')} en cola</b>`:''}</p>`:`<p class="small"><span class="pill warn">Sin activar</span> Completa los 3 pasos.</p>`}
    ${cola && DB.correoError?`<p class="nb-err small" role="alert">${esc(DB.correoError)}</p>`:''}${(DB.colaCorreo||[]).some(m=>m.dudoso)?'<button class="btn sm" type="button" data-a="correo-llego" style="align-self:flex-start">Sí me llegó: quitar de la cola</button>':''}
    <form id="f-correo" class="grid2" autocomplete="off">
      <div class="field" style="grid-column:1/-1"><label for="co-para">1. Enviar a (puedes poner varios, separados por coma)</label><input class="input" id="co-para" type="text" inputmode="email" value="${esc(c.para||'')}" placeholder="tucorreo@gmail.com, supervisor@empresa.cl"></div>
      <div class="field"><label for="co-centro">Centro (aparece en la rendición, ej. IR06)</label><input class="input" id="co-centro" type="text" maxlength="12" value="${esc((DB.empresa&&DB.empresa.centro)||'')}" placeholder="IR06"></div>
      <div class="field"><label for="co-meta">Meta de efectividad (%)</label><input class="input" id="co-meta" type="number" inputmode="numeric" min="1" max="100" value="${DB.metaEfectividad||70}"></div>
      <div class="field" style="grid-column:1/-1"><span class="lbl">2. Crea el script de envío en tu Gmail (una sola vez)</span>
        <ol class="small" style="margin:4px 0 0;padding-left:18px"><li>Entra a <b>script.google.com</b> con tu cuenta Gmail → <b>Nuevo proyecto</b>.</li><li>Borra lo que aparece, pega el código (botón de abajo) y guarda. <b>Si ya lo tenías: pega el código nuevo e implementa una «Nueva versión»</b> para que acepte el PDF.</li><li><b>Implementar → Nueva implementación →</b> tipo <b>Aplicación web</b>. Ejecutar como: <b>Yo</b>. Quién tiene acceso: <b>Cualquier usuario</b>. Toca Implementar y autoriza.</li><li>Copia la <b>URL de la aplicación web</b> (termina en /exec).</li></ol>
        <div class="row" style="margin-top:6px"><button class="btn sm" type="button" data-a="correo-codigo">Copiar código del script</button></div></div>
      <div class="field" style="grid-column:1/-1"><label for="co-url">3. URL de la aplicación web</label><input class="input" id="co-url" type="url" value="${esc(c.url||'')}" placeholder="https://script.google.com/macros/s/…/exec"></div>
      <div class="field" style="grid-column:1/-1"><label for="co-clave">Clave del script</label><input class="input" id="co-clave" value="${esc(c.clave||'')}" placeholder="Se crea sola al copiar el código" autocomplete="off" spellcheck="false"><span class="xs muted">Debe ser igual a la que está en el código del script. En los teléfonos de los otros vendedores, pon la misma URL y esta misma clave (no copies el código de nuevo).</span></div>
      <div class="row" style="grid-column:1/-1"><button class="btn primary" type="submit">Guardar</button>${correoListo()?'<button class="btn" type="button" data-a="correo-prueba">Enviar correo de prueba</button>':''}${correoListo()?'<button class="btn" type="button" data-a="correo-respaldo">Enviar respaldo PDF de hoy ahora</button>':''}${cola?'<button class="btn" type="button" data-a="correo-reintentar">Enviar cola ahora</button>':''}</div>
    </form>
    <p class="xs muted">Los correos salen desde tu Gmail (límite de Google: 100 al día).</p></section>`;
}
function confirmarCierre(){ return unaVez('cierre', confirmarCierre_); }
async function confirmarCierre_(){
  const j = jornadaAbierta(); if (!j) return;
  const cont = parsePrecio(cierreSt.efectivo);
  if (cierreSt.efectivo==='' || cont==null){ toast('Escribe el efectivo contado antes de cerrar (si no tienes efectivo, escribe 0).', 5000); const i = $('#cierre-efectivo'); i && i.focus(); return; }
  const btn = document.querySelector('[data-a="cierre-confirmar"]'); if (btn){ btn.disabled = true; btn.textContent = 'Cerrando…'; }
  const g = await conLimite(gps(), 8000);
  if (j.fin) return;
  const D = datosCierre();
  j.fin = new Date().toISOString(); j.gpsFin = g;
  j.cierre = {ventas:D.ventas.length, total:D.total, porMedio:D.porMedio, cobros:D.totCobros, esperado:D.cajaTot.saldo, contado:cont, diferencia:cont-D.cajaTot.saldo, visitados:D.visitados.length, clientesDia:D.deHoy.length, sinCompra:D.sinCompra.length, pendEntrega:D.pendEnt.length};
  if (cierreSt.rendir!==false && cont>0){ const mov = {id:uid(), fecha:new Date().toISOString(), vendedorId:DB.actual, tipo:'rendicion', monto:cont, numero:'', terminal:'', nota:'Rendición al cerrar la jornada'+(cont-D.cajaTot.saldo?' · diferencia '+clp(cont-D.cajaTot.saldo):''), cat:'', destinoId:'', fotoId:null}; DB.caja.push(mov); j.cierre.rendido = cont; }
  guardar();
  const enCola = encolarCorreoCierre(D, j);
  toast('Jornada cerrada.', 4000);
  /* el correo sale aparte: cerrar no espera a Google y el aviso solo dice «enviado» si Google lo confirmó */
  if (enCola && correoListo()) enviarCorreos().then(n=>{ toast(n ? 'Resumen del cierre enviado por correo.' : 'Jornada cerrada. '+correoMotivo(), 6000); if (['perfil','inicio'].includes(vistaActual())) render(); });
  cierreSt = {efectivo:'', rendir:true};
  try { nubeSt.pendiente = !!nubeSes(); nubeSubir('auto'); } catch(_){}
  if (!enMarco) await hacerRespaldo();
  location.hash = '#jornada'; render();
}

