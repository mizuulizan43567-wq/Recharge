// =============================================================================
// Recharge — Procedimientos almacenados de mantención (MongoDB)
// -----------------------------------------------------------------------------
// Equivale al "procedimientos.sql" de un proyecto relacional.
//
// Por qué no es SQL: Recharge usa MongoDB Atlas. MongoDB no ejecuta SQL ni tiene
// CREATE PROCEDURE, y desde la versión 8.0 ya no admite funciones JavaScript guardadas
// en el servidor (system.js). Sus equivalentes son:
//   1. Procedimientos de EXTRACCIÓN: las 4 vistas (consultas guardadas en la base),
//      creadas por db/script.js. La API solo lee desde ellas.
//   2. Procedimientos de MANTENCIÓN: las funciones de este archivo. Se cargan en mongosh
//      y se ejecutan contra la base, con nombre, parámetros y resultado definidos.
//
// Uso (desde la raíz del repositorio, con el usuario de CARGA):
//   mongosh "<MONGODB_URI_CARGA>" --eval "load('db/procedimientos.js'); rc_estadoCatalogo()"
//   mongosh "<MONGODB_URI_CARGA>" --shell db/procedimientos.js      (modo interactivo)
// Para trabajar sobre otra base, define BASE antes: --eval "var BASE='recharge_prueba'; load(...)"
//
// Ver docs/protocolo-mantenciones.md para saber cuándo usar cada uno.
// =============================================================================

const { colecciones } = require(__dirname + '/../server/db/esquemas.js');
const { vistas } = require(__dirname + '/../server/db/procedimientos.js');

const rcBase = () => db.getSiblingDB(typeof BASE !== 'undefined' ? BASE : 'recharge');
const RC_CATALOGO = ['campeones', 'items', 'runas'];

// ---------------------------------------------------------------------------
// rc_estadoCatalogo()  —  PREVENTIVA
// Informa la versión del parche cargado, la fecha de la última carga y la cantidad de
// documentos por colección. Sin parámetros. No modifica datos.
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// rc_verificarIntegridad()  —  PREVENTIVA / CORRECTIVA (diagnóstico)
// Revisa que todos los documentos cumplan su $jsonSchema, que no haya nombres duplicados,
// que cada habilidad tenga tantos cooldowns como niveles y que todo sea de la misma versión.
// Sin parámetros. No modifica datos. Devuelve { ok, problemas: [...] }.
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// rc_recrearVistas()  —  CORRECTIVA
// Borra y vuelve a crear las 4 vistas de extracción con su definición vigente.
// Se usa si una vista se borró o quedó con una definición antigua. Sin parámetros.
// No toca los datos de las colecciones.
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// rc_respaldarCatalogo(sufijo)  —  PREVENTIVA
// Copia campeones, items, runas y metadatos a colecciones bak_<colección>_<sufijo>.
// Parámetro: sufijo (texto, letras/números/guion bajo), por ejemplo '20261208'.
// Se ejecuta antes de cada carga de parche o cambio manual.
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// rc_restaurarCatalogo(sufijo)  —  CORRECTIVA
// Restaura campeones, items, runas y metadatos desde un respaldo creado con
// rc_respaldarCatalogo(sufijo). Los documentos vuelven a pasar por la validación.
// Parámetro: sufijo del respaldo. Falla sin cambiar nada si el respaldo no existe.
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// rc_eliminarRespaldo(sufijo)  —  PREVENTIVA
// Borra las colecciones bak_*_<sufijo>, para no acumular respaldos antiguos.
// ---------------------------------------------------------------------------
function rc_eliminarRespaldo(sufijo) {
  const b = rcBase();
  const borradas = b.getCollectionNames().filter((n) => n.startsWith('bak_') && n.endsWith(`_${sufijo}`));
  borradas.forEach((n) => b.getCollection(n).drop());
  print(`Respaldos eliminados: ${borradas.join(', ') || 'ninguno'}`);
  return borradas;
}

// ---------------------------------------------------------------------------
// rc_actualizarAbilityHaste(tipo, id, valor, alcance)  —  ADAPTATIVA / CORRECTIVA
// Cambia el Ability Haste de un ítem o runa, por ejemplo cuando un parche cambia su valor
// o cuando se corrige un valor mal cargado (como la runa Comodín).
// Parámetros:
//   tipo     'items' o 'runas'
//   id       identificador del ítem o runa (ej. '8316')
//   valor    número mayor que 0
//   alcance  (opcional) null = todas las habilidades, 'basicas' = Q, W y E, o 'Q'|'W'|'E'|'R'.
//            Si se omite, se mantiene el alcance actual.
// Importante: el cambio se pierde en la próxima carga si no se registra también en
// server/db/datos/overrides.json (ver protocolo de mantenciones).
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// rc_limpiarTemporales()  —  PREVENTIVA
// Borra las colecciones temporales stg_* que pudo dejar una carga interrumpida.
// Sin parámetros. No toca los datos publicados.
// ---------------------------------------------------------------------------
function rc_limpiarTemporales() {
  const b = rcBase();
  const temporales = b.getCollectionNames().filter((n) => n.startsWith('stg_'));
  temporales.forEach((n) => b.getCollection(n).drop());
  print(`Temporales eliminadas: ${temporales.join(', ') || 'ninguna'}`);
  return temporales;
}

print('Procedimientos de Recharge cargados: rc_estadoCatalogo, rc_verificarIntegridad, rc_recrearVistas, ' +
  'rc_respaldarCatalogo, rc_restaurarCatalogo, rc_eliminarRespaldo, rc_actualizarAbilityHaste, rc_limpiarTemporales');
