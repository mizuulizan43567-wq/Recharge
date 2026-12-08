// =============================================================================
// Recharge — Script de creación de la base de datos (MongoDB)
// -----------------------------------------------------------------------------
// Equivale al "script.sql" de un proyecto relacional. Recharge usa MongoDB Atlas,
// donde no se ejecuta SQL: este script se ejecuta con mongosh.
//
// Crea (o actualiza, si ya existen) en la base `recharge`:
//   - Colecciones con validación $jsonSchema estricta: campeones, items, runas, metadatos.
//   - Índices por nombre.
//   - Las 4 vistas de extracción (los "procedimientos almacenados" de lectura).
// Opcionalmente inserta un conjunto pequeño de DATOS DE PRUEBA.
//
// Uso (desde la raíz del repositorio, con el usuario de CARGA):
//   mongosh "<MONGODB_URI_CARGA>" --file db/script.js
// Con datos de prueba, en una base aparte:
//   mongosh "<MONGODB_URI_CARGA>" --eval "var BASE='recharge_prueba', DATOS_PRUEBA=true" --file db/script.js
//
// Los datos reales (173 campeones, 70 ítems, 5 runas) se cargan desde Data Dragon con:
//   cd server && npm run db:seed
//
// Es idempotente: se puede ejecutar varias veces sin perder datos.
// Las definiciones se leen de server/db/ para que el script y la API usen exactamente las mismas reglas.
// =============================================================================

const { colecciones } = require(__dirname + '/../server/db/esquemas.js');
const { vistas } = require(__dirname + '/../server/db/procedimientos.js');

const nombreBase = typeof BASE !== 'undefined' ? BASE : 'recharge';
const base = db.getSiblingDB(nombreBase);
const existe = (nombre) => base.getCollectionNames().includes(nombre);

print(`\n== Recharge: configurando la base "${nombreBase}" ==`);

// 1. Colecciones con validación e índices
for (const [nombre, def] of Object.entries(colecciones)) {
  const opciones = { validator: def.validator, validationLevel: 'strict', validationAction: 'error' };
  if (existe(nombre)) {
    base.runCommand({ collMod: nombre, ...opciones });
    print(`  colección ${nombre}: reglas actualizadas`);
  } else {
    base.createCollection(nombre, opciones);
    print(`  colección ${nombre}: creada`);
  }
  for (const idx of def.indices) print(`    índice ${base.getCollection(nombre).createIndex(idx.clave, idx.opciones)}`);
}

// 2. Vistas de extracción (se recrean para que siempre tengan la definición vigente)
for (const v of vistas) {
  if (existe(v.nombre)) base.getCollection(v.nombre).drop();
  base.createView(v.nombre, v.origen, v.pipeline);
  print(`  vista ${v.nombre}: creada sobre ${v.origen}`);
}

// 3. Datos de prueba (opcional). Valores ficticios, marcados con la versión "prueba".
if (typeof DATOS_PRUEBA !== 'undefined' && DATOS_PRUEBA) {
  if (base.campeones.countDocuments() > 0) {
    print('  datos de prueba: OMITIDOS, la colección campeones ya tiene datos');
  } else {
    const v = 'prueba';
    const img = (tipo, archivo) => `https://ddragon.leagueoflegends.com/cdn/16.23.1/img/${tipo}/${archivo}`;
    const h = (codigo, nombre, cds) => ({ codigo, nombre, nivelMaximo: NumberInt(cds.length), cooldownPorNivel: cds });
    base.campeones.insertMany([
      { _id: 'Ahri', nombre: 'Ahri', titulo: 'Campeón de prueba', imagenUrl: img('champion', 'Ahri.png'), version: v,
        habilidades: [h('Q', 'Habilidad Q', [7, 7, 7, 7, 7]), h('W', 'Habilidad W', [12, 11, 10, 9, 8]),
                      h('E', 'Habilidad E', [14, 14, 14, 14, 14]), h('R', 'Habilidad R', [100, 85, 70])] },
      { _id: 'Garen', nombre: 'Garen', titulo: 'Campeón de prueba', imagenUrl: img('champion', 'Garen.png'), version: v,
        habilidades: [h('Q', 'Habilidad Q', [8, 7, 6, 5, 4]), h('W', 'Habilidad W', [24, 22, 20, 18, 16]),
                      h('E', 'Habilidad E', [9, 9, 9, 9, 9]), h('R', 'Habilidad R', [120, 100, 80])] },
      { _id: 'Jayce', nombre: 'Jayce', titulo: 'Campeón de prueba con 6 niveles', imagenUrl: img('champion', 'Jayce.png'), version: v,
        habilidades: [h('Q', 'Habilidad Q', [8, 8, 8, 8, 8, 8]), h('W', 'Habilidad W', [10, 10, 10, 10, 10, 10]),
                      h('E', 'Habilidad E', [16, 16, 16, 16, 16, 16]), h('R', 'Habilidad R', [6])] },
    ]);
    // 7 ítems: permiten probar el límite de 6 espacios (CA-011.2) y el alcance "solo R" (CA-010.2).
    base.items.insertMany([
      { _id: '9001', nombre: 'Ítem de prueba general', imagenUrl: img('item', '3158.png'), abilityHaste: 20, habilidadEspecifica: null, version: v },
      { _id: '9002', nombre: 'Ítem de prueba solo R', imagenUrl: img('item', '3158.png'), abilityHaste: 15, habilidadEspecifica: 'R', version: v },
      ...[3, 4, 5, 6, 7].map((n) => ({ _id: `900${n}`, nombre: `Ítem de prueba ${n}`, imagenUrl: img('item', '3158.png'), abilityHaste: 10, habilidadEspecifica: null, version: v })),
    ]);
    base.runas.insertMany([
      { _id: '9101', nombre: 'Runa de prueba general', arbol: 'Prueba', imagenUrl: img('profileicon', '1.png'), abilityHaste: 8, habilidadEspecifica: null, version: v },
      { _id: '9102', nombre: 'Runa de prueba básicas', arbol: 'Prueba', imagenUrl: img('profileicon', '1.png'), abilityHaste: 10, habilidadEspecifica: 'basicas', version: v },
    ]);
    base.metadatos.replaceOne({ _id: 'catalogo' },
      { _id: 'catalogo', version: v, fechaCarga: new Date(), totales: { campeones: 3, items: 7, runas: 2 } }, { upsert: true });
    print('  datos de prueba: 3 campeones, 7 ítems y 2 runas insertados');
  }
}

print(`== Listo. Colecciones: ${base.getCollectionNames().filter((n) => !n.startsWith('system.')).sort().join(', ')} ==\n`);
