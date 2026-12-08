// Esquemas de la base de datos: reglas de validación ($jsonSchema) e índices de cada colección.
// MongoDB rechaza cualquier documento que no cumpla estas reglas (integridad a nivel de base de datos).
const HABILIDADES = ['Q', 'W', 'E', 'R'];

const campeones = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', 'nombre', 'imagenUrl', 'habilidades', 'version'],
      additionalProperties: false,
      properties: {
        _id: { bsonType: 'string', minLength: 1, maxLength: 40, description: 'Identificador de Data Dragon' },
        nombre: { bsonType: 'string', minLength: 1 },
        titulo: { bsonType: 'string' },
        imagenUrl: { bsonType: 'string', pattern: '^https://' },
        version: { bsonType: 'string', minLength: 1 },
        habilidades: {
          bsonType: 'array',
          minItems: 4,
          maxItems: 4,
          items: {
            bsonType: 'object',
            required: ['codigo', 'nombre', 'nivelMaximo', 'cooldownPorNivel'],
            additionalProperties: false,
            properties: {
              codigo: { enum: HABILIDADES },
              nombre: { bsonType: 'string', minLength: 1 },
              nivelMaximo: { bsonType: 'int', minimum: 1, maximum: 6 },
              cooldownPorNivel: { bsonType: 'array', minItems: 1, items: { bsonType: 'number', minimum: 0 } },
            },
          },
        },
      },
    },
  },
  indices: [{ clave: { nombre: 1 }, opciones: { name: 'idx_campeones_nombre' } }],
};

const propiedadesAbilityHaste = {
  _id: { bsonType: 'string', minLength: 1 },
  nombre: { bsonType: 'string', minLength: 1 },
  imagenUrl: { bsonType: 'string', pattern: '^https://' },
  version: { bsonType: 'string', minLength: 1 },
  abilityHaste: { bsonType: 'number', minimum: 0, exclusiveMinimum: true },
  habilidadEspecifica: { enum: [...HABILIDADES, 'basicas', null], description: "Null: todas. 'basicas': solo Q, W y E" },
};

const items = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', 'nombre', 'imagenUrl', 'abilityHaste', 'habilidadEspecifica', 'version'],
      additionalProperties: false,
      properties: { ...propiedadesAbilityHaste },
    },
  },
  indices: [{ clave: { nombre: 1 }, opciones: { name: 'idx_items_nombre' } }],
};

const runas = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', 'nombre', 'arbol', 'imagenUrl', 'abilityHaste', 'habilidadEspecifica', 'version'],
      additionalProperties: false,
      properties: { ...propiedadesAbilityHaste, arbol: { bsonType: 'string', minLength: 1 } },
    },
  },
  indices: [{ clave: { nombre: 1 }, opciones: { name: 'idx_runas_nombre' } }],
};

const metadatos = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['_id', 'version', 'fechaCarga', 'totales'],
      properties: {
        _id: { bsonType: 'string' },
        version: { bsonType: 'string' },
        fechaCarga: { bsonType: 'date' },
        totales: { bsonType: 'object' },
      },
    },
  },
  indices: [],
};

module.exports = { HABILIDADES, colecciones: { campeones, items, runas, metadatos } };
