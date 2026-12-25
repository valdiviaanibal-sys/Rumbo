/* Auditoría 2.171: respuestas antiguas o restauradas pueden venir como objeto */
const ckResp = h => Array.isArray(h?.respuestas) ? h.respuestas : Object.values(h?.respuestas||{}).filter(x=>x && typeof x==='object');
/* ================= Check List Flota ================= */
// Formulario oficial incorporado en la app: queda igual en todos los teléfonos y no se pierde al borrar datos.
// Para fijarlo: conéctalo una vez, toca "Copiar configuración" y pega el texto aquí en lugar de null.
const CK_FIJO = {"formId": "1FAIpQLSd7Kce-p9OXH0fpAkeY4ChlW58XwNCinGS__BAfsgySRF6Vww", "titulo": "CHECK LIST FLOTA 2026", "preguntas": [{"id": "1752439112", "titulo": "Nombre y apellido", "tipo": "texto", "opciones": [], "req": true}, {"id": "1015588786", "titulo": "RUTA DE VENTA", "tipo": "lista", "opciones": ["600", "601", "602", "603", "604", "605", "606", "607", "608", "609", "610", "611", "612", "613", "614", "615", "616", "617", "618", "619", "620", "621", "622", "623", "624", "625", "626", "627", "628", "629", "631", "632", "633", "634", "635", "636", "B82", "638", "639", "640", "641", "642", "644", "645", "646", "647", "648", "649", "651", "652", "653", "654", "655", "656", "657", "658", "659", "660", "661", "662", "663", "664", "665", "666", "667", "669", "670", "671", "672", "673", "674", "675", "676", "677", "678", "679", "680", "681", "682", "683", "684", "685", "686", "687", "689", "690", "692", "693", "694", "699", "700", "701", "702", "703", "704", "705", "707", "709", "712", "716", "718", "720", "723", "724", "799", "800", "801", "802", "803", "805", "806", "808", "809", "810", "811", "812", "813", "814", "815", "816", "817", "818", "819", "820", "821", "822", "823", "824", "826", "827", "828", "829", "830", "832", "833", "834", "835", "836", "837", "838", "839", "840", "841", "842", "843", "844", "845", "846", "847", "849", "850", "851", "852", "853", "854", "855", "856", "857", "858", "859", "860", "861", "862", "863", "864", "865", "867", "868", "869", "870", "871", "872", "873", "874", "875", "876", "877", "878", "879", "880", "881", "882", "883", "884", "886", "888", "889", "890", "891", "892", "893", "894", "895", "896", "897", "898", "899", "900", "901", "902", "903", "904", "905", "906", "907", "908", "909", "910", "911", "912", "913", "914", "915", "918", "919", "920", "921", "922", "923", "924", "925", "926", "927", "928", "930", "931", "932", "933", "934", "935", "936", "937", "938", "939", "940", "941", "942", "943", "944", "945", "946", "947", "948", "949", "950", "951", "952", "953", "954", "955", "956", "957", "958", "959", "960", "961", "962", "963", "964", "965", "966", "967", "968", "969", "970", "972", "973", "974", "975", "977", "978", "979", "980", "981", "982", "983", "984", "985", "986", "987", "988", "990", "991", "992", "993", "995", "996", "997", "998", "999", "A01", "A02", "A03", "A06", "A07", "A08", "A10", "A11", "A12", "A13", "A14", "A16", "A17", "A19", "A20", "A21", "A22", "A23", "A24", "A25", "A26", "A27", "A28", "A29", "A30", "A31", "A32", "A33", "A34", "A35", "A36", "A37", "A38", "A40", "A41", "A43", "A44", "A45", "A46", "A47", "A49", "A50", "A51", "A53", "A54", "A55", "A56", "A57", "A58", "A59", "A61", "A63", "A64", "A65", "A66", "A67", "A68", "A69", "A70", "A71", "A72", "A75", "A76", "A77", "A78", "A80", "A81", "A82", "A83", "A84", "A85", "A87", "A88", "A90", "A91", "A92", "A94", "A95", "A96", "A97", "A98", "A99", "B01", "B02", "B04", "B05", "B09", "B10", "B11", "B13", "B14", "B15", "B16", "B17", "B18", "B19", "B20", "B22", "B23", "B24", "B26", "B27", "B29", "B30", "B31", "B32", "B33", "B34", "B35", "B36", "B37", "B38", "B39", "B40", "B43", "B44", "B45", "B47", "B48", "B49", "B50", "B51", "B52", "B53", "B54", "B55", "B56", "B57", "B58", "B60", "B61", "B62", "B63", "B64", "B65", "B66", "B67", "B68", "B69", "B70", "B71", "B72", "B74", "B75", "B76", "B77", "B79", "B80", "B81", "650", "B83", "B84", "B86", "B87", "B88", "B90", "B91", "B93", "B94", "B95", "B96", "B98", "B99", "C01", "C02", "C03", "C04", "C05", "C06", "C07", "C08", "C09", "C10", "C11", "C12", "C13", "C14", "C15", "C16", "C17", "C18", "C19", "C23", "C26", "C27", "C28", "C30", "C31", "C32", "C35", "C38", "C39", "C41", "C42", "C43", "C44", "C45", "C47", "C48", "C49", "C50", "C51", "C52", "C54", "C55", "C57", "C58", "C59", "C60", "C61", "C62", "C64", "C66", "C67", "C68", "C70", "C71", "C72", "C73", "C74", "C75", "C77", "C78", "C79", "C80", "C81", "C82", "C84", "C85", "C87", "C88", "C89", "C90", "C91", "C92", "C93", "C94", "C95", "C96", "C97", "C98", "C99", "D01", "D02", "D03", "D04", "D05"], "req": true}, {"id": "1254741409", "titulo": "Jefatura", "tipo": "radio", "opciones": ["Bernardo Santiago Martinez Azocar", "Braulio Javier Pacheco Guerrero", "Carlos Andres Painepil Bustos", "Claudio Alejandro Ortiz Martínez", "Daniel Eduardo Canales Ramos", "Emilio José Soto Gómez", "Ernesto Alexis Ovando Monsalves", "M013", "Freddy Enrique Murga Mondaca", "Gabriel Alejandro Alarcon Cornejo", "Guillermo Andrés Salazar Leon", "Gustavio Valentín Urbina Reinoso", "Heber Osvaldo Andrade Mendoza", "Henner Jose Malave Guazz", "Ivan Patricio Currihual Rojas", "Javier Alejandro Sepulveda Blanco", "Javier Alejandro Painen Painen", "Johans Ferssen Castillo Zepeda", "John Alberto Rosales Cartes", "John Calderón Jacome", "Jose Luis Neguel Diaz", "Juan Carlos Márquez Crisóstomo", "Juan Rodrigo Villegas Menares", "Karina Alejandra Vasquez Ulloa", "Katherine Gonzalez Ramos", "Luis Felipe Labra Osorio", "Luis Humberto Lopez Muñoz", "Licarayen Romina Morales Vasquez", "Miguel Hipólito Henriquez Guzmán", "Nestor Fabian Osses Godoy", "Patricio Enrique Sarmiento Álvarez", "Pedro Donato Miranda Casas", "Ramiro Marcel Candia Contreras", "Robert Osman Betancour Riquelme", "Robert Rene Cortes Onel", "Roberto Javier Gallegos Silva", "Rubén Marcelo Caballero Canales", "Sebastian Alexander Diaz Saavedra", "Sergio Elías Rosales Porma", "Víctor Hugo Cáceres Castillo", "Víctor Hugo Ponce Estay", "Víctor Ricardo Navarrete Bastias", "Yeison Patricio Barria Mesas"], "req": true}, {"id": "1688697648", "titulo": "Patente (AAAA00)", "tipo": "texto", "opciones": [], "req": true}, {"id": "1960008022", "titulo": "Odómetro (KM)", "tipo": "texto", "opciones": [], "req": true}, {"id": "282096457", "titulo": "Próxima mantención (KM)", "tipo": "texto", "opciones": [], "req": true}, {"id": "1991398207", "titulo": "Estado frenos", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "246217770", "titulo": "Estado de suspensión", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "1424236339", "titulo": "Estado de transmisión", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "1637661587", "titulo": "Estado de neumáticos", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "109601679", "titulo": "Estado de luces", "tipo": "radio", "opciones": ["Buena", "Malo"], "req": true}, {"id": "302709933", "titulo": "Estado de batería", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "434427421", "titulo": "Cinturón de seguridad", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "795450107", "titulo": "Kit de emergencia (Triangulo, botiquín)", "tipo": "radio", "opciones": ["Pendiente triangulo", "Pendiente botiquin", "Pendiente botiquin y triangulo", "Accesorios completos"], "req": true}, {"id": "675051677", "titulo": "ESTADO EXTINTOR", "tipo": "radio", "opciones": ["Operativo", "Vencido"], "req": true}, {"id": "1645113237", "titulo": "Llave de rueda y barrote", "tipo": "radio", "opciones": ["OK", "No tiene"], "req": true}, {"id": "1516936445", "titulo": "Chicharra de retroceso", "tipo": "radio", "opciones": ["Buena", "Mala"], "req": true}, {"id": "1243005071", "titulo": "Chapas de puerta cabina", "tipo": "radio", "opciones": ["Operativas ambas", "Dañada Conductor", "Dañada Copiloto", "Ambas Dañadas"], "req": true}, {"id": "1817943334", "titulo": "Chapa de puerta cargo", "tipo": "radio", "opciones": ["Operativa", "Mala"], "req": true}, {"id": "1607940008", "titulo": "Permiso de circulación", "tipo": "radio", "opciones": ["OK", "Vencido"], "req": true}, {"id": "962544696", "titulo": "Seguro obligatorio", "tipo": "radio", "opciones": ["OK", "Vencido"], "req": true}, {"id": "1533840815", "titulo": "Homologación / Revisión técnica", "tipo": "radio", "opciones": ["OK", "Vencido"], "req": true}, {"id": "1466359176", "titulo": "Gases", "tipo": "radio", "opciones": ["OK", "Vencido"], "req": true}, {"id": "309739470", "titulo": "Licencia de conducir", "tipo": "radio", "opciones": ["OK", "Vencido"], "req": true}, {"id": "913212085", "titulo": "Parabrisas", "tipo": "radio", "opciones": ["Operativo", "Dañado"], "req": true}, {"id": "1424290555", "titulo": "Espejos laterales", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "658288345", "titulo": "Calefacción", "tipo": "radio", "opciones": ["Buena", "Mala"], "req": true}, {"id": "1280126287", "titulo": "Radio", "tipo": "radio", "opciones": ["Operativa", "No operativa"], "req": true}, {"id": "1317717344", "titulo": "Rueda de repuesto", "tipo": "radio", "opciones": ["Operativa", "No Operativa"], "req": true}, {"id": "228251390", "titulo": "Llave y perno de seguridad", "tipo": "radio", "opciones": ["Ambas OK", "Sin llave", "Sin perno", "Ninguna"], "req": true}, {"id": "1142181429", "titulo": "Picaporte", "tipo": "radio", "opciones": ["Operativo", "Dañado"], "req": true}, {"id": "1381493267", "titulo": "Estado repisas (Bordes filosos)", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "973167901", "titulo": "Estado repisas (Estructuras)", "tipo": "radio", "opciones": ["Bueno", "Malo"], "req": true}, {"id": "289027367", "titulo": "Observaciones generales", "tipo": "parrafo", "opciones": [], "req": true}]};
const ckCfg = () => DB.ck.config || CK_FIJO;
const CK_DEF = ['Luces','Frenos','Neumáticos','Niveles (aceite y agua)','Espejos y vidrios','Extintor y botiquín','Documentos del vehículo al día','Limpieza de la cabina'];
function preguntasCk(){
  if (ckCfg()) return ckCfg().preguntas;
  return [{id:'patente',titulo:'Patente',tipo:'texto',req:true},{id:'km',titulo:'Kilometraje',tipo:'numero',req:true}]
    .concat(CK_DEF.map((t,i)=>({id:'i'+i,titulo:t,tipo:'radio',opciones:['OK','Falla'],req:true})))
    .concat([{id:'obs',titulo:'Observaciones o detalle de fallas',tipo:'parrafo',req:false}]);
}
const CK_RECORDAR = /nombre|ruta|jefatura|patente/i;
const CK_MALO = /falla|malo|mala|vencid|dañad|no operativ|no tiene|pendiente|^sin |ninguna|no ok/i;
function previoCk(q){
  const u = yo(); if (!CK_RECORDAR.test(q.titulo)) return '';
  const h = DB.ck.historial.find(x=>x.vendedorId===DB.actual && ckResp(x).some(r=>r.id===q.id));
  const v = h ? ckResp(h).find(r=>r.id===q.id).valor : '';
  if (v) return v;
  if (/nombre/i.test(q.titulo) && u && !/ejemplo/i.test(u.nombre)) return u.nombre;
  if (/ruta/i.test(q.titulo) && u && (q.opciones||[]).includes(u.ruta)) return u.ruta;
  return '';
}
const urlPrellenado = (formId, respuestas) => 'https://docs.google.com/forms/d/e/'+formId+'/viewform?usp=pp_url&'+respuestas.filter(r=>r.valor).flatMap(r=>(r.lista||[r.valor]).map(v=>'entry.'+encodeURIComponent(r.id)+'='+encodeURIComponent(v))).join('&');
function campoCk(q){
  if (esQOdo(q)) return campoOdo(q);
  const pv = previoCk(q);
  const id = 'ck-'+q.id, req = q.req?' <span class="muted xs">(obligatoria)</span>':'';
  if (q.tipo==='radio' && q.opciones.length<=4 && q.opciones.every(o=>o.length<16)) return `<fieldset class="q" style="border:0;margin:0;padding-left:0;padding-right:0"><legend class="lbl" style="padding:0;margin-bottom:8px">${esc(q.titulo)}${req}</legend><div class="okfalla">${q.opciones.map(o=>`<label><input type="radio" name="${id}" value="${esc(o)}" ${pv===o?'checked':''}>${esc(o)}</label>`).join('')}</div></fieldset>`;
  if (q.tipo==='radio' || q.tipo==='lista') return `<div class="q"><label class="lbl" for="${id}">${esc(q.titulo)}${req}</label><select class="input" id="${id}" name="${id}"><option value="">Elegir…</option>${q.opciones.map(o=>`<option ${pv===o?'selected':''}>${esc(o)}</option>`).join('')}</select></div>`;
  if (q.tipo==='casillas') return `<fieldset class="q" style="border:0;margin:0;padding-left:0;padding-right:0"><legend class="lbl" style="padding:0">${esc(q.titulo)}${req}</legend>${q.opciones.map(o=>`<label class="check"><input type="checkbox" name="${id}" value="${esc(o)}">${esc(o)}</label>`).join('')}</fieldset>`;
  if (q.tipo==='parrafo') return `<div class="q"><label class="lbl" for="${id}">${esc(q.titulo)}${req}</label><textarea class="input" id="${id}" name="${id}" rows="3"></textarea></div>`;
  const tipoInput = q.tipo==='fecha'?'date':q.tipo==='hora'?'time':'text';
  const modo = q.tipo==='numero' ? ' inputmode="numeric"' : '';
  const def = q.tipo==='fecha' ? hoy() : pv;
  return `<div class="q"><label class="lbl" for="${id}">${esc(q.titulo)}${req}</label><input class="input" type="${tipoInput}"${modo} id="${id}" name="${id}" value="${esc(def)}"></div>`;
}
function vChecklist(){
  const u = yo(); if (!u) return sinVendedor();
  const hecho = checklistSemana();
  const hist = DB.ck.historial.filter(h=>h.vendedorId===DB.actual).slice(0,8);
  const cfg = ckCfg(); const fijo = !DB.ck.config && !!CK_FIJO;
  return `<div><h1>Check List Flota</h1><p class="muted small">Revisión semanal del vehículo · ${cfg?'Conectado al formulario «'+esc(cfg.titulo)+'»':'Formulario oficial sin conectar'}</p></div>
  ${hecho?`<p class="notice ok">Hecho esta semana: ${esc(fechaCorta(hecho.fecha))} a las ${hora(hecho.fecha)}.</p>`:'<p class="notice">Falta el check list de esta semana.</p>'}
  ${DB.ck.cola.length?`<div class="tarea"><span>${plural(DB.ck.cola.length,'check list esperando','check list esperando')} enviarse al formulario oficial.</span><button class="btn sm" type="button" data-a="ck-reintentar">Enviar ahora</button></div>`:''}
  ${cardFlota()}
  <section class="card"><h2>Nuevo check list</h2>
    <form id="f-ck">${preguntasCk().map(campoCk).join('')}
      <button class="btn primary block" type="submit" style="margin-top:12px">${cfg?'Guardar y enviar al formulario':'Guardar check list'}</button>
      ${cfg?'<p class="xs muted" style="margin-top:8px">Nombre, ruta, jefatura y patente quedan guardados para la próxima semana.</p>':''}
    </form>
  </section>
  <section class="card"><h2>Historial</h2>
    ${hist.length?hist.map(h=>{const nF = h.fallas ?? ckResp(h).filter(r=>CK_MALO.test(r.valor)).length; const fallas = {length:nF}; return `<div class="total-line" style="flex-wrap:wrap"><span><span style="text-transform:capitalize">${fechaCorta(h.fecha)}</span> ${hora(h.fecha)} ${fallas.length?`<span class="pill warn">${plural(fallas.length,'falla')}</span>`:'<span class="pill ok">Sin fallas</span>'}</span><span>${h.envio==='enviado'?'<span class="pill ok">Enviado al formulario</span>':h.envio==='pendiente'?'<span class="pill warn">Por enviar</span>':'<span class="pill neutral">Guardado aquí</span>'}${h.formId?` <a class="btn sm" href="${esc(urlPrellenado(h.formId,h.respuestas))}" target="_blank" rel="noopener">Abrir en Google Forms</a>`:''}</span></div>`;}).join(''):'<div class="empty"><p>Aún no hay check list guardados.</p></div>'}
  </section>
  <section class="card"><details><summary><h2>Conectar con el Google Form oficial</h2></summary>
    <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">
    ${fijo?`<p class="notice ok">El formulario «${esc(cfg.titulo)}» viene incorporado en esta versión de la app. Queda conectado en todos los teléfonos y no se pierde al borrar datos.</p>`:''}
    ${DB.ck.config?`<p class="notice ok">Conectado a «${esc(cfg.titulo)}» con ${plural(cfg.preguntas.length,'pregunta')}. Las respuestas se envían a ese formulario.</p>
      ${CK_FIJO?'':'<p class="small">Esta conexión vive solo en este teléfono. Para que quede fija en todos, toca «Copiar configuración» y envíasela a quien mantiene la app.</p>'}
      <div class="row"><button class="btn" type="button" data-a="ck-copiar">Copiar configuración</button>${esAdmin()?'<button class="btn danger" type="button" data-a="ck-desconectar">Desconectar formulario</button>':''}</div>`:''}
    <p class="small">Se hace una sola vez desde un computador:</p>
    <ol class="small" style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px"><li>Abre el formulario «CHECK LIST FLOTA 2026» en Chrome.</li><li>Presiona <b>Ctrl+U</b> para ver el código de la página.</li><li>Presiona <b>Ctrl+A</b> y <b>Ctrl+C</b> para copiarlo todo.</li><li>Pégalo aquí y toca «Leer formulario».</li></ol>
    <div class="field"><label for="ck-src">Código de la página del formulario</label><textarea class="input code" id="ck-src" rows="4"></textarea></div>
    <button class="btn" type="button" data-a="ck-leer" style="align-self:flex-start">Leer formulario</button>
    ${enMarco?'<p class="xs muted">Dentro de Claude el envío al formulario queda en espera. Se envía al abrir la app publicada en tu dirección https.</p>':''}
    </div></details></section>`;
}
function leerForm(src){
  const m = src.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\]);\s*<\/script>/);
  if (!m) throw new Error('No encontré los datos del formulario en el texto pegado.');
  const data = JSON.parse(m[1]);
  const idm = src.match(/forms\/d\/e\/([A-Za-z0-9_-]{20,})\/(?:formResponse|viewform)/);
  const formId = idm ? idm[1] : (typeof data[14]==='string' ? data[14] : null);
  if (!formId) throw new Error('No encontré la dirección de envío del formulario.');
  const TIPOS = {0:'texto',1:'parrafo',2:'radio',3:'lista',4:'casillas',5:'radio',9:'fecha',10:'hora'};
  const pregs = [];
  (data[1][1]||[]).forEach(it=>{
    const tipo = it[3], titulo = it[1] || 'Pregunta';
    if (tipo===7 && Array.isArray(it[4])){
      it[4].forEach(f=>pregs.push({id:String(f[0]),titulo:titulo+' · '+((f[3]&&f[3][0])||''),tipo:'radio',opciones:(f[1]||[]).map(o=>String(o[0])),req:!!f[2]}));
      return;
    }
    if (!(tipo in TIPOS) || !Array.isArray(it[4]) || !it[4][0]) return;
    const f = it[4][0];
    pregs.push({id:String(f[0]),titulo,tipo:TIPOS[tipo],opciones:(f[1]||[]).map(o=>String(o[0])).filter(Boolean),req:!!f[2]});
  });
  if (!pregs.length) throw new Error('El formulario no tiene preguntas que la app pueda llenar.');
  return {formId, titulo:String(data[1][8]||data[3]||'Formulario'), preguntas:pregs};
}
async function enviarCola(){ return (await unaVez('ck-cola', enviarCola_)) || 0; }
async function enviarCola_(){
  if (!DB.ck.cola.length) return 0;
  let ok = 0;
  for (const item of DB.ck.cola.slice()){
    const p = new URLSearchParams(); item.params.forEach(([k,v])=>p.append(k,v));
    try {
      await fetch('https://docs.google.com/forms/d/e/'+item.formId+'/formResponse', {method:'POST', mode:'no-cors', body:p});
      DB.ck.cola = DB.ck.cola.filter(x=>x.id!==item.id);
      const h = DB.ck.historial.find(x=>x.id===item.id); if (h) h.envio='enviado';
      ok++;
    } catch(e){ break; }
  }
  guardar(); return ok;
}
window.addEventListener('online', ()=>{ enviarCorreos().then(n=>{ if (n){ toast(plural(n,'correo de cierre enviado','correos de cierre enviados')+'.'); render(); } }); enviarCola().then(n=>{ if(n){ toast(plural(n,'check list enviado','check list enviados')+' al formulario.'); render(); } }); });

