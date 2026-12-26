# Rumbo — registro de cambios

## 2.65 (versión interna 2.187.0 · 26-12-2026)
- **Animaciones con GSAP 3.15.1** (viaja con la app, funciona sin internet): entrada de pantalla según avances o vuelvas, total del carrito que cuenta, clientes que se deslizan al ordenar visitas y barra de visitados que avanza. En «Cerrar pedido» el monto aparece exacto, sin animación.
- **Aviso «Venta guardada»** con cliente y monto al tope del comprobante, solo si se pudo guardar. El mensaje inferior queda en «Imprime el comprobante».
- **Corregido:** la animación de entrada se repetía en cada redibujado, aunque no cambiaras de pantalla.
- Con «reducir movimiento», o si GSAP no carga, todo aparece directo. 5 pruebas nuevas en `tests/movimiento.spec.mjs`.

## 2.64 (versión interna 2.186.0 · 26-12-2026)
- **Pedido de entrega automático**: cuando una venta queda con productos por entregar (otro día o «Entregué menos…»), se crea solo un pedido con número propio (ENT-ruta-correlativo), en $0 y enlazado a la venta. No suma ventas, bono, caja ni deuda y no mueve stock: la venta sigue siendo la única fuente. Se cierra solo al entregar todo y se reabre con el mismo número si algo vuelve a pendiente.
- Se ve en el comprobante, en Reparto y en Documentos (se puede buscar por número). WhatsApp e impresión térmica con recepción y firma.
- **Corregido:** en «Entregué menos…», después de escribir la cantidad había que tocar dos veces «Guardar entrega parcial»; el primer toque se perdía.
- Las ventas que ya estaban pendientes reciben su número en el primer guardado.

## 2.63 (versión interna 2.185.0 · 25-12-2026)
- **Comprobantes: tarjetas que se minimizan**, como en Perfil, con su resumen (productos por entregar, saldo, impresiones).
- **«← Volver» a la pantalla anterior** en Reparto de pendientes y en todas las pantallas secundarias.
- **Alerta al atender un local con entregas pendientes**: al guardar la venta o marcar «No compró» vibra y ofrece «Ver y entregar». Causa del aviso que faltaba: solo se consideraban las entregas parciales, no los productos marcados para «otro día». Se suma una etiqueta en Clientes y en «Siguiente visita». Los pedidos tomados a distancia no la disparan.

## 2.62 (versión interna 2.184.0 · 25-12-2026)
- **Perfil: tarjetas que se minimizan una por una** (flecha o título) y botón «Minimizar todas / Abrir todas». Se recuerda en el teléfono; minimizadas muestran su estado.
- «Respaldo» pasa a llamarse **«Respaldo en archivo»**, para no confundirlo con «Respaldo en la nube».

## 2.61 (versión interna 2.183.0 · 25-12-2026)
- **Camión del pedido en el catálogo web**: al enviar, el camión carga una caja por producto (hasta 4) y parte; después se abre WhatsApp (en iPhone, con el botón «Abrir WhatsApp»). Sin señal queda en espera y sigue solo. Respeta «reducir movimiento» y no se repite con doble toque.
- **Catálogo antiguo sin aviso** (causa: nunca se había publicado en la nube y Rumbo no lo decía): Inicio avisa en el teléfono que tiene el catálogo o la cuenta de la nube, y lleva a publicarlo.
- **Vigencia**: el último día decía «hasta mañana»; ahora dice «hasta hoy». Vencido, muestra «Precios por confirmar» en el catálogo, el carrito y el mensaje. La publicación automática también renueva la fecha al vencer.

## 2.60 (versión interna 2.182.0 · 25-12-2026)
- **Protección de datos** (auditoría completa: 11 fallas corregidas, cada una con su prueba automática en `tests/proteccion.spec.mjs`):
  - **Nube:** cada teléfono guarda su propio archivo del día. Un teléfono nuevo con datos de ejemplo ya no reemplaza el respaldo bueno: muestra los que hay y espera a que elijas.
  - **Datos dañados:** se abre la otra copia sana (memoria principal, espejo o copias automáticas) y se avisa. Si no hay ninguna, no se guarda nada encima y se ofrece recuperarlos.
  - **Dos ventanas:** solo la última abierta guarda; la otra lo avisa.
  - **Doble toque:** cierre, caja, cobros, pedidos, devoluciones y formularios no se registran dos veces.
  - **Correo del cierre:** «enviado» solo si el script responde «ok»; si no, queda en cola con el motivo. Si no se puede confirmar, no se reenvía solo.
  - **Datos privados fuera del código:** se quitó el correo y la clave que venían de fábrica. Los teléfonos ya configurados los conservan en sus datos.
  - **Sin señal:** la app abre siempre desde el teléfono, al instante; una página ajena o un error del servidor no la reemplazan.
  - **Restaurar archivo:** rechaza archivos que no son de Rumbo y guarda antes una copia para deshacer.
  - **Excel:** la librería viaja con la app y funciona sin internet desde la primera vez; si falta, avisa.
- **Nuevo:** pantalla de primer uso (recuperar, empezar de cero o ejemplo) y estado del respaldo en Inicio y Dashboard.

## 2.59 (versión interna 2.181.0 · 24-12-2026)
- **Corrección de raíz de textos aplastados** (reporte: «PAPA / FRITA / CORTE…» y «CRUNCHI / S» en la entrega, con «Pendiente» + «Entregué menos…»).
  - **Línea de entrega en dos pisos:** el nombre usa todo el ancho y los botones van debajo, a la derecha, con 1, 2 o 3 botones, nombres largos y letra muy grande. En pantallas anchas (tablet/PC) vuelve a una sola fila.
  - **Ninguna palabra se parte a la mitad en toda la app:** 24 reglas que permitían cortar en cualquier letra ahora solo cortan si la palabra sola no cabe en la línea.
  - **Filtros (Hoy/7 días, Todos/Pagadas/Sin confirmar…):** antes eran columnas fijas de ~5 letras que partían «Sin confirmar · 0» en 3 líneas. Ahora cada opción va en una línea y las que no caben bajan completas.
  - **Facturas pagadas en Inicio:** con nombres de cliente largos el monto baja a su propia línea en vez de aplastar el nombre.
- **Auditoría visual reforzada:** ahora incluye letra al 140%, líneas pendientes con nombres largos en mayúsculas, entregas parciales y una regla nueva que detecta textos apilados palabra por palabra. Se comprobó que la versión anterior fallaba esta auditoría y que esta la pasa: 0 problemas en 6 configuraciones (admin/vendedor, letra 100/125/140%, oscuro), 0 errores, 0 desbordes y 0 fallas de contraste. 59 pruebas OK.

