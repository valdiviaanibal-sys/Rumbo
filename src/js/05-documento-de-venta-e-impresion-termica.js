/* ================= Documento de venta e impresión térmica ================= */
const nroDoc = p => (vend(p.vendedorId)?.ruta || 'R') + '-' + String(p.nro||0).padStart(6,'0');
const sinTildes = t => String(t??'').normalize('NFD').replace(/[̀-ͯ]/g,'');
function partir(t, ancho){ const out=[]; String(t).split('\n').forEach(par=>{ let l=''; par.split(' ').forEach(w=>{ while (w.length>ancho){ if (l){ out.push(l); l=''; } out.push(w.slice(0,ancho)); w=w.slice(ancho); } if ((l+(l?' ':'')+w).length>ancho){ out.push(l); l=w; } else l += (l?' ':'')+w; }); out.push(l); }); return out; }
const dos = (a, b, ancho) => { a = String(a); b = String(b); const sp = ancho - a.length - b.length; return sp>=1 ? a+' '.repeat(sp)+b : partir(a,ancho).concat([' '.repeat(Math.max(0,ancho-b.length))+b]).join('\n'); };
// Arma el comprobante como líneas de texto con estilo; lo usan la vista previa, ESC/POS y CPCL
function ticket(p){
  const W = DB.impresora.ancho===58 ? 32 : 48, e = DB.empresa, c = cli(p.clienteId) || {}, v = vend(p.vendedorId) || {};
  const L = []; const add = (t, o={}) => partir(t, o.grande ? Math.floor(W/2) : W).forEach(x=>L.push(Object.assign({t:x}, o)));
  const raya = ch => L.push({t:ch.repeat(W)});
  add(e.razon || 'NOMBRE DE LA EMPRESA', {centro:true, negrita:true});
  if (e.rut) add('RUT '+e.rut, {centro:true});
  if (e.giro) add(e.giro, {centro:true});
  if (e.dir) add(e.dir+(e.comuna?', '+e.comuna:''), {centro:true});
  if (e.fono) add('Fono '+e.fono, {centro:true});
  raya('=');
  add(dteOficial(p) ? (p.doc==='boleta'?'BOLETA':'FACTURA')+' ELECTRONICA' : p.doc==='pendiente' ? 'NOTA DE VENTA' : 'COMPROBANTE DE VENTA', {centro:true, negrita:true});
  add('N° '+(dteOficial(p) ? p.dte.folio : nroDoc(p)), {centro:true, negrita:true, grande:true});
  if (p.doc==='pendiente') add('PENDIENTE DE FACTURAR', {centro:true, negrita:true});
  else if (p.dte?.manual) add((p.doc==='boleta'?'Boleta':'Factura')+' electronica N° '+p.dte.folio, {centro:true, negrita:true});
  raya('=');
  add('Fecha: '+new Date(p.fecha).toLocaleString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}));
  add('Vendedor: '+(v.nombre||'')+' · Ruta '+(v.ruta||''));
  raya('-');
  add('Cliente: '+(c.nombre||'—'), {negrita:true});
  add('Código: '+(c.codigo||'—'));
  add('RUT: '+(c.rut||'—'));
  add('Dirección: '+([c.dir,c.comuna].filter(Boolean).join(', ')||'—'));
  add('Teléfono: '+(c.fono||'—'));
  if (c.giro) add('Giro: '+c.giro);
  add('Condición: '+(Number(c.credito) ? 'Crédito '+c.credito+' días' : 'Contado'));
  raya('-');
  p.items.forEach(l=>{
    add((l.sku?'SKU '+l.sku+' · ':'')+l.desc);
    if (l.promo) L.push({t:'  Promo: lleva '+l.promo.n+', paga '+l.promo.m});
    if (l.volumen) L.push({t:'  Precio por volumen'});
    if (!p.anterior && pteU(p,l.sku)) L.push({t:'  ** ENTREGADO '+(pteDe(p,l.sku).total-pteU(p,l.sku))+' DE '+pteDe(p,l.sku).total+' · FALTAN '+pteU(p,l.sku)+' UN **'});
    else if (!p.anterior && lineaPend(p,l) && nPendLineas(p)<p.items.length) L.push({t:'  ** PENDIENTE DE ENTREGA **'});
    { const xi = preciosLinea(l); L.push({t: dos('  '+l.cant+' '+(l.modo==='display'?envAb(envDe(prod(l.sku)),l.cant)+' x'+(xi?xi.disp:l.disp):'un')+' x '+clp(l.modo==='display'?(xi?xi.pDisp:l.disp*l.precio):l.precio), clp(lineaSubtotal(l)), W)}); }
    { const x = preciosLinea(l); if (x){ add('  '+(x.env.charAt(0).toUpperCase()+x.env.slice(1))+' x'+x.disp+': '+clp(x.pDisp)); add('  Valor unitario: '+clpU(x.pUnit)+' c/u'+(x.inferido?' (segun nombre)':'')); } }
    if (l.precioLista>l.precio) add('  Oferta -'+pctTxt(pctDesc(l.precioLista,l.precio))+' (antes '+clp(l.modo==='display'?l.disp*l.precioLista:l.precioLista)+')');
  });
  raya('-');
  L.push({t:dos('Neto', clp(p.neto), W)}); L.push({t:dos('IVA 19%', clp(p.iva), W)});
  L.push({t:dos('TOTAL', clp(p.total), Math.floor(W/2)), negrita:true, grande:true});
  raya('-');
  const m = p.cobro?.pago || p.pago, info = p.cobro || p.pagoInfo || {};
  add('DETALLE DE PAGOS', {centro:true, negrita:true});
  L.push({t:dos(sinTildes(MEDIOS[m]||m).toUpperCase()+' $:', clp(p.total).replace('$',''), W)});
  if (info.numero) add('  N° operación: '+info.numero);
  if (txtPagador(info)) add('  Transfiere: '+sinTildes(txtPagador(info)));
  if (m==='efectivo' && info.recibido) { L.push({t:dos('  Recibido $:', clp(info.recibido).replace('$',''), W)}); L.push({t:dos('  Vuelto $:', clp(info.recibido-p.total).replace('$',''), W)}); }
  if (!p.pagado && !p.abonos?.length) L.push({t:dos('SALDO PENDIENTE $:', clp(saldoPed(p)).replace('$',''), W), negrita:true});
  if (p.abonos?.length){ p.abonos.forEach(a=>add('Abono '+fechaDM(a.fecha)+': '+clp(a.monto)+' '+(MEDIOS[a.pago]||a.pago))); add(p.pagado?'Pedido pagado completo':'SALDO PENDIENTE: '+clp(saldoPed(p)), {negrita:true}); }
  { const en = entregaDe(p); if (!p.anterior){ if (en.estado==='pendiente'){ add(nPendLineas(p)<p.items.length ? 'ENTREGA: PARCIAL (faltan '+nPendLineas(p)+' de '+p.items.length+' productos)' : 'ENTREGA: PENDIENTE', {negrita:true}); if (en.prometida) add('Fecha comprometida: '+fechaDMA(en.prometida)); } else add('Entrega: ENTREGADO '+fechaHoraCorta(en.fecha||p.fecha)); } }
  L.push({t:''});
  if (dteOficial(p)) add('Timbre Electrónico SII · Verifique documento: www.sii.cl', {centro:true});
  else if (p.doc==='pendiente') add('Nota de venta sin valor tributario. La factura o boleta se emitira por el sistema de facturacion.', {centro:true});
  else add('Documento sin valor tributario. La factura electrónica se emite por el sistema de facturación.', {centro:true});
  add('Gracias por su compra', {centro:true});
  if (DB.impresora.acuse !== false){
    // Acuse de recibo (Ley 19.983): espacio para que el cliente firme la recepción de la mercadería
    L.push({t:''}); raya('-');
    add('Acuse de recibo:', {centro:true, negrita:true});
    const lin = (et) => { L.push({t:''}); L.push({t:dos(' '+et, '_'.repeat(Math.max(10, W-et.length-3))+' ', W)}); };
    ['Nombre:', 'RUN:', 'Fecha:', 'Recinto:', 'Firma:'].forEach(lin);
    L.push({t:''});
    add('El acuse de recibo que se declara en este acto, de acuerdo a lo dispuesto en la letra b) del Art. 4°, y la letra c) del Art. 5° de la Ley 19.983, acredita que la entrega de mercaderías o servicio(s) prestado(s) ha(n) sido recibido(s).', {centro:true});
    raya('-');
  }
  return {W, L};
}
const textoTicket = p => { const {W,L} = ticket(p); return L.map(x=>{ const t = x.t; if (!x.centro) return t; const w = x.grande ? Math.floor(W/2) : W; const pad = Math.max(0, Math.floor((w-t.length)/2)); return ' '.repeat(x.grande?pad*2:pad)+t; }).join('\n'); };
// Mensaje para WhatsApp: formato de documento comercial, sin columnas (WhatsApp usa letra proporcional), con *negritas* y _cursivas_ de WhatsApp
/* Mensaje al cliente (WhatsApp) con formato de guía de despacho */
const nroGuia = p => { const f = new Date(p.fecha); return 'GD-'+f.getFullYear()+String(f.getMonth()+1).padStart(2,'0')+String(f.getDate()).padStart(2,'0')+'-'+String(p.nro||0).padStart(4,'0'); };
/* 2.170: comprobante por WhatsApp con formato profesional: documento, entregado y pendiente por separado,
   totales alineados (bloque monoespaciado), estado del pago y firma de la empresa y del vendedor. */
