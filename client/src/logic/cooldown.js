// Lógica del cálculo de cooldown (HU-005 y HU-013). Funciones puras: no dependen de React ni de la API.
export const MAX_ITEMS = 6;

// Fórmula oficial: el Ability Haste reduce el cooldown de forma decreciente.
export function cooldownReal(cooldownBase, abilityHaste) {
  return cooldownBase / (1 + abilityHaste / 100);
}

// ¿Una fuente de Ability Haste aplica a esta habilidad?  null = todas, 'basicas' = Q, W y E, 'Q'..'R' = solo esa.
function aplica(alcance, codigo) {
  if (alcance == null) return true;
  if (alcance === 'basicas') return codigo !== 'R';
  return alcance === codigo;
}

// Suma el Ability Haste manual más el de los ítems y runas que aplican a la habilidad indicada.
export function abilityHasteTotal(codigo, manual, items = [], runas = []) {
  return [...items, ...runas].reduce(
    (total, f) => (aplica(f.habilidadEspecifica, codigo) ? total + f.abilityHaste : total),
    manual,
  );
}

// Valida lo que el usuario escribe en el campo de Ability Haste.
export function validarAbilityHaste(texto) {
  const limpio = String(texto ?? '').trim();
  if (limpio === '') return { ok: true, valor: 0 };
  const n = Number(limpio);
  if (!Number.isFinite(n) || n < 0) return { ok: false, mensaje: 'Ingresa un número mayor o igual a 0' };
  return { ok: true, valor: n };
}

// Muestra los segundos con hasta 2 decimales, sin ceros sobrantes (10 -> "10", 7.5 -> "7.5").
export const formatearSegundos = (s) => String(Number(s.toFixed(2)));

// Búsqueda por nombre: parcial, sin distinguir mayúsculas ni tildes, y siempre como texto plano.
const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function filtrarCampeones(campeones, texto) {
  const q = normalizar(texto.trim());
  return q ? campeones.filter((c) => normalizar(c.nombre).includes(q)) : campeones;
}
