# Rumbo — registro de cambios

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
- Logo con nombre accesible, pestañas de traspasos como botones válidos, enlace "Saltar al contenido".
- Toques sin demora en todos los botones, modales que no arrastran la página, títulos balanceados.

### Pendiente (2.1)
- Dividir el código (1,47 MB en un archivo) en módulos que se carguen por pantalla.
- Orden de títulos en 3 pantallas (aviso menor).
