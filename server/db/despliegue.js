// "Procedimiento almacenado" de despliegue: sp_desplegar_catalogo.
// Los datos nuevos se cargan primero en colecciones temporales (stg_*). Luego un pipeline con $merge,
// que se ejecuta dentro del servidor, los incorpora a las colecciones definitivas: inserta los nuevos y
// reemplaza los existentes, sin duplicar. Por último elimina los documentos de versiones anteriores.
// Si un documento no cumple el esquema de la colección, MongoDB lo rechaza.
const ETAPAS = [
  { staging: 'stg_campeones', destino: 'campeones' },
  { staging: 'stg_items', destino: 'items' },
  { staging: 'stg_runas', destino: 'runas' },
];

async function desplegarCatalogo(db, { version, totales }) {
  const resultado = {};
  for (const { staging, destino } of ETAPAS) {
    await db.collection(staging)
      .aggregate([{ $merge: { into: destino, on: '_id', whenMatched: 'replace', whenNotMatched: 'insert' } }])
      .toArray();
    const obsoletos = await db.collection(destino).deleteMany({ version: { $ne: version } });
    resultado[destino] = { documentos: await db.collection(destino).countDocuments(), obsoletosEliminados: obsoletos.deletedCount };
    await db.collection(staging).drop().catch(() => {});
  }
  await db.collection('metadatos')
    .replaceOne({ _id: 'catalogo' }, { _id: 'catalogo', version, fechaCarga: new Date(), totales }, { upsert: true });
  return resultado;
}

module.exports = { desplegarCatalogo, ETAPAS };
