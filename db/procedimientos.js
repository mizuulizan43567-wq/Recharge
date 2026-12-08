// Procedimientos de mantención (equivale a procedimientos.sql).
// Mongo no tiene CREATE PROCEDURE y desde la 8.0 no guarda funciones JS en el servidor,
// así que quedan acá: funciones con nombre y parámetros que se cargan en mongosh.
// Los de extracción son las 4 vistas que crea db/script.js.
//   mongosh "<MONGODB_URI_CARGA>" --eval "load('db/procedimientos.js'); rc_estadoCatalogo()"
//   mongosh "<MONGODB_URI_CARGA>" --shell db/procedimientos.js   (interactivo)
// Otra base: var BASE='recharge_prueba' antes del load. Cuándo usar cada uno: docs/protocolo-mantenciones.md

const { colecciones } = require(__dirname + '/../server/db/esquemas.js');
const { vistas } = require(__dirname + '/../server/db/procedimientos.js');

const rcBase = () => db.getSiblingDB(typeof BASE !== 'undefined' ? BASE : 'recharge');
const RC_CATALOGO = ['campeones', 'items', 'runas'];

// rc_estadoCatalogo() · preventiva · versión, fecha de carga, totales y vistas. No modifica nada.
function rc_estadoCatalogo() {
  const b = rcBase();
  const meta = b.metadatos.findOne({ _id: 'catalogo' });
  const estado = {
    base: b.getName(),
    version: meta ? meta.version : null,
    fechaCarga: meta ? meta.fechaCarga : null,
    documentos: Object.fromEntries(RC_CATALOGO.map((c) => [c, b.getCollection(c).countDocuments()])),
    vistas: vistas.map((v) => v.nombre).filter((n) => b.getCollectionNames().includes(n)),
  };
  printjson(estado);
  return estado;
}

