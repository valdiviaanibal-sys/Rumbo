/* ================= Categorías de productos ================= */
// Categoría y familia: las del Excel o la ficha del producto; si no traen, las de la lista de precios CT (por código).
const SIN_CAT = 'Sin categoría';
/* Productos nuevos: un SKU que entra al catálogo (Excel, guía de despacho o alta manual) queda con fecha de alta y se destaca NUEVO por 14 días.
   La primera carga de un catálogo vacío no se marca (si no, todo sería nuevo). */
const NUEVO_DIAS = 14, CAT_NUEVO = '__nuevo';
const esNuevo = p => !!p.alta && (Date.now() - new Date(p.alta).getTime()) < NUEVO_DIAS*DIA_MS;
const nuevoTag = p => esNuevo(p) ? '<span class="tag nuevo" title="Producto nuevo">★ NUEVO</span>' : '';
const okCat = (p, cat) => cat===CAT_NUEVO ? esNuevo(p) : catDe(p)===cat;
const catTxt = c => c===CAT_NUEVO ? '★ Nuevos' : c;
function catDe(p){ return String(p.cat||'').trim() || LP_MAP.get(skuClave(p.sku))?.[4] || SIN_CAT; }
function categoriasProd(){
  const m = new Map(); DB.productos.forEach(p=>{ const c = catDe(p); m.set(c,(m.get(c)||0)+1); });
  const r = [...m.entries()].sort((a,b)=>(a[0]===SIN_CAT)-(b[0]===SIN_CAT) || a[0].localeCompare(b[0],'es'));
  const nn = DB.productos.filter(esNuevo).length; if (nn) r.unshift([CAT_NUEVO, nn]);
  return r;
}
const famDe = p => String(p.fam||'').trim() || (p.cat ? '' : LP_MAP.get(skuClave(p.sku))?.[5] || '');
const bFam = (a,b) => (!famDe(a))-(!famDe(b)) || famDe(a).localeCompare(famDe(b),'es');
function ordenCat(lista){ const cs = categoriasProd().map(c=>c[0]); return lista.slice().sort((a,b)=>cs.indexOf(catDe(a))-cs.indexOf(catDe(b)) || bFam(a,b)); }
const textoBusq = p => p.sku+' '+p.desc+' '+famDe(p)+' '+(p.cat||'')+' '+(p.ean||'');
function chipsCat(accion, sel){
  const cs = categoriasProd(); if (cs.length<2) return '';
  return `<div class="chips-cat" role="group" aria-label="Categorías"><button class="chip" type="button" data-a="${accion}" data-v="" aria-pressed="${!sel}">Todas · ${DB.productos.length}</button>${cs.map(([c,n])=>`<button class="chip" type="button" data-a="${accion}" data-v="${esc(c)}" aria-pressed="${sel===c}">${esc(catTxt(c))} · ${n}</button>`).join('')}</div>`;
}
function filtrosCat(pre, cat, fam){
  const cs = categoriasProd();
  const enCat = DB.productos.filter(p=>!cat || okCat(p,cat));
  const fm = new Map(); enCat.forEach(p=>{ const x = famDe(p); if (x) fm.set(x,(fm.get(x)||0)+1); });
  const fams = [...fm.entries()].sort((a,b)=>a[0].localeCompare(b[0],'es'));
  if (cs.length<2 && !fams.length) return '';
  return `<div class="filtros-cat">
    <div class="field"><label for="fc-${pre}">Categoría</label><select class="input" id="fc-${pre}" data-fcat="${pre}"><option value="">Todas (${DB.productos.length})</option>${cs.map(([c,n])=>`<option value="${esc(c)}" ${cat===c?'selected':''}>${esc(catTxt(c))} (${n})</option>`).join('')}</select></div>
    <div class="field"><label for="ff-${pre}">Familia</label><select class="input" id="ff-${pre}" data-ffam="${pre}" ${fams.length?'':'disabled'}><option value="">Todas${fams.length?' ('+enCat.length+')':''}</option>${fams.map(([x,n])=>`<option value="${esc(x)}" ${fam===x?'selected':''}>${esc(x)} (${n})</option>`).join('')}</select></div>
  </div>`;
}
function chipsCat(pre, cat, fam){
  const cs = categoriasProd();
  const enCat = DB.productos.filter(p=>!cat || okCat(p,cat));
  const fm = new Map(); enCat.forEach(p=>{ const x = famDe(p); if (x) fm.set(x,(fm.get(x)||0)+1); });
  const fams = [...fm.entries()].sort((a,b)=>a[0].localeCompare(b[0],'es'));
  if (cs.length<2 && !fams.length) return '';
  const ch = (t,v,txt,on) => `<button type="button" class="chip${on?' on':''}" data-a="fchip" data-pre="${pre}" data-t="${t}" data-v="${esc(v)}" aria-pressed="${on}">${txt}</button>`;
  return `<div class="chips-cat" role="group" aria-label="Categoría">${cs.length>1?ch('cat','','Todas',!cat)+cs.map(([c,n])=>ch('cat',c,esc(catTxt(c))+' <span class="muted">'+n+'</span>',cat===c)).join(''):''}</div>${cat&&fams.length>1?`<div class="chips-cat fam" role="group" aria-label="Familia">${ch('fam','','Todas las familias',!fam)+fams.map(([x,n])=>ch('fam',x,esc(x)+' <span class="muted">'+n+'</span>',fam===x)).join('')}</div>`:''}`;
}
function setFiltroCat(pre, tipo, v){
  if (pre==='prod'){ if (tipo==='cat'){ catProd = v; famProd = ''; } else famProd = v; }
  else if (pre==='ped'){ if (tipo==='cat'){ carro.cat = v; carro.fam = ''; } else carro.fam = v; }
  else { if (tipo==='cat'){ stkCat = v; stkFam = ''; } else stkFam = v; }
  render();
}
function cabeceraCat(c, n){ return `<h3 class="cat-h" style="--tc:${colorCat(c)}"><i class="cat-ic">${iconoCat(c,16)}</i>${esc(c)} <span>${n}</span></h3>`; }
/* productos del pedido: los que tiene en el carro y, al editar, también los originales aunque se hayan bajado a 0 */
function enPedidoSkus(){ const o = carro.orig || {}; const k = [...Object.keys(o), ...Object.keys(carro.items||{}).filter(s=>!o[s] && (carro.items[s]?.cant||0)>0)]; return [...new Set(k)].filter(s=>prod(s)); }
function listaPedidoHtml(){
  const q = norm(carro.q);
  if (carro.soloPed){
    const l = enPedidoSkus().map(prod).filter(p=>!q||norm(textoBusq(p)).includes(q));
    const tot = carroItems().length;
    return (l.length ? `<p class="pd-resumen small muted">${carro.editId?'Corrige las cantidades. Para quitar un producto, bájalo a 0.':'Revisa tu carro antes de cerrar.'}</p>`+l.map(filaProd).join('') : '')
      + `<button type="button" class="btn soft pd-agregar" data-a="ped-vista" data-k="todos">+ Agregar otro producto</button>`;
  }
  const todos = ordenCat(DB.productos.filter(p=>(!q||norm(textoBusq(p)).includes(q)) && (!carro.cat||okCat(p,carro.cat)) && (!carro.fam||famDe(p)===carro.fam)));
  const lim = carro.lim || 150, l = todos.slice(0, lim), mas = todos.length - l.length;
  const n = {}; l.forEach(p=>{ const c = catDe(p); n[c] = (n[c]||0)+1; });
  let ult = null, ultF = null;
  return l.map(p=>{ const c = catDe(p), fm = famDe(p); let h = c!==ult ? cabeceraCat(c, n[c]) : ''; if (c!==ult || fm!==ultF){ if (fm) h += `<h4 class="fam-h">${iconoCat(fm,15)}${esc(fm)}</h4>`; } ult = c; ultF = fm; return h + filaProd(p); }).join('')
    + (mas>0 ? `<button type="button" class="btn soft pd-agregar" data-a="ped-mas">Ver ${plural(Math.min(mas,150),'producto')} más (quedan ${mas}) · o busca por nombre o SKU</button>` : '');
}

