// HU-005 / HU-013 · funciones puras, sin React ni API (más fácil de testear)
export const MAX_ITEMS = 6;

export function cooldownReal(cooldownBase, abilityHaste) {
  return cooldownBase / (1 + abilityHaste / 100);
}

// alcance: null = todas, 'basicas' = Q/W/E, 'Q'..'R' = solo esa
function aplica(alcance, codigo) {
  if (alcance == null) return true;
  if (alcance === 'basicas') return codigo !== 'R';
  return alcance === codigo;
}

export function abilityHasteTotal(codigo, manual, items = [], runas = []) {
  return [...items, ...runas].reduce(
    (total, f) => (aplica(f.habilidadEspecifica, codigo) ? total + f.abilityHaste : total),
    manual,
  );
}

export function validarAbilityHaste(texto) {
  const limpio = String(texto ?? '').trim();
  if (limpio === '') return { ok: true, valor: 0 };
  const n = Number(limpio);
  if (!Number.isFinite(n) || n < 0) return { ok: false, mensaje: 'Ingresa un número mayor o igual a 0' };
  return { ok: true, valor: n };
}

// 10 -> "10", 7.5 -> "7.5"
export const formatearSegundos = (s) => String(Number(s.toFixed(2)));

// sin mayúsculas ni tildes; el texto nunca se usa como regex
const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function filtrarCampeones(campeones, texto) {
  const q = normalizar(texto.trim());
  return q ? campeones.filter((c) => normalizar(c.nombre).includes(q)) : campeones;
}
