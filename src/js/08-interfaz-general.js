/* ================= Interfaz general ================= */
/* ================= Íconos Rumbo (2.148) =================
   Set propio, dibujado en grilla de 24: trazo de 1,8 con remates redondos, una capa de tinte (class t, el color
   del ícono al 14 %) que le da volumen, y un detalle naranja (class a / af), la firma de la brújula del logo.
   Cada pantalla tiene su ícono propio. */
const ICONS = {
  inicio:'<path class="t" d="M5.5 10.6 12 5.4l6.5 5.2V19a1 1 0 0 1-1 1H14v-5.2h-4V20H6.5a1 1 0 0 1-1-1z"/><path d="M3.5 11.6 12 4.6l8.5 7"/><path d="M5.5 10v9a1.2 1.2 0 0 0 1.2 1.2H10v-5.4h4v5.4h3.3a1.2 1.2 0 0 0 1.2-1.2v-9"/><circle class="af" cx="12" cy="10.6" r="1.35"/>',
  clientes:'<circle class="t" cx="9" cy="8.2" r="3.7"/><path class="t" d="M2.8 19.6a6.2 6.2 0 0 1 12.4 0z"/><circle cx="9" cy="8.2" r="3.7"/><path d="M2.8 19.6a6.2 6.2 0 0 1 12.4 0"/><path d="M15.6 4.9a3.4 3.4 0 0 1 0 6.6M17.9 14.1a6.2 6.2 0 0 1 3.3 5.5"/><circle class="af" cx="19.2" cy="4.6" r="1.6"/>',
  pedido:'<path class="t" d="M6.4 8.2h14.2l-1.8 7a1.6 1.6 0 0 1-1.6 1.2H9.4a1.6 1.6 0 0 1-1.6-1.3z"/><path d="M2.8 4h2.3l2.6 11.3a1.6 1.6 0 0 0 1.6 1.2h7.8a1.6 1.6 0 0 0 1.6-1.2L20.6 8H6"/><circle cx="9.6" cy="20" r="1.4"/><circle cx="17.2" cy="20" r="1.4"/><g class="a"><path d="M13.4 9.9v4.4M11.2 12.1h4.4"/></g>',
  abast:'<rect class="t" x="2.6" y="6.2" width="11" height="9.6" rx="1.6"/><rect x="2.6" y="6.2" width="11" height="9.6" rx="1.6"/><path d="M13.6 9.4h3.9l3.3 3.6v2.8h-7.2"/><circle cx="6.6" cy="17.6" r="1.9"/><circle cx="16.8" cy="17.6" r="1.9"/><g class="a"><path d="M5.4 9.6h5.2"/></g>',
  camion:'<rect class="t" x="2.6" y="6.2" width="11" height="9.6" rx="1.6"/><rect x="2.6" y="6.2" width="11" height="9.6" rx="1.6"/><path d="M13.6 9.4h3.9l3.3 3.6v2.8h-7.2"/><circle cx="6.6" cy="17.6" r="1.9"/><circle cx="16.8" cy="17.6" r="1.9"/><g class="a"><path d="M5.4 9.6h5.2"/></g>',
  stock:'<rect class="t" x="7.8" y="3.4" width="8.4" height="7.6" rx="1.3"/><rect x="7.8" y="3.4" width="8.4" height="7.6" rx="1.3"/><rect x="3" y="11" width="8.6" height="8.6" rx="1.3"/><rect x="12.4" y="11" width="8.6" height="8.6" rx="1.3"/><g class="a"><path d="M12 3.4v2.8M7.3 11v2.6M16.7 11v2.6"/></g>',
  merma:'<path class="t" d="M4.5 8.5h15v10.3a1.7 1.7 0 0 1-1.7 1.7H6.2a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M3.5 5.2h17v3.3h-17z"/><path d="M4.5 8.5v10.3a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7V8.5"/><g class="a"><path d="M12 11.2v5.6M9.6 14.4l2.4 2.4 2.4-2.4"/></g>',
  perdidas:'<path class="t" d="M3.4 12.4V4.6a1.2 1.2 0 0 1 1.2-1.2h7.8l8.3 8.3a1.6 1.6 0 0 1 0 2.3l-6.3 6.3a1.6 1.6 0 0 1-2.3 0z"/><path d="M3.4 12.4V4.6a1.2 1.2 0 0 1 1.2-1.2h7.8l8.3 8.3a1.6 1.6 0 0 1 0 2.3l-6.3 6.3a1.6 1.6 0 0 1-2.3 0z"/><circle class="af" cx="8" cy="8" r="1.7"/><g class="a"><path d="M10.6 14.6l4-4"/></g>',
  caja:'<rect class="t" x="2.6" y="6.6" width="18.8" height="12.6" rx="2.6"/><rect x="2.6" y="6.6" width="18.8" height="12.6" rx="2.6"/><path d="M5.2 6.6 16.8 3.6a1.4 1.4 0 0 1 1.7 1.1l.4 1.9"/><path d="M15.4 11.2h6v4.4h-6a2.2 2.2 0 0 1 0-4.4z"/><circle class="af" cx="16.2" cy="13.4" r="1.15"/>',
  cobranza:'<circle class="t" cx="14.6" cy="8.4" r="5"/><circle cx="14.6" cy="8.4" r="5"/><path d="M2.6 14.6h3.2l3.6 1.6h3.8a1.6 1.6 0 0 1 0 3.2H9.6"/><path d="M2.6 20.6h3.6l3.6.9 8.4-3.1 2.2-1.8a1.4 1.4 0 0 0-1.8-2.2l-3.4 2.3"/><g class="a"><path d="M14.6 6.2v4.4M13.1 7.4h2.4a.8.8 0 0 1 0 1.6h-1.8a.8.8 0 0 0 0 1.6h2.4"/></g>',
  cobro:'<rect class="t" x="2.6" y="5.6" width="18.8" height="13" rx="2.4"/><rect x="2.6" y="5.6" width="18.8" height="13" rx="2.4"/><path d="M2.6 9.6h18.8"/><rect class="af" x="5.2" y="12.6" width="4.4" height="3" rx=".9"/><path d="M13.4 14.2h4.6"/>',
  jornada:'<circle class="t" cx="12" cy="13.2" r="7.6"/><circle cx="12" cy="13.2" r="7.6"/><path d="M12 9.4v4l2.6 1.6"/><g class="a"><path d="M10 2.6h4M12 2.6v3"/></g><path d="M18.4 6.4l1.4-1.4"/>',
  cierre:'<rect class="t" x="4.4" y="10.4" width="15.2" height="10.6" rx="2.6"/><rect x="4.4" y="10.4" width="15.2" height="10.6" rx="2.6"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/><g class="a"><path d="M9.2 15.6l1.9 1.9 3.7-3.8"/></g>',
  recorrido:'<path d="M6 18.6c0-3.4 3.6-3.4 6-4.8s4.6-2.7 4.6-5.8" stroke-dasharray="2.2 2.6"/><circle class="t" cx="6" cy="18.6" r="2.6"/><circle cx="6" cy="18.6" r="2.6"/><path class="af" d="M16.8 2.6a3.4 3.4 0 0 1 3.4 3.4c0 2.5-3.4 5.3-3.4 5.3s-3.4-2.8-3.4-5.3a3.4 3.4 0 0 1 3.4-3.4z"/><circle cx="16.8" cy="6" r="1.1" fill="#fff" stroke="none"/>',
  mapa:'<path class="t" d="M3 6.6 8.6 4.2l6.8 2.6L21 4.4v13.2l-5.6 2.4-6.8-2.6L3 19.8z"/><path d="M3 6.6 8.6 4.2l6.8 2.6L21 4.4v13.2l-5.6 2.4-6.8-2.6L3 19.8z"/><path d="M8.6 4.2v13.2M15.4 6.8V20"/><circle class="af" cx="12" cy="11.6" r="1.7"/>',
  documentos:'<path class="t" d="M6.4 2.6h8l4.6 4.6v12.6a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V4.2a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M6.4 2.6h8l4.6 4.6v12.6a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V4.2a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M14.4 2.6v4.6H19M8.4 15.4h7.2M8.4 18.4h4.6"/><g class="a"><path d="M8.4 12.2h4"/></g>',
  doc:'<path class="t" d="M6.4 2.6h8l4.6 4.6v12.6a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V4.2a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M6.4 2.6h8l4.6 4.6v12.6a1.6 1.6 0 0 1-1.6 1.6H6.4a1.6 1.6 0 0 1-1.6-1.6V4.2a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M14.4 2.6v4.6H19M8.4 15.4h7.2M8.4 18.4h4.6"/><g class="a"><path d="M8.4 12.2h4"/></g>',
  check:'<rect class="t" x="4.6" y="4" width="14.8" height="17.4" rx="2.2"/><rect x="4.6" y="4" width="14.8" height="17.4" rx="2.2"/><path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1"/><g class="a"><path d="M8.4 11l1.6 1.6 3-3.2"/></g><path d="M14.8 11.6h1.4M8.4 16.4h7.4"/>',
  productos:'<path class="t" d="M3 7.6A2.4 2.4 0 0 1 5.4 5.2h13.2A2.4 2.4 0 0 1 21 7.6v8.8a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 16.4z"/><path d="M3 7.6A2.4 2.4 0 0 1 5.4 5.2h13.2A2.4 2.4 0 0 1 21 7.6v8.8a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 16.4z"/><path d="M7 9v6M9.6 9v6M14.6 9v6M17 9v6"/><g class="a"><path d="M12.1 9v6"/></g>',
  equipo:'<circle class="t" cx="9" cy="8.2" r="3.7"/><circle cx="9" cy="8.2" r="3.7"/><path d="M2.8 19.6a6.2 6.2 0 0 1 12.4 0"/><path d="M17.4 13.6a5.6 5.6 0 0 1 3.8 5.4"/><path class="af" d="m18.2 3.2.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2.1-.3z"/>',
  vendedores:'<circle class="t" cx="9" cy="8.2" r="3.7"/><circle cx="9" cy="8.2" r="3.7"/><path d="M2.8 19.6a6.2 6.2 0 0 1 12.4 0"/><path d="M17.4 13.6a5.6 5.6 0 0 1 3.8 5.4"/><path class="af" d="m18.2 3.2.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2.1-.3z"/>',
  perfil:'<path class="t" d="M12 2.8 19.4 5.6v5.8c0 4.6-3.1 8.1-7.4 9.8-4.3-1.7-7.4-5.2-7.4-9.8V5.6z"/><path d="M12 2.8 19.4 5.6v5.8c0 4.6-3.1 8.1-7.4 9.8-4.3-1.7-7.4-5.2-7.4-9.8V5.6z"/><circle cx="12" cy="10" r="2.5"/><path d="M8 16.4a4.6 4.6 0 0 1 8 0"/><circle class="af" cx="17.6" cy="4.8" r="1.4"/>',
  ayuda:'<circle class="t" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.9"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6"/><g class="a"><path d="M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/></g>',
  bono:'<circle class="t" cx="12" cy="14.6" r="6.2"/><circle cx="12" cy="14.6" r="6.2"/><g class="a"><path d="M8 2.6l2.6 6.2M16 2.6l-2.6 6.2"/></g><path d="m12 11.4 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z"/>',
  qr:'<rect class="t" x="3" y="3" width="7.4" height="7.4" rx="1.4"/><rect class="t" x="13.6" y="3" width="7.4" height="7.4" rx="1.4"/><rect class="t" x="3" y="13.6" width="7.4" height="7.4" rx="1.4"/><rect x="3" y="3" width="7.4" height="7.4" rx="1.4"/><rect x="13.6" y="3" width="7.4" height="7.4" rx="1.4"/><rect x="3" y="13.6" width="7.4" height="7.4" rx="1.4"/><rect class="af" x="13.6" y="13.6" width="3.2" height="3.2" rx=".6"/><rect class="af" x="17.8" y="17.8" width="3.2" height="3.2" rx=".6"/><path d="M17.8 13.6H21M13.6 17.8v3.2"/>',
  traspaso:'<rect class="t" x="2.8" y="4.4" width="18.4" height="15.2" rx="3.4"/><path d="M5.6 9.2h12.6l-3-3"/><g class="a"><path d="M18.4 14.8H5.8l3 3"/></g>',
  /* 2.149 · camión + reloj: «entrega pendiente», la metáfora estándar de logística (Material, Streamline, Flowbite).
     Distinto del camión de Abastecimiento: aquí el reloj naranja va delante, con esfera propia. */
  reparto:'<path class="t" d="M9.6 8.6h4v8.6H4.2a1.6 1.6 0 0 1-1.6-1.6v-2.4"/><path d="M12.6 8.6h1v8.6H9.6M2.6 13.2v2.4a1.6 1.6 0 0 0 1.6 1.6h.8"/><path d="M13.6 10.8h3.8l3.4 3.6v2.8h-1.4"/><circle cx="7" cy="18.2" r="1.9"/><circle cx="17" cy="18.2" r="1.9"/><circle cx="7.4" cy="7.6" r="5" fill="var(--surface,#fff)"/><g class="a"><circle cx="7.4" cy="7.6" r="5"/><path class="rep-h" d="M7.4 5.2v2.6l1.8 1.1"/></g>',
  coberturas:'<circle class="t" cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.4"/><circle class="af" cx="12" cy="12" r="2.1"/>',
  competencia:'<path class="t" d="M2.4 12s3.6-6.6 9.6-6.6S21.6 12 21.6 12s-3.6 6.6-9.6 6.6S2.4 12 2.4 12z"/><path d="M2.4 12s3.6-6.6 9.6-6.6S21.6 12 21.6 12s-3.6 6.6-9.6 6.6S2.4 12 2.4 12z"/><circle cx="12" cy="12" r="3.2"/><circle class="af" cx="12" cy="12" r="1.3"/>',
  catalogo:'<path class="t" d="M12 6.6C10 5 7 4.4 3.4 4.9v13.6c3.6-.5 6.6.1 8.6 1.7z"/><path d="M12 6.6C10 5 7 4.4 3.4 4.9v13.6c3.6-.5 6.6.1 8.6 1.7 2-1.6 5-2.2 8.6-1.7V4.9C17 4.4 14 5 12 6.6z"/><path d="M12 6.6v13.6"/><path class="af" d="M15.6 5.1v4.6l1.4-1 1.4 1V4.9z"/>',
  dash:'<rect class="t" x="3" y="3" width="7.6" height="7.6" rx="1.8"/><rect class="t" x="3" y="13.4" width="7.6" height="7.6" rx="1.8"/><rect x="3" y="3" width="7.6" height="7.6" rx="1.8"/><rect x="3" y="13.4" width="7.6" height="7.6" rx="1.8"/><rect x="13.4" y="13.4" width="7.6" height="7.6" rx="1.8"/><rect class="af" x="13.4" y="3" width="7.6" height="7.6" rx="1.8"/>',
  panel:'<path d="M5 20.4v-5M10 20.4v-8.6M15 20.4v-6M20 20.4v-11"/><path class="t" d="M3 21h18v-1.6H3z"/><g class="a"><path d="M4 11.4l5-4.2 4 3 6.6-6"/><path d="M15.8 4.2h3.8V8"/></g>',
  mas:'<rect class="t" x="3.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect class="t" x="13.4" y="13.4" width="7.2" height="7.2" rx="2"/><rect x="3.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="3.4" y="13.4" width="7.2" height="7.2" rx="2"/><g class="a"><path d="M17 14.6v4.8M14.6 17h4.8"/></g>',
  nube:'<path class="t" d="M7 18.6a4.6 4.6 0 0 1-.6-9.1A6 6 0 0 1 18 9.2a4.1 4.1 0 0 1-.6 9.4z"/><path d="M7 18.6a4.6 4.6 0 0 1-.6-9.1A6 6 0 0 1 18 9.2a4.1 4.1 0 0 1-.6 9.4z"/><g class="a"><path d="M12 16.4v-5.2M9.8 13.4 12 11.2l2.2 2.2"/></g>',
  vence:'<path d="M6.6 2.8h10.8M6.6 21.2h10.8"/><path class="t" d="M8 3v3.4a4 4 0 0 0 1.6 3.2L12 12l2.4-2.4A4 4 0 0 0 16 6.4V3z"/><path d="M8 3v3.4a4 4 0 0 0 1.6 3.2L12 12l2.4-2.4A4 4 0 0 0 16 6.4V3M8 21v-3.4a4 4 0 0 1 1.6-3.2L12 12l2.4 2.4a4 4 0 0 1 1.6 3.2V21"/><path class="af" d="M9.2 21v-2.2l2.8-2 2.8 2V21z"/>',
  oferta:'<path class="t" d="M3.4 12.4V4.6a1.2 1.2 0 0 1 1.2-1.2h7.8l8.3 8.3a1.6 1.6 0 0 1 0 2.3l-6.3 6.3a1.6 1.6 0 0 1-2.3 0z"/><path d="M3.4 12.4V4.6a1.2 1.2 0 0 1 1.2-1.2h7.8l8.3 8.3a1.6 1.6 0 0 1 0 2.3l-6.3 6.3a1.6 1.6 0 0 1-2.3 0z"/><g class="a"><path d="M9.6 15 15 9.6"/><circle cx="10.2" cy="10.2" r=".9"/><circle cx="14.4" cy="14.4" r=".9"/></g>',
  llave:'<path class="t" d="M14.7 6.3a4.1 4.1 0 0 0-5.5 5.5l-5.6 5.6a1.7 1.7 0 0 0 2.4 2.4l5.6-5.6a4.1 4.1 0 0 0 5.5-5.5l-2.6 2.6-2.4-.6-.6-2.4z"/><path d="M14.7 6.3a4.1 4.1 0 0 0-5.5 5.5l-5.6 5.6a1.7 1.7 0 0 0 2.4 2.4l5.6-5.6a4.1 4.1 0 0 0 5.5-5.5l-2.6 2.6-2.4-.6-.6-2.4z"/><circle class="af" cx="5.1" cy="18.9" r="1"/>',
  camara:'<rect class="t" x="2.6" y="6.6" width="18.8" height="13.4" rx="3"/><rect x="2.6" y="6.6" width="18.8" height="13.4" rx="3"/><path d="M8.4 6.6 10 4h4l1.6 2.6"/><circle cx="12" cy="13.2" r="3.6"/><circle class="af" cx="17.8" cy="10" r="1.1"/>',
  editar:'<path class="t" d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.4 6.6l4 4"/><path class="af" d="M4 20l.9-3.9 3 3z"/>',
  dots:'<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  chev:'<path d="M9 6l6 6-6 6"/>'
};
const ico = (k,s=20) => `<svg class="ri ri-${k}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]||ICONS.dots}</svg>`;
const VISTAS = [
  ['dashboard','Dashboard','dash','Día'],['panel','Avance del mes','panel','Día'],['inicio','Inicio','inicio','Día'],['jornada','Jornada','jornada','Día'],['clientes','Clientes del día','clientes','Día'],['pedido','Nuevo pedido','pedido','Día'],
  ['abastecimiento','Abastecimiento','abast','Día'],['stock','Mi stock','stock','Día'],['merma','Merma y conteo','merma','Día'],['caja','Movimientos de caja','caja','Día'],['cobranza','Cobranza','cobranza','Día'],['perdidas','Venta perdida','perdidas','Día'],['competencia','Exhibición y competencia','competencia','Día'],['catalogo','Catálogo para clientes','catalogo','Día'],['traspasos','Traspasos de stock','traspaso','Día'],['cierre','Cierre de jornada','cierre','Día'],['recorrido','Recorrido GPS','recorrido','Día'],['mapa','Mapa de la ruta','mapa','Día'],['documentos','Documentos emitidos','documentos','Día'],['checklist','Check List Flota','check','Día'],
  ['productos','Productos y precios','productos','Administración'],['vendedores','Vendedores','equipo','Administración'],['perfil','Perfil y respaldo','perfil','Administración'],['ayuda','Ayuda y manual','ayuda','Ayuda']
];
function pendientes(){
  return {
    jornada: !!yo() && !jornadaAbierta(),
    checklist: !!yo() && (!checklistSemana() || DB.ck.cola.length>0),
    abastecimiento: !!(abastBorrador()?.lineas.length)
  };
}
function navs(actual){
  const pen = pendientes();
  let html = '', grp = '';
  VISTAS.filter(v=>esAdmin() || !SOLO_ADMIN.includes(v[0])).forEach(([k,t,i,g])=>{
    if (g!==grp){ grp=g; html += `<div class="grp">${g}</div>`; }
    html += `<a class="nav-a" href="#${k}" ${k===actual?'aria-current="page"':''}>${ico(i)}${t}${pen[k]?'<span class="badge pill warn">!</span>':''}</a>`;
  });
  $('#side').innerHTML = html;
  const abajo = [['inicio','Inicio','inicio'],['clientes','Clientes','clientes'],['pedido','Pedido','pedido'],['abastecimiento','Abastec.','abast'],['mas','Más','mas']];
  const enMas = ['mas','ayuda','recorrido','mapa','bono','stock','merma','caja','jornada','documentos','checklist','productos','vendedores','perfil'].includes(actual);
  $('#bottom').innerHTML = abajo.map(([k,t,i])=>{
    const cur = k===actual || (k==='mas' && enMas) || (k==='inicio' && (actual==='dashboard' || actual==='panel'));
    const dot = (k==='abastecimiento' && pen.abastecimiento) || (k==='mas' && (pen.jornada||pen.checklist));
    if (k==='pedido') return `<a href="#${k}" class="fab" ${cur?'aria-current="page"':''}><span class="fab-i">${ico(i,24)}</span>${t}</a>`;
    return `<a href="#${k}" ${cur?'aria-current="page"':''}>${ico(i,22)}${t}${dot?'<span class="dotbadge" aria-label="Hay pendientes"></span>':''}</a>`;
  }).join('');
}
function selUsuario(){
  const s = sesionUser(); if (!s){ $('#who').innerHTML=''; return; }
  const act = DB.vendedores.filter(v=>v.activo);
  $('#who').innerHTML = (esAdmin()
    ? `<select id="usuario" class="input" style="min-height:40px" aria-label="Ver la app como">${act.map(v=>`<option value="${esc(v.id)}" ${v.id===DB.actual?'selected':''}>${v.id===s.id?'Yo · ':''}${esc(v.nombre)}${v.ruta?' · '+esc(v.ruta):''}</option>`).join('')}</select>`
    : `<span class="who-name"><span class="avatar" aria-hidden="true">${esc((s.ruta||s.nombre).slice(0,3))}</span><span>${esc(s.nombre)} · ${esc(s.ruta)}</span></span>`)
    + `<button class="btn sm" type="button" data-a="salir">Salir</button>`;
}
let toastT;
function toast(msg, ms=2800){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,ms); }
function confirmar(titulo, texto, ok, etiqueta='Confirmar', cancelar='Cancelar'){
  $('#modal-t').textContent=titulo; $('#modal-p').textContent=texto; $('#modal-si').textContent=etiqueta; $('#modal-no').textContent=cancelar;
  const m=$('#modal'); m.hidden=false; $('#modal-si').focus();
  const cerrar=()=>{m.hidden=true; $('#modal-si').onclick=null; $('#modal-no').onclick=null;};
  $('#modal-no').onclick=cerrar; $('#modal-si').onclick=()=>{cerrar(); ok();};
}
function copiar(texto, boton){
  const ok = () => toast('Copiado. Pégalo donde lo necesites.');
  const falla = () => { const ta = document.createElement('textarea'); ta.value = texto; ta.className='input'; ta.rows=6; ta.readOnly = true; boton.insertAdjacentElement('afterend', ta); ta.focus(); ta.select(); toast('Selecciona el texto y cópialo.'); };
  try { navigator.clipboard.writeText(texto).then(ok, falla); } catch(e){ falla(); }
}
function sinVendedor(){
  return `<div class="card"><div class="empty"><h3>Primero agrega un vendedor</h3><p>La app trabaja a nombre del vendedor elegido arriba.</p><a class="btn primary" href="#vendedores">Agregar vendedor</a></div></div>`;
}

