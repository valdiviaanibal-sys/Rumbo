/* ================= 2.182: Protección de los datos =================
   1) Si los datos guardados están dañados, se usa la otra copia (memoria principal, espejo o copias automáticas) y se avisa.
      Si ninguna sirve, NO se abren datos de ejemplo encima: se muestra una pantalla para recuperarlos y no se guarda nada.
   2) Una sola ventana a la vez: la última que se abre queda activa y la anterior deja de guardar, para que no se pisen.
   3) Una acción que está en curso no se puede repetir con un segundo toque. */
const KEY_VENT = 'rumbo_ventana', KEY_MARCA = 'rumbo_hay_datos', KEY_BV = 'rumbo_bienvenida';
let RESCATE = null;      // {tipo:'recuperado', de, fecha} o {tipo:'bloqueado', danado}
let NUEVO = false;       // teléfono nuevo: muestra la pantalla de primer uso
let INACTIVA = false;
const VENTANA = Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const lsLee = k => { try { return localStorage.getItem(k); } catch(_){ return null; } };
const lsPon = (k,v) => { try { localStorage.setItem(k,v); } catch(_){} };

function tomarVentana(){ lsPon(KEY_VENT, VENTANA); }
function ventanaActiva(){ if (INACTIVA) return false; const d = lsLee(KEY_VENT); if (d && d!==VENTANA){ inactivarVentana(); return false; } return true; }
function inactivarVentana(){
  if (INACTIVA) return; INACTIVA = true;
  const o = document.createElement('div'); o.id = 'otra-ventana'; o.className = 'overlay';
  o.innerHTML = '<div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="ov-t" aria-describedby="ov-p"><h2 id="ov-t">Rumbo está abierto en otra ventana</h2><p id="ov-p" class="muted">Para que no se pierda ninguna venta, solo una ventana puede guardar a la vez. Lo que registraste aquí ya está guardado.</p><button class="btn primary block" type="button" id="ov-usar">Usar Rumbo aquí</button></div>';
  document.body.appendChild(o); o.querySelector('#ov-usar').onclick = ()=>location.reload(); o.querySelector('#ov-usar').focus();
}
window.addEventListener('storage', e=>{ if (e.key===KEY_VENT && e.newValue && e.newValue!==VENTANA) inactivarVentana(); });
document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState==='visible') ventanaActiva(); });
window.addEventListener('pageshow', e=>{ if (e.persisted) ventanaActiva(); });
/* mientras no haya datos sanos, o si otra ventana tomó el control, no se escribe nada */
const puedeGuardar = () => !(RESCATE && RESCATE.tipo==='bloqueado') && !(NUEVO && !bvSt.login) && ventanaActiva();

const _enCurso = new Set();
async function unaVez(clave, fn){ if (_enCurso.has(clave)) return; _enCurso.add(clave); try { return await fn(); } finally { _enCurso.delete(clave); } }
const conLimite = (p, ms, siNo=null) => Promise.race([p, new Promise(r=>setTimeout(()=>r(siNo), ms))]);

