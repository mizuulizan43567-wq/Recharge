// Datos de prueba con la misma forma que las respuestas de Data Dragon. Los valores son inventados:
// sirven para probar el código sin conexión a internet y no representan datos reales del juego.
const version = '99.1.1';
const spell = (name, cooldown, maxrank = 5) => ({ id: name, name, maxrank, cooldown });
const resumen = (id, name, title) => ({ id, name, title, image: { full: `${id}.png` } });

const listado = {
  Garen: resumen('Garen', 'Garen', 'el Poder de Demacia'),
  Ahri: resumen('Ahri', 'Ahri', 'la Zorra de Nueve Colas'),
  Lux: resumen('Lux', 'Lux', 'la Dama Luminosa'),
};
const detalles = {
  Ahri: { spells: [spell('Orbe', [7, 7, 7, 7, 7]), spell('Fuego', [12, 11, 10, 9, 8]), spell('Encanto', [14, 14, 14, 14, 14]), spell('Carga', [100, 85, 70], 3)] },
  Garen: { spells: [spell('Golpe', [8, 7, 6, 5, 4]), spell('Valor', [24, 22, 20, 18, 16]), spell('Juicio', [9, 9, 9, 9, 9]), spell('Justicia', [120, 100, 80], 3)] },
  Lux: { spells: [spell('Ligadura', [11, 10.5, 10, 9.5, 9]), spell('Barrera', [14, 13, 12, 11, 10]), spell('Singularidad', [10, 9.5, 9, 8.5, 8]), spell('Chispa final', [60, 50, 40], 3)] },
};

const item = (name, description, extra = {}) => ({ name, description, image: { full: `${name}.png` }, maps: { 11: true }, gold: { purchasable: true }, ...extra });
const ah = (n) => `<mainText><stats><attention>65</attention> Ability Power<br><attention>${n}</attention> Ability Haste</stats></mainText>`;
const itemsEn = {
  1001: item('Boots', '<mainText><stats><attention>25</attention> Move Speed</stats></mainText>'),
  3100: item('Zeta Item', ah(20)),
  3101: item('Alfa Item', ah(25)),
  323100: item('Zeta Item', ah(25)),
  3102: item('Ultimate Item', '<mainText><stats><attention>10</attention> Ultimate Ability Haste</stats></mainText>'),
  9000: item('Otro Mapa', ah(30), { maps: { 11: false } }),
  9001: item('No Comprable', ah(30), { gold: { purchasable: false } }),
};
const itemsLocal = { 3100: { name: 'Ítem Zeta' }, 3101: { name: 'Ítem Alfa ' }, 323100: { name: 'Ítem Zeta' } };

const runa = (id, name, shortDesc) => ({ id, key: name, name, icon: `perk-images/${id}.png`, shortDesc, longDesc: '' });
const runasEn = [
  { id: 8000, name: 'Precision', slots: [{ runes: [
    runa(8001, 'Rune A', 'Gain <scaleLevel>5 - 15</scaleLevel> Ability Haste.'),
    runa(8002, 'Rune B', 'Your Ability Haste increases while in combat.'),
    runa(8003, 'Rune C', 'Deal extra damage.'),
  ] }] },
  { id: 8100, name: 'Domination', slots: [{ runes: [runa(8101, 'Rune D', '+<tag>8</tag> Ability Haste')] }] },
];
const runasLocal = [
  { id: 8000, name: 'Precisión', slots: [{ runes: [{ id: 8001, name: 'Runa A' }, { id: 8002, name: 'Runa B' }, { id: 8003, name: 'Runa C' }] }] },
  { id: 8100, name: 'Dominación', slots: [{ runes: [{ id: 8101, name: 'Runa D' }] }] },
];

// Fuente falsa con la misma interfaz que src/data/ddragon.js
const crearFuente = (v = version) => ({
  ultimaVersion: async () => v,
  campeones: async () => listado,
  detalleCampeon: async (_v, _l, id) => detalles[id],
  items: async (_v, locale) => (locale === 'en_US' ? itemsEn : itemsLocal),
  runas: async (_v, locale) => (locale === 'en_US' ? runasEn : runasLocal),
});

module.exports = { version, listado, detalles, itemsEn, itemsLocal, runasEn, runasLocal, crearFuente };
