/* ================= Exhibición y precios de la competencia ================= */
let audSt = null, compPer = 30;
function abrirAud(cid){ audSt = {cid, foto:null, precios:[{sku:'', marca:'', precio:''}], nota:''}; menuCli = null; pintarAud(); }
function pintarAud(){
  const c = audSt && cli(audSt.cid); if (!c) return;
  const ops = DB.productos.slice().sort((a,b)=>a.desc.localeCompare(b.desc,'es')).map(p=>[p.sku, p.desc]);
  $('#panel-c').innerHTML = `<h2>Exhibición y competencia</h2><p class="small muted">${esc(c.nombre)} · ${fechaDMA(hoy())}</p>
    <div class="field"><span class="lbl">Foto de la exhibición o góndola</span><div class="aud-src"><label class="btn" for="aud-foto"><span aria-hidden="true">📷</span>${audSt.foto?'Tomar otra':'Tomar foto'}</label><label class="btn" for="aud-gal"><span aria-hidden="true">🖼️</span>Elegir de galería</label></div>${audSt.foto?'<span class="pill ok" style="margin-top:8px;display:inline-flex">Foto lista</span>':'<p class="xs muted" style="margin:6px 0 0">Saca la foto ahora o sube una que ya tengas en el teléfono.</p>'}<input type="file" id="aud-foto" accept="image/*" capture="environment" hidden><input type="file" id="aud-gal" accept="image/*" hidden>${audSt.foto?`<img src="${audSt.foto}" alt="Foto de la exhibición" style="width:100%;max-height:220px;object-fit:cover;border-radius:10px;margin-top:8px">`:''}</div>
    <p class="lbl" style="margin:6px 0 0">Precios de la competencia en este local</p>
    ${audSt.precios.map((x,i)=>`<div class="aud-row"><select class="input" data-aud="sku" data-i="${i}" aria-label="Nuestro producto equivalente"><option value="">Nuestro producto equivalente…</option>${ops.map(([k,d])=>`<option value="${esc(k)}" ${x.sku===k?'selected':''}>${esc(d)}</option>`).join('')}</select><input class="input" data-aud="marca" data-i="${i}" value="${esc(x.marca)}" placeholder="Producto de la competencia (ej: Lays 230g)" aria-label="Producto de la competencia"><input class="input num" data-aud="precio" data-i="${i}" inputmode="numeric" value="${esc(x.precio)}" placeholder="Precio c/u" aria-label="Precio de la competencia"></div>`).join('')}
    <button class="btn sm ghost" type="button" data-a="aud-mas">+ Otro precio</button>
    <div class="field"><label for="aud-nota">Nota (opcional)</label><input class="input" id="aud-nota" value="${esc(audSt.nota)}" placeholder="Ej: la competencia puso exhibidor nuevo"></div>
    <div class="row" style="justify-content:flex-end"><button class="btn" type="button" data-a="panel-cerrar">Cancelar</button><button class="btn primary" type="button" data-a="aud-guardar">Guardar</button></div>`;
  $('#panel').hidden = false;
}
function leerAud(){
  if (!audSt) return;
  document.querySelectorAll('[data-aud]').forEach(el=>{ const x = audSt.precios[+el.dataset.i]; if (x) x[el.dataset.aud] = el.value; });
  const n = $('#aud-nota'); if (n) audSt.nota = n.value;
}
function vCompetencia(){
  const u = yo(); if (!u) return sinVendedor();
  const desde = compPer ? desdeDias(compPer) : '';
  const A = (DB.auditorias||[]).filter(x=>(esAdmin() || x.vid===DB.actual) && (!desde || x.dia>=desde)).sort((a,b)=>b.fecha.localeCompare(a.fecha));
  const porProd = {};
  A.forEach(a=>a.precios.forEach(x=>{ const k = x.sku || '—'; (porProd[k] ||= []).push({...x, cid:a.cid, dia:a.dia}); }));
  const filas = Object.entries(porProd).map(([sku, L])=>{ const p = prod(sku), nuestro = p ? precioVigente(p) : 0, min = Math.min(...L.map(x=>x.precio)); return {sku, p, nuestro, min, L, dif: nuestro ? (nuestro-min)/nuestro*100 : 0}; }).sort((a,b)=>b.dif-a.dif);
  return `<div><h1>Exhibición y competencia</h1><p class="muted small">Fotos de góndola y precios de la competencia anotados en las visitas. Se registran desde Clientes › menú ⋯ › «Foto de exhibición y competencia», tomando la foto o eligiéndola de la galería.</p></div>
  <div class="seg" role="group" aria-label="Período">${[[7,'7 días'],[30,'30 días'],[90,'90 días'],[0,'Todo']].map(([k,t])=>`<button type="button" data-a="comp-per" data-v="${k}" aria-pressed="${compPer===k}">${t}</button>`).join('')}</div>
  <section class="card"><h2>Precios de la competencia</h2>
    ${filas.length?`<div class="table-wrap"><table class="comp-tbl"><thead><tr><th>Nuestro producto</th><th class="r">Nuestro c/u</th><th>Competencia</th></tr></thead><tbody>${filas.map(f=>`<tr><td>${f.p?esc(f.p.desc):'<span class="muted">Sin producto equivalente</span>'}${f.p?`<div class="xs muted">SKU ${esc(f.sku)}</div>`:''}${f.p&&f.min<f.nuestro?`<span class="pill bad">Competencia ${numTxt(f.dif,0)}% más barata</span>`:''}</td><td class="r num">${f.nuestro?clp(f.nuestro):'—'}</td><td>${f.L.slice(0,4).map(x=>`<div><b class="tnum">${clp(x.precio)}</b> ${esc(x.marca)} <span class="xs muted">· ${esc(cli(x.cid)?.nombre||'')} · ${fechaDMA(x.dia).slice(0,5)}</span></div>`).join('')}${f.L.length>4?`<div class="xs muted">y ${f.L.length-4} más</div>`:''}</td></tr>`).join('')}</tbody></table></div>
    <p class="xs muted">Úsalo para pedir ofertas a la central con pruebas: ordenado de mayor a menor diferencia.</p>`:'<div class="empty"><p>Sin precios de competencia en este período.</p></div>'}
  </section>
  <section class="card"><h2>Revisiones de exhibición</h2>
    ${A.length?`<ul class="hist">${A.map(a=>`<li><div class="row between"><b>${esc(cli(a.cid)?.nombre||'Cliente')}</b><span class="xs muted">${fechaHoraCorta(a.fecha)}</span></div>
      <div class="xs muted">${[a.precios.length?plural(a.precios.length,'precio')+' de competencia':'', a.nota?esc(a.nota):'', esAdmin()&&vend(a.vid)?esc(vend(a.vid).nombre):''].filter(Boolean).join(' · ')||'Solo foto'}</div>
      ${a.fotoId?`<div class="row"><button class="btn sm" type="button" data-a="ver-comp" data-f="${esc(a.fotoId)}" data-t="${esc((cli(a.cid)?.nombre||'')+' · '+fechaDMA(a.dia))}">Ver foto</button></div>`:''}</li>`).join('')}</ul>`:'<div class="empty"><p>Sin revisiones en este período.</p></div>'}
  </section>`;
}

/* ===== 2.70: Ayuda y manual de uso =====
   Cada tema: [id, título, vista relacionada (para el botón «Ir a…» y la ayuda según la pantalla), solo admin, contenido].
   El contenido usa pasos numerados y consejos cortos, en el mismo lenguaje de los botones de la app. */
