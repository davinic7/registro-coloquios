/**
 * Registro de coloquios: guarda los datos en esta planilla de Google.
 *
 * 1. Cambiá el PIN de abajo por uno tuyo (mejor si tiene 8 o más caracteres).
 * 2. Implementar > Nueva implementación > Aplicación web
 *      Ejecutar como: Yo
 *      Quién tiene acceso: Cualquier usuario
 * 3. Copiá la URL que termina en /exec y pegala en la app, junto con el PIN.
 *
 * La planilla sigue siendo privada: nadie la ve si no se la compartís.
 * La app solo puede leer y escribir si manda el PIN correcto.
 */
const PIN = 'CAMBIAR-ESTE-PIN';

const HOJA = 'Chicos';
const COLUMNAS = [
  ['id', 'id (no tocar)', 'texto'],
  ['apellido', 'Apellido', 'texto'],
  ['nombre', 'Nombre', 'texto'],
  ['refNombre', 'Referente nombre', 'texto'],
  ['refApellido', 'Referente apellido', 'texto'],
  ['vinculo', 'Vínculo', 'texto'],
  ['telefono', 'Teléfono', 'texto'],
  ['dni', 'DNI', 'si-no'],
  ['antecedentes', 'Antecedentes', 'si-no'],
  ['medicos', 'Estudios médicos', 'si-no'],
  ['dentista', 'Dentista', 'si-no'],
  ['coloquios', 'Coloquios', 'numero'],
  ['experiencia', 'Hizo la experiencia', 'si-no'],
  ['detalle', 'Detalle', 'texto'],
  ['creado', 'Creado', 'texto'],
  ['actualizado', 'Actualizado', 'texto'],
];
const REQS = ['dni', 'antecedentes', 'medicos', 'dentista'];
const CAMPOS_TEXTO = ['nombre', 'apellido', 'refNombre', 'refApellido', 'vinculo', 'telefono', 'detalle'];

function doGet() {
  return ContentService.createTextOutput('La conexión de la app de coloquios está funcionando.');
}

