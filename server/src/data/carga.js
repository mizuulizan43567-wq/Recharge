// Proceso de carga del catálogo: Data Dragon -> validación -> colecciones temporales -> despliegue.
const { desplegarCatalogo } = require('../../db/despliegue');
const { transformarCampeon, transformarItems, transformarRunas } = require('./transformadores');
const { validarCampeon, validarItem, validarRuna } = require('./validadores');

// Descarga en paralelo, como máximo `concurrencia` peticiones a la vez.
async function conPool(lista, concurrencia, fn) {
  const resultados = new Array(lista.length);
  let siguiente = 0;
  const trabajador = async () => { while (siguiente < lista.length) { const i = siguiente++; resultados[i] = await fn(lista[i]); } };
  await Promise.all(Array.from({ length: Math.min(concurrencia, lista.length) }, trabajador));
  return resultados;
}

// Separa los documentos válidos de los que no pasan la validación.
function filtrar(docs, validar, tipo, errores) {
  return docs.filter((d) => {
    const problemas = validar(d);
    if (problemas.length) errores.push({ tipo, id: d._id, problemas });
    return problemas.length === 0;
  });
}

/**
 * @param fuente   objeto con la misma interfaz que ddragon (permite usar datos de prueba)
 * @param db       base de datos de MongoDB; no se usa si opciones.simulacion es verdadero
 * @param opciones { locale, version, limite, simulacion, overrides, log }
 */
async function ejecutarCarga({ fuente, db, opciones = {} }) {
  const log = opciones.log || (() => {});
  const locale = opciones.locale || 'es_MX';
  const overrides = opciones.overrides || { items: {}, runas: {} };
  const version = opciones.version || (await fuente.ultimaVersion());
  log(`Versión del juego: ${version}`);
  const errores = [];

  // 1. Campeones
  const listado = await fuente.campeones(version, locale);
  let ids = Object.keys(listado).sort();
  if (opciones.limite) ids = ids.slice(0, opciones.limite);
  log(`Descargando el detalle de ${ids.length} campeones...`);
  const detalles = await conPool(ids, 6, (id) => fuente.detalleCampeon(version, locale, id));
  const campeones = filtrar(ids.map((id, i) => transformarCampeon(listado[id], detalles[i], version)), validarCampeon, 'campeón', errores);

  // 2. Ítems: el Ability Haste se lee del texto en inglés; los nombres, del idioma configurado
  const [itemsEn, itemsLocal] = await Promise.all([fuente.items(version, 'en_US'), fuente.items(version, locale)]);
  const items = filtrar(transformarItems(itemsEn, itemsLocal, version, overrides.items), validarItem, 'ítem', errores);

  // 3. Runas
  const [runasEn, runasLocal] = await Promise.all([fuente.runas(version, 'en_US'), fuente.runas(version, locale)]);
  const { docs: runasDocs, pendientes } = transformarRunas(runasEn, runasLocal, version, overrides.runas);
  for (const extra of overrides.runasExtra || []) runasDocs.push({ ...extra, version });
  const runas = filtrar(runasDocs, validarRuna, 'runa', errores);

  // Un override con un id que no existe en Data Dragon suele ser un error de tipeo: se avisa.
  const idsRunas = new Set(runasEn.flatMap((a) => a.slots.flatMap((s) => s.runes.map((r) => String(r.id)))));
  const avisos = [
    ...Object.keys(overrides.items || {}).filter((id) => !itemsEn[id]).map((id) => `override de ítem ${id}: no existe en Data Dragon`),
    ...Object.keys(overrides.runas || {}).filter((id) => !idsRunas.has(id)).map((id) => `override de runa ${id}: no existe en Data Dragon`),
  ];

  const totales = { campeones: campeones.length, items: items.length, runas: runas.length };
  const informe = { version, totales, errores, avisos, runasPendientes: pendientes, items, runas };
  if (opciones.simulacion) return { ...informe, escrito: false };

  // 4. Colecciones temporales y despliegue mediante el procedimiento de despliegue
  for (const [nombre, docs] of [['stg_campeones', campeones], ['stg_items', items], ['stg_runas', runas]]) {
    await db.collection(nombre).deleteMany({});
    if (docs.length) await db.collection(nombre).insertMany(docs);
  }
  return { ...informe, escrito: true, despliegue: await desplegarCatalogo(db, { version, totales }) };
}

module.exports = { ejecutarCarga };
