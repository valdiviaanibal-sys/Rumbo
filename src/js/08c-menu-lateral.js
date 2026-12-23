
/* ================= 2.172 · Menú lateral curvo =================
   Un solo menú para todos los tamaños:
   · PC y tablet: panel flotante que se contrae a una barra de íconos (se recuerda en este equipo).
   · Teléfono: cajón que entra desde la izquierda con el botón ☰; la barra inferior sigue igual.
   El contorno curvo se calcula según el tamaño real del panel. Los contadores y la tarjeta del día usan datos reales. */
const LAT_KEY = KEY+'_menu';
const LAT_MOVIL = matchMedia('(max-width:880px)');
const LAT = [
  { items:[['inicio','Inicio','inicio'],['clientes','Clientes del día','clientes'],['pedido','Nuevo pedido','pedido']] },
  { g:'ruta', t:'Mi ruta', i:'mapa', items:[['jornada','Jornada'],['checklist','Check List Flota'],['mapa','Mapa de la ruta'],['reparto','Reparto de pendientes'],['recorrido','Recorrido GPS'],['cierre','Cierre de jornada']] },
  { g:'ventas', t:'Ventas y cobranza', i:'cobranza', items:[['cobranza','Cobranza'],['documentos','Documentos emitidos'],['catalogo','Catálogo para clientes'],['asistente','Asistente WhatsApp'],['perdidas','Venta perdida'],['coberturas','Coberturas'],['competencia','Exhibición y competencia']] },
  { g:'stock', t:'Stock y caja', i:'stock', items:[['stock','Mi stock'],['abastecimiento','Abastecimiento'],['traspasos','Traspasos de stock'],['merma','Merma y conteo'],['caja','Movimientos de caja'],['qr','Códigos QR']] },
  { g:'avance', t:'Resultados', i:'panel', items:[['dashboard','Dashboard'],['panel','Avance del mes'],['bono','Mi bono del mes']] },
  { g:'admin', t:'Administración', i:'equipo', items:[['productos','Productos y precios'],['vendedores','Vendedores']] }
];
let latGrupo = null, latVista = null, latCajon = false, latQ = '', latPrevFoco = null, latSobre = null;
const latPref = () => { try { return localStorage.getItem(LAT_KEY); } catch(_){ return null; } };
const latMini = () => !LAT_MOVIL.matches && (latPref() ? latPref()==='mini' : innerWidth < 1180);
const latVe = k => esAdmin() || !SOLO_ADMIN.includes(k);

/* Avisos reales por pantalla: [texto corto, texto para lector de pantalla] */
function latAvisos(){
  const a = {}, pen = pendientes(), pon = (k, f) => { try { const v = f(); if (v) a[k] = v; } catch(_){} };
  if (pen.jornada) a.jornada = ['Abrir','jornada sin abrir'];
  if (pen.checklist) a.checklist = ['!','check list pendiente'];
  if (pen.abastecimiento) a.abastecimiento = ['!','pedido a la central sin enviar'];
  pon('traspasos', ()=>{ const n = trPend().length; return n && [String(n), n+' por recibir']; });
  pon('reparto', ()=>{ const n = repParadas().length; return n && [String(n), n+' entregas pendientes']; });
  return a;
}
function latDia(){
  try {
    const u = yo(); if (!u) return null;
    const venta = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===DB.actual && fechaLocal(p.fecha)===hoy()).reduce((s,p)=>s+p.total,0);
    const L = u.ruta ? clientesHoy(u.ruta) : [], v = visitasHoy(), n = L.filter(c=>v[c.id]).length;
    return { venta, n, tot:L.length, pc:L.length ? n/L.length : 0 };
  } catch(_){ return null; }
}