const AY_PASOS = (...p) => '<ol class="ay-ol">'+p.map(x=>'<li>'+x+'</li>').join('')+'</ol>';
const AY_LISTA = (...p) => '<ul class="ay-ul">'+p.map(x=>'<li>'+x+'</li>').join('')+'</ul>';
const AY_TIP = t => '<p class="ay-tip"><b>Consejo:</b> '+t+'</p>';
const AY_OJO = t => '<p class="ay-ojo"><b>Importante:</b> '+t+'</p>';
const AYUDA = [
  ['novedades-rumbo', 'Novedades de Rumbo (versión 2.187)', 'inicio', false,
    AY_LISTA('<b>Movimiento que ayuda</b>: las pantallas avanzan y vuelven hacia su lado, el total del carrito cuenta hasta el monto nuevo y, al vender, ves «Venta guardada» con el cliente y el monto. Si prefieres sin animaciones, activa «Reducir movimiento» o «Quitar animaciones» en los ajustes de tu teléfono.',
      '<b>Pedido de entrega automático</b>: si vendes y algo queda pendiente, Rumbo crea solo un pedido con lo que falta (ej. ENT-C89-000001), en $0 y enlazado a la venta. Lo ves en el comprobante y en Reparto; puedes enviarlo por WhatsApp o imprimirlo para que el cliente firme. Se cierra solo al entregar todo.',
      '<b>Alerta de entrega en el local</b>: al vender o marcar «No compró», si ese cliente tiene productos por entregar, Rumbo vibra y te pregunta si los entregas. También lo ves en la lista de clientes.',
      '<b>Volver</b>: todas las pantallas secundarias (Reparto, Caja, Stock, Jornada…) tienen «← Volver» a la pantalla anterior.',
      '<b>Comprobantes más ordenados</b>: minimiza cada tarjeta del detalle con la flecha; queda igual en todos los comprobantes.',
      '<b>Perfil más ordenado</b>: toca la flecha o el título de cada tarjeta para minimizarla. Queda así en este teléfono. «Minimizar todas» las cierra de una vez.',
      '<b>Camión en el catálogo</b>: cuando tu cliente envía el pedido, un camión carga sus cajas y parte. Sin señal queda detenido hasta que vuelva. En iPhone, después toca «Abrir WhatsApp».',
      '<b>Catálogo siempre vigente</b>: Inicio te avisa si tus clientes ven un catálogo antiguo. Si los precios vencen, el catálogo dice «Precios por confirmar» y Rumbo lo renueva solo mientras lo tengas abierto con tu cuenta de la nube.',
      '<b>Datos más protegidos</b>: si lo guardado se daña, Rumbo abre la otra copia del teléfono y te avisa; nunca pone datos de ejemplo encima. Si tienes Rumbo abierto en dos ventanas, solo una guarda.',
      '<b>Respaldo a la vista</b>: en Inicio ves «Respaldado hoy 18:40» o «Sin respaldo hace 3 días». Tócalo para respaldar.',
      '<b>Cambio de teléfono más fácil</b>: al abrir Rumbo por primera vez eliges «Recuperar mis datos», «Empezar de cero» o mirar un ejemplo. En la nube, cada teléfono guarda su propio respaldo.',
      '<b>Sin registros dobles</b>: tocar dos veces en pedidos, cobros, caja o cierre ya no duplica nada.',
      '<b>Correo del cierre</b>: dice «enviado» solo si Google lo confirma; si falla, te muestra el motivo.',
      '<b>Abre al instante con mala señal</b>, y Excel funciona sin internet.',
      '<b>Textos que ya no se parten</b>: en la entrega el nombre del producto va a lo ancho y los botones («Pendiente», «Entregué menos…») debajo. Los filtros muestran cada opción en una línea. Ninguna palabra se corta a la mitad en toda la app, también con letra muy grande.',
      '<b>Entrega más clara</b>: el botón «Entregado ✓» ya no se aplasta con nombres largos o letra grande, y cada línea muestra corto «1 disp x12 · $293 c/u». El encargo por WhatsApp también muestra el precio unitario.',
      '<b>Precio unitario en todos los display</b>: si el nombre no dice las unidades (ej. «Tic Tac Menta 16 G» en display x1), Rumbo las toma del producto hermano de la misma marca, gramaje y precio. En Productos → «Corregir display x1» aparecen con la sugerencia y puedes cambiar el número antes de corregir.',
      '<b>Asistente: disponibilidad real</b>: ahora muestra «Disponible» según el camión del vendedor de la ruta del cliente (antes decía siempre «Consultar»).',
      '<b>Asistente de WhatsApp más claro</b>: el chat ocupa toda la pantalla entre las barras (la caja para escribir siempre se ve, también con el teclado abierto). Precios, saldo y pedido llegan como tarjetas: precio grande, etiqueta OFERTA con %, disponible o no, boleta del pedido con total destacado.',
      '<b>Asistente de WhatsApp (demo)</b>: en Más → Asistente de WhatsApp escribe como si fueras un cliente («¿cuánto debo?», «precio del pan», «quiero 10 bauducco y 2 cajas de tic tac», «¿cuándo pasan?»). Responde con los datos reales de Rumbo. Los pedidos quedan en «Por aprobar»; al aprobar se convierten en encargo. Nada se factura solo.',
      '<b>Comprobante PAGADO por WhatsApp</b>: al completar un pago toca «Enviar comprobante PAGADO». Se arma el PDF con la franja verde PAGADA (fecha, medio y monto) y se abre Compartir con el PDF y el mensaje; eliges el chat del cliente. El mensaje también queda copiado por si WhatsApp no lo pega solo.',
      '<b>Mi día y Avance con el estilo del dashboard</b>: las tres pestañas ahora se ven iguales, con el panel de cuero y la correa de la meta del mes. En Mi día, lo que requiere atención va junto al panel en PC y justo debajo en el teléfono. En Avance ves la venta acumulada, el cierre estimado y los días hábiles que quedan.',
      '<b>Dashboard nuevo</b>: el panel de cuero junta ventas, pedidos, clientes, ticket y el gráfico, con el período anterior en línea punteada (toca el gráfico para ver un día). La correa muestra cuánto llevas de la meta del mes: el trinquete es la meta y la marca blanca, dónde deberías ir hoy. La tarjeta «Hoy» muestra las visitas y lo que necesita atención.',
      '<b>Menú lateral nuevo</b>: en el teléfono toca ☰ arriba a la izquierda; se cierra con «atrás», deslizando hacia la izquierda o tocando fuera. En PC y tablet se contrae a una barra de íconos y Rumbo recuerda cómo lo dejaste. Las pantallas van agrupadas, puedes buscarlas por nombre, y ves tus ventas de hoy y los clientes visitados.',
      '<b>Revisión general</b>: el modo oscuro que eliges dentro de Rumbo ahora se aplica también a facturas pagadas, traspasos, «Por entregar» y diagnóstico de impresora; textos con mejor contraste y el Check list ya no falla con respaldos antiguos.',
      '<b>Eliminar cliente</b> (administrador): en Clientes toca ⋯ junto al cliente; en el teléfono se abre una hoja desde abajo y «Eliminar cliente» está al final, en rojo. También está en Editar cliente.',
      '<b>Comprobante por WhatsApp</b> renovado: separa lo entregado de lo que va otro día, muestra Neto, IVA y Total, el estado del pago y tu firma.',
      '<b>Encargos por WhatsApp</b>: al cerrar un pedido tomado por WhatsApp elige «En su día de ruta». Queda como encargo: no es venta, no descuenta stock ni suma a tus ventas. El día de visita del cliente suena la alarma en Inicio, en «Siguiente visita» y en Clientes; tocas «Entregar y facturar», marcas el picking, emites factura o boleta y recién ahí cuenta como venta de ese día.',
      '<b>Entregas parciales</b>: en el documento toca «Entregué menos…» (ej. 5 de 10). Se cobra el total, lo que falta queda apartado para el cliente y Rumbo te avisa en Inicio hasta que lo entregues.',
      '<b>Impresora</b>: si no imprime, toca «Revisar por qué no imprime» en Perfil. Abre Rumbo en Chrome desde rumbo.avaldiviai.cl, instala la app de nuevo, borra el ícono viejo y vuelve a conectar la impresora una vez.',
      '<b>Corregir traspasos</b> (administrador): cambia la ruta, cambia o quita productos, o anula un traspaso aunque ya esté recibido. Rumbo muestra cómo cambia el stock de cada camión antes de aplicar y deja el historial.',
      '<b>Precio por display y unitario</b> en factura, boleta, PDF y WhatsApp. En Productos, el asistente «Corregir display x1» arregla los productos cuyo nombre dice «12 Uds» pero estaban como 1 unidad.',
      '<b>Facturas pagadas</b>: al completar un pago aparece el aviso «PAGADA» con botón para avisar al cliente por WhatsApp; en Inicio ves las facturas pagadas recientes y la app no deja cobrar dos veces.',
      '<b>Traspasos por día</b>: en Historial cada día se minimiza con su resumen, y cada traspaso queda en una fila que se abre con un toque.',
      '<b>Carrito del catálogo nuevo</b>: tus clientes ven su ahorro, cambian cantidades escribiéndolas, quitan con «Deshacer», ven ofertas sugeridas y envían en 2 pasos con sus datos guardados.',
      '<b>Pedidos del catálogo más limpios</b>: por WhatsApp llega solo el detalle y los datos del cliente; por QR llega solo la imagen. Para cargarlo, pega el mensaje en Nuevo pedido o escanea el QR.',
      '<b>Lector de código de barras nuevo</b>: lee códigos chicos. Parte con zoom 2×: aleja el teléfono unos 20 cm para que enfoque. Si cuesta, usa «Foto nítida», la linterna o toca la pantalla para enfocar. Ahora también funciona en iPhone.',
      '<b>Buscar sin saltos</b> en Mi stock, Clientes y Documentos.',
      '<b>Catálogo web automático</b>: con tu cuenta de la nube, el catálogo de tus clientes se actualiza solo cuando cambian precios o stock. Sin claves de GitHub.',
      '<b>Traspasos en imagen</b>: «Enviar por WhatsApp» manda un comprobante con el detalle y un QR. Quien recibe lo carga en Más → Códigos QR → «Leer desde una imagen».',
      '<b>Íconos nuevos</b>: Rumbo tiene su propio set de íconos, con un detalle naranja como la brújula del logo. Cada pantalla tiene el suyo y se ven igual en cualquier teléfono.',
      '<b>Respaldo en la nube</b>: en Perfil y respaldo crea tu cuenta con correo y clave; tus datos se respaldan solos y los recuperas en cualquier teléfono.',
      '<b>Catálogo más ordenado</b>: en Catálogo para clientes puedes ocultar los pasos 1, 2 y 3 tocando su título.',
      '<b>Catálogo en la web</b>: en Catálogo → Compartir, descarga el archivo para la web, súbelo a GitHub y comparte un QR fijo que abre tu catálogo completo.',
      '<b>Pantallas ajustadas</b>: nada se sale de los bordes en teléfonos chicos; selectores, cifras y botones quedan alineados.',
      '<b>Caja en $0 al día siguiente</b>: al cerrar el día elige «Lo rindo hoy» y el efectivo contado queda rendido.',
      '<b>Catálogo por QR</b>: en Catálogo de ofertas → Compartir, toca «Mostrar QR»; el cliente lo escanea y te pide el catálogo por WhatsApp.',
      '<b>Venta perdida más clara</b>: los totales primero y «Llegó lo que pidieron» plegado abajo.',
      '<b>Ocultar secciones</b>: en el Dashboard, «Efectividad y corte por ruta» se oculta o muestra tocando su título.',
      '<b>Pedido rediseñado</b>: tarjetas de producto compactas (ves el doble de productos), clientes con iniciales y color según su estado, forma de pago con botones grandes y «Confirmar pedido» en naranja.',
      '<b>Nuevo diseño Rumbo</b>: verde ruta, botón <b>Pedido</b> en naranja al centro, letras más claras y modo <b>sol</b> para trabajar en la calle.',
      '<b>Sin límite de 5 MB</b>: tus datos ahora se guardan en la base del teléfono (IndexedDB). Puedes acumular meses de pedidos, visitas y cobranza sin que la app deje de guardar.',
      '<b>Abre más rápido</b>: la pantalla aparece en menos de un segundo y el teléfono guarda la app para las próximas aperturas.',
      '<b>Funciona sin internet</b> desde la primera vez que la abres con señal.',
      '<b>Aviso en el conteo de stock</b>: si una diferencia es muy grande (por ejemplo, contaste cajas como unidades), la app te lo advierte antes de aplicarlo.',
      '<b>Más legible</b>: colores con mejor contraste y botones que responden al primer toque.',
      '<b>Datos separados de Ruta App</b>: para traer los tuyos, ve a <b>Perfil y respaldo → Restaurar respaldo</b>.')],
  ['novedades', 'Novedades de diciembre (versiones 2.113 a 2.122)', 'inicio', false,
    AY_LISTA('<b>Códigos QR</b> para pedidos, traspasos y paso de datos entre teléfonos.',
      '<b>Pedidos del catálogo identificados</b>: RUT obligatorio, la app reconoce al cliente y avisa si el pedido llega repetido.',
      '<b>Picking por tarjetas</b>: Tengo · Menos · Otro día · No hay.',
      '<b>Confirmación al cliente</b> por WhatsApp de lo que va, lo que llega otro día y lo que no hay.',
      '<b>Reparto de pendientes</b> con mapa y orden por cercanía.',
      '<b>Llegó lo que pidieron</b>: avisa a quien pidió algo sin stock cuando ya lo tienes.',
      '<b>Vencimientos inteligentes</b>: se descuentan solos al vender y te dicen a quién ofrecerlos.',
      '<b>Puntaje del cliente</b> y crédito sugerido.',
      '<b>Cierre</b> con indicadores y lista «antes de cerrar».',
      '<b>Conteo de stock</b> con avance, diferencias en vivo, reporte completo (Excel, PDF y WhatsApp) e historial.',
      '<b>Catálogo solo con ofertas</b>: portada de ofertas, ahorro máximo y días que quedan.')],
  ['inicio-app', 'Primeros pasos', 'inicio', false,
    '<p>Rumbo funciona en el teléfono, con o sin internet. Todo lo que registras queda guardado <b>en este teléfono</b>.</p>'+
    AY_PASOS('Entra con tu <b>usuario</b> y <b>contraseña</b> (te los da el administrador).',
      'Instálala con la <b>APK de Rumbo</b> que te entrega el administrador (o en Chrome: menú <b>⋮</b> → <b>Instalar app</b>).',
      'Abajo tienes los accesos principales: <b>Inicio</b>, <b>Clientes</b>, <b>Pedido</b>, <b>Abastec.</b> y <b>Más</b>. En <b>Más</b> está todo lo demás.',
      'Arriba a la derecha puedes cambiar entre tema claro y oscuro, y el botón <b>?</b> abre esta ayuda en el tema de la pantalla donde estás.')+
    AY_TIP('si usas guantes o te cuesta tocar, activa <b>Botones grandes</b> en <b>Más → Perfil y respaldo</b>.')+
    AY_OJO('cada teléfono guarda sus propios datos. Si cambias de teléfono o reinstalas la app, primero <b>Descargar respaldo</b> y luego <b>Restaurar desde archivo</b> en la app nueva.')],
  ['dia', 'Tu día de trabajo, paso a paso', 'jornada', false,
    AY_PASOS('<b>Abrir jornada</b> (Más → Jornada) al salir a ruta.',
      'Revisa <b>Inicio</b>: muestra lo que requiere atención (cobros vencidos, pendientes de facturar, entregas pendientes).',
      'Ve a <b>Clientes</b> y visita los clientes del día en orden. Puedes abrir la ruta con <b>Waze</b>.',
      'En cada cliente: <b>Tomar pedido</b>, o marca <b>No compró</b> con el motivo.',
      'Cobra o registra abonos cuando corresponda.',
      'Al terminar: <b>Más → Cierre de jornada</b>, revisa el cuadre de caja y toca <b>Confirmar cierre de jornada</b>.')+
    AY_TIP('el cierre trae un botón <b>Copiar resumen</b> para pegarlo en WhatsApp a tu supervisor.')],
  ['clientes', 'Clientes del día y «No compró»', 'clientes', false,
    '<p>La lista muestra los clientes que tocan hoy según sus días de visita. Cada uno indica si ya compró, si debe y desde cuándo.</p>'+
    AY_LISTA('<b>Tomar pedido</b>: abre el pedido para ese cliente.',
      '<b>No compró</b>: elige el motivo (por ejemplo «Tiene stock», «Local cerrado» o «Debe factura»). El cliente queda en <b>morado con candado</b> 🔒 para que se note que ya lo visitaste.',
      '<b>Ir con Waze</b>: te lleva a la dirección del cliente.',
      '<b>Ubicación</b>: al tomar un pedido o marcar «No compró» en un cliente sin ubicación, la app la guarda sola. También puedes usar <b>⋯ → Guardar ubicación</b>. Con eso funciona <b>Ver ruta en Google Maps</b> y el orden por cercanía.',
      'El botón <b>Cuenta</b> (o <b>Abonar</b> si debe) abre su estado de cuenta.')+
    AY_TIP('un cliente marcado «Debe factura» aparece en riesgo hasta que regularice.')],
  ['encargos', 'Encargos por WhatsApp (entregar en su día de ruta)', 'pedido', false,
    AY_PASOS('Te llega un pedido por WhatsApp: abre <b>Nuevo pedido</b>, elige el cliente y los productos.',
      'En <b>Cerrar pedido</b> marca «📱 WhatsApp o teléfono» y en «¿Cuándo se entrega?» elige <b>En su día de ruta</b>.',
      'Revisa la fecha (Rumbo propone el próximo día de visita del cliente) y toca <b>Guardar encargo</b>. Con «Avisar» le confirmas al cliente por WhatsApp.',
      'El día que toca, Rumbo avisa en <b>Inicio</b>, en la tarjeta <b>Siguiente visita</b>, en <b>Clientes</b> («📦 Encargo · entregar hoy») y al abrir un pedido para ese cliente.',
      'Toca <b>Entregar y facturar</b>: el encargo se carga en el pedido, marcas el picking, eliges el pago y <b>Factura o Boleta</b>, y confirmas.')+
    AY_LISTA('Mientras es encargo <b>no es venta</b>: no descuenta stock, no suma a ventas, meta, bono ni deuda del cliente.',
      'La venta queda con la fecha del día en que la facturas y entregas.',
      'Si el cliente se arrepiente, anúlalo con la ✕ (no mueve nada porque nunca fue venta).')+
    AY_OJO('si en la entrega eliges «Pendiente de facturar», Rumbo lo trata como cualquier nota de venta. Para que el encargo cuente como venta facturada, elige Factura o Boleta.')],
  ['pedido', 'Tomar un pedido', 'pedido', false,
    AY_PASOS('Elige el cliente (o entra desde <b>Clientes → Tomar pedido</b>).',
      'Busca productos por <b>nombre, SKU o código de barras</b>. El ícono de cámara escanea el código.',
      'Con <b>+</b> y <b>−</b> sumas cantidades. Si el producto se vende por display, caja o tira, elige si es por envase o por unidad (según cómo esté configurado).',
      'Toca <b>Cerrar pedido →</b> en la barra de abajo.',
      'Elige el <b>Documento</b>: Factura, Boleta o <b>Pendiente de facturar</b>.',
      'Elige la <b>Entrega</b>: Entregado o Pendiente de entrega (con fecha comprometida si quieres).',
      'Elige la forma de pago y toca <b>Confirmar pedido</b>. Luego imprime o envía el comprobante.')+
    AY_LISTA('Los productos sin stock no se pueden vender: quedan anotados en <b>Venta perdida</b> para tu próximo pedido a la central.',
      'Si el producto tiene <b>precio por volumen</b>, el precio baja solo al llegar a la cantidad.',
      'Para cambiar un pedido ya hecho: ábrelo en <b>Documentos</b> y toca <b>Editar pedido</b>.')+
    AY_TIP('¿te llegó un pedido desde el catálogo por WhatsApp? En el pedido del cliente, pega el mensaje completo y toca <b>Cargar productos</b>.')],
  ['picking', 'Orden de picking (separar productos)', 'pedido', false,
    '<p>La orden de picking es la lista para separar los productos antes de entregar.</p>'+
    AY_LISTA('<b>Pedido nuevo</b>: en <b>Cerrar pedido</b> aparece una tarjeta por producto con 4 botones: <b>✓ Tengo</b> (lo separaste completo), <b>− Menos</b> (indicas cuántos tienes; lo que falta va a Venta perdida), <b>⏳ Otro día</b> (queda pendiente de entrega, no es venta perdida) y <b>✕ No hay</b> (se quita del pedido y va a Venta perdida).',
      'Arriba ves el avance (anillo y barra de colores). <b>✓ Tengo todo</b> marca todo de un toque y el filtro <b>Por resolver</b> muestra solo lo que falta revisar. Toca <b>🖨 Imprimir lista</b> para sacarla en papel.',
      '<b>Pedido ya confirmado</b>: ábrelo en <b>Documentos</b> y, en la sección Imprimir, toca <b>🖨 Imprimir picking</b>.',
      '<b>Al modificar un pedido</b>: también aparece <b>🖨 Imprimir picking</b>.')],
  ['documentos-fact', 'Factura, boleta o pendiente de facturar', 'documentos', false,
    '<p>Si al vender no puedes emitir la factura o boleta, elige <b>Pendiente de facturar</b>. Se imprime como <b>nota de venta</b>.</p>'+
    '<p><b>Para facturarlo después (otro día):</b></p>'+
    AY_PASOS('Emite la factura o boleta en el sistema de facturación.',
      'En la app: <b>Más → Documentos emitidos</b>, filtro <b>Pendientes de facturar</b>.',
      'Abre la venta, elige <b>Factura</b> o <b>Boleta</b>, escribe el <b>N° de folio</b> y toca <b>Registrar</b>.')+
    AY_LISTA('La venta conserva su fecha original; la app guarda además la fecha en que se registró la factura.',
      'Si te equivocaste, el botón <b>Volver a pendiente</b> lo deshace.',
      'Las ventas pendientes del <b>mes pasado</b> se marcan en rojo: emítelas cuanto antes.')],
  ['documentos', 'Documentos: reimprimir, enviar y entregas', 'documentos', false,
    '<p>En <b>Más → Documentos emitidos</b> están todas tus ventas. Busca por cliente, número o folio, y filtra por tipo o fecha.</p>'+
    '<p>Los colores al costado: <b>verde</b> = pagado y entregado; <b>naranjo</b> = algo pendiente (pago, entrega o factura); <b>rojo</b> = vencido o anulado.</p>'+
    AY_LISTA('<b>Imprimir</b>: por Bluetooth, con RawBT o desde el teléfono.',
      '<b>WhatsApp</b>: envía el detalle o el PDF de la compra al cliente.',
      '<b>Entrega</b>: toca cada producto para marcarlo Entregado ✓ o Pendiente, o usa <b>Marcar todo entregado</b>.',
      '<b>Registrar devolución</b>: indica productos y cantidades que el cliente devuelve; se descuentan de su saldo.',
      '<b>Anular pedido</b>: solo si la venta no se hizo. Devuelve el stock.')],
  ['cobranza', 'Cobranza, abonos y estado de cuenta', 'cobranza', false,
    '<p>En <b>Más → Cobranza</b> ves los clientes que deben, ordenados por lo más vencido.</p>'+
    '<p><b>Cobrar varias facturas del mismo cliente:</b></p>'+
    AY_PASOS('En <b>Clientes</b>, toca <b>Abonar</b> (o en el menú, <b>Cuenta e historial</b>) para abrir el estado de cuenta del cliente.',
      'Toca <b>Abonar a la cuenta</b> y escribe el monto que te paga (o el saldo completo).',
      'Elige el medio de pago y confirma. La app paga primero la factura <b>más antigua</b> y sigue con la siguiente.')+
    AY_LISTA('Para pagar una factura específica usa <b>Abonar a esta</b>.',
      'En transferencias, anota el número de operación.',
      '<b>Estado de cuenta (PDF)</b>: se lo puedes enviar al cliente por WhatsApp.')],
  ['catalogo', 'Catálogo para clientes', 'catalogo', false,
    '<p>Arma un catálogo con tus precios y envíalo por WhatsApp. Hay dos formatos:</p>'+
    AY_LISTA('<b>Catálogo con carrito</b>: el cliente elige productos y te devuelve el pedido por WhatsApp.',
      '<b>Catálogo PDF</b>: portada, índice por categorías, novedades, ofertas y contraportada con tus condiciones. Sirve para guardar o imprimir.')+
    AY_PASOS('Entra a <b>Más → Catálogo para clientes</b>.',
      'Revisa tu WhatsApp, la fecha de vigencia y el mensaje de bienvenida.',
      'En <b>Condiciones y horario</b> escribe tus días de visita, pedido mínimo, etc. (salen en la última página del PDF).',
      'Productos sin stock: «Mostrarlos con aviso» (salen como <b>🚚 Producto en tránsito a la sucursal</b>) u «Ocultarlos».',
      'Descarga el PDF o comparte el catálogo con carrito.')+
    AY_TIP('cuando el cliente te devuelva el pedido, cópialo completo y pégalo en el pedido de ese cliente con <b>Cargar productos</b>.')],
  ['conteo', 'Conteo de stock (toma de inventario)', 'merma', false,
    '<p>En <b>Más → Merma y conteo → Conteo de stock</b> cuentas lo que hay físicamente en el camión y lo comparas con el sistema.</p>'+
    AY_LISTA('Cada producto con stock aparece como tarjeta, agrupado por categoría. Escribe las <b>cajas/displays</b> y las <b>sueltas</b>: la app calcula el total en unidades.',
      'Al escribir ves al instante si <b>cuadra</b> (verde), si <b>faltan</b> (rojo, con su valor en $) o si <b>sobran</b> (naranja).',
      '<b>= Sistema</b> marca que hay lo mismo que dice el sistema; <b>0</b> marca que no hay; <b>✕</b> borra lo anotado.',
      'Lo contado <b>sale de «Por contar»</b> y queda en «Contados». Usa los filtros <b>Por contar · Contados · Con diferencia · Todos</b>. Arriba ves el avance (anillo) y el total faltante y sobrante.',
      'El conteo <b>se guarda solo</b>: puedes cerrar la app y seguir después. Para contar un producto sin stock en el sistema, búscalo por nombre o SKU.',
      '<b>Reporte</b>: tabla con producto, SKU, sistema, físico y diferencia en unidades y $, con totales, exactitud y diferencia neta. Filtra por diferencias, faltantes, sobrantes, cuadran o no contados, y ordena por mayor diferencia, descripción o SKU.',
      'Descárgalo en <b>Excel</b> (columnas separadas: SKU, descripción, categoría, sistema, físico, diferencia, valor) o <b>PDF</b> con firmas, o envía el resumen por <b>WhatsApp</b>.',
      '<b>Aplicar ajuste al stock</b> deja el stock de lo contado igual a lo físico. Lo no contado no se toca. Cada conteo aplicado queda en <b>Historial</b> con su reporte completo.')+
    AY_TIP('las diferencias se valorizan a costo si el producto tiene costo cargado; si no, a precio de venta.')],
  ['stock', 'Mi stock, abastecimiento y traspasos', 'abastecimiento', false,
    AY_LISTA('<b>Mi stock</b>: lo que tienes disponible y lo que viene en tránsito.',
      '<b>Abastecimiento</b>: arma tu pedido a la central. La app sugiere lo que falta y lo anotado en venta perdida.',
      '<b>Cargar en la app de ICB</b>: lista para copiar tu pedido en la app de la central, producto por producto, marcando cada uno.',
      'Cuando llegue la mercadería, cuenta lo recibido y corrige la cantidad: solo lo recibido pasa a tu stock.',
      '<b>Traspasos</b>: pasa productos a otro gestor. El otro debe tocar <b>Marcar como recibido</b>.',
      '<b>Merma y conteo</b>: registra vencidos, quebrados y devoluciones, y haz el conteo físico.')],
  ['perdidas', 'Venta perdida, exhibición y competencia', 'perdidas', false,
    AY_LISTA('<b>Venta perdida</b>: lo que el cliente pidió y no tenías. Sirve para pedir mejor a la central.',
      '<b>Exhibición y competencia</b>: registra cómo está tu producto en el local y los precios de la competencia. Se hace desde <b>Clientes › menú ⋯ › Foto de exhibición y competencia</b>: toca <b>📷 Tomar foto</b> para usar la cámara o <b>🖼️ Elegir de galería</b> para subir una foto que ya tienes en el teléfono.')],
  ['recorrido', 'Recorrido GPS (historial de la ruta)', 'recorrido', false,
    '<p>En <b>Más → Recorrido GPS</b> ves en el mapa por dónde anduviste cada día, con los pedidos (verde), «No compró» (morado) y cobros (amarillo), los kilómetros y el horario.</p>'+
    AY_LISTA('Se registra solo con la <b>jornada abierta</b>.', 'Guarda tu posición cada 40 metros o 5 minutos <b>mientras la app está abierta en pantalla</b>. Si la cierras, se pausa; los pedidos y visitas igual guardan dónde se hicieron.', 'El administrador puede elegir el vendedor y el día.', 'El historial queda 60 días en el teléfono y va en el respaldo.')+
    AY_TIP('para un recorrido más completo, deja la app abierta entre clientes y el teléfono cargando en el auto.')],
  ['caja', 'Caja y cierre de jornada', 'cierre', false,
    AY_LISTA('<b>Resumen del día</b> arriba del cierre: venta comparada con los mismos días de semanas anteriores, avance de la meta, efectividad, ticket, cobrado y entregas de pendientes.',
      '<b>Antes de cerrar</b>: lista de lo que falta (contar efectivo, clientes sin visitar, pedidos sin confirmar, entregas pendientes y respaldo). Cada ítem te lleva a donde se resuelve.',
      'Avisos de <b>lotes que no alcanzan</b> a venderse y de <b>crédito a clientes con puntaje D</b>.',
      '<b>Movimientos de caja</b>: efectivo en tu poder, depósitos y gastos.',
      '<b>Cierre de jornada</b>: resumen de ventas por documento y medio de pago, cobros, visitas, clientes sin compra, entregas pendientes y pendientes de facturar.',
      'Confirma el cierre al final del día.')],
  ['bono', 'Mi bono del mes', 'bono', false,
    '<p>En <b>Más → Mi bono del mes</b> ves tu efectividad (clientes con compra sobre clientes visitados), el corte de factura y la comisión estimada según el anexo.</p>'+
    AY_TIP('el bono también aparece resumido en <b>Inicio</b>.')],
  ['impresora', 'Impresora Bluetooth', 'perfil', false,
    AY_PASOS('Enciende la impresora y el Bluetooth del teléfono.',
      'Abre <b>Rumbo</b> instalada en el teléfono (o la página en <b>Chrome</b> de Android).',
      'En un documento toca <b>Conectar impresora e imprimir</b> y elige tu impresora.')+
    AY_LISTA('Si no sale papel, prueba <b>Reimprimir con CPCL</b> o <b>ESC/POS</b> (dos “idiomas” de impresora).',
      'Alternativa: <b>Imprimir con RawBT</b> (app gratuita de Android).',
      'La app imprime sin tildes ni ñ para que la impresora no muestre símbolos raros.')],
  ['respaldo', 'Respaldo de tus datos', 'perfil', false,
    AY_OJO('los datos viven en este teléfono. Si se pierde, se borra Chrome o cambias de equipo, sin respaldo se pierden.')+
    AY_PASOS('Ve a <b>Más → Perfil y respaldo</b>.', 'Toca <b>Descargar respaldo</b> y guarda el archivo en Drive o envíatelo.', 'Para recuperar, en el teléfono nuevo usa <b>Restaurar desde archivo</b>.')+
    AY_TIP('la app te avisa con «Respaldar» si llevas 3 días o más sin respaldo.')],
  ['admin-prod', 'Productos y precios', 'productos', true,
    AY_LISTA('<b>Importar</b> productos, precios o stock desde Excel: la app te pide qué columna es cada dato.',
      'En cada producto puedes editar <b>cómo viene y cómo se vende</b>: display, caja o tira, cuántas unidades trae, y si se vende por envase, por unidad o ambos.',
      'Agrega el <b>código de barras (EAN)</b> para escanear y para que salga en el catálogo.',
      '<b>Precio por volumen</b>: precio menor desde cierta cantidad.',
      '<b>Fotos de productos</b>: se usan en el pedido y en el catálogo.')],
  ['admin-ven', 'Vendedores, rutas y permisos', 'vendedores', true,
    AY_LISTA('Crea cada vendedor con usuario, contraseña, ruta y meta diaria.',
      'Permisos: tomar pedidos, cobrar, ver stock y aplicar descuentos.',
      'Arriba puedes elegir <b>ver la app como</b> otro vendedor para revisar su día.')],
  ['qr', 'Códigos QR: pedidos, traspasos y datos', 'qr', false,
    '<p>En <b>Más → Códigos QR</b> escaneas cualquier código de Rumbo. También puedes leer un QR desde una imagen guardada (por ejemplo, uno que te mandaron por WhatsApp).</p>'+
    AY_LISTA('<b>Traspasos</b>: el que envía muestra el QR; el que recibe lo escanea, revisa y toca <b>Recibir todo</b> o <b>Llegó distinto</b>. Se genera un QR de acuse para cerrar el traspaso en el otro teléfono, sin internet.',
      '<b>Pedido de un cliente</b>: en el catálogo el cliente toca <b>Enviar QR por WhatsApp</b> y te llega la imagen. Tú la abres con <b>Leer desde imagen</b> o la compartes a Rumbo y el pedido se carga solo.',
      '<b>Pasar datos a otro teléfono</b> (clientes, productos y precios): son varios códigos que van cambiando. En el otro teléfono usa <b>Recibir datos</b> y apunta a la pantalla hasta llegar al 100 %. Si lo apuntas con la cámara normal, toca el enlace y se abre Rumbo lista para recibir.')+
    AY_TIP('los códigos de traspaso y autorización van firmados: si alguien los altera, la app los rechaza.')],
  ['catalogo-ofertas', 'Catálogo solo con ofertas', 'catalogo', false,
    '<p>En <b>Más → Catálogo para clientes</b> elige arriba <b>🔥 Solo ofertas</b>. El catálogo (archivo y PDF) lleva únicamente los productos en oferta, ordenados por mayor ahorro.</p>'+
    AY_LISTA('La app detecta sola cinco tipos de oferta: <b>% descuento</b> (precio oferta), <b>lleva N paga M</b>, <b>precio por volumen</b>, <b>por vencer</b> (oferta aprobada por la central) y <b>precio especial</b> del cliente. Activa o quita cada tipo con sus botones.',
      'Ponle un <b>título</b> (o elige uno: «Ofertas de la semana», «Liquidación», «Especial Navidad»…).',
      'En la lista marca o quita productos uno por uno. Los que no tienen stock quedan fuera por defecto.',
      'Si alguna oferta termina antes de la vigencia del catálogo, la app te avisa y te deja <b>ajustar la vigencia</b> con un toque.',
      'El cliente recibe una portada roja con el título, cuántas ofertas son, el ahorro máximo y <b>cuántos días quedan</b>. El PDF tiene portada de ofertas y la sección «Las mejores ofertas».')],
  ['catalogo-traza', 'Pedidos del catálogo: identificar al cliente y trazabilidad', 'catalogo', false,
    AY_LISTA('En el <b>catálogo general</b> el cliente debe escribir nombre o razón social, <b>RUT</b> (se valida el dígito verificador) y dirección. En el catálogo generado para un cliente, sus datos van fijos.',
      'Cada pedido lleva un <b>N° único</b>. Si llega dos veces (texto y QR), la app avisa «Este pedido ya se ingresó».',
      'La app <b>reconoce al cliente</b> por código o RUT y carga el pedido directo. Si solo se parecen el nombre y la dirección, te muestra los candidatos con su % de coincidencia para que elijas. Si es nuevo, puedes <b>crear el cliente</b> con esos datos.',
      'Cuando confirmas un cliente, la app <b>aprende</b>: la próxima vez lo reconoce sola y le completa el RUT si le faltaba.',
      'En el pedido guardado, la sección <b>🧭 Trazabilidad</b> muestra: enviado por el cliente → recibido → cliente identificado → guardado → confirmado → entregado.')],
  ['confirmacion', 'Confirmación del pedido al cliente', 'documentos', false,
    '<p>Los pedidos que llegan por WhatsApp o que ingresas sin estar en el local se marcan <b>«Por enviar»</b>. En el pedido, la tarjeta <b>📲 Confirmación al cliente</b> arma el mensaje desde el picking.</p>'+
    AY_LISTA('El mensaje trae: 📦 lo que va en la entrega, ⏳ lo que llega otro día, ⚠️ lo que va con menos y ❌ lo que no hay, más el total y el medio de pago.',
      'Toca <b>Enviar por WhatsApp</b> (se abre el chat del cliente) o <b>Copiar</b>. Queda registrado con fecha y quién lo envió.',
      'Inicio te recuerda los pedidos sin confirmar y en Documentos está el filtro <b>📲 Sin confirmar</b>.')],
  ['reparto', 'Reparto de pendientes de entrega', 'reparto', false,
    '<p>En <b>Más → Reparto de pendientes</b> juntas todo lo que quedó para entregar otro día, con una parada por cliente.</p>'+
    AY_LISTA('<b>📍 Más cerca</b> ordena encadenando al cliente más próximo; toca <b>Partir desde aquí</b> para empezar desde tu ubicación. <b>📅 Por fecha</b> pone primero los atrasados y los de hoy.',
      'El mapa muestra las paradas numeradas: rojo atrasado, naranja hoy y azul el resto.',
      'Toca una parada para ver qué le llevas, cuánto cobrar si fue a crédito, y los botones <b>Entregar todo</b>, <b>Waze</b>, <b>Avisar</b> y <b>Llamar</b>.',
      '<b>📋 Hoja de reparto</b> copia la lista completa con casillas para pegarla en WhatsApp.')+
    AY_TIP('las distancias son en línea recta. Guarda la ubicación de tus clientes (menú ⋯ del cliente → Guardar ubicación) para que entren al mapa.')],
  ['llego', 'Llegó lo que pidieron (recuperar la venta perdida)', 'perdidas', false,
    '<p>Cuando un cliente pidió algo que no tenías y ahora sí está en el camión, aparece en <b>Venta perdida</b> (y te avisa Inicio).</p>'+
    AY_LISTA('<b>💬 Avisar</b>: le escribe por WhatsApp que ya llegó.', '<b>🛒 Cargar pedido</b>: abre su pedido con esos productos.', '<b>✕ Descartar</b>: no lo muestra más.',
      '<b>Recuperado este mes</b> suma lo que esos clientes compraron después de tu aviso.')+
    AY_TIP('no incluye lo marcado como «Suele llevarlo», solo lo que pidieron o intentaste vender.')],
  ['vencimientos', 'Vencimientos inteligentes y precio de oferta', 'stock', false,
    AY_LISTA('Al vender, la app <b>descuenta del lote que vence primero</b>. Cuando el lote se termina, sale de la lista.',
      'Cada lote muestra si <b>alcanzas a venderlo</b> al ritmo de los últimos 30 días o cuántas unidades te sobrarían al vencer.',
      '<b>🎯 A quién ofrecerlo</b>: los clientes que lo compraron en los últimos 90 días (primero los que te tocan hoy), con <b>Ofrecer</b> por WhatsApp y <b>Agregar</b> a su pedido.',
      'En el pedido de un cliente que suele llevarlo aparece el aviso <b>«Por vencer que este cliente suele llevar»</b>.',
      '<b>Pedir oferta</b> envía la solicitud a la central (mensaje, PDF o correo). Cuando se aprueba, el precio se aplica y sale en el mensaje para ofrecer.')],
  ['puntaje', 'Puntaje del cliente y crédito sugerido', 'clientes', false,
    '<p>Cada cliente tiene un puntaje de 0 a 100 y una letra: <b>A</b> (80 o más), <b>B</b> (60), <b>C</b> (40) o <b>D</b>. Toca el nombre del cliente para ver el detalle.</p>'+
    AY_LISTA('<b>Frecuencia</b> (25): si compra a su ritmo habitual.', '<b>Valor</b> (25): lo que compra al mes comparado con la ruta.', '<b>Pago</b> (25): deuda vencida y pagos atrasados.', '<b>Tendencia</b> (15): si viene comprando más o menos que antes.', '<b>Surtido</b> (10): cuántos productos distintos lleva.')+
    '<p>La tarjeta te da <b>una acción concreta</b> (por ejemplo «Cobra lo vencido antes de venderle a crédito») y un <b>crédito sugerido</b> según su compra mensual. Con puntaje D o deuda de más de 30 días sugiere solo contado.</p>'],
  ['faq', 'Preguntas frecuentes', 'inicio', false,
    '<p><b>No aparece «Imprimir picking».</b> En un pedido nuevo está en <b>Cerrar pedido</b>; en uno ya confirmado, en <b>Documentos → abrir el pedido → Imprimir</b>.</p>'+
    '<p><b>Un producto no me deja venderlo.</b> No tiene stock disponible. Revisa <b>Mi stock</b> o si está en tránsito.</p>'+
    '<p><b>Vendí como pendiente y lo facturé otro día.</b> Regístralo en <b>Documentos → Pendientes de facturar</b> con el folio.</p>'+
    '<p><b>La impresora imprime símbolos raros.</b> Usa la última versión de la app y prueba el otro lenguaje (CPCL o ESC/POS).</p>'+
    '<p><b>El cliente pagó varias facturas juntas.</b> Usa <b>Abonar a la cuenta</b>: se reparte desde la más antigua.</p>'+
    '<p><b>El GPS dice «ubicación bloqueada».</b> Revisa dos permisos: (1) en Chrome, el ícono a la izquierda de la dirección → <b>Permisos → Ubicación → Permitir</b>; (2) en <b>Ajustes del teléfono → Aplicaciones → Chrome → Permisos → Ubicación</b>: «Permitir solo mientras se usa la app» y <b>Usar ubicación precisa</b> activado.</p>'+
    '<p><b>Algo falló o la app se comporta raro.</b> Tus datos quedan guardados y hay copias automáticas. En <b>Más → Perfil y respaldo → Estado del teléfono</b> toca <b>Copiar reporte de errores</b> y envíalo a quien mantiene la app.</p>'+
    '<p><b>Cambié de teléfono.</b> Restaura el último respaldo desde <b>Perfil y respaldo</b>.</p>'+
    '<p><b>Escaneé «Productos y precios» y solo veo un texto «RF1…».</b> Esos códigos se leen con Rumbo: <b>Más → Códigos QR → Recibir datos</b>. Desde la versión 2.113.1, la cámara normal muestra un enlace que abre Rumbo lista para recibir.</p>'+
    '<p><b>Me llegó un pedido por WhatsApp y no sé de qué cliente es.</b> Abre el enlace del mensaje: la app lo busca por código o RUT y, si duda, te muestra los clientes parecidos.</p>'+
    '<p><b>El cliente no entiende por qué le llegó menos.</b> Envíale la <b>Confirmación al cliente</b> desde el pedido: le explica qué va, qué llega otro día y qué no había.</p>']
];
const AY_DE_VISTA = {inicio:'dia', dashboard:'dia', jornada:'dia', clientes:'clientes', pedido:'pedido', documentos:'documentos', cobranza:'cobranza', catalogo:'catalogo', stock:'stock', abastecimiento:'stock', traspasos:'stock', perdidas:'perdidas', competencia:'perdidas', caja:'caja', cierre:'caja', bono:'bono', panel:'bono', recorrido:'recorrido', mapa:'recorrido', perfil:'respaldo', reparto:'reparto', qr:'qr', merma:'conteo', productos:'admin-prod', vendedores:'admin-ven', checklist:'dia', mas:'inicio-app'};
let ayQ = '', ayAbrir = '';
const ayTexto = h => norm(String(h).replace(/<[^>]+>/g,' '));
function filtrarClientesPedido(v){
  const q = norm(v||'').trim(), ws = q ? String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).map(w=>w.replace(/[^a-z0-9]/g,'')).filter(Boolean) : [];
  let n = 0; const vistos = new Set();
  document.querySelectorAll('.pd-sec .pd-cli[data-q]').forEach(b=>{ const ok = !ws.length || ws.every(w=>b.dataset.q.includes(w)); const dup = ws.length && vistos.has(b.dataset.id); b.hidden = !ok || dup; if (ok && !dup){ n++; vistos.add(b.dataset.id); } });
  document.querySelectorAll('.pd-sec .pd-grupo').forEach(g=>{ if (g.tagName==='DETAILS' && ws.length) g.open = true; const hay = g.querySelector('.pd-cli:not([hidden])'); g.hidden = ws.length ? !hay : false; });
  const r = document.getElementById('pd-q-res'); if (r){ r.hidden = !ws.length; r.textContent = n ? plural(n,'cliente encontrado','clientes encontrados') : 'No encontré clientes con «'+v+'». Revisa cómo está escrito o búscalo por código o RUT.'; }
}
function vAyuda(){
  const temas = AYUDA.filter(t=>!t[3] || esAdmin());
  const n = norm(ayQ.trim());
  const vis = temas.filter(t=>!n || n.split(/\s+/).every(w=>ayTexto(t[1]+' '+t[4]).includes(w)));
  const nom = Object.fromEntries(VISTAS.map(v=>[v[0], v[1]]));
  return `<h1>Ayuda y manual</h1>
  <section class="card ay-hero"><p style="margin:0">Guía para usar Rumbo en terreno. Busca un tema o abre una sección. Versión ${esc(VERSION)}.</p>
    <div class="cl-search" style="margin-top:10px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><label class="sr" for="ay-q">Buscar en la ayuda</label><input id="ay-q" type="search" value="${esc(ayQ)}" autocomplete="off" placeholder="Ej: factura, picking, abono, impresora"></div>
    ${n?'':`<div class="ay-rap" aria-label="Accesos rápidos">${[['novedades','✨ Novedades'],['dia','Mi día'],['pedido','Tomar pedido'],['picking','Picking'],['conteo','Conteo de stock'],['catalogo-ofertas','Catálogo de ofertas'],['confirmacion','Confirmar al cliente'],['reparto','Reparto'],['cobranza','Cobrar'],['catalogo-traza','Pedidos del catálogo'],['qr','Códigos QR'],['faq','Preguntas']].map(([k,t])=>`<button type="button" class="chip" data-a="ay-ir" data-k="${k}">${t}</button>`).join('')}</div>`}
  </section>
  <div class="ay-lista" id="ay-lista">${vis.length ? vis.map(([id,t,vista,adm,html])=>`<details class="pleg ay-it" id="ay-${id}" ${(n || ayAbrir===id)?'open':''}><summary><span><b>${esc(t)}</b>${adm?'<span class="small muted">Solo administrador</span>':''}</span>${CHEV}</summary>
    <div class="ay-body">${html}${vista && RENDER[vista] && (!SOLO_ADMIN.includes(vista) || esAdmin()) ? `<div class="row" style="margin-top:6px"><a class="btn sm soft" href="#${vista}">Ir a ${esc(nom[vista] || vista)} →</a></div>` : ''}</div></details>`).join('')
    : `<div class="card"><div class="empty"><h3>Sin resultados para «${esc(ayQ)}»</h3><p>Prueba con otra palabra, por ejemplo «pedido» o «cobro».</p></div></div>`}</div>
  <p class="xs muted" style="text-align:center;margin:14px 0">¿Algo no funciona como dice aquí? Avísale al administrador.</p>`;
}
document.addEventListener('input', e=>{ if (e.target.dataset && e.target.dataset.fcbus){ const fid = e.target.dataset.fcbus; fcBusca[fid] = e.target.value; const box = document.getElementById('fcres-'+fid); if (box) box.innerHTML = fcResultados(fid); return; } if (e.target.id==='pd-q-cli'){ filtrarClientesPedido(e.target.value); return; } if (e.target.id==='ay-q'){ ayQ = e.target.value; const pos = e.target.selectionStart; render(); const i = $('#ay-q'); if (i){ i.focus(); try { i.setSelectionRange(pos,pos); } catch(_){} } } });
function abrirAyuda(k){ ayQ = ''; ayAbrir = k || ''; irA('ayuda'); setTimeout(()=>{ const d = k && document.getElementById('ay-'+k); if (d){ d.open = true; d.scrollIntoView({block:'start'}); } }, 30); }

