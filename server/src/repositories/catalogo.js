// solo lee las vistas v_*, nunca las colecciones directo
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
