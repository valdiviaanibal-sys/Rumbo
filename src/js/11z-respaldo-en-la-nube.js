/* ================= 2.131: Respaldo en la nube (Supabase, proyecto «rumbo») =================
   Cada cuenta (correo + clave) tiene una carpeta privada: nadie más la puede ver (reglas de acceso en el servidor).
   Se sube un archivo por día y por teléfono (AAAA-MM-DD_RUTA-xxxxxx.json) con todos los datos, fotos de productos y de
   comprobantes; durante el día se va actualizando. Se conservan los últimos NUBE_DIAS días de cada teléfono.
   2.182: cada teléfono tiene su propio archivo (antes compartían uno y el último en subir pisaba al otro), y un teléfono
   con datos de ejemplo no sube nada hasta que se elige recuperar o seguir.
   La sesión de la cuenta vive solo en este teléfono (no viaja en los respaldos).
   En el teléfono solo va la clave pública del proyecto: el acceso lo controla el servidor por cuenta. */
const NUBE = { url: 'https://oefyzfggniaqpxyftbyh.supabase.co', key: 'sb_publishable_CTGXIDVEXo32ybJkH6kDPA_6BoHKj6s', bucket: 'respaldos' };
const NUBE_DIAS = 30, NUBE_CADA = 15*60*1000, NUBE_SES = 'rumbo_nube';
let nubeSt = { ocupado: false, error: '', lista: null, pendiente: false, msg: '' };
function nubeSes(){ try { return JSON.parse(localStorage.getItem(NUBE_SES)||'null'); } catch(_){ return null; } }
function nubeGuardarSes(s){ try { if (s) localStorage.setItem(NUBE_SES, JSON.stringify(s)); else localStorage.removeItem(NUBE_SES); } catch(_){} }
function nubeErr(j, st){ const m = (j && (j.msg || j.error_description || j.message || j.error)) || '';
  if (/invalid login|invalid_grant|invalid credentials/i.test(m)) return 'Correo o clave incorrectos.';
  if (/not confirmed/i.test(m)) return 'Falta confirmar tu correo: abre el mensaje de Supabase que te llegó y toca el enlace.';
  if (/already registered|already been registered|user_already_exists/i.test(m)) return 'Ese correo ya tiene cuenta: usa «Entrar».';
  if (/password/i.test(m) && /least|short|weak/i.test(m)) return 'La clave debe tener al menos 8 caracteres.';
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos.';
  if (st===413 || /too large|exceeded/i.test(m)) return 'El respaldo es demasiado grande para la nube.';
  return m || ('Error '+(st||'de conexión')); }