## 2.58 (versión interna 2.180.0 · 24-12-2026)
- **Auditoría visual con letra grande**: recorre 30 pantallas **y sus paneles de detalle** (documento, encargo, factura pagada, por entregar, traspaso, caja, bono…) como administrador y vendedor, con letra grande (125%), a 340/360 px y en modo oscuro. Busca palabras partidas letra por letra, elementos aplastados, desbordes y errores. Además se revisó que el precio unitario salga igual en todas las salidas.
- Encontrado y corregido:
  - **Botón «Entregado ✓» aplastado** en el detalle del documento (se partía «En-tre-ga-do» en vertical): su contenedor podía encogerse junto a nombres largos. Ya no se encoge ni se parte.
  - **Texto de precio demasiado largo** en la entrega: ahora una sola línea corta «1 disp x12 · $293 c/u · $3.516». Se quitaron las notas internas («según el nombre», «igual que…») de todos los documentos y del ticket.
  - **Encargo por WhatsApp sin precio unitario** en líneas por display: ahora incluye «($293 c/u)» igual que el comprobante y la confirmación.
- Prueba automática nueva: ticket, WhatsApp, confirmación y encargo deben mostrar el mismo precio unitario. Resultado final: 0 palabras partidas, 0 desbordes, 0 errores y 0 fallas de contraste en todos los modos; 60 pruebas OK.

## 2.57 (versión interna 2.179.0 · 24-12-2026)
- **Precio unitario también en productos cuyo nombre no dice las unidades.** Caso real: en una confirmación, «Tic Tac Diversión Frutas **12 Uds.** 16 G» mostraba «display $3.516 · $293 c/u», pero «Tic Tac Menta 16 G» y «Tic Tac Naranja 16 G» no, porque están en *display x1* y su nombre no dice cuántas trae.
  - Ahora Rumbo deduce las unidades del **producto hermano**: misma marca (2 primeras palabras), mismo gramaje y precio de display parecido (±15%). Solo si todos los hermanos coinciden; si hay dudas, no adivina. Aplica en confirmación por WhatsApp, ticket, PDF, encargos y detalle del documento.
  - **«Corregir display x1»** (Productos/Inicio) ahora también lista esos productos con la sugerencia explicada («Sugerimos 12 porque Tic Tac Diversión Frutas 12 Uds. es de la misma marca, gramaje y precio») y un campo **Unidades por display** editable antes de corregir. Corregirlos deja el display bien configurado para siempre (recomendado).

## 2.56 (versión interna 2.178.0 · 23-12-2026)
- **Asistente de WhatsApp: disponibilidad corregida.** Mostraba siempre «Consultar disponibilidad» aunque hubiera stock: comparaba mal el dato del stock. Ahora revisa el camión del **vendedor de la ruta del cliente** (no el de quien está conectado, por ejemplo el administrador) y descuenta lo apartado por entregas pendientes. También avisa «confirmar stock» en el pedido solo cuando de verdad falta. Revisado el resto de la app: el error estaba solo en el asistente.

## 2.55 (versión interna 2.177.0 · 23-12-2026)
- **Asistente de WhatsApp: mejor visualización.**
  - El chat se ajusta al alto exacto de la pantalla, entre la barra superior y la inferior: la caja para escribir ya no queda tapada por el menú, tampoco con el teclado abierto ni con letra grande en el teléfono.
  - Selector de cliente compacto en una línea; cabecera del chat en una sola línea («en línea»).
  - **Tarjetas** en vez de texto corrido: productos con precio grande, etiqueta **OFERTA −%** o «Precio especial», precio anterior tachado, display y disponibilidad con color; **pedido como boleta** (producto, cantidad, precio c/u, subtotal y total destacado); **saldo** con total grande, vencido en rojo y cada factura con su vencimiento.
  - «Asistente» marca la pestaña Más en la barra inferior.

## 2.54 (versión interna 2.176.0 · 23-12-2026)
- **Asistente de WhatsApp (DEMO)** en Más → Asistente de WhatsApp. Simula el bot que atendería a tus clientes, con la estética de WhatsApp (claro y oscuro). Tú escribes como el cliente y responde al instante con los datos reales de Rumbo, sin internet y sin costo:
  - **Saldo:** total, documentos pendientes con vencimiento y el **estado de cuenta en PDF**.
  - **Precios:** el precio para ese cliente (especial u oferta) y si hay disponible.
  - **Ofertas** vigentes y especiales del cliente.
  - **Pedidos en lenguaje normal:** «quiero 10 pan bauducco y 2 cajas de tic tac». Entiende cantidades, cajas/displays y palabras como «una», «dos». Si hay productos parecidos **pregunta cuál** en vez de adivinar.
  - **¿Cuándo pasan?:** próximo día de ruta y el vendedor de su ruta.
  - **Hablar con el vendedor** (o si no entiende dos veces): queda aviso en la bandeja.
  - **Nada se factura solo:** los pedidos quedan en «📥 Por aprobar». Al aprobar se convierten en **encargo** con alarma su día de ruta; al rechazar, el cliente recibe aviso.
  - Botón «Borrar datos del demo».

## 2.53 (versión interna 2.175.0 · 23-12-2026)
- **Comprobante PAGADO adjunto por WhatsApp.** Al completar el pago de una factura, el botón ahora es «Enviar comprobante PAGADO por WhatsApp»:
  - Genera el **PDF de la factura con una franja verde PAGADA** bajo el encabezado: fecha del pago, medio, monto y si la cuenta quedó al día o el saldo restante.
  - Abre el menú **Compartir** con el PDF + el mensaje de confirmación («te adjunto el comprobante con el sello PAGADA»). Eliges el chat del cliente (WhatsApp no permite adjuntar archivos desde un enlace directo, por eso se elige el chat).
  - Si el teléfono no acepta PDF y mensaje juntos, envía el PDF y el mensaje queda **copiado** para pegarlo. Si no hay Compartir, guarda el PDF y abre el chat del cliente con instrucciones.
  - Cobros en lote: va un PDF por cada factura pagada.
  - Sigue disponible «o solo el mensaje» (abre el chat directo sin PDF). También en la bandeja «Facturas pagadas» de Inicio.
  - Cualquier PDF de una factura pagada (Documentos → PDF) ahora lleva la franja PAGADA.

## 2.52 (versión interna 2.174.0 · 22-12-2026)
- **Mi día y Avance con el estilo «tablero de cuero»**, para que las tres pestañas de inicio se vean iguales.
  - **Mi día:** panel de cuero con los anillos como instrumentos, correa de la meta del mes (reemplaza la barra «Venta del mes») y pendientes en una tarjeta junto al panel en PC.
  - **Avance:** venta acumulada en el panel de cuero con meta, cierre estimado y días hábiles que quedan; efectividad ICB al lado.
  - **Corregido:** en PC los gráficos de Avance se estiraban con letras gigantes; la línea de efectividad se cortaba en los días sin visitas; «vencido» en rojo no se leía sobre el verde; las pestañas quedaban con anchos distintos.
  - **Corregido en Dashboard:** la tarjeta «Hoy» muestra la dirección del cliente.