function doPost(e) {
  let pedido;
  try {
    pedido = JSON.parse(e.postData.contents);
  } catch (err) {
    return responder({ ok: false, error: 'formato' });
  }
  if (!PIN || PIN === 'CAMBIAR-ESTE-PIN') return responder({ ok: false, error: 'sin-pin' });
  if (String(pedido.pin || '') !== PIN) {
    Utilities.sleep(1500);
    return responder({ ok: false, error: 'pin' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const hoja = obtenerHoja();
    const leido = leer(hoja);
    let lista = leido.lista;
    let cambio = leido.cambio;
    const ops = Array.isArray(pedido.ops) ? pedido.ops.slice(0, 500) : [];
    ops.forEach(function (op) {
      const r = aplicar(lista, op);
      if (r) { lista = r; cambio = true; }
    });
    if (cambio) escribir(hoja, lista);
    return responder({ ok: true, chicos: lista, hora: new Date().toISOString() });
  } finally {
    lock.releaseLock();
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function obtenerHoja() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  let hoja = libro.getSheetByName(HOJA);
  if (!hoja) {
    hoja = libro.insertSheet(HOJA);
    hoja.getRange(1, 1, 1, COLUMNAS.length)
      .setValues([COLUMNAS.map(function (c) { return c[1]; })])
      .setFontWeight('bold');
    hoja.setFrozenRows(1);
    hoja.setFrozenColumns(3);
    hoja.hideColumns(1);
    COLUMNAS.forEach(function (c, i) {
      if (c[2] === 'texto') hoja.getRange(1, i + 1, hoja.getMaxRows(), 1).setNumberFormat('@');
    });
  }
  return hoja;
}

function txt(v) {
  if (v instanceof Date) return v.toISOString();
  return (v === null || v === undefined ? '' : String(v)).slice(0, 2000);
}
function siNo(v) {
  if (v === true) return true;
  return /^(s[ií]|true|verdadero|x|1)$/i.test(String(v || '').trim());
}
function numero(v) {
  const n = parseInt(v, 10);
  return isFinite(n) && n > 0 ? Math.min(n, 999) : 0;
}

function leer(hoja) {
  const ultima = hoja.getLastRow();
  const lista = [];
  let cambio = false;
  if (ultima < 2) return { lista: lista, cambio: false };
  const valores = hoja.getRange(2, 1, ultima - 1, COLUMNAS.length).getValues();
  valores.forEach(function (fila) {
    const c = { requisitos: {} };
    COLUMNAS.forEach(function (col, i) {
      const clave = col[0];
      const v = fila[i];
      if (REQS.indexOf(clave) >= 0) c.requisitos[clave] = siNo(v);
      else if (col[2] === 'si-no') c[clave] = siNo(v);
      else if (col[2] === 'numero') c[clave] = numero(v);
      else c[clave] = txt(v).trim();
    });
    if (!c.nombre && !c.apellido) return;
    if (!c.id) { c.id = Utilities.getUuid(); cambio = true; }
    if (!c.creado) { c.creado = new Date().toISOString(); cambio = true; }
    if (!c.actualizado) c.actualizado = c.creado;
    lista.push(c);
  });
  return { lista: lista, cambio: cambio };
}

function escribir(hoja, lista) {
  const ultima = hoja.getLastRow();
  if (ultima > 1) hoja.getRange(2, 1, ultima - 1, COLUMNAS.length).clearContent();
  if (!lista.length) return;
  lista.sort(function (a, b) {
    return (a.apellido + ' ' + a.nombre).localeCompare(b.apellido + ' ' + b.nombre, 'es');
  });
  const filas = lista.map(function (c) {
    return COLUMNAS.map(function (col) {
      const clave = col[0];
      if (REQS.indexOf(clave) >= 0) return !!c.requisitos[clave];
      return c[clave] === undefined ? '' : c[clave];
    });
  });
  const faltan = filas.length + 1 - hoja.getMaxRows();
  if (faltan > 0) hoja.insertRowsAfter(hoja.getMaxRows(), faltan);
  COLUMNAS.forEach(function (col, i) {
    const rango = hoja.getRange(2, i + 1, filas.length, 1);
    if (col[2] === 'texto') rango.setNumberFormat('@');
    if (col[2] === 'si-no') rango.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  });
  hoja.getRange(2, 1, filas.length, COLUMNAS.length).setValues(filas);
}

/** Aplica un cambio. Devuelve la lista nueva, o null si no cambió nada. */
function aplicar(lista, op) {
  if (!op || typeof op !== 'object') return null;
  const ahora = new Date().toISOString();
  const id = txt(op.id || (op.chico && op.chico.id)).trim();
  if (!id) return null;
  const i = lista.findIndex(function (c) { return c.id === id; });

  if (op.tipo === 'borrar') {
    if (i < 0) return null;
    return lista.filter(function (c) { return c.id !== id; });
  }
  if (op.tipo === 'sumar') {
    if (i < 0) return null;
    lista[i].coloquios = numero(lista[i].coloquios + (parseInt(op.delta, 10) || 0));
    lista[i].actualizado = ahora;
    return lista;
  }
  if (op.tipo === 'crear' || op.tipo === 'cambiar') {
    const campos = op.tipo === 'crear' ? op.chico : op.campos;
    if (!campos || typeof campos !== 'object') return null;
    let c = i >= 0 ? lista[i] : null;
    if (!c) {
      if (op.tipo !== 'crear') return null;
      if (!txt(campos.nombre).trim() && !txt(campos.apellido).trim()) return null;
      c = { id: id, nombre: '', apellido: '', refNombre: '', refApellido: '', vinculo: '', telefono: '', detalle: '',
        requisitos: { dni: false, antecedentes: false, medicos: false, dentista: false },
        coloquios: 0, experiencia: false, creado: txt(campos.creado) || ahora };
      lista.push(c);
    }
    CAMPOS_TEXTO.forEach(function (k) { if (k in campos) c[k] = txt(campos[k]).trim(); });
    if (campos.requisitos && typeof campos.requisitos === 'object') {
      REQS.forEach(function (k) { if (k in campos.requisitos) c.requisitos[k] = !!campos.requisitos[k]; });
    }
    if ('coloquios' in campos) c.coloquios = numero(campos.coloquios);
    if ('experiencia' in campos) c.experiencia = !!campos.experiencia;
    if (!c.nombre && !c.apellido) return null;
    c.actualizado = ahora;
    return lista;
  }
  return null;
}
