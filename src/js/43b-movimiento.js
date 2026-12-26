/* ================= Movimiento (GSAP) =================
   Reglas: primero cambia el dato y la pantalla, después se anima. Nada espera a una animación.
   Sin GSAP, o con «reducir movimiento» activado en el teléfono, todo aparece directo. */
const MOV = (() => { const g = window.gsap; if (g && window.Flip) g.registerPlugin(window.Flip); const q = matchMedia('(prefers-reduced-motion: reduce)'); return { g, ok:()=>!!g && !q.matches }; })();
let movClave = null, movVenta = null, movTotDesde = 0, movTotT = null, movCliPct = null;
const movPila = v => v==='pedido' ? v+':'+(carro ? carro.paso : 1) : v==='documentos' ? v+':'+(docSel||'') : v;
/* 1 = avanza (entra desde la derecha), -1 = vuelve, 0 = es la misma pantalla y no se anima */
function movDir(v, clave, pilaAntes){
  if (movClave===null || clave===movClave) return 0;
  const [av, ap] = movClave.split(':'), [, np] = clave.split(':');
  if (av===v) return v==='pedido' ? (Number(np) > Number(ap) ? 1 : -1) : (np ? 1 : -1);
  const orden = ['inicio','clientes','pedido','abastecimiento','mas'], i = orden.indexOf(av), j = orden.indexOf(v);
  if (i>=0 && j>=0) return j>i ? 1 : -1;
  return navPila.length < pilaAntes ? -1 : 1;
}
function movTrasRender(v, pilaAntes){
  const clave = movPila(v), dir = movDir(v, clave, pilaAntes), venta = movVenta && v==='documentos' && docSel===movVenta ? movVenta : null;
  movClave = clave; movBarra(v);
  if (venta){ movVenta = null; movSelloVenta(venta); }
  if (!dir || !MOV.ok()) return;
  const hijos = [...$('#view').children].slice(0, 8);
  if (hijos.length) MOV.g.fromTo(hijos, { x:14*dir, opacity:.35 }, { x:0, opacity:1, duration:.2, ease:'power2.out', stagger:.018, clearProps:'transform,opacity' });
}
/* Total de la barra del carrito: cuenta hasta el valor nuevo. En «Cerrar pedido», donde se cobra, el monto aparece exacto. */
function movTotal(b, valor){
  if (movTotT){ movTotT.kill(); movTotT = null; }
  const desde = movTotDesde; movTotDesde = valor;
  if (!b || !MOV.ok() || desde===valor) return;
  const o = { v:desde }; b.textContent = clp(desde);
  movTotT = MOV.g.to(o, { v:valor, duration:.22, ease:'power2.out', onUpdate:()=>{ b.textContent = clp(Math.round(o.v)); }, onComplete:()=>{ b.textContent = clp(valor); movTotT = null; } });
}
/* Aviso de venta guardada, solo si de verdad quedó en el teléfono */
function movSelloVenta(pid){
  const p = DB.pedidos.find(x=>x.id===pid); if (!p || falloGuardado || !puedeGuardar()) return;
  const d = document.createElement('div'); d.className = 'mov-ok'; d.setAttribute('role', 'status');
  d.innerHTML = `<span class="mov-ok-i"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" pathLength="1"/></svg></span><span class="mov-ok-t"><b>Venta guardada</b><span>${esc(cli(p.clienteId)?.nombre||'')}</span></span><b class="mov-ok-m tnum">${clp(p.total)}</b>`;
  $('#view').prepend(d);
  if (!MOV.ok()) return;
  MOV.g.timeline().fromTo(d.querySelector('.mov-ok-i'), { scale:.6 }, { scale:1, duration:.28, ease:'back.out(2)' }, .06)
    .fromTo(d.querySelector('path'), { strokeDasharray:1, strokeDashoffset:1 }, { strokeDashoffset:0, duration:.24, ease:'power2.out', clearProps:'strokeDasharray,strokeDashoffset' }, .12);
}
/* Barra de clientes visitados: avanza desde donde estaba */
function movBarra(v){
  const i = v==='clientes' ? $('#view .cl-bar + .cl-prog > i') : null, dia = typeof diaSel==='number' ? diaSel : null;
  if (!i || !dia){ if (v==='clientes') movCliPct = null; return; }
  const n = parseFloat(i.style.width) || 0, a = movCliPct; movCliPct = { dia, n };
  if (!MOV.ok() || !a || a.dia!==dia || a.n===n) return;
  i.style.transition = 'none';
  MOV.g.fromTo(i, { scaleX: n ? a.n/n : 1, transformOrigin:'left center' }, { scaleX:1, duration:.4, ease:'power2.out', clearProps:'transform,transformOrigin,transition' });
}
/* Ordenar visitas: cada cliente se desliza a su lugar nuevo */
function movLista(sel, cambiar){
  const L = document.querySelectorAll(sel);
  if (!MOV.ok() || !window.Flip || !L.length || L.length>40) return cambiar();
  const e = window.Flip.getState(L); cambiar();
  window.Flip.from(e, { targets:document.querySelectorAll(sel), duration:.25, ease:'power2.out', scale:false, clearProps:'transform' });
}