## 2.51 (versión interna 2.173.0 · 22-12-2026)
- **Dashboard «tablero de cuero».** Panel de ventas en cuero verde con costura, cifra que gira al cambiar, indicadores, período y gráfico con la línea del período anterior.
  - **Correa de meta:** avance del mes contra la suma de metas del filtro, con marca del ritmo esperado a hoy (días hábiles) y lo que falta por día.
  - **Hoy:** visitas por ruta (o próximos clientes) y pendientes: vencidos, por vencer en 7 días, entregas, ventas sin facturar y traspasos.
  - **Orden nuevo:** ventas → meta → productos, vendedores, cobranza y pagos → cobertura, bono y focos → últimas ventas. No se quitó ningún dato.
  - **Vista «Hoy»:** la línea llega hasta la hora actual; ya no cae a $0 en las horas que faltan.
  - **Modo sol:** sin textura ni sombras.

## 2.50 (versión interna 2.172.0 · 22-12-2026)
- **Menú lateral curvo.** Panel flotante con lados curvos, resaltado que se desliza, grupos plegables, buscador de pantallas (tecla «/» en PC), avisos reales por pantalla y tarjeta con ventas de hoy y clientes visitados.
  - **PC y tablet:** se contrae a una barra de íconos con etiquetas; la elección se guarda en el equipo.
  - **Teléfono:** cajón con el botón ☰ (reemplaza al logo, que solo llevaba a Inicio). Se cierra con «atrás», deslizando o tocando fuera. La barra inferior y «Más» no cambian.
  - **Modo sol:** versión plana, sin luces y con borde blanco.

## 2.49 (versión interna 2.171.0 · 21-12-2026)
- **Auditoría completa** (30 pantallas × administrador, vendedor, modo claro, oscuro del teléfono y oscuro elegido en la app; revisión de código y accesibilidad):
  - **Check list:** se caía con respaldos antiguos o restaurados donde las respuestas venían en otro formato. Ahora las lee igual.
  - **Modo oscuro:** las pantallas nuevas (facturas pagadas, traspasos por día, «Por entregar», precio display, diagnóstico de impresora) solo se oscurecían si el teléfono estaba en oscuro; ahora obedecen el botón de tema de Rumbo, y al revés (teléfono oscuro + Rumbo claro queda claro).
  - **Contraste:** etiquetas «Abrir/Pendiente/Respaldar» en Más, «No (instala la app…)» en Perfil, «Firmado por este teléfono» en el QR y los botones 30/60/90 días de Pedido sugerido en oscuro ahora se leen bien al sol.
  - **Días en Clientes:** la fila de días se desliza dentro de sí misma con un desvanecido que indica que hay más.
  - **Código:** eliminada una función duplicada (chips de categorías), un caso repetido en «Copiar texto» y una clave repetida en la ayuda.
  - Resultado final: 0 errores de consola, 0 desbordes de pantalla y 0 fallas graves de accesibilidad en los 5 modos.

## 2.48 (versión interna 2.170.0 · 21-12-2026)
- **Corrección: «Eliminar cliente» no se veía en el teléfono.** El menú ⋯ de Clientes crecía hacia abajo y la última opción quedaba bajo la barra inferior o fuera de la pantalla. Ahora en el teléfono abre como **hoja inferior** con el nombre del cliente, fondo oscuro (se cierra tocándolo) y botones más grandes. También se puede eliminar desde **Editar cliente** (solo administrador). Al eliminar avisa si el cliente tiene deuda y anula sus encargos pendientes.
- **Comprobante por WhatsApp más profesional:** encabezado con la empresa y su giro, documento con fecha y ruta, saludo al contacto, productos **entregados** y **por entregar** por separado (con entregas parciales y fecha comprometida), totales Neto/IVA/Total alineados, estado del pago (pagado, saldo o vencimiento del crédito) y firma del vendedor con su teléfono.
- Mismo estilo para el mensaje de **encargo recibido** y el aviso **«hoy te llevamos tu pedido pendiente»**.

## 2.47 (versión interna 2.169.0 · 21-12-2026)
- **Encargos por WhatsApp:** al cerrar un pedido tomado por WhatsApp, nueva opción «¿Cuándo se entrega? → En su día de ruta». Queda como **encargo** con fecha (Rumbo propone el próximo día de visita del cliente) y nota opcional.
  - **No es venta:** no descuenta stock, no suma a ventas, meta, bono, cierre ni deuda del cliente, y no marca la visita.
  - **Alarma el día que toca** (día de visita o fecha acordada): tarjeta «📦 Encargos por WhatsApp» en Inicio (en rojo si está atrasado), tarea destacada, aviso al abrir Rumbo, etiqueta «📦 Encargo · entregar hoy» en Clientes, botón en «Siguiente visita» y aviso al abrir un pedido para ese cliente.
  - **Entregar y facturar:** carga el encargo en el pedido con sus precios, propone Factura (o Boleta si el cliente no tiene RUT), exige picking y stock como cualquier venta. Al confirmar queda la venta **con la fecha de ese día** y el encargo se cierra ligado al pedido.
  - Botón «Avisar» para confirmar el encargo al cliente por WhatsApp y ✕ para anularlo.

## 2.46 (versión interna 2.168.0 · 21-12-2026)
- **Mercadería por entregar (entregas parciales):** en el documento, cada producto tiene «Entregué menos…»: indicas cuántas unidades entregaste (ej. 5 de 10). Se cobra el total y las que faltan quedan como deuda de mercadería con el cliente.
  - Eliges por qué faltan: **no había en el camión** (se entregan cuando llegue stock) o **están en el camión** (vuelven a tu stock apartadas para ese cliente).
  - Las unidades por entregar quedan **reservadas**: no se pueden vender a otro cliente (el aviso de stock lo explica).
  - **Alarmas:** tarjeta «Mercadería por entregar» en Inicio (campana que suena en rojo si está atrasada, verde «Ya hay stock» cuando puedes entregar), aviso al abrir un pedido para ese cliente, «Apartado para entregar» en Mi stock y «Te falta para cumplir entregas» en Abastecimiento, con botón para agregarlo al pedido a la central.
  - **Entregar** con un toque (descuenta del stock; no deja si no alcanza), también desde Reparto o «Marcar todo entregado».
  - Documento, comprobante térmico y PDF muestran «Entregadas 5 de 10 · faltan 5 un». Botón para **avisar al cliente por WhatsApp** lo que se le debe y cuándo llega.
  - El stock cuadra en todos los casos, incluso si se anula el pedido. No se puede editar un pedido con unidades por entregar.

## 2.45 (versión interna 2.167.0 · 21-12-2026)
- **Ficha «PAGADA» de la factura reordenada** para letra grande y pantallas angostas: el total pagado va en una línea completa (ya no se corta el monto), el plazo y la puntualidad van como etiquetas («Pagó en 17 días» · «10 días de atraso») y el botón pasa a «Avisar al cliente». Los recuadros de cifras del aviso de pago y de Inicio se acomodan solos al ancho.