function latArmar(){
  const s = $('#side'); if (s.dataset.lat) return s; s.dataset.lat = '1';
  s.innerHTML = `<svg class="lat-fondo" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="lat-g" x1="0" y1="0" x2="0" y2="1"><stop class="lg1" offset="0"/><stop class="lg2" offset="1"/></linearGradient>
      <linearGradient id="lat-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#FF9A5C" stop-opacity=".55"/></linearGradient>
      <clipPath id="lat-c"><path/></clipPath></defs>
      <path class="lat-p" fill="url(#lat-g)"/><g class="lat-luz" clip-path="url(#lat-c)" fill="none"><path class="l1"/><path class="l2"/></g><path class="lat-b" fill="none" stroke="url(#lat-b)"/></svg>
    <div class="lat-in">
      <div class="lat-top"><span class="lat-marca">${document.querySelector('.top .brand-mark').outerHTML}<b>Rumbo</b></span><b class="lat-tit">Menú</b>
        <button type="button" class="lat-btn" data-lat="alternar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5v14M20 12H9M13 7.5 8.5 12l4.5 4.5"/></svg></button></div>
      <div class="lat-yo"></div>
      <div class="lat-busca">${ico('buscar',18)}<input id="lat-q" type="search" autocomplete="off" enterkeyhint="go" placeholder="Buscar pantalla" aria-label="Buscar pantalla"><kbd aria-hidden="true">/</kbd></div>
      <button type="button" class="lat-btn lat-lupa" data-lat="buscar" data-tip="Buscar pantalla" aria-label="Buscar pantalla">${ico('buscar',20)}</button>
      <div class="lat-nav"><span class="lat-pill" aria-hidden="true"></span><div class="lat-lista"></div></div>
      <div class="lat-dia"></div>
      <div class="lat-pie"></div>
    </div>`;
  s.addEventListener('click', latClic);
  s.addEventListener('input', e=>{ if (e.target.id==='lat-q'){ latQ = e.target.value; latLista(); } });
  s.addEventListener('keydown', e=>{
    if (e.target.id!=='lat-q') return;
    if (e.key==='Enter'){ const a = s.querySelector('.lat-lista a'); if (a && latQ.trim()) { e.preventDefault(); a.click(); } }
    else if (e.key==='Escape' && latQ){ e.stopPropagation(); latLimpiar(); latLista(); }
    else if (e.key==='ArrowDown'){ const a = s.querySelector('.lat-lista a,.lat-lista button'); if (a){ e.preventDefault(); a.focus(); } }
  });
  /* el resaltado sigue al puntero y vuelve a la pantalla actual */
  const nav = s.querySelector('.lat-nav');
  nav.addEventListener('pointerover', e=>{ if (e.pointerType!=='mouse') return; const x = e.target.closest('.lat-a'); if (x){ latSobre = x; latPill(x); } });
  nav.addEventListener('pointerleave', ()=>{ latSobre = null; latPill(); });
  nav.addEventListener('transitionend', e=>{ if (e.target.classList.contains('lat-sub')) latPill(); });
  const tip = document.createElement('div'); tip.id = 'lat-tip'; tip.hidden = true; tip.setAttribute('aria-hidden','true'); document.body.appendChild(tip);
  const verTip = e=>{ const x = e.target.closest('[data-tip]'); if (!x || !latMini()){ tip.hidden = true; return; } const r = x.getBoundingClientRect(); tip.textContent = x.dataset.tip; tip.hidden = false; tip.style.left = (s.getBoundingClientRect().right+8)+'px'; tip.style.top = (r.top+r.height/2)+'px'; };
  s.addEventListener('pointerover', e=>{ if (e.pointerType==='mouse') verTip(e); }); s.addEventListener('focusin', verTip);
  s.addEventListener('pointerleave', ()=>tip.hidden = true); s.addEventListener('focusout', ()=>tip.hidden = true); nav.addEventListener('scroll', ()=>tip.hidden = true, {passive:true});
  /* cajón: deslizar hacia la izquierda lo cierra */
  let x0 = null, y0 = 0;
  s.addEventListener('touchstart', e=>{ x0 = latCajon && e.touches.length===1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, {passive:true});
  s.addEventListener('touchend', e=>{ if (x0===null) return; const t = e.changedTouches[0]; if (t.clientX-x0 < -60 && Math.abs(t.clientY-y0) < 50) latCerrar(); x0 = null; }, {passive:true});
  if (window.ResizeObserver) new ResizeObserver(latContorno).observe(s);
  return s;
}
/* Contorno: lados que se curvan hacia adentro y esquinas redondas, en píxeles reales (no se deforma al cambiar de alto) */
function latContorno(){
  const s = $('#side'), w = s.offsetWidth, h = s.offsetHeight; if (!w || !h) return;
  const k = w > 150 ? 15 : 8, r = w > 150 ? 26 : 22, o = 1;
  const d = `M${o+r} ${o}H${w-o-r}Q${w-o} ${o} ${w-o} ${o+r}C${w-o-k} ${h*.34} ${w-o-k} ${h*.66} ${w-o} ${h-o-r}Q${w-o} ${h-o} ${w-o-r} ${h-o}H${o+r}Q${o} ${h-o} ${o} ${h-o-r}C${o+k} ${h*.66} ${o+k} ${h*.34} ${o} ${o+r}Q${o} ${o} ${o+r} ${o}Z`;
  s.querySelectorAll('.lat-p,.lat-b,#lat-c path').forEach(p=>p.setAttribute('d', d));
  s.querySelector('.l1').setAttribute('d', `M-20 ${h*.2}C${w*.5} ${h*.02} ${w*.5} ${h*.42} ${w+20} ${h*.24}`);
  s.querySelector('.l2').setAttribute('d', `M-20 ${h*.86}C${w*.4} ${h*.98} ${w*.6} ${h*.7} ${w+20} ${h*.82}`);
  latPill();
}
function latPill(x){
  const p = document.querySelector('#side .lat-pill'), nav = p && p.parentElement; if (!p) return;
  if (latSobre && !latSobre.isConnected) latSobre = null;
  x = x || latSobre || nav.querySelector('.lat-a[aria-current="page"]') || nav.querySelector('.lat-a.dentro');
  if (!x || !x.offsetHeight || (x.closest('.lat-sub') && !x.closest('.lat-g.abierto'))){ p.style.opacity = 0; return; }
  const a = x.getBoundingClientRect(), b = nav.getBoundingClientRect();
  p.style.cssText = `opacity:1;height:${a.height}px;width:${a.width}px;transform:translate(${a.left-b.left}px,${a.top-b.top+nav.scrollTop}px)`;
}
/* deja el grupo o la pantalla actual a la vista dentro de la lista */
function latVer(x){
  const nav = document.querySelector('#side .lat-nav'); if (!x || !nav || !x.offsetHeight) return;
  const a = x.getBoundingClientRect(), b = nav.getBoundingClientRect(), falta = a.bottom - (b.bottom-22);
  const d = a.top < b.top ? a.top-b.top : falta > 0 ? Math.min(falta, a.top-b.top) : 0;
  if (d) nav.scrollBy({ top:d, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
const latAviso = a => a ? `<span class="lat-n"><span aria-hidden="true">${esc(a[0])}</span><span class="lat-vo">, ${esc(a[1])}</span></span>` : '';
function latLista(){
  const s = $('#side'), av = latAvisos(), v = latVista, q = norm(latQ);
  const link = ([k,t,i], sub) => `<a class="lat-a${sub?' sub':''}" href="#${k}" data-tip="${esc(t)}" ${k===v?'aria-current="page"':''}>${sub?'':`<span class="lat-ic">${ico(i||k)}</span>`}<span class="lat-t">${esc(t)}</span>${latAviso(av[k])}</a>`;
  let h;
  if (q){
    const todos = [...LAT.flatMap(g=>g.items), ['perfil','Perfil y respaldo'], ['ayuda','Ayuda y manual']].filter(([k,t])=>latVe(k) && (norm(t).includes(q) || norm(k).includes(q)));
    const icono = k => (VISTAS.find(x=>x[0]===k)||[])[2] || k;
    h = todos.length ? todos.map(([k,t])=>link([k,t,icono(k)])).join('') : `<p class="lat-nada" role="status">No hay una pantalla con «${esc(latQ.trim())}».</p>`;
  } else h = LAT.map(g=>{
    const its = g.items.filter(x=>latVe(x[0])); if (!its.length) return '';
    if (!g.g) return its.map(x=>link(x)).join('');
    const ab = latGrupo===g.g, con = its.filter(x=>av[x[0]]).length, dentro = its.some(x=>x[0]===v);
    return `<div class="lat-g${ab?' abierto':''}"><button type="button" class="lat-a${dentro?' dentro':''}" data-lat="grupo" data-g="${g.g}" data-tip="${esc(g.t)}" aria-expanded="${ab}" aria-controls="lat-s-${g.g}"><span class="lat-ic">${ico(g.i)}</span><span class="lat-t">${esc(g.t)}</span>${con?latAviso([String(con), plural(con,'aviso')]):''}<span class="lat-ch">${ico('chev',16)}</span></button><div class="lat-sub" id="lat-s-${g.g}"><div>${its.map(x=>link(x,true)).join('')}</div></div></div>`;
  }).join('');
  const L = s.querySelector('.lat-lista'); if (L._h!==h){ L._h = h; L.innerHTML = h; }
  latPill();
}
function menuLateral(v){
  const s = latArmar(), u = yo(), su = sesionUser(), ja = jornadaAbierta();
  if (v!==latVista){ latVista = v; const g = LAT.find(g=>g.g && g.items.some(x=>x[0]===v)); latGrupo = g ? g.g : null; setTimeout(()=>latVer(document.querySelector('#side .lat-lista [aria-current="page"]')), 300); }
  latEstado();
  s.querySelector('.lat-yo').innerHTML = u && su ? `<span class="lat-av" aria-hidden="true">${esc((u.ruta||u.nombre).slice(0,3))}<i class="${navigator.onLine?'on':''}"></i></span><span class="lat-id"><b>${esc(u.nombre)}</b><span><em>${esAdmin()?'Administrador':'Ruta '+esc(u.ruta||'')}</em>${navigator.onLine?'En línea':'Sin señal'}</span><small>${ja?'Jornada abierta desde las '+hora(ja.inicio):'Jornada sin abrir'}</small></span>` : '';
  const d = latDia(), dia = s.querySelector('.lat-dia');
  dia.innerHTML = d ? `<a href="#${d.tot?'clientes':'inicio'}" class="lat-card" data-tip="Hoy: ${clp(d.venta)}"><span class="lat-c1"><small>Ventas de hoy</small><b>${clp(d.venta)}</b><small>${d.tot?`${d.n} de ${plural(d.tot,'cliente')}`:'Sin clientes para hoy'}</small></span>
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle class="an" cx="32" cy="32" r="25"/><circle class="av" cx="32" cy="32" r="25" pathLength="100" stroke-dasharray="${(d.pc*100).toFixed(1)} 100"/><text x="32" y="37" text-anchor="middle">${Math.round(d.pc*100)}%</text></svg></a>` : '';
  s.querySelector('.lat-pie').innerHTML = [['perfil','Perfil y respaldo','Perfil'],['ayuda','Ayuda y manual','Ayuda']].map(([k,t,c])=>`<a class="lat-a" href="#${k}" data-tip="${t}" ${k===v?'aria-current="page"':''}><span class="lat-ic">${ico(k)}</span><span class="lat-t">${t}</span><span class="lat-co" aria-hidden="true">${c}</span></a>`).join('')
    + `<button type="button" class="lat-a" data-lat="salir" data-tip="Cerrar sesión"><span class="lat-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4H6.4A1.9 1.9 0 0 0 4.5 5.9v12.2A1.9 1.9 0 0 0 6.4 20H10M10 12h10M16.5 8.5 20 12l-3.5 3.5"/></svg></span><span class="lat-t">Cerrar sesión</span><span class="lat-co" aria-hidden="true">Salir</span></button>`;
  latLista();
}
function latEstado(){
  const s = $('#side'), mini = latMini(), b = s.querySelector('[data-lat="alternar"]');
  s.classList.toggle('mini', mini); s.classList.toggle('cajon', latCajon);
  const t = LAT_MOVIL.matches ? 'Cerrar menú' : mini ? 'Expandir menú' : 'Contraer menú';
  b.setAttribute('aria-label', t); b.dataset.tip = t; if (!LAT_MOVIL.matches) b.setAttribute('aria-expanded', String(!mini)); else b.removeAttribute('aria-expanded');
  const h = $('#lat-abrir'); if (h) h.setAttribute('aria-expanded', String(latCajon));
}
function latLimpiar(){ latQ = ''; const q = $('#lat-q'); if (q) q.value = ''; }
function latFijar(mini){ try { localStorage.setItem(LAT_KEY, mini?'mini':'ancho'); } catch(_){} latEstado(); latContorno(); }
function latAbrir(){
  if (latCajon || !LAT_MOVIL.matches) return; latPrevFoco = document.activeElement; latCajon = true;
  menuLateral(vistaActual()); $('#lat-velo').hidden = false;
  ['.top','#view','#bottom'].forEach(q=>document.querySelector(q).inert = true);
  try { history.pushState({...(history.state||{}), lat:1}, ''); } catch(_){}
  latContorno(); $('#side').querySelector('[data-lat="alternar"]').focus({preventScroll:true});
}
/* atras=true: ya se retrocedió en el historial (botón atrás del teléfono) o se navegó con replace */
function latCerrar(atras){
  if (!latCajon) return; latCajon = false; latLimpiar(); latEstado(); $('#lat-velo').hidden = true;
  ['.top','#view','#bottom'].forEach(q=>document.querySelector(q).inert = false);
  if (!atras && history.state && history.state.lat) history.back();
  const f = latPrevFoco; latPrevFoco = null; if (f && f.isConnected) f.focus({preventScroll:true});
}
function latClic(e){
  const a = e.target.closest('a[href^="#"]');
  if (a){
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); const h = a.getAttribute('href'); latLimpiar();
    if (latCajon){ latCerrar(true); if (location.hash===h){ history.back(); latLista(); } else location.replace(h); }
    else irA(h.slice(1));
    return;
  }
  const b = e.target.closest('[data-lat]'); if (!b) return;
  const k = b.dataset.lat;
  if (k==='alternar') LAT_MOVIL.matches ? latCerrar() : latFijar(!latMini());
  else if (k==='buscar'){ latFijar(false); $('#lat-q').focus(); }
  else if (k==='grupo'){
    const g = b.dataset.g, mini = latMini(); if (mini) latFijar(false);
    latGrupo = !mini && latGrupo===g ? null : g;
    document.querySelectorAll('#side .lat-g').forEach(x=>{ const t = x.querySelector('button'), on = t.dataset.g===latGrupo; x.classList.toggle('abierto', on); t.setAttribute('aria-expanded', String(on)); });
    $('#side').querySelector('.lat-lista')._h = null; latPill(); setTimeout(()=>{ latVer(b.closest('.lat-g')); latPill(); }, 270);
  }
  else if (k==='salir'){ latCerrar(); confirmar('Cerrar sesión','Para volver a entrar necesitarás tu usuario y contraseña.',()=>{ SES=null; guardarSes(); carro=null; render(); },'Cerrar sesión'); }
}
window.addEventListener('popstate', ()=>{ if (latCajon) latCerrar(true); });
document.addEventListener('keydown', e=>{
  if (e.key==='Escape' && latCajon) return latCerrar();
  if (e.key==='/' && !LAT_MOVIL.matches && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable && $('#modal').hidden && $('#panel').hidden && !document.querySelector('.shell').hidden){ e.preventDefault(); if (latMini()) latFijar(false); $('#lat-q').focus(); }
});
$('#lat-abrir').addEventListener('click', latAbrir);
$('#lat-velo').addEventListener('click', ()=>latCerrar());
LAT_MOVIL.addEventListener('change', ()=>{ latCerrar(); if ($('#side').dataset.lat){ latEstado(); latContorno(); } });
['online','offline'].forEach(n=>window.addEventListener(n, ()=>{ if (DB && $('#side').dataset.lat && sesionUser()) menuLateral(vistaActual()); }));
