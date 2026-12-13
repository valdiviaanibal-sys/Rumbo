/* ================= Vendedores ================= */
let editVen = null, rutaElegida = null;
function cardRutas(){
  return `<section class="card" id="card-rutas"><h2>Rutas</h2>
    <p class="small muted">Cambia el código de una ruta (ej. C89) o ponle un nombre (ej. «Punta Arenas centro»). Al cambiar el código se actualizan solos los vendedores y clientes de esa ruta. El usuario y la contraseña de cada vendedor no cambian.</p>
    <ul class="cob-lista">${DB.rutas.map((r,i)=>{ const nv = DB.vendedores.filter(x=>x.ruta===r).length, nc = DB.clientes.filter(x=>x.ruta===r).length;
      return `<li class="cbz"><div class="form-grid">
        <div class="field"><label for="rt-c-${i}">Código</label><input class="input" id="rt-c-${i}" value="${esc(r)}" autocapitalize="characters" autocomplete="off"></div>
        <div class="field"><label for="rt-n-${i}">Nombre (opcional)</label><input class="input" id="rt-n-${i}" value="${esc((DB.rutaNombres||{})[r]||'')}" placeholder="Ej.: Punta Arenas centro"></div></div>
        <div class="row between"><span class="xs muted">${plural(nv,'vendedor','vendedores')} · ${plural(nc,'cliente','clientes')}</span>
        <div class="row"><button class="btn sm primary" type="button" data-a="ruta-guardar" data-i="${i}">Guardar</button><button class="btn sm" type="button" data-a="ruta-borrar" data-i="${i}" style="color:var(--warn-strong)">Eliminar</button></div></div>
        ${(nv||nc)&&DB.rutas.length>1?`<div class="field" style="margin-top:8px"><label for="rt-m-${i}">Si la eliminas, mover sus vendedores y clientes a</label><select class="input" id="rt-m-${i}">${DB.rutas.filter(x=>x!==r).map(x=>`<option>${esc(x)}</option>`).join('')}</select></div>`:''}</li>`; }).join('')}</ul>
  </section>`;
}
function vVendedores(){
  const v = editVen ? vend(editVen) : null;
  if (!rutaElegida) rutaElegida = v?.ruta || DB.rutas[0];
  const pm = v?.permisos || {pedidos:true,cobrar:true,stock:true,descuentos:false};
  return `<div><h1>Vendedores</h1><p class="muted small">Sin límite de vendedores. Una ruta puede tener más de un vendedor.</p></div>
  <section class="card"><h2>${v?'Editar vendedor':'Agregar vendedor'}</h2>
    <form id="f-ven" class="form-grid">
      <div class="field" style="grid-column:1/-1"><label for="v-nombre">Nombre completo</label><input class="input" id="v-nombre" required value="${esc(v?.nombre)}" placeholder="Ej: Juan Pérez"></div>
      <div class="field"><label for="v-rut">RUT</label><input class="input" id="v-rut" value="${esc(v?.rut)}" placeholder="12.345.678-9"></div>
      <div class="field"><label for="v-fono">Teléfono</label><input class="input" id="v-fono" type="tel" value="${esc(v?.fono)}" placeholder="+56 9 ..."></div>
      <div class="field"><label for="v-correo">Correo</label><input class="input" id="v-correo" type="email" value="${esc(v?.correo)}"></div>
      <div class="field"><label for="v-unired">Código para Unired.cl</label><input class="input" id="v-unired" value="${esc(v?.unired)}" placeholder="El dato que pide ICB al generar el cupón"></div>
      <div class="field"><label for="v-usuario">Usuario para entrar</label><input class="input" id="v-usuario" autocapitalize="characters" autocomplete="off" value="${esc(v?.usuario)}" placeholder="Vacío = código de la ruta"></div>
      <div class="field"><label for="v-pin">Contraseña</label><input class="input" id="v-pin" type="password" maxlength="12" autocomplete="new-password" placeholder="${v?'Vacío = mantener la actual':'Vacío = código de la ruta'}"></div>
      <div class="field"><label for="v-rol">Rol</label><select class="input" id="v-rol"><option value="vendedor" ${v?.rol!=='admin'?'selected':''}>Vendedor</option><option value="admin" ${v?.rol==='admin'?'selected':''}>Administrador</option></select></div>
      <div class="field"><label for="v-meta">Meta diaria de venta ($)</label><input class="input num" id="v-meta" inputmode="numeric" value="${v?esc(v.meta):''}" placeholder="600000"></div>
      <div class="field"><label for="v-metames">Meta mensual de venta ($)</label><input class="input num" id="v-metames" inputmode="numeric" value="${v&&v.metaMes?esc(v.metaMes):''}" placeholder="Vacío = meta diaria × días hábiles"></div>
      <div class="field"><label for="v-com">Comisión (% sobre venta neta, sin IVA)</label><input class="input num" id="v-com" inputmode="decimal" value="${v&&v.comPct?esc(String(v.comPct).replace('.',',')):''}" placeholder="Ej: 1,5"></div>
      <div class="field" style="grid-column:1/-1"><span class="lbl">Ruta asignada</span>
        <div class="chips" id="v-rutas">${DB.rutas.map(r=>`<button type="button" class="chip" data-a="ruta-ven" data-r="${esc(r)}" aria-pressed="${rutaElegida===r}">${esc(r)}${(DB.rutaNombres||{})[r]?' · '+esc(DB.rutaNombres[r]):''}</button>`).join('')}</div>
        <div class="row"><input class="input" id="nueva-ruta" aria-label="Nombre de la ruta nueva" placeholder="Nueva ruta, ej: C91" style="max-width:220px"><button class="btn sm" type="button" data-a="agregar-ruta">+ Crear ruta</button></div></div>
      <fieldset style="grid-column:1/-1;border:0;padding:0;margin:0"><legend class="lbl" style="margin-bottom:6px">Permisos</legend><div class="form-grid">
        ${[['pedidos','Tomar pedidos'],['cobrar','Cobrar'],['stock','Ver stock'],['descuentos','Aplicar descuentos']].map(([k,t])=>`<label class="check"><input type="checkbox" id="p-${k}" ${pm[k]?'checked':''}>${t}</label>`).join('')}
      </div></fieldset>
      <div class="row" style="grid-column:1/-1">${v?'<button class="btn" type="button" data-a="cancelar-ven">Cancelar</button>':''}<button class="btn primary" type="submit">${v?'Guardar cambios':'Agregar vendedor'}</button></div>
    </form></section>
${cardRutas()}
  <section class="card"><h2>Equipo</h2>
    <div class="table-wrap"><table><thead><tr><th>Vendedor</th><th>Ruta</th><th class="r">Meta diaria</th><th>Estado</th><th></th></tr></thead><tbody>
    ${DB.vendedores.map(x=>`<tr><td><b>${esc(x.nombre)}</b><div class="xs muted">Usuario ${esc(x.usuario||'—')} · ${x.rol==='admin'?'Administrador':'Vendedor'}</div>${x.pinHash?'':'<span class="pill warn">Sin contraseña: no puede entrar</span>'}</td><td>${esc(x.ruta)}</td><td class="r num">${clp(x.meta)}</td><td>${x.activo?'<span class="pill ok">Activo</span>':'<span class="pill neutral">Inactivo</span>'}</td><td class="r"><div class="row" style="justify-content:flex-end;gap:6px"><button class="btn sm" type="button" data-a="editar-ven" data-id="${esc(x.id)}">Editar</button><button class="btn sm ghost" type="button" data-a="reset-pin" data-id="${esc(x.id)}">Restablecer contraseña</button><button class="btn sm" type="button" data-a="activar-ven" data-id="${esc(x.id)}">${x.activo?'Desactivar':'Activar'}</button></div></td></tr>`).join('')||'<tr><td colspan="5" class="muted">Aún no hay vendedores.</td></tr>'}
    </tbody></table></div></section>`;
}

