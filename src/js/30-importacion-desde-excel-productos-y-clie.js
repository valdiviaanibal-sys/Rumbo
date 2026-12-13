/* ================= Importación desde Excel (productos y clientes) ================= */
let imp = null;
const IMPDEF = {
  productos:{
    campos:[['cat','Categoría',0],['fam','Familia',0],['sku','Código (SKU)',1],['desc','Descripción',1],['disp','Cantidad por display',0],['umv','Unidad de venta (UN, D12…)',0],['precio','Precio con IVA',1],['estado','Estado del producto',0],['env','Envase (Caja o Display)',0],['venta','Se vende por',0],['ean','Código de barras (EAN)',0]],
    prefer:[['precio',/(civa|coniva|ivaincl|ivainc|preciofinal|preciounit)/]],
    reglas:[['ean',/^(ean|gtin|upc|barcode|codbarra|codigobarra|codigodebarra|codbarras|codigodebarras|codigobarras)/],['env',/^(envase|tipoenvase|cajaodisplay)/],['venta',/^(sevendepor|vendepor|modoventa|formadeventa)/],['cat',/^(categoria|linea|rubro|grupo|clase|jerarquia|marca)/],['fam',/^(familia|subcategoria|subfamilia)/],['estado',/^(status|estado)/],['umv',/^(umv|unidadventa|unidaddeventa|unidadmedida|um)$/],['sku',/^(sku|cod|codigo|item|referencia|ref)/],['precio',/(precio|valor|neto|pventa|lista|costo)/],['disp',/(display|disp|caja|cj|pack|unidx|xcaja|cantidad|cant|formato|unidades)/],['desc',/(descripcion|producto|nombre|detalle|articulo|glosa|material)/]],
    defecto:{cat:-1,fam:-1,sku:0,desc:1,disp:2,umv:-1,precio:3,estado:-1,env:-1,venta:-1,ean:-1},
    ayuda:'Columnas: Categoría · Familia · Código · Descripción · Unidad de venta (UN = unidad, D12 = display de 12) o Cantidad por display · Precio con IVA. Categoría y familia son opcionales. Opcionales también: Envase (Caja o Display) y Se vende por (Ambos, Solo envase o Solo unidades).',
    politicas:[['todo','Actualizar descripción, display, precio, categoría y familia'],['precio','Actualizar precio, categoría y familia (no tocar la descripción)'],['catfam','Solo agregar categoría y familia (no tocar descripción, display ni precio)'],['nada','No tocar los productos que ya existen']]
  },
  stock:{
    campos:[['sku','SKU',1],['cant','Cantidad',1],['ruta','Ruta o vendedor',0]],
    reglas:[['sku',/^(sku|cod|codigo|item|material|referencia|ref)/],['ruta',/^(ruta|vendedor|camion|zona)/],['cant',/(cantidad|cant|stock|existencia|saldo|unidades|displays|inventario|conteo)/]],
    defecto:{sku:0,cant:1,ruta:-1},
    ayuda:'Columnas: SKU · Cantidad · Ruta (opcional). Las filas sin cantidad se ignoran.',
    politicas:[['reemplazar','Reemplazar el stock disponible por lo del archivo (conteo)'],['sumar','Sumar lo del archivo al stock disponible (ingreso)']]
  },
  clientes:{
    campos:[['codigo','Código',0],['nombre','Nombre o razón social',1],['rut','RUT',0],['dv','Dígito verificador (DV)',0],['dir','Dirección',0],['comuna','Comuna',0],['fono','Teléfono',0],['giro','Giro',0],['dias','Día de visita',0],['ruta','Ruta',0],['vendedor','Vendedor',0],['credito','Condición de pago',0],['fecha','Fecha y hora',0]],
    reglas:[['fecha',/^(fecha|fechahora|creado|fechaalta|alta)/],['vendedor',/^(vendedor|preventa|ejecutivo|nombrevendedor)/],['fono',/(fono|telefono|celular|movil|whatsapp)/],['rut',/^(rut|rutcliente)/],['credito',/(credito|condicion|plazo|formapago)/],['dias',/(dia|frecuencia|visita)/],['ruta',/^(ruta|zona|sector|codigoven|codven|codvend)/],['dv',/^(dv|digitoverificador|digito)$/],['dir',/(direccion|domicilio|calle)/],['comuna',/^(comuna|ciudad|localidad)/],['giro',/^(giro|actividad|rubro)/],['codigo',/^(kunag|cod|codigo|codcliente|idcliente|numero|nro)/],['nombre',/(nombre|razon|cliente|local|negocio|fantasia)/]],
    defecto:{codigo:0,nombre:1,rut:2,dv:-1,dir:3,dias:4,ruta:5,credito:6,comuna:-1,giro:-1,fono:-1,vendedor:-1,fecha:-1},
    ayuda:'Columnas: Vendedor · Código · Nombre · RUT · Giro · Dirección · Comuna · Fecha · Condición de pago · Día de visita · Ruta. Mismo nombre con otra dirección se carga como otra sucursal; mismo cliente y dirección en varias filas junta sus días. El día puede venir como "Lunes", "Lun", "L", "1" o varios juntos ("Lunes y Jueves"), o en columnas LUNES…DOMINGO marcadas con X. Si el RUT viene sin dígito verificador y hay una columna DV, se juntan. Si la dirección viene como "calle, comuna, región", la comuna se separa sola.',
    politicas:[['completar','Solo completar lo que falta (RUT, teléfono, giro, comuna…) sin cambiar nombres ni direcciones'],['todo','Reemplazar todos los datos con los del archivo'],['nada','No tocar los clientes que ya existen']]
  }
};
IMPDEF.precios = {
  campos:[['sku','Código (SKU)',1],['desc','Descripción',0],['umv','Unidad de venta (UN, D12…)',0],['precio','Precio con IVA',1]],
  prefer:[['precio',/(civa|coniva|ivaincl|ivainc|preciofinal|preciounit)/]],
  reglas:[['umv',/^(umv|unidadventa|unidaddeventa|unidadmedida|um)$/],['sku',/^(sku|cod|codigo|item|referencia|ref)/],['precio',/(precio|valor|pventa|lista)/],['desc',/(descripcion|producto|nombre|detalle|articulo|glosa|material)/]],
  defecto:{sku:0,desc:1,umv:-1,precio:2},
  ayuda:'Basta con 2 columnas: Código (SKU) y Precio con IVA. Solo se actualiza el precio de los SKU que ya están en la app; los que no existen se ignoran (no se crean productos). Si la lista trae el precio del display (Unidad de venta D12, D24…), se divide por la cantidad.',
  politicas:[['precio','Actualizar solo el precio de los SKU que ya existen']]
};
function adivinar(headers, kind){
  const m = {}; IMPDEF[kind].campos.forEach(([k])=>m[k]=-1);
  (IMPDEF[kind].prefer||[]).forEach(([k,re])=>{ const i = headers.findIndex(h=>re.test(norm(h))); if (i>=0) m[k]=i; });
  const usadas = new Set(Object.values(m).filter(x=>x>=0));
  headers.forEach((h,i)=>{ const n=norm(h); if(!n || usadas.has(i)) return; for (const [k,re] of IMPDEF[kind].reglas){ if (m[k]===-1 && re.test(n)){ m[k]=i; break; } } });
  return m;
}
function fechaImport(v){
  if (v==null || String(v).trim()==='') return '';
  if (typeof v==='number' && v>20000 && v<80000){ const d = new Date(Math.round((v-25569)*86400000)); return new Date(d.getTime()+d.getTimezoneOffset()*60000).toISOString(); }
  const m = String(v).trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:[ T]+(\d{1,2}):(\d{2}))?/);
  if (m){ const y = m[3].length===2 ? 2000+Number(m[3]) : Number(m[3]); const d = new Date(y, Number(m[2])-1, Number(m[1]), Number(m[4]||0), Number(m[5]||0)); if (!isNaN(d)) return d.toISOString(); }
  const d = new Date(v); return isNaN(d) ? '' : d.toISOString();
}
function leerFilas(aoa, kind){
  aoa = aoa.filter(r=>Array.isArray(r));
  let mejor=-1, puntaje=-1;
  for (let i=0;i<Math.min(10,aoa.length);i++){ const s = Object.values(adivinar(aoa[i].map(x=>String(x??'')),kind)).filter(x=>x>=0).length; if (s>puntaje){puntaje=s;mejor=i;} }
  if (mejor<0) return null;
  let headers, filas, inicio, map;
  if (puntaje>=2){ headers = aoa[mejor].map(h=>String(h??'').trim()); filas = aoa.slice(mejor+1); inicio = mejor+2; map = adivinar(headers,kind); }
  else { const ancho = Math.max(...aoa.map(r=>r.length)); headers = Array.from({length:ancho},(_,i)=>'Columna '+String.fromCharCode(65+i)); filas = aoa; inicio = 1; map = Object.assign({}, IMPDEF[kind].defecto); Object.keys(map).forEach(k=>{ if (map[k]>=ancho) map[k]=-1; }); }
  const diaCols = kind==='clientes' ? headers.map((h,i)=>[i,{lunes:1,martes:2,miercoles:3,jueves:4,viernes:5,sabado:6,domingo:7}[norm(h)]]).filter(x=>x[1]) : [];
  if (diaCols.length>=2 && map.dias>=0 && diaCols.some(x=>x[0]===map.dias)) map.dias=-1;
  return {kind, headers, filas, inicio, map, diaCols, politica:kind==='stock'?'reemplazar':kind==='clientes'?'completar':kind==='precios'?'precio':'todo', unidad:'display', vendId:DB.actual, soloErrores:false, rutaDef:(yo()?.ruta||DB.rutas[0]||'C1')};
}
/* Un cliente = una sucursal. Mismo nombre, RUT o código con otra dirección es OTRO cliente. */
const cliBase = c => c.codigo ? 'c:'+norm(c.codigo) : (normRut(c.rut).length>3 ? 'r:'+normRut(c.rut) : 'n:'+norm(c.nombre));
const cliKey = c => cliBase(c)+'|'+norm(c.dir||'');
function limpiarDir(dir, comuna){
  let d = String(dir??'').trim().replace(/\s+N[º°o]\.?\s*0*(\d+)\s+\1\b/i,' $1'), c = comuna;
  if (!String(c??'').trim()){ const pt = d.split(',').map(x=>x.trim()); if (pt.length>=3 && /^[IVXL]+\s*-/.test(pt[pt.length-1])){ c = pt[pt.length-2]; d = pt.slice(0,-2).join(', '); } }
  return {dir:d, comuna:c};
}
let impCodN = new Map(), impCat = new Map(), impFam = new Map();
const CAMPOS_COMPLETAR = [['rut','RUT'],['fono','teléfono'],['giro','giro'],['comuna','comuna'],['dir','dirección'],['codigo','código']];
function faltaDato(ex, c, o){
  const v = String(ex[c]??'').trim(), nv = String(o[c]??'').trim(); if (!nv) return false; if (!v) return true;
  if (c==='codigo') return norm(v)===norm(ex.ruta||'');                           // código mal cargado (quedó la ruta)
  if (c==='rut') return normRut(v)===normRut(nv).slice(0,-1);                     // RUT sin dígito verificador
  return false;
}
function buscarCliImport(o){
  const k = cliKey(o); const ex = DB.clientes.find(c=>cliKey(c)===k); if (ex) return ex;
  const cand = DB.clientes.filter(c=>cliBase(c)===cliBase(o));
  if (cand.length===1 && !norm(cand[0].dir||'')) return cand[0];  // cliente antiguo sin dirección
  if (o.codigo && cand.length===1 && (impCodN.get(norm(o.codigo))||0)===1 && !DB.clientes.some(c=>c!==cand[0] && norm(c.codigo||'')===norm(o.codigo))) return cand[0];  // mismo código, dirección escrita distinto
  // Clientes cargados antes con otro formato (sin código propio o RUT sin DV): se reconocen por RUT + nombre (+ dirección si hay sucursales)
  const r = normRut(o.rut); if (r.length<7) return null;
  const sinCod = c => !c.codigo || norm(c.codigo)===norm(c.ruta||'') || DB.clientes.filter(x=>norm(x.codigo||'')===norm(c.codigo)).length>1;
  const mismo = DB.clientes.filter(c=>{ const cr = normRut(c.rut); return (cr===r || cr===r.slice(0,-1)) && norm(c.nombre)===norm(o.nombre) && (sinCod(c) || !o.codigo); });
  if (mismo.length===1) return mismo[0];
  if (mismo.length>1){ const d = norm(o.dir); const m = mismo.filter(c=>norm(limpiarDir(c.dir, c.comuna).dir)===d); if (m.length===1) return m[0]; }
  return null;
}
function evaluar(){
  const out = []; const vistos = new Map(); const k = imp.kind;
  impCodN = new Map(); impCat = new Map(); impFam = new Map(); DB.productos.forEach(p=>{ if (p.cat) impCat.set(norm(p.cat),p.cat); if (p.fam) impFam.set(norm(p.fam),p.fam); });
  if (k==='clientes' && imp.map.codigo>=0) imp.filas.forEach(r=>{ const c = norm(String(r?.[imp.map.codigo]??'')); if (c) impCodN.set(c,(impCodN.get(c)||0)+1); });
  imp.filas.forEach((r,i)=>{
    if (!r || r.every(c=>String(c??'').trim()==='')) return;
    const fila = imp.inicio + i;
    const get = f => imp.map[f]>=0 ? r[imp.map[f]] : '';
    let o, error='', key;
    if (k==='stock'){
      if (String(get('cant')??'').trim()==='' ) return;
      const rawR = String(get('ruta')??'').trim(), rawC = String(get('cant')??'').trim();
      const v = imp.map.ruta>=0 && rawR ? DB.vendedores.filter(x=>x.activo!==false && [x.ruta,x.nombre,x.usuario].some(t=>norm(t)===norm(rawR))).sort((a,b)=>(a.rol==='admin')-(b.rol==='admin'))[0] : vend(imp.vendId);
      const pr = prod(String(get('sku')??'').trim()); const n = parseEntero(get('cant'));
      o = {sku:String(get('sku')??'').trim(), desc:pr?.desc||'', vid:v?.id||'', vnom:v?.nombre||rawR, cant:n, unidades: n!=null&&pr ? (imp.unidad==='display' ? n*(pr.disp||1) : n) : null, actual:0, nuevo:0};
      if (!o.sku) error='Falta SKU'; else if (!pr) error='El SKU no existe en Productos';
      else if (n==null || /^\s*-/.test(rawC)) error = /^\s*-/.test(rawC) ? 'Cantidad negativa' : 'Cantidad no es número';
      else if (!v) error = 'Ruta o vendedor no encontrado';
      key = o.vid+'|'+o.sku;
      if (!error){ o.actual = stkVer(o.vid,o.sku).fisico; o.nuevo = imp.politica==='sumar' ? o.actual+o.unidades : o.unidades; }
    } else if (k==='precios'){
      const limpio = v => String(v??'').replace(/[\u00a0\s]+/g,' ').trim();
      const sku = limpio(get('sku')).replace(/\.0+$/,''), ex = prod(sku), umv = limpio(get('umv')).toUpperCase(), mD = umv.match(/^D\s*0*(\d+)$/);
      let precio = parsePrecio(get('precio')), porDisplay = false;
      if (mD && precio>0 && parseInt(mD[1],10)>1){ porDisplay = precio; precio = Math.round(precio/parseInt(mD[1],10)); }
      o = {sku, desc: ex ? ex.desc : limpio(get('desc')), precio, porDisplay, antes: ex ? listaAct(ex) : null};
      if (!o.sku) error='Falta código';
      else if (o.precio==null) error = String(get('precio')??'').trim() ? 'Precio no es número' : 'Falta precio';
      else if (o.precio<=0) error='Precio debe ser mayor a 0';
      key = o.sku;
    } else if (k==='productos'){
      const limpio = v => String(v??'').replace(/[\u00a0\s]+/g,' ').trim();
      const canon = (v, mapa) => { v = limpio(v); if (!v) return ''; const n = norm(v); if (!mapa.has(n)) mapa.set(n, v); return mapa.get(n); };
      const umv = limpio(get('umv')).toUpperCase(); const mD = umv.match(/^D\s*0*(\d+)$/);
      let disp = imp.map.disp>=0 ? parseEntero(get('disp')) : (mD ? parseInt(mD[1],10) : (umv && /\d/.test(umv) ? parseEntero(umv) : 1));
      let precio = parsePrecio(get('precio')), porDisplay = false;
      if (imp.map.disp<0 && mD && precio>0 && disp>1){ porDisplay = precio; precio = Math.round(precio/disp); }   // la lista trae el precio del display completo
      o = {sku:limpio(get('sku')).replace(/\.0+$/,''), desc:limpio(get('desc')), disp, precio, porDisplay, cat:canon(get('cat'), impCat), fam:canon(get('fam'), impFam), baja:/^descontinuado/i.test(limpio(get('estado'))), env:(t=>/caja/.test(t)?'caja':/tira/.test(t)?'tira':/disp/.test(t)?'display':'')(norm(limpio(get('env')))), venta:(t=>/^solounid/.test(t)?'unidad':/^(soloenvase|solocaja|solodisp)/.test(t)?'envase':/^amb/.test(t)?'ambos':'')(norm(limpio(get('venta')))), ean:String(limpio(get('ean'))).replace(/\.0+$/,'').replace(/[^0-9A-Za-z]+/g,' ').trim()};
      if (!o.sku) error='Falta código'; else if (!o.desc) error='Falta descripción';
      else if (o.precio==null) error = String(get('precio')??'').trim() ? 'Precio no es número' : 'Falta precio';
      else if (o.precio<=0) error='Precio debe ser mayor a 0'; else if (!o.disp||o.disp<1) error='Falta cantidad por display';
      key = o.sku;
    } else {
      const crudoDia = String(get('dias')??'').trim(); const cr = String(get('credito')??'').trim();
      let rutTxt = String(get('rut')??'').trim(); const dvTxt = String(get('dv')??'').trim().toUpperCase();
      if (rutTxt && dvTxt && /^\d+$/.test(rutTxt.replace(/[.\s]/g,'')) ) rutTxt = rutFmt(rutTxt.replace(/[.\s]/g,'')+dvTxt);
      else if (/^\d{7,8}[\dkK]$/.test(rutTxt.replace(/[.\-\s]/g,'')) && !/[.\-]/.test(rutTxt)) rutTxt = rutFmt(rutTxt);
      const ld = limpiarDir(get('dir'), get('comuna')); let dirTxt = ld.dir, comTxt = ld.comuna;
      o = {codigo:String(get('codigo')??'').trim(), nombre:String(get('nombre')??'').trim(), rut:rutTxt, dir:dirTxt, comuna:comunaStd(comTxt), fono:(fonoStd(get('fono'))??String(get('fono')??'').trim()), giro:String(get('giro')??'').trim(),
        dias: (imp.map.dias<0 && imp.diaCols?.length) ? imp.diaCols.filter(([i])=>{ const v=String(r[i]??'').trim().toLowerCase(); return v && !/^(0|no|-|n)$/.test(v); }).map(x=>x[1]).sort((a,b)=>a-b) : parseDias(get('dias')), ruta:String(get('ruta')??'').trim().toUpperCase(), credito: /contado/i.test(cr) ? 0 : (parseEntero(cr)||0), vendedorId:'', vendedorTxt:'', creado:fechaImport(get('fecha'))};
      const rawV = String(get('vendedor')??'').trim();
      if (rawV){ const vv = DB.vendedores.filter(x=>x.activo!==false && [x.nombre,x.usuario,x.ruta].some(t=>norm(t)===norm(rawV))).sort((a,b)=>(a.rol==='admin')-(b.rol==='admin'))[0]; if (vv){ o.vendedorId = vv.id; if (!o.ruta && vv.ruta) o.ruta = vv.ruta; } else o.vendedorTxt = rawV; }
      if (!o.ruta) o.ruta = imp.rutaDef;
      o.vnom = o.vendedorId ? vend(o.vendedorId).nombre : o.vendedorTxt;
      if (!o.nombre) error='Falta nombre'; else if (crudoDia && !o.dias.length) error='Día no reconocido: '+crudoDia;
      key = cliKey(o);
      if (!error && vistos.has(key)){ const prev = out.find(x=>x.fila===vistos.get(key)); if (prev && prev.estado!=='error'){ prev.dias = [...new Set(prev.dias.concat(o.dias))].sort((a,b)=>a-b); prev.juntas = (prev.juntas||1)+1; if (prev.estado==='igual'){ prev.estado='cambia'; prev.detalle='Actualiza días'; } return; } }
    }
    if (!error && vistos.has(key)) error = 'Repetido (ya está en fila '+vistos.get(key)+')';
    if (key && !vistos.has(key)) vistos.set(key, fila);
    let estado='error', detalle=error;
    if (!error){
      if (k==='stock'){
        if (o.nuevo===o.actual){estado='igual';detalle='Sin cambios';}
        else {estado='cambia';detalle=o.actual.toLocaleString('es-CL')+' → '+o.nuevo.toLocaleString('es-CL')+' un';}
      } else if (k==='precios'){
        if (o.antes==null){ estado='omit'; detalle='No existe en la app · se ignora'; }
        else if (o.antes===o.precio){ estado='igual'; detalle='Sin cambios'; }
        else { estado='cambia'; const ex = prod(o.sku); o.baja = ofAutoOn() && ex && bajaDePrecio(ex, o.precio); detalle=(o.baja?'Bajó ':'')+clp(o.antes)+' → '+clp(o.precio)+(o.porDisplay?' (display '+clp(o.porDisplay)+')':'')+(o.baja?' · queda en oferta':''); }
      } else if (k==='productos'){
        const ex = prod(o.sku);
        if (o.baja && imp.omitirBaja!==false){ estado='omit'; detalle = ex ? 'Descontinuado · se deja como está' : 'Descontinuado · no se carga'; }
        else if (!ex){estado='nuevo';detalle = o.porDisplay ? 'Nuevo · display '+clp(o.porDisplay) : 'Nuevo';}
        else {
          const difCF = (o.cat && (ex.cat||'')!==o.cat) || (o.fam && (ex.fam||'')!==o.fam);
          const difPrecio = listaAct(ex)!==o.precio, difBase = ex.desc!==o.desc || ex.disp!==o.disp || (o.env && envDe(ex)!==o.env) || (o.venta && ventaDe(ex)!==o.venta) || (o.ean && (ex.ean||'')!==o.ean);
          const cambia = imp.politica==='catfam' ? difCF : imp.politica==='precio' ? (difPrecio||difCF) : (difPrecio||difBase||difCF);
          if (!cambia){estado='igual';detalle='Sin cambios';}
          else {estado='cambia';detalle = imp.politica!=='catfam' && difPrecio ? (ofAutoOn() && bajaDePrecio(ex, o.precio) ? (o.bajaP = true, 'Bajó '+clp(listaAct(ex))+' → '+clp(o.precio)+' · queda en oferta') : 'Precio '+clp(listaAct(ex))+' → '+clp(o.precio)) : (imp.politica==='todo' && difBase ? 'Cambia descripción, envase o venta' : 'Agrega categoría y familia');}
        }
      } else {
        const ex = buscarCliImport(o);
        if (!ex){ const mismoCod = o.codigo && (DB.clientes.some(c=>norm(c.codigo||'')===norm(o.codigo)) || out.some(x=>x.estado!=='error' && norm(x.codigo||'')===norm(o.codigo)));
          estado='nuevo'; detalle = mismoCod ? 'Nuevo · mismo código, otra dirección' : (DB.clientes.some(c=>norm(c.nombre)===norm(o.nombre)) || out.some(x=>norm(x.nombre||'')===norm(o.nombre)) ? 'Nuevo · otra sucursal' : 'Nuevo'); }
        else if (imp.politica==='completar'){ const f = CAMPOS_COMPLETAR.filter(([c])=>faltaDato(ex,c,o)); if (f.length){ estado='cambia'; detalle='Completa '+f.map(x=>x[1]).join(', '); } else { estado='igual'; detalle='Nada que completar'; } }
        else if (ex.nombre===o.nombre && ex.rut===o.rut && ex.dir===o.dir && (ex.comuna||'')===o.comuna && (ex.fono||'')===o.fono && (ex.giro||'')===o.giro && ex.ruta===o.ruta && ex.credito===o.credito && ex.dias.join()===o.dias.join() && (ex.vendedorId||'')===o.vendedorId && (ex.vendedorTxt||'')===o.vendedorTxt){estado='igual';detalle='Sin cambios';}
        else {estado='cambia';detalle='Actualiza datos';}
        o._ex = ex?.id;
      }
    }
    out.push(Object.assign({fila,estado,detalle}, o));
  });
  return out;
}
function vImportar(kind){
  const def = IMPDEF[kind];
  const titulo = kind==='precios' ? 'Actualizar precios desde Excel' : kind==='productos' ? 'Cargar productos desde Excel' : kind==='stock' ? 'Cargar stock desde Excel' : 'Cargar clientes desde Excel';
  if (!imp || imp.kind!==kind){
    const abierto = kind==='precios' ? false : kind==='productos' ? !DB.productos.length : kind==='stock' ? !Object.keys(DB.stock[DB.actual]||{}).length : !DB.clientes.length;
    return `<section class="card"><details ${abierto?'open':''}><summary><h2>${titulo}</h2></summary>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">
      <label class="drop" data-drop="${kind}" for="archivo-${kind}">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--accent)"><path d="M12 15V3M7 8l5-5 5 5M4 15v5h16v-5"/></svg>
        <b>Elige o arrastra tu archivo .xlsx, .xls o .csv</b><span class="small muted">${esc(def.ayuda)} Los nombres de columna pueden variar; puedes corregirlos antes de importar.</span>
      </label>
      <input type="file" id="archivo-${kind}" data-archivo="${kind}" accept=".xlsx,.xls,.csv" hidden>
      <details><summary class="small">¿No tienes el archivo a mano? Pega las celdas copiadas desde Excel</summary>
        <div class="field" style="margin-top:10px"><label for="pegado-${kind}">Celdas copiadas, con la fila de títulos</label><textarea class="input code" id="pegado-${kind}"></textarea></div>
        <button class="btn" type="button" data-a="leer-pegado" data-k="${kind}" style="margin-top:10px">Revisar datos pegados</button>
      </details>
      ${enMarco||kind==='precios'?'':`<button class="btn sm" type="button" data-a="plantilla" data-k="${kind}" style="align-self:flex-start">Descargar plantilla Excel</button>`}
      ${enMarco||kind!=='precios'?'':`<button class="btn sm" type="button" data-a="plantilla" data-k="precios" style="align-self:flex-start">Descargar mis precios actuales (para editar)</button>`}
      ${enMarco||kind!=='productos'?'':`<button class="btn sm" type="button" data-a="exp-prod" style="align-self:flex-start">Descargar mis productos (para editar en Excel)</button>`}
      </div></details></section>`;
  }
  const filas = evaluar();
  const c = {nuevo:0,cambia:0,igual:0,error:0,omit:0}; filas.forEach(f=>c[f.estado]++);
  const aImportar = c.nuevo + (imp.politica==='nada'?0:c.cambia);
  const ver = (imp.soloErrores?filas.filter(f=>f.estado==='error'):filas).slice(0,300);
  const faltan = def.campos.filter(([k,,req])=>req && imp.map[k]<0);
  const pill = f => `<span class="pill ${f.estado==='error'?'warn':f.estado==='omit'?'neutral':f.estado==='nuevo'?'info':f.estado==='cambia'?'ok':'neutral'}">${esc(f.detalle)}</span>`;
  const cab = kind==='stock' ? '<th>Fila</th><th>SKU</th><th>Producto</th><th>Vendedor</th><th class="r">Cantidad</th><th class="r">Unidades</th><th>Estado</th>' : kind==='precios' ? '<th>Fila</th><th>Código</th><th>Producto</th><th class="r">Precio actual</th><th class="r">Precio nuevo</th><th>Estado</th>' : kind==='productos' ? '<th>Fila</th><th>Código</th><th>Descripción</th><th class="r">Cant. x display</th><th class="r">Precio unit.</th><th class="r">Precio display</th><th>Estado</th>'
                                 : '<th>Fila</th><th>Código</th><th>Cliente</th><th>Dirección</th><th>Vendedor</th><th>Días</th><th>Condición</th><th>Estado</th>';
 const fila = f => kind==='precios'
    ? `<td class="muted num">${f.fila}</td><td class="mono">${esc(f.sku)||'—'}</td><td>${esc(f.desc)||'—'}</td><td class="r num">${f.antes!=null?clp(f.antes):'—'}</td><td class="r num">${f.precio!=null?clp(f.precio):'—'}</td><td>${pill(f)}</td>`
    : kind==='stock'
    ? `<td class="muted num">${f.fila}</td><td class="mono">${esc(f.sku)||'—'}</td><td>${esc(f.desc)||'—'}</td><td class="small">${esc(f.vnom)||'—'}</td><td class="r num">${f.cant??'—'}</td><td class="r num">${f.unidades!=null?f.unidades.toLocaleString('es-CL'):'—'}</td><td>${pill(f)}</td>`
    : kind==='productos'
    ? `<td class="muted num">${f.fila}</td><td class="mono">${esc(f.sku)||'—'}</td><td>${esc(f.desc)||'—'}${f.cat||f.fam?`<div class="xs muted">${[f.cat,f.fam].filter(Boolean).map(esc).join(' › ')}</div>`:''}</td><td class="r num">${f.disp??'—'}</td><td class="r num">${f.precio!=null?clp(f.precio):'—'}</td><td class="r num muted">${f.precio!=null&&f.disp?clp(f.precio*f.disp):'—'}</td><td>${pill(f)}</td>`
    : `<td class="muted num">${f.fila}</td><td class="mono">${esc(f.codigo)||'—'}</td><td>${esc(f.nombre)||'—'}<div class="xs muted">${[f.rut,f.giro].filter(Boolean).map(esc).join(' · ')}</div></td><td class="small">${esc(f.dir)||'—'}${f.comuna?`<div class="xs muted">${esc(f.comuna)}</div>`:''}</td><td class="small">${esc(f.vnom)||'—'}<div class="xs muted">${esc(f.ruta||'')}</div></td><td class="small">${esc(textoDias(f.dias))}${f.juntas>1?`<div class="xs muted">${f.juntas} filas juntas</div>`:''}</td><td class="small">${f.credito?f.credito+' días':'Contado'}</td><td>${pill(f)}</td>`;
  return `<section class="card" id="imp-card">
    <div class="row between"><div><h2>Revisar antes de importar</h2><p class="small muted">${esc(imp.nombre)} · ${plural(filas.length,'fila')} con datos</p></div><button class="btn sm" type="button" data-a="cancelar-imp">Cancelar</button></div>
    <div><p class="lbl" style="margin-bottom:8px">Columnas del archivo</p><div class="form-grid">
      ${def.campos.map(([k,t,req])=>`<div class="field"><label for="map-${k}">${t}${req?'':' <span class="muted xs">(opcional)</span>'}</label><select class="input" id="map-${k}" data-map="${k}"><option value="-1" ${imp.map[k]<0?'selected':''}>${req?'Elegir columna…':(k==='disp'?'No viene (usar 1)':kind==='stock'?'No viene (usar el vendedor elegido)':'No viene en el Excel')}</option>${imp.headers.map((h,i)=>`<option value="${i}" ${imp.map[k]===i?'selected':''}>${esc(h||'Columna '+String.fromCharCode(65+i))}</option>`).join('')}</select></div>`).join('')}
      ${kind==='stock'?`<div class="field"><label for="imp-unidad">Las cantidades del archivo están en</label><select class="input" id="imp-unidad"><option value="display" ${imp.unidad==='display'?'selected':''}>Displays (cajas)</option><option value="un" ${imp.unidad==='un'?'selected':''}>Unidades</option></select></div>
      <div class="field"><label for="imp-vend">Cargar a (filas sin ruta)</label><select class="input" id="imp-vend">${DB.vendedores.filter(x=>x.activo!==false).map(x=>`<option value="${esc(x.id)}" ${imp.vendId===x.id?'selected':''}>${esc(x.nombre)}${x.ruta?' · '+esc(x.ruta):''}</option>`).join('')}</select></div>`:''}
      ${kind==='clientes'?`<div class="field"><label for="ruta-def">Ruta para filas sin ruta</label><select class="input" id="ruta-def">${DB.rutas.map(r=>`<option ${imp.rutaDef===r?'selected':''}>${esc(r)}</option>`).join('')}</select></div>`:''}
    </div></div>
    ${kind==='clientes'&&imp.map.dias<0&&imp.diaCols?.length?`<p class="small muted">Días de visita tomados de las columnas ${imp.diaCols.map(x=>esc(imp.headers[x[0]])).join(', ')} (X = visita ese día).</p>`:''}
    ${faltan.length?`<p class="notice">Falta indicar la columna de ${faltan.map(f=>f[1]).join(' y ')}.</p>`:''}
    <div class="grid-kpi">
      ${kind==='precios'?'':`<div class="kpi"><b style="color:var(--info-fg)">${c.nuevo}</b><span>Nuevos</span></div>`}
      <div class="kpi"><b style="color:var(--ok-fg)">${c.cambia}</b><span>Cambian</span></div>
      <div class="kpi"><b>${c.igual}</b><span>Sin cambios</span></div>
      <div class="kpi"><b style="color:var(--warn-strong)">${c.error}</b><span>Con error (no se importan)</span></div>
      ${c.omit?`<div class="kpi"><b>${c.omit}</b><span>${kind==='precios'?'No existen en la app (se ignoran)':'Descontinuados (omitidos)'}</span></div>`:''}
    </div>
    ${kind==='precios'||kind==='productos'?`<label class="check"><input type="checkbox" id="imp-ofauto" ${imp.ofAuto!==false?'checked':''}><span>Marcar como <b>oferta</b> los precios que bajaron (el precio anterior queda tachado como «antes»)${(()=>{ const nb = filas.filter(f=>f.baja||f.bajaP).length; return nb?` · <b>${plural(nb,'producto')}</b>`:''; })()}</span></label>`:''}
    ${kind==='productos'&&imp.map.estado>=0?`<label class="check"><input type="checkbox" id="imp-omitir" ${imp.omitirBaja!==false?'checked':''}>No cargar los productos marcados «DESCONTINUADO»</label>`:''}
    <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" style="margin-bottom:6px">${kind==='stock'?'Cómo aplicar el stock':'Si ya existe en la app'}</legend>
      ${def.politicas.map(([k,t])=>`<label class="check"><input type="radio" name="politica" value="${k}" ${imp.politica===k?'checked':''}>${t}</label>`).join('')}
    </fieldset>
    <div class="row between"><h3>Vista previa</h3><div class="seg"><button type="button" data-a="filtro-imp" data-v="0" aria-pressed="${!imp.soloErrores}">Todas</button><button type="button" data-a="filtro-imp" data-v="1" aria-pressed="${imp.soloErrores}">Solo errores (${c.error})</button></div></div>
    <div class="table-wrap"><table><thead><tr>${cab}</tr></thead><tbody>
      ${ver.map(f=>`<tr class="${f.estado==='error'?'err':''}">${fila(f)}</tr>`).join('')||'<tr><td colspan="7" class="muted">No hay filas para mostrar.</td></tr>'}
    </tbody></table></div>
    ${filas.length>300?'<p class="xs muted">Mostrando las primeras 300 filas.</p>':''}
    <div class="row between"><span class="small muted">${c.error?'Corrige las filas con error en tu Excel y vuelve a subirlo para incluirlas.':'Todo listo.'}</span>
    <button class="btn primary" type="button" data-a="importar" ${aImportar&&!faltan.length?'':'disabled'}>${kind==='precios'?'Actualizar '+(aImportar===1?'1 precio':aImportar+' precios'):'Importar '+aImportar+' '+(kind==='productos'||kind==='stock'?(aImportar===1?'producto':'productos'):(aImportar===1?'cliente':'clientes'))}</button></div>
  </section>`;
}
function leerArchivo(file, kind){
  if (!file) return;
  if (typeof XLSX==='undefined'){ toast('No se pudo cargar el lector de Excel. Usa la opción de pegar celdas.'); return; }
  const fr = new FileReader();
  fr.onload = e => {
    try {
      const bytes = new Uint8Array(e.target.result);
      let wb;
      if (/\.(csv|txt)$/i.test(file.name)){
        // CSV: probar UTF-8 y, si no corresponde, Windows-1252 (el formato típico de Excel en Chile)
        let texto;
        try { texto = new TextDecoder('utf-8',{fatal:true}).decode(bytes); } catch(_){ texto = new TextDecoder('windows-1252').decode(bytes); }
        wb = XLSX.read(texto.replace(/^﻿/,''), {type:'string', raw:true});
      } else wb = XLSX.read(bytes, {type:'array'});
      const ws = wb.Sheets[wb.SheetNames[0]];
      const r = leerFilas(XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''}), kind);
      if (!r){ toast('El archivo no tiene datos.'); return; }
      imp = Object.assign(r, {nombre:file.name+' · hoja "'+wb.SheetNames[0]+'"'}); render(); $('#imp-card')?.scrollIntoView({behavior:'smooth'});
    } catch(err){ toast('No se pudo leer el archivo. Revisa que sea .xlsx, .xls o .csv.'); }
  };
  fr.readAsArrayBuffer(file);
}
function leerPegado(kind){
  const t = $('#pegado-'+kind)?.value || '';
  const aoa = t.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split('\t'));
  if (!aoa.length){ toast('Pega primero las celdas copiadas desde Excel.'); return; }
  const r = leerFilas(aoa, kind); if (!r){ toast('No se reconocieron datos.'); return; }
  imp = Object.assign(r,{nombre:'Datos pegados'}); render(); $('#imp-card')?.scrollIntoView({behavior:'smooth'});
}
function importar(){
  const filas = evaluar(); let n=0, a=0, of=0;
  if (imp.kind==='stock'){
    filas.forEach(f=>{ if (f.estado!=='cambia') return; movStock(f.vid, f.sku, 'carga', f.nuevo-f.actual, 0, '', 'Excel '+(imp.politica==='sumar'?'ingreso ':'conteo ')+f.cant+(imp.unidad==='display'?' disp':' un')); n++; });
  } else if (imp.kind==='precios'){
    let of = 0; const auto = imp.ofAuto!==false;
    filas.forEach(f=>{ if (f.estado!=='cambia') return; const p = prod(f.sku); if (p){ if (aplicarPrecioNuevo(p, f.precio, auto)==='oferta') of++; p.editado = new Date().toISOString(); a++; } });
    const ign = filas.filter(f=>f.estado==='omit').length;
    if (of) DB.ultOfAuto = {fecha:new Date().toISOString(), n:of};
    guardar(); imp=null; render();
    toast('Listo: precio actualizado en '+plural(a,'producto')+'.'+(of?' '+(of===1?'1 producto bajó de precio y quedó en oferta.':of+' productos bajaron de precio y quedaron en oferta.'):'')+(ign?' '+plural(ign,'SKU')+' del archivo no existen en la app y se ignoraron.':''), 7000); return;
  } else if (imp.kind==='productos'){
    const marcarAlta = DB.productos.length>0;
    filas.forEach(f=>{
      if (f.estado==='nuevo'){ DB.productos.push(Object.assign({sku:f.sku,desc:f.desc,disp:f.disp,precio:f.precio}, marcarAlta?{alta:new Date().toISOString()}:{}, f.cat?{cat:f.cat}:{}, f.fam?{fam:f.fam}:{}, f.env?{env:f.env}:{}, f.venta&&f.venta!=='ambos'?{venta:f.venta}:{}, f.ean?{ean:f.ean}:{}, imp.map.disp>=0?{cajaOk:true}:{})); n++; }
      else if (f.estado==='cambia' && imp.politica!=='nada'){ const p = prod(f.sku);
        if (imp.politica==='precio'){ if (aplicarPrecioNuevo(p, f.precio, imp.ofAuto!==false)==='oferta') of++; } else if (imp.politica==='todo'){ Object.assign(p,{desc:f.desc,disp:f.disp}); if (aplicarPrecioNuevo(p, f.precio, imp.ofAuto!==false)==='oferta') of++; if (imp.map.disp>=0) p.cajaOk = true; if (f.env) p.env = f.env; if (f.venta){ if (f.venta==='ambos') delete p.venta; else p.venta = f.venta; } }
        if (f.cat) p.cat=f.cat; if (f.fam) p.fam=f.fam; if (f.ean) p.ean=f.ean; a++; }
    });
    DB.productos.sort((x,y)=>x.desc.localeCompare(y.desc,'es'));
  } else {
    filas.forEach(f=>{
      if (f.estado==='error') return;
      const ahora = new Date().toISOString();
      const d = {codigo:f.codigo,nombre:f.nombre,rut:f.rut,dir:f.dir,comuna:f.comuna,fono:f.fono,giro:f.giro,dias:f.dias,ruta:f.ruta,credito:f.credito,vendedorId:f.vendedorId,vendedorTxt:f.vendedorTxt,modificado:ahora};
      if (!DB.rutas.includes(f.ruta)) DB.rutas.push(f.ruta);
      if (f.estado==='nuevo'){ DB.clientes.push(Object.assign({id:uid(), creado:f.creado||ahora},d)); n++; }
      else if (f.estado==='cambia' && imp.politica==='completar'){ const ex = cli(f._ex); CAMPOS_COMPLETAR.forEach(([c])=>{ if (faltaDato(ex,c,d)) ex[c] = d[c]; }); if (!ex.creado) ex.creado = f.creado||ahora; ex.modificado = ahora; a++; }
      else if (f.estado==='cambia' && imp.politica!=='nada'){ const ex = cli(f._ex); Object.assign(ex, d); if (f.creado) ex.creado = f.creado; else if (!ex.creado) ex.creado = ahora; a++; }
    });
  }
  const tipo = imp.kind; guardar(); imp=null; render();
  if (of) DB.ultOfAuto = {fecha:new Date().toISOString(), n:of};
  toast(tipo==='stock' ? `Listo: stock cargado en ${plural(n,'producto')}.` : `Listo: ${plural(n,'nuevo')} y ${plural(a,'actualizado')} en ${tipo}.`+(of?(of===1?' 1 producto bajó de precio y quedó en oferta.':` ${of} productos bajaron de precio y quedaron en oferta.`):''), of?7000:2800);
}

