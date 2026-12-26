/* ================= Tema y arranque ================= */
$('#tema').addEventListener('click', ()=>{
  const r = document.documentElement;
  const act = r.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  r.dataset.theme = act==='light' ? 'dark' : act==='dark' ? 'sol' : 'light';
  try { localStorage.setItem(KEY+'_tema', r.dataset.theme); } catch(e){}
  temaIcono(); toast({light:'Modo claro', dark:'Modo oscuro', sol:'Modo sol: alto contraste para usar al aire libre'}[r.dataset.theme]);
});
try { const t = localStorage.getItem(KEY+'_tema'); if (t) document.documentElement.dataset.theme = t; } catch(e){}
function temaIcono(){ const b = $('#tema'); if (!b) return; const t = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const sig = t==='light' ? 'oscuro' : t==='dark' ? 'sol' : 'claro';
  b.setAttribute('aria-label', 'Cambiar a modo '+sig); b.title = 'Cambiar a modo '+sig; b.classList.toggle('on-sol', t==='sol');
  b.innerHTML = t==='sol' ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : b.dataset.ico || (b.dataset.ico = b.innerHTML); }
$('#tema').dataset.ico = $('#tema').innerHTML; temaIcono();

(async()=>{ tomarVentana(); await cargarAlmacen(); await cargar(); try { if (DB && !NUEVO && !RESCATE && solSincronizarTodo()) guardar(); } catch(_){} leerSes(); restaurarBorrador(); render(); await new Promise(r=>setTimeout(r,60)); programarCopia(); setTimeout(()=>{ enviarCorreos().then(n=>{ if (n) toast(plural(n,"correo de cierre enviado","correos de cierre enviados")+"."); }); }, 3000);
cargarFotosProd().then(n=>{ if (n) render(); });
try { trzPodar(); } catch(_){}
setTimeout(()=>{ recuperarTrazasDeCopias(false); }, 1500);
/* 2.71: modo app instalada (APK / pantalla de inicio): funciona sin internet y se actualiza sola al abrir con señal */
if ('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost') && !enMarco){
  navigator.serviceWorker.register('sw.js').then(r=>{ let ult = Date.now(); document.addEventListener('visibilitychange', ()=>{ if (document.visibilityState==='visible' && Date.now()-ult > 36e5){ ult = Date.now(); r.update().catch(()=>{}); } }); r.addEventListener('updatefound', ()=>{ const w = r.installing; w && w.addEventListener('statechange', ()=>{ if (w.state==='installed' && navigator.serviceWorker.controller) toast('Hay una versión nueva de Rumbo. Cierra y vuelve a abrir la app para usarla.', 8000); }); }); }).catch(()=>{});
}
if (navigator.onLine && DB.ck.cola.length) enviarCola().then(n=>{ if(n) render(); });
window.RutaApp && (window.RutaApp._listo = true);
})();
window.RutaApp = {VERSION, _listo:!!DB, _test:{db:()=>DB, textoWhatsApp, encTextoCliente, textoConfirma, escanear, gtinOk, prodPorEan, bsEstado:()=>bsSt, zxLeer:bsZxLeer, stkVenta, pteLista, preciosLinea, textoTicket, detalleARa, entNro, entTexto, ticketEntrega, guardar:()=>guardar(), vencConsumir, ghDestino, trImagen, trTextoCorto, htmlCatalogo, catDefaults, fallo:()=>falloGuardado, parseDias, parsePrecio, leerForm, escpos:id=>Array.from(escpos(DB.pedidos.find(p=>p.id===id))), cpcl:id=>Array.from(cpcl(DB.pedidos.find(p=>p.id===id))), texto:id=>textoTicket(DB.pedidos.find(p=>p.id===id)), saldo:()=>cajaResumen(DB.actual).saldo, wa:id=>textoWhatsApp(DB.pedidos.find(p=>p.id===id)), waUrl:id=>urlWhatsApp(DB.pedidos.find(p=>p.id===id)), waAbono:(id,i)=>{const p=DB.pedidos.find(p=>p.id===id); return textoAbono(p,p.abonos[i]);}, saldoPed:id=>saldoPed(DB.pedidos.find(p=>p.id===id))}};
})();
