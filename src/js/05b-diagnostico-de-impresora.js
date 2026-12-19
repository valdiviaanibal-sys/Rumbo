/* ================= Diagnóstico de impresora (2.165) =================
   Al pasar a rumbo.avaldiviai.cl el teléfono trata la app como un sitio nuevo: el ícono viejo abre la dirección
   antigua (que redirige y queda fuera de la app), los enlaces se abren en el navegador predeterminado (Samsung
   Internet o el de WhatsApp no tienen Bluetooth web) y el permiso de la impresora hay que darlo de nuevo.
   · Diagnóstico paso a paso que dice exactamente qué falla y cómo arreglarlo.
   · Reconexión sin elegir de nuevo la impresora cuando Chrome lo permite (getDevices).
   · Si el Bluetooth directo falla, ofrece al instante RawBT o la impresión del teléfono, y recuerda la que funcionó. */
const impUA = () => navigator.userAgent || '';
function impNavegador(){
  const u = impUA();
  if (/SamsungBrowser/i.test(u)) return {id:'samsung', nom:'Samsung Internet', ble:false};
  if (/FBAN|FBAV|Instagram|Line\/|WhatsApp/i.test(u)) return {id:'inapp', nom:'el navegador interno de otra app (WhatsApp, Facebook…)', ble:false};
  if (/; wv\)/.test(u)) return {id:'webview', nom:'una vista web dentro de otra app', ble:false};
  if (/Firefox|FxiOS/i.test(u)) return {id:'firefox', nom:'Firefox', ble:false};
  if (/iPhone|iPad|iPod/i.test(u)) return {id:'ios', nom:'iPhone/iPad', ble:false};
  if (/EdgA|Edg\//i.test(u)) return {id:'edge', nom:'Edge', ble:true};
  if (/OPR\/|Opera/i.test(u)) return {id:'opera', nom:'Opera', ble:true};
  if (/Chrome\//i.test(u)) return {id:'chrome', nom:'Chrome', ble:true};
  return {id:'otro', nom:'este navegador', ble:false};
}
const impInstalada = () => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone===true; } catch(_){ return false; } };
const impDominioOk = () => !SITIO.dominios?.length || SITIO.dominios.includes(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let impDiag = null;
async function impDiagnosticar(){
  const nav = impNavegador(), R = [];
  const ok = (t, d) => R.push({k:'ok', t, d}), mal = (t, d, fix) => R.push({k:'mal', t, d, fix}), av = (t, d, fix) => R.push({k:'av', t, d, fix});
  if (enMarco) mal('Rumbo está dentro de otra página', 'Así el teléfono no deja usar Bluetooth.', 'Abre https://'+SITIO.dominios[0]+' directo en Chrome.');
  if (!impDominioOk()) mal('Estás en la dirección antigua', 'Abriste '+location.host+'. La app ahora vive en '+SITIO.dominios[0]+'.', 'Abre https://'+SITIO.dominios[0]+' en Chrome, instala la app (⋮ → Instalar aplicación) y borra el ícono viejo.');
  else ok('Dirección correcta', location.host);
  if (!window.isSecureContext) mal('La conexión no es segura (sin https)', 'El Bluetooth web exige https.', 'Abre https://'+SITIO.dominios[0]+'.');
  if (!nav.ble) mal('El navegador no tiene Bluetooth web', 'Estás usando '+nav.nom+'. Solo Chrome (o Edge) en Android puede conectarse directo a la impresora.', 'Abre https://'+SITIO.dominios[0]+' en Chrome, o usa «Imprimir con RawBT».');
  else if (!navigator.bluetooth) mal('Chrome no ofrece Bluetooth aquí', 'Puede ser una ventana del navegador abierta desde el ícono viejo, o Chrome desactualizado.', 'Abre https://'+SITIO.dominios[0]+' en Chrome, instala la app de nuevo y actualiza Chrome en Play Store.');
  else ok('Bluetooth web disponible', nav.nom);
  if (navigator.bluetooth?.getAvailability){ try { const a = await navigator.bluetooth.getAvailability(); a ? ok('Bluetooth del teléfono encendido', '') : mal('El Bluetooth del teléfono está apagado o sin permiso', 'El teléfono no deja usar Bluetooth.', 'Enciende el Bluetooth. En Ajustes → Apps → Chrome → Permisos, permite «Dispositivos cercanos» y «Ubicación».'); } catch(_){} }
  if (impInstalada()) ok('Abierta como app instalada', ''); else av('No está abierta como app instalada', 'Funciona igual en Chrome, pero el ícono viejo ya no sirve.', 'En Chrome: ⋮ → Instalar aplicación, y borra el ícono antiguo de la pantalla de inicio.');
  let previas = [];
  if (navigator.bluetooth?.getDevices){ try { previas = await navigator.bluetooth.getDevices(); } catch(_){} }
  if (BLE.dev) ok('Impresora conectada', BLE.dev.name||'Impresora');
  else if (previas.length) ok('Impresora autorizada en este sitio', previas.map(d=>d.name||'sin nombre').join(', '));
  else if (navigator.bluetooth) av('Falta autorizar la impresora en esta dirección', 'Las impresoras se autorizan por sitio: la que usabas en la dirección antigua hay que elegirla de nuevo una vez.', 'Toca «Conectar impresora», elige tu impresora en la lista y acepta.');
  av('Solo un teléfono o app a la vez', 'Si la impresora quedó conectada a RawBT, a otra app o a otro teléfono, Chrome no logra conectarse.', 'Cierra RawBT u otras apps de impresión, o apaga y prende la impresora.');
  impDiag = {fecha:new Date().toISOString(), R, nav, puedeBle: bleDisponible() && nav.ble && !!navigator.bluetooth};
  return impDiag;
}
function impDiagHtml(){
  if (!impDiag) return `<button class="btn" type="button" data-a="imp-diag">🔎 Revisar por qué no imprime</button>`;
  const d = impDiag, malos = d.R.filter(x=>x.k==='mal');
  return `<div class="impd" role="status"><div class="row between"><b>${malos.length?'Encontré '+plural(malos.length,'problema','problemas'):'Todo listo para imprimir por Bluetooth'}</b><button class="btn sm ghost" type="button" data-a="imp-diag">Revisar de nuevo</button></div>
    <ul>${d.R.map(x=>`<li class="${x.k}"><span class="impd-i" aria-hidden="true"></span><div><b>${esc(x.t)}</b>${x.d?`<span>${esc(x.d)}</span>`:''}${x.fix?`<em>${esc(x.fix)}</em>`:''}</div></li>`).join('')}</ul>
    ${!d.puedeBle?`<p class="small" style="margin:0"><b>Mientras tanto:</b> usa <b>Imprimir con RawBT</b> (app gratis de Play Store, imprime por Bluetooth normal) o <b>Imprimir desde el teléfono</b>.</p>`:''}
    <p class="xs muted" style="margin:0">${esc(location.host)} · ${esc(d.nav.nom)} · ${impInstalada()?'app instalada':'en el navegador'}</p></div>`;
}
/* reconectar sin mostrar la lista cuando Chrome recuerda la impresora (permiso del sitio) */
async function impReconectar(){
  if (BLE.dev || !navigator.bluetooth?.getDevices) return false;
  try {
    const ds = await navigator.bluetooth.getDevices(); if (!ds.length) return false;
    const dev = ds.find(d=>d.name && d.name===DB.impresora.nombre) || ds[0];
    BLE = {dev, car:null}; dev.addEventListener('gattserverdisconnected', ()=>{ BLE.car = null; });
    BLE.car = await bleCaracteristica(dev); return true;
  } catch(_){ BLE = {dev:null, car:null}; return false; }
}
/* panel cuando el Bluetooth directo no funciona: alternativas a un toque */
function impAlternativas(p, motivo, titulo){
  const via = DB.impresora.via;
  $('#panel-c').innerHTML = `<div class="fp-av impalt" role="alertdialog" aria-label="No se pudo imprimir por Bluetooth">
    <div class="fp-check info" aria-hidden="true"></div><h2>${esc(titulo||'No salió por Bluetooth')}</h2>
    <p class="small" style="margin:0;text-align:center">${esc(motivo||'')}</p>
    <a class="btn primary block" data-a="imp-via" data-v="rawbt" href="${esc(urlRawBT(p))}">🖨 Imprimir con RawBT</a>
    ${enMarco?'':`<button class="btn block" type="button" data-a="imp-via-sis" data-id="${esc(p.id)}">Imprimir desde el teléfono</button>`}
    ${bleDisponible()?`<button class="btn block" type="button" data-a="imp-reint" data-id="${esc(p.id)}">Reintentar por Bluetooth</button>`:''}
    <div class="impd-mini">${impDiagHtml()}</div>
    <p class="xs muted" style="margin:0">RawBT es una app gratis (Play Store) que imprime por Bluetooth normal: funciona aunque el navegador no tenga Bluetooth web.${via==='rawbt'?' Ya la usaste antes en este teléfono.':''}</p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" type="button" data-a="panel-cerrar">Cerrar</button></div></div>`;
  $('#panel').hidden = false;
  if (!impDiag) impDiagnosticar().then(()=>{ const m = document.querySelector('.impd-mini'); if (m) m.innerHTML = impDiagHtml(); });
}
