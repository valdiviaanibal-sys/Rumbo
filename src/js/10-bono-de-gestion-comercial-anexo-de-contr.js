/* ================= 2.56: Bono de Gestión Comercial (anexo de contrato vigente desde 01-05-2026) =================
   Tabla N°1: comisión = venta neta del mes × % del tramo; el % sube con efectividad ≥ 70%.
     Efectividad = visitas programadas con compra ÷ visitas programadas del mes (lunes a sábado, sin feriados).
   Tabla N°2: corte de factura promedio = facturas válidas ÷ salidas del mes (truncado a 2 decimales).
     Factura válida: cliente de la ruta en su día programado · máx. 1 por cliente al día y 2 por semana.
   Volante: (venta sucursal ÷ n° rutas) × 0,8; corte = (facturas sucursal ÷ n° rutas) ÷ salidas.
   Inventario: las diferencias se descuentan del bono. Es una estimación: el cálculo oficial lo hace la empresa con SAP. */
const BONO = {
  meta:70, vol:0.8,
  t1:[[0,7e6,0,0],[7e6,8e6,.0168,.028],[8e6,1e7,.0216,.036],[1e7,1.1e7,.0264,.044],[1.1e7,1.2e7,.0288,.048],[1.2e7,1.3e7,.03,.05],[1.3e7,1.4e7,.0312,.052],[1.4e7,1.5e7,.0324,.054],[1.5e7,1.6e7,.0336,.056],[1.6e7,1.8e7,.0348,.058],[1.8e7,Infinity,.036,.06]],
  t2:[[0,3.99,0],[4,5.99,160000],[6,6.99,210000],[7,8.99,260000],[9,9.99,300000],[10,10.99,340000],[11,11.99,370000],[12,12.99,400000],[13,13.99,425000],[14,15.99,450000],[16,16.99,475000],[17,17.99,500000],[18,18.99,525000],[19,19.99,550000],[20,20.99,575000],[21,21.99,600000],[22,22.99,625000]]
};
/* Feriados de Chile (lunes a sábado restan días hábiles). Se pueden agregar más en «Mi bono» (administrador). */
const FERIADOS_CL = ['2026-01-01','2026-04-03','2026-04-04','2026-05-01','2026-05-21','2026-06-29','2026-07-16','2026-08-15','2026-09-18','2026-09-19','2026-10-12','2026-10-31','2026-11-01','2026-12-08','2026-12-25',
  '2027-01-01','2027-03-26','2027-03-27','2027-05-01','2027-05-21','2027-06-21','2027-06-28','2027-07-16','2027-08-15','2027-09-18','2027-09-19','2027-10-11','2027-10-31','2027-11-01','2027-12-08','2027-12-25'];