function textoWhatsApp(p){
  const e = DB.empresa || {}, c = cli(p.clienteId) || {}, v = vend(p.vendedorId) || {};
  const f = new Date(p.fecha), dia = f.toLocaleDateString('es-CL',{weekday:'long'});
  const fecha = dia.charAt(0).toUpperCase()+dia.slice(1)+' '+String(f.getDate()).padStart(2,'0')+'-'+String(f.getMonth()+1).padStart(2,'0')+'-'+f.getFullYear()+' · '+String(f.getHours()).padStart(2,'0')+':'+String(f.getMinutes()).padStart(2,'0');
  const esDte = !!p.dte?.folio, LINEA = '━━━━━━━━━━━━━━━━━━━━';
  const doc = esDte ? (p.doc==='boleta'?'BOLETA':'FACTURA')+' ELECTRÓNICA N° '+p.dte.folio : p.doc==='pendiente' ? 'NOTA DE VENTA N° '+nroDoc(p) : 'GUÍA DE DESPACHO N° '+nroGuia(p);
  const saludo = c.contacto ? c.contacto.split(' ')[0] : (c.nombre||'');
  const en = !p.anterior ? entregaDe(p) : {estado:'entregado'};
  const L = [];
  if (e.razon) L.push('*'+String(e.razon).toUpperCase()+'*'+(e.giro?'\n_'+e.giro+'_':''), '');
  L.push((p.anulado?'❌ *ANULADO* · ':'')+'📄 *'+doc+'*', fecha+(v.ruta?' · Ruta '+v.ruta:''), '');
  L.push('*Cliente:* '+(c.nombre||'—'));
  if (c.rut) L.push('*RUT:* '+c.rut);
  const dir = [c.dir, c.comuna].filter(Boolean).join(', '); if (dir) L.push('*Dirección:* '+dir);
  L.push('', p.anulado ? 'Hola '+saludo+', te informamos que este documento fue *anulado*.' : 'Hola '+saludo+', gracias por tu compra. Este es el detalle'+(en.estado==='pendiente'?' de tu pedido:':' de lo que recibiste:'));
  const linea = (l, i, nota) => {
    const un = unidadesItem(l.cant,l.modo,l.disp), xp = preciosLinea(l);
    const cant = xp ? l.cant+' '+envNom(l,l.cant)+' x'+xp.disp+' · '+clp(xp.pDisp)+' c/'+envNom(l,1)+' ('+clpU(xp.pUnit)+' c/u)' : un.toLocaleString('es-CL')+' un × '+clp(l.precio);
    return [(i+1)+'. *'+l.desc+'*', '    '+cant+(l.promo?' · promo lleva '+l.promo.n+' paga '+l.promo.m:''), '    Subtotal: *'+clp(lineaSubtotal(l))+'*'+(nota?'  _'+nota+'_':'')];
  };
  const va = [], otro = [];
  p.items.forEach(l=>{ const un = unidadesItem(l.cant,l.modo,l.disp), pe = p.anterior||p.anulado ? 0 : udsPendLinea(p,l); if (pe<=0) va.push([l]); else if (pe>=un) otro.push([l]); else { va.push([l,'entregado '+(un-pe).toLocaleString('es-CL')+' de '+un.toLocaleString('es-CL')+' un']); otro.push([l,'faltan '+pe.toLocaleString('es-CL')+' un']); } });
  const uds = ls => ls.reduce((a,[l])=>a+unidadesItem(l.cant,l.modo,l.disp),0).toLocaleString('es-CL');
  let n = 0;
  if (va.length){ L.push('', (p.anulado?'*PRODUCTOS*':'✅ *ENTREGADO*')+' · '+plural(va.length,'producto')+' · '+uds(va)+' un'); va.forEach(([l,nt])=>L.push(...linea(l, n++, nt))); }
  if (otro.length){ const cuando = en.prometida ? 'el '+new Date(en.prometida+'T12:00:00').toLocaleDateString('es-CL',{weekday:'long', day:'2-digit', month:'2-digit'}) : 'en la próxima visita';
    L.push('', '⏳ *POR ENTREGAR* · '+plural(otro.length,'producto')+' · te lo llevamos '+cuando); otro.forEach(([l,nt])=>L.push(...linea(l, n++, nt))); }
  const neto = Number.isFinite(p.neto) ? p.neto : Math.round(p.total/1.19), iva = Number.isFinite(p.iva) ? p.iva : p.total-neto;
  const fila = (k, x) => k.padEnd(10,' ')+clp(x).padStart(14,' ');
  L.push('', LINEA, '```'+[fila('Neto', neto), fila('IVA 19%', iva)].join('\n')+'```', '*'+(!p.anulado&&saldoPed(p)>0?'Total a pagar':'Total')+': '+clp(p.total)+'*', LINEA);
  if (!p.anulado){
    const sal = saldoPed(p), medio = MEDIOS[p.pago] || p.pago || '';
    if (p.pago==='credito') L.push('💳 *Pago:* Crédito'+(c.credito?' '+c.credito+' días':'')+' · vence el '+fechaDMA(fechaLocal(new Date(venceDe(p))))+(sal>0?' · saldo *'+clp(sal)+'*':' · ✅ *pagado*'));
    else L.push('💳 *Pago:* '+medio+(sal>0?' · saldo pendiente *'+clp(sal)+'*':' · ✅ *pagado*'));
    if (p.doc==='pendiente') L.push('🧾 La factura o boleta electrónica te llega aparte; esta nota de venta es tu respaldo.');
  }
  L.push('', '¿Algo no calza? Responde este mensaje y lo solucionamos.', '');
  const firma = [v.nombre, v.ruta?'Ruta '+v.ruta:'', v.fono||''].filter(Boolean).join(' · ');
  if (firma) L.push('— '+firma);
  const pie = [e.razon?'':'', e.web, e.fono && e.fono!==v.fono ? '☎ '+e.fono : ''].filter(Boolean).join(' · ');
  if (pie) L.push('_'+pie+'_');
  return L.join('\n');
}
// Comprobante de un abono (WhatsApp)
function textoAbono(p, a){
  const e = DB.empresa, c = cli(p.clienteId) || {}, v = vend(a.vendedorId) || vend(p.vendedorId) || {};
  const fm = d => new Date(d).toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'})+' · '+new Date(d).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
  const i = p.abonos.findIndex(x=>x.id===a.id), previos = p.abonos.slice(0,i+1).reduce((t,x)=>t+x.monto,0), saldo = Math.max(0, p.total-previos);
  const L = [];
  if (e.razon) L.push('*'+e.razon.toUpperCase()+'*');
  if (e.rut) L.push('RUT '+e.rut);
  if (L.length) L.push('');
  L.push('*COMPROBANTE DE ABONO*', 'Fecha: '+fm(a.fecha), '──────────────', '*DATOS DEL CLIENTE*', 'Cliente: '+(c.nombre||'—'));
  if (c.rut) L.push('RUT: '+c.rut);
  if (c.codigo) L.push('Código: '+c.codigo);
  L.push('──────────────', '*PEDIDO*', docEtiqueta(p)+' del '+fm(p.fecha).split(' · ')[0], 'Total del pedido: '+clp(p.total));
  L.push('──────────────', '*ABONO*', 'Monto abonado: *'+clp(a.monto)+'*', 'Forma de pago: '+(MEDIOS[a.pago]||a.pago)+(a.numero?' · N° '+a.numero:''), ...(txtPagador(a)?['Transfiere: '+txtPagador(a)]:[]), 'Total abonado a la fecha: '+clp(previos), saldo>0 ? '*Saldo pendiente: '+clp(saldo)+'*' : '✅ *Pedido pagado completo*', '', 'Gracias por su pago.');
  if (v.nombre) L.push('Recibido por *'+v.nombre+'*'+(v.fono?' · '+v.fono:''));
  return L.join('\n');
}
const esCelular = f => /^569\d{8}$/.test(fonoDig(f));
const urlWhatsApp = p => { const c = cli(p.clienteId) || {}; return 'https://wa.me/'+(c.fono&&esCelular(c.fono)?fonoDig(c.fono):'')+'?text='+encodeURIComponent(textoWhatsApp(p)); };
// Codificación ESC/POS en página 850 (tildes y ñ)
const CP850 = {'á':0xa0,'é':0x82,'í':0xa1,'ó':0xa2,'ú':0xa3,'ñ':0xa4,'Ñ':0xa5,'ü':0x81,'Ü':0x9a,'Á':0xb5,'É':0x90,'Í':0xd6,'Ó':0xe0,'Ú':0xe9,'°':0xf8,'¿':0xa8,'¡':0xad,'·':0xfa};
/* Texto para la impresora: SOLO ASCII. Varias térmicas (3nStar incluida) vienen en modo chino: cualquier byte
   mayor a 127 (°, ·, ñ, tildes) lo toman como medio carácter chino y se come la letra siguiente ("N°C89" salía "N黄C89").
   Por eso se reemplazan: ° -> o, · -> -, ñ -> n, tildes fuera, etc. */
