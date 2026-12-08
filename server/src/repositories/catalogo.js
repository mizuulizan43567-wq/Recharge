// Capa de acceso a datos: lee SOLO las vistas de MongoDB (los "procedimientos almacenados" de extracción).
// La API nunca consulta las colecciones directamente ni escribe en ellas.
const sinGuionId = ({ _id, ...resto }) => ({ id: _id, ...resto });

function crearRepositorio(db) {
  return {
    listarCampeones: async () => (await db.collection('v_campeones_listado').find().toArray()).map(sinGuionId),
    obtenerCampeon: async (id) => {
      const c = await db.collection('v_campeon_detalle').findOne({ _id: id });
      return c && sinGuionId(c);
    },
    listarItems: async () => (await db.collection('v_items_ability_haste').find().toArray()).map(sinGuionId),
    listarRunas: async () => (await db.collection('v_runas_ability_haste').find().toArray()).map(sinGuionId),
  };
}

module.exports = { crearRepositorio };
