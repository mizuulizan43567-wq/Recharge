// npm run db:seed          ->  descarga el catálogo desde Data Dragon y lo despliega en MongoDB.
// npm run db:seed:prueba   ->  solo descarga y muestra qué se cargaría (no escribe nada).
// Opciones: --dry-run  --limit=10  --version=15.1.1
const fs = require('fs');
const path = require('path');
const { leerVariables } = require('../src/config/env');
const { conectar } = require('../src/config/mongo');
const { ddragon } = require('../src/data/ddragon');
const { ejecutarCarga } = require('../src/data/carga');

const args = process.argv.slice(2);
const opt = (nombre) => (args.find((a) => a.startsWith(`--${nombre}=`)) || '').split('=')[1];
const simulacion = args.includes('--dry-run');

(async () => {
  const cfg = leerVariables(simulacion ? [] : ['MONGODB_URI_CARGA']);
  const overrides = JSON.parse(fs.readFileSync(path.join(__dirname, '../db/datos/overrides.json'), 'utf8'));
  let cliente, db;
  if (!simulacion) ({ cliente, db } = await conectar(cfg.uriCarga, cfg.baseDatos));
  try {
    const r = await ejecutarCarga({
      fuente: ddragon, db,
      opciones: { locale: cfg.localeDdragon, simulacion, overrides, limite: Number(opt('limit')) || 0, version: opt('version'), log: (m) => console.log(m) },
    });
    console.log('\nTotales:', r.totales);
    if (simulacion) {
      console.log('\nÍtems con Ability Haste detectados:');
      r.items.forEach((i) => console.log(` - ${i.nombre}: ${i.abilityHaste}`));
      console.log('\nRunas con Ability Haste detectadas:');
      r.runas.forEach((x) => console.log(` - ${x.nombre} [${x._id}] (${x.arbol}): ${x.abilityHaste}${x.habilidadEspecifica ? ` (solo ${x.habilidadEspecifica})` : ''}`));
    }
    if (r.avisos.length) {
      console.log('\nAvisos:');
      r.avisos.forEach((a) => console.log(` - ${a}`));
    }
    if (r.runasPendientes.length) {
      console.log('\nRunas que mencionan Ability Haste sin un valor numérico claro (agrégalas a db/datos/overrides.json si corresponde):');
      r.runasPendientes.forEach((p) => console.log(` - ${p.nombre} (${p.id}): ${p.texto.slice(0, 120)}`));
    }
    if (r.errores.length) {
      console.log(`\nDatos descartados por no cumplir las validaciones: ${r.errores.length}`);
      r.errores.slice(0, 10).forEach((e) => console.log(` - ${e.tipo} ${e.id}: ${e.problemas.join('; ')}`));
    }
    console.log(r.escrito ? `\nDespliegue: ${JSON.stringify(r.despliegue)}` : '\n(Modo de prueba: no se escribió nada en la base de datos.)');
  } finally {
    if (cliente) await cliente.close();
  }
})().catch((err) => { console.error('Error:', err.message); process.exit(1); });
