// Capa de controladores: recibe la petición ya validada, llama al repositorio y arma la respuesta.
function crearControladores(repo) {
  return {
    listarCampeones: async (_req, res) => res.json(await repo.listarCampeones()),
    obtenerCampeon: async (req, res) => {
      const campeon = await repo.obtenerCampeon(req.params.id);
      if (!campeon) return res.status(404).json({ error: 'Campeón no encontrado' });
      res.json(campeon);
    },
    listarItems: async (_req, res) => res.json(await repo.listarItems()),
    listarRunas: async (_req, res) => res.json(await repo.listarRunas()),
  };
}

module.exports = { crearControladores };
