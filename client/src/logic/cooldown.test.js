// Pruebas unitarias de la lógica del cálculo (casos CP-01 a CP-05 de la estrategia de pruebas).
// Ejecutar con:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { cooldownReal, abilityHasteTotal, validarAbilityHaste, formatearSegundos, filtrarCampeones } from './cooldown.js';

test('CP-01: 10 s con 100 de Ability Haste da 5 s', () => {
  assert.equal(cooldownReal(10, 100), 5);
  assert.equal(cooldownReal(10, 0), 10);
});

test('CP-02: valores no numéricos o negativos no son válidos', () => {
  assert.equal(validarAbilityHaste('-5').ok, false);
  assert.equal(validarAbilityHaste('abc').ok, false);
  assert.equal(validarAbilityHaste('Infinity').ok, false);
});

test('CP-03: vacío equivale a 0 y un número válido se acepta', () => {
  assert.deepEqual(validarAbilityHaste(''), { ok: true, valor: 0 });
  assert.deepEqual(validarAbilityHaste(' 45 '), { ok: true, valor: 45 });
});

test('CP-04: 20 manual + ítem general 20 + runa de 10 solo para Q: Q usa 50 y W usa 40', () => {
  const items = [{ abilityHaste: 20, habilidadEspecifica: null }];
  const runas = [{ abilityHaste: 10, habilidadEspecifica: 'Q' }];
  assert.equal(abilityHasteTotal('Q', 20, items, runas), 50);
  assert.equal(abilityHasteTotal('W', 20, items, runas), 40);
});

test("el alcance 'basicas' aplica a Q, W y E, pero no a la R", () => {
  const runas = [{ abilityHaste: 15, habilidadEspecifica: 'basicas' }];
  assert.equal(abilityHasteTotal('E', 0, [], runas), 15);
  assert.equal(abilityHasteTotal('R', 0, [], runas), 0);
});

test('formatea los segundos con hasta 2 decimales', () => {
  assert.equal(formatearSegundos(10), '10');
  assert.equal(formatearSegundos(7.272727), '7.27');
});

test('búsqueda parcial, sin mayúsculas ni tildes, y con caracteres especiales como texto', () => {
  const lista = [{ nombre: 'Ahri' }, { nombre: 'Kayn' }, { nombre: 'Nunu y Willump' }, { nombre: 'Lux' }];
  assert.deepEqual(filtrarCampeones(lista, 'AH').map((c) => c.nombre), ['Ahri']);
  assert.deepEqual(filtrarCampeones(lista, 'willúmp').map((c) => c.nombre), ['Nunu y Willump']);
  assert.deepEqual(filtrarCampeones(lista, '.*'), []);
  assert.equal(filtrarCampeones(lista, '   ').length, 4);
});
