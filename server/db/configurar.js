// Configuración de la base de datos: crea (o actualiza) colecciones con sus reglas de validación,
// índices y vistas. Se puede ejecutar varias veces sin dañar los datos (idempotente).
const { colecciones } = require('./esquemas');
const { vistas } = require('./procedimientos');

const existe = async (db, nombre) => (await db.listCollections({ name: nombre }, { nameOnly: true }).toArray()).length > 0;

async function configurarBaseDeDatos(db) {
  const informe = { colecciones: {}, indices: [], vistas: [] };

  for (const [nombre, def] of Object.entries(colecciones)) {
    const opciones = { validator: def.validator, validationLevel: 'strict', validationAction: 'error' };
    if (await existe(db, nombre)) {
      await db.command({ collMod: nombre, ...opciones });
      informe.colecciones[nombre] = 'actualizada';
    } else {
      await db.createCollection(nombre, opciones);
      informe.colecciones[nombre] = 'creada';
    }
    for (const idx of def.indices) informe.indices.push(`${nombre}.${await db.collection(nombre).createIndex(idx.clave, idx.opciones)}`);
  }

  for (const v of vistas) {
    if (await existe(db, v.nombre)) await db.collection(v.nombre).drop();
    await db.createCollection(v.nombre, { viewOn: v.origen, pipeline: v.pipeline });
    informe.vistas.push(v.nombre);
  }
  return informe;
}

module.exports = { configurarBaseDeDatos };
