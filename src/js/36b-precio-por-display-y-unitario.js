/* ================= Precio por display y precio unitario (2.163) =================
   · En factura, boleta, comprobante, PDF y mensajes: toda línea vendida por display o caja muestra
     el precio del display/caja Y el precio unitario.
   · Si una línea se vendió con «display x1» pero el nombre dice «12 Uds», el unitario se calcula desde el nombre
     (y se marca así), para los documentos antiguos.
   · Asistente para corregir productos mal configurados (nombre «N Uds» con display x1): deja el display en N,
     divide precio, oferta, precio por volumen, costo y precios especiales, y convierte el stock si estaba en cajas. */
const udsEnNombre = d => { const m = String(d||'').match(/(\d{1,3})\s*(?:uds?|unid(?:ades)?|unds?|un)\b\.?/i); const n = m ? +m[1] : 0; return n>1 && n<=200 ? n : 0; };
/* 2.179: si el nombre no dice las unidades (p. ej. «Tic Tac Menta 16 G» en display x1), se deducen de un producto
   hermano: misma marca/familia (2 primeras palabras), mismo gramaje y precio de display parecido (±15%),
   que sí tenga las unidades (display configurado o «12 Uds» en el nombre). Solo si todos los hermanos coinciden. */
const udsNorm = d => String(d||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const udsFam = d => udsNorm(d).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w && !/^\d/.test(w)).slice(0,2).join(' ');
const udsPeso = d => { const m = udsNorm(d).match(/(\d+(?:[.,]\d+)?)\s*(kg|gr?|ml|cc|l)\b/); return m ? m[1].replace(',','.')+(m[2]==='gr'?'g':m[2]) : ''; };
const udsPropias = q => (Number(q.disp)||1)>1 ? Number(q.disp) : udsEnNombre(q.desc);
const udsPrecioDisp = q => (Number(q.disp)||1)>1 ? q.precio*q.disp : q.precio;
function udsFamilia(p){
  if (!p || !p.desc || udsEnNombre(p.desc) || (Number(p.disp)||1)>1) return null;
  const f = udsFam(p.desc), w = udsPeso(p.desc); if (!f || f.split(' ').length<2) return null;
  const H = DB.productos.filter(q=>q!==p && q.sku!==p.sku && udsFam(q.desc)===f && udsPeso(q.desc)===w && udsPropias(q)>1
    && p.precio>0 && Math.abs(udsPrecioDisp(q)-p.precio)/p.precio <= 0.15);
  if (!H.length) return null;
  const n = udsPropias(H[0]); if (H.some(q=>udsPropias(q)!==n)) return null;
  return {n, ref:H[0]};
}
const envNom = (l, n) => { const e = envDe(prod(l.sku)); return e==='caja' ? (n===1?'caja':'cajas') : e==='tira' ? (n===1?'tira':'tiras') : (n===1?'display':'displays'); };
/* {disp, pDisp, pUnit, env, inferido} o null si la línea es de unidades sueltas */
function preciosLinea(l){
  if (!l || l.modo!=='display') return null;
  const d = Number(l.disp)||1;
  if (d>1) return {disp:d, pDisp:d*l.precio, pUnit:l.precio, env:envNom(l,1), inferido:false};
  let n = udsEnNombre(l.desc), ref = null;
  if (!n){ const pr = prod(l.sku), fm = pr && (Number(pr.disp)||1)<=1 ? udsFamilia(pr) : null; if (fm){ n = fm.n; ref = fm.ref; } }
  if (!n) return null;
  return {disp:n, pDisp:l.precio, pUnit:l.precio/n, env:envNom(l,1), inferido:true, ref};
}
const clpU = v => clp(Math.round(v));
/* texto corto para documentos: «Caja x12: $6.248 · Unitario: $521» */
function txtPreciosLinea(l){
  const x = preciosLinea(l); if (!x) return '';
  return (x.env.charAt(0).toUpperCase()+x.env.slice(1))+' x'+x.disp+': '+clp(x.pDisp)+' · Unitario: '+clpU(x.pUnit)+(x.inferido?(x.ref?' ('+x.disp+' un, igual que '+x.ref.desc+')':' ('+x.disp+' un según el nombre)'):'');
}

