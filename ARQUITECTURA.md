# Rumbo — arquitectura

```
src/
  index.html        plantilla (marcas <!--@estilos--> <!--@scripts--> <!--@qrgen-->)
  js/NN-*.js        53 módulos, en orden; juntos forman la app (un solo ámbito)
  css/NN-*.css      12 hojas de estilo, en orden
  vendor/           librerías locales (lector QR, generador QR)
  static/           íconos, manifest
  sw.js             trabajador sin conexión (la lista de archivos la pone el compilador)
build.mjs           compila src/ → dist/ (publicación) y dist-unico/rumbo.html
tests/              pruebas automáticas (Playwright + axe)
.github/workflows/  compila → prueba → publica en gh-pages solo si todo pasa
```

## Cómo se trabaja
1. Editar el módulo que corresponde en `src/js` o `src/css`.
2. `node build.mjs` y `npx playwright test`.
3. Subir a `main`: GitHub repite las pruebas y publica.

## Datos
- Principal: IndexedDB `rumbo_datos` (sin tope de 5 MB). Espejo en localStorage mientras quepa.
- Copias automáticas y fotos: IndexedDB. Respaldos: archivo y correo de cierre.

## Hoja de ruta
1. Carga por pantalla: separar los módulos pesados (dashboard, ayuda, guía ICB) para cargarlos solo al abrirlos.
2. APK Android con PWABuilder (TWA), conservando Bluetooth para la 3nStar.
3. Sincronización opcional en la nube (Supabase con seguridad por fila) para varios vendedores y supervisor en tiempo real.
4. Multiempresa para vender Rumbo a otras distribuidoras.