## 2.44 (versión interna 2.166.0 · 19-12-2026)
- **La lista de impresoras Bluetooth se abre en el mismo instante del toque.** El teléfono solo la muestra si se pide durante el toque; antes, en algunos casos, se pedía tarde y no aparecía. La reconexión automática queda solo para la impresión que se hace sola después de una venta.
- **Error exacto con su solución.** Antes decía «No se eligió ninguna impresora» aunque el teléfono hubiera bloqueado la lista. Ahora distingue: Chrome bloqueó el Bluetooth del sitio (cómo restablecer permisos), Bluetooth o permiso «Dispositivos cercanos» apagado, no se pudo conectar (RawBT u otra app ocupando la impresora), Chrome con Bluetooth desactivado o lista cerrada sin elegir. Muestra además el mensaje original del teléfono.
- Botón **«Probar Bluetooth ahora»** en el diagnóstico (abre la lista, conecta y muestra el resultado). El diagnóstico muestra el último error y si el permiso del sitio está bloqueado.

## 2.43 (versión interna 2.165.0 · 19-12-2026)
- **Impresora después del cambio de dominio:**
  - **Diagnóstico de impresora** (Perfil → Impresora térmica, y en cada documento): revisa la dirección (antigua o nueva), el navegador (Samsung Internet, WhatsApp u otros no tienen Bluetooth web), https, Bluetooth encendido, si la app está instalada y si la impresora ya está autorizada en la nueva dirección. Dice qué arreglar en cada caso.
  - Si no hay Bluetooth directo o falla, aparece al tiro **Imprimir con RawBT** o **Imprimir desde el teléfono** (antes solo salía un mensaje de error).
  - Rumbo recuerda la forma que funcionó: si usas RawBT, queda como botón principal.
  - **Reconexión automática** a la impresora ya autorizada, sin volver a elegirla, cuando Chrome lo permite; también para imprimir solo al terminar una venta.

## 2.42 (versión interna 2.164.0 · 18-12-2026)
- **Corregir traspasos (administrador):** botón «🛠 Corregir (ruta o productos)» en cualquier traspaso enviado o recibido.
  - **Ruta equivocada:** cambia el origen y/o el destino (también en los ya recibidos), con botón para invertirlos.
  - **Productos mal traspasados:** cambiar un producto por otro, cambiar cantidades, quitar o agregar productos.
  - **Anular** un traspaso ya recibido (devuelve todo el stock).
  - Antes de aplicar muestra **cómo cambia el stock de cada camión** y no deja que ninguno quede en negativo.
  - El stock se cuadra aplicando solo la diferencia entre lo que el traspaso movió y lo que debió mover, incluso en recepciones con diferencias (antes, corregir esas devolvía el stock mal).
  - Motivo obligatorio (ruta, producto, cantidad, duplicado, otro) y **historial de correcciones** en la tarjeta del traspaso: quién, cuándo, por qué y qué cambió.
  - Al terminar, botones para **avisar por WhatsApp** a cada vendedor afectado con el detalle del cambio.

## 2.41 (versión interna 2.163.0 · 18-12-2026)
- **Precio por display y precio unitario en todos los documentos:** comprobante térmico, PDF de factura/boleta, mensaje por WhatsApp, detalle en pantalla y confirmación al cliente. Cada línea por display o caja muestra «Caja x12: $6.248 · Unitario: $521».
- Las líneas antiguas vendidas en «display x1» cuyo nombre dice «12 Uds» calculan el unitario desde el nombre (marcado «según el nombre»).
- **Asistente «Corregir display x1»** en Productos (y aviso en Inicio para el administrador): detecta productos con «N Uds» en el nombre configurados en display x1 y, con un toque:
  - deja el display con N unidades y pasa el precio, la oferta, el precio por volumen, el costo y los precios especiales de clientes a precio por unidad (el precio del display no cambia);
  - pregunta cómo está contado el stock: si está en cajas, lo convierte a unidades (también vencimientos); si ya está en unidades, no lo toca;
  - «Está bien así» para los que de verdad son de 1 unidad. Los pedidos ya emitidos no se modifican.

## 2.40 (versión interna 2.162.0 · 18-12-2026)
- **Aviso de facturas pagadas:**
  - Al completar el pago de una factura (cobro o último abono, también al abonar a la cuenta del cliente) aparece un aviso grande: «Pago completo · PAGADA», en cuántos días pagó, si fue a tiempo o con atraso, y cuánto le queda debiendo al cliente (o «quedó al día»).
  - Botón **Avisar al cliente por WhatsApp** con la confirmación del pago lista para enviar.
  - Sello **PAGADA** en Documentos y una ficha de pago en la factura (fecha, medio, quién cobró, plazo y puntualidad).
  - Filtro **✓ Pagadas** en Documentos.
  - Bandeja **Facturas pagadas** en Inicio con las nuevas desde la última revisión, totales de hoy y de 7 días, y % pagadas a tiempo.
  - Si alguien intenta cobrar una factura que ya está pagada, la app lo avisa con el detalle del pago y no deja registrar un cobro doble.
- **Traspasos: historial por día**
  - Cada día se pliega y despliega, con su resumen: cantidad, unidades enviadas ↑ y recibidas ↓, por recibir, anulados y valor.
  - Los traspasos aparecen **minimizados** en una fila; se tocan para ver el detalle y se vuelven a minimizar.
  - Filtros (enviados, recibidos, por recibir, anulados), buscador, período (7, 30, 90 días o todo) y totales del período.
  - **Contraer todo / Expandir días**, vista compacta o detallada, y los meses anteriores agrupados.
  - **Resumen del día por WhatsApp.** Lo que dejas abierto o cerrado queda guardado.

## 2.39 (versión interna 2.161.0 · 18-12-2026)
- **Carrito del catálogo rediseñado**, en dos pasos (Pedido → Entrega y envío):
  - Barra inferior con fotos de los últimos productos, cantidad, ahorro y total; se anima al agregar.
  - Cada línea con foto, SKU, etiquetas (oferta, promoción, en camino), precio antes/ahora, cambio caja/unidad, cantidad con botones grandes o **escrita a mano**, subtotal, unidades y ahorro.
  - **Quitar con «Deshacer»**, vaciar con confirmación, aviso de productos que llegan después.
  - **Ahorro total** destacado y **resumen** (precio normal, descuentos, total, vigencia de precios).
  - **Ofertas sugeridas** que no están en el pedido, para agregar con un toque.
  - Paso 2: resumen del pedido, **datos del cliente guardados** («Enviar a … · Cambiar»), observaciones que se recuerdan y botones de envío fijos (WhatsApp, Enviar QR, Mostrar QR).
  - El botón «atrás» del teléfono y la tecla Esc cierran el carrito.

## 2.38 (versión interna 2.160.0 · 18-12-2026)
- **Pedidos del catálogo, como estaban acordados:**
  - **Enviar pedido por WhatsApp**: solo el detalle del pedido y los datos del cliente. Sin enlace largo ni código #RA.
  - **Enviar QR por WhatsApp**: se comparte solo la imagen del QR, sin texto. Si el teléfono no deja compartir la imagen, se muestra para guardarla y adjuntarla.
