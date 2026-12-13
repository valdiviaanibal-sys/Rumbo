/* ================= Clientes atendidos fuera de su día ================= */
// Hoy: además de los clientes del día, aparecen los que tuvieron pedido o visita hoy, o que se crearon hoy, aunque su día sea otro.
function clientesFueraDia(dia, ruta){
  if (dia!==hoyDia()) return [];
  const h = hoy(), ids = new Set(Object.keys(visitasHoy()));
  DB.pedidos.forEach(p=>{ if (vigente(p) && !p.anterior && p.vendedorId===DB.actual && fechaLocal(p.fecha)===h) ids.add(p.clienteId); });
  return DB.clientes.filter(c=>!c.dias.includes(dia) && (ids.has(c.id) || (c.creado && fechaLocal(c.creado)===h && (!ruta || c.ruta===ruta))));
}
const clientesHoy = ruta => clientesDelDia(hoyDia(), ruta).concat(clientesFueraDia(hoyDia(), ruta));
const fueraDeDia = c => !c.dias.includes(hoyDia());