// rc_verificarIntegridad() · preventiva/correctiva · busca docs fuera del esquema, duplicados,
// cooldowns que no calzan con los niveles y versiones mezcladas. Devuelve { ok, problemas }.
function rc_verificarIntegridad() {
  const b = rcBase();
  const problemas = [];
  const meta = b.metadatos.findOne({ _id: 'catalogo' });

  for (const c of RC_CATALOGO) {
    const col = b.getCollection(c);
    const invalidos = col.countDocuments({ $nor: [colecciones[c].validator] });
    if (invalidos) problemas.push(`${c}: ${invalidos} documento(s) no cumplen el esquema`);
    const dup = col.aggregate([{ $group: { _id: '$nombre', n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }]).toArray();
    if (dup.length) problemas.push(`${c}: nombres duplicados ${dup.map((d) => d._id).join(', ')}`);
    if (meta) {
      const otraVersion = col.countDocuments({ version: { $ne: meta.version } });
      if (otraVersion) problemas.push(`${c}: ${otraVersion} documento(s) de una versión distinta a ${meta.version}`);
    }
  }
  const niveles = b.campeones.aggregate([
    { $unwind: '$habilidades' },
    { $match: { $expr: { $ne: [{ $size: '$habilidades.cooldownPorNivel' }, '$habilidades.nivelMaximo'] } } },
    { $project: { _id: 0, campeon: '$_id', habilidad: '$habilidades.codigo' } },
  ]).toArray();
  if (niveles.length) problemas.push(`campeones: cooldowns distintos a los niveles en ${niveles.map((x) => `${x.campeon}-${x.habilidad}`).join(', ')}`);
  if (!meta) problemas.push('metadatos: no hay registro de la última carga');

  const resultado = { ok: problemas.length === 0, problemas };
  printjson(resultado);
  return resultado;
}

// rc_recrearVistas() · correctiva · vuelve a crear las 4 vistas (si se borró o quedó vieja una).
function rc_recrearVistas() {
  const b = rcBase();
  for (const v of vistas) {
    if (b.getCollectionNames().includes(v.nombre)) b.getCollection(v.nombre).drop();
    b.createView(v.nombre, v.origen, v.pipeline);
  }
  const creadas = vistas.map((v) => v.nombre);
  print(`Vistas recreadas: ${creadas.join(', ')}`);
  return creadas;
}

// rc_respaldarCatalogo(sufijo) · preventiva · copia el catálogo a bak_<colección>_<sufijo>.
// sufijo: letras, números o _ (ej. '20261208'). Correrlo antes de cada carga o cambio a mano.
function rc_respaldarCatalogo(sufijo) {
  if (!/^[A-Za-z0-9_]{1,30}$/.test(String(sufijo))) throw new Error('sufijo inválido: usa letras, números o _');
  const b = rcBase();
  const copias = {};
  for (const c of [...RC_CATALOGO, 'metadatos']) {
    const destino = `bak_${c}_${sufijo}`;
    b.getCollection(c).aggregate([{ $match: {} }, { $out: destino }]);
    copias[destino] = b.getCollection(destino).countDocuments();
  }
  printjson({ respaldo: sufijo, copias });
  return copias;
}

// rc_restaurarCatalogo(sufijo) · correctiva · vuelve al respaldo (pasa de nuevo por la validación).
// Si el respaldo no existe falla sin tocar nada.
function rc_restaurarCatalogo(sufijo) {
  const b = rcBase();
  const nombres = b.getCollectionNames();
  const faltan = [...RC_CATALOGO, 'metadatos'].filter((c) => !nombres.includes(`bak_${c}_${sufijo}`));
  if (faltan.length) throw new Error(`no existe el respaldo ${sufijo} de: ${faltan.join(', ')}`);
  const restaurados = {};
  for (const c of [...RC_CATALOGO, 'metadatos']) {
    b.getCollection(c).deleteMany({});
    b.getCollection(`bak_${c}_${sufijo}`).aggregate([{ $match: {} }, { $merge: { into: c, whenMatched: 'replace', whenNotMatched: 'insert' } }]);
    restaurados[c] = b.getCollection(c).countDocuments();
  }
  printjson({ restaurado: sufijo, documentos: restaurados });
  return restaurados;
}

// rc_eliminarRespaldo(sufijo) · preventiva · borra bak_*_<sufijo>.
function rc_eliminarRespaldo(sufijo) {
  const b = rcBase();
  const borradas = b.getCollectionNames().filter((n) => n.startsWith('bak_') && n.endsWith(`_${sufijo}`));
  borradas.forEach((n) => b.getCollection(n).drop());
  print(`Respaldos eliminados: ${borradas.join(', ') || 'ninguno'}`);
  return borradas;
}

// rc_actualizarAbilityHaste(tipo, id, valor, alcance) · correctiva/adaptativa
// tipo: 'items' | 'runas' · valor > 0 · alcance opcional: null, 'basicas', 'Q', 'W', 'E' o 'R'
// ojo: se pierde en el próximo db:seed si no se anota también en server/db/datos/overrides.json
function rc_actualizarAbilityHaste(tipo, id, valor, alcance) {
  if (!['items', 'runas'].includes(tipo)) throw new Error("tipo debe ser 'items' o 'runas'");
  if (typeof valor !== 'number' || !(valor > 0)) throw new Error('valor debe ser un número mayor que 0');
  const cambios = { abilityHaste: valor };
  if (alcance !== undefined) cambios.habilidadEspecifica = alcance;
  const r = rcBase().getCollection(tipo).updateOne({ _id: String(id) }, { $set: cambios });
  if (r.matchedCount === 0) throw new Error(`no existe ${tipo} con id ${id}`);
  print(`${tipo} ${id}: Ability Haste = ${valor}${alcance !== undefined ? `, alcance = ${alcance}` : ''}`);
  return r.modifiedCount;
}

// rc_limpiarTemporales() · preventiva · borra los stg_* que deja una carga cortada.
function rc_limpiarTemporales() {
  const b = rcBase();
  const temporales = b.getCollectionNames().filter((n) => n.startsWith('stg_'));
  temporales.forEach((n) => b.getCollection(n).drop());
  print(`Temporales eliminadas: ${temporales.join(', ') || 'ninguna'}`);
  return temporales;
}

print('Procedimientos de Recharge cargados: rc_estadoCatalogo, rc_verificarIntegridad, rc_recrearVistas, ' +
  'rc_respaldarCatalogo, rc_restaurarCatalogo, rc_eliminarRespaldo, rc_actualizarAbilityHaste, rc_limpiarTemporales');