const pareceDatos = x => !!x && typeof x==='object' && !Array.isArray(x) && Array.isArray(x.vendedores) && Array.isArray(x.clientes) && Array.isArray(x.pedidos);
function leerDatos(texto){ const x = JSON.parse(texto); if (!pareceDatos(x)) throw new Error('Datos sin la forma esperada'); return migrar(x); }
/* Revisa un archivo de respaldo antes de reemplazar nada. Devuelve '' si sirve, o el motivo en palabras simples. */
function motivoRespaldoMalo(x){
  if (!x || typeof x!=='object' || Array.isArray(x)) return 'El archivo no es un respaldo de Rumbo.';
  if (!Array.isArray(x.vendedores) || !Array.isArray(x.clientes) || !Array.isArray(x.productos)) return 'El archivo no es un respaldo de Rumbo: parece de otra app.';
  if (!x.vendedores.length) return 'El respaldo no tiene ningún usuario: no se puede usar.';
  return '';
}
async function copiaSana(){
  const ks = (await COPIAS.keys()) || [], orden = ['ultima'].concat(ks.filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse());
  for (const k of orden){ if (!ks.includes(k)) continue; const c = await COPIAS.get(k); if (!c || !c.datos) continue;
    try { const d = leerDatos(c.datos); if (!d.ejemplo) return {k, fecha:c.fecha, d}; } catch(_){} }
  return null;
}
async function cargar(){
  const ls = lsLee(KEY), C = [ALMA_INI, ls].filter(s=>typeof s==='string' && s).sort((a,b)=>tsDe(b)-tsDe(a));
  let malo = '';
  for (const s of C){
    try { DB = leerDatos(s); if (malo){ RESCATE = {tipo:'recuperado', de:'la segunda copia del teléfono', fecha:DB._ts ? new Date(DB._ts).toISOString() : ''}; guardar(); } if (migroProd){ migroProd = false; guardar(); } return; }
    catch(e){ if (!malo) malo = s; regError('Datos dañados al abrir: '+(e && e.message), 'largo '+s.length); }
  }
  if (malo) await ALMA.poner(KEY+'_danado', malo);   // se conserva por si se puede reparar a mano
  const c = await copiaSana();
  if (c){ DB = c.d; migroProd = false; RESCATE = {tipo:'recuperado', de:'la copia automática', fecha:c.fecha}; guardar(); return; }
  if (malo || lsLee(KEY_MARCA)){ DB = migrar({}); migroProd = false; RESCATE = {tipo:'bloqueado', danado:!!malo}; return; }
  DB = migrar(ejemplo()); NUEVO = !lsLee(KEY_BV);
}
function avisoRescate(){
  if (!RESCATE || RESCATE.tipo!=='recuperado') return '';
  return `<div class="alerta" role="alert"><b>Recuperamos tus datos</b><span>Los datos guardados estaban dañados y Rumbo abrió ${esc(RESCATE.de)}${RESCATE.fecha?' ('+esc(fechaHoraCorta(RESCATE.fecha))+')':''}. Revisa que estén tus últimas ventas y cobros.</span><button class="btn primary" type="button" data-a="rescate-ok" style="align-self:flex-start">Ya lo revisé</button></div>`;
}

