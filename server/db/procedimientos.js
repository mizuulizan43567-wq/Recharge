// "Procedimientos almacenados" de extracción.
// MongoDB no tiene procedimientos almacenados como las bases relacionales. Su equivalente son las
// VISTAS: una consulta (pipeline de agregación) guardada en el servidor, que se consulta como una colección.
// La API lee solo a través de estas vistas, de modo que la lógica de extracción vive en la base de datos.
const vistas = [
  {
    nombre: 'v_campeones_listado',
    origen: 'campeones',
    descripcion: 'Listado de campeones (id, nombre e imagen) ordenado por nombre. Equivale a sp_listar_campeones.',
    pipeline: [{ $project: { nombre: 1, imagenUrl: 1 } }, { $sort: { nombre: 1 } }],
  },
  {
    nombre: 'v_campeon_detalle',
    origen: 'campeones',
    descripcion: 'Detalle de un campeón con sus 4 habilidades y la marca cooldownUnico. Equivale a sp_obtener_campeon.',
    pipeline: [
      {
        $project: {
          nombre: 1, titulo: 1, imagenUrl: 1, version: 1,
          habilidades: {
            $map: {
              input: '$habilidades',
              as: 'h',
              in: {
                codigo: '$$h.codigo',
                nombre: '$$h.nombre',
                nivelMaximo: '$$h.nivelMaximo',
                cooldownPorNivel: '$$h.cooldownPorNivel',
                cooldownUnico: { $eq: [{ $size: { $setUnion: ['$$h.cooldownPorNivel', []] } }, 1] },
              },
            },
          },
        },
      },
    ],
  },
  {
    nombre: 'v_items_ability_haste',
    origen: 'items',
    descripcion: 'Ítems que otorgan Ability Haste, ordenados por nombre. Equivale a sp_listar_items.',
    pipeline: [
      { $match: { abilityHaste: { $gt: 0 } } },
      { $project: { nombre: 1, imagenUrl: 1, abilityHaste: 1, habilidadEspecifica: 1 } },
      { $sort: { nombre: 1 } },
    ],
  },
  {
    nombre: 'v_runas_ability_haste',
    origen: 'runas',
    descripcion: 'Runas que otorgan Ability Haste, ordenadas por árbol y nombre. Equivale a sp_listar_runas.',
    pipeline: [
      { $match: { abilityHaste: { $gt: 0 } } },
      { $project: { nombre: 1, arbol: 1, imagenUrl: 1, abilityHaste: 1, habilidadEspecifica: 1 } },
      { $sort: { arbol: 1, nombre: 1 } },
    ],
  },
];

module.exports = { vistas };
