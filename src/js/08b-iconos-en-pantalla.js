/* ================= 2.148 · Íconos Rumbo dentro del texto =================
   Los emojis de títulos, botones, chips y avisos se cambian por los íconos propios de Rumbo (mismo trazo,
   tinte y detalle naranja que la barra de navegación). Así la app se ve igual en cualquier teléfono:
   los emojis cambian según la marca del celular, estos no.
   Los mensajes que se envían por WhatsApp no se tocan: siguen saliendo con sus emojis. */
Object.assign(ICONS, {
  ok:'<circle class="t" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><g class="a"><path d="m8.2 12.3 2.6 2.6 5-5.4"/></g>',
  no:'<circle class="t" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><g class="a"><path d="m9 9 6 6M15 9l-6 6"/></g>',
  alerta:'<path class="t" d="M10.3 4.2a2 2 0 0 1 3.4 0l7.4 12.8a2 2 0 0 1-1.7 3H4.6a2 2 0 0 1-1.7-3z"/><path d="M10.3 4.2a2 2 0 0 1 3.4 0l7.4 12.8a2 2 0 0 1-1.7 3H4.6a2 2 0 0 1-1.7-3z"/><g class="a"><path d="M12 9.4v4.2"/></g><circle class="af" cx="12" cy="16.6" r="1.05"/>',
  pin:'<path class="t" d="M12 21.2s-6.6-5.6-6.6-11a6.6 6.6 0 0 1 13.2 0c0 5.4-6.6 11-6.6 11z"/><path d="M12 21.2s-6.6-5.6-6.6-11a6.6 6.6 0 0 1 13.2 0c0 5.4-6.6 11-6.6 11z"/><circle class="af" cx="12" cy="10.2" r="2.3"/>',
  msg:'<path class="t" d="M4 5.6A2.2 2.2 0 0 1 6.2 3.4h11.6A2.2 2.2 0 0 1 20 5.6v8.8a2.2 2.2 0 0 1-2.2 2.2H10l-4.6 3.8v-3.8h.8A2.2 2.2 0 0 1 4 14.4z"/><path d="M4 5.6A2.2 2.2 0 0 1 6.2 3.4h11.6A2.2 2.2 0 0 1 20 5.6v8.8a2.2 2.2 0 0 1-2.2 2.2H10l-4.6 3.8v-3.8"/><g class="a"><path d="M8.4 8.8h7.2M8.4 12h4.4"/></g>',
  print:'<rect class="t" x="3" y="8.4" width="18" height="8.6" rx="2"/><path d="M7 8.4V3.6h10v4.8"/><path d="M7 17H5a2 2 0 0 1-2-2v-4.6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-2"/><rect x="7" y="13.6" width="10" height="7" rx="1"/><circle class="af" cx="17.4" cy="11.4" r="1"/>',
  escudo:'<path class="t" d="M12 2.8 19.4 5.6v5.8c0 4.6-3.1 8.1-7.4 9.8-4.3-1.7-7.4-5.2-7.4-9.8V5.6z"/><path d="M12 2.8 19.4 5.6v5.8c0 4.6-3.1 8.1-7.4 9.8-4.3-1.7-7.4-5.2-7.4-9.8V5.6z"/><g class="a"><path d="m8.8 11.8 2.2 2.2 4.2-4.4"/></g>',
  fuego:'<path class="t" d="M12 21.2c-3.9 0-6.6-2.7-6.6-6.3 0-3.9 3.2-5.6 3.9-9.9 2.6 1.4 4.3 3.7 4.6 6.2.9-.6 1.6-1.6 1.8-3 1.8 1.7 2.9 4.1 2.9 6.7 0 3.6-2.7 6.3-6.6 6.3z"/><path d="M12 21.2c-3.9 0-6.6-2.7-6.6-6.3 0-3.9 3.2-5.6 3.9-9.9 2.6 1.4 4.3 3.7 4.6 6.2.9-.6 1.6-1.6 1.8-3 1.8 1.7 2.9 4.1 2.9 6.7 0 3.6-2.7 6.3-6.6 6.3z"/><path class="af" d="M12 21.2a2.8 2.8 0 0 1-2.8-2.8c0-1.9 1.6-2.6 2.8-4.6 1.2 2 2.8 2.7 2.8 4.6a2.8 2.8 0 0 1-2.8 2.8z"/>',
  enviar:'<path class="t" d="M20.8 3.2 3.4 10.4l6.8 3.4 3.4 6.8z"/><path d="M20.8 3.2 3.4 10.4l6.8 3.4 3.4 6.8z"/><g class="a"><path d="M20.8 3.2 10.2 13.8"/></g>',
  cal:'<rect class="t" x="3.4" y="5" width="17.2" height="15.6" rx="2.6"/><rect x="3.4" y="5" width="17.2" height="15.6" rx="2.6"/><path d="M3.4 10h17.2M8 3v4M16 3v4"/><rect class="af" x="13.4" y="13.2" width="3.6" height="3.6" rx=".8"/>',
  clip:'<path d="m20.4 11.6-8 8a5.2 5.2 0 0 1-7.4-7.4l8.4-8.4a3.5 3.5 0 0 1 4.9 4.9l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4l7.6-7.6"/><circle class="af" cx="19.6" cy="4.4" r="1.2"/>',
  telefono:'<rect class="t" x="6" y="2.6" width="12" height="18.8" rx="2.8"/><rect x="6" y="2.6" width="12" height="18.8" rx="2.8"/><path d="M10.4 5.6h3.2"/><circle class="af" cx="12" cy="18" r="1.1"/>',
  billete:'<rect class="t" x="2.6" y="6" width="18.8" height="12" rx="2.2"/><rect x="2.6" y="6" width="18.8" height="12" rx="2.2"/><circle cx="12" cy="12" r="2.8"/><g class="a"><path d="M6 9.4v5.2M18 9.4v5.2"/></g>',
  destello:'<path class="t" d="M10 3.4 11.6 8a3 3 0 0 0 1.9 1.9l4.6 1.6-4.6 1.6a3 3 0 0 0-1.9 1.9L10 19.6 8.4 15a3 3 0 0 0-1.9-1.9L1.9 11.5l4.6-1.6A3 3 0 0 0 8.4 8z"/><path d="M10 3.4 11.6 8a3 3 0 0 0 1.9 1.9l4.6 1.6-4.6 1.6a3 3 0 0 0-1.9 1.9L10 19.6 8.4 15a3 3 0 0 0-1.9-1.9L1.9 11.5l4.6-1.6A3 3 0 0 0 8.4 8z"/><path class="af" d="m18.4 2.6.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z"/>',
  brujula:'<circle class="t" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path class="af" d="m15.6 8.4-2.2 5-5 2.2 2.2-5z"/><circle cx="12" cy="12" r="1" fill="#fff" stroke="none"/>',
  imagen:'<rect class="t" x="3" y="4" width="18" height="16" rx="2.6"/><rect x="3" y="4" width="18" height="16" rx="2.6"/><path d="m3.6 17.4 5-5 4 4 2.4-2.4 5.4 5"/><circle class="af" cx="15.6" cy="9" r="1.7"/>',
  megafono:'<path class="t" d="M4 9.4h3.4L16.6 4.6v14.8L7.4 14.6H4z"/><path d="M4 9.4h3.4L16.6 4.6v14.8L7.4 14.6H4z"/><path d="M7.4 14.6 8.8 20h2.6l-1-4.4"/><g class="a"><path d="M19.4 9.4a3.6 3.6 0 0 1 0 5.2"/></g>',
  buscar:'<circle class="t" cx="10.6" cy="10.6" r="6.6"/><circle cx="10.6" cy="10.6" r="6.6"/><g class="a"><path d="m15.6 15.6 5 5"/></g>',
  web:'<circle class="t" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9S14.6 18.4 12 21c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/><circle class="af" cx="18.4" cy="5.6" r="1.4"/>',
  candado:'<rect class="t" x="4.4" y="10.4" width="15.2" height="10.6" rx="2.6"/><rect x="4.4" y="10.4" width="15.2" height="10.6" rx="2.6"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/><circle class="af" cx="12" cy="15.6" r="1.6"/>',
  firma:'<path class="t" d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><g class="a"><path d="M13 20.4h7.4"/></g>',
  reloj:'<circle class="t" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><g class="a"><path d="M12 7v5.2l3.4 2"/></g>',
  mano:'<path class="t" d="M3.6 12.6 7.8 8.4l3.2 1.2 2.6-2.4 3.6 1.4 3.2 3.4-6.4 6.6a1.6 1.6 0 0 1-2.3 0z"/><path d="M3.6 12.6 7.8 8.4l3.2 1.2M20.4 12 13.6 18.6a1.6 1.6 0 0 1-2.3 0L3.6 12.6"/><g class="a"><path d="m9.6 11.4 3.6-3.4a1.6 1.6 0 0 1 2.1-.1l5.1 4.1"/></g>'
});
const RI_EMOJI = {
  '✅':'ok','❌':'no','⛔':'no','⚠':'alerta','📍':'pin','💬':'msg','✉':'msg','📦':'stock','🚚':'abast','🚗':'abast',
  '🖨':'print','🛡':'escudo','🛒':'pedido','🔥':'fuego','📷':'camara','📲':'enviar','📤':'enviar','📋':'check',
  '📅':'cal','🔏':'cierre','🔒':'candado','📎':'clip','📄':'doc','🗂':'documentos','🏷':'oferta','🧭':'brujula',
  '📱':'telefono','📞':'telefono','💵':'billete','💳':'cobro','✨':'destello','☁':'nube','🖼':'imagen','📣':'megafono',
  '📝':'editar','✏':'editar','✍':'firma','📊':'panel','🎯':'coberturas','🔧':'llave','🔍':'buscar','🌐':'web',
  '🕘':'reloj','🕒':'reloj','⏳':'vence','🤝':'mano','👁':'competencia'
};
const RI_RE = new RegExp('('+Object.keys(RI_EMOJI).join('|')+')\\uFE0F?', 'gu');
const RI_SALTAR = /^(TEXTAREA|INPUT|SCRIPT|STYLE|PRE|CODE|OPTION|SELECT|svg|TITLE)$/i;
function riCambiar(raiz){
  if (!raiz) return;
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode(n){
    if (!RI_RE.test(n.nodeValue)) return NodeFilter.FILTER_REJECT; RI_RE.lastIndex = 0;
    for (let p = n.parentNode; p && p!==raiz.parentNode; p = p.parentNode){ if (p.nodeType===1 && (RI_SALTAR.test(p.tagName) || p.isContentEditable || p.hasAttribute('data-emoji'))) return NodeFilter.FILTER_REJECT; }
    return NodeFilter.FILTER_ACCEPT; } });
  const nodos = []; while (w.nextNode()) nodos.push(w.currentNode);
  nodos.forEach(n => {
    RI_RE.lastIndex = 0;
    const html = esc(n.nodeValue).replace(RI_RE, (m, e) => ico(RI_EMOJI[e], 18).replace('class="ri ', 'class="ri ri-in '));
    const t = document.createElement('template'); t.innerHTML = html; n.replaceWith(t.content);
  });
}
const riObs = new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(x => { if (x.nodeType===1) riCambiar(x); else if (x.nodeType===3 && x.parentNode) riCambiar(x.parentNode); }); });
function riIniciar(){ ['#view','#modal','#panel','#toast','.top','#bottom','#side'].forEach(s => { const el = document.querySelector(s); if (el){ riCambiar(el); riObs.observe(el, { childList:true, subtree:true }); } }); }
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', riIniciar); else setTimeout(riIniciar, 0);