const feriados = () => new Set(FERIADOS_CL.concat(DB.feriadosExtra||[]));
const fKey = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const semKey = f => { const d = new Date(f+'T12:00:00'); d.setDate(d.getDate()-((d.getDay()||7)-1)); return fKey(d); };
const bPct = (x,dec=2) => (x*100).toLocaleString('es-CL',{minimumFractionDigits:dec,maximumFractionDigits:dec})+'%';
const numTxt = (x,dec=0) => Number(x||0).toLocaleString('es-CL',{minimumFractionDigits:dec,maximumFractionDigits:dec});
function bonoComision(venta, ef){
  const v = Math.max(0, +venta||0), alta = (+ef||0) >= BONO.meta, T = BONO.t1; let i = T.findIndex(t=>v>=t[0] && v<t[1]); if (i<0) i = 0;
  const pct = alta ? T[i][3] : T[i][2], sig = T[i+1] || null;
  return {i, alta, pct, monto:Math.round(v*pct), montoAlta:Math.round(v*T[i][3]), falta:sig?sig[0]-v:0, pctSig:sig?(alta?sig[3]:sig[2]):null, montoSig:sig?Math.round(sig[0]*(alta?sig[3]:sig[2])):null};
}
const trunc2 = x => Math.floor((+x||0)*100 + 1e-9)/100;
function bonoCorte(fact, sal){
  const f = Math.max(0,+fact||0), s = Math.max(0,+sal||0), prom = s ? trunc2(f/s) : 0, T = BONO.t2;
  let i = T.findIndex(t=>prom>=t[0] && prom<=t[1]); const tope = prom > T[T.length-1][1]; if (tope) i = T.length-1;
  const monto = i>=0 ? T[i][2] : 0; let sig = null; for (let j = i+1; j < T.length; j++) if (T[j][2] > monto){ sig = T[j]; break; }
  return {prom, i, monto, tope, sigDesde:sig?sig[0]:null, sigMonto:sig?sig[2]:null, faltan:sig&&s ? Math.max(0, Math.ceil(sig[0]*s - f - 1e-9)) : null};
}
/* Datos automáticos del mes desde la app */
function bonoAuto(vid, mes){
  const v = vend(vid) || {}, ruta = v.ruta || '', [y,m] = mes.split('-').map(Number), fer = feriados(), hoyK = hoy();
  const peds = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===vid && fechaLocal(p.fecha).slice(0,7)===mes);
  const cls = DB.clientes.filter(c=>c.ruta===ruta && (c.dias||[]).length);
  const compraDia = {}; peds.forEach(p=>{ const f = fechaLocal(p.fecha); (compraDia[f] ||= new Set()).add(p.clienteId); });
  const dias = []; let prog = 0, conC = 0, progMes = 0, habiles = 0, trans = 0; const atMes = {}, atHoy = {}, comp = {};
  for (let d = new Date(y, m-1, 1); d.getMonth()===m-1; d.setDate(d.getDate()+1)){
    const k = fKey(d), ds = d.getDay()||7; if (ds===7 || fer.has(k)) continue;
    habiles++; const L = cls.filter(c=>c.dias.includes(ds)); progMes += L.length; L.forEach(c=>{ atMes[c.id] = (atMes[c.id]||0)+1; });
    if (k > hoyK) continue; trans++;
    const cc = L.filter(c=>compraDia[k]?.has(c.id)).length; prog += L.length; conC += cc;
    L.forEach(c=>{ atHoy[c.id] = (atHoy[c.id]||0)+1; if (compraDia[k]?.has(c.id)) comp[c.id] = (comp[c.id]||0)+1; });
    dias.push({k, ds, prog:L.length, con:cc, fuera:[...(compraDia[k]||[])].filter(id=>!L.some(c=>c.id===id)).length, compSnap:{...comp}, atSnap:{...atHoy}});
  }
  /* 2.77: efectividad como la calcula ICB: cada cliente vale lo mismo (1 ÷ clientes de la ruta) y cada atención con compra suma su parte
     (1 ÷ atenciones del cliente en el mes). Se acumula durante el mes hasta llegar a la meta. */
  const ids = Object.keys(atMes), nC = ids.length;
  const acum = (cp) => nC ? ids.reduce((a,id)=>a+Math.min(cp[id]||0, atMes[id])/atMes[id],0)/nC*100 : 0;
  const esper = (at) => nC ? ids.reduce((a,id)=>a+(at[id]||0)/atMes[id],0)/nC*100 : 0;
  dias.forEach(d=>{ d.acum = acum(d.compSnap); d.metaAcum = esper(d.atSnap)*BONO.meta/100; delete d.compSnap; delete d.atSnap; });
  const efAcum = acum(comp), avance = esper(atHoy), metaHoy = avance*BONO.meta/100;
  /* facturas válidas */
  const cDia = {}; peds.forEach(p=>{ const f = fechaLocal(p.fecha); cDia[p.clienteId+'|'+f] ||= {c:p.clienteId, f}; });
  const porSem = {}; let validas = 0, fuera = 0, tope = 0; const vDia = {};
  Object.values(cDia).sort((a,b)=>a.f.localeCompare(b.f)).forEach(x=>{
    const c = cli(x.c), ds = new Date(x.f+'T12:00:00').getDay()||7;
    if (!c || c.ruta!==ruta || !(c.dias||[]).includes(ds)){ fuera++; return; }
    const ks = x.c+'|'+semKey(x.f); porSem[ks] = (porSem[ks]||0)+1;
    if (porSem[ks] > 2){ tope++; return; }
    validas++; vDia[x.f] = (vDia[x.f]||0)+1;
  });
  dias.forEach(d=>d.val = vDia[d.k]||0);
  const sal = new Set(peds.map(p=>fechaLocal(p.fecha)));
  (DB.jornadas||[]).forEach(j=>{ if (j.vendedorId===vid && fechaLocal(j.inicio).slice(0,7)===mes) sal.add(fechaLocal(j.inicio)); });
  const venta = Math.round(peds.reduce((a,p)=>a+(p.neto!=null ? p.neto : p.total/(1+IVA)),0));
  return {ruta, venta, prog, conC, progMes, nC, efAcum, avance, metaHoy, efProy: prog ? conC/prog*100 : 0, efect: prog ? conC/prog*100 : 0, facturas:validas, fuera, tope, salidas:sal.size, habiles, trans, quedan:habiles-trans, dias};
}
function bonoCalc(vid, mes){
  const A = bonoAuto(vid, mes), aj = (DB.bonoAj||{})[vid+'|'+mes] || {}, val = k => aj[k]!=null && aj[k]!=='' ? +aj[k] : null;
  const modo = aj.modo==='volante' ? 'volante' : 'ruta';
  const r = {A, aj, modo, mes, auto:{}};
  ['venta','efect','facturas','salidas'].forEach(k=>{ const x = val(k); r[k] = x==null ? A[k] : x; r.auto[k] = x==null; });
  r.inventario = val('inventario') || 0;
  if (modo==='volante'){
    const V = aj.vol || {}, n = Math.max(1, +V.rutas||1);
    r.vol = {venta:+V.venta||0, rutas:n, efect:+V.efect||0, facturas:+V.facturas||0, salidas:+V.salidas||r.salidas};
    r.volProm = r.vol.venta/n; r.volCom = r.volProm*BONO.vol;
    r.com = bonoComision(r.volCom, r.vol.efect); r.corte = bonoCorte(r.vol.facturas/n, r.vol.salidas);
  } else { r.com = bonoComision(r.venta, r.efect); r.corte = bonoCorte(r.facturas, r.salidas); }
  r.bruto = r.com.monto + r.corte.monto; r.total = Math.max(0, r.bruto - r.inventario); r.saldoInv = Math.max(0, r.inventario - r.bruto);
  /* meta de efectividad: ventas programadas que faltan para cerrar el mes en 70% */
  const need = Math.ceil(A.progMes*BONO.meta/100); r.faltanEf = Math.max(0, need - A.conC); r.progRest = A.progMes - A.prog;
  /* semana corrida (estimación): comisión ÷ días trabajados × (domingos + festivos) */
  const [y,m] = mes.split('-').map(Number), fer = feriados(); let dom = 0, fes = 0;
  for (let d = new Date(y,m-1,1); d.getMonth()===m-1; d.setDate(d.getDate()+1)){ if (d.getDay()===0) dom++; else if (fer.has(fKey(d))) fes++; }
  r.sc = {dom, fes, trab:A.habiles, monto: A.habiles ? Math.round(r.com.monto/A.habiles*(dom+fes)) : 0};
  return r;
}
const mesTxt = mes => { const [y,m] = mes.split('-').map(Number); const t = new Date(y,m-1,1).toLocaleDateString('es-CL',{month:'long',year:'numeric'}); return t.charAt(0).toUpperCase()+t.slice(1); };
let bonoMes = '', bonoVid = null, bonoVer = {};
const bonoVidAct = () => esAdmin() ? (bonoVid && vend(bonoVid) ? bonoVid : (dashVend!=='todos' && vend(dashVend) ? dashVend : DB.actual)) : DB.actual;
/* Tarjeta para Inicio y Dashboard: efectividad y corte de factura del mes */
function cardBono(vid, opt={}){
  const v = vend(vid); if (!v || !v.ruta) return '';
  const r = bonoCalc(vid, mesClave(new Date())), A = r.A, ef = r.auto.efect ? A.efAcum : r.efect, okEf = ef >= A.metaHoy - 0.05, proy = r.auto.efect ? A.efProy : r.efect;
  const efW = Math.min(100, ef), cp = r.corte, maxP = 23;
  return `<section class="card bono-c${opt.wide?' dg-wide':''}" aria-labelledby="bono-h-${esc(vid)}">
    <div class="row between"><h2 id="bono-h-${esc(vid)}">Efectividad y corte · ${esc(mesTxt(r.mes).split(' ')[0])}${opt.nombre?` <span class="muted small">· ${esc(v.nombre)} (${esc(v.ruta)})</span>`:''}</h2>
    <a class="bono-ir" href="#bono" data-a="bono-ver" data-id="${esc(vid)}" aria-label="Ver detalle del bono">${ico('bono',18)}<span>Mi bono</span></a></div>
    <div class="bono-g">
      <div class="bono-t ${okEf?'ok':'bajo'}"><small>Efectividad acumulada · como ICB${r.auto.efect?'':' · dato oficial'}</small><b class="tnum">${numTxt(ef,1)}%</b>
        <div class="bono-bar" role="img" aria-label="Efectividad acumulada ${numTxt(ef,1)}%, a la fecha deberías llevar ${numTxt(A.metaHoy,1)}%, meta del mes ${BONO.meta}%"><i style="width:${efW}%"></i><u style="left:${Math.min(100,A.metaHoy)}%" title="Meta a la fecha"></u><u class="fin" style="left:${BONO.meta}%" title="Meta del mes"></u></div>
        <span>${okEf?'✓ Al día':'Atrasado'}: a la fecha deberías llevar <b>${numTxt(A.metaHoy,1)}%</b> para cerrar en ${BONO.meta}%.</span>
        <span>Ritmo: ${A.conC} de ${A.prog} visitas programadas con compra (${numTxt(proy,1)}%). Si sigues así, cierras el mes cerca de <b>${numTxt(proy,1)}%</b>.</span>
        <span class="bono-tip">${okEf?(r.faltanEf?`Para cerrar sobre ${BONO.meta}%: ${plural(r.faltanEf,'venta')} a clientes programados en las ${r.progRest} visitas que quedan.`:`Vas sobre la meta. Mantén ${BONO.meta}% hasta fin de mes.`):(r.faltanEf<=r.progRest?`Te faltan ${plural(r.faltanEf,'venta')} a clientes programados (quedan ${r.progRest} visitas) para llegar a ${BONO.meta}%.`:`Este mes ya no alcanza el ${BONO.meta}% con las visitas que quedan.`)}</span></div>
      <div class="bono-t ${cp.monto?'ok':'bajo'}"><small>Corte de factura promedio${r.auto.facturas&&r.auto.salidas?'':' · dato oficial'}</small><b class="tnum">${numTxt(cp.prom,2)}</b>
        <div class="bono-bar" role="img" aria-label="Promedio ${numTxt(cp.prom,2)} por salida"><i style="width:${Math.min(100,cp.prom/maxP*100)}%"></i><u style="left:${4/maxP*100}%"></u></div>
        <span>${r.facturas} facturas válidas ÷ ${r.salidas} salidas · bono ${clp(cp.monto)}</span>
        <span class="bono-tip">${cp.faltan!=null&&cp.sigMonto?`Con ${plural(cp.faltan,'factura válida','facturas válidas')} más (promedio ${numTxt(cp.sigDesde,2)}) sube a ${clp(cp.sigMonto)}.`:cp.monto?'Tramo máximo de la tabla.':'Aún sin salidas este mes.'}</span></div>
      ${r.modo!=='volante'?(()=>{ const cm = r.com, quedan = Math.max(0, A.quedan||0), proy = A.trans ? Math.round(r.venta/A.trans*A.habiles) : 0, falta = cm.falta>0 ? cm.falta : 0, porDia = quedan && falta ? Math.ceil(falta/quedan) : 0, cur = BONO.t1[cm.i] || BONO.t1[0], ancho = cur[1]===Infinity ? 100 : Math.max(0, Math.min(100, (r.venta-cur[0])/(cur[1]-cur[0])*100));
        return `<div class="bono-t ${cm.monto?'ok':'bajo'}"><small>Venta neta del mes${r.auto.venta?'':' · dato oficial'}</small><b class="tnum">${clp(r.venta)}</b>
        <div class="bono-bar" role="img" aria-label="Avance dentro del tramo de venta"><i style="width:${ancho}%"></i></div>
        <span>Comisión ${bPct(cm.pct)} = ${clp(cm.monto)}${!cm.alta&&cm.montoAlta>cm.monto?' · con '+BONO.meta+'% de efectividad: '+clp(cm.montoAlta):''}</span>
        <span class="bono-tip">${falta?`Te faltan ${clp(falta)} para el tramo siguiente (${bPct(cm.pctSig)})${quedan?': '+clp(porDia)+' neto por día en '+plural(quedan,'día hábil','días hábiles')+'.':'.'}`:'Estás en el tramo más alto de venta.'}${proy?' Al ritmo actual cierras el mes en '+clp(proy)+'.':''}</span></div>`; })():''}
    </div>
    <a class="bono-tot" href="#bono" data-a="bono-ver" data-id="${esc(vid)}"><span>Bono estimado del mes${r.modo==='volante'?' (volante)':''}</span><b class="tnum">${clp(r.total)}</b><span class="chev" aria-hidden="true">›</span></a>
  </section>`;
}
/* Resumen por ruta para el administrador (Dashboard · Todas las rutas) */
function cardBonoRutas(){
  const vs = DB.vendedores.filter(v=>v.activo!==false && v.ruta); if (!vs.length) return '';
  const filas = vs.map(v=>({v, r:bonoCalc(v.id, mesClave(new Date()))}));
  return `<section class="card dg-wide bono-c"><details class="ocultable" data-k="bono-rutas" ${seccionAbierta('bono-rutas')?'open':''}><summary class="row between"><h2>Efectividad y corte por ruta · ${esc(mesTxt(mesClave(new Date())).split(' ')[0])}</h2><span class="oc-t"><span class="xs muted">Meta ${BONO.meta}%</span><span class="oc-b" aria-hidden="true"></span></span></summary>
    <div class="table-wrap"><table class="bono-tbl"><thead><tr><th>Ruta</th><th class="r">Efectividad (ICB)</th><th class="r">Corte</th><th class="r">Bono est.</th></tr></thead><tbody>
    ${filas.map(({v,r})=>`<tr><td><a href="#bono" data-a="bono-ver" data-id="${esc(v.id)}"><b>${esc(v.ruta)}</b> <span class="muted xs">${esc(v.nombre)}</span></a></td><td class="r tnum"><span class="pill ${(r.auto.efect?r.A.efAcum>=r.A.metaHoy-0.05:r.efect>=BONO.meta)?'ok':'warn'}" title="Acumulado como ICB · ritmo ${numTxt(r.A.efProy,1)}%">${numTxt(r.auto.efect?r.A.efAcum:r.efect,1)}%</span></td><td class="r tnum">${numTxt(r.corte.prom,2)}<div class="xs muted">${clp(r.corte.monto)}</div></td><td class="r tnum"><b>${clp(r.total)}</b></td></tr>`).join('')}
    </tbody></table></div></details></section>`;
}
/* Secciones que se pueden ocultar: el estado queda guardado en este teléfono */
function seccionAbierta(k, def=true){ try { const v = JSON.parse(localStorage.getItem('rumbo_ocultos')||'{}')[k]; return v===undefined ? def : v===0; } catch(_){ return def; } }
/* Se guarda solo cuando la persona toca el título (el evento 'toggle' también salta al redibujar y pisaba su elección) */
document.addEventListener('click', e=>{ const sm = e.target.closest && e.target.closest('details.ocultable[data-k] > summary'); if (!sm) return; const d = sm.parentElement;
  try { const o = JSON.parse(localStorage.getItem('rumbo_ocultos')||'{}'); o[d.dataset.k] = d.open ? 1 : 0; localStorage.setItem('rumbo_ocultos', JSON.stringify(o)); } catch(_){} }, true);