async function nubeAuth(ruta, cuerpo){
  let r; try { r = await fetch(NUBE.url+'/auth/v1/'+ruta, { method:'POST', headers:{ apikey:NUBE.key, 'Content-Type':'application/json' }, body: JSON.stringify(cuerpo) }); }
  catch(_){ throw new Error('Sin conexión a internet.'); }
  const j = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(nubeErr(j, r.status));
  return j;
}
function nubeDeToken(j, email){ return { email: (j.user && j.user.email) || email, uid: j.user && j.user.id, at: j.access_token, rt: j.refresh_token, exp: Date.now() + (Number(j.expires_in)||3600)*1000, ult: (nubeSes()||{}).ult || null, tam: (nubeSes()||{}).tam || 0, auto: (nubeSes()||{}).auto !== false, decidir: !!(nubeSes()||{}).decidir }; }
function nubeDecidir(v){ const s = nubeSes(); if (s && !!s.decidir!==!!v) nubeGuardarSes({...s, decidir:!!v}); }
/* nombre fijo de este teléfono dentro de la cuenta (no viaja en los respaldos) */
function nubeTelefono(){ let t = lsLee('rumbo_telefono'); if (!/^[A-Z0-9]{1,8}-[a-z0-9]{6}$/.test(t||'')){ t = ((yo()?.ruta||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8)||'TEL')+'-'+(Math.random().toString(36)+'000000').slice(2,8); lsPon('rumbo_telefono', t); } return t; }
async function nubeEntrar(email, clave){
  const j = await nubeAuth('token?grant_type=password', { email, password: clave });
  const s = nubeDeToken(j, email); nubeGuardarSes(s); return s;
}
async function nubeCrear(email, clave){
  const j = await nubeAuth('signup', { email, password: clave });
  if (j.access_token){ const s = nubeDeToken(j, email); nubeGuardarSes(s); return { s }; }
  return { confirmar: true };   // el proyecto pide confirmar el correo
}
async function nubeToken(){
  const s = nubeSes(); if (!s) throw new Error('No has entrado a tu cuenta de respaldo.');
  if (s.exp - Date.now() > 60000) return s;
  try { const j = await nubeAuth('token?grant_type=refresh_token', { refresh_token: s.rt }); const n = { ...nubeDeToken(j, s.email), ult: s.ult, auto: s.auto }; nubeGuardarSes(n); return n; }
  catch(e){ if (/incorrect|invalid|not found|expired/i.test(e.message)){ nubeGuardarSes(null); throw new Error('Tu sesión de respaldo venció. Vuelve a entrar con tu correo y clave.'); } throw e; }
}
async function nubeApi(ruta, opt={}){
  const s = await nubeToken();
  let r; try { r = await fetch(NUBE.url+'/storage/v1/'+ruta, { ...opt, headers: { apikey:NUBE.key, Authorization:'Bearer '+s.at, ...(opt.headers||{}) } }); }
  catch(_){ throw new Error('Sin conexión a internet.'); }
  if (!r.ok){ const j = await r.json().catch(()=>({})); throw new Error(nubeErr(j, r.status)); }
  return r;
}
async function nubeListar(){
  const s = await nubeToken();
  const r = await nubeApi('object/list/'+NUBE.bucket, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ prefix: s.uid+'/', limit: 1000, sortBy: { column:'name', order:'desc' } }) });
  const L = await r.json();
  return (Array.isArray(L) ? L : []).filter(o=>/^\d{4}-\d{2}-\d{2}(_[A-Z0-9]{1,8}-[a-z0-9]{6})?\.json$/.test(o.name)).map(o=>({ k: o.name.slice(0,-5), dia: o.name.slice(0,10), tel: o.name.slice(11,-5), fecha: o.updated_at || o.created_at, tam: (o.metadata && o.metadata.size) || 0 })).sort((a,b)=>b.dia.localeCompare(a.dia) || String(b.fecha||'').localeCompare(String(a.fecha||'')));
}
/* Sube el respaldo de hoy (reemplaza el de hoy si ya había) y borra los de hace más de NUBE_DIAS días */
async function nubeSubir(motivo){
  if (nubeSt.ocupado) return false;
  const s0 = nubeSes(); if (!s0 || !puedeGuardar() || NUEVO) return false;
  if (s0.decidir && motivo!=='manual') return false;   /* hay respaldos por recuperar: no se sube nada hasta elegir */
  nubeSt.ocupado = true; nubeSt.error = ''; nubeSt.pendiente = false;   /* lo que cambie durante la subida queda pendiente para la próxima */
  try {
    const s = await nubeToken();
    const comp = await fotosComprobantes(), blob = respaldoBlob(comp);
    await nubeApi('object/'+NUBE.bucket+'/'+s.uid+'/'+hoy()+'_'+nubeTelefono()+'.json', { method:'POST', headers:{ 'Content-Type':'application/json', 'x-upsert':'true', 'cache-control':'no-cache' }, body: blob });
    const n = { ...(nubeSes()||s), ult: new Date().toISOString(), tam: blob.size }; nubeGuardarSes(n);
    /* cuenta como respaldo fuera del teléfono (sin disparar otro respaldo) */
    DB.ultRespaldo = n.ult; DB._ts = Date.now(); guardarSeguro(JSON.stringify(DB));
    try { const L = await nubeListar(); nubeSt.lista = L; const tel = nubeTelefono(), viejos = L.filter(o=>o.tel===tel).slice(NUBE_DIAS).map(o=>s.uid+'/'+o.k+'.json');
      if (viejos.length) await nubeApi('object/'+NUBE.bucket, { method:'DELETE', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ prefixes: viejos }) }); } catch(_){}
    if (motivo==='manual') toast('Respaldo guardado en la nube ('+nubeTam(blob.size)+').', 4000);
    return true;
  } catch(e){ nubeSt.pendiente = true; nubeSt.error = e.message; if (motivo==='manual') toast('No se pudo respaldar en la nube: '+e.message, 7000); return false; }
  finally { nubeSt.ocupado = false; if (['perfil','inicio'].includes(vistaActual())) try { render(); } catch(_){} }
}
async function nubeBajar(dia){
  const s = await nubeToken();
  const r = await nubeApi('object/authenticated/'+NUBE.bucket+'/'+s.uid+'/'+dia+'.json', { cache:'no-store' });
  return r.text();
}
/* Restaurar: mismo criterio que restaurar desde archivo (solo administrador, o en un teléfono nuevo con datos de ejemplo) */
async function nubeRestaurar(k){
  const dia = k.slice(0,10);
  if (!esAdmin() && !(DB.ejemplo || !DB.pedidos.length)) return toast('Solo un administrador puede restaurar un respaldo.');
  let texto; try { toast('Descargando respaldo…'); texto = await nubeBajar(k); } catch(e){ return toast('No se pudo descargar: '+e.message, 7000); }
  let crudo, nuevo; try { crudo = JSON.parse(texto); } catch(_){ return toast('El respaldo está dañado y no se puede usar.'); }
  { const mal = motivoRespaldoMalo(crudo); if (mal) return toast('Ese respaldo no se puede usar. No se cambió nada.', 6000); }
  const fotos = crudo._fotos, comp = crudo._comp; delete crudo._fotos; delete crudo._comp;
  try { nuevo = migrar(crudo); } catch(_){ return toast('El respaldo está dañado y no se puede usar.'); }
  if (!nuevo.ck.config) nuevo.ck.config = DB.ck.config;
  confirmar('Restaurar desde la nube', 'Se reemplazan los datos de este teléfono por el respaldo del '+fechaDMA(dia)+' ('+plural(nuevo.clientes.length,'cliente')+', '+plural(nuevo.productos.length,'producto')+', '+plural((nuevo.pedidos||[]).length,'pedido')+'). Antes se guarda una copia por si quieres deshacer.', async ()=>{
    await reemplazarDatos(nuevo); render();
    await restaurarFotos(fotos);
    await guardarComprobantes(comp);
    render(); toast(modo()==='login' ? 'Listo: tus datos están en este teléfono. Entra con tu usuario de siempre.' : 'Listo: datos restaurados desde la nube.', 6000);
  }, 'Restaurar');
}
/* Automático: marca cambios en cada guardado; sube si hay cambios y pasaron NUBE_CADA, al cerrar la jornada y al salir de la app */
function nubeMarcarCambio(){ const s = nubeSes(); if (s && s.auto !== false) nubeSt.pendiente = true; }
function nubeQuizas(espera){ const s = nubeSes(); if (!s || s.auto === false || !nubeSt.pendiente || nubeSt.ocupado || !navigator.onLine) return;
  const ult = s.ult ? Date.parse(s.ult) : 0; if (Date.now() - ult >= espera) nubeSubir('auto'); }
