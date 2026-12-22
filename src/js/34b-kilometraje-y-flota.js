/* ================= 2.146: Kilometraje confiable y flota =================
   - El odómetro del Check List se valida contra el último registrado PARA ESA PATENTE (no por vendedor):
     tiene que ser mayor (bloquea si es igual o menor). Un salto mayor a lo normal (FLOTA_SALTO km por semana)
     pide escribir el motivo (no bloquea: puede ser un viaje real).
   - Foto del tablero opcional, guardada en el teléfono y en los respaldos.
   - El administrador puede corregir una lectura equivocada; queda registrado quién, cuándo y por qué.
   - Panel «Flota y kilometraje»: último km por camión, km por semana, ritmo, y la próxima mantención
     (del campo del formulario) con proyección de fecha y avisos en Inicio. */
const FLOTA_SALTO = () => Number(DB.flota?.salto) || 2000;      // km por semana antes de pedir motivo
const FLOTA_MANT_AVISO = () => Number(DB.flota?.aviso) || 1000; // km antes de la mantención para avisar
let ckOdoFoto = null, flotaCorr = null, flotaVer = null;
const normPat = v => String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const kmDe = v => { const n = parseInt(String(v??'').replace(/\D/g,''),10); return n>0 ? n : null; };
const kmTxt = n => n==null ? '—' : n.toLocaleString('es-CL')+' km';
const RE_ODO = /od[oó]metro|kilometraje/i, RE_MANT = /mantenci/i, RE_PAT = /patente/i;
const esQOdo = q => RE_ODO.test(q.titulo) && !RE_MANT.test(q.titulo);
const qDe = re => preguntasCk().find(q=>re===RE_ODO ? esQOdo(q) : re.test(q.titulo));
function respDe(h, re){ const rs = Array.isArray(h?.respuestas) ? h.respuestas : Object.values(h?.respuestas||{}).filter(x=>x && typeof x==='object'); const r = rs.find(r=>re===RE_ODO ? (RE_ODO.test(r.titulo||'') && !RE_MANT.test(r.titulo||'')) : re.test(r.titulo||'')); return r ? r.valor : ''; }
/* Todas las lecturas de odómetro (de cualquier vendedor), con la corrección del administrador aplicada */
function lecturasKm(){
  return (DB.ck.historial||[]).map(h=>{
    const kmO = kmDe(respDe(h, RE_ODO)); if (!kmO && !h.kmCorr) return null;
    return { h, id:h.id, fecha:h.fecha, vid:h.vendedorId, pat:normPat(h.patNorm || respDe(h, RE_PAT)), km: h.kmCorr ? h.kmCorr.km : kmO, kmOrig:kmO, prox:kmDe(respDe(h, RE_MANT)), corr:h.kmCorr||null, foto:h.odoFotoId||null, motivo:h.kmMotivo||'' };
  }).filter(Boolean).sort((a,b)=>b.fecha.localeCompare(a.fecha));
}
function patenteActual(){
  const q = qDe(RE_PAT), el = q && document.getElementById('ck-'+q.id);
  if (el && el.value) return normPat(el.value);
  const l = lecturasKm().find(x=>x.vid===DB.actual); return l ? l.pat : '';
}
function ultimaKm(pat, sinId){ return lecturasKm().find(l=>l.pat===pat && l.id!==sinId) || null; }
function validarKm(pat, km){
  if (!km) return { estado:'vacio' };
  const u = pat ? ultimaKm(pat) : null; if (!u) return { estado:'primero', km };
  const dif = km - u.km, dias = Math.max(1, Math.round((Date.now() - Date.parse(u.fecha))/DIA_MS)), lim = Math.round(FLOTA_SALTO() * Math.max(1, dias/7));
  if (dif <= 0) return { estado:'bajo', km, u, dif, dias };
  if (dif > lim) return { estado:'salto', km, u, dif, dias, lim };
  return { estado:'ok', km, u, dif, dias };
}
function quienV(id){ const v = (DB.vendedores||[]).find(x=>x.id===id); return v ? (v.ruta?'Ruta '+v.ruta:v.nombre) : ''; }
function kmInfoHtml(valor){
  const pat = patenteActual(), v = validarKm(pat, kmDe(valor));
  const ult = v.u || (pat ? ultimaKm(pat) : null);
  const base = ult ? `Último de ${esc(pat)}: <b>${kmTxt(ult.km)}</b> · ${esc(fechaCorta(ult.fecha))}${quienV(ult.vid)?' · '+esc(quienV(ult.vid)):''}` : (pat ? `Primer registro de ${esc(pat)}.` : 'Escribe la patente para comparar con el último registro de ese camión.');
  if (v.estado==='bajo') return `<div class="km-i mal" role="alert"><b>${v.dif===0?'Es el mismo kilometraje de la vez anterior':'Es menor que el último registrado'}</b><span>${base}. El odómetro tiene que ser mayor. Si el anterior estaba mal, pide al administrador que lo corrija en «Flota y kilometraje».</span></div>`;
  if (v.estado==='salto') return `<div class="km-i salto" role="alert"><b>+${v.dif.toLocaleString('es-CL')} km en ${plural(v.dias,'día')}: más de lo normal</b><span>${base}. Lo habitual es hasta ${v.lim.toLocaleString('es-CL')} km en ese tiempo. Revisa el número o escribe el motivo (por ejemplo, viaje a Puerto Natales).</span>
    <label class="lbl" for="ck-km-motivo" style="margin-top:6px">Motivo del salto <span class="muted xs">(obligatorio)</span></label><textarea class="input" id="ck-km-motivo" rows="2" maxlength="160"></textarea></div>`;
  if (v.estado==='ok') return `<div class="km-i ok"><b>+${v.dif.toLocaleString('es-CL')} km desde el último registro</b><span>${base} (${plural(v.dias,'día')}).</span></div>`;
  return `<div class="km-i"><span>${base}</span></div>`;
}
function campoOdo(q){
  const id = 'ck-'+q.id, req = q.req?' <span class="muted xs">(obligatoria)</span>':'';
  return `<div class="q q-odo"><label class="lbl" for="${id}">${esc(q.titulo)}${req}</label>
    <input class="input num" type="text" inputmode="numeric" id="${id}" name="${id}" autocomplete="off" placeholder="Ej: 125.430">
    <div id="ck-km-info">${kmInfoHtml('')}</div>
    <div class="ck-odo-foto"><label class="btn sm" for="ck-odo-file">📷 ${ckOdoFoto?'Cambiar foto del tablero':'Foto del tablero'} <span class="muted xs">(opcional)</span></label><input type="file" id="ck-odo-file" accept="image/*" capture="environment" hidden>
      ${ckOdoFoto?`<img src="${ckOdoFoto}" alt="Foto del odómetro" class="odo-mini"><button class="btn sm ghost" type="button" data-a="ck-odo-quitar">Quitar</button>`:''}</div></div>`;
}
/* Validación al guardar el Check List: devuelve null si está bien, o el texto del problema */
function ckValidarKm(f){
  const q = qDe(RE_ODO); if (!q) return null;
  const el = f.querySelector('#ck-'+q.id), km = kmDe(el && el.value);
  if (!km){ el?.focus(); return 'Escribe el odómetro solo con números (por ejemplo 125430).'; }
  const v = validarKm(patenteActual(), km);
  if (v.estado==='bajo'){ el.focus(); return 'El odómetro ('+kmTxt(km)+') tiene que ser mayor que el último de esta patente ('+kmTxt(v.u.km)+').'; }
  if (v.estado==='salto' && !((f.querySelector('#ck-km-motivo')||{}).value||'').trim()){ (f.querySelector('#ck-km-motivo')||el).focus(); return 'Son +'+v.dif.toLocaleString('es-CL')+' km: escribe el motivo del salto.'; }
  return null;
}
async function ckGuardarExtrasKm(h, f){
  const q = qDe(RE_ODO); if (!q) return;
  h.patNorm = patenteActual();
  const m = ((f.querySelector('#ck-km-motivo')||{}).value||'').trim(); if (m) h.kmMotivo = m;
  if (ckOdoFoto){ const id = 'odo-'+h.id; try { await FOTOS.put(id, ckOdoFoto); h.odoFotoId = id; } catch(_){} ckOdoFoto = null; }
}
/* ---------- Estadísticas por camión ---------- */
function flotaPatentes(){
  const L = lecturasKm(), por = {};
  L.forEach(l=>{ if (l.pat) (por[l.pat] ||= []).push(l); });
  return Object.entries(por).map(([pat, ls])=>{
    const asc = ls.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)), ult = asc[asc.length-1];
    const ven = asc.slice(-9), d0 = ven[0], dias = Math.max(1, (Date.parse(ult.fecha)-Date.parse(d0.fecha))/DIA_MS);
    const kmDia = ven.length>1 ? Math.max(0,(ult.km - d0.km))/dias : null;
    const tramos = asc.slice(-9).map((l,i,a)=>i ? { fecha:l.fecha, km:l.km - a[i-1].km, dias:Math.max(1,Math.round((Date.parse(l.fecha)-Date.parse(a[i-1].fecha))/DIA_MS)) } : null).filter(Boolean);
    const prox = ls.find(l=>l.prox)?.prox || null, falta = prox ? prox - ult.km : null;
    const diasMant = falta!=null && kmDia>0 ? Math.round(Math.max(0,falta)/kmDia) : null;
    const estado = falta==null ? 'sin' : falta<0 ? 'atrasada' : falta<=FLOTA_MANT_AVISO() ? 'pronto' : 'ok';
    return { pat, ult, lecturas:ls, kmDia, kmSem: kmDia!=null ? Math.round(kmDia*7) : null, tramos, prox, falta, diasMant, estado, vids:[...new Set(ls.map(l=>l.vid))] };
  }).sort((a,b)=>({atrasada:0,pronto:1,ok:2,sin:3}[a.estado]-{atrasada:0,pronto:1,ok:2,sin:3}[b.estado]) || a.pat.localeCompare(b.pat));
}
function flotaMias(){ const F = flotaPatentes(); return esAdmin() ? F : F.filter(x=>x.vids.includes(DB.actual)); }
function barrasKm(tramos){
  if (!tramos.length) return '';
  const max = Math.max(...tramos.map(t=>t.km), 1), W = 100/tramos.length;
  return `<div class="fl-bars" role="img" aria-label="Kilómetros entre cada check list">${tramos.map(t=>{ const h = Math.max(4, Math.round(t.km/max*100)), alto = t.km > FLOTA_SALTO()*Math.max(1,t.dias/7);
    return `<div class="fl-bar${alto?' alto':''}" style="width:${W}%"><span class="fl-v">${t.km>=1000?(t.km/1000).toFixed(1).replace('.',',')+'k':t.km}</span><i style="height:${h}%"></i><span class="fl-f">${esc(fechaDM(t.fecha))}</span></div>`; }).join('')}</div>`;
}
const EST_MANT = { atrasada:['Mantención atrasada','#B42318'], pronto:['Mantención pronto','#B45309'], ok:['Al día','#0F7A55'], sin:['Sin próxima mantención','#475467'] };
function cardFlota(){
  const F = flotaMias(); if (!F.length) return '';
  const ab = (()=>{ try { return localStorage.getItem(KEY+'_pl_flota')!=='0'; } catch(_){ return true; } })();
  return `<details class="card pleg-f flota" data-pl="flota"${ab?' open':''}><summary><span class="te-t"><b>🚚 Flota y kilometraje</b><span class="xs muted">${plural(F.length,'camión','camiones')}${F.some(x=>x.estado==='atrasada'||x.estado==='pronto')?' · '+F.filter(x=>x.estado==='atrasada'||x.estado==='pronto').length+' con mantención próxima':''}</span></span></summary>
    ${F.map(x=>{ const [et,ec] = EST_MANT[x.estado], ver = flotaVer===x.pat;
      return `<article class="fl-c" style="--c:${ec}"><header class="fl-h"><div><b class="fl-pat">${esc(x.pat)}</b><span class="xs muted">${x.vids.map(quienV).filter(Boolean).map(esc).join(' · ')}</span></div><span class="vx-est" style="--c:${ec}">${et}</span></header>
        <div class="fl-k"><div><span>Odómetro</span><b>${kmTxt(x.ult.km)}</b><small>${esc(fechaCorta(x.ult.fecha))}</small></div><div><span>Ritmo</span><b>${x.kmSem!=null?x.kmSem.toLocaleString('es-CL')+' km':'—'}</b><small>por semana</small></div>
          <div><span>Próx. mantención</span><b>${x.prox?kmTxt(x.prox):'—'}</b><small>${x.falta==null?'pídela en el Check List':x.falta<0?'pasada por '+(-x.falta).toLocaleString('es-CL')+' km':'faltan '+x.falta.toLocaleString('es-CL')+' km'+(x.diasMant!=null?' · ≈ '+plural(x.diasMant,'día'):'')}</small></div></div>
        ${barrasKm(x.tramos)}
        <button class="lnk xs" type="button" data-a="fl-ver" data-k="${esc(x.pat)}" aria-expanded="${ver}">${ver?'Ocultar lecturas':'Ver lecturas'+(esAdmin()?' y corregir':'')} (${x.lecturas.length})</button>
        ${ver?`<ul class="fl-l">${x.lecturas.map(l=>`<li><div class="fl-li"><span><b>${kmTxt(l.km)}</b>${l.corr?` <s class="muted">${kmTxt(l.kmOrig)}</s>`:''}</span><span class="xs muted">${esc(fechaCorta(l.fecha))} ${hora(l.fecha)} · ${esc(quienV(l.vid)||'')}</span>
            ${l.corr?`<span class="xs fl-corr">✏️ Corregido por ${esc((DB.vendedores.find(v=>v.id===l.corr.por)||{}).nombre||'administrador')} el ${esc(fechaCorta(l.corr.fecha))}: ${esc(l.corr.motivo)}</span>`:''}${l.motivo?`<span class="xs muted">Motivo del salto: ${esc(l.motivo)}</span>`:''}</div>
            <div class="fl-la">${l.foto?`<button class="btn sm ghost" type="button" data-a="fl-foto" data-k="${esc(l.foto)}">📷 Foto</button>`:''}${esAdmin()?`<button class="btn sm ghost" type="button" data-a="fl-corr" data-id="${esc(l.id)}">Corregir</button>`:''}</div>
            ${flotaCorr===l.id?`<form id="f-fl-corr" class="fl-cf" data-id="${esc(l.id)}"><div class="field"><label for="fl-km">Kilometraje correcto</label><input class="input num" id="fl-km" inputmode="numeric" value="${l.km}"></div><div class="field"><label for="fl-mot">Motivo de la corrección</label><input class="input" id="fl-mot" maxlength="120" placeholder="Ej: se escribió un cero de más"></div><div class="row"><button class="btn primary sm" type="submit">Guardar corrección</button><button class="btn sm" type="button" data-a="fl-corr" data-id="">Cancelar</button></div></form>`:''}</li>`).join('')}</ul>`:''}
      </article>`; }).join('')}
    ${esAdmin()?`<div class="fl-cfg"><label for="fl-salto">Pedir motivo si sube más de</label><input class="input num" id="fl-salto" inputmode="numeric" value="${FLOTA_SALTO()}"><span>km por semana · avisar mantención</span><input class="input num" id="fl-aviso" inputmode="numeric" value="${FLOTA_MANT_AVISO()}"><span>km antes</span></div>`:''}
  </details>`;
}
/* Aviso en Inicio: mantención atrasada o próxima de los camiones que manejas (todos, si eres administrador) */
function tareaMantencion(){
  try { const F = flotaMias().filter(x=>x.estado==='atrasada'||x.estado==='pronto'); if (!F.length) return null;
    const x = F[0];
    return ['', '🔧 '+(F.length>1?F.length+' camiones con mantención próxima. ':'')+'Camión '+x.pat+': '+(x.falta<0?'mantención atrasada por '+(-x.falta).toLocaleString('es-CL')+' km':'mantención en '+x.falta.toLocaleString('es-CL')+' km'+(x.diasMant!=null?' (≈ '+plural(x.diasMant,'día')+')':''))+'.', '#checklist', 'Ver flota']; } catch(_){ return null; }
}
/* Eventos propios */
document.addEventListener('input', e=>{
  const q = (typeof DB!=='undefined' && DB) ? qDe(RE_ODO) : null; if (!q) return;
  const qp = qDe(RE_PAT);
  if (e.target.id==='ck-'+q.id || (qp && e.target.id==='ck-'+qp.id)){
    const box = document.getElementById('ck-km-info'), inp = document.getElementById('ck-'+q.id);
    if (box && inp){ const mot = (document.getElementById('ck-km-motivo')||{}).value; box.innerHTML = kmInfoHtml(inp.value); const m2 = document.getElementById('ck-km-motivo'); if (m2 && mot) m2.value = mot; }
  }
  if (e.target.id==='fl-salto' || e.target.id==='fl-aviso'){ const n = kmDe(e.target.value); if (n){ DB.flota = {...(DB.flota||{}), [e.target.id==='fl-salto'?'salto':'aviso']: n}; guardar(); } }
});
document.addEventListener('change', async e=>{
  if (e.target.id!=='ck-odo-file') return; const file = e.target.files && e.target.files[0]; if (!file) return;
  try { ckOdoFoto = await comprimir(file); const box = e.target.closest('.ck-odo-foto'); if (box) box.outerHTML = campoOdoFotoHtml(); toast('Foto del tablero lista. Se guarda con el Check List.'); }
  catch(err){ toast(err.message||'No se pudo leer la foto.'); }
});
function campoOdoFotoHtml(){ return `<div class="ck-odo-foto"><label class="btn sm" for="ck-odo-file">📷 ${ckOdoFoto?'Cambiar foto del tablero':'Foto del tablero'} <span class="muted xs">(opcional)</span></label><input type="file" id="ck-odo-file" accept="image/*" capture="environment" hidden>${ckOdoFoto?`<img src="${ckOdoFoto}" alt="Foto del odómetro" class="odo-mini"><button class="btn sm ghost" type="button" data-a="ck-odo-quitar">Quitar</button>`:''}</div>`; }
