/* ================= Respaldo ================= */
/* 2.73: el respaldo lleva también las fotos de productos (miniaturas), para no perderlas al cambiar de teléfono */
function respaldoBlob(comp){ const ex = {}; if (Object.keys(FP).length) ex._fotos = FP; if (comp && Object.keys(comp).length) ex._comp = comp; return new Blob([Object.keys(ex).length ? JSON.stringify(Object.assign({}, DB, ex)) : JSON.stringify(DB)],{type:'application/json'}); }
async function restaurarFotos(fotos){ let n = 0; if (!fotos || typeof fotos!=='object') return 0; for (const [sku,d] of Object.entries(fotos)){ if (typeof d==='string' && /^data:image\//.test(d)){ try { await fpGuardar(sku, d); n++; } catch(_){} } } return n; }
function fotosZip(){ return cargarScript(CDN_ZIP).then(()=>{ const z = new JSZip(); Object.entries(FP).forEach(([sku,d])=>{ z.file(String(sku).replace(/[^\w.-]/g,'_')+'.jpg', d.split(',')[1], {base64:true}); }); return z.generateAsync({type:'blob'}); }); }
const nombreRespaldo = () => 'respaldo_ruta_app_'+(yo()?.ruta||'ruta')+'_'+hoy()+'.json';
function marcarRespaldo(){ DB.ultRespaldo = new Date().toISOString(); guardar(); }
async function hacerRespaldo(){
  if (enMarco) return toast('Desde este visor no se puede guardar. Abre la app desde su archivo o enlace.');
  const comp = await fotosComprobantes(), blob = respaldoBlob(comp);
  const nombre = nombreRespaldo(), f = new File([blob], nombre, {type:'application/json'});
  if (navigator.canShare && navigator.canShare({files:[f]})){
    try { await navigator.share({files:[f], title:nombre, text:'Respaldo Rumbo '+hoy()}); marcarRespaldo(); toast('Respaldo listo. Guárdalo en Drive o envíalo a tu correo.', 5000); return true; }
    catch(err){ if (err && err.name==='AbortError') return false; }
  }
  bajar(blob, nombre); marcarRespaldo(); toast('Respaldo descargado: '+nombre, 5000); return true;
}
/* Copias automáticas: una por día, guardadas en este teléfono (últimas 7). Se actualizan solas mientras usas la app.
   Sirven si algo se borra o se daña por error. No reemplazan el respaldo fuera del teléfono (Drive o correo). */
const COPIAS = (()=>{
  let dbp = null;
  function abrir(){ if (dbp) return dbp; dbp = new Promise(res=>{ try { const r = indexedDB.open('rumbo_copias',1); r.onupgradeneeded = () => r.result.createObjectStore('c'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch(e){ res(null); } }); return dbp; }
  async function op(modo, fn){ const db = await abrir(); if (!db) return null; return new Promise(res=>{ try { const t = db.transaction('c', modo), r = fn(t.objectStore('c')); t.oncomplete = () => res(r && 'result' in r ? r.result : true); t.onerror = () => res(null); t.onabort = () => res(null); } catch(e){ res(null); } }); }
  return { put:(k,v)=>op('readwrite',s=>s.put(v,k)), get:k=>op('readonly',s=>s.get(k)), keys:()=>op('readonly',s=>s.getAllKeys()), del:k=>op('readwrite',s=>s.delete(k)) };
})();
const COPIAS_MAX = 7;
let copiasLista = null, _copiaT = 0, _copiaUlt = 0;
const resumenDatos = d => ({cli:(d.clientes||[]).length, prod:(d.productos||[]).length, ped:(d.pedidos||[]).filter(p=>!p.anulado).length});
/* une dos historiales de recorrido sin perder puntos (por día, vendedor y hora) */
function unirTrazas(a, b){ const out = JSON.parse(JSON.stringify(a||{})); let n = 0;
  Object.entries(b||{}).forEach(([d, porV])=>{ const D = out[d] || (out[d] = {}); Object.entries(porV||{}).forEach(([vid, L])=>{ const cur = D[vid] || (D[vid] = []); const ya = new Set(cur.map(p=>p[0]+'|'+p[4]));
    (L||[]).forEach(p=>{ if (Array.isArray(p) && !ya.has(p[0]+'|'+p[4])){ cur.push(p); ya.add(p[0]+'|'+p[4]); n++; } }); cur.sort((x,y)=>x[0]-y[0]); }); });
  return {t:out, n}; }
async function recuperarTrazasDeCopias(aviso){
  try { const ks = (await COPIAS.keys()) || []; let tot = 0;
    for (const k of ks){ const c = await COPIAS.get(k); if (!c || !c.datos || c.datos.indexOf('"trazas"')<0) continue; let d; try { d = JSON.parse(c.datos); } catch(_){ continue; } if (!d.trazas) continue;
      const r = unirTrazas(DB.trazas, d.trazas); if (r.n){ DB.trazas = r.t; tot += r.n; } }
    if (tot){ trzPodar(); guardar(); if (['recorrido','mapa'].includes(vistaActual())) render(); }
    if (aviso) toast(tot ? 'Recuperé '+plural(tot,'punto')+' de recorrido desde las copias automáticas.' : 'No encontré recorridos que falten en las copias automáticas.', 5000);
    return tot; } catch(_){ if (aviso) toast('No pude revisar las copias automáticas.'); return 0; }
}
async function copiaAutomatica(){
  if (NUEVO || !puedeGuardar()) return false;
  _copiaUlt = Date.now();
  /* antes de pisar la copia más reciente, recupera recorridos que estén en ella y no en los datos actuales */
  try { const prev = await COPIAS.get('ultima'); if (prev && prev.datos && prev.datos.indexOf('"trazas"')>=0){ const d = JSON.parse(prev.datos); const r = unirTrazas(DB.trazas, d.trazas); if (r.n){ DB.trazas = r.t; try { DB._ts = Date.now(); guardarSeguro(JSON.stringify(DB)); } catch(_){} } } } catch(_){}
  const c = {fecha:new Date().toISOString(), datos:JSON.stringify(DB), n:resumenDatos(DB), ver:VERSION};
  const ks0 = (await COPIAS.keys()) || [];
  if (!ks0.includes(hoy())) await COPIAS.put(hoy(), c);   // copia del inicio del día: no se pisa durante el día
  const ok = await COPIAS.put('ultima', c);             // copia más reciente: se renueva cada 2 minutos
  if (!ok) return false;
  const ks = ((await COPIAS.keys()) || []).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
  for (const x of ks.slice(0, Math.max(0, ks.length-COPIAS_MAX))) await COPIAS.del(x);
  copiasLista = null; return true;
}
/* Se llama en cada guardado: como máximo una copia cada 2 minutos (y siempre la primera del día). */
function programarCopia(){
  if (_copiaT) return;
  const espera = Math.max(0, 120000 - (Date.now()-_copiaUlt));
  _copiaT = setTimeout(()=>{ _copiaT = 0; copiaAutomatica(); }, espera);
}
async function cargarCopias(){
  const ks = ((await COPIAS.keys()) || []).sort().reverse(), L = [];
  for (const k of ks){ const c = await COPIAS.get(k); if (c) L.push({k, fecha:c.fecha, n:c.n||{}}); }
  copiasLista = L; if (vistaActual()==='perfil') render();
}
function htmlCopias(){
  if (copiasLista===null){ cargarCopias(); return '<p class="xs muted">Buscando copias automáticas…</p>'; }
  const dias = copiasLista.filter(c=>c.k!=='deshacer' && c.k!=='ultima'), des = copiasLista.find(c=>c.k==='deshacer'), ult = copiasLista.find(c=>c.k==='ultima');
  if (ult) dias.unshift(ult);
  const hora = f => new Date(f).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
  return `<h3 style="margin:14px 0 4px;font-size:15px">Copias automáticas en este teléfono</h3>
    <p class="xs muted">Se guardan solas: una al empezar cada día (se conservan los últimos ${COPIAS_MAX} días) y la más reciente, que se renueva cada 2 minutos mientras usas la app. Sirven si algo se borra o se daña por error. Si pierdes el teléfono no sirven: para eso está el respaldo de arriba.</p>
    ${dias.length ? `<ul class="cob-lista">${dias.map(c=>`<li class="cbz"><div class="row between"><div><b>${c.k==='ultima'?'Más reciente':c.k===hoy()?'Inicio de hoy':'Inicio del '+esc(fechaDMA(c.k))}</b> <span class="xs muted">· ${c.k==='ultima'?esc(fechaCorta(c.fecha))+' ':''}${hora(c.fecha)}</span><div class="xs muted">${plural(c.n.cli||0,'cliente')} · ${plural(c.n.prod||0,'producto')} · ${plural(c.n.ped||0,'pedido')}</div></div>${esAdmin()?`<button class="btn sm" type="button" data-a="copia-restaurar" data-k="${esc(c.k)}">Volver a esta copia</button>`:''}</div></li>`).join('')}</ul>` : '<p class="small muted">Aún no hay copias. La primera se guarda en unos segundos.</p>'}
    ${esAdmin()?'':'<p class="xs muted">Para volver a una copia debe entrar un administrador.</p>'}
    ${des && esAdmin() ? `<div class="notice"><p class="small" style="margin:0 0 8px">Antes de la última restauración se guardaron tus datos (${hora(des.fecha)} · ${plural(des.n.ped||0,'pedido')}).</p><button class="btn sm" type="button" data-a="copia-restaurar" data-k="deshacer">Deshacer la restauración</button></div>` : ''}`;
}
async function restaurarCopia(k){
  const c = await COPIAS.get(k); if (!c) return toast('No encontré esa copia.');
  let nuevo; try { nuevo = migrar(JSON.parse(c.datos)); } catch(e){ return toast('La copia está dañada y no se puede usar.'); }
  if (!nuevo.ck.config) nuevo.ck.config = DB.ck.config;
  const quien = DB.actual;
  confirmar(k==='deshacer'?'Deshacer la restauración':'Volver a la copia', 'Se reemplazan los datos actuales por los de '+(k==='deshacer'?'antes de restaurar':k==='ultima'?'la copia más reciente':k===hoy()?'la copia del inicio de hoy':'la copia del inicio del '+fechaDMA(k))+' ('+plural(nuevo.clientes.length,'cliente')+', '+plural(nuevo.pedidos.filter(p=>!p.anulado).length,'pedido')+'). Los datos actuales quedan guardados por si quieres deshacerlo.', async ()=>{
    if (k!=='deshacer') await COPIAS.put('deshacer', {fecha:new Date().toISOString(), datos:JSON.stringify(DB), n:resumenDatos(DB), ver:VERSION});
    nuevo.trazas = unirTrazas(nuevo.trazas, DB.trazas).t;
    DB = nuevo; if (DB.vendedores.some(v=>v.id===quien)) DB.actual = quien;
    copiasLista = null; guardar(); render(); toast('Listo: datos restaurados.');
  }, 'Restaurar');
}
const diasSinRespaldo = () => DB.ultRespaldo ? Math.floor((Date.now()-new Date(DB.ultRespaldo).getTime())/DIA_MS) : null;