setInterval(()=>nubeQuizas(NUBE_CADA), 60000);
document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState==='hidden') nubeQuizas(5*60*1000); });
window.addEventListener('online', ()=>nubeQuizas(NUBE_CADA));
function nubeTam(b){ return b>=1048576 ? (b/1048576).toFixed(1).replace('.',',')+' MB' : Math.max(1,Math.round(b/1024))+' KB'; }
function nubeEstadoCorto(){ const s = nubeSes(); if (!s) return ''; return s.ult ? 'En la nube hace '+tiempoDesde(s.ult) : 'Nube: sin respaldo aún'; }
function htmlListaNube(L){ const mio = lsLee('rumbo_telefono'); return `<ul class="nb-l">${L.map(o=>`<li><div><b>${o.dia===hoy()?'Hoy':esc(fechaDMA(o.dia))}${o.tel?' · '+esc(o.tel.split('-')[0]):''}</b><span class="xs muted">${o.fecha?esc(fechaHoraCorta(o.fecha)):''}${o.tam?' · '+nubeTam(o.tam):''}${o.tel?(o.tel===mio?' · este teléfono':' · otro teléfono'):''}</span></div><button class="btn sm" type="button" data-a="nube-restaurar" data-k="${esc(o.k)}">Restaurar</button></li>`).join('')}</ul>`; }
function cardNube(){
  const s = nubeSes(), oc = nubeSt.ocupado;
  if (!s) return `<section class="card nube"><div class="nb-h"><span class="nb-ic" aria-hidden="true">☁️</span><div><h2>Respaldo en la nube</h2><p class="xs muted">Tus datos se respaldan solos en internet, en un espacio privado de tu cuenta. Si pierdes o cambias el teléfono, entras con tu correo y clave y los recuperas.</p></div></div>
    <form id="f-nube" class="nb-f" autocomplete="on"><div class="field"><label for="nb-mail">Correo</label><input class="input" id="nb-mail" type="email" autocomplete="username" inputmode="email" required value="${esc(nubeSt.mail||'')}"></div>
      <div class="field"><label for="nb-clave">Clave (mínimo 8 caracteres)</label><input class="input" id="nb-clave" type="password" autocomplete="current-password" minlength="8" required value="${esc(nubeSt.clave||'')}"></div>
      <div class="row"><button class="btn primary" type="submit" data-v="entrar" ${oc?'disabled':''}>Entrar</button><button class="btn" type="submit" data-v="crear" ${oc?'disabled':''}>Crear cuenta</button></div></form>
    ${nubeSt.msg?`<p class="notice small" role="status">${esc(nubeSt.msg)}</p>`:''}${nubeSt.error?`<p class="nb-err small" role="alert">${esc(nubeSt.error)}</p>`:''}
    <p class="xs muted">Usa la misma cuenta en todos tus teléfonos. Cada teléfono guarda su propio respaldo, sin reemplazar el de los demás.</p></section>`;
  const L = nubeSt.lista;
  if (L===null && !oc && navigator.onLine){ nubeSt.lista = []; nubeListar().then(x=>{ nubeSt.lista = x; if (vistaActual()==='perfil') render(); }).catch(e=>{ nubeSt.error = e.message; nubeSt.lista = null; if (vistaActual()==='perfil') render(); }); }
  return `<section class="card nube"><div class="nb-h"><span class="nb-ic ok" aria-hidden="true">☁️</span><div><h2>Respaldo en la nube</h2><p class="xs muted">${esc(s.email)} · ${s.auto!==false?'automático':'solo manual'}</p></div></div>
    ${s.decidir?`<div class="notice small" role="status" style="display:grid;gap:8px"><span><b>Tu cuenta tiene respaldos y este teléfono está con datos de ejemplo.</b> Restaura el que necesites de la lista. Mientras no elijas, no se sube nada.</span><button class="btn sm" type="button" data-a="nube-seguir" style="justify-self:start">Seguir con los datos de este teléfono</button></div>`:''}
    <div class="nb-st ${s.ult?'ok':''}"><b>${oc?'Respaldando…':s.ult?'Último respaldo: hace '+esc(tiempoDesde(s.ult)):'Aún sin respaldo en la nube'}</b><span class="xs">${s.ult?esc(fechaHoraCorta(s.ult))+(s.tam?' · '+nubeTam(s.tam):''):'Toca «Respaldar ahora» para el primero.'}${nubeSt.pendiente&&!oc?' · hay cambios por subir':''}</span></div>
    ${nubeSt.error?`<p class="nb-err small" role="alert">${esc(nubeSt.error)}</p>`:''}
    <div class="row"><button class="btn primary" type="button" data-a="nube-subir" ${oc?'disabled':''}>Respaldar ahora</button><button class="btn" type="button" data-a="nube-auto">${s.auto!==false?'Pausar automático':'Activar automático'}</button></div>
    <p class="xs muted">${s.auto!==false?'Se respalda solo: cada 15 minutos si hubo cambios, al cerrar la jornada y al salir de la app (con internet). ':''}Se guardan los últimos ${NUBE_DIAS} días de cada teléfono, uno por día.</p>
    <details class="nb-lista" ${s.decidir?'open':''}><summary class="small"><b>Respaldos en la nube</b> ${Array.isArray(L)&&L.length?'· '+L.length:''}</summary>
      ${!Array.isArray(L)?'<p class="xs muted">No se pudo cargar la lista.</p>':!L.length?'<p class="xs muted">Todavía no hay respaldos.</p>':htmlListaNube(L)}
      <div class="row" style="margin-top:8px"><button class="btn sm ghost" type="button" data-a="nube-lista">Actualizar lista</button></div></details>
    <button class="lnk xs" type="button" data-a="nube-salir">Salir de la cuenta en este teléfono</button></section>`;
}
async function nubeForm(f, accion){
  const mail = f.querySelector('#nb-mail').value.trim(), clave = f.querySelector('#nb-clave').value;
  nubeSt.mail = mail; nubeSt.clave = ''; nubeSt.error = ''; nubeSt.msg = '';
  if (!/^\S+@\S+\.\S+$/.test(mail)){ nubeSt.error = 'Escribe un correo válido.'; return render(); }
  if (clave.length < 8){ nubeSt.error = 'La clave debe tener al menos 8 caracteres.'; return render(); }
  nubeSt.ocupado = true; render();
  try {
    if (accion==='crear'){ const r = await nubeCrear(mail, clave); if (r.confirmar){ nubeSt.msg = 'Cuenta creada. Te llegó un correo de Supabase: toca «Confirm your mail» y luego vuelve aquí y toca «Entrar».'; return; } }
    else await nubeEntrar(mail, clave);
    nubeDecidir(!!DB.ejemplo);   /* hasta saber si hay respaldos, los datos de ejemplo no se suben */
    nubeSt.lista = await nubeListar();
    if (DB.ejemplo && nubeSt.lista.length){ toast('Encontré '+plural(nubeSt.lista.length,'respaldo')+' en tu cuenta. Elige cuál restaurar.', 6000); return; }
    nubeDecidir(false); nubeSt.ocupado = false; nubeSt.pendiente = true;
    toast('Cuenta de respaldo lista. Subiendo el primer respaldo…', 4000);
    await nubeSubir('auto');
  } catch(e){ nubeSt.error = e.message; }
  finally { nubeSt.ocupado = false; render(); }
}
/* lo escrito en correo y clave sobrevive a los redibujos automáticos de la pantalla (la clave solo en memoria) */
document.addEventListener('input', e=>{ const t = e.target; if (t.id==='nb-mail') nubeSt.mail = t.value; else if (t.id==='nb-clave') nubeSt.clave = t.value; });
