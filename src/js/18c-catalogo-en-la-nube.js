/* ================= 2.153 · Catálogo web que se publica solo (nube de Rumbo) =================
   Sin claves de GitHub: el catálogo se sube a la nube de Rumbo (Supabase, espacio público «catalogos») con la misma
   cuenta del respaldo. Solo el dueño del catálogo puede publicar en su carpeta (regla del servidor).
   rumbo.avaldiviai.cl/catalogo/ lee siempre la última versión, con el mismo QR.
   2.155: se publica solo apenas cambian precios, stock u ofertas (12 segundos después del último cambio, para juntar
   una carga de varios productos en una sola subida),
   y también con el botón «Publicar catálogo». */
const CATNUBE = { bucket:'catalogos', archivo:'catalogo.txt', espera:12*1000, revisar:6*1000 };
let catNubeSt = { ocupado:false, error:'', ok:'', ultimoIntento:0 };
async function catNubeSlug(s){
  if (DB.catWeb?.slug && DB.catWeb.slugUid === s.uid) return DB.catWeb.slug;
  const r = await fetch(NUBE.url+'/rest/v1/catalogo_publico?select=slug&limit=1', { headers:{ apikey:NUBE.key, Authorization:'Bearer '+s.at } });
  const j = await r.json().catch(()=>[]);
  if (!r.ok || !j.length) throw new Error('Tu cuenta de la nube todavía no tiene un catálogo asignado. Pídeselo al administrador.');
  DB.catWeb = {...(DB.catWeb||{}), slug:j[0].slug, slugUid:s.uid}; guardar();
  return j[0].slug;
}
const catNubeUrl = slug => NUBE.url+'/storage/v1/object/public/'+CATNUBE.bucket+'/'+slug+'/'+CATNUBE.archivo;
function catNubeOpciones(){
  if (!catSt) catSt = catDefaults();
  const base = {...(DB.catWeb?.o || catOpciones()), clienteId:null};
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  if (!base.vence || new Date(base.vence+'T23:59:59') < hoy){ const d = new Date(Date.now()+7*DIA_MS); base.vence = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  return base;
}
async function catNubePublicar(o, auto){
  if (catNubeSt.ocupado) return false;
  const s0 = nubeSes(); if (!s0){ if (!auto) toast('Entra a tu cuenta de la nube en Perfil → Respaldo en la nube para publicar el catálogo.', 6000); return false; }
  catNubeSt = {...catNubeSt, ocupado:true, error:'', ok:'', ultimoIntento:Date.now()}; if (!auto) render();
  try {
    const s = await nubeToken(), slug = await catNubeSlug(s);
    o = o || catNubeOpciones();
    const html = htmlCatalogo(o);
    const r = await fetch(NUBE.url+'/storage/v1/object/'+CATNUBE.bucket+'/'+slug+'/'+CATNUBE.archivo, { method:'POST',
      headers:{ apikey:NUBE.key, Authorization:'Bearer '+s.at, 'Content-Type':'text/plain;charset=UTF-8', 'x-upsert':'true', 'cache-control':'max-age=30' }, body: html });
    if (!r.ok){ const j = await r.json().catch(()=>({})); throw new Error(r.status===403 || /row-level|policy/i.test(j.message||'') ? 'Tu cuenta no tiene permiso para publicar este catálogo.' : nubeErr(j, r.status)); }
    fetch(NUBE.url+'/rest/v1/catalogo_publico?slug=eq.'+encodeURIComponent(slug), { method:'PATCH', headers:{ apikey:NUBE.key, Authorization:'Bearer '+s.at, 'Content-Type':'application/json', Prefer:'return=minimal' }, body: JSON.stringify({ publicado:new Date().toISOString() }) }).catch(()=>{});
    catWebMarcar(html, o); DB.catWeb.o = {...o, clienteId:null}; DB.catWeb.publicado = DB.catWeb.subido; DB.catWeb.nube = true; guardar();
    catNubeSt = {...catNubeSt, ocupado:false, ok: auto ? 'Publicado solo a las '+fechaHoraCorta(new Date().toISOString()).split(' ').pop()+'.' : 'Catálogo publicado. Tus clientes ya ven la versión nueva con el mismo QR.'};
    if (!auto) toast('Catálogo publicado ✓', 4000);
    if (location.hash==='#catalogo' || location.hash==='#inicio' || !auto) render();
    return true;
  } catch(e){ catNubeSt = {...catNubeSt, ocupado:false, error:e.message}; if (!auto) render(); return false; }
}
/* Publicación automática: solo si ya se publicó una vez (hay foto), hay sesión de nube y algo cambió */
let catNubeVisto = null;
function catNubeRevisar(){
  try {
    if (!DB || !DB.catWeb || !DB.catWeb.foto || !nubeSes() || catNubeSt.ocupado || !navigator.onLine) return;
    const r = catWebCambios();
    /* 2.183: también se renueva cuando vence la fecha de los precios, aunque no haya cambiado ninguno */
    const vencio = !!(DB.catWeb.nube && DB.catWeb.o?.vence && DB.catWeb.o.vence < hoy());
    if (!r || !(r.total || vencio)){ catNubeVisto = null; return; }
    const firma = JSON.stringify(r)+vencio;
    if (catNubeVisto?.firma !== firma){ catNubeVisto = { firma, desde:Date.now() }; return; }   /* esperar a que dejen de cambiar */
    if (Date.now() - catNubeVisto.desde < CATNUBE.espera || Date.now() - catNubeSt.ultimoIntento < CATNUBE.espera) return;
    catNubeVisto = null; catNubePublicar(null, true);
  } catch(_){}
}
setInterval(catNubeRevisar, CATNUBE.revisar);
document.addEventListener('visibilitychange', () => { if (document.visibilityState==='hidden' && catNubeVisto) { catNubeVisto.desde = 0; catNubeRevisar(); } });

/* Bloque del catálogo: reemplaza a «Publicar con un toque» de GitHub cuando hay cuenta de nube */
function catNubeHtml(sel, waOk){
  const s = nubeSes(), r = catWebCambios();
  if (r && r.total && catNubeSt.ok && !/solo/.test(catNubeSt.ok)) catNubeSt.ok = '';
  const aviso = r && r.total ? `<div class="cw-av" role="status"><b>Tu catálogo web está desactualizado</b><span class="xs">${esc(catWebCambiosTxt(r))} desde la última publicación.${s&&DB.catWeb?.foto?' Se publica solo en segundos.':''}</span></div>` : (DB.catWeb&&DB.catWeb.foto ? `<p class="cw-ok xs">✓ Al día con tu stock y precios${DB.catWeb.subido?' · publicado '+esc(fechaHoraCorta(DB.catWeb.subido)):''}.</p>` : '');
  if (!s) return `<div class="cw-pubw"><div class="cw-nube-in"><b>Publica tu catálogo sin claves</b><p class="xs muted">Entra a tu cuenta de la nube (la misma del respaldo) y el catálogo web se actualizará solo cada vez que cambien precios o stock.</p><a class="btn sm" href="#perfil">Ir a Respaldo en la nube</a></div></div>`;
  const btn = `<button class="btn primary cw-pub" type="button" data-a="cat-publicar-nube" ${sel.length&&waOk&&!catNubeSt.ocupado?'':'disabled'}>${catNubeSt.ocupado?'Publicando…':'Publicar catálogo'}</button>`;
  return `<div class="cw-pubw">${aviso}${btn}<p class="xs muted" style="margin:.4rem 0 0">☁️ Se publica con tu cuenta ${esc(s.email||'')}. Después de la primera vez, se actualiza solo.</p>${catNubeSt.error?`<p class="nb-err small" role="alert">${esc(catNubeSt.error)}</p>`:''}${catNubeSt.ok?`<p class="notice small" role="status">${esc(catNubeSt.ok)}</p>`:''}</div>`;
}
