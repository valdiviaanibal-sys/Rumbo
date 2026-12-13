/* ================= Abastecimiento (pedido a la central) ================= */
let abSel = null, abQ = '', abRecepcion = false;
const estadoAbast = a => {
  if (a.estado==='borrador') return '<span class="pill neutral">Borrador</span>';
  if (a.estado==='enviado') return '<span class="pill transito">En tránsito para entrega</span>';
  const f = faltantes(a).length; return (f ? `<span class="pill warn">Recibido · faltaron ${plural(f,'producto')}</span>` : '<span class="pill ok">Recibido / Completado</span>');
};
function textoAbast(a){
  const v = vend(a.vendedorId);
  return `Pedido de abastecimiento\nRuta ${v?.ruta||''} · ${v?.nombre||''}\n${new Date(a.envio||a.fecha).toLocaleString('es-CL')}\n\n` + a.lineas.map(l=>`${l.sku} · ${l.desc} · ${cantAb(l.cant,l.modo)}`).join('\n') + `\n\nTotal: ${plural(a.lineas.length,'producto')}, ${resumenAb(a.lineas)}`;
}
