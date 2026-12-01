/** AULA MATINAL Y POSTMATINAL · Colegio San Vicente de Paúl
 *  Familias: se apuntan directamente (sin usuario ni PIN) y suben la foto del ticket.
 *  Encargado: pestaña privada con contraseña (Configuración del proyecto > Propiedades de script > COORD_PASS).
 */
const SS_ID = '1BLNhxEA57dy4BxDvcmJpVIxZNuL4YzwKpbAwUTG7WXU';
const CARPETA_ID = '1x7TOBY1nCQwRkpJ_MLO4azmaWsrXt-w2'; // carpeta APP MATINAL TICKETS (los tickets van a la subcarpeta Tickets)
const TZ = 'Europe/Madrid';
const ICONO = 'https://svpaulcarapps.github.io/aula-matinal/icon-192.png';
const H = {
  Apuntados: ['ID','Envio','Fecha','Servicio','Nombre','Etapa','Curso','Letra','Tutor','Telefono','Observaciones','Ticket','Asistencia','Creado'],
  Tutores: ['Etapa','Curso','Letra','Tutor']
};
const SERVICIOS = ['Matinal','Postmatinal'];
const ORDEN_ETAPAS = ['Guardería','Infantil','Primaria','ESO'];
/* Tutores curso 2026-27 (solo profesorado). Se cargan en la hoja Tutores si está vacía; después se editan allí. */
const TUTORES_INI = [["Guardería","2 años","","Cristina Martínez"],["Guardería","2 años","","Nuria Navarro"],["Infantil","1º","A","Marta Pérez"],["Infantil","1º","B","Gemma Martínez"],["Infantil","1º","C","Mª Carmen Pedrero"],["Infantil","1º","D","Mª José Pividal"],["Infantil","2º","A","Marian Angosto"],["Infantil","2º","B","Ana Díaz"],["Infantil","2º","C","Esther Sánchez"],["Infantil","2º","D","Olga Díaz"],["Infantil","3º","A","Ana Pérez"],["Infantil","3º","B","Carmen Moltó"],["Infantil","3º","C","Raquel Fuentes"],["Infantil","3º","D","Mara Pérez"],["Primaria","1º","A","Ana Solano"],["Primaria","1º","B","Verónica Pérez"],["Primaria","1º","C","Mª Mar Cervantes"],["Primaria","1º","D","Virginia Madrid"],["Primaria","2º","A","Flori G. Gallego"],["Primaria","2º","B","María García"],["Primaria","2º","C","Carmen López"],["Primaria","2º","D","Isabel González"],["Primaria","3º","A","Mª José Rojo"],["Primaria","3º","B","Gema Cacho"],["Primaria","3º","C","Pilar Roca"],["Primaria","3º","D","Carlos Mercader"],["Primaria","4º","A","Mª José Conesa"],["Primaria","4º","B","I. Victoria Hernández"],["Primaria","4º","C","Marian Buyo"],["Primaria","4º","D","Cristina Cereceda"],["Primaria","5º","A","María Rodríguez"],["Primaria","5º","B","Pilar López"],["Primaria","5º","C","Jaime Puntés"],["Primaria","5º","D","Carlos M. Martínez"],["Primaria","6º","A","Lola Carbajal"],["Primaria","6º","B","Juan Antonio G."],["Primaria","6º","C","Inés Fadón"],["Primaria","6º","D","Josan Martínez"]];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Aula Matinal · San Vicente de Paúl')
    .setFaviconUrl(ICONO)
    .addMetaTag('viewport', 'width=device-width,initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------- utilidades ---------- */
function sh_(n) {
  const ss = SpreadsheetApp.openById(SS_ID);
  let s = ss.getSheetByName(n);
  if (!s) {
    s = ss.insertSheet(n);
    s.getRange(1, 1, 1, H[n].length).setValues([H[n]]).setFontWeight('bold').setBackground('#004379').setFontColor('#ffffff');
    s.setFrozenRows(1);
    s.getRange('A:Z').setNumberFormat('@');
  }
  return s;
}
function rows_(n) { const v = sh_(n).getDataRange().getValues(); v.shift(); return v.filter(r => r[0] !== ''); }
function ts_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function hoy_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function f_(d) { return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : String(d); }
function conLock_(fn) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }

function tutores() {
  const sh = sh_('Tutores');
  if (sh.getLastRow() < 2) sh.getRange(2, 1, TUTORES_INI.length, 4).setNumberFormat('@').setValues(TUTORES_INI);
  return rows_('Tutores').filter(r => r[3]).map(r => ({ etapa: String(r[0]), curso: String(r[1]), letra: String(r[2]), tutor: String(r[3]) }));
}

/* ---------- tickets (foto del justificante de pago) ---------- */
function guardarTicket_(dataUrl, nombre) {
  const m = String(dataUrl || '').match(/^data:(image\/[\w.+-]+);base64,(.+)$/);
  if (!m) throw new Error('La foto del ticket no es válida');
  if (m[2].length > 4000000) throw new Error('La foto del ticket es demasiado grande');
  const root = DriveApp.getFolderById(CARPETA_ID);
  const it = root.getFoldersByName('Tickets');
  const carpeta = it.hasNext() ? it.next() : root.createFolder('Tickets');
  return carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'ticket_' + nombre + '.jpg')).getId();
}

