// Compila Rumbo: une los módulos de src/ en dist/ (lo que se publica).
// - index.html liviano + assets con huella (app.<hash>.js / .css): el teléfono los guarda en caché y
//   el navegador conserva el código ya compilado entre aperturas (arranque más rápido).
// - sw.js con la lista exacta de archivos para funcionar sin internet.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const S = 'src', D = 'dist';
const leer = p => readFileSync(p, 'utf8');
const unir = dir => readdirSync(`${S}/${dir}`).filter(f => !f.startsWith('.')).sort().map(f => leer(`${S}/${dir}/${f}`)).join('');
const huella = t => createHash('sha256').update(t).digest('hex').slice(0, 10);
rmSync(D, { recursive: true, force: true }); mkdirSync(`${D}/assets`, { recursive: true });

const js = unir('js'), css = unir('css'), jsqr = leer(`${S}/vendor/jsqr.js`), qrgen = leer(`${S}/vendor/qrgen.js`);
const gsap = leer(`${S}/vendor/gsap-3.15.1.min.js`) + '\n' + leer(`${S}/vendor/gsap-flip-3.15.1.min.js`);   // animaciones: viajan con la app
const nombres = { app: `assets/app.${huella(js)}.js`, css: `assets/app.${huella(css)}.css`, jsqr: `assets/jsqr.${huella(jsqr)}.js`, gsap: `assets/gsap.${huella(gsap)}.js` };
writeFileSync(`${D}/${nombres.app}`, js); writeFileSync(`${D}/${nombres.css}`, css); writeFileSync(`${D}/${nombres.jsqr}`, jsqr); writeFileSync(`${D}/${nombres.gsap}`, gsap);

const XLSX_LOCAL = 'vendor/xlsx-0.18.5/xlsx.full.min.js';   // 2.182: viaja con la app: Excel funciona sin internet desde la primera vez
const XLSX = '<script defer src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>';
let html = leer(`${S}/index.html`);
const poner = (marca, valor) => { if (!html.includes(marca)) throw new Error('Falta la marca ' + marca); html = html.replace(marca, () => valor); };
poner('<!--@qrgen-->', `<script id="qrgen-src">${qrgen}</script>`);
poner('<!--@scripts-->', `<script defer src="${nombres.jsqr}"></script>\n<script defer src="${nombres.gsap}"></script>\n<script defer src="${nombres.app}"></script>\n<script defer src="${XLSX_LOCAL}"></script>`);
poner('<!--@estilos-->', `<link rel="stylesheet" href="${nombres.css}">`);
writeFileSync(`${D}/index.html`, html);

cpSync(`${S}/static`, D, { recursive: true });
/* Catálogo web: el teléfono puede renombrar la descarga («index (3).html»). Se publica como index.html
   el archivo .html de catalogo/ subido más recientemente (según git), y los demás no se publican. */
{
  const dir = `${S}/static/catalogo`;
  let L = []; try { L = readdirSync(dir).filter(f => /\.html?$/i.test(f)); } catch (_) {}
  if (L.length > 1) {
    const { execFileSync } = await import('node:child_process');
    const t = f => { try { return Number(execFileSync('git', ['log', '-1', '--format=%ct', '--', `${dir}/${f}`]).toString().trim()) || 0; } catch (_) { return 0; } };
    const orden = L.map(f => ({ f, t: t(f), n: f === 'index.html' ? 0 : 1 })).sort((a, b) => b.t - a.t || b.n - a.n);
    cpSync(`${dir}/${orden[0].f}`, `${D}/catalogo/index.html`);
    L.filter(f => f !== 'index.html').forEach(f => rmSync(`${D}/catalogo/${f}`, { force: true }));
    console.log('Catálogo web publicado desde:', orden[0].f);
  }
  /* 2.153: index.html pasa a ser un cargador que trae la última versión publicada en la nube;
     la copia de git queda como respaldo.html (sin conexión o si la nube falla). */
  if (existsSync(`${D}/catalogo/index.html`) && existsSync(`${S}/plantillas/catalogo-cargador.html`)) {
    const snap = readFileSync(`${D}/catalogo/index.html`, 'utf8');
    writeFileSync(`${D}/catalogo/respaldo.html`, snap);
    const head = (snap.match(/<head[^>]*>([\s\S]*?)<\/head>/i) || [, ''])[1];
    const meta = [...head.matchAll(/<title>[\s\S]*?<\/title>|<meta\s+(?:property|name)="(?:og:[^"]+|twitter:[^"]+|description)"[^>]*>|<link\s+rel="(?:icon|apple-touch-icon)"[^>]*>/gi)].map(m => m[0]).join('\n');
    const url = 'https://oefyzfggniaqpxyftbyh.supabase.co/storage/v1/object/public/catalogos/avaldivia/catalogo.txt';
    writeFileSync(`${D}/catalogo/index.html`, readFileSync(`${S}/plantillas/catalogo-cargador.html`, 'utf8').replace('<!--META-->', meta).replace('__URL__', url));
    console.log('Catálogo web: cargador desde la nube + respaldo.html');
  }
}
const base = ['./', 'index.html', 'manifest.webmanifest', 'iconos/brujula-192.png', 'iconos/brujula-512.png', 'iconos/brujula-maskable-512.png', 'icon.svg', 'favicon.ico', 'apple-touch-icon.png', nombres.app, nombres.css, nombres.jsqr, nombres.gsap, XLSX_LOCAL, 'vendor/zxing-3.1.9/zxing-reader.js', 'vendor/zxing-3.1.9/zxing_reader.wasm'];
const version = huella(html + js + css + leer(`${S}/sw.js`));
writeFileSync(`${D}/sw.js`, leer(`${S}/sw.js`).replace('__CACHE__', 'rumbo-' + version).replace('__BASE__', JSON.stringify(base)));
console.log('Rumbo compilado:', { index_kb: Math.round(html.length / 1024), app_kb: Math.round(js.length / 1024), css_kb: Math.round(css.length / 1024), modulos_js: readdirSync(`${S}/js`).length, modulos_css: readdirSync(`${S}/css`).length, version });

// Versión de un solo archivo (para abrir sin internet o compartir por WhatsApp/correo)
let unico = leer(`${S}/index.html`);
unico = unico.replace('<!--@qrgen-->', () => `<script id="qrgen-src">${qrgen}</script>`)
  .replace('<!--@scripts-->', () => `<script>${jsqr}</script>\n<script>${gsap}</script>\n${XLSX}`)
  .replace('<!--@estilos-->', () => `<style>${css}</style>`)
  .replace('</body>', () => `<script>${js}</script>\n</body>`);
/* Dominio propio: solo si existe el archivo DOMINIO en la raíz (se agrega cuando el DNS ya responde).
   GitHub Pages lee dist/CNAME; sin él, cada publicación borraría el dominio configurado. */
if (existsSync('DOMINIO')) writeFileSync('dist/CNAME', readFileSync('DOMINIO','utf8').trim()+'\n');
mkdirSync('dist-unico', { recursive: true }); writeFileSync('dist-unico/rumbo.html', unico);
console.log('Archivo único: dist-unico/rumbo.html', Math.round(unico.length / 1024), 'KB');