- Rumbo carga igual el pedido desde el mensaje de detalle (lee los SKU y cantidades): pegarlo en Nuevo pedido o compartirlo a Rumbo.
- El QR y los enlaces apuntan siempre a rumbo.avaldiviai.cl (ya no al sitio viejo).

## 2.37 (versión interna 2.159.0 · 18-12-2026)
- **Lector de código de barras nuevo**, hecho para códigos chicos:
  - Cámara en alta resolución, enfoque continuo y **zoom que parte en 2×** (alejas el teléfono para que enfoque y el zoom agranda el código). Botones 1×/2×/3×/5× y pellizcar para zoom; recuerda el último zoom.
  - **Dos lectores**: el del teléfono y ZXing (también funciona en iPhone, que antes no podía). Cada cuadro se prueba entero, recortado a la franja y ampliado 2× con contraste.
  - **Foto nítida**: toma una foto de alta resolución y busca el código ahí. **Linterna**, **tocar para enfocar** y consejos en vivo (luz, reflejo, imagen borrosa).
  - Indicadores de **Enfoque** y **Luz**, recuadro verde sobre el código detectado, pitido y vibración al leer.
  - Valida el **dígito verificador** EAN/UPC (sin lecturas falsas) y en los otros formatos exige dos lecturas iguales.
  - **Escribir el código** a mano con revisión del dígito verificador.
  - Un UPC de 12 dígitos y su EAN-13 con 0 adelante se reconocen como el mismo producto.

## 2.36 (versión interna 2.158.0 · 18-12-2026)
- **Buscar sin saltos** en Mi stock, Clientes y Documentos: al escribir se redibuja solo la tarjeta de resultados
  (el campo no se toca) y la tarjeta conserva su alto mientras escribes, así la página no se encoge ni salta.
  Medido cuadro a cuadro: antes se movía 6 px en Mi stock y hasta 49 px en Clientes; ahora 0.

## 2.35 (versión interna 2.157.0 · 17-12-2026)
- **Compartir el enlace del catálogo (recomendado).** Nuevo botón «Compartir enlace por WhatsApp» y «Copiar enlace»:
  el mensaje llega con tarjeta de vista previa (imagen, «Catálogo de productos · Avaldivia», cantidad de productos y
  ofertas) y siempre abre los precios de hoy. El archivo queda como opción para clientes sin internet (WhatsApp le
  cambia el nombre al archivo, por ejemplo «share8150…html», y eso no se puede evitar).
- Título del catálogo: «Catálogo de productos · Avaldivia». Imagen de vista previa propia (catalogo-og.jpg).

## 2.34 (versión interna 2.156.0 · 17-12-2026)
- **Visor de fotos en el catálogo.** Tocar la foto (lupa en la esquina) la abre a pantalla completa: pellizcar o
  doble toque para acercar hasta 4x, arrastrar para mover, deslizar a los lados para ver el producto siguiente,
  deslizar hacia abajo o «atrás» del teléfono para cerrar. Muestra precio, oferta y ahorro, y se agrega al
  pedido desde ahí mismo.

## 2.33 (versión interna 2.155.0 · 17-12-2026)
- **Catálogo al instante.** Con la cuenta de la nube, cada cambio de stock, precio, producto u oferta se publica
  solo unos 12 segundos después del último cambio (una carga de muchos productos sale en una sola publicación).

## 2.32 (versión interna 2.154.0 · 17-12-2026)
- **Ofertas que se notan en el catálogo.** Chip «Ofertas» con llama, degradado naranja-rojo, cantidad y punto
  animado. Al inicio, «Ofertas de la semana»: carrusel con % de descuento, precio antes/ahora, «Ahorras $X c/u»,
  cuenta regresiva de días y botón para agregar directo. En la grilla, las ofertas llevan borde naranja, cinta
  «OFERTA», precio rebajado grande y el ahorro por unidad. Las promociones «Lleva N paga M» también cuentan.

## 2.31 (versión interna 2.153.0 · 17-12-2026)
- **El catálogo web se publica solo, sin claves de GitHub.** Usa la cuenta de la nube (la misma del respaldo):
  «Publicar catálogo» lo sube a la nube de Rumbo y, desde ahí, cada cambio de precios, stock u ofertas se publica
  solo (espera 2 minutos sin cambios para no subir a cada toque).
- rumbo.avaldiviai.cl/catalogo/ abre siempre la última versión publicada (mismo QR). Si no hay conexión o la nube
  falla, muestra la última copia guardada.
- La publicación con clave de GitHub sigue disponible para quien no use la nube.

## 2.30 (versión interna 2.152.0 · 17-12-2026)
- **Traspaso como comprobante en imagen.** «Enviar por WhatsApp» comparte una imagen con el detalle completo
  (origen, destino, productos, cantidades, totales) y el QR firmado para cargarlo con un toque, en vez del texto con
  un enlace largo. El QR se lee aunque WhatsApp comprima la imagen. Nuevo botón «Guardar imagen».
- Si el teléfono no puede compartir imágenes, se envía el texto de siempre con el enlace comprimido (más corto).

## 2.29 (versión interna 2.151.0 · 17-12-2026)
- **Saldo de días anteriores en el cierre.** Si la caja arrastra efectivo de días en que no se registró la
  rendición (por ejemplo, datos traídos de Ruta App), el cierre ofrece «Ya lo rendí · dejar en $0»: registra una
  rendición con fecha de ayer, marcada como ajuste, y la caja parte en $0 sin tocar lo vendido hoy.

## 2.28 (versión interna 2.150.0 · 16-12-2026)
- **Lista para el dominio propio rumbo.avaldiviai.cl.** La app y el catálogo reconocen el dominio nuevo; publicar el
  catálogo con un toque sigue apuntando al repositorio Rumbo. El dominio se activa agregando el archivo DOMINIO
  (el build crea el CNAME para GitHub Pages) cuando el DNS ya responde.

## 2.27 (versión interna 2.149.0 · 16-12-2026)
- **Reparto de pendientes con ícono propio**: camión con reloj naranja (la metáfora estándar de «entrega pendiente»
  en logística), distinto del camión de Abastecimiento. Si hay entregas, el reloj avanza y una burbuja naranja
  muestra cuántas paradas faltan. Sin entregas, queda quieto y sin burbuja.

## 2.26 (versión interna 2.148.0 · 16-12-2026)
- **Íconos propios de Rumbo.** Set dibujado a medida (grilla de 24, trazo 1,8 redondeado) con tres capas: trazo,
  tinte del color del ícono y un detalle naranja, la firma de la brújula del logo. 60 íconos.
- **Cada pantalla con su ícono.** Merma, venta perdida, mapa, recorrido GPS, reparto, coberturas, competencia, QR,
  documentos y panel tenían íconos repetidos; ahora cada una tiene el suyo.
- **Barra inferior**: inactivos sobrios; el activo se eleva, toma tinte y el detalle se enciende en naranja.
  Botón Pedido con el detalle en blanco.