/* ---------- Asistente de corrección ---------- */
let dcSt = {abierto:false, stock:{}, n:{}};
const dcN = p => Number(dcSt.n[p.sku]) || udsEnNombre(p.desc) || (udsFamilia(p)?.n || 0);
const dcSospechosos = () => DB.productos.filter(p=>(Number(p.disp)||1)<=1 && !p.dcIgnorar && (udsEnNombre(p.desc) || udsFamilia(p)));
const dcStockTotal = sku => Object.keys(DB.stock||{}).reduce((a,vid)=>a+((DB.stock[vid]||{})[sku]?.fisico||0), 0);
function cardDisplayX1(){
  if (!esAdmin()) return '';
  const L = dcSospechosos(); if (!L.length) return '';
  if (!dcSt.abierto) return `<div class="alerta dc-al" role="status"><b>${plural(L.length,'producto parece','productos parecen')} mal configurado${L.length>1?'s':''}</b><span>El nombre dice cuántas unidades trae (por ejemplo «12 Uds»), pero está en <b>display x1</b>. Por eso la factura no muestra el precio unitario.</span><button class="btn primary sm" type="button" data-a="dc-abrir" style="align-self:flex-start">Revisar y corregir</button></div>`;
  return `<section class="card dc" aria-labelledby="dc-t"><div class="row between"><h2 id="dc-t">Corregir display x1</h2><button class="btn sm ghost" type="button" data-a="dc-cerrar">Cerrar</button></div>
    <p class="small muted" style="margin:0">Para cada producto: el display queda con las unidades que dice el nombre, y el precio pasa a ser <b>por unidad</b>. El precio del display no cambia. Los pedidos ya emitidos no se tocan.</p>
    <ul class="dc-ls">${L.map(p=>{ const n = dcN(p), fm = udsEnNombre(p.desc) ? null : udsFamilia(p), st = dcStockTotal(p.sku), m = dcSt.stock[p.sku] || 'cajas', of = ofertaActiva(p) ? p.oferta : 0;
      return `<li class="dc-it"><div class="row" style="gap:10px;align-items:flex-start">${fotoHtml(p.sku,48)}<div style="min-width:0;flex:1"><b>${esc(p.desc)}</b><div class="xs muted">SKU ${esc(p.sku)} · ${esc(envTit(p))}</div></div></div>
        <div class="dc-cmp"><div><small>Hoy</small><span>${esc(envTit(p))} x1</span><span>${clp(p.precio)} c/u${of?' · oferta '+clp(of):''}</span></div><span class="dc-fl" aria-hidden="true">→</span><div class="ok"><small>Queda</small><span>${esc(envTit(p))} x${n}</span><span>${clpU(p.precio/n)} c/u${of?' · oferta '+clpU(of/n):''}</span><span class="xs">${esc(envTit(p))}: ${clp(p.precio)}${of?' · oferta '+clp(of):''}</span></div></div>
        <label class="dc-n"><span>Unidades por ${esc(envTit(p).toLowerCase())}</span><input class="input" type="number" inputmode="numeric" min="2" max="200" value="${n}" data-dcn="${esc(p.sku)}" aria-label="Unidades por ${esc(envTit(p).toLowerCase())} de ${esc(p.desc)}"></label>
        ${fm?`<p class="xs dc-ref">💡 Su nombre no dice las unidades. Sugerimos <b>${fm.n}</b> porque <b>${esc(fm.ref.desc)}</b> es de la misma marca, gramaje y precio. Revísalo antes de corregir.</p>`:''}
        <fieldset class="dc-st"><legend class="small"><b>¿Cómo está contado hoy su stock?</b> (${st.toLocaleString('es-CL')} en total entre todos los camiones)</legend>
          <label><input type="radio" name="dc-${esc(p.sku)}" data-dcst="${esc(p.sku)}" value="cajas" ${m==='cajas'?'checked':''}><span>En ${esc(envTit(p).toLowerCase())}s → quedará en <b>${(st*n).toLocaleString('es-CL')} unidades</b></span></label>
          <label><input type="radio" name="dc-${esc(p.sku)}" data-dcst="${esc(p.sku)}" value="unidades" ${m==='unidades'?'checked':''}><span>En unidades sueltas → no cambia (${st.toLocaleString('es-CL')} un)</span></label></fieldset>
        <div class="row"><button class="btn primary sm" type="button" data-a="dc-aplicar" data-sku="${esc(p.sku)}">Corregir este producto</button><button class="btn sm ghost" type="button" data-a="dc-ignorar" data-sku="${esc(p.sku)}">Está bien así</button></div></li>`; }).join('')}</ul></section>`;
}
function dcAplicar(sku){
  const p = prod(sku); if (!p) return;
  const n = Math.round(dcN(p)); if (!(n>1 && n<=200) || (Number(p.disp)||1)>1) return;
  const cajas = (dcSt.stock[sku] || 'cajas')==='cajas', div = v => v>0 ? Math.round(v/n) : v;
  const antes = {disp:p.disp||1, precio:p.precio, oferta:p.oferta, costo:p.costo, vol:p.vol?{...p.vol}:null};
  p.disp = n; p.precio = div(p.precio); if (p.oferta) p.oferta = div(p.oferta); if (p.costo) p.costo = div(p.costo);
  if (p.vol){ p.vol.precio = div(p.vol.precio); if (p.vol.en==='unidad') p.vol.desde = p.vol.desde*n; }
  let nCli = 0; DB.clientes.forEach(c=>{ if (c.precios && c.precios[sku]>0){ c.precios[sku] = div(c.precios[sku]); nCli++; } });
  let nSt = 0;
  if (cajas){
    Object.keys(DB.stock||{}).forEach(vid=>{ const s = (DB.stock[vid]||{})[sku]; if (s){ s.fisico = (s.fisico||0)*n; s.transito = (s.transito||0)*n; nSt++; } });
    (DB.venc||[]).forEach(v=>{ if (v.sku===sku && v.cant>0) v.cant = v.cant*n; });
  }
  p.editado = new Date().toISOString();
  (p.ajustesDisp ||= []).push({fecha:p.editado, por:DB.actual, antes, n, stockX: cajas ? n : 1, nCli});
  delete dcSt.stock[sku]; delete dcSt.n[sku]; guardar(); render();
  toast(p.desc+': display x'+n+', '+clpU(p.precio)+' c/u'+(cajas&&nSt?' · stock convertido a unidades':'')+(nCli?' · '+plural(nCli,'precio especial','precios especiales')+' ajustado'+(nCli>1?'s':''):'')+'.', 7000);
}
function dcAccion(a, el){
  switch (a){
    case 'dc-abrir': dcSt.abierto = true; render(); return true;
    case 'dc-cerrar': dcSt.abierto = false; render(); return true;
    case 'dc-aplicar': dcAplicar(el.dataset.sku); return true;
    case 'dc-ignorar': { const p = prod(el.dataset.sku); if (p){ p.dcIgnorar = true; guardar(); render(); toast('Listo: '+p.desc+' queda como está (1 unidad por '+envTit(p).toLowerCase()+').'); } return true; }
  }
  return false;
}
document.addEventListener('change', e=>{ const s = e.target && e.target.dataset && e.target.dataset.dcst; if (s) dcSt.stock[s] = e.target.value; });

document.addEventListener('change', e=>{ const t = e.target; if (t && t.dataset && t.dataset.dcn){ const v = Math.round(+t.value); if (v>1 && v<=200){ dcSt.n[t.dataset.dcn] = v; render(); } else { toast('Escribe entre 2 y 200 unidades.'); t.value = dcN(prod(t.dataset.dcn)||{}); } } });