/* ---------- familias: apuntarse directamente ---------- */
function apuntar(d) {
  d = d || {};
  const nombre = String(d.nombre || '').trim().slice(0, 120);
  if (!nombre) throw new Error('Escribe el nombre del alumno');
  if (!d.curso) throw new Error('Elige el curso');
  const serv = (d.servicios || []).filter(s => SERVICIOS.indexOf(s) > -1);
  if (!serv.length) throw new Error('Marca matinal, postmatinal o ambos');
  const desde = String(d.desde || ''), hasta = String(d.hasta || desde);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || !/^\d{4}-\d{2}-\d{2}$/.test(hasta)) throw new Error('Fecha no válida');
  if (hasta < desde) throw new Error('La fecha final es anterior a la inicial');
  if (desde < hoy_()) throw new Error('No se puede apuntar a días pasados');
  const dias = [];
  const x = new Date(desde + 'T12:00:00'), fin = new Date(hasta + 'T12:00:00');
  for (let n = 0; x <= fin && n < 400; n++) { const wd = x.getDay(); if (wd > 0 && wd < 6) dias.push(f_(x)); x.setDate(x.getDate() + 1); }
  if (!dias.length) throw new Error('Esos días son fin de semana');
  const envio = 'E' + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  const ticket = d.ticket ? guardarTicket_(d.ticket, nombre.replace(/[^\wÀ-ÿ]+/g, '_') + '_' + desde) : '';
  const out = [];
  dias.forEach(k => serv.forEach(s => out.push([Utilities.getUuid(), envio, k, s, nombre, d.etapa || '', d.curso, d.letra || '',
    String(d.tutor || '').trim(), String(d.telefono || '').trim(), String(d.obs || '').trim().slice(0, 500), ticket, '', ts_()])));
  conLock_(() => { const sh = sh_('Apuntados'); sh.getRange(sh.getLastRow() + 1, 1, out.length, out[0].length).setNumberFormat('@').setValues(out); });
  return { envio: envio, dias: dias, servicios: serv, ticket: !!ticket };
}

/* Subir el ticket después (desde "Enviados desde este móvil") */
function ticketEnvio(envio, dataUrl) {
  if (!/^E[0-9a-f]{12}$/.test(String(envio))) throw new Error('Inscripción no válida');
  const id = guardarTicket_(dataUrl, envio);
  return conLock_(() => {
    const sh = sh_('Apuntados');
    const v = sh.getRange(1, 2, sh.getLastRow(), 1).getValues();
    let n = 0;
    for (let i = 1; i < v.length; i++) if (v[i][0] === envio) { sh.getRange(i + 1, 12).setValue(id); n++; }
    if (!n) throw new Error('No se encontró la inscripción');
    return true;
  });
}

/* ---------- encargado ---------- */
function coordLogin(pass) {
  const p = PropertiesService.getScriptProperties().getProperty('COORD_PASS');
  if (!p) throw new Error('Falta configurar la contraseña del encargado');
  if (String(pass) !== p) throw new Error('Contraseña incorrecta');
  const t = Utilities.getUuid();
  CacheService.getScriptCache().put('c_' + t, '1', 21600);
  return t;
}
function coord_(t) { if (!t || !CacheService.getScriptCache().get('c_' + t)) throw new Error('Sesión caducada: vuelve a entrar'); }

function listaDia(t, fecha) {
  coord_(t);
  const out = { Matinal: [], Postmatinal: [] };
  rows_('Apuntados').forEach(r => {
    if (f_(r[2]) !== fecha || !out[r[3]]) return;
    out[r[3]].push({ id: r[0], servicio: r[3], nombre: r[4], etapa: r[5], curso: String(r[6]), letra: String(r[7]), tutor: r[8],
                     telefono: String(r[9]), obs: r[10], ticket: !!r[11], asis: r[12] });
  });
  const k = a => (ORDEN_ETAPAS.indexOf(a.etapa) + 10) + a.curso + a.letra + a.nombre;
  SERVICIOS.forEach(s => out[s].sort((x, y) => k(x).localeCompare(k(y), 'es')));
  return out;
}

function resumenMes(t, mes) {
  coord_(t);
  const r = {};
  rows_('Apuntados').forEach(x => {
    const k = f_(x[2]);
    if (k.slice(0, 7) !== mes) return;
    r[k] = r[k] || { Matinal: 0, Postmatinal: 0 };
    if (r[k][x[3]] !== undefined) r[k][x[3]]++;
  });
  return r;
}

function fila_(id) {
  const sh = sh_('Apuntados');
  const n = sh.getLastRow() - 1;
  if (n < 1) throw new Error('No encontrado');
  const i = sh.getRange(2, 1, n, 1).getValues().findIndex(r => r[0] === id);
  if (i < 0) throw new Error('No encontrado');
  return { sh: sh, row: i + 2 };
}

function marcar(t, id, val) {
  coord_(t);
  if (['', 'si', 'no'].indexOf(val) < 0) throw new Error('Valor no válido');
  return conLock_(() => { const f = fila_(id); f.sh.getRange(f.row, 13).setValue(val); return true; });
}

function borrarApunte(t, id) {
  coord_(t);
  return conLock_(() => { const f = fila_(id); f.sh.deleteRow(f.row); return true; });
}

function verTicket(t, id) {
  coord_(t);
  const f = fila_(id);
  const tk = f.sh.getRange(f.row, 12).getValue();
  if (!tk) throw new Error('Sin ticket');
  const b = DriveApp.getFileById(String(tk)).getBlob();
  return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
}

/* Ejecutar una vez para dar permiso a Drive (tickets) y crear las hojas */
function preparar() { sh_('Apuntados'); tutores(); Logger.log(DriveApp.getFolderById(CARPETA_ID).getName()); }