- **Pantalla Más**: chips con degradado suave, borde interior y sombra del color de cada sección.
- **Emojis fuera de la interfaz.** Títulos, botones, chips y avisos usan los íconos de Rumbo (se ven igual en
  cualquier marca de teléfono). Los mensajes de WhatsApp conservan sus emojis.

## 2.25 (versión interna 2.147.0 · 16-12-2026)
- **Editar pedido con precio corregido.** Al editar, el pedido conserva el precio con que se hizo (para que los
  pedidos antiguos no cambien solos). Si después el precio se corrigió en Productos y precios, lista nueva o precio
  especial, ahora aparece «⚠️ 1 producto tiene otro precio hoy: $99.999 → $1.500» con el botón «Usar $1.500»
  (o «Usar los precios de hoy» para todos). Caso real: C89-0000010, Delia Paillan, Pepinillo Dill.
- Cambiar el precio dentro del pedido («Precio de este pedido») ya funcionaba; queda cubierto por prueba.
- Prueba automática nueva (27 en total).

## 2.24 (versión interna 2.146.0 · 15-12-2026)
- **Odómetro confiable en el Check List.** Se compara con el último registro **de la misma patente** (aunque lo haya
  hecho otro vendedor):
  - Igual o menor: **bloquea** («Es el mismo kilometraje de la vez anterior» / «Es menor que el último registrado»).
  - Sube más de lo normal (2.000 km por semana, ajustable): pide **motivo obligatorio**; el motivo va también en
    «Observaciones generales» del formulario oficial.
  - Aviso en vivo mientras escribes: último km del camión, fecha, ruta y cuánto subió.
  - **Foto del tablero** opcional (cámara), guardada en el teléfono y en los respaldos.
- **Flota y kilometraje** (en Check List): por camión, odómetro actual, ritmo semanal, km entre cada check list
  (barras; en naranja los saltos), próxima mantención (del campo del formulario) con km y días estimados.
  - El **administrador corrige** una lectura equivocada con motivo; queda registrado quién y cuándo.
  - Administrador ajusta el umbral del salto y el aviso de mantención.
- **Aviso en Inicio**: «🔧 Camión HKLP21: mantención en 700 km (≈ 4 días)» o «mantención atrasada».
- Pruebas en hora de Chile (America/Punta_Arenas). 2 pruebas nuevas (26 en total).

## 2.23 (versión interna 2.145.0 · 15-12-2026)
- **Vencimiento desde Productos y precios**: cada producto tiene el botón «⏳ Vencimiento» para registrar elaboración,
  vencimiento y unidades de cualquier producto (no solo los que ya tenían vencimiento). Se guarda en el camión de quien
  usa la app. La fila muestra la etiqueta del próximo vencimiento (y cuántos lotes hay).
- **Conteo / reporte de merma**: la tabla apretada (nombres partidos letra por letra) pasa a una tarjeta por producto:
  nombre y SKU arriba; Sistema, Físico y Diferencia abajo con su etiqueta.
- Prueba automática nueva (24 en total).

## 2.22 (versión interna 2.144.0 · 15-12-2026)
- **Fecha de elaboración** en cada lote (Mi stock → Vencimientos → Agregar / Editar), opcional, junto a la de
  vencimiento. Se valida que sea anterior al vencimiento y no futura.
- **Vida útil restante** con barra de color (17 % · «10 días de 60») y marca del 30 %.
- **Aviso automático para pedir oferta**: con elaboración, cuando queda 30 % o menos de vida útil o faltan 15 días;
  sin elaboración, 30 días antes de vencer. Aparece «🏷️ Pide oferta ya» en el lote y en Inicio («Requiere atención»,
  con el valor en riesgo). Desaparece al pedir la oferta, si el lote se vende o ya tiene solicitud.
- La solicitud de oferta lleva la elaboración y la vida útil restante en el mensaje al administrador.
- Prueba automática nueva (23 en total).

## 2.21 (versión interna 2.143.0 · 15-12-2026)
- **La solicitud de oferta sigue al lote automáticamente.** Las ventas descuentan el lote (FEFO) y ahora también
  bajan las unidades de su solicitud: nunca pide oferta por más unidades de las que quedan. Antes solo se actualizaba
  al tocar «Editar» (caso real: lote en 5 un y solicitud en 20).
  - La solicitud muestra «antes 20» tachado y queda «Actualizada · reenviar» si ya se había enviado.
  - Si se vende todo el lote: «Lote vendido · ya no se necesita» (no pide reenviar).
  - Al abrir la app se corrigen las solicitudes que ya estaban desfasadas.
- 2 pruebas automáticas nuevas (22 en total).

## 2.20 (versión interna 2.142.0 · 15-12-2026)
- **Editar un vencimiento actualiza su solicitud de oferta.** Cada solicitud queda ligada a su vencimiento. Al
  cambiar fecha o unidades, las solicitudes pendientes o aprobadas de ese lote toman la fecha y unidades nuevas.
  - Si ya se había enviado al administrador, queda marcada «Actualizada · reenviar» y vuelve a «Aún no se envía».
    El mensaje (WhatsApp/PDF/correo) dice «ACTUALIZADA … antes vencía dd-mm-aaaa · antes N un».
  - Las solicitudes antiguas (sin vínculo) se reconocen por producto, vendedor y fecha.
- Prueba automática nueva (20 en total).

## 2.19 (versión interna 2.141.0 · 15-12-2026)
- **Mi stock · En tránsito para entrega**: se puede plegar (botón −/+). Plegado muestra cuántos pedidos hay por
  recibir. Queda como lo dejaste la próxima vez. Pedidos con el botón «Confirmar recepción» más compacto.
- **Vencimientos editables**: botón «Editar» en cada producto para cambiar fecha, unidades y nota (antes solo se
  podía agregar o quitar). «Quitar» ahora pide confirmación.
- Prueba automática nueva (19 en total).

## 2.18 (versión interna 2.140.0 · 15-12-2026)
- **Traspasos**: Neto / IVA / Total ya no se salen de su caja; con letra grande van uno bajo otro y el Total ocupa
  todo el ancho. Los botones (WhatsApp, Compartir PDF, Descargar PDF) quedan del mismo estilo y alineados.
- **Red de seguridad en toda la app**: ningún elemento puede empujar la página hacia los lados (antes el logo y la
  tarjeta quedaban cortados a la izquierda).

## 2.17 (versión interna 2.139.0 · 15-12-2026)
- Ícono de la app instalada en Android: los archivos del ícono cambian de nombre (iconos/brujula-*.png) para que
  Chrome detecte el cambio y reemplace el ícono antiguo en la pantalla de inicio. Los nombres viejos también sirven
  la brújula.

## 2.16 (versión interna 2.138.0 · 14-12-2026)
- **Check List Flota obligatorio por defecto.** Si no se hizo el de la semana (corresponde el lunes), la ruta queda
  bloqueada: no se puede abrir la jornada ni tomar pedidos hasta hacerlo (aviso al entrar, en Inicio, Jornada y Pedido).
  Antes venía en «modo pruebas» (apagado) y había que activarlo en Perfil. Ahora solo un administrador puede apagarlo.
