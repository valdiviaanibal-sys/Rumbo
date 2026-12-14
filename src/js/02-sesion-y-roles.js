/* ================= Sesión y roles ================= */
const KEY_SES = 'rumbo_v1_sesion', KEY_INT = 'rumbo_v1_intentos';
let SES = null, INTENTOS = {};
const hashPin = (salt, pin) => sha256(salt+':'+String(pin).trim().toUpperCase());
const pinValido = pin => /^[A-Za-z0-9]{3,12}$/.test(pin);
// Código de recuperación del administrador: 12 caracteres, se muestra una sola vez y se guarda solo su huella (hash)
const REC_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function nuevoCodigoRec(){ const a = new Uint32Array(12); crypto.getRandomValues(a); return Array.from(a, n=>REC_ABC[n % REC_ABC.length]).join(''); }
const fmtRec = c => c.replace(/(.{4})(?=.)/g,'$1-');
const limpiaRec = c => String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
let olvido = false, codigoNuevo = null;
const slugUsuario = n => norm(String(n).split(' ').slice(0,2).join('')).slice(0,16) || 'usuario';
function leerSes(){ try { const s = JSON.parse(localStorage.getItem(KEY_SES)||'null'); if (s) SES = s; INTENTOS = JSON.parse(localStorage.getItem(KEY_INT)||'{}'); } catch(e){} }
function guardarSes(){ try { if (SES) localStorage.setItem(KEY_SES, JSON.stringify(SES)); else localStorage.removeItem(KEY_SES); localStorage.setItem(KEY_INT, JSON.stringify(INTENTOS)); } catch(e){} }
const sesionUser = () => { const u = SES && SES.dia===hoy() ? vend(SES.uid) : null; return u && u.activo ? u : null; };
const esAdmin = () => sesionUser()?.rol==='admin';
const hayAdmin = () => DB.vendedores.some(v=>v.rol==='admin' && v.pinHash && v.activo);
const modo = () => !hayAdmin() ? 'setup' : !sesionUser() ? 'login' : 'app';
const SOLO_ADMIN = ['productos','vendedores'];
function msgCk(){ return hoyDia()===1 ? 'Hoy es lunes: debes realizar el Check List Flota antes de abrir la ruta.' : 'No se realizó el Check List Flota de esta semana (corresponde el lunes). Debes hacerlo antes de abrir la ruta.'; }
function vLogin(){
  try { localStorage.removeItem('rumbo_v1_ultimo'); } catch(e){}
  return `<div class="auth-wrap"><div class="auth-hero"><div class="brand"><span class="brand-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><path d="M7 18h6.5a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7H17"/></svg></span>Rumbo <span class="ver">v${VERSION}</span></div><h2>Tu ruta del día, cliente por cliente.</h2><p>Pedidos, cobros, abastecimiento y Check List Flota en un solo lugar.</p><svg class="trazo" viewBox="0 0 300 200" fill="none" aria-hidden="true"><path d="M10 180 C 80 180, 60 110, 130 110 S 200 40, 290 30" stroke="var(--ink-line)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="10" cy="180" r="7" fill="var(--ink-ok)"/><circle cx="130" cy="110" r="7" fill="var(--ink-ok)"/><circle cx="205" cy="62" r="7" fill="var(--ink-fg)"/><circle cx="290" cy="30" r="7" fill="var(--ink-dot)"/></svg></div><div class="auth-body"><div class="card auth-card">
    <h1>Iniciar sesión</h1>
    <form id="f-login" style="display:flex;flex-direction:column;gap:14px">
      <div class="field"><label for="l-usuario">Usuario</label><input class="input" id="l-usuario" autocomplete="off" autocapitalize="characters" value="" required></div>
      <div class="field"><label for="l-pin">Contraseña</label><input class="input" id="l-pin" type="password" autocomplete="new-password" autocapitalize="characters" maxlength="12" required></div>
      <p class="small" id="l-error" style="color:var(--warn-strong)" role="alert"></p>
      <button class="btn primary block" type="submit">Entrar</button>
    </form>
    <button class="btn ghost sm" type="button" data-a="olvido" aria-expanded="${olvido}" style="align-self:center">¿Olvidaste tu contraseña?</button>
    ${olvido?`<section class="rec" aria-label="Recuperar contraseña">
      <p class="small"><b>Solo el administrador puede restablecer contraseñas.</b></p>
      <ul class="small muted rec-l"><li><b>Vendedor:</b> pídeselo al administrador. Él lo hace en <i>Más → Vendedores → Restablecer contraseña</i>.</li>
      <li><b>Administrador:</b> si hay otro administrador, pídeselo a él. Si no, usa tu código de recuperación (lo generaste en Perfil).</li></ul>
      <form id="f-recup" style="display:flex;flex-direction:column;gap:12px">
        <div class="field"><label for="r-usuario">Usuario del administrador</label><input class="input" id="r-usuario" autocapitalize="none" autocomplete="username"></div>
        <div class="field"><label for="r-codigo">Código de recuperación</label><input class="input tnum" id="r-codigo" autocapitalize="characters" autocomplete="off" placeholder="XXXX-XXXX-XXXX"></div>
        <div class="field"><label for="r-pin">Contraseña nueva (3 a 12 letras o números)</label><input class="input" id="r-pin" type="password" maxlength="12" autocomplete="new-password"></div>
        <div class="field"><label for="r-pin2">Repite la contraseña nueva</label><input class="input" id="r-pin2" type="password" maxlength="12" autocomplete="new-password"></div>
        <p class="small" id="r-error" style="color:var(--warn-strong)" role="alert"></p>
        <button class="btn block" type="submit">Cambiar contraseña y entrar</button>
      </form></section>`:''}
    <p class="xs muted">Si no tienes tu usuario o contraseña, pídeselos al administrador. La sesión dura hasta el final del día.</p>
    ${DB.ejemplo || !DB.pedidos.length ? `<div class="notice small" style="display:grid;gap:8px"><span><b>¿Vienes de otro teléfono o de la versión anterior?</b> Trae tus usuarios, clientes y ventas con tu archivo de respaldo. <b>¿Respaldas en la nube?</b> Entra con un usuario de ejemplo (admin / 1234) y ve a Más → Perfil y respaldo → Respaldo en la nube → Restaurar.</span><label class="btn sm" for="respaldo-subir" style="justify-self:start">Restaurar respaldo</label><input type="file" id="respaldo-subir" accept=".json,application/json" hidden></div>` : ''}
  </div></div></div>`;
}
function vSetup(){
  return `<div class="auth-wrap"><div class="auth-hero"><div class="brand"><span class="brand-mark" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="6" r="2.2"/><path d="M7 18h6.5a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7H17"/></svg></span>Rumbo <span class="ver">v${VERSION}</span></div><h2>Bienvenido a Rumbo.</h2><p>Crea el administrador para empezar. Después cargas productos, clientes y rutas.</p><svg class="trazo" viewBox="0 0 300 200" fill="none" aria-hidden="true"><path d="M10 180 C 80 180, 60 110, 130 110 S 200 40, 290 30" stroke="var(--ink-line)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="10" cy="180" r="7" fill="var(--ink-ok)"/><circle cx="130" cy="110" r="7" fill="var(--ink-ok)"/><circle cx="205" cy="62" r="7" fill="var(--ink-fg)"/><circle cx="290" cy="30" r="7" fill="var(--ink-dot)"/></svg></div><div class="auth-body"><div class="card auth-card">
    <h1>Crear administrador</h1>
    <p class="small muted">Es la primera vez que se usa Rumbo en este equipo. El administrador carga productos y clientes, crea las rutas y entrega a cada vendedor su usuario y contraseña.</p>
    <form id="f-setup" style="display:flex;flex-direction:column;gap:14px">
      <div class="field"><label for="s-nombre">Nombre completo</label><input class="input" id="s-nombre" required></div>
      <div class="field"><label for="s-usuario">Usuario</label><input class="input" id="s-usuario" autocapitalize="none" autocomplete="username" placeholder="Ej: avaldivia" required></div>
      <div class="field"><label for="s-pin">Contraseña (3 a 12 letras o números)</label><input class="input" id="s-pin" type="password" maxlength="12" autocomplete="new-password" required></div>
      <div class="field"><label for="s-pin2">Repite la contraseña</label><input class="input" id="s-pin2" type="password" maxlength="12" autocomplete="new-password" required></div>
      <p class="small" id="s-error" style="color:var(--warn-strong)" role="alert"></p>
      <button class="btn primary block" type="submit">Crear y entrar</button>
    </form></div></div></div>`;
}
function entrar(u){
  SES = {uid:u.id, dia:hoy()}; DB.actual = u.id; delete INTENTOS[norm(u.usuario)]; guardarSes(); guardar();
  carro = null; restaurarBorrador(); abSel = null; todasRutas = u.rol==='admin';
  location.hash = u.rol==='admin' ? '#dashboard' : '#inicio'; render();
  if (u.ruta && ckObligatorio() && !checklistSemana()) confirmar('Check List Flota pendiente', msgCk(), ()=>irA('checklist'), 'Ir al check list', 'Después');
}