const IMP_ASCII = {'°':'o','º':'o','ª':'a','·':'-','•':'*','»':'>>','«':'<<','—':'-','–':'-','−':'-','…':'...','’':"'",'‘':"'",'“':'"','”':'"','¿':'','¡':'','×':'x','✓':'v','✔':'v','→':'->','€':'EUR','ñ':'n','Ñ':'N','ü':'u','Ü':'U','\u00a0':' '};
const textoImp = t => { let o = ''; for (const ch of String(t??'')){ const c = ch.charCodeAt(0); if (c<128){ o += ch; continue; } if (IMP_ASCII[ch]!=null){ o += IMP_ASCII[ch]; continue; } const s = sinTildes(ch); o += s && s.charCodeAt(0)<128 ? s : '?'; } return o; };
function bytesTexto(t){ const s = textoImp(t), out = []; for (let i=0;i<s.length;i++) out.push(s.charCodeAt(i)&0x7f); return out; }
function escpos(p, copias=1, tk=null){
  const {L} = tk || ticket(p); const b = [];
  for (let k=0;k<copias;k++){
    b.push(0x1b,0x40, 0x1c,0x2e, 0x1b,0x74,0x00);   // iniciar, salir del modo chino (FS .), tabla de caracteres básica
    L.forEach(x=>{ b.push(0x1b,0x61, x.centro?1:0, 0x1b,0x45, x.negrita?1:0, 0x1d,0x21, x.grande?0x11:0x00); b.push(...bytesTexto(x.t), 0x0a); });
    b.push(0x1b,0x45,0, 0x1d,0x21,0, 0x1b,0x64,4, 0x1d,0x56,0x42,0x00);
  }
  return new Uint8Array(b);
}
function cpcl(p, tk=null){
  const {W,L} = tk || ticket(p); const dots = DB.impresora.ancho===58 ? 384 : 576; const lh = 30;
  let y = 10, cuerpo = '';
  L.forEach(x=>{ cuerpo += (x.centro?'CENTER\r\n':'LEFT\r\n') + (x.negrita?'SETBOLD 1\r\n':'SETBOLD 0\r\n') + (x.grande?'SETMAG 2 2\r\n':'SETMAG 1 1\r\n') + 'TEXT 7 0 0 '+y+' '+sinTildes(x.t)+'\r\n'; y += x.grande ? lh*2 : lh; });
  const txt = '! 0 200 200 '+(y+40)+' 1\r\nPAGE-WIDTH '+dots+'\r\n' + cuerpo + 'SETMAG 1 1\r\nPRINT\r\n';
  return new Uint8Array(bytesTexto(txt));
}
const datosImpresion = (p, tk=null) => DB.impresora.protocolo==='cpcl' ? cpcl(p, tk) : escpos(p, 1, tk);
// Web Bluetooth (Chrome en Android y computador). Servicios usados por impresoras térmicas comunes.
const BLE_SERVICIOS = ['000018f0-0000-1000-8000-00805f9b34fb','e7810a71-73ae-499d-8c15-faa9aef0c3f2','49535343-fe7d-4ae5-8fa9-9fafd205e455','0000ff00-0000-1000-8000-00805f9b34fb','0000ffe0-0000-1000-8000-00805f9b34fb','0000fee7-0000-1000-8000-00805f9b34fb','38eb4a80-c570-11e3-9507-0002a5d5c51b','0000fff0-0000-1000-8000-00805f9b34fb','0000ffe5-0000-1000-8000-00805f9b34fb','0000ffb0-0000-1000-8000-00805f9b34fb','0000ffc0-0000-1000-8000-00805f9b34fb','0000ae30-0000-1000-8000-00805f9b34fb','0000a002-0000-1000-8000-00805f9b34fb','0000ff10-0000-1000-8000-00805f9b34fb','6e400001-b5a3-f393-e0a9-e50e24dcca9e','bef8d6c9-9c21-4c9e-b632-bd58c1009f9f','00001101-0000-1000-8000-00805f9b34fb','0000ffd0-0000-1000-8000-00805f9b34fb'];
let BLE = {dev:null, car:null};
let impEstado = '';   // último resultado de impresión, visible en la pantalla
const bleDisponible = () => { try { return !!(navigator.bluetooth && window.isSecureContext && !enMarco); } catch(e){ return false; } };
const esperar = ms => new Promise(r=>setTimeout(r,ms));
async function bleCaracteristica(dev){
  let srv, ultimo;
  for (let i=0;i<3 && !srv;i++){ try { srv = await dev.gatt.connect(); } catch(e){ ultimo = e; await esperar(400); } }
  if (!srv) throw new Error('No se pudo conectar con la impresora ('+(ultimo?.message||'sin respuesta')+'). Enciéndela, acércala y reintenta.');
  let servicios = []; try { servicios = await srv.getPrimaryServices(); } catch(e){}
  let mejor = null;
  for (const sv of servicios){
    let cars = []; try { cars = await sv.getCharacteristics(); } catch(e){}
    for (const c of cars){
      if (c.properties.writeWithoutResponse || c.properties.write){
        // se prefiere el canal que acepta escritura sin respuesta (el más común en impresoras térmicas)
        if (!mejor || (c.properties.writeWithoutResponse && !mejor.properties.writeWithoutResponse)) mejor = c;
      }
    }
  }
  if (mejor) return mejor;
  try { dev.gatt.disconnect(); } catch(e){}
  throw new Error(servicios.length ? 'La impresora no ofrece un canal de escritura compatible. Usa «Imprimir con RawBT» o «Imprimir desde el teléfono».' : 'Esta impresora no es Bluetooth de bajo consumo (BLE) o usa un servicio desconocido. Usa «Imprimir con RawBT» o «Imprimir desde el teléfono».');
}
async function conectarImpresora(){
  if (!bleDisponible()) throw new Error(enMarco ? 'Dentro de Claude no se puede usar Bluetooth. Abre la app publicada en https con Chrome en Android.' : 'Este navegador no permite Bluetooth directo (necesita https y Chrome). Usa «Imprimir con RawBT» o «Imprimir desde el teléfono».');
  /* 2.166: se usa la lista abierta en el mismo toque (ver 05b); si no hay, se pide aquí */
  const sel = (bleSel && Date.now()-bleSelT < 60000) ? bleSel : navigator.bluetooth.requestDevice({acceptAllDevices:true, optionalServices:BLE_SERVICIOS}); bleSel = null;
  const dev = await sel;
  dev.addEventListener('gattserverdisconnected', ()=>{ BLE.car = null; });
  BLE = {dev, car: null};
  BLE.car = await bleCaracteristica(dev);
  DB.impresora.nombre = dev.name || 'Impresora'; guardar();
  return DB.impresora.nombre;
}
async function enviarBytes(bytes, op){
  if (!BLE.dev && !bleSel && op && op.auto) await impReconectar();
  if (!BLE.dev) await conectarImpresora();
  if (!BLE.car || !BLE.dev.gatt.connected) BLE.car = await bleCaracteristica(BLE.dev);
  const c = BLE.car, sinResp = !!c.properties.writeWithoutResponse;
  // Sin respuesta: bloques de 20 bytes (cabe en la MTU por defecto; bloques mayores se pierden en silencio). Con respuesta: el sistema fragmenta.
  const tam = sinResp ? 20 : 100, pausa = sinResp ? 20 : 5;
  for (let i=0;i<bytes.length;i+=tam){
    const parte = bytes.slice(i, i+tam);
    if (sinResp) await c.writeValueWithoutResponse(parte); else await c.writeValue(parte);
    await esperar(pausa);
  }
  await esperar(150);
}
const b64 = u8 => { let s=''; u8.forEach(x=>s+=String.fromCharCode(x)); return btoa(s); };
const urlRawBT = p => { const d = b64(datosImpresion(p)); return /Android/i.test(navigator.userAgent) ? 'intent:base64,'+d+'#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;' : 'rawbt:base64,'+d; };

