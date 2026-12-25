/* ================= 2.137: Catálogo web al día =================
   1) Al preparar o publicar el catálogo web se guarda una «foto» de cómo quedó cada producto (con stock, sin stock,
      en tránsito y precio). Si después cambia (ingresa stock, se agota, cambia el precio), Rumbo avisa en Catálogo
      y en Inicio para volver a publicarlo.
   2) «Publicar catálogo»: sube el catálogo a GitHub con un toque, usando una clave de acceso personal (token) que
      vive solo en este teléfono (no viaja en respaldos). Sin token, sigue el método manual (descargar y subir). */
const GH_SES = 'rumbo_github';
let ghSt = { ocupado:false, paso:'', error:'', ok:'' };
function ghCfg(){ try { return JSON.parse(localStorage.getItem(GH_SES)||'null'); } catch(_){ return null; } }
function ghGuardarCfg(c){ try { if (c) localStorage.setItem(GH_SES, JSON.stringify(c)); else localStorage.removeItem(GH_SES); } catch(_){} }
/* Destino según la dirección del catálogo: usuario.github.io/<repo>/ → repositorio <repo>, archivo index.html;
   usuario.github.io/Rumbo/catalogo/ → repositorio Rumbo, archivo src/static/catalogo/index.html */
function ghDestino(url){
  const m = String(url||'').match(/^https:\/\/([^./]+)\.github\.io\/([^/]+)\/?(catalogo\/?)?$/i);
  if (!m){
    /* 2.150 · dominio propio: rumbo.avaldiviai.cl/catalogo/ sigue publicando en el repositorio Rumbo */
    const d = String(url||'').match(/^https:\/\/([^/]+)\/(catalogo\/?)?$/i);
    return d && SITIO.dominios.includes(d[1].toLowerCase()) ? { owner:SITIO.gh.owner, repo:SITIO.gh.repo, path: d[2] ? 'src/static/catalogo/index.html' : 'index.html' } : null;
  }
  const owner = m[1], repo = m[2];
  return m[3] ? { owner, repo, path:'src/static/catalogo/index.html' } : { owner, repo, path:'index.html' };
}
/* Foto del catálogo: misma regla que htmlCatalogo (productos con precio, filtros del catálogo) */
function catFoto(o){
  const st = DB.stock[DB.actual] || {}, F = {};
  DB.productos.filter(p=>p.precio>0).filter(p=>!o.soloFoto || FP[p.sku]).filter(p=>catFiltra(p, o)).forEach(p=>{
    const ag = (st[p.sku]?.fisico ?? 0) <= 0 ? ((st[p.sku]?.transito ?? 0) > 0 ? 2 : 1) : 0;
    F[p.sku] = [ag, precioCliente(p, null).precio];
  });
  return F;
}
function catWebMarcar(html, o){
  DB.catWeb = {...(DB.catWeb||{}), url:catWebUrl(), subido:new Date().toISOString(), n:(html.match(/"s":"/g)||[]).length, foto:catFoto(o), oc:!!o.ocultarAg};
  guardar();
}
/* Qué cambió desde la última publicación */
function catWebCambios(){
  const w = DB.catWeb; if (!w || !w.foto) return null;
  const ahora = catFoto({...catOpciones(), clienteId:null}), r = { volvio:0, agoto:0, precio:0, nuevos:0, total:0 };
  for (const [sku,[ag,pc]] of Object.entries(ahora)){
    const a = w.foto[sku];
    if (!a){ if (!(w.oc && ag)) r.nuevos++; continue; }
    if (a[0] && !ag) r.volvio++; else if (!a[0] && ag) r.agoto++;
    if (a[1] !== pc) r.precio++;
  }
  r.total = r.volvio + r.agoto + r.precio + r.nuevos;
  return r;
}
function catWebCambiosTxt(r){
  return [r.volvio?plural(r.volvio,'producto volvió','productos volvieron')+' a tener stock':'', r.agoto?plural(r.agoto,'se agotó','se agotaron'):'', r.precio?plural(r.precio,'precio cambió','precios cambiaron'):'', r.nuevos?plural(r.nuevos,'producto nuevo','productos nuevos'):''].filter(Boolean).join(' · ');
}
/* ---------- GitHub (API de datos de git: sirve para archivos grandes con fotos) ---------- */
async function ghApi(cfg, ruta, opt={}){
  let r; try { r = await fetch('https://api.github.com/repos/'+cfg.owner+'/'+cfg.repo+'/'+ruta, { ...opt, headers:{ Accept:'application/vnd.github+json', Authorization:'Bearer '+cfg.token, 'X-GitHub-Api-Version':'2022-11-28', ...(opt.body?{'Content-Type':'application/json'}:{}) } }); }
  catch(_){ throw new Error('Sin conexión a internet.'); }
  if (!r.ok){ const j = await r.json().catch(()=>({}));
    if (r.status===401) throw new Error('La clave de GitHub no es válida o venció. Crea una nueva y pégala de nuevo.');
    if (r.status===403 || r.status===404) throw new Error('La clave no tiene permiso para escribir en «'+cfg.repo+'». Revisa que la clave incluya ese repositorio con permiso «Contents: Read and write».');
    if (r.status===409) throw new Error('El repositorio «'+cfg.repo+'» está vacío. Créalo con un README y vuelve a intentar.');
    if (r.status===422) throw new Error(j.message||'GitHub rechazó el archivo.');
    throw new Error(j.message||('Error '+r.status+' de GitHub')); }
  return r.json();
}
function ghBase64(texto){ const by = new TextEncoder().encode(texto); let s = ''; for (let i=0;i<by.length;i+=0x8000) s += String.fromCharCode.apply(null, by.subarray(i,i+0x8000)); return btoa(s); }
async function catPublicar(){
  const cfg0 = ghCfg(), dest = ghDestino(catWebUrl());
  if (!cfg0 || !cfg0.token) return toast('Primero pega tu clave de GitHub (abajo, en «Publicar con un toque»).');
  if (!dest) return toast('La dirección del catálogo no es de GitHub Pages: usa «Descargar archivo para la web».', 6000);
  const cfg = {...dest, token:cfg0.token}, o = {...catOpciones(), clienteId:null};
  ghSt = { ocupado:true, paso:'Preparando el catálogo…', error:'', ok:'' }; render();
  try {
    const html = htmlCatalogo(o);
    const repo = await ghApi(cfg, ''); const rama = repo.default_branch || 'main';
    ghSt.paso = 'Subiendo ('+nubeTam(new Blob([html]).size)+')…'; render();
    const ref = await ghApi(cfg, 'git/ref/heads/'+rama);
    const com = await ghApi(cfg, 'git/commits/'+ref.object.sha);
    const blob = await ghApi(cfg, 'git/blobs', { method:'POST', body: JSON.stringify({ content: ghBase64(html), encoding:'base64' }) });
    const tree = await ghApi(cfg, 'git/trees', { method:'POST', body: JSON.stringify({ base_tree: com.tree.sha, tree:[{ path:cfg.path, mode:'100644', type:'blob', sha:blob.sha }] }) });
    const nuevo = await ghApi(cfg, 'git/commits', { method:'POST', body: JSON.stringify({ message:'Catálogo actualizado desde Rumbo · '+fechaHoraCorta(new Date().toISOString()), tree:tree.sha, parents:[ref.object.sha] }) });
    await ghApi(cfg, 'git/refs/heads/'+rama, { method:'PATCH', body: JSON.stringify({ sha:nuevo.sha }) });
    catWebMarcar(html, o); DB.catWeb.publicado = DB.catWeb.subido; guardar();
    ghSt = { ocupado:false, paso:'', error:'', ok:'Catálogo publicado. En 1 a 3 minutos tus clientes ven la versión nueva con el mismo QR.' };
    toast('Catálogo publicado ✓', 4000);
  } catch(e){ ghSt = { ocupado:false, paso:'', error:e.message, ok:'' }; }
  render();
}
function catPublicarHtml(sel, waOk){
  const cfg = ghCfg(), dest = ghDestino(catWebUrl()), r = catWebCambios();
  if (r && r.total && ghSt.ok) ghSt.ok = '';   /* el «publicado» deja de valer si el catálogo quedó desactualizado */
  const aviso = r && r.total ? `<div class="cw-av" role="status"><b>Tu catálogo web está desactualizado</b><span class="xs">${esc(catWebCambiosTxt(r))} desde la última vez que lo publicaste.</span></div>` : (DB.catWeb&&DB.catWeb.foto ? `<p class="cw-ok xs">✓ Al día con tu stock y precios.</p>` : '');
  const btn = cfg && cfg.token && dest
    ? `<button class="btn primary cw-pub" type="button" data-a="cat-publicar" ${sel.length&&waOk&&!ghSt.ocupado?'':'disabled'}>${ghSt.ocupado?esc(ghSt.paso||'Publicando…'):'Publicar catálogo'}</button>`
    : '';
  const conf = `<details class="cw-gh" ${cfg&&cfg.token?'':'open'}><summary class="xs"><span><b>${cfg&&cfg.token?'Clave de GitHub guardada':'Publicar con un toque'}</b> ${cfg&&cfg.token?'· cambiar o quitar':'· configurar una vez'}</span></summary>
    ${dest?`<p class="xs muted">Se publica en el repositorio <b>${esc(dest.owner)}/${esc(dest.repo)}</b>${dest.path!=='index.html'?' (carpeta catalogo)':''}. Necesitas una clave de acceso de GitHub con permiso para ese repositorio («Contents: Read and write»). La clave queda solo en este teléfono.</p>
    <div class="field"><label for="gh-token">Clave de GitHub</label><input class="input" id="gh-token" type="password" autocomplete="off" placeholder="github_pat_…" value=""></div>
    <div class="row"><button class="btn sm" type="button" data-a="gh-guardar">Guardar clave</button>${cfg&&cfg.token?'<button class="btn sm ghost" type="button" data-a="gh-quitar">Quitar clave</button>':''}<a class="btn sm ghost" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Crear clave en GitHub</a></div>`
    :`<p class="xs muted">La dirección del catálogo no es de GitHub Pages: publícalo con «Descargar archivo para la web».</p>`}</details>`;
  return `<div class="cw-pubw">${aviso}${btn}${ghSt.error?`<p class="nb-err small" role="alert">${esc(ghSt.error)}</p>`:''}${ghSt.ok?`<p class="notice small" role="status">${esc(ghSt.ok)}</p>`:''}${conf}</div>`;
}
/* Aviso en Inicio */
function tareaCatalogo(){
  /* 2.183: el catálogo nunca se publicó en la nube → los clientes ven la copia de respaldo, con precios antiguos */
  try { if (!DB.catWeb?.nube && !DB.catWeb?.publicado && (nubeSes() || DB.catWeb?.foto)) return nubeSes()
      ? ['', '🛒 Tus clientes ven un catálogo antiguo: todavía no lo publicas en la nube.', '#catalogo', 'Publicar']
      : ['', '🛒 Tus clientes ven un catálogo antiguo. Entra a tu cuenta de la nube y publícalo.', '#perfil', 'Entrar']; } catch(_){}
  try { const w = DB.catWeb; if (!w || !w.foto) return null; const r = catWebCambios(); if (!r || !(r.volvio || r.agoto || r.precio)) return null;
    return ['', '🛒 Tu catálogo web está desactualizado: '+catWebCambiosTxt({...r, nuevos:0})+'. Publícalo de nuevo para que tus clientes vean lo correcto.', '#catalogo', 'Publicar']; } catch(_){ return null; }
}