/* Ventana de detalle: Mi bono del mes */
function vBono(){
  if (!bonoMes) bonoMes = mesClave(new Date());
  const vid = bonoVidAct(), v = vend(vid);
  if (!v) return sinVendedor();
  const r = bonoCalc(vid, bonoMes), A = r.A, aj = r.aj, adm = esAdmin();
  const meses = [0,1,2].map(i=>{ const d = new Date(); d.setDate(1); d.setMonth(d.getMonth()-i); return mesClave(d); });
  const campo = (k, t, val, auto, pre='', dec=0, nota='') => `<label class="field bono-f${auto?'':' of'}"><span>${t}${auto?'':' <span class="pill warn">dato oficial</span>'}</span><span class="row" style="gap:6px;flex-wrap:nowrap"><input class="input num" inputmode="decimal" data-bono="${k}" value="${pre}${numTxt(val,dec)}" aria-label="${esc(t)}">${auto?'':`<button class="btn sm ghost" type="button" data-a="bono-auto" data-k="${k}" title="Volver al dato automático" aria-label="Volver al dato automático">↺</button>`}</span>${nota?`<span class="xs muted">${nota}</span>`:''}</label>`;
  const res = (t, val, strong) => `<div class="total-line"><span>${t}</span>${strong?`<b class="num">${val}</b>`:`<span class="num">${val}</span>`}</div>`;
  const T1 = `<div class="table-wrap"><table class="bono-tbl"><thead><tr><th>Venta neta del mes</th><th class="r">Bajo ${BONO.meta}%</th><th class="r">${BONO.meta}% o más</th></tr></thead><tbody>${BONO.t1.map((t,i)=>`<tr class="${i===r.com.i?'act':''}"><td>${t[1]===Infinity?'Desde '+clp(t[0]):clp(t[0])+' a '+clp(t[1]-1)}</td><td class="r tnum">${bPct(t[2])}</td><td class="r tnum">${bPct(t[3])}</td></tr>`).join('')}</tbody></table></div>`;
  const T2 = `<div class="table-wrap"><table class="bono-tbl"><thead><tr><th>Promedio de facturas</th><th class="r">Bono</th></tr></thead><tbody>${BONO.t2.map((t,i)=>`<tr class="${i===r.corte.i?'act':''}"><td>${numTxt(t[0],2)} a ${numTxt(t[1],2)}</td><td class="r tnum">${clp(t[2])}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="row between"><div><p class="eyebrow">${esc(v.nombre)} · Ruta ${esc(v.ruta||'—')}</p><h1>Mi bono del mes</h1><p class="muted small">Bono de Gestión Comercial según el anexo de contrato (vigente desde 01-05-2026).</p></div><a class="btn sm" href="#inicio">← Volver</a></div>
  <div class="row bono-fil">
    ${adm?`<select class="input" id="bono-vend" aria-label="Vendedor">${DB.vendedores.filter(x=>x.activo!==false && x.ruta).map(x=>`<option value="${esc(x.id)}" ${x.id===vid?'selected':''}>${esc(x.nombre)} · ${esc(x.ruta)}</option>`).join('')}</select>`:''}
    <div class="seg" role="group" aria-label="Mes">${meses.map(m=>`<button type="button" data-a="bono-mes" data-k="${m}" aria-pressed="${m===bonoMes}">${esc(mesTxt(m).split(' ')[0])}</button>`).join('')}</div>
    <div class="seg" role="group" aria-label="Tipo de gestor"><button type="button" data-a="bono-modo" data-k="ruta" aria-pressed="${r.modo==='ruta'}">Con ruta</button><button type="button" data-a="bono-modo" data-k="volante" aria-pressed="${r.modo==='volante'}">Volante</button></div>
  </div>
  <section class="band bono-hero"><small>Bono estimado · ${esc(mesTxt(r.mes))}</small><b class="tnum">${clp(r.total)}</b>
    <span>Comisión ${clp(r.com.monto)} + corte ${clp(r.corte.monto)}${r.inventario?' − inventario '+clp(r.inventario):''}${r.saldoInv?' · saldo de inventario para el mes siguiente: '+clp(r.saldoInv):''}</span>
    <span class="xs" style="opacity:.8">Días hábiles: ${A.trans} de ${A.habiles} transcurridos · semana corrida estimada aparte: ${clp(r.sc.monto)}</span></section>
  ${r.modo==='ruta'?`<section class="card"><div class="row between"><h2>1 · Comisión por efectividad</h2><span class="xs muted">Tabla N°1</span></div>
    <div class="bono-2">${campo('venta','Venta neta del mes',r.venta,r.auto.venta,'$',0,'Sin IVA. Automático: ventas de la app.')}${campo('efect','Efectividad para el bono (%)',r.efect,r.auto.efect,'',2,`Acumulado como ICB hoy: ${numTxt(A.efAcum,1)}% (meta a la fecha ${numTxt(A.metaHoy,1)}%). Para estimar el cierre se usa el ritmo: ${A.conC} de ${A.prog} visitas con compra. Si tienes el % oficial de cierre de mes, escríbelo aquí.`)}</div>
    ${res(`${clp(r.venta)} × <b>${bPct(r.com.pct)}</b> (${r.com.alta?BONO.meta+'% o más':'bajo '+BONO.meta+'%'})`, clp(r.com.monto), true)}
    ${!r.com.alta && r.com.montoAlta>r.com.monto?`<p class="notice info">Con <b>${BONO.meta}% de efectividad</b> la comisión sería <b>${clp(r.com.montoAlta)}</b> (+${clp(r.com.montoAlta-r.com.monto)}).</p>`:''}
    ${r.com.falta?`<p class="small muted">Te faltan <b>${clp(r.com.falta)}</b> de venta neta para el siguiente tramo (${bPct(r.com.pctSig)} → ${clp(r.com.montoSig)}).</p>`:''}
  </section>
  <section class="card"><div class="row between"><h2>2 · Corte de factura promedio</h2><span class="xs muted">Tabla N°2</span></div>
    <div class="bono-2">${campo('facturas','Facturas válidas del mes',r.facturas,r.auto.facturas,'',0,'Ruta programada · 1 por cliente al día y 2 a la semana')}${campo('salidas','Salidas del mes',r.salidas,r.auto.salidas,'',0,'Días con jornada abierta o con venta')}</div>
    <p class="xs muted">No cuentan: <b>${A.fuera}</b> fuera de ruta o de día · <b>${A.tope}</b> sobre el tope de 2 por semana.</p>
    ${res(`${r.facturas} ÷ ${r.salidas} = <b>${numTxt(r.corte.prom,2)}</b> por salida`, clp(r.corte.monto), true)}
    ${r.corte.faltan!=null&&r.corte.sigMonto?`<p class="small muted">Con <b>${plural(r.corte.faltan,'factura válida','facturas válidas')}</b> más (promedio ${numTxt(r.corte.sigDesde,2)}) el bono sube a <b>${clp(r.corte.sigMonto)}</b>.</p>`:''}
    ${r.corte.tope?'<p class="xs muted">El promedio supera la tabla (22,99): se paga el último tramo.</p>':''}
  </section>`:`<section class="card"><div class="row between"><h2>Gestor volante</h2><span class="xs muted">Punto 5 del anexo</span></div>
    <div class="bono-2">${[['venta','Venta neta de la sucursal',r.vol.venta,'$',0],['rutas','N° de rutas de la sucursal',r.vol.rutas,'',0],['efect','Efectividad de la sucursal (%)',r.vol.efect,'',2],['facturas','Facturas de la sucursal',r.vol.facturas,'',0],['salidas','Salidas del mes',r.vol.salidas,'',0]].map(([k,t,val,pre,dec])=>`<label class="field"><span>${t}</span><input class="input num" inputmode="decimal" data-bonovol="${k}" value="${pre}${numTxt(val,dec)}"></label>`).join('')}</div>
    ${res(`Promedio zona ${clp(r.volProm)} × 0,8 = ${clp(r.volCom)} × <b>${bPct(r.com.pct)}</b>`, clp(r.com.monto), true)}
    ${res(`(${numTxt(r.vol.facturas)} ÷ ${r.vol.rutas}) ÷ ${r.vol.salidas} = <b>${numTxt(r.corte.prom,2)}</b>`, clp(r.corte.monto), true)}</section>`}
  <section class="card"><h2>Control de inventario</h2><div class="bono-2">${campo('inventario','Diferencias de inventario a descontar',r.inventario,true,'$',0,'Según comprobante de auditoría')}</div></section>
  <section class="card"><div class="row between"><h2>Semana corrida</h2><span class="xs muted">Estimación</span></div>
    ${res(`${clp(r.com.monto)} ÷ ${r.sc.trab} días hábiles × ${r.sc.dom+r.sc.fes} (${r.sc.dom} domingos${r.sc.fes?' + '+r.sc.fes+' festivos':''})`, clp(r.sc.monto), true)}
    <p class="xs muted">La calcula y paga la empresa junto al sueldo. Aquí se estima solo sobre la comisión por venta.</p></section>
  <details class="card" ${bonoVer.tablas?'open':''} data-bono-det="tablas"><summary><b>Tablas del anexo</b></summary><h3 class="small">Tabla N°1 · % sobre la venta neta</h3>${T1}<h3 class="small" style="margin-top:12px">Tabla N°2 · Corte de factura promedio</h3>${T2}</details>
  ${r.modo==='ruta'?`<details class="card" ${bonoVer.dias?'open':''} data-bono-det="dias"><summary><b>Avance día a día</b> <span class="xs muted">· efectividad acumulada como ICB</span></summary><p class="xs muted" style="margin:8px 0">«Acumulado» es lo que debería mostrar el informe de ICB ese día. «Meta» es lo que deberías llevar para cerrar el mes en ${BONO.meta}%.</p><div class="table-wrap"><table class="bono-tbl"><thead><tr><th>Día</th><th class="r">Programados</th><th class="r">Con compra</th><th class="r">Del día</th><th class="r">Acumulado</th><th class="r">Meta</th><th class="r">Válidas</th><th class="r">Fuera de ruta</th></tr></thead><tbody>${A.dias.length?A.dias.map(d=>`<tr><td>${DIAS_C[d.ds]} ${d.k.slice(8)}</td><td class="r tnum">${d.prog}</td><td class="r tnum">${d.con}</td><td class="r tnum">${d.prog?numTxt(d.con/d.prog*100,0)+'%':'—'}</td><td class="r tnum ${d.acum>=d.metaAcum-0.05?'ok-t':'bad-t'}"><b>${numTxt(d.acum,1)}%</b></td><td class="r tnum muted">${numTxt(d.metaAcum,1)}%</td><td class="r tnum">${d.val}</td><td class="r tnum">${d.fuera}</td></tr>`).join(''):'<tr><td colspan="8">Sin días hábiles transcurridos.</td></tr>'}</tbody></table></div></details>`:''}
  ${adm?`<details class="card" data-bono-det="fer" ${bonoVer.fer?'open':''}><summary><b>Feriados</b> <span class="xs muted">(restan días hábiles)</span></summary><p class="xs muted">Incluidos: feriados nacionales de Chile 2026 y 2027. Agrega otros (por ejemplo, elecciones o feriado regional) en formato dd-mm-aaaa, separados por coma.</p><div class="row"><input class="input" id="bono-fer" value="${esc((DB.feriadosExtra||[]).map(fechaDMA).join(', '))}" placeholder="18-12-2026"><button class="btn sm" type="button" data-a="bono-fer">Guardar</button></div></details>`:''}
  <p class="xs muted">Estimación con los datos de la app. Si tienes el dato oficial de SAP, escríbelo en la casilla (queda marcado; ↺ vuelve al automático). El monto oficial lo calcula la empresa.</p>`;
}

/* ===== 2.35: Inicio con comparaciones y estado de los datos ===== */
function estadoDatos(){
  const pend = (DB.colaCorreo||[]).length + (DB.ck?.cola?.length||0);
  const on = navigator.onLine !== false;
  const h = ultGuardado ? hora(ultGuardado.toISOString()) : '';
  if (pend) return `<span class="sync warn">● Guardado en el teléfono · ${plural(pend,'envío pendiente','envíos pendientes')}${on?'':' (sin conexión)'}</span>`;
  const nb = nubeEstadoCorto(); return `<span class="sync">● Todo guardado en el teléfono${h?' · '+h:''}${on?'':' · sin conexión'}${nb?' · ☁️ '+esc(nb.replace(/^En la nube /,'')):''}</span>`;
}
function deltaTxt(hoyV, antV, etq){
  if (!antV) return `<span class="kd neu">Sin ventas el ${etq} a esta hora</span>`;
  const d = Math.round((hoyV/antV-1)*100);
  return d===0 ? `<span class="kd neu">= igual que el ${etq}</span>` : `<span class="kd ${d>0?'up':'dn'}">${d>0?'↑':'↓'} ${Math.abs(d)}% vs ${etq}</span>`;
}
/* ===== 2.81: Inicio rediseñado: anillos de avance del día, franja del mes y siguiente visita destacada ===== */
function anillo(pct, col, centro, sub, label, aria){
  const r = 34, C = 2*Math.PI*r, p = Math.max(0, Math.min(100, pct||0));
  return `<div class="an" role="img" aria-label="${esc(aria)}"><svg viewBox="0 0 84 84" width="84" height="84"><circle cx="42" cy="42" r="${r}" fill="none" stroke="var(--an-bg)" stroke-width="9"/>
    <circle cx="42" cy="42" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C*p/100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 42 42)" class="an-arco"/></svg>
    <div class="an-c"><b class="tnum">${centro}</b>${sub?`<span>${sub}</span>`:''}</div><small>${label}</small></div>`;
}
function heroAnillos(u, mios, ventaYo, delDia, vis, visitados, porCobrar){
  const compras = delDia.filter(c=>vis[c.id] && vis[c.id].estado==='venta').length, n = delDia.length;
  const ef = n ? compras/n*100 : 0, okEf = ef >= BONO.meta;
  const metaD = u.meta || 0, pv = metaD ? ventaYo/metaD*100 : 0;
  const A = u.ruta ? bonoAuto(DB.actual, mesClave(new Date())) : null;
  const venc = DB.pedidos.filter(p=>vigente(p) && !p.pagado && venceDe(p) < new Date().setHours(0,0,0,0) && (esAdmin() || p.vendedorId===DB.actual)).reduce((a,p)=>a+saldoPed(p),0);
  const tHoy = mios.length ? Math.round(ventaYo/mios.length) : 0;
  const barra = (t, pc, marca, col, txt) => `<div class="mes-f"><div class="row between xs"><span>${t}</span><b class="tnum">${txt}</b></div><div class="mes-b"><i style="width:${Math.min(100,Math.max(0,pc)).toFixed(1)}%;background:${col}"></i>${marca!=null?`<u style="left:${Math.min(100,marca).toFixed(1)}%"></u>`:''}</div></div>`;
  return `<div class="ans">
      ${anillo(n?visitados/n*100:0, 'var(--c1)', `${visitados}<em>/${n}</em>`, '', 'Visitas', `${visitados} de ${n} clientes visitados`)}
      ${anillo(ef/BONO.meta*100, okEf?'var(--c3)':'var(--c4)', Math.round(ef)+'%', compras+' compras', 'Efectividad', `Efectividad del día ${Math.round(ef)} por ciento, meta ${BONO.meta}`)}
      ${anillo(pv, pv>=100?'var(--c3)':'var(--c2)', clpK(ventaYo), metaD?Math.round(pv)+'% meta':'', 'Venta hoy', `Venta de hoy ${clp(ventaYo)}`+(metaD?`, ${Math.round(pv)} por ciento de la meta del día`:''))}
    </div>
    <div class="mes-st">
      ${A && A.nC ? barra('Efectividad ICB', A.efAcum/BONO.meta*100, A.metaHoy/BONO.meta*100, A.efAcum>=A.metaHoy-0.05?'var(--c3)':'var(--c4)', numTxt(A.efAcum,1)+'% · '+(A.efAcum>=A.metaHoy-0.05?'al día':'meta '+numTxt(A.metaHoy,1)+'%')) : ''}
      <div class="row xs muted" style="gap:14px;flex-wrap:wrap"><span>Ticket promedio <b class="tnum">${tHoy?clp(tHoy):'—'}</b></span><span>Por cobrar <b class="tnum">${clp(porCobrar)}</b>${venc?` · <b class="bad-t">${clp(venc)} vencido</b>`:''}</span><a href="#panel">Ver avance →</a></div>
    </div>`;
}
function cardSiguiente(delDia, vis){
  const pend = delDia.filter(c=>!vis[c.id] && !(typeof fueraDeDia==='function' && fueraDeDia(c)));
  const c = (cliSig && pend.find(x=>x.id===cliSig)) || pend[0];
  if (!delDia.length) return '';
  if (!c) return `<section class="sig-card done"><div><small>Ruta de hoy</small><b>¡Todas las visitas hechas! ✓</b><span class="small">Revisa el cierre de jornada cuando termines.</span></div><a class="btn" href="#cierre">Cierre de jornada</a></section>`;
  const di = deudaInfo(c.id), pos = delDia.filter(x=>vis[x.id]).length + 1;
  const ult = DB.pedidos.filter(p=>vigente(p) && p.clienteId===c.id).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0];
  const hace = ult ? Math.round((Date.now()-new Date(ult.fecha).getTime())/DIA_MS) : null;
  return `<section class="sig-card" aria-label="Siguiente visita"><div class="sig-n">${pos}</div><div class="sig-b">
      <small>Siguiente visita · ${pos} de ${delDia.length}</small><b>${esc(c.nombre)}</b>
      <span class="small muted">${esc([c.dir,c.comuna].filter(Boolean).join(', ')||'Sin dirección')}</span>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${encTagHtml(c.id)}${di?`<span class="tag ${di.nVenc?'venc':'debe'}">${di.nVenc?'Vencida':'Debe'} ${clp(di.total)}</span>`:''}${ult?`<span class="tag">Último pedido ${clp(ult.total)} · ${hace===0?'hoy':hace===1?'ayer':'hace '+hace+' días'}</span>`:'<span class="tag">Sin compras aún</span>'}</div>
      <div class="row sig-acc">${encBotonCli(c.id) || '<button class="btn primary" type="button" data-a="vender" data-id="'+esc(c.id)+'">Tomar pedido</button>'}
        ${c.geo?`<a class="btn" href="https://waze.com/ul?ll=${c.geo.lat},${c.geo.lng}&navigate=yes" target="_blank" rel="noopener">Waze</a>`:''}
        <a class="btn ghost" href="#clientes">Ver ruta</a></div></div></section>`;
}

function heroKpis(u, mios, ventaYo, delDia, vis, visitados, porCobrar){
  const ref = new Date(); ref.setDate(ref.getDate()-7); const fRef = fechaLocal(ref.toISOString()); const lim = ref.getTime();
  const pas = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===DB.actual && fechaLocal(p.fecha)===fRef && new Date(p.fecha).getTime()<=lim);
  const vPas = pas.reduce((a,p)=>a+p.total,0), tHoy = mios.length ? Math.round(ventaYo/mios.length) : 0, tPas = pas.length ? Math.round(vPas/pas.length) : 0;
  const etq = DIAS[hoyDia()].toLowerCase()+' pasado';
  const sig = delDia.find(c=>!vis[c.id]);
  const venc = DB.pedidos.filter(p=>vigente(p) && !p.pagado && venceDe(p) < new Date().setHours(0,0,0,0)).reduce((a,p)=>a+saldoPed(p),0);
  const nDeu = new Set(DB.pedidos.filter(p=>vigente(p) && !p.pagado && saldoPed(p)>0).map(p=>p.clienteId)).size;
  const M = mesVendedor(DB.actual), esp = M.tot ? Math.round(M.trans/M.tot*100) : 0;
  const meta = u.meta ? Math.min(100, Math.round(ventaYo/u.meta*100)) : 0;
  return `<div class="hk">
    <div class="hk-t"><small>Visitas</small><b>${visitados}/${delDia.length}</b>${sig?`<span class="kd up">Sigue: ${esc(sig.nombre)}</span>`:delDia.length?'<span class="kd up">Todas hechas ✓</span>':'<span class="kd neu">Sin clientes hoy</span>'}</div>
    <div class="hk-t"><small>Vendido hoy</small><b>${clp(ventaYo)}</b>${deltaTxt(ventaYo, vPas, etq)}${u.meta?`<span class="kd neu">${meta}% de la meta del día</span>`:''}</div>
    <div class="hk-t"><small>Ticket promedio</small><b>${tHoy?clp(tHoy):'—'}</b>${tHoy?deltaTxt(tHoy, tPas, etq):'<span class="kd neu">Aún sin pedidos</span>'}</div>
    <div class="hk-t"><small>Por cobrar</small><b>${clp(porCobrar)}</b><span class="kd ${venc?'dn':'neu'}">${venc?clp(venc)+' vencido':nDeu?plural(nDeu,'cliente'):'Nada pendiente'}</span></div>
  </div>
  ${M.metaMes?`<button type="button" class="hk-meta" data-a="ir-mes"><div class="row between"><b>Meta de ${esc(M.mes)}</b><span class="tnum">${clp(M.venta)} de ${clp(M.metaMes)}</span></div>
    <div class="hk-bar" role="img" aria-label="${M.pc}% de la meta; a la fecha deberías ir en ${esp}%"><i style="width:${Math.min(100,M.pc)}%" class="${M.pc>=esp?'ok':'bajo'}"></i><u style="left:${esp}%"></u></div>
    <span class="kd neu">${M.pc}% · a la fecha deberías ir en ${esp}% (línea blanca)</span></button>`:''}`;
}
const CHEV = '<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const plegAbierto = k => { try { return localStorage.getItem(KEY+'_pl_'+k)==='1'; } catch(_){ return false; } };
const plegable = (k, titulo, resumen, html) => html ? `<details class="pleg" data-pl="${k}" ${plegAbierto(k)?'open':''}><summary><span><b>${titulo}</b><span class="small muted">${resumen}</span></span>${CHEV}</summary>${html}</details>` : '';
document.addEventListener('toggle', e=>{ const d = e.target; if (d && d.dataset && d.dataset.pl){ try { localStorage.setItem(KEY+'_pl_'+d.dataset.pl, d.open?'1':'0'); } catch(_){} } }, true);
/* Pendientes de Mi día: primero lo urgente; los avisos informativos van plegados */
function listaTareas(tareas){
  if (!tareas.length) return '';
  const fila = t=>`<div class="tarea ${t[0]}"><span>${esc(t[1])}</span><a href="${t[2]}" ${t[4]?`data-a="${t[4]}"`:''}>${esc(t[3])} →</a></div>`;
  const urg = tareas.filter(t=>!t[0]), inf = tareas.filter(t=>t[0]);
  return `<section class="in-tareas" aria-labelledby="in-pend"><h2 id="in-pend">${urg.length?'Requiere atención':'Pendientes'} <span class="in-n">${urg.length||inf.length}</span></h2>${urg.map(fila).join('')}
    ${inf.length?(urg.length?`<details class="in-info" data-pl="avisos" ${plegAbierto('avisos')?'open':''}><summary>${plural(inf.length,'aviso informativo','avisos informativos')} ›</summary>${inf.map(fila).join('')}</details>`:inf.map(fila).join('')):''}</section>`;
}
function vInicio(){
  const u = yo();
  const ph = DB.pedidos.filter(p=>vigente(p) && !p.anterior && fechaLocal(p.fecha)===hoy());
  const mios = ph.filter(p=>p.vendedorId===DB.actual);
  const ventaYo = mios.reduce((a,p)=>a+p.total,0);
  const meta = u?.meta || 0; const pc = meta ? Math.min(100, Math.round(ventaYo/meta*100)) : 0;
  const delDia = u ? clientesHoy(u.ruta) : [];
  const vis = visitasHoy();
  const visitados = delDia.filter(c=>vis[c.id]).length;
  const porCobrar = DB.pedidos.filter(p=>vigente(p) && !p.pagado).reduce((a,p)=>a+saldoPed(p),0);
  const hh = new Date().getHours();
  const saludo = hh<12?'Buenos días':hh<20?'Buenas tardes':'Buenas noches';
  const fecha0 = new Date().toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'}); const fecha = fecha0.charAt(0).toUpperCase()+fecha0.slice(1);
  const ja = jornadaAbierta();

  const tareas = [];
  const ckFalta = u && u.ruta && ckObligatorio() && !checklistSemana();
  const ckPrueba = u && u.ruta && !ckObligatorio() && !checklistSemana();
  if (u && !ja && !ckFalta) tareas.push(['', 'No has abierto la jornada de hoy.', '#jornada', 'Abrir jornada']);
  { const na = u ? (DB.traspasos||[]).filter(t=>t.estado==='porautorizar' && (esAdmin() || t.origenId===DB.actual)) : []; if (na.length) tareas.unshift(['', esAdmin() ? plural(na.length,'traspaso espera','traspasos esperan')+' tu autorización ('+clp(na.reduce((a,t)=>a+trTot(t).total,0))+').' : plural(na.length,'traspaso tuyo espera','traspasos tuyos esperan')+' autorización del administrador.', '#traspasos', esAdmin()?'Autorizar':'Ver']); }
  const enCam = u ? abastEnTransito(DB.actual) : []; if (enCam.length) tareas.unshift(['info', plural(enCam.length,'pedido')+' a la central en tránsito para entrega. Confirma la recepción cuando llegue para poder venderlo.', '#stock', 'Ver']);
  { const vp = u ? resumenPerdidas(perdidasDe(DB.actual, desdeDias(7)).filter(x=>!x.alAbast)) : []; if (vp.length) tareas.push(['info', 'Venta perdida esta semana: '+clp(vp.reduce((a,r)=>a+r.monto,0))+' en '+plural(vp.length,'producto')+' sin stock. Súmala a tu pedido a la central.', '#abastecimiento', 'Ver']); }
  { const pf = u ? DB.pedidos.filter(x=>pendFact(x) && (esAdmin() || x.vendedorId===DB.actual)) : []; const urg = pf.filter(pendMesAnt);
    if (pf.length) tareas.unshift([urg.length?'':'info', plural(pf.length,'venta pendiente','ventas pendientes')+' de facturar ('+clp(pf.reduce((a,x)=>a+x.total,0))+')'+(urg.length?'; '+plural(urg.length,'es','son')+' del mes pasado.':'.'), '#documentos', 'Ver', 'doc-tipo" data-v="pendiente']); }
  { const sc = u ? porConfirmar() : []; if (sc.length) tareas.unshift(['', plural(sc.length,'pedido')+' de WhatsApp sin confirmar al cliente. Avísale qué va, qué llega otro día y qué no hay.', '#documentos', 'Ver', 'doc-conf" data-v="1']); }
  { const lg = u ? llegoGrupos() : []; if (lg.length) tareas.unshift(['info', '📣 Llegó lo que '+plural(lg.length,'cliente pidió','clientes pidieron')+' y no tenías ('+clp(lg.reduce((a,g)=>a+g.monto,0))+'). Avísales y recupera la venta.', '#perdidas', 'Avisar']); }
  const pe = u ? DB.pedidos.filter(x=>pendEntrega(x) && (esAdmin() || x.vendedorId===DB.actual)) : []; if (pe.length) tareas.unshift(['', plural(pe.length,'pedido')+' pendiente'+(pe.length>1?'s':'')+' de entrega a clientes.', '#reparto', 'Armar reparto']);
  { const dr = diasSinRespaldo(); if (u && DB.pedidos.length && (dr===null || dr>=3)) tareas.push(['', dr===null ? 'Aún no has hecho un respaldo de tus datos. Si pierdes el teléfono, pierdes pedidos y clientes.' : 'Tu último respaldo fue hace '+plural(dr,'día')+'.', '#perfil', 'Respaldar']); }
  { const tc = u ? tareaCatalogo() : null; if (tc) tareas.push(tc); }
  { const to = u ? tareaOfertas() : null; if (to) tareas.push(to); }
  { const tm = tareaMantencion(); if (tm) tareas.push(tm); }
  { const te = u ? tareaEncargos() : null; if (te) tareas.unshift(te); if (u) encAvisoDia(); }
  if (u && trPend().length) tareas.unshift(['', plural(trPend().length,'traspaso')+' de stock por recibir.', '#traspasos', 'Recibir']);
  const cps = u ? cuponesPend(DB.actual) : []; if (cps.length) tareas.unshift(['', plural(cps.length,'cupón Unired','cupones Unired')+' por pagar ('+clp(cps.reduce((a,c)=>a+c.monto,0))+'). Muéstralo en caja y registra el comprobante.', '#caja', 'Ver']);
  { const dx = esAdmin() ? dcSospechosos() : []; if (dx.length) tareas.unshift(['', plural(dx.length,'producto','productos')+' en display x1 aunque el nombre dice cuántas unidades trae'+(dx.length<=2?' ('+dx.map(p=>p.desc).join(', ')+')':'')+'. La factura no muestra el precio unitario.', '#productos', 'Corregir', 'dc-abrir']); }
  if (esAdmin() && !sesionUser()?.recHash) tareas.push(['info', 'Genera tu código de recuperación por si olvidas la contraseña de administrador.', '#perfil', 'Generar']);
  if (ckPrueba) tareas.push(['info', 'Check List Flota de esta semana sin hacer (modo pruebas: no bloquea la ruta).', '#checklist', 'Hacer']);
  if (DB.ck.cola.length) tareas.push(['', plural(DB.ck.cola.length,'check list esperando','check list esperando')+' para enviarse al formulario.', '#checklist', 'Revisar']);
  const bor = abastBorrador(); if (bor && bor.lineas.length) tareas.push(['info', 'Tienes un pedido a la central sin enviar ('+plural(bor.lineas.length,'producto')+').', '#abastecimiento', 'Enviar']);
  const porRecibir = DB.abast.filter(a=>a.vendedorId===DB.actual && a.estado==='enviado').length;
  if (porRecibir) tareas.push(['info', plural(porRecibir,'pedido a la central','pedidos a la central')+' por recibir en el camión.', '#abastecimiento', 'Registrar']);
  const venc = DB.clientes.filter(c=>(!u||!u.ruta||c.ruta===u.ruta)).map(c=>deudaInfo(c.id)).filter(d=>d&&d.nVenc);
  if (venc.length) tareas.unshift(['', plural(venc.length,'cliente')+' con facturas vencidas por '+clp(venc.reduce((a,d)=>a+d.vencido,0))+'.', '#clientes', 'Ver']);
  { const cs = u ? DB.clientes.filter(c=>c.compromiso && (esAdmin() || c.ruta===u.ruta) && compDias(c)<=0 && DB.pedidos.some(p=>p.clienteId===c.id && vigente(p) && !p.pagado && saldoPed(p)>0)) : []; if (cs.length) tareas.unshift(['', plural(cs.length,'compromiso')+' de pago para hoy o atrasado'+(cs.length>1?'s':'')+': '+cs.slice(0,3).map(c=>c.nombre).join(', ')+(cs.length>3?'…':'')+'.', '#cobranza', 'Cobrar']); }
  { const vv = u ? vencMios() : [], nv = vv.filter(x=>vencDias(x.fecha)<0).length, np = vv.filter(x=>{ const d = vencDias(x.fecha); return d>=0 && d<=VENC_URGENTE; }).length; if (nv||np) tareas.unshift([nv?'':'info', [nv?plural(nv,'producto')+' vencido'+(nv>1?'s':''):'', np?plural(np,'producto')+' por vencer en '+VENC_URGENTE+' días':''].filter(Boolean).join(' y ')+' en tu camión.', '#stock', 'Ver']); }
  { const nr = u ? clientesRiesgo(u.ruta||null).length : 0; if (nr) tareas.push(['', plural(nr,'cliente')+' en riesgo de dejar de comprar (atrasados o con visitas sin compra).', '#clientes', 'Ver', 'ver-riesgo']); }
  const sinDia = u ? DB.clientes.filter(c=>c.ruta===u.ruta && !c.dias.length).length : 0;
  if (sinDia) tareas.push(['info', plural(sinDia,'cliente')+' de tu ruta sin día de visita.', '#clientes', 'Asignar']);

  const rank = DB.vendedores.filter(v=>v.activo && (v.rol!=='admin' || v.meta>0)).map(v=>({v,t:ph.filter(p=>p.vendedorId===v.id).reduce((a,p)=>a+p.total,0)})).sort((a,b)=>b.t-a.t);
  const ult = DB.pedidos.slice().sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,6);

  const alerta = ckFalta&&!ja ? `<div class="alerta" role="alert"><b>Ruta bloqueada</b><span>${esc(msgCk())}</span><a class="btn primary" href="#checklist" style="align-self:flex-start">Hacer Check List Flota</a></div>` : '';
  const lado = (u && ja ? cardSiguiente(delDia, vis) : '') + alerta + listaTareas(tareas);
  return `<div class="dz">
  <div class="dsw seg" role="tablist" aria-label="Vista de inicio"><a href="#inicio" role="tab" aria-selected="true">Mi día</a><a href="#dashboard" role="tab" aria-selected="false">Dashboard</a><a href="#panel" role="tab" aria-selected="false">Avance</a></div>
  ${DB.ejemplo?`<div class="notice info row between"><span>Estás viendo datos de ejemplo. Cuando cargues tus productos, clientes y vendedores, bórralos.</span><button class="btn sm" data-a="borrar-ejemplo" type="button">Borrar datos de ejemplo</button></div>`:''}
  <div class="${lado?'dz-1 dz-dia':''}">
  <section class="band cuero">
    <div class="hero-top"><div>${estadoDatos()}<h1>${saludo}${u?', '+esc(u.nombre.split(' ')[0]):''}</h1><p class="muted small" style="margin-top:4px">${esc(fecha)}${u&&u.ruta?' · Ruta '+esc(u.ruta):''}</p><p style="margin-top:10px">${ja?'<span class="pill ok">Jornada abierta desde '+hora(ja.inicio)+'</span>':'<span class="pill neutral">Jornada cerrada</span>'}</p></div>
    <a class="btn primary" href="#pedido">${ico('pedido',18)}Nuevo pedido</a></div>
    ${u?`${heroAnillos(u, mios, ventaYo, delDia, vis, visitados, porCobrar)}
    <div style="display:flex;flex-direction:column;gap:10px">
      <div class="row between small"><span class="muted">Ruta de hoy · ${DIAS[hoyDia()]}</span><a href="#clientes">Ver clientes →</a></div>
      ${delDia.length?`<div class="camino" role="img" aria-label="${visitados} de ${delDia.length} clientes visitados">${(()=>{ const sig = delDia.findIndex(c=>!vis[c.id]); return delDia.map((c,i)=>`<span class="${vis[c.id]?(vis[c.id].estado==='venta'?'venta':'nov'):(i===sig?'sig':'')}" title="${esc(c.nombre)}"></span>`).join(''); })()}</div>
      <div class="row xs muted" style="gap:14px"><span class="row" style="gap:6px"><span class="camino"><span class="venta"></span></span>Con venta</span><span class="row" style="gap:6px"><span class="camino"><span class="nov"></span></span>No compró</span><span class="row" style="gap:6px"><span class="camino"><span class="sig"></span></span>Siguiente</span><span class="row" style="gap:6px"><span class="camino"><span></span></span>Pendiente</span></div>`:`<p class="small muted">No hay clientes asignados al ${DIAS[hoyDia()].toLowerCase()} en tu ruta. <a href="#clientes">Cargar clientes</a></p>`}
    </div>`:''}
  </section>
  ${lado?`<div class="dz-col">${lado}</div>`:''}
  </div>
  ${u?correaMeta(DB.actual):''}
  ${cardEncargos()}${cardPorEntregar()}
  ${cardFacturasPagadas()}
  ${u?`<div class="dz-3">
  ${(()=>{ const B = cardBono(DB.actual); if (!B) return ''; const r = bonoCalc(DB.actual, mesClave(new Date())); return plegable('bono', 'Efectividad y bono del mes', 'Efectividad '+numTxt(r.auto.efect?r.A.efAcum:r.efect,1)+'% (como ICB) · corte '+numTxt(r.corte.prom||0,2)+' · bono estimado '+clp(r.total), B); })()}
  ${(()=>{ const r = cobrosHoy(DB.actual); const tot = Object.values(r).reduce((a,b)=>a+b,0);
    return plegable('cobros', 'Tus cobros de hoy', 'Total cobrado '+clp(tot)+' · para cuadrar la caja', `<section class="card"><div class="row between"><h2>Tus cobros de hoy</h2><span class="small muted">Para cuadrar la caja</span></div>
    ${['efectivo','debito','tarjeta','transferencia','cajavecina'].filter(k=>k!=='cajavecina'||r[k]).map(k=>`<div class="total-line"><span>${MEDIOS[k]}</span><span class="num">${clp(r[k])}</span></div>`).join('')}
    <hr style="border:0;border-top:1px solid var(--line);margin:0;width:100%"><div class="total-line"><b>Total cobrado</b><b class="num">${clp(tot)}</b></div></section>`); })()}
  ${(()=>{ const M2 = cardMes(DB.actual); if (!M2) return ''; const mk = mesClave(new Date()), vm = DB.pedidos.filter(p=>vigente(p) && !p.anterior && p.vendedorId===DB.actual && mesClave(new Date(p.fecha))===mk).reduce((a,p)=>a+p.total,0); return plegable('mes', 'Mi mes', 'Vendido '+clp(vm)+' en el mes', M2); })()}</div>`:sinVendedor()}
  <section class="atajos" aria-label="Acciones rápidas">
    <a class="atajo" href="#clientes">${ico('clientes',22)}<b>Clientes del día</b><span>Visitas del ${DIAS[hoyDia()].toLowerCase()}</span></a>
    <a class="atajo" href="#abastecimiento">${ico('abast',22)}<b>Pedido a la central</b><span>Reposición del camión</span></a>
    <a class="atajo" href="#checklist">${ico('check',22)}<b>Check List Flota</b><span>${checklistSemana()?'Hecho esta semana':'Pendiente esta semana'}</span></a>
    <a class="atajo" href="#jornada">${ico('jornada',22)}<b>Jornada</b><span>${ja?'Abierta desde '+hora(ja.inicio):'Sin abrir'}</span></a>
  </section>
  <section class="grid-2">
    <div class="card">
      <div class="row between"><h2>Vendedores hoy</h2><a class="btn sm ghost" href="#vendedores">+ Agregar vendedor</a></div>
      ${rank.length?rank.map(({v,t})=>{const p=v.meta?Math.min(100,Math.round(t/v.meta*100)):0;return `<div style="display:flex;flex-direction:column;gap:6px"><div class="row between small"><span><b>${esc(v.nombre)}</b> <span class="muted">· ${esc(v.ruta)}</span></span><span class="num">${clp(t)}</span></div><div class="bar" role="img" aria-label="${p}% de la meta"><i class="${p<50?'low':''}" style="width:${p}%"></i></div></div>`;}).join(''):'<div class="empty"><h3>Sin vendedores</h3></div>'}
    </div>
    <div class="card">
      <div class="row between"><h2>Últimos pedidos</h2>${enMarco?'':'<button class="btn sm ghost" type="button" data-a="exportar">Exportar a Excel</button>'}</div>
      ${ult.length?`<div class="table-wrap"><table><thead><tr><th>Cliente</th><th class="r">Total</th><th>Pago</th></tr></thead><tbody>
      ${ult.map(p=>`<tr><td><button type="button" data-a="doc-ver" data-id="${esc(p.id)}" style="all:unset;cursor:pointer;color:var(--accent-ink);font-weight:600">${esc(cli(p.clienteId)?.nombre||'—')}</button><div class="xs muted">${esc(nroDoc(p))} · ${hora(p.fecha)} · ${esc(vend(p.vendedorId)?.nombre||'')}</div></td><td class="r num">${clp(p.total)}</td><td>${celdaPago(p)}</td></tr>`).join('')}
      </tbody></table></div>`:'<div class="empty"><h3>Aún no hay pedidos</h3><p>Los pedidos del día aparecerán aquí.</p></div>'}
    </div>
  </section></div>`;
}

