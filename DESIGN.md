# Rumbo — decisiones de diseño

Base funcional: Ruta App 2.122.1 (todas las funciones se mantienen).
Patrón: app de terreno, una mano, alto contraste para usar al sol.

## Colores
| Uso | Claro | Oscuro |
|---|---|---|
| Fondo | #F3F5F4 | #07110D |
| Superficie | #FFFFFF | #0D1A15 |
| Texto | #0E1512 | #E8F0EC |
| Acento (verde ruta): botones, selección, + | #0B6E4F | #3CCB97 |
| Tinta (tarjeta del día, barra del carro, menú lateral) | #0B3B2C | #0C2E23 |
| Acción principal (botón Pedido, "Cerrar pedido") | #F25C05 | #FF7A2E |
| Información | #E3EEFB / #164A8A | #132944 / #AFCBFF |

Regla: el naranja se usa SOLO para la acción principal de cada pantalla. Todo lo demás es verde o neutro.
Modo sol: mismo esquema con verde #075A3F y naranja #D94E00, bordes de 2 px y texto más grueso.

## Tipografía
- Títulos y números grandes: Archivo 700–800.
- Texto: Inter 400–700, cifras tabulares (los montos no "bailan").

## Componentes
- Mi día, Dashboard y Avance (15-tablero-de-cuero.css): un solo panel de cuero verde por pantalla con hilo naranja claro, correa de carga para la meta y tarjetas de papel. El cuero no se repite en otras tarjetas.
- Menú lateral curvo (08c / 14-menu-lateral-curvo.css): panel verde sólido con lados cóncavos; PC contraíble a íconos, teléfono en cajón. Sin desenfoque; naranja solo en avisos y avance.
- Barra inferior: Inicio · Clientes · **Pedido (naranja, al centro)** · Abastec. · Más.
- Estados de cliente por color + ícono (compró, debe, vencido, no compró, siguiente visita).
- Stepper de cantidad con "+" verde de 40 px.
- Ícono de la app: verde ruta con recorrido blanco y parada naranja.

## Movimiento (43b-movimiento.js)
- GSAP va dentro de la app, nunca desde un CDN. Primero cambia el dato; después se anima. Nada espera a una animación.
- Pantallas 200 ms, total 220 ms, orden de visitas 250 ms. Solo transform y opacity.
- Nunca animar el monto que se cobra ni un cuadre de caja. No animar al redibujar la misma pantalla.

## Datos
- Claves de almacenamiento propias (`rumbo_*`): no toca los datos de Ruta App en producción.
- Para traer datos reales: Perfil y respaldo → Restaurar respaldo.
