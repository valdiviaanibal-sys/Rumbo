/* ================= 2.152 · Traspaso como imagen (detalle + QR) =================
   «Enviar por WhatsApp» ya no manda un texto largo con un enlace ilegible: arma un comprobante en imagen con el
   detalle completo (origen, destino, productos, totales) y el QR firmado para cargarlo con un toque.
   Quien recibe lo ve en el chat y, para cargarlo, escanea el QR o usa «Leer desde una imagen» en Códigos QR.
   Si el teléfono no puede compartir imágenes, cae al texto de siempre, ahora con el enlace comprimido (más corto). */
function trCorta(cx, s, max){ s = String(s||''); if (cx.measureText(s).width <= max) return s; while (s.length > 1 && cx.measureText(s+'…').width > max) s = s.slice(0,-1); return s+'…'; }
async function trImagen(t){
  const carga = await qrSobre('tr', trObjQR(t)), url = qrUrl(carga), conQR = url.length <= QR_MAX;
  const T = trTot(t), f = new Date(t.fecha), uds = t.items.reduce((a,x)=>a+x.uds,0);
  const fecha = String(f.getDate()).padStart(2,'0')+'-'+String(f.getMonth()+1).padStart(2,'0')+'-'+f.getFullYear()+' · '+String(f.getHours()).padStart(2,'0')+':'+String(f.getMinutes()).padStart(2,'0');
  const W = 1080, P = 56, FILA = 74, qrc = conQR ? qrCanvas(url, 820, 'L') : null;
  const H = 300 + 210 + 70 + t.items.length*FILA + 60 + 250 + (qrc ? qrc.height + 170 : 90) + 100;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
  const F = (w, s) => cx.font = w+' '+s+'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const caja = (x,y,w,h,r,col) => { cx.fillStyle = col; cx.beginPath(); cx.roundRect(x,y,w,h,r); cx.fill(); };
  cx.fillStyle = '#F4F7F6'; cx.fillRect(0,0,W,H);
  /* cabecera */
  const g = cx.createLinearGradient(0,0,W,300); g.addColorStop(0,'#0B4A39'); g.addColorStop(1,'#0F6B52'); cx.fillStyle = g; cx.fillRect(0,0,W,300);
  cx.fillStyle = 'rgba(255,255,255,.07)'; cx.beginPath(); cx.arc(W-80, 40, 230, 0, Math.PI*2); cx.fill();
  cx.fillStyle = '#F25C05'; cx.beginPath(); cx.arc(P+10, 74, 10, 0, Math.PI*2); cx.fill();
  cx.fillStyle = '#BFE6D6'; F('700',28); cx.fillText('TRASPASO DE STOCK'+(t.ajuste?' · AJUSTE':''), P+34, 84);
  cx.fillStyle = '#fff'; F('850',72); cx.fillText('N° '+t.nro, P, 172);
  cx.fillStyle = '#D6EDE4'; F('500',32); cx.fillText(fecha+'   ·   '+(t.motivo||'Reposición de stock'), P, 226);
  const est = t.estado==='recibido' ? ['Recibido','#14A37F'] : t.estado==='anulado' ? ['Anulado','#9AA6A1'] : t.estado==='rechazado' ? ['Rechazado','#9AA6A1'] : t.estado==='porautorizar' ? ['Por autorizar','#E0A100'] : ['Enviado','#F25C05'];
  F('800',28); const ew = cx.measureText(est[0]).width + 48; caja(W-P-ew, 52, ew, 54, 27, est[1]); cx.fillStyle = '#fff'; cx.fillText(est[0], W-P-ew+24, 89);
  /* origen → destino */
  let y = 330; const bw = (W-2*P-60)/2;
  [[t.origen,'ENTREGA',P],[t.destino,'RECIBE',P+bw+60]].forEach(([p,k,x])=>{ caja(x,y,bw,170,26,'#fff'); cx.fillStyle = '#5A6B65'; F('700',24); cx.fillText(k, x+28, y+46); cx.fillStyle = '#0E1A16'; F('800',38); cx.fillText(trCorta(cx, p.ruta||'—', bw-56), x+28, y+98); cx.fillStyle = '#5A6B65'; F('500',28); cx.fillText(trCorta(cx, p.nombre||'—', bw-56), x+28, y+142); });
  cx.fillStyle = '#F25C05'; cx.beginPath(); cx.arc(W/2, y+85, 30, 0, Math.PI*2); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 6; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(W/2-12, y+85); cx.lineTo(W/2+12, y+85); cx.moveTo(W/2+2, y+73); cx.lineTo(W/2+13, y+85); cx.lineTo(W/2+2, y+97); cx.stroke();
  /* productos */
  y += 210; caja(P, y, W-2*P, 70 + t.items.length*FILA + 20, 26, '#fff');
  cx.fillStyle = '#5A6B65'; F('700',24); cx.fillText('PRODUCTO', P+28, y+46); cx.textAlign = 'right'; cx.fillText('CANT.', W-P-250, y+46); cx.fillText('TOTAL', W-P-28, y+46); cx.textAlign = 'left';
  y += 70;
  t.items.forEach((x,i)=>{ if (i) { cx.fillStyle = '#E6EDEA'; cx.fillRect(P+28, y, W-2*P-56, 2); }
    cx.fillStyle = '#0E1A16'; F('700',30); cx.fillText(trCorta(cx, x.desc, W-2*P-420), P+28, y+38);
    cx.fillStyle = '#7A8A84'; F('500',22); cx.fillText('SKU '+x.sku+' · '+clp(trPrecio(x))+' c/u', P+28, y+64);
    cx.textAlign = 'right'; cx.fillStyle = '#0E1A16'; F('800',32); cx.fillText(x.uds.toLocaleString('es-CL'), W-P-250, y+48); F('700',30); cx.fillText(clp(trSub(x)), W-P-28, y+48); cx.textAlign = 'left'; y += FILA; });
  /* totales */
  y += 60; caja(P, y, W-2*P, 210, 26, '#0E1A16');
  cx.fillStyle = '#9FB3AC'; F('600',26); cx.fillText(plural(t.items.length,'producto')+' · '+uds.toLocaleString('es-CL')+' unidades', P+32, y+52);
  cx.fillText('Neto '+clp(T.neto)+'   ·   IVA 19% '+clp(T.iva), P+32, y+92);
  cx.fillStyle = '#FFB48A'; F('700',24); cx.fillText('TOTAL', P+34, y+136);
  cx.fillStyle = '#fff'; F('850',56); cx.fillText(clp(T.total), P+32, y+190);
  y += 250;
  /* QR */
  if (qrc){ caja(P, y, W-2*P, qrc.height+130, 26, '#fff'); cx.drawImage(qrc, (W-qrc.width)/2, y+24);
    cx.textAlign = 'center'; cx.fillStyle = '#0E1A16'; F('800',30); cx.fillText('Cárgalo con un toque en Rumbo', W/2, y+qrc.height+62);
    cx.fillStyle = '#5A6B65'; F('500',24); cx.fillText('Más → Códigos QR → Escanear QR o «Leer desde una imagen»', W/2, y+qrc.height+100); cx.textAlign = 'left'; y += qrc.height+170; }
  else { cx.fillStyle = '#5A6B65'; F('500',26); cx.fillText('Muchos productos para un QR: pide el enlace o usa «Pasar datos a otro teléfono».', P, y+40); y += 90; }
  const e = DB.empresa || {}; cx.fillStyle = '#8A9A94'; F('600',24); cx.fillText(trCorta(cx, [e.razon||'Rumbo', e.web].filter(Boolean).join(' · ').toUpperCase(), W-2*P), P, H-44);
  return {cv, url};
}
/* Texto de respaldo: el detalle de siempre, con el enlace comprimido (la mitad de largo o menos) */
async function trTextoCorto(t){
  const base = textoTraspaso(t).replace(/\n\n👉 \*Cargar con un toque:\*[^\n]*$/, '');
  if (t.estado==='porautorizar' || t.externo) return base;
  return base + '\n\n👉 *Cargar en Rumbo:* ' + qrUrl(await qrSobre('tr', trObjQR(t)));
}
async function trEnviarWa(t){
  try {
    const {cv} = await trImagen(t); const blob = await new Promise(r=>cv.toBlob(r,'image/png'));
    const f = new File([blob], 'traspaso_'+t.nro+'.png', {type:'image/png'});
    const r = await compartirSolo(f); if (r.ok){ toast('Comprobante enviado'); return; } if (r.abort) return;
  } catch(e){}
  const v = vend(t.destinoId), fono = v?.fono && esCelular(v.fono) ? fonoDig(v.fono) : '';
  const w = window.open('https://wa.me/'+fono+'?text='+encodeURIComponent(await trTextoCorto(t)), '_blank', 'noopener');
  if (!w) location.href = 'https://wa.me/'+fono+'?text='+encodeURIComponent(await trTextoCorto(t));
}
async function trVerImagen(t){ const {cv} = await trImagen(t); const blob = await new Promise(r=>cv.toBlob(r,'image/png')); return entregarArchivo(blob, 'traspaso_'+t.nro+'.png', {titulo:'El comprobante', soloPanel:true}); }
