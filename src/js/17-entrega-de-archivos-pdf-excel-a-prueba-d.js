/* ================= 2.122.1: Entrega de archivos (PDF / Excel) a prueba de fallos =================
   1) Compartir (WhatsApp, Drive, correo) con el archivo solo, sin título ni texto: algunos Android rechazan files+title.
   2) Si el teléfono lo rechaza, panel «Tu archivo está listo» con botones que dan un toque nuevo al navegador:
      Compartir otra vez · Guardar en el teléfono · Abrir. Nunca termina en un simple «no se pudo». */
const pdfBlob = pdf => new Blob([Uint8Array.from(pdf, c=>c.charCodeAt(0) & 255)], {type:'application/pdf'});
const tamTxt = n => n<1024 ? n+' B' : n<1048576 ? Math.round(n/1024)+' KB' : (n/1048576).toFixed(1).replace('.',',')+' MB';
async function compartirSolo(f){
  if (!(navigator.canShare && navigator.canShare({files:[f]}))) return {ok:false, err:'NoSoportado'};
  try { await navigator.share({files:[f]}); return {ok:true}; }
  catch(err){ return {ok:false, abort: err && err.name==='AbortError', err: (err && (err.name||err.message)) || 'Error'}; }
}
async function entregarArchivo(blob, nombre, o={}){
  const f = new File([blob], nombre, {type: blob.type || 'application/octet-stream'});
  if (!o.soloPanel){ const r = await compartirSolo(f); if (r.ok){ o.listo && o.listo('compartido'); return true; } if (r.abort) return false; o.err = r.err; }
  if (enMarco){ toast('Desde este visor no se pueden generar archivos. Abre la app en el navegador.', 6000); return false; }
  const ic = /pdf/.test(blob.type) ? '📄' : /sheet|excel|xlsx/.test(blob.type+nombre) ? '📊' : '📎';
  qrAviso((o.titulo||'Tu archivo')+' está listo', `<div class="fx"><span class="fx-i" aria-hidden="true">${ic}</span><div><b>${esc(nombre)}</b><span>${tamTxt(blob.size)}${o.detalle?' · '+esc(o.detalle):''}</span></div></div>
    <p class="small" style="margin:10px 0 0">${o.err&&o.err!=='NoSoportado'?'El teléfono no abrió el menú de compartir. Elige una opción:':'Elige qué hacer con el archivo:'}</p>
    <ul class="fx-l"><li><b>📤 Compartir</b> — WhatsApp, Drive o correo.</li><li><b>⬇️ Guardar</b> — queda en <i>Descargas</i> del teléfono.</li><li><b>👁 Abrir</b> — lo ves en el visor de PDF del teléfono.</li></ul>${o.err&&o.err!=='NoSoportado'?`<p class="xs muted" style="margin:6px 0 0">Detalle técnico: ${esc(o.err)}</p>`:''}`,
    [{t:'📤 Compartir', fn: async ()=>{ const r = await compartirSolo(f); if (r.ok){ o.listo && o.listo('compartido'); } else if (!r.abort){ bajar(blob, nombre); o.listo && o.listo('guardado'); toast('No se pudo compartir: se guardó en Descargas. Adjúntalo desde WhatsApp (clip › Documento).', 7000); } }},
     {t:'⬇️ Guardar en el teléfono', fn: ()=>{ bajar(blob, nombre); o.listo && o.listo('guardado'); toast('Guardado en Descargas: '+nombre, 6000); }},
     {t:'👁 Abrir', fn: ()=>{ const u = URL.createObjectURL(blob); const w = window.open(u, '_blank'); if (!w){ bajar(blob, nombre); toast('Se guardó en Descargas. Ábrelo desde ahí.', 6000); } setTimeout(()=>URL.revokeObjectURL(u), 60000); }}]);
  return false;
}
