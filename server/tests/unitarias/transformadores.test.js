const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('../../src/data/transformadores');
const f = require('../fixtures/ddragon');

test('extrae el Ability Haste de la descripción de un ítem', () => {
  assert.equal(t.extraerAbilityHasteItem('<stats><attention>20</attention> Ability Haste</stats>'), 20);
});

test('no confunde el Ultimate Ability Haste ni los ítems sin Ability Haste', () => {
  assert.equal(t.extraerAbilityHasteItem('<attention>10</attention> Ultimate Ability Haste'), null);
  assert.equal(t.extraerAbilityHasteItem('<attention>25</attention> Move Speed'), null);
  assert.equal(t.extraerAbilityHasteItem(undefined), null);
});

test('transforma un campeón con sus 4 habilidades y cooldowns por nivel', () => {
  const c = t.transformarCampeon(f.listado.Ahri, f.detalles.Ahri, f.version);
  assert.equal(c._id, 'Ahri');
  assert.equal(c.imagenUrl, 'https://ddragon.leagueoflegends.com/cdn/99.1.1/img/champion/Ahri.png');
  assert.deepEqual(c.habilidades.map((h) => h.codigo), ['Q', 'W', 'E', 'R']);
  assert.deepEqual(c.habilidades[3].cooldownPorNivel, [100, 85, 70]);
  assert.equal(c.habilidades[3].nivelMaximo, 3);
});

test('filtra los ítems: solo Grieta del Invocador, comprables y con Ability Haste', () => {
  const docs = t.transformarItems(f.itemsEn, f.itemsLocal, f.version);
  assert.deepEqual(docs.map((d) => d._id).sort(), ['3100', '3101']);
  const zeta = docs.find((d) => d._id === '3100');
  assert.equal(zeta.nombre, 'Ítem Zeta');
  assert.equal(zeta.abilityHaste, 20);
  assert.equal(zeta.habilidadEspecifica, null);
});

test('los overrides permiten excluir un ítem o marcar una habilidad específica', () => {
  const docs = t.transformarItems(f.itemsEn, f.itemsLocal, f.version, { 3101: { excluir: true }, 3100: { habilidadEspecifica: 'R' } });
  assert.deepEqual(docs.map((d) => d._id), ['3100']);
  assert.equal(docs[0].habilidadEspecifica, 'R');
});

test('transforma las runas y separa las que no tienen un valor claro', () => {
  const { docs, pendientes } = t.transformarRunas(f.runasEn, f.runasLocal, f.version);
  assert.deepEqual(docs.map((d) => [d._id, d.abilityHaste, d.arbol]), [['8001', 5, 'Precisión'], ['8101', 8, 'Dominación']]);
  assert.deepEqual(pendientes.map((p) => p.id), ['8002']);
});

test('un override de runa resuelve una runa pendiente', () => {
  const { docs, pendientes } = t.transformarRunas(f.runasEn, f.runasLocal, f.version, { 8002: { abilityHaste: 6 } });
  assert.equal(pendientes.length, 0);
  assert.equal(docs.find((d) => d._id === '8002').abilityHaste, 6);
});

test('elimina los ítems duplicados (conserva el id menor) y recorta los nombres', () => {
  const docs = t.transformarItems(f.itemsEn, f.itemsLocal, f.version);
  const zetas = docs.filter((d) => d.nombre === 'Ítem Zeta');
  assert.equal(zetas.length, 1);
  assert.equal(zetas[0]._id, '3100');
  assert.equal(zetas[0].abilityHaste, 20);
  assert.ok(docs.some((d) => d.nombre === 'Ítem Alfa'));
});

test('acepta habilidades con 6 rangos (por ejemplo, Jayce o Udyr)', () => {
  const { validarCampeon } = require('../../src/data/validadores');
  const c = t.transformarCampeon(f.listado.Ahri, f.detalles.Ahri, f.version);
  c.habilidades[0].nivelMaximo = 6;
  c.habilidades[0].cooldownPorNivel = [8, 7, 6, 5, 4, 3];
  assert.deepEqual(validarCampeon(c), []);
});
