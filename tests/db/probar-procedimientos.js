// Prueba de los procedimientos de mantención (db/procedimientos.js) sobre una base de PRUEBA.
// Requiere haber creado la base con datos de prueba:
//   mongosh "<URI>" --eval "var BASE='recharge_prueba', DATOS_PRUEBA=true" --file db/script.js
// Ejecución:
//   mongosh "<URI>" --eval "var BASE='recharge_prueba'" --file tests/db/probar-procedimientos.js
// Nunca usar BASE='recharge': la prueba modifica y restaura datos.
if (typeof BASE === 'undefined' || BASE === 'recharge') throw new Error("Define BASE con una base de prueba, no 'recharge'");
load(__dirname + '/../../db/procedimientos.js');
const b = db.getSiblingDB(BASE);
let n = 0, fallas = 0;
const caso = (id, nombre, fn) => {
  n++;
  try { fn(); print(`[OK]    ${id} ${nombre}`); } catch (e) { fallas++; print(`[FALLA] ${id} ${nombre}: ${e.message}`); }
};
const esperar = (cond, msg) => { if (!cond) throw new Error(msg); };
const lanza = (fn) => { try { fn(); return false; } catch (e) { return true; } };

print(`\n=== Prueba de procedimientos de mantención — ${new Date().toISOString()} — base ${BASE} ===`);
caso('PM-01', 'rc_estadoCatalogo informa versión y totales', () => {
  const e = rc_estadoCatalogo();
  esperar(e.documentos.campeones === 3 && e.vistas.length === 4, 'totales o vistas inesperados');
});
caso('PM-02', 'rc_verificarIntegridad sin problemas en datos válidos', () => esperar(rc_verificarIntegridad().ok, 'reportó problemas'));
caso('PM-03', 'rc_verificarIntegridad detecta un duplicado insertado saltando la validación', () => {
  b.items.insertOne({ _id: 'dup', nombre: 'Ítem de prueba general', imagenUrl: 'https://x', abilityHaste: 1, habilidadEspecifica: null, version: 'prueba' }, { bypassDocumentValidation: true });
  const r = rc_verificarIntegridad();
  b.items.deleteOne({ _id: 'dup' });
  esperar(!r.ok && r.problemas.some((p) => p.includes('duplicados')), 'no detectó el duplicado');
});
caso('PM-04', 'rc_respaldarCatalogo copia las 4 colecciones', () => {
  const c = rc_respaldarCatalogo('prueba1');
  esperar(c.bak_campeones_prueba1 === 3 && c.bak_items_prueba1 === 7, 'copias incompletas');
});
caso('PM-05', 'rc_respaldarCatalogo rechaza un sufijo inválido', () => esperar(lanza(() => rc_respaldarCatalogo('a b$')), 'aceptó el sufijo'));
caso('PM-06', 'rc_actualizarAbilityHaste cambia el valor de una runa', () => {
  rc_actualizarAbilityHaste('runas', '9101', 12);
  esperar(b.v_runas_ability_haste.findOne({ _id: '9101' }).abilityHaste === 12, 'la vista no refleja el cambio');
});
caso('PM-07', 'rc_actualizarAbilityHaste rechaza valor 0, tipo inválido e id inexistente', () => {
  esperar(lanza(() => rc_actualizarAbilityHaste('runas', '9101', 0)), 'aceptó valor 0');
  esperar(lanza(() => rc_actualizarAbilityHaste('campeones', '9101', 5)), 'aceptó tipo campeones');
  esperar(lanza(() => rc_actualizarAbilityHaste('items', 'no-existe', 5)), 'aceptó id inexistente');
});
caso('PM-08', 'rc_restaurarCatalogo devuelve el valor respaldado', () => {
  rc_restaurarCatalogo('prueba1');
  esperar(b.runas.findOne({ _id: '9101' }).abilityHaste === 8, 'no restauró el valor original');
});
caso('PM-09', 'rc_restaurarCatalogo falla sin cambios si el respaldo no existe', () => {
  esperar(lanza(() => rc_restaurarCatalogo('noexiste')), 'no falló');
  esperar(b.campeones.countDocuments() === 3, 'cambió datos');
});
caso('PM-10', 'rc_recrearVistas repone una vista borrada', () => {
  b.v_items_ability_haste.drop();
  rc_recrearVistas();
  esperar(b.v_items_ability_haste.countDocuments() === 7, 'la vista no volvió');
});
caso('PM-11', 'rc_limpiarTemporales borra colecciones stg_*', () => {
  b.stg_items.insertOne({ _id: 'tmp' });
  esperar(rc_limpiarTemporales().includes('stg_items') && !b.getCollectionNames().includes('stg_items'), 'no borró stg_items');
});
caso('PM-12', 'rc_eliminarRespaldo borra las colecciones bak_*', () => {
  esperar(rc_eliminarRespaldo('prueba1').length === 4, 'no borró los 4 respaldos');
});
print(`\n=== Resumen: ${n} casos, ${n - fallas} OK, ${fallas} FALLA ===\n`);
if (fallas) quit(1);
