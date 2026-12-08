// Transformación de los datos de Data Dragon al modelo de datos de Recharge.
// Data Dragon no entrega el Ability Haste como un campo numérico: se lee desde la descripción
// (texto) de cada ítem y de cada runa, en inglés, que es el idioma con un formato estable.
const CDN = 'https://ddragon.leagueoflegends.com/cdn';
const CODIGOS = ['Q', 'W', 'E', 'R'];

// "<attention>20</attention> Ability Haste"  ->  20   (no captura "Ultimate Ability Haste")
const PATRON_ITEM = /<attention>\s*(\d+(?:\.\d+)?)\s*<\/attention>\s*Ability Haste/i;
// "+8 Ability Haste", "<scaleLevel>5 - 15</scaleLevel> Ability Haste"  ->  primer número antes del texto
const PATRON_RUNA = /(\d+(?:\.\d+)?)(?:\s*(?:-|to|–)\s*\d+(?:\.\d+)?)?\s*(?:<\/[^>]+>)?\s*(?:<[^>]+>)?\s*Ability Haste/i;

const extraerAbilityHasteItem = (html) => { const m = PATRON_ITEM.exec(html || ''); return m ? Number(m[1]) : null; };
const extraerAbilityHasteRuna = (txt) => { const m = PATRON_RUNA.exec(txt || ''); return m ? Number(m[1]) : null; };
const mencionaAbilityHaste = (txt) => /Ability Haste/i.test(txt || '');

function transformarCampeon(resumen, detalle, version) {
  const spells = (detalle && detalle.spells) || [];
  return {
    _id: resumen.id,
    nombre: resumen.name,
    titulo: resumen.title,
    imagenUrl: `${CDN}/${version}/img/champion/${resumen.image.full}`,
    version,
    habilidades: spells.slice(0, 4).map((s, i) => ({
      codigo: CODIGOS[i],
      nombre: s.name,
      nivelMaximo: s.maxrank,
      cooldownPorNivel: s.cooldown,
    })),
  };
}

// itemsEn: ítems en inglés (para leer el Ability Haste). itemsLocal: mismos ítems en el idioma de la interfaz.
function transformarItems(itemsEn, itemsLocal, version, overrides = {}) {
  const docs = [];
  for (const [id, it] of Object.entries(itemsEn)) {
    if (!it.maps || it.maps['11'] !== true) continue;        // solo Grieta del Invocador
    if (it.gold && it.gold.purchasable === false) continue;  // solo ítems comprables
    const o = overrides[id] || {};
    if (o.excluir) continue;
    const ah = o.abilityHaste ?? extraerAbilityHasteItem(it.description);
    if (!ah) continue;
    docs.push({
      _id: id,
      nombre: ((itemsLocal[id] && itemsLocal[id].name) || it.name).trim(),
      imagenUrl: `${CDN}/${version}/img/item/${it.image.full}`,
      abilityHaste: ah,
      habilidadEspecifica: o.habilidadEspecifica ?? null,
      version,
    });
  }
  // Data Dragon repite algunos ítems con un id más largo; se conserva el de id menor (el de la tienda normal).
  const vistos = new Set();
  return docs
    .sort((a, b) => Number(a._id) - Number(b._id))
    .filter((d) => !vistos.has(d.nombre) && vistos.add(d.nombre));
}

// arbolesEn / arbolesLocal: contenido de runesReforged.json
function transformarRunas(arbolesEn, arbolesLocal, version, overrides = {}) {
  const docs = [];
  const pendientes = [];
  const nombresLocal = {};
  for (const arbol of arbolesLocal) {
    nombresLocal[`t${arbol.id}`] = arbol.name;
    for (const slot of arbol.slots) for (const r of slot.runes) nombresLocal[r.id] = r.name;
  }
  for (const arbol of arbolesEn) {
    for (const slot of arbol.slots) {
      for (const r of slot.runes) {
        const id = String(r.id);
        const texto = `${r.shortDesc || ''} ${r.longDesc || ''}`;
        const o = overrides[id] || {};
        if (o.excluir) continue;
        if (!mencionaAbilityHaste(texto) && o.abilityHaste === undefined) continue;
        const ah = o.abilityHaste ?? extraerAbilityHasteRuna(texto);
        if (!ah) { pendientes.push({ id, nombre: r.name, texto: texto.replace(/<[^>]+>/g, '').trim() }); continue; }
        docs.push({
          _id: id,
          nombre: nombresLocal[r.id] || r.name,
          arbol: nombresLocal[`t${arbol.id}`] || arbol.name,
          imagenUrl: `https://ddragon.leagueoflegends.com/cdn/img/${r.icon}`,
          abilityHaste: ah,
          habilidadEspecifica: o.habilidadEspecifica ?? null,
          version,
        });
      }
    }
  }
  return { docs, pendientes };
}

module.exports = {
  extraerAbilityHasteItem, extraerAbilityHasteRuna, mencionaAbilityHaste,
  transformarCampeon, transformarItems, transformarRunas,
};
