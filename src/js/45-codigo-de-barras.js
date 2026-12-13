/* ================= Código de barras ================= */
let eanPend = '';
const prodPorEan = code => DB.productos.find(p=>String(p.ean||'').split(' ').includes(String(code)));
async function escanear(destino){
  if (!('BarcodeDetector' in window)){ toast('Este navegador no trae lector de códigos de barras. Usa Chrome en Android, o escribe el código en el buscador.', 7000); return; }
  if (!navigator.mediaDevices?.getUserMedia){ toast('Este navegador no permite usar la cámara aquí.'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}, audio:false}); }
  catch(e){ toast('No se pudo abrir la cámara. Revisa que la app tenga permiso de cámara (y que esté abierta con https).', 7000); return; }
  let fm = ['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf'];
  try { const sup = await BarcodeDetector.getSupportedFormats(); const f2 = fm.filter(f=>sup.includes(f)); if (f2.length) fm = f2; } catch(_){}
  let det; try { det = new BarcodeDetector({formats:fm}); } catch(_){ stream.getTracks().forEach(t=>t.stop()); toast('El lector de códigos no está disponible en este teléfono.'); return; }
  $('#panel-c').innerHTML = `<h2>Escanear código de barras</h2><p class="small muted">Apunta al código de barras del producto, sin reflejos.</p><div class="cam"><video id="cam-v" playsinline muted></video><span class="cam-marco bar" aria-hidden="true"></span></div><button class="btn" type="button" data-a="cam-cerrar">Cancelar</button>`;
  $('#panel').hidden = false;
  const v = $('#cam-v'); v.srcObject = stream; await v.play().catch(()=>{});
  camSt = {stream, vivo:true};
  const ciclo = async ()=>{ if (!camSt || !camSt.vivo) return;
    try { if (v.readyState>=2){ const r = await det.detect(v); if (r.length){ const code = String(r[0].rawValue||'').trim(); camCerrar(); try { navigator.vibrate && navigator.vibrate(80); } catch(_){} codigoLeido(code, destino); return; } } } catch(_){}
    setTimeout(ciclo, 200); };
  ciclo();
}
function codigoLeido(code, destino){
  if (!code) return;
  if (destino==='prod-form'){ const i = $('#pe-ean'); if (i){ const ya = i.value.trim().split(/\s+/).filter(Boolean); if (!ya.includes(code)) ya.push(code); i.value = ya.join(' '); toast('Código '+code+' leído. Toca Guardar.'); } return; }
  if (destino==='pedido' && carro){
    const p = prodPorEan(code);
    if (!p){ eanPend = code; render(); toast('El código '+code+' no está asignado. Busca el producto y toca «Asignar código».', 7000); return; }
    eanPend = ''; carro.q = p.sku; render();
    const b = document.querySelector('.prod[data-sku="'+CSS.escape(p.sku)+'"] [data-a="mas"]');
    if (b) b.click();
  }
}