/* ===== Primer uso y recuperación ===== */
let bvSt = {paso:'', login:false};   // login:true = se abrió desde «Iniciar sesión», con datos ya guardados
const marcaRumbo = () => `<div class="brand"><span class="brand-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M16.9 7.1 13.4 13.4 10.6 10.6Z" fill="#F25C05"/><path d="M7.1 16.9 10.6 10.6 13.4 13.4Z" fill="currentColor"/></svg></span>Rumbo <span class="ver">v${VERSION}</span></div>`;
const bvFlecha = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const bvOpcion = (a, t, d, pri) => `<button class="bv-op${pri?' pri':''}" type="button" data-a="${a}"><span><b>${t}</b><small>${d}</small></span>${bvFlecha}</button>`;
function vBienvenida(){
  const malo = modo()==='rescate', rec = bvSt.paso==='recuperar' || malo;
  const hero = malo ? ['Tus datos no se pudieron abrir.','No se borró ni se cambió nada. Elige cómo recuperarlos.'] : rec ? ['Trae tus datos a este teléfono.','Desde tu cuenta en la nube o desde un archivo de respaldo.'] : ['Bienvenido a Rumbo.','Tu ruta del día, cliente por cliente.'];
  return `<div class="auth-wrap"><div class="auth-hero">${marcaRumbo()}<h2>${hero[0]}</h2><p>${hero[1]}</p></div>
  <div class="auth-body"><div class="card auth-card" id="bv">${rec ? bvRecuperar(malo) : `<h1>¿Cómo quieres empezar?</h1>
    ${bvOpcion('bv-recuperar','Recuperar mis datos','Ya usaba Rumbo en otro teléfono',true)}
    ${bvOpcion('bv-cero','Empezar de cero','Creas el administrador y cargas tus productos')}
    ${bvOpcion('bv-ejemplo','Mirar con datos de ejemplo','Para conocer la app; después se borran')}`}</div></div></div>`;
}
function bvRecuperar(malo){
  const s = nubeSes(), oc = nubeSt.ocupado, L = nubeSt.lista;
  return `${malo?`<h1>Recuperar mis datos</h1>
      ${bvOpcion('bv-reintentar','Intentar abrirlos de nuevo','A veces basta con volver a abrir',true)}${RESCATE.danado?bvOpcion('bv-bajar-danado','Guardar el archivo dañado','Sirve para intentar repararlo a mano'):''}`:'<h1>Recuperar mis datos</h1>'}
    <section class="bv-sec" aria-label="Desde la nube"><h2>Desde la nube</h2>
      ${!s?`<form id="f-bv-nube" class="nb-f" autocomplete="on"><div class="field"><label for="nb-mail">Correo de tu cuenta de respaldo</label><input class="input" id="nb-mail" type="email" autocomplete="username" inputmode="email" required value="${esc(nubeSt.mail||'')}"></div>
        <div class="field"><label for="nb-clave">Clave</label><input class="input" id="nb-clave" type="password" autocomplete="current-password" minlength="8" required value="${esc(nubeSt.clave||'')}"></div>
        <button class="btn primary block" type="submit" ${oc?'disabled':''}>${oc?'Entrando…':'Ver mis respaldos'}</button></form>`
      : `<p class="small muted">${esc(s.email)}</p>${oc?'<p class="small">Buscando respaldos…</p>':!Array.isArray(L)?'<button class="btn" type="button" data-a="nube-lista-ver">Ver mis respaldos</button>':L.length?htmlListaNube(L.slice(0,12)):'<p class="notice small">Esta cuenta todavía no tiene respaldos.</p>'}
        <button class="lnk xs" type="button" data-a="bv-otra-cuenta">Usar otra cuenta</button>`}
      ${nubeSt.error?`<p class="nb-err small" role="alert">${esc(nubeSt.error)}</p>`:''}</section>
    <section class="bv-sec" aria-label="Desde un archivo"><h2>Desde un archivo</h2><p class="small muted">El que guardaste en Drive, en tu correo o en Descargas (respaldo_ruta_app_….json).</p>
      <label class="btn block" for="respaldo-subir">Elegir archivo</label></section>
    <button class="btn ghost sm" type="button" data-a="${malo?'bv-cero':'bv-volver'}" style="align-self:center">${malo?'No tengo respaldo: empezar de cero':'Volver'}</button>`;
}
async function bvEntrarNube(f){
  const mail = f.querySelector('#nb-mail').value.trim(), clave = f.querySelector('#nb-clave').value;
  nubeSt.mail = mail; nubeSt.clave = ''; nubeSt.error = ''; nubeSt.ocupado = true; render();
  try { await nubeEntrar(mail, clave); nubeDecidir(true); nubeSt.lista = await nubeListar(); }
  catch(e){ nubeSt.error = e.message; }
  finally { nubeSt.ocupado = false; render(); }
}
function salirDeBienvenida(){ NUEVO = false; bvSt = {paso:'', login:false}; lsPon(KEY_BV, '1'); }
async function bvAccion(a){
  if (a==='bv-recuperar'){ bvSt = {paso:'recuperar', login:!NUEVO}; NUEVO = true; render(); window.scrollTo(0,0); return; }
  if (a==='bv-volver'){ if (bvSt.login) NUEVO = false; bvSt = {paso:'', login:false}; render(); return; }
  if (a==='bv-ejemplo'){ salirDeBienvenida(); guardar(); render(); return; }
  if (a==='bv-reintentar'){ location.reload(); return; }
  if (a==='bv-otra-cuenta'){ nubeGuardarSes(null); nubeSt.lista = null; nubeSt.error = ''; render(); return; }
  if (a==='bv-bajar-danado'){ const t = await ALMA.leer(KEY+'_danado'); if (t) bajar(new Blob([t],{type:'application/json'}), 'datos_danados_rumbo_'+hoy()+'.json'); else toast('No encontré el archivo dañado.'); return; }
  if (a==='bv-cero'){
    const ir = ()=>{ RESCATE = null; salirDeBienvenida(); DB = migrar({rutas:['C88','C89','C90']}); migroProd = false; SES = null; guardarSes(); guardar(); carro = null; imp = null; render(); };
    if (modo()==='rescate') confirmar('Empezar de cero', 'Se parte sin clientes, productos ni ventas. Hazlo solo si no tienes ningún respaldo: los datos dañados dejan de usarse.', ir, 'Empezar de cero');
    else ir();
  }
}
/* Deja los datos nuevos como los datos de este teléfono (archivo, nube o copia), guardando antes los actuales para deshacer */
async function reemplazarDatos(nuevo){
  const bloq = RESCATE && RESCATE.tipo==='bloqueado';
  if (!bloq && (!NUEVO || bvSt.login)) await COPIAS.put('deshacer', {fecha:new Date().toISOString(), datos:JSON.stringify(DB), n:resumenDatos(DB), ver:VERSION});
  const quien = DB.actual; nuevo.trazas = unirTrazas(nuevo.trazas, DB.trazas).t;
  RESCATE = null; salirDeBienvenida(); migroProd = false;
  DB = nuevo; if (DB.vendedores.some(v=>v.id===quien)) DB.actual = quien;
  copiasLista = null; nubeDecidir(false); guardar();
}
async function guardarComprobantes(comp){ let k = 0; if (comp && typeof comp==='object') for (const [id,d] of Object.entries(comp)){ if (typeof d==='string' && /^data:image\//.test(d)){ try { await FOTOS.put(id, d); k++; } catch(_){} } } return k; }
function subirRespaldo(archivo){
  const fr = new FileReader();
  fr.onerror = ()=>toast('No se pudo leer el archivo. Descárgalo de nuevo e inténtalo otra vez.', 6000);
  fr.onload = ev=>{
    let crudo; try { crudo = JSON.parse(ev.target.result); } catch(_){ return toast('El archivo está dañado o no es un respaldo de Rumbo.', 6000); }
    const mal = motivoRespaldoMalo(crudo); if (mal) return toast(mal+' No se cambió nada.', 7000);
    const fotos = crudo._fotos, comp = crudo._comp; delete crudo._fotos; delete crudo._comp;
    let nuevo; try { nuevo = migrar(crudo); } catch(_){ return toast('El respaldo está dañado y no se puede usar. No se cambió nada.', 7000); }
    if (!nuevo.ck.config) nuevo.ck.config = DB.ck.config;
    if (!esAdmin() && !(modo()!=='app' && (DB.ejemplo || !DB.pedidos.length))) return toast('Solo un administrador puede restaurar un respaldo.');
    confirmar('Restaurar respaldo', 'Se reemplazan los datos actuales por los del archivo ('+plural(nuevo.clientes.length,'cliente')+', '+plural(nuevo.productos.length,'producto')+', '+plural((nuevo.pedidos||[]).length,'pedido')+'). Antes se guarda una copia por si quieres deshacer.', async ()=>{
      await reemplazarDatos(nuevo); render();
      const n = await restaurarFotos(fotos), k = await guardarComprobantes(comp);
      render(); toast('Respaldo restaurado'+(n||k?' con '+[n?plural(n,'foto')+' de productos':'', k?plural(k,'comprobante')+' con foto':''].filter(Boolean).join(' y '):'')+'.', 5000);
    }, 'Restaurar');
  };
  fr.readAsText(archivo);
}
/* ===== Estado del respaldo, a la vista en Inicio ===== */
function chipRespaldo(){
  if (DB.ejemplo) return '';
  const u = DB.ultRespaldo ? new Date(DB.ultRespaldo) : null, d = u ? Math.round((new Date(hoy()+'T12:00') - new Date(fechaLocal(DB.ultRespaldo)+'T12:00'))/DIA_MS) : null;
  const t = d===null ? 'Sin respaldo' : d<=0 ? 'Respaldado hoy '+hora(DB.ultRespaldo) : d===1 ? 'Respaldado ayer' : 'Sin respaldo hace '+plural(d,'día');
  return `<a class="pill resp-chip ${d!==null && d<=1 ? 'ok' : 'warn'}" href="#perfil" aria-label="${esc(t)}. Ir a Perfil y respaldo">${esc(t)}</a>`;
}