- Prueba automática nueva del bloqueo (18 en total).

## 2.15 (versión interna 2.137.0 · 14-12-2026)
- **Catálogo web al día.** Al preparar o publicar el catálogo web, Rumbo guarda cómo quedó cada producto (con stock,
  sin stock, en tránsito, precio). Si después ingresa stock, algo se agota o cambia un precio, avisa:
  - en Catálogo → Compartir: «Tu catálogo web está desactualizado: 3 se agotaron…»;
  - en Inicio, en «Requiere atención», con el botón «Publicar».
- **Publicar catálogo con un toque**: con una clave de acceso de GitHub guardada solo en el teléfono (no viaja en
  respaldos), el botón sube el catálogo directo al repositorio (API de git, sirve para archivos grandes con fotos).
  En 1–3 minutos los clientes lo ven con el mismo QR. Sin clave, sigue el método a mano (descargar y subir).
- Prueba automática con GitHub simulado (17 en total).

## 2.14 (versión interna 2.136.0 · 14-12-2026)
- **La pantalla ya no se mueve al escribir.**
  - Nuevo pedido: si bajaste por la lista de productos y escribes en el buscador (fijo arriba), los resultados parten
    justo debajo del buscador, desde el primero. Antes la lista se achicaba y el teléfono movía la pantalla solo.
  - En toda la app: si la pantalla se redibuja mientras escribes, el campo queda exactamente donde estaba (medido sin
    la animación de entrada, que antes la corría unos píxeles).

## 2.13 (versión interna 2.135.0 · 14-12-2026)
- **Letra grande del teléfono**: revisión de todas las pantallas simulando letra grande (equivale a 250 px de ancho).
  - Abastecimiento · Pedidos recientes: las cifras ya no se cortan con «…» (4.92… / $7.9…); las cajas pasan a una
    columna si la letra es grande. Pestañas Todos / En tránsito / Recibidos / Con faltantes en 2×2. Capas llenan la fila.
  - Clientes: la tira de días (LUN MAR MIÉ…) ya no se monta; se desliza.
  - Dashboard: las cifras no se parten en dos líneas ($93.18 / 0).
  - Cierre: «Antes de cerrar · 3 de 6 listos» sin montarse.
  - Selectores de período y filtros: columnas según el tamaño de letra (con letra grande quedan en pares).

## 2.12 (versión interna 2.134.0 · 14-12-2026)
- **Ícono nuevo: brújula** («rumbo» = dirección). Verde Rumbo con aguja naranja hacia el destino.
  Ícono del teléfono (Android, incluido el formato adaptable), iPhone, pestaña del navegador (favicon), logo dentro de
  la app y en la pantalla de entrada. Imagen nueva al compartir el enlace (WhatsApp, redes): og.png 1200×630.

## 2.11 (versión interna 2.133.0 · 14-12-2026)
- **Formas de pago** (cobrar, abonar, pedido): «Transferencia» ya no se sale del botón. Las columnas se ajustan al
  tamaño de letra del teléfono (3 con letra normal, 2 con letra grande) y la palabra se corta con guion si no cabe.
- Si la pantalla se actualiza sola mientras escribes (al terminar de cargar algo), ya no pierdes lo escrito ni el
  cursor. Aplica a toda la app; lo notaba sobre todo el correo y la clave del Respaldo en la nube.

## 2.10 (versión interna 2.132.0 · 14-12-2026)
- **Ficha del cliente** (tocar el nombre en Clientes): los datos y el puntaje ahora ocupan todo el ancho de la tarjeta.
  Antes quedaban apretados en la columna del nombre y, con letra grande, el texto se partía letra por letra.
- Puntaje: cada criterio muestra el texto arriba y la barra con los puntos debajo.
- El consejo ya no dice «lleva 0 días sin comprar» a un cliente nuevo que compró hoy.
- «Ordenar visitas / Mapa / Mi recorrido» no se cortan con letra grande.

## 2.9 (versión interna 2.131.0 · 14-12-2026)
- **Respaldo en la nube** (Más → Perfil y respaldo → Respaldo en la nube): cuenta con correo y clave en un proyecto
  Supabase propio («rumbo», São Paulo, plan gratis). Carpeta privada por cuenta (reglas de acceso verificadas en el
  servidor: cada cuenta ve solo lo suyo; sin cuenta no se ve nada).
  - Automático: cada 15 minutos si hubo cambios, al cerrar la jornada y al salir de la app (con internet).
  - Un respaldo por día (se actualiza durante el día), últimos 30 días. Incluye fotos de productos y de comprobantes.
  - Restaurar desde la lista (antes se guarda una copia para deshacer). En un teléfono nuevo: entrar con el usuario de
    ejemplo admin / 1234 y restaurar desde la nube.
  - En Inicio, «Todo guardado» muestra también hace cuánto fue el último respaldo en la nube.
- Prueba automática nueva con la nube simulada (16 en total).

## 2.8 (versión interna 2.130.0 · 13-12-2026)
- **Catálogo para clientes**: las secciones «1. Para quién», «2. Qué productos» y «3. Compartir» se pueden ocultar
  (botón Ocultar/Mostrar). Ocultas muestran un resumen (cliente y WhatsApp; cantidad de productos y fotos) y quedan
  así la próxima vez que abras la app.

## 2.7 (versión interna 2.129.0 · 13-12-2026)
- **Catálogo en la web con QR fijo** (como la carta de un local): en Catálogo → 3. Compartir.
  1) «Descargar archivo para la web» genera *index.html* con los productos elegidos (sin precios de cliente, es público).
  2) «Abrir GitHub para subir» lo sube a la carpeta `src/static/catalogo/` del repositorio; la publicación automática lo
     deja en `https://valdiviaanibal-sys.github.io/Rumbo/catalogo/` en 2–3 minutos.
  3) «Mostrar QR» da un QR fijo a esa dirección: el cliente escanea, ve el catálogo con carrito y pide por WhatsApp.
  Al cambiar precios se repite 1 y 2; el QR impreso no cambia. La dirección se puede cambiar (otro sitio web).
- Se mantienen las otras opciones: enviar el archivo por WhatsApp, PDF y el QR que abre tu WhatsApp.
- Si el teléfono renombra la descarga («index (3).html»), igual se publica: se usa el último archivo subido a
  `catalogo/`. Primer catálogo real publicado: Avaldivia, 129 productos.
- La app instalada nunca guarda ni confunde el catálogo web con la app (el service worker lo ignora).

