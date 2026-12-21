/* ================= Stock del camión: físico disponible vs en tránsito =================
   Modelo (todo en UNIDADES, por vendedor/camión):
     DB.stock[vendedorId][sku] = { fisico, transito }
       fisico   = stock_fisico_disponible: lo que está en el camión y se puede vender
       transito = stock_en_transito: pedido a la central, «En tránsito para entrega», NO se puede vender
     DB.movStock = [{ id, fecha, vendedorId, sku, tipo, fisico:Δ, transito:Δ, ref, nota }]
       tipo: 'pedido-central' (+transito) · 'recepcion' (−transito, +fisico) · 'venta' (−fisico) · 'ajuste' (conteo físico del admin) · 'carga' (Excel)
   Regla: la venta valida SOLO contra fisico. Lo en tránsito pasa a fisico únicamente con «Confirmar recepción». */
const stockEstricto = () => DB.stockEstricto!==false;
function stk(vid, sku){ const v = DB.stock[vid] || (DB.stock[vid]={}); return v[sku] || (v[sku]={fisico:0,transito:0}); }
const stkVer = (vid, sku) => (DB.stock[vid]||{})[sku] || {fisico:0,transito:0};
function movStock(vid, sku, tipo, dF, dT, ref, nota){
  const s = stk(vid, sku); s.fisico += dF; s.transito = Math.max(0, s.transito + dT);
  DB.movStock.push({id:uid(), fecha:new Date().toISOString(), vendedorId:vid, sku, tipo, fisico:dF, transito:dT, ref:ref||'', nota:nota||''});
}
const unidadesItem = (cant, modo, disp) => modo==='display' ? cant*(disp||1) : cant;
/* Envase: papas y encurtidos se manejan por «caja»; el resto por «display». Se puede fijar por producto (p.env). */
const ENV_CAJA = /papa|encurtid/i;
function envDe(p){ if (!p) return 'display'; const e = String(p.env||'').trim(); return e==='caja'||e==='display'||e==='tira' ? e : (ENV_CAJA.test(famDe(p)+' '+(p.cat||'')) ? 'caja' : 'display'); }
const envTit = p => ({caja:'Caja', tira:'Tira'})[envDe(p)] || 'Display';
const envAb = (e, n) => e==='caja' ? (n===1?'caja':'cajas') : e==='tira' ? (n===1?'tira':'tiras') : 'disp';
const envPl = p => ({caja:'cajas', tira:'tiras'})[envDe(p)] || 'displays';
function nPorCaja(desc){
  const s = String(desc||''); let m = s.match(/caja\s*(?:de\s*)?(\d{1,3})\b/i) || s.match(/(\d{1,3})\s*x\s*caja/i) || s.match(/(?:^|[^\d])(\d{1,3})\s*x\s*\d{2,}/i);
  const n = m ? +m[1] : 0; return n>=2 && n<=60 ? n : 0;
}
/* Papas/encurtidos sin cantidad por caja: la toma de la descripción (ej. «14x185g» → 14). Se aplica una sola vez. */
// Lista actualizada por el gestor (02-12-2026): solo estos SKU (y las Peelerz de 35 g por tira de 5) se venden únicamente por display; el resto por display y unidad.
const SOLO_DISPLAY = new Set(['201220840','201221740','201222010','201221990','102300154','101820121','201222230','101920030','101920040','102400073','209100319','209100317','209100313','209100314','209100316','209100318','209100315','201220840'].map(k=>skuClave(k)));
// Unidades por envase confirmadas por el gestor (27-11-2026). Peelerz: se venden por tira de 5.
const FIX_DISP = {'201221740':18,'201221990':18,'201222010':18,'201220840':18,'101820121':18,'201222230':18,'101920030':18,'101920040':12,'101920100':10,'101920133':10,'102300154':15};
const PEELERZ = /^pe+l+erz\b(?=.*\b3[45]\s*g)/i;   // Peelerz / Pellerz de 34-35 g (tiras de 5); las de 80 g no
function aplicaCaja(p){
  if (p.cajaOk) return false; p.cajaOk = true;
  if (envDe(p)==='caja' && (Number(p.disp)||1)<=1){ const n = nPorCaja(p.desc); if (n){ p.disp = n; } }
  return true;
}
function stockDU(u, disp, e){
  u = Number(u)||0; disp = Number(disp)||1;
  if (disp<=1 || Math.abs(u)<disp) return u.toLocaleString('es-CL')+' un';
  const d = Math.trunc(u/disp), r = u - d*disp;
  return d+' '+envAb(e,d)+(r?' + '+r+' un':'')+' · '+u.toLocaleString('es-CL')+' un';
}
function fmtStock(u, disp, e){
  u = Number(u)||0; disp = Number(disp)||1;
  if (disp<=1 || Math.abs(u)<disp) return u+' un';
  const d = Math.trunc(u/disp), r = u - d*disp;
  return d+' '+envAb(e,d)+(r?' + '+r+' un':'');
}
function abastEnTransito(vid){ return DB.abast.filter(a=>a.vendedorId===vid && a.estado==='enviado'); }
// Bloqueo de venta: devuelve el texto del aviso o '' si se puede vender esa cantidad
/* Edición: el stock disponible incluye lo que ya tenía el pedido original (se devuelve al guardar) */
const pedEdit = () => carro && carro.editId ? DB.pedidos.find(x=>x.id===carro.editId) : null;
function stkVenta(sku){
  const p0 = pedEdit(), vid = p0 ? p0.vendedorId : DB.actual, s0 = stkVer(vid, sku), res = pteReservado(vid, sku);
  const s = res ? {...s0, fisico: s0.fisico - res, apartado: res} : s0;
  if (!p0) return s;
  return {fisico: s.fisico + p0.items.filter(l=>l.sku===sku).reduce((a,l)=>a+unidadesItem(l.cant,l.modo,l.disp),0), transito: s.transito};
}
function jornadaCerradaHoy(vid){ return DB.jornadas.some(j=>j.vendedorId===vid && j.fin && fechaLocal(j.inicio)===hoy()) && !DB.jornadas.some(j=>j.vendedorId===vid && !j.fin); }
function puedeEditar(p, anular){
  if (!p) return 'No se encontró el pedido.';
  if (p.anulado) return 'Este pedido está anulado.';
  if (!anular && p.anterior) return 'Es una factura anterior cargada como deuda. No se edita; si está mal, anúlala y vuelve a cargarla.';
  if (!anular && p.cobro) return 'Este pedido a crédito ya fue cobrado. Para corregirlo, anúlalo y haz uno nuevo.';
  if (!anular && p.abonos?.length) return 'Este pedido ya tiene abonos. Para corregirlo, anúlalo y haz uno nuevo.';
  if (!anular && tienePte(p)) return 'Este pedido tiene mercadería por entregar. Entrégala primero (o anula el pedido y hazlo de nuevo).';
  if (esAdmin()) return true;
  if (p.vendedorId!==DB.actual) return 'Solo puedes '+(anular?'anular':'editar')+' tus propios pedidos.';
  if (fechaLocal(p.fecha)!==hoy()) return 'Solo puedes '+(anular?'anular':'editar')+' pedidos de hoy. Pide al administrador que lo corrija.';
  if (jornadaCerradaHoy(DB.actual)) return 'Ya cerraste la jornada. Pide al administrador que lo corrija.';
  return true;
}
const vigente = p => !p.anulado;
// Entrega: los pedidos antiguos cuentan como entregados
const entregaDe = p => p.entrega || {estado:'entregado', fecha:p.fecha};
const pendEntrega = p => vigente(p) && !p.anterior && entregaDe(p).estado==='pendiente';
/* Entrega por producto: e.pend = SKUs aún no entregados (si no existe y está pendiente, falta todo) */
const lineaPend = (p, l) => { const e = entregaDe(p); return e.estado==='pendiente' && (!Array.isArray(e.pend) || e.pend.includes(l.sku)); };
const nPendLineas = p => p.items.filter(l=>lineaPend(p,l)).length;
const pillEntrega = p => { const e = entregaDe(p), np = nPendLineas(p); if (e.estado==='pendiente' && p.pte && Object.values(p.pte).some(x=>x.u>0)){ const u = Object.values(p.pte).reduce((a,x)=>a+(x.u||0),0); return '<span class="pill warn">Entrega parcial · faltan '+u.toLocaleString('es-CL')+' un</span>'; } return e.estado==='pendiente' ? '<span class="pill warn">'+(np<p.items.length?'Entrega parcial · faltan '+np:'Entrega pendiente')+(e.prometida?' · '+fechaDMA(e.prometida).slice(0,5):'')+'</span>' : '<span class="pill ok">Entregado</span>'; };
const fechaHoraCorta = d => { const x = new Date(d); return x.toLocaleDateString('es-CL',{day:'2-digit',month:'2-digit',year:'numeric'}).replace(/\//g,'-')+' '+x.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false}); };
function avisoStock(p, cantNueva, modo){
  if (!stockEstricto()) return '';
  const s = stkVenta(p.sku), need = unidadesItem(cantNueva, modo, p.disp);
  if (need <= s.fisico) return '';
  if (s.apartado && need <= s.fisico + s.apartado) return 'Quedan '+fmtStock(Math.max(0,s.fisico),p.disp)+' de «'+p.desc+'» para vender: '+s.apartado+' un están apartadas para entregas pendientes.';
  if (s.fisico < unidadesItem(1, modo, p.disp) && s.transito > 0) return '«'+p.desc+'» está en tránsito para entrega ('+fmtStock(s.transito,p.disp)+'). Aún no está disponible: confirma la recepción en Abastecimiento cuando llegue.';
  return s.fisico>0 ? 'Stock físico insuficiente de «'+p.desc+'»: quedan '+fmtStock(s.fisico,p.disp)+'.' : 'Sin stock físico de «'+p.desc+'».';
}
function abastBorrador(crear){
  let b = DB.abast.find(a=>a.vendedorId===DB.actual && a.estado==='borrador');
  if (!b && crear){ b = {id:uid(),fecha:new Date().toISOString(),vendedorId:DB.actual,estado:'borrador',lineas:[],recibido:{}}; DB.abast.push(b); }
  return b;
}
function faltantes(a){ return a.lineas.map(l=>({...l, falta: Math.max(0, l.cant - (a.recibido?.[l.sku] ?? l.cant))})).filter(l=>l.falta>0); }

