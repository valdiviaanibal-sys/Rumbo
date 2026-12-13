/* ================= Utilidades ================= */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clp = n => '$' + Math.round(Number(n)||0).toLocaleString('es-CL');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const fechaLocal = (d = new Date()) => { const x = new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
const hoy = () => fechaLocal();
const hoyDia = () => (new Date().getDay() || 7);
const hora = d => new Date(d).toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',hour12:false});
const fechaCorta = d => new Date(d).toLocaleDateString('es-CL',{weekday:'short',day:'numeric',month:'short'});
const IVA = 0.19;
const DIAS = ['','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const DIAS_C = ['','Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
const COMUNAS = ['Punta Arenas','Porvenir','Puerto Natales','Puerto Williams'];
function comunaStd(v){ const n = norm(v); if (!n) return '';
  if (/puntaarenas|magallanes/.test(n)) return 'Punta Arenas';
  if (/porvenir|tierradelfuego/.test(n)) return 'Porvenir';
  if (/natales/.test(n)) return 'Puerto Natales';
  if (/williams|cabodehornos|navarino/.test(n)) return 'Puerto Williams';
  return String(v).trim(); }
function fonoStd(v){ let d = String(v??'').replace(/\D/g,''); if (!d) return '';
  if (d.length===11 && d.startsWith('56')) d = d.slice(2);
  if (d.length!==9) return null;
  return d[0]==='9' ? '+56 9 '+d.slice(1,5)+' '+d.slice(5) : '+56 '+d.slice(0,2)+' '+d.slice(2,5)+' '+d.slice(5); }
const fonoDig = f => '56'+String(f||'').replace(/\D/g,'').replace(/^56/,'');
const rutFmt = s => { const t = normRut(s); if (t.length<2) return String(s); return t.slice(0,-1).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+t.slice(-1); };
const normRut = s => String(s ?? '').toUpperCase().replace(/[^0-9K]/g,'');
const enMarco = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const plural = (n, s, p) => n + ' ' + (n === 1 ? s : (p || s + 's'));

function parsePrecio(v){
  if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
  let s = String(v ?? '').trim().replace(/\$|\s|CLP/gi,'');
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g,'').replace(',','.');
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g,'');
  else s = s.replace(',','.');
  const n = Number(s);
  return isFinite(n) ? Math.round(n) : null;
}
function parseEntero(v){
  if (typeof v === 'number') return Math.round(v);
  const m = String(v ?? '').match(/\d+/);
  return m ? parseInt(m[0],10) : null;
}
const PAL_DIA = {lunes:1,lun:1,lu:1,martes:2,mar:2,ma:2,miercoles:3,mie:3,mi:3,jueves:4,jue:4,ju:4,viernes:5,vie:5,vi:5,sabado:6,sab:6,sa:6,domingo:7,dom:7,do:7};
const LETRA_DIA = {l:1,m:2,x:3,j:4,v:5,s:6,d:7};
// frecuencias de ruta habituales: LMV = lunes, miércoles y viernes; MJS = martes, jueves y sábado
const FRECUENCIAS = {lmv:[1,3,5], mjs:[2,4,6], lxv:[1,3,5]};
function parseDias(v){
  if (typeof v === 'number') return v>=1 && v<=7 ? [v] : [];
  const txt = String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const out = new Set();
  txt.split(/[^a-z0-9]+/).filter(Boolean).forEach(t=>{
    if (FRECUENCIAS[t]) FRECUENCIAS[t].forEach(d=>out.add(d));
    else if (PAL_DIA[t]) out.add(PAL_DIA[t]);
    else if (/^[1-7]+$/.test(t)) t.split('').forEach(d=>out.add(Number(d)));
    else if (/^[lmxjvsd]+$/.test(t) && t.length<=7) t.split('').forEach(ch=>out.add(LETRA_DIA[ch]));
  });
  return [...out].sort((a,b)=>a-b);
}
const textoDias = d => (d && d.length) ? d.map(x=>DIAS_C[x]).join(' · ') : 'Sin día';

function sha256(ascii){
  function rr(v,a){ return (v>>>a)|(v<<(32-a)); }
  const maxWord = Math.pow(2,32); let i, j, result = '';
  const words = []; ascii = unescape(encodeURIComponent(ascii)); const bitLen = ascii.length*8;
  let hash = [], k = [], pc = 0; const comp = {};
  for (let cand=2; pc<64; cand++){ if (!comp[cand]){ for (i=0;i<313;i+=cand) comp[i]=cand; hash[pc]=(Math.pow(cand,.5)*maxWord)|0; k[pc++]=(Math.pow(cand,1/3)*maxWord)|0; } }
  hash = hash.slice(0,8);
  ascii += '\x80'; while (ascii.length%64 - 56) ascii += '\x00';
  for (i=0;i<ascii.length;i++){ j = ascii.charCodeAt(i); words[i>>2] |= j << ((3-i)%4)*8; }
  words[words.length] = ((bitLen/maxWord)|0); words[words.length] = bitLen;
  for (j=0;j<words.length;){
    const w = words.slice(j, j+=16); const old = hash; hash = hash.slice(0,8);
    for (i=0;i<64;i++){
      const w15 = w[i-15], w2 = w[i-2], a = hash[0], e = hash[4];
      const t1 = hash[7] + (rr(e,6)^rr(e,11)^rr(e,25)) + ((e&hash[5])^((~e)&hash[6])) + k[i] + (w[i] = (i<16) ? w[i] : (w[i-16] + (rr(w15,7)^rr(w15,18)^(w15>>>3)) + w[i-7] + (rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      const t2 = (rr(a,2)^rr(a,13)^rr(a,22)) + ((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash = [(t1+t2)|0].concat(hash); hash[4] = (hash[4]+t1)|0;
    }
    for (i=0;i<8;i++) hash[i] = (hash[i]+old[i])|0;
  }
  for (i=0;i<8;i++) for (j=3;j+1;j--){ const b = (hash[i]>>(j*8))&255; result += (b<16?'0':'') + b.toString(16); }
  return result;
}