/* 2.106: Coberturas por producto foco.
   Cada foco tiene un nombre, un texto de búsqueda y una meta de clientes por ruta.
   Logrados = clientes distintos de la ruta con una venta del mes que incluye un producto del foco.
   2.107: botón Actualizar, detalle por celda (compraron / faltan con «Tomar pedido»), oportunidades de hoy,
   proyección al cierre, clientes por salida y revisión de focos mal cargados (meta escrita en el texto). */
let fcMes = '', fcEdit = false, fcAct = 0, fcVer = null;
const fcMesAct = () => fcMes || (fcMes = mesClave(new Date()));
const fcFocos = () => (DB.focos ||= []);
const FC_UNI = {grs:'g', gr:'g', grm:'g', grms:'g', gramos:'g', gramo:'g'};
const fcAlts = q => String(q||'').split(/[,;]/).map(a=>a.trim().split(/\s+/).map(norm).filter(Boolean).map(w=>FC_UNI[w]||w)).filter(a=>a.length);
/* "tic tac, mentos rollo": cada parte separada por coma es una alternativa; todas sus palabras deben estar en el nombre del producto */
function fcCoincide(f, desc){
  const d = norm(desc); if (!d) return false;
  return fcAlts(f.q||f.nombre).some(a=>a.every(w=>d.includes(w)));
}
/* productos del catálogo y también los vendidos que ya no están en el catálogo */
function fcUniverso(){ const s = new Map(DB.productos.map(p=>[p.desc,p])); DB.pedidos.forEach(p=>(p.items||[]).forEach(l=>{ if (l.desc && !s.has(l.desc)) s.set(l.desc,{desc:l.desc}); })); return [...s.values()]; }
/* 2.108: cada foco se arma con los SKU del catálogo; se cuenta por SKU, no por texto */
const fcSkus = f => new Set((f.skus||[]).map(skuClave));
const fcTiene = (S, l) => S.has(skuClave(l.sku));
const fcProdsDe = f => { const S = fcSkus(f); return DB.productos.filter(p=>S.has(skuClave(p.sku))); };
/* migra los focos de texto: toma los productos que coincidían, pero solo de la marca del foco (así «Naranja» no trae Peelerz) */
function fcMigrarSku(){
  let n = 0;
  fcFocos().forEach(f=>{
    if (Array.isArray(f.skus)) return;
    const alts = String(f.q||f.nombre||'').split(/[,;]/).map(a=>a.trim()).filter(Boolean);
    let ms = DB.productos.filter(p=>fcCoincide(f, p.desc));
    const c1 = DB.productos.filter(p=>alts[0] && fcCoincide({q:alts[0]}, p.desc)).map(p=>p.cat).filter(Boolean);
    const catNom = [...new Set(ms.map(p=>p.cat).filter(Boolean))].find(c=>norm(f.nombre||'').includes(norm(c)));
    const cat = catNom || (c1.length ? c1.sort((a,b)=>c1.filter(x=>x===b).length-c1.filter(x=>x===a).length)[0] : '');
    if (cat && new Set(ms.map(p=>p.cat)).size>1) ms = ms.filter(p=>p.cat===cat);
    f.skus = ms.map(p=>p.sku); f.revisar = true; n++;
  });
  if (n) guardar();
  return n;
}
/* 2.108: el nombre del foco se completa solo con los productos marcados (marca o palabras en común) */
function fcNombreAuto(f){
  const P = fcProdsDe(f); if (!P.length) return '';
  if (P.length===1) return P[0].desc;
  const W = P.map(p=>String(p.desc).trim().split(/\s+/)); let k = 0;
  while (k < W[0].length && W.every(w=>w[k] && norm(w[k])===norm(W[0][k]))) k++;
  const pre = W[0].slice(0,k).join(' ').replace(/[\s\-.,(]+$/,'');
  if (pre.length>=3) return pre.replace(/\b([A-ZÁÉÍÓÚÑ])([A-ZÁÉÍÓÚÑ]+)\b/g,(m,a,b)=>a+b.toLowerCase());
  const com = W[0].filter(w=>/[a-záéíóúñ]{3,}/i.test(w) && W.every(x=>x.some(y=>norm(y)===norm(w))));
  if (com.length) return com.slice(0,3).join(' ').replace(/\b([A-ZÁÉÍÓÚÑ])([A-ZÁÉÍÓÚÑ]+)\b/g,(m,a,b)=>a+b.toLowerCase());
  const cats = [...new Set(P.map(p=>p.cat).filter(Boolean))];
  return cats.length===1 ? cats[0] : cats.slice(0,2).join(' / ') || P[0].desc;
}
function fcAutoNombre(f){ if (!String(f.nombre||'').trim() || f.nomAuto){ const n = fcNombreAuto(f); f.nombre = n; f.nomAuto = !!n; } }
let fcBusca = {};
function fcResultados(fid){
  const f = fcFocos().find(x=>x.id===fid); if (!f) return '';
  const q = String(fcBusca[fid]||'').trim(), S = fcSkus(f);
  if (!q) return '<p class="xs muted" style="margin:4px 0">Escribe parte del nombre, la marca o el SKU para buscar en el catálogo.</p>';
  const ws = q.split(/\s+/).map(norm).filter(Boolean);
  const L = DB.productos.filter(p=>{ const d = norm(p.desc+' '+(p.cat||'')+' '+(p.fam||'')+' '+p.sku); return ws.every(w=>d.includes(w)); }).slice(0,40);
  if (!L.length) return '<p class="xs muted" style="margin:4px 0">Ningún producto del catálogo coincide.</p>';
  return `<div class="cbf-res">${L.map(p=>{ const on = S.has(skuClave(p.sku)); return `<button type="button" class="cbf-op${on?' on':''}" data-a="fc-sku" data-id="${esc(fid)}" data-s="${esc(p.sku)}" aria-pressed="${on}"><i aria-hidden="true">${on?'✓':''}</i><span><b>${esc(p.desc)}</b><small>${esc([p.sku, p.cat, p.fam].filter(Boolean).join(' · '))}</small></span></button>`; }).join('')}</div>
    ${L.length>1?`<button class="btn sm" type="button" data-a="fc-sku-todos" data-id="${esc(fid)}">Marcar los ${L.length} resultados</button>`:''}`;
}
function fcRutas(){
  /* 2.106.1: incluye la ruta del administrador (si tiene) y toda ruta con clientes */
  const s = new Set(DB.vendedores.filter(v=>v.activo!==false && v.ruta).map(v=>v.ruta));
  DB.clientes.forEach(c=>{ if (c.ruta) s.add(c.ruta); });
  fcFocos().forEach(f=>Object.keys(f.metas||{}).forEach(r=>{ if (Number(f.metas[r])>0) s.add(r); }));
  return [...s].sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
}
const fcConMeta = f => Object.values(f.metas||{}).some(v=>Number(v)>0);
const fcRutasCli = () => { const s = new Set(DB.clientes.map(c=>c.ruta).filter(Boolean)); return fcRutas().filter(r=>s.has(r)); };
/* 2.107: «Mentos 13» → busca «Mentos» con meta 13, si el número no es parte del nombre del producto */
function fcSepararMeta(q){
  const m = String(q||'').trim().match(/^(.*\D)\s+(\d{1,3})$/); if (!m) return null;
  /* se mira solo la última alternativa (después de la última coma), que es la que lleva el número */
  const partes = String(q).split(/[,;]/), ult = partes.pop().trim(), sin = ult.replace(/\s+\d{1,3}$/,'').trim(), U = fcUniverso();
  if (!sin || U.some(p=>fcCoincide({q:ult},p.desc)) || !U.some(p=>fcCoincide({q:sin},p.desc))) return null;
  return {q:[...partes.map(x=>x.trim()), sin].filter(Boolean).join(', '), meta:Number(m[2])};
}
function fcProblemas(){
  const L = [];
  fcFocos().forEach(f=>{
    const n = f.nombre||'Sin nombre', nS = (f.skus||[]).length, sinMeta = !Object.values(f.metas||{}).some(v=>Number(v)>0);
    if (!nS) L.push({f, t:`«${n}»: no tiene productos marcados.`});
    else if (f.revisar) L.push({f, ok:true, t:`«${n}»: revisa ${nS===1?'el producto que marqué':'los '+nS+' productos que marqué'} desde tu texto anterior: ${fcProdsDe(f).slice(0,4).map(p=>p.desc).join(' · ')}${nS>4?' …':''}`});
    if (sinMeta) L.push({f, t:`«${n}»: no tiene meta en ninguna ruta. Ya se ven sus ventas, pero no el avance.`});
  });
  return L;
}
/* 2.107.1: corrige sola la meta escrita en el texto de productos («Mentos 13» → «Mentos», meta 13) */
let fcAutoHecho = '';
function fcAutoCorregir(){
  const firma = JSON.stringify(fcFocos().map(f=>f.q)); if (firma===fcAutoHecho) return; fcAutoHecho = firma;
  let n = 0; fcFocos().forEach(f=>{ const sp = fcSepararMeta(f.q); if (!sp) return; f.q = sp.q; f.metas ||= {}; fcRutasCli().forEach(r=>{ if (!(Number(f.metas[r])>0)) f.metas[r] = sp.meta; }); n++; });
  if (n){ fcAutoHecho = JSON.stringify(fcFocos().map(f=>f.q)); guardar(); setTimeout(()=>toast('Corregí '+plural(n,'producto foco','productos foco')+': la meta estaba escrita junto al nombre.'),50); }
}
function fcCalc(k){
  fcAutoCorregir(); fcMigrarSku();
  const focos = fcFocos(), u = yo(), rutaProp = esAdmin() ? null : (u?.ruta||null);
  const rutas = fcRutas().filter(r=>!rutaProp || r===rutaProp);
  const ped = DB.pedidos.filter(p=>vigente(p) && !p.anterior && mesClave(p.fecha)===k);
  const logr = {}; /* foco -> ruta -> Map(cliente -> {f, its}) */
  const SK = Object.fromEntries(focos.map(f=>[f.id, fcSkus(f)]));
  const dias = new Set(); let nPed = 0;
  ped.forEach(p=>{
    const c = cli(p.clienteId), r = c?.ruta; if (!r || !rutas.includes(r)) return;
    nPed++; dias.add(new Date(p.fecha).toDateString());
    focos.forEach(f=>{ const its = (p.items||[]).filter(l=>fcTiene(SK[f.id], l)); if (!its.length) return;
      const M = ((logr[f.id] ||= {})[r] ||= new Map()), o = M.get(c.id) || {f:p.fecha, its:new Set()}; if (p.fecha < o.f) o.f = p.fecha; its.forEach(l=>o.its.add(l.desc)); M.set(c.id, o); });
  });
  const [y,m] = k.split('-').map(Number), nDias = new Date(y,m,0).getDate();
  const salMes = Number((DB.focoSalidas||{})[k])||0, salHechas = dias.size;
  const esHoy = k===mesClave(new Date()), dHoy = esHoy ? new Date().getDate() : (k < mesClave(new Date()) ? nDias : 0);
  const ritmo = salMes ? Math.min(1, salHechas/salMes) : dHoy/nDias;
  const restan = salMes ? Math.max(0, salMes-salHechas) : Math.max(0, nDias-dHoy);
  let total=0, ok=0, bajo=0, sL=0, sM=0;
  const porF = {};
  const filas = rutas.map(r=>{
    let fOk=0, rl=0, rm=0;
    const celdas = focos.map(f=>{
      const meta = Number(f.metas?.[r])||0, l = logr[f.id]?.[r]?.size||0;
      const P = (porF[f.id] ||= {l:0,m:0,ok:0,n:0});
      /* 2.107.1: sin meta igual se muestran los clientes que ya compraron */
      if (!meta){ P.sm = (P.sm||0) + l; return l ? {t:l+' · sin meta', c:'cbf-sm', f, r} : {t:'—', c:'cbf-na', f, r}; }
      const x = l/meta, c = x>=1 ? 'cbf-ok' : x>=ritmo ? 'cbf-pace' : 'cbf-risk';
      total++; P.n++; if (x>=1){ ok++; fOk++; P.ok++; } if (c==='cbf-risk') bajo++;
      sL += Math.min(l,meta); sM += meta; rl += Math.min(l,meta); rm += meta; P.l += Math.min(l,meta); P.m += meta;
      return {t:l+' / '+meta, c, f, r};
    });
    const vr = DB.vendedores.filter(v=>v.ruta===r && v.activo!==false), v = vr.find(v=>v.rol!=='admin') || vr[0];
    return {r, v, celdas, fOk, cob: rm ? rl/rm : 0};
  });
  return {k, focos, rutas, filas, porF, logr, total, ok, bajo, cob: sM ? sL/sM : 0, ritmo, restan, salMes, salHechas, nDias, dHoy, nPed, faltan: sM-sL};
}
function fcDona(fr, txt, sub, size=150){
  const R = 60, C = 2*Math.PI*R;
  return `<svg viewBox="0 0 160 160" role="img" aria-label="${esc(txt)} ${esc(sub||'')}" style="width:${size}px;height:${size}px"><circle cx="80" cy="80" r="${R}" fill="none" stroke="var(--line)" stroke-width="22"/>
    <circle cx="80" cy="80" r="${R}" fill="none" stroke="#1A8C7E" stroke-width="22" stroke-dasharray="${(Math.min(1,fr)*C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 80 80)"/>
    <text x="80" y="${sub?82:90}" text-anchor="middle" font-size="30" font-weight="700" fill="currentColor">${esc(txt)}</text>${sub?`<text x="80" y="104" text-anchor="middle" font-size="12" fill="var(--muted)">${esc(sub)}</text>`:''}</svg>`;
}
const fcPct = x => Math.round(x*100)+'%';
const fcBarra = (x, marca) => `<div class="cbf-bar"><div>${marca!=null?`<s style="left:${Math.min(100,Math.round(marca*100))}%" title="Ritmo del mes"></s>`:''}<i style="width:${Math.min(100,Math.round(x*100))}%"></i></div><b>${fcPct(x)}</b></div>`;
/* clientes de la ruta (o de todas las del ámbito) que compraron el foco el mes anterior */
function fcMesAnt(f, k){ const kp = cobMesMover(k,-1), s = new Set(), S = fcSkus(f); DB.pedidos.forEach(p=>{ if (vigente(p) && !p.anterior && mesClave(p.fecha)===kp && (p.items||[]).some(l=>fcTiene(S, l))) s.add(p.clienteId); }); return s; }
function fcVentaMes(k){ const m = {}; DB.pedidos.forEach(p=>{ if (vigente(p) && !p.anterior && mesClave(p.fecha)===cobMesMover(k,-1)) m[p.clienteId] = (m[p.clienteId]||0)+p.total; }); return m; }
const fcHoyVisita = c => (c.dias||[]).includes(hoyDia());
/* 2.107: detalle de un foco en una ruta (o en todas): quiénes compraron y a quiénes falta venderles */
function fcAbrir(fid, r){
  const k = fcMesAct(), X = fcCalc(k), f = X.focos.find(x=>x.id===fid); if (!f) return;
  const rutas = r ? [r] : X.rutas.filter(rr=>Number(f.metas?.[rr])>0 || X.logr[f.id]?.[rr]?.size);
  const meta = rutas.reduce((a,rr)=>a+(Number(f.metas?.[rr])||0),0);
  const comp = []; rutas.forEach(rr=>(X.logr[f.id]?.[rr]||new Map()).forEach((o,cid)=>{ const c = cli(cid); if (c) comp.push({c,o}); }));
  comp.sort((a,b)=>b.o.f.localeCompare(a.o.f));
  const ya = new Set(comp.map(x=>x.c.id)), ant = fcMesAnt(f,k), vta = fcVentaMes(k), hoyMes = k===mesClave(new Date());
  const faltan = DB.clientes.filter(c=>rutas.includes(c.ruta) && !ya.has(c.id) && c.activo!==false)
    .map(c=>({c, hoy: hoyMes && fcHoyVisita(c), ant: ant.has(c.id), v: vta[c.id]||0}))
    .sort((a,b)=>(b.hoy-a.hoy) || (b.ant-a.ant) || (b.v-a.v) || a.c.nombre.localeCompare(b.c.nombre,'es'));
  const lim = 40, l = comp.length, need = Math.max(0, meta-l);
  const porSal = X.restan ? Math.ceil(need/X.restan) : need;
  const fila = x => `<li><div style="min-width:0"><b>${esc(x.c.nombre)}</b><small>${esc([x.c.ruta, textoDias(x.c.dias), x.hoy?'visita hoy':'', x.ant?'lo compró el mes pasado':''].filter(Boolean).join(' · '))}</small></div>${hoyMes?`<button class="btn sm ${x.hoy?'primary':''}" type="button" data-a="vender" data-cerrar="1" data-id="${esc(x.c.id)}">Tomar pedido</button>`:''}</li>`;
  $('#panel-c').innerHTML = `<div class="cbf cbf-det"><div class="cbf-fila" style="justify-content:space-between"><h2 style="margin:0">${esc(f.nombre||'Foco')}${r?' · Ruta '+esc(r):''}</h2><button class="btn sm" type="button" data-a="panel-cerrar">Cerrar</button></div>
    <p class="small muted" style="margin:0">${esc(cobMesTxt(k))} · productos que cuentan: ${esc(fcProdsDe(f).map(p=>p.desc).join(' · ')||'ninguno')}</p>
    <div class="cbf-mini">${fcDona(meta?l/meta:0, meta?l+'/'+meta:String(l), 'clientes', 96)}<div class="small">${!meta?'<b>Sin meta</b>: pon la meta en Editar focos para ver el avance.':l>=meta?'<b class="ok-t">✓ Meta cumplida</b>':`Faltan <b>${plural(need,'cliente')}</b>${X.restan?` en ${plural(X.restan,'salida')} · unos <b>${porSal} por salida</b>`:''}`}<br><span class="muted">${X.ritmo>0?'Proyección al cierre: '+Math.round(l/Math.max(X.ritmo,.01))+' clientes':''}</span></div></div>
    <h3>Compraron · ${l}</h3>${l?`<ul class="cbf-lst">${comp.map(x=>`<li><div style="min-width:0"><b>${esc(x.c.nombre)}</b><small>${esc(fechaDM(x.o.f))} · ${esc([...x.o.its].join(', '))}</small></div><span class="cbf-ok-dot">✓</span></li>`).join('')}</ul>`:'<p class="small muted">Nadie todavía este mes.</p>'}
    <h3>Faltan · ${faltan.length}</h3><p class="xs muted" style="margin:0 0 6px">Primero los que visitas hoy y los que lo compraron el mes pasado.</p>
    ${faltan.length?`<ul class="cbf-lst">${faltan.slice(0,lim).map(fila).join('')}</ul>${faltan.length>lim?`<p class="xs muted">Y ${faltan.length-lim} más.</p>`:''}`:'<p class="small muted">Todos los clientes de la ruta ya lo compraron.</p>'}</div>`;
  $('#panel').hidden = false;
}
/* 2.107: clientes que visitas hoy y que todavía no compran algún foco */
function fcOportunidades(X){
  if (X.k!==mesClave(new Date())) return [];
  const vta = fcVentaMes(X.k);
  return DB.clientes.filter(c=>X.rutas.includes(c.ruta) && c.activo!==false && fcHoyVisita(c)).map(c=>{
    const conMeta = X.focos.filter(f=>Number(f.metas?.[c.ruta])>0 || !fcConMeta(f)), falt = conMeta.filter(f=>!X.logr[f.id]?.[c.ruta]?.has(c.id));
    return {c, falt, tot:conMeta.length, v:vta[c.id]||0};
  }).filter(x=>x.falt.length).sort((a,b)=>(b.v>0)-(a.v>0) || a.falt.length-b.falt.length || b.v-a.v || a.c.nombre.localeCompare(b.c.nombre,'es'));
}
function cardFocos(){
  if (!fcFocos().length && !esAdmin()) return '';
  const k = mesClave(new Date()), X = fcCalc(k);
  return `<section class="card cbf"><div class="row between"><h2>Coberturas por producto foco</h2><a class="link" href="#coberturas">Ver detalle →</a></div>
    ${X.total ? `<div class="cbf-mini">${fcDona(X.total?X.ok/X.total:0, fcPct(X.total?X.ok/X.total:0), '', 84)}<div class="small"><b>${X.ok} de ${X.total}</b> focos cumplidos<br><span class="muted">Cobertura ${fcPct(X.cob)} · ${X.bajo} bajo el ritmo del mes · faltan ${plural(X.faltan,'cliente')}</span></div></div>`
      : `<p class="small muted" style="margin:0">Aún no hay productos foco con metas. <a class="link" href="#coberturas">Configurarlos</a></p>`}
  </section>`;
}
/* 2.108.1: secciones plegables; el estado queda en este teléfono */
const FC_PLEG = 'rumbo_cbf_pleg';
const fcPlegS = () => { try { return JSON.parse(localStorage.getItem(FC_PLEG)||'{}'); } catch(e){ return {}; } };
const fcPl = k => !!fcPlegS()[k];
const fcCab = (k, t, x) => { const c = fcPl(k); return `<button type="button" class="cbf-pleg${c?' cerrado':''}" data-a="fc-pleg" data-k="${k}" aria-expanded="${!c}"><h2>${t}</h2>${x?`<span class="xs muted">${x}</span>`:''}<i aria-hidden="true">⌄</i></button>`; };
function vCoberturas(){
  const k = fcMesAct(), X = fcCalc(k), adm = esAdmin();
  const fr = X.total ? X.ok/X.total : 0;
  const kpi = (t, v, col, s) => `<div class="cbf-kpi"><span style="background:${col}">${t}</span><b style="color:${col}">${v}</b>${s?`<small>${s}</small>`:''}</div>`;
  const sal = X.salMes ? `${X.salHechas} de ${X.salMes} salidas (${fcPct(X.ritmo)} del mes)` : `${plural(X.salHechas,'día','días')} con ventas · ritmo ${fcPct(X.ritmo)} del mes`;
  const probs = adm ? fcProblemas() : [];
  const aviso = probs.length ? `<section class="card cbf cbf-aviso">${fcCab('aviso','Revisa tus productos foco',plural(probs.length,'aviso'))}${fcPl('aviso')?'':`
    <ul class="cbf-lst">${probs.map(p=>`<li><div style="min-width:0"><b>${esc(p.t)}</b></div>${p.ok?`<span class="row" style="gap:6px;flex:none"><button class="btn sm primary" type="button" data-a="fc-ok" data-id="${esc(p.f.id)}">Están bien</button><button class="btn sm" type="button" data-a="fc-edit-on">Editar</button></span>`:`<button class="btn sm" type="button" data-a="fc-edit-on">Editar</button>`}</li>`).join('')}</ul>`}</section>` : '';
  const ops = fcOportunidades(X);
  const opCard = ops.length ? `<section class="card cbf">${fcCab('ops','Oportunidades de hoy',plural(ops.length,'cliente'))}${fcPl('ops')?'':`<p class="xs muted" style="margin:0">De tu ruta de hoy · primero los que compraron el mes pasado</p>
    <ul class="cbf-lst">${ops.slice(0,12).map(x=>`<li><div style="min-width:0"><b>${esc(x.c.nombre)}</b><small>${x.falt.length===x.tot?`Le faltan los ${x.tot} focos`:'Le falta: '+x.falt.slice(0,3).map(f=>`<em class="cbf-chip">${esc(f.nombre||'Foco')}</em>`).join('')+(x.falt.length>3?' +'+(x.falt.length-3):'')}</small></div><button class="btn sm primary" type="button" data-a="vender" data-id="${esc(x.c.id)}">Tomar pedido</button></li>`).join('')}</ul>${ops.length>12?`<p class="xs muted" style="margin:0">Y ${ops.length-12} más.</p>`:''}`}</section>` : '';
  const tabla = X.focos.length && X.rutas.length ? `${fcCab('tabla','Cobertura por ruta')}${fcPl('tabla')?'':`<div class="cbf-leg"><span><i style="background:var(--cbf-ok);border:1px solid var(--cbf-p)"></i>Cumplido</span><span><i style="background:var(--cbf-pace);border:1px solid var(--cbf-s)"></i>Va al ritmo del mes</span><span><i style="background:var(--cbf-risk);border:1px solid var(--cbf-a)"></i>Bajo el ritmo</span><span>Toca una celda para ver quiénes compraron y quiénes faltan</span></div>
    <div class="cbf-scroll"><table class="cbf-tab"><thead><tr><th class="fx">Ruta</th>${X.focos.map(f=>`<th>${esc(f.nombre||'Sin nombre')}</th>`).join('')}<th>Focos cumplidos</th><th>Cobertura ruta</th></tr></thead>
    <tbody>${X.filas.filter(F=>F.celdas.some(c=>c.c!=='cbf-na')).map(F=>`<tr><td class="fx">${esc(F.r)}${F.v?`<small>${esc(F.v.nombre)}</small>`:''}</td>${F.celdas.map(c=>c.c==='cbf-na'?`<td class="cbf-na">—</td>`:`<td class="${c.c}"><button type="button" class="cbf-cel" data-a="fc-ver" data-id="${esc(c.f.id)}" data-r="${esc(c.r)}">${c.t}</button></td>`).join('')}<td class="${F.fOk?'cbf-ok':''}">${F.fOk}</td><td>${fcBarra(F.cob, X.ritmo)}</td></tr>`).join('')}</tbody></table></div>`}</section>
    <section class="card cbf">${fcCab('sum','Resumen por producto foco')}${fcPl('sum')?'':`<div class="cbf-sum">${X.focos.map(f=>{ const P = X.porF[f.id]||{l:0,m:0,ok:0,n:0}, need = Math.max(0,P.m-P.l), ps = X.restan ? Math.ceil(need/X.restan) : need;
      return `<button type="button" class="cbf-card" data-a="fc-ver" data-id="${esc(f.id)}"><div class="r"><b>${esc(f.nombre||'Sin nombre')}</b><span>${P.ok}/${P.n} rutas</span></div>${fcBarra(P.m?P.l/P.m:0, X.ritmo)}<div class="r"><span>${P.m?P.l+' de '+P.m+' clientes':plural(P.sm||0,'cliente')+' compraron'}</span><span>${!P.m?'sin meta':need?(X.restan?'~'+ps+' por salida':'faltan '+need):'✓ cumplido'}</span></div></button>`; }).join('')}</div>`}`
    : `<div class="empty"><h3>Sin productos foco</h3><p>${adm?'Agrega los productos foco del mes y la meta de clientes de cada ruta.':'El administrador todavía no carga los productos foco del mes.'}</p>${adm?'<button class="btn primary" type="button" data-a="fc-edit">Configurar productos foco</button>':''}</div>`;
  const cfg = adm && fcEdit ? `<section class="card cbf cbf-cfg"><div class="cbf-fila" style="justify-content:space-between"><h2 style="margin:0">Productos foco y metas</h2><button class="btn primary sm" type="button" data-a="fc-edit">Listo</button></div>
    <div class="row" style="align-items:center;gap:8px"><label class="small" for="fc-salidas">Salidas del mes (${esc(cobMesTxt(k))})</label><input class="input num" id="fc-salidas" inputmode="numeric" value="${X.salMes||''}" placeholder="${X.nDias}" style="max-width:90px;text-align:right"><span class="xs muted">Vacío: se usa el avance de días del mes.</span></div>
    ${X.focos.map(f=>{ const ps = fcProdsDe(f); return `<div class="cbf-f">
      <div class="cbf-fila"><input class="input" data-fcnom="${esc(f.id)}" value="${esc(f.nombre||'')}" placeholder="Se completa al marcar productos" aria-label="Nombre del foco"><button class="btn sm" type="button" data-a="fc-del" data-id="${esc(f.id)}" aria-label="Quitar ${esc(f.nombre||'foco')}">Quitar</button></div>
      <span class="cbf-l">Productos que cuentan · ${plural(ps.length,'producto')}</span>
      <div class="cbf-sel">${ps.length ? ps.map(p=>`<button type="button" class="cbf-chipx" data-a="fc-sku" data-id="${esc(f.id)}" data-s="${esc(p.sku)}" aria-label="Quitar ${esc(p.desc)}">${esc(p.desc)} <b aria-hidden="true">×</b></button>`).join('') : '<span class="xs cbf-err">Todavía no hay productos. Búscalos abajo y márcalos.</span>'}</div>
      <input class="input" data-fcbus="${esc(f.id)}" value="${esc(fcBusca[f.id]||'')}" placeholder="Buscar producto: tic tac, pringles 37, SKU…" aria-label="Buscar producto para ${esc(f.nombre||'el foco')}" autocomplete="off">
      <div id="fcres-${esc(f.id)}">${fcResultados(f.id)}</div>
      <div class="cbf-metas">${fcRutas().map(r=>`<label>Meta ${esc(r)}<input class="input num" inputmode="numeric" data-fcmeta="${esc(f.id)}|${esc(r)}" value="${Number(f.metas?.[r])||''}"></label>`).join('') || '<span class="xs muted">Crea vendedores con ruta para poner metas.</span>'}</div>
    </div>`; }).join('')}
    <button class="btn" type="button" data-a="fc-add">+ Agregar producto foco</button></section>` : '';
  const act = fcAct ? 'Actualizado a las '+hora(fcAct) : 'Calculado a las '+hora(Date.now());
  return `<div class="cbf cbf-head"><div><h1>Coberturas</h1><p>${esc(sal)} · ${plural(X.nPed,'venta')} del mes · ${esc(act)}</p></div>
      <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><div class="cbf-mes"><button type="button" data-a="fc-mes" data-d="-1" aria-label="Mes anterior">‹</button><b>${esc(cobMesTxt(k).replace(/^./,c=>c.toUpperCase()))}</b><button type="button" data-a="fc-mes" data-d="1" aria-label="Mes siguiente">›</button></div>
      <button class="btn sm cbf-act" type="button" data-a="fc-act"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>Actualizar</button>
      ${adm && !fcEdit && X.focos.length?'<button class="btn sm" type="button" data-a="fc-edit">Editar focos</button>':''}</div></div>
    ${aviso}${cfg}
    ${X.total ? `<section class="card cbf">${fcCab('kpi','Avance del mes',X.ok+' de '+X.total+' focos cumplidos')}${fcPl('kpi')?'':`<div class="cbf-top"><div class="cbf-dona">${fcDona(fr, fcPct(fr), X.ok+' de '+X.total+' focos')}<small>Focos cumplidos</small></div>
      <div class="cbf-kpis">${kpi('Avance del mes', fcPct(X.ritmo), '#0F3D3E', X.restan?plural(X.restan,'salida')+' por delante':'')}${kpi('Cobertura global', fcPct(X.cob), '#1A8C7E', X.cob>=X.ritmo?'sobre el ritmo':'bajo el ritmo')}${kpi('Clientes que faltan', X.faltan, '#0F3D3E', X.restan&&X.faltan?'~'+Math.ceil(X.faltan/X.restan)+' por salida':'')}${kpi('Cumplidos', X.ok+' / '+X.total, '#1A8C7E')}${kpi('Pendientes', X.total-X.ok, '#E3A33B')}${kpi('Bajo el ritmo', X.bajo, '#B83A4B')}</div></div>`}</section>` : ''}
    ${opCard}
    <section class="card cbf">${tabla}</section>`;
}
const QR_ICO = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:5px"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>';
