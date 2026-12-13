/* ================= Estado de cuenta del cliente ================= */
function textoEstadoCta(c){
  const d = deudaInfo(c.id); if (!d) return '';
  const e = DB.empresa||{}, u = yo()||{}, h0 = new Date().setHours(0,0,0,0);
  const L = ['*ESTADO DE CUENTA*'+(e.razon?' · '+e.razon:''), c.nombre+(c.rut?' · RUT '+c.rut:''), 'Al '+fechaDMA(hoy()), ''];
  d.pend.forEach(p=>{ const v = venceDe(p), dias = Math.round((h0-v)/DIA_MS); L.push('• '+docEtiqueta(p)+' del '+fechaDMA(fechaLocal(p.fecha))+' · saldo *'+clp(saldoPed(p))+'*'+(dias>0?' · vencida hace '+plural(dias,'día'):' · vence el '+fechaDM(v))); });
  L.push('', '*Total por pagar: '+clp(d.total)+'*'+(d.vencido?' (vencido: '+clp(d.vencido)+')':''), '', 'Cualquier duda, quedo atento. '+(u.nombre||'')+(u.ruta?' · Ruta '+u.ruta:''));
  return L.join('\n');
}
function pdfEstadoCuenta(c){
  const d = deudaInfo(c.id) || {pend:[], total:0, vencido:0, n:0, nVenc:0};
  const W = 595, H = 842, M = 36, CW = W-2*M, u = yo() || {}, e = DB.empresa || {}, MAPA = {'−':'-','→':'->','…':'...','’':"'",'–':'-','—':'-','·':'-'};
  const enc = s => { let o=''; for (const ch of String(s)){ const m = MAPA[ch]; if (m!==undefined){ o+=m; continue; } const k = ch.charCodeAt(0); o += (k<32?' ':(k<256?ch:'?')); } return o; };
  const wid = (s,b,sz) => { let t=0; for (const ch of enc(s)){ const k = ch.normalize('NFD')[0].charCodeAt(0); t += (k>=32 && k<=126 ? HELV[b?'b':'r'][k-32] : 556); } return t/1000*sz; };
  const rgb = h => [1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  const esc2 = s => enc(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
  const pags = []; let P, y;
  const rect = (x,yt,w,h,col)=>P.push(rgb(col)+' rg '+x.toFixed(1)+' '+(H-yt-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f');
  const hl = (x1,x2,yt,col,wd)=>P.push(rgb(col)+' RG '+(wd||0.6)+' w '+x1.toFixed(1)+' '+(H-yt).toFixed(1)+' m '+x2.toFixed(1)+' '+(H-yt).toFixed(1)+' l S');
  const tx = (s,x,yb,o)=>{ o=o||{}; const sz=o.s||9.5, b=!!o.b; s = String(s); const w = wid(s,b,sz); const xx = o.al==='r'?x-w:(o.al==='c'?x-w/2:x); P.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+rgb(o.c||'#1b2333')+' rg '+xx.toFixed(1)+' '+(H-yb).toFixed(1)+' Td ('+esc2(s)+') Tj ET'); return w; };
  const cortar = (s,mx,b,sz)=>{ s=String(s); if (wid(s,b,sz)<=mx) return s; while (s.length>1 && wid(s+'...',b,sz)>mx) s=s.slice(0,-1); return s+'...'; };
  const COL = [[M+6,'Documento','l',0],[M+150,'Fecha','l',0],[M+215,'Vence','l',0],[M+335,'Atraso','r',0],[M+405,'Total','r',0],[M+460,'Abonos','r',0],[W-M-6,'Saldo','r',0]];
  const cab = ()=>{ rect(M,y,CW,20,'#0f1b3d'); COL.forEach(([x,t,al])=>tx(t,x,y+13.5,{s:8.5,b:1,c:'#ffffff',al})); y += 24; };
  const nueva = ()=>{ P = []; pags.push(P); if (pags.length>1){ rect(0,0,W,26,'#0f1b3d'); tx('ESTADO DE CUENTA - '+c.nombre,M,17,{s:8.5,b:1,c:'#ffffff'}); y = 40; cab(); } };
  nueva(); rect(0,0,W,96,'#0f1b3d');
  tx('ESTADO DE CUENTA',M,30,{s:8,b:1,c:'#9db2ff'}); tx(cortar(c.nombre,CW,true,19),M,54,{s:19,b:1,c:'#ffffff'});
  tx([c.rut?'RUT '+c.rut:'', c.codigo?'Cod. '+c.codigo:'', c.dir||'', textoCond(c)].filter(Boolean).join('  -  '),M,72,{s:9.5,c:'#b7c3e6'});
  tx((e.razon?e.razon+'  -  ':'')+'Al '+new Date().toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'}),M,88,{s:8.5,c:'#8fa2d8'});
  y = 112;
  const box = (x,w,t,v,col)=>{ rect(x,y,w,46,'#f3f6fc'); tx(t,x+10,y+16,{s:8,b:1,c:'#6b7589'}); tx(v,x+10,y+36,{s:15,b:1,c:col||'#0f1b3d'}); };
  const bw = (CW-16)/3; box(M,bw,'TOTAL POR PAGAR',clp(d.total)); box(M+bw+8,bw,'VENCIDO',clp(d.vencido),d.vencido?'#b42318':'#0f1b3d'); box(M+2*(bw+8),bw,'DOCUMENTOS',String(d.n));
  y += 62; cab();
  const h0 = new Date().setHours(0,0,0,0);
  d.pend.forEach((p,i)=>{ if (y+18 > H-90){ nueva(); }
    const v = venceDe(p), dias = Math.round((h0-v)/DIA_MS);
    if (i%2) rect(M,y,CW,18,'#f7f9fc'); y += 12.5;
    tx(cortar(docEtiqueta(p)+(p.anterior?' (anterior)':''),136,false,9),COL[0][0],y,{s:9}); tx(fechaDMA(fechaLocal(p.fecha)),COL[1][0],y,{s:9}); tx(new Date(v).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-'),COL[2][0],y,{s:9});
    tx(dias>0?plural(dias,'día'):'-',COL[3][0],y,{s:9,al:'r',b:dias>0,c:dias>0?'#b42318':'#1b2333'}); tx(clp(p.total),COL[4][0],y,{s:9,al:'r'}); tx(abonado(p)+devuelto(p)?clp(abonado(p)+devuelto(p)):'-',COL[5][0],y,{s:9,al:'r'}); tx(clp(saldoPed(p)),COL[6][0],y,{s:9,b:1,al:'r'});
    y += 5.5; });
  y += 4; hl(M,W-M,y,'#1b2333',0.8); tx('TOTAL POR PAGAR',M+6,y+16,{s:10,b:1}); tx(clp(d.total),W-M-6,y+16,{s:12,b:1,al:'r'}); y += 38;
  tx('Abonos incluye pagos parciales y devoluciones registradas. Si ya pagaste algún documento, avísale a tu vendedor para actualizarlo.',M,y,{s:8,c:'#6b7589'}); y += 12;
  if (u.nombre) tx('Vendedor: '+u.nombre+(u.ruta?'  -  Ruta '+u.ruta:'')+(u.fono?'  -  '+u.fono:''),M,y,{s:8.5,c:'#4a5468'});
  pags.forEach((pg,i)=>{ P = pg; tx('Rumbo '+VERSION+'  -  Estado de cuenta '+c.nombre+'  -  pagina '+(i+1)+' de '+pags.length,W/2,H-18,{s:7.5,c:'#8a93a6',al:'c'}); });
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
  pags.forEach(pg=>{ const cont = pg.join('\n'), pn = objs.length+1; kids.push(pn+' 0 R'); objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Contents '+(pn+1)+' 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>'); objs.push('<< /Length '+cont.length+' >>\nstream\n'+cont+'\nendstream'); });
  objs[1] = '<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pags.length+' >>';
  let pdf = '%PDF-1.4\n'; const off = []; objs.forEach((o,i)=>{ off.push(pdf.length); pdf += (i+1)+' 0 obj\n'+o+'\nendobj\n'; });
  const xr = pdf.length; pdf += 'xref\n0 '+(objs.length+1)+'\n0000000000 65535 f \n'+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(objs.length+1)+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF';
  return pdf;
}
async function compartirEstadoCta(c){
  if (!deudaInfo(c.id)){ toast('Este cliente no tiene deudas pendientes.'); return; }
  const pdf = pdfEstadoCuenta(c), nombre = 'estado_cuenta_'+String(c.nombre).replace(/[^\w]+/g,'_').slice(0,40)+'_'+hoy()+'.pdf';
  await entregarArchivo(pdfBlob(pdf), nombre, {titulo:'El estado de cuenta'});
}

