const test = require('node:test');
const assert = require('node:assert/strict');
const { validarCampeon, validarItem, validarRuna } = require('../../src/data/validadores');
const t = require('../../src/data/transformadores');
const f = require('../fixtures/ddragon');

const campeonValido = () => t.transformarCampeon(f.listado.Ahri, f.detalles.Ahri, f.version);

test('acepta un campeón válido', () => assert.deepEqual(validarCampeon(campeonValido()), []));

test('rechaza un campeón con menos de 4 habilidades', () => {
  const c = campeonValido(); c.habilidades.pop();
  assert.match(validarCampeon(c)[0], /4 habilidades/);
});

test('rechaza cooldowns negativos o no numéricos', () => {
  const c = campeonValido(); c.habilidades[0].cooldownPorNivel = [5, -1];
  assert.match(validarCampeon(c).join(), /no numéricos o negativos/);
  c.habilidades[0].cooldownPorNivel = ['a'];
  assert.match(validarCampeon(c).join(), /no numéricos o negativos/);
});

test('rechaza un nivel máximo fuera de rango y una imagen sin https', () => {
  const c = campeonValido(); c.habilidades[0].nivelMaximo = 7; c.imagenUrl = 'http://x/y.png';
  const e = validarCampeon(c).join();
  assert.match(e, /nivelMaximo/);
  assert.match(e, /imagenUrl/);
});

test('valida ítems y runas con Ability Haste', () => {
  const item = t.transformarItems(f.itemsEn, f.itemsLocal, f.version)[0];
  assert.deepEqual(validarItem(item), []);
  assert.match(validarItem({ ...item, abilityHaste: 0 }).join(), /mayor que 0/);
  assert.match(validarItem({ ...item, habilidadEspecifica: 'Z' }).join(), /habilidadEspecifica/);
  const runa = t.transformarRunas(f.runasEn, f.runasLocal, f.version).docs[0];
  assert.deepEqual(validarRuna(runa), []);
  assert.match(validarRuna({ ...runa, arbol: '' }).join(), /arbol/);
});

test("acepta el alcance 'basicas' (solo Q, W y E)", () => {
  const runa = { ...t.transformarRunas(f.runasEn, f.runasLocal, f.version).docs[0], habilidadEspecifica: 'basicas' };
  assert.deepEqual(validarRuna(runa), []);
});
