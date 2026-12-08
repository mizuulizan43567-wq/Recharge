// Cliente HTTP de Data Dragon (datos estáticos del juego publicados por Riot Games).
const BASE = 'https://ddragon.leagueoflegends.com';

async function pedirJson(url, reintentos = 3) {
  let ultimoError;
  for (let intento = 1; intento <= reintentos; intento++) {
    try {
      const resp = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return await resp.json();
    } catch (err) {
      ultimoError = err;
      await new Promise((r) => setTimeout(r, 400 * intento));
    }
  }
  throw new Error(`No se pudo obtener ${url}: ${ultimoError.message}`);
}

const ddragon = {
  async ultimaVersion() { return (await pedirJson(`${BASE}/api/versions.json`))[0]; },
  async campeones(version, locale) { return (await pedirJson(`${BASE}/cdn/${version}/data/${locale}/champion.json`)).data; },
  async detalleCampeon(version, locale, id) {
    return (await pedirJson(`${BASE}/cdn/${version}/data/${locale}/champion/${id}.json`)).data[id];
  },
  async items(version, locale) { return (await pedirJson(`${BASE}/cdn/${version}/data/${locale}/item.json`)).data; },
  async runas(version, locale) { return pedirJson(`${BASE}/cdn/${version}/data/${locale}/runesReforged.json`); },
};

module.exports = { ddragon };
