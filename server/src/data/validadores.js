// Validación previa de los datos antes de escribirlos en la base (segunda línea de defensa,
// además del esquema de MongoDB). Cada función devuelve la lista de errores; vacía si el dato es válido.
const HABILIDADES = ['Q', 'W', 'E', 'R'];
const esTexto = (v) => typeof v === 'string' && v.trim().length > 0;
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);

function validarCampeon(c) {
  const e = [];
  if (!esTexto(c._id)) e.push('_id inválido');
  if (!esTexto(c.nombre)) e.push('nombre inválido');
  if (!esTexto(c.imagenUrl) || !c.imagenUrl.startsWith('https://')) e.push('imagenUrl inválida');
  if (!esTexto(c.version)) e.push('version inválida');
  if (!Array.isArray(c.habilidades) || c.habilidades.length !== 4) {
    e.push('debe tener exactamente 4 habilidades');
    return e;
  }
  c.habilidades.forEach((h, i) => {
    if (h.codigo !== HABILIDADES[i]) e.push(`habilidad ${i + 1}: código esperado ${HABILIDADES[i]}`);
    if (!esTexto(h.nombre)) e.push(`habilidad ${h.codigo}: nombre inválido`);
    if (!Number.isInteger(h.nivelMaximo) || h.nivelMaximo < 1 || h.nivelMaximo > 6) e.push(`habilidad ${h.codigo}: nivelMaximo inválido`);
    if (!Array.isArray(h.cooldownPorNivel) || h.cooldownPorNivel.length < 1) e.push(`habilidad ${h.codigo}: cooldownPorNivel vacío`);
    else if (!h.cooldownPorNivel.every((n) => esNumero(n) && n >= 0)) e.push(`habilidad ${h.codigo}: cooldownPorNivel con valores no numéricos o negativos`);
  });
  return e;
}

function validarAbilityHaste(d, extra = []) {
  const e = [];
  if (!esTexto(d._id)) e.push('_id inválido');
  if (!esTexto(d.nombre)) e.push('nombre inválido');
  if (!esTexto(d.imagenUrl) || !d.imagenUrl.startsWith('https://')) e.push('imagenUrl inválida');
  if (!esTexto(d.version)) e.push('version inválida');
  if (!esNumero(d.abilityHaste) || d.abilityHaste <= 0) e.push('abilityHaste debe ser un número mayor que 0');
  if (d.habilidadEspecifica !== null && d.habilidadEspecifica !== 'basicas' && !HABILIDADES.includes(d.habilidadEspecifica)) e.push('habilidadEspecifica inválida');
  for (const campo of extra) if (!esTexto(d[campo])) e.push(`${campo} inválido`);
  return e;
}

const validarItem = (i) => validarAbilityHaste(i);
const validarRuna = (r) => validarAbilityHaste(r, ['arbol']);

module.exports = { validarCampeon, validarItem, validarRuna };