## 2.6 (versión interna 2.128.0 · 13-12-2026)
- **Revisión de todas las pantallas** (28) a 320, 360 y 390 px de ancho:
  - Selectores (Hoy / 7 días…, Registrar merma / Conteo / Reporte, filtros de Documentos y Mi stock): ya no se cortan ni
    quedan descentrados; si no caben en una fila pasan a dos, ocupando todo el ancho.
  - Mi stock: la tarjeta «Disponible para vender» tenía márgenes grises (heredaba el relleno de la página).
  - Inicio: «Venta del mes · $… · %» ya no se corta a la derecha.
  - Cierre y tarjetas de cifras: cuando quedan en número impar, la última ocupa todo el ancho.
  - Clientes: «Ordenar visitas», «Mapa» y «Mi recorrido» como botones iguales.
  - Dashboard: etiquetas «Nuevo · sin ventas para comparar» sin deformarse. Mapa: el aviso sin conexión ya no queda
    tapado por Calles/Satélite. Etiquetas «Debe $… · vence…» no se salen de la tarjeta.

## 2.5 (versión interna 2.127.0 · 13-12-2026)
- **Cierre del día / caja**: al cerrar eliges «Lo rindo hoy» (por defecto) o «Lo guardo para mañana». Si lo rindes,
  se registra una *Rendición de efectivo* por lo contado y **la caja del día siguiente parte en $0**. Si hubo faltante,
  queda pendiente. El cierre ahora muestra aparte el «Saldo que venía de días anteriores».
- **Catálogo por QR**: en «Catálogo de ofertas → 3. Compartir», botón **Mostrar QR**. El cliente lo escanea y se le abre
  tu WhatsApp con el mensaje «quiero ver el catálogo». Se puede compartir o guardar como imagen.
- **Catálogo del cliente**: «Enviar pedido por WhatsApp» ya funciona dentro del visor de WhatsApp en iPhone (la imagen
  se prepara antes; si el teléfono no deja compartirla, se envía el pedido como texto con su código #RA).
- **Venta perdida**: el título y los totales van primero; «Llegó lo que pidieron» queda abajo y plegado (con su resumen
  visible); botones compactos en fila. La pantalla bajó de 4.515 px a ~2.700 px de alto.
- 13 pruebas automáticas (nuevas: caja en $0 tras rendir, orden de Venta perdida, botón Mostrar QR).

## 2.4 (versión interna 2.126.0 · 13-12-2026)
- Dashboard: **«Efectividad y corte por ruta» se puede ocultar** tocando su título (botón Ocultar/Mostrar). Queda
  oculta la próxima vez que abras la app en ese teléfono. Prueba automática nueva (10 en total).

## 2.3 (versión interna 2.125.0 · 13-12-2026) — rediseño visible
- **Pedido, productos**: tarjeta compacta (nombre en 2 líneas, precio grande a la derecha, Display/Unidad y cantidad en una
  sola fila). Se ven unos 3 productos por pantalla en vez de 1,5.
- **Pedido, clientes**: tarjetas con iniciales y color según estado (visitado verde, debe naranja, vencido rojo).
- **Pago**: 6 botones grandes con ícono (efectivo, débito, tarjeta, transferencia, Caja Vecina, crédito).
- **Opciones** (documento, entrega, dónde se toma) en columnas parejas; **Confirmar pedido** en naranja.

## 2.2 (13-12-2026)
- **Lista para Android**: el manifest ahora tiene accesos directos (Nuevo pedido, Clientes del día, Cobranza, Cierre)
  al mantener presionado el ícono, 5 capturas para la ficha de la app y datos de categoría. Requisito para generar el APK.
- **Medido**: segunda apertura en 0,4 s con un teléfono lento simulado (la primera en 1,0 s). Por eso la carga por
  pantalla queda en pausa: la ganancia ya no justifica el riesgo.
- 9 pruebas automáticas (nueva: manifest y accesos directos).

## 2.1 (versión interna 2.123.0 · 13-12-2026)

### Arquitectura
- **Proyecto por módulos**: el archivo único de 1,47 MB pasa a `src/` con **53 módulos de código** y **12 de estilos**
  (pedido, cobranza, caja, stock, traspasos, dashboard…). Se edita un módulo sin tocar los demás.
- **Compilador** (`node build.mjs`): arma `dist/` con un `index.html` de 23 KB y los archivos con huella
  (`app.<hash>.js`, `app.<hash>.css`, `jsqr.<hash>.js`). El teléfono los guarda y el navegador conserva el código ya
  compilado entre aperturas. Verificado: el código compilado es idéntico byte a byte al de la 2.0.
- **Funciona sin internet** con la lista exacta de archivos generada en cada compilación (probado sin conexión).
- **Archivo único** (`dist-unico/rumbo.html`) para abrir sin servidor o compartir.
- **8 pruebas automáticas** (se suman: modo sin internet y diseño del historial de conteos). GitHub compila, prueba y
  solo si todo pasa publica.

### Medido (Lighthouse, teléfono, compresión como GitHub Pages)
| | Ruta App 2.122.1 | Rumbo 2.1 |
|---|---|---|
| Rendimiento | 81 | 87–91 |
| Primer dibujo | 3,7 s | 0,9 s |
| SEO | 90 | 100 |

### Correcciones
- Historial de conteos: la fecha ya no se monta con el monto (también con letra grande).
- Conteo de stock: aviso antes de aplicar diferencias muy grandes (≥ 100 un, 5 veces lo del sistema o ≥ $300.000).
- Ayuda: nueva sección «Novedades de Rumbo».

## 2.0 (13-12-2026)
Base funcional: Ruta App 2.122.1 (las 24 funciones se mantienen).

### Arquitectura
- **Datos en IndexedDB**: sin el tope de ~5 MB de localStorage. Probado con 8 MB de datos: se guarda y se recupera al recargar.
  localStorage queda como espejo mientras quepa; al abrir se usa siempre la copia más reciente.
- **Arranque en dos tiempos**: primero se dibuja la pantalla y después corren las tareas de fondo (copias, GPS, fotos).
- **Nada bloquea el primer dibujo**: la librería de Excel se carga en diferido y las fuentes no frenan la carga.
- **Pruebas automáticas en GitHub** (6 pruebas: login, 14 pantallas, pedido, IndexedDB sobre 5 MB, administrador, accesibilidad).
  Si alguna falla, la versión NO se publica.
- **Datos separados de Ruta App**: claves `rumbo_*`; no toca la app en producción.

### Medido (Lighthouse, teléfono, con compresión como GitHub Pages)
| | Ruta App 2.122.1 | Rumbo 2.0 |
|---|---|---|
| Primer dibujo | 3,7 s | 3,0 s |
| Accesibilidad | 100 | 100 |
| SEO | 90 | 100 |
| Errores graves de accesibilidad en 22 pantallas (axe) | 4 tipos | 0 |

### Diseño y accesibilidad
- Identidad Rumbo: verde ruta, naranja solo para la acción principal, Archivo + Inter, cifras tabulares, ícono nuevo.
- Contraste AA corregido en colores de estado, tarjetas de traspaso y dashboard.
- Logo con nombre accesible, pestañas de traspasos como botones válidos.
- Toques sin demora en todos los botones, modales que no arrastran la página, títulos balanceados.

### Pendiente (2.1)
- Dividir el código (1,47 MB en un archivo) en módulos que se carguen por pantalla.
- Orden de títulos en 3 pantallas (aviso menor).
