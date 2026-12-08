// Pruebas funcionales y de sistema (caja negra) de Recharge en un navegador real.
// Recorre la aplicación como un usuario: frontend + API + MongoDB funcionando juntos.
// Cada caso guarda una captura con fecha y hora en tests/evidencias/funcionales/.
//
// Requisitos (ver tests/plan-pruebas.md, sección "Cómo ejecutar"):
//   1. Base con datos de prueba: mongosh "<URI>" --eval "var BASE='recharge_prueba', DATOS_PRUEBA=true" --file db/script.js
//   2. API apuntando a esa base: MONGODB_DB=recharge_prueba npm start   (en server/)
//   3. Frontend: npm run dev   (en client/)
//   4. Aquí: npm install && npm test
// Variables opcionales: APP_URL, API_URL, CHROME_PATH (Chromium propio), SIN_IMAGENES=1 (sin acceso a Data Dragon).
import puppeteer from 'puppeteer';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const APP = process.env.APP_URL || 'http://localhost:5173';
const API = process.env.API_URL || 'http://localhost:3000';
const SALIDA = fileURLToPath(new URL('../evidencias/funcionales/', import.meta.url));
// PNG 1x1 para reemplazar las imágenes de Data Dragon cuando no hay acceso a internet.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPorbIGAAMOAU2fIL0dAAAAAElFTkSuQmCC', 'base64');

await mkdir(SALIDA, { recursive: true });
const navegador = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const log = [];
const anotar = (t) => { console.log(t); log.push(t); };
let total = 0, fallas = 0;

async function nuevaPagina({ ancho = 1366, alto = 900, bloquearApi = false } = {}) {
  const p = await navegador.newPage();
  await p.setViewport({ width: ancho, height: alto });
  await p.setRequestInterception(true);
  p.on('request', (r) => {
    if (bloquearApi && r.url().startsWith(API)) return r.abort();
    if (process.env.SIN_IMAGENES && r.url().includes('ddragon')) return r.respond({ status: 200, contentType: 'image/png', body: PNG });
    return r.continue();
  });
  return p;
}

// Agrega a la captura una franja con el ID del caso y la fecha y hora de ejecución.
async function capturar(p, id) {
  await p.evaluate((texto) => {
    const s = document.createElement('div');
    s.textContent = texto;
    s.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:9999;background:#000c;color:#fff;font:12px monospace;padding:4px 8px;border-radius:4px';
    document.body.appendChild(s);
  }, `${id} · ${new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago' })}`);
  await p.screenshot({ path: `${SALIDA}${id}.png` });
}

async function caso(id, hu, nombre, fn) {
  total++;
  try {
    const detalle = await fn();
    anotar(`[OK]    ${id} (${hu}) ${nombre}${detalle ? ` — ${detalle}` : ''}`);
  } catch (e) {
    fallas++;
    anotar(`[FALLA] ${id} (${hu}) ${nombre} — ${e.message}`);
  }
}
const esperar = (cond, msg) => { if (!cond) throw new Error(msg); };
const textos = (p, sel) => p.$$eval(sel, (e) => e.map((x) => x.textContent.trim()));
const abrir = async (p) => { await p.goto(APP, { waitUntil: 'networkidle0' }); await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle0' }); };
const elegir = async (p, nombre) => {
  const botones = await p.$$('.campeon');
  for (const b of botones) if ((await b.evaluate((x) => x.textContent.trim())) === nombre) { await b.click(); break; }
  await p.waitForSelector('.tabla');
};
const ficha = async (p, seccion, nombre) => {
  const fichas = await p.$$(`section[aria-label="${seccion}"] .ficha`);
  for (const f of fichas) if ((await f.$eval('.ficha-nombre', (x) => x.textContent)) === nombre) return f;
  throw new Error(`no existe la ficha ${nombre}`);
};
// Selecciona el texto del campo y lo reemplaza, como haría un usuario (sin pasar por un campo vacío intermedio).
const escribirAh = async (p, valor) => {
  await p.click('.campo-ah input', { clickCount: 3 });
  if (valor) await p.keyboard.type(valor); else await p.keyboard.press('Backspace');
};
const celda = (p, fila, col) => p.$eval(`.tabla tbody tr:nth-child(${fila}) td:nth-of-type(${col}) strong`, (e) => e.textContent.trim());
const ahColumnas = (p) => textos(p, '.tabla thead .ah');

anotar(`=== Pruebas funcionales de Recharge — ${new Date().toISOString()} — ${APP} ===`);
const p = await nuevaPagina();
await abrir(p);

await caso('CF-01', 'HU-001', 'El listado muestra imagen y nombre de cada campeón', async () => {
  const nombres = await textos(p, '.campeon span');
  esperar(nombres.length === 3 && (await p.$$('.campeon img')).length === 3, `se esperaban 3 campeones, hay ${nombres.length}`);
  await capturar(p, 'CF-01'); return nombres.join(', ');
});
await caso('CF-02', 'HU-001', 'Si la API no responde se muestra un error sin bloquear la interfaz', async () => {
  const q = await nuevaPagina({ bloquearApi: true });
  await q.goto(APP, { waitUntil: 'networkidle0' });
  const errores = await textos(q, '.estado-error');
  esperar(errores.some((t) => t.includes('No se pudo cargar la lista de campeones')), 'no apareció el mensaje de error');
  esperar(await q.$('input[type=search]'), 'la interfaz quedó bloqueada');
  await capturar(q, 'CF-02'); await q.close(); return errores[0];
});
await caso('CF-03', 'HU-002', 'La búsqueda filtra sin distinguir mayúsculas', async () => {
  await p.type('input[type=search]', 'AH');
  const n = await textos(p, '.campeon span');
  esperar(n.length === 1 && n[0] === 'Ahri', `resultado: ${n}`);
  await capturar(p, 'CF-03'); return '"AH" → Ahri';
});
await caso('CF-04', 'HU-002', 'Sin coincidencias muestra "Sin resultados" y caracteres especiales no rompen la búsqueda', async () => {
  await p.click('input[type=search]', { clickCount: 3 }); await p.type('input[type=search]', '.*');
  const msg = await p.$eval('.lista .estado', (e) => e.textContent);
  esperar(msg.includes('Sin resultados'), 'no mostró "Sin resultados"');
  await capturar(p, 'CF-04');
  await p.click('input[type=search]', { clickCount: 3 }); await p.keyboard.press('Backspace');
  esperar((await textos(p, '.campeon span')).length === 3, 'al borrar no volvió el listado completo');
  return '".*" → Sin resultados; al borrar vuelven los 3';
});
await caso('CF-05', 'HU-003', 'Seleccionar un campeón muestra su detalle en la misma página y otro lo reemplaza', async () => {
  const url = p.url();
  await elegir(p, 'Garen');
  esperar((await p.$eval('.cabecera-campeon h2', (e) => e.textContent)) === 'Garen', 'no mostró a Garen');
  await elegir(p, 'Ahri');
  esperar((await p.$eval('.cabecera-campeon h2', (e) => e.textContent)) === 'Ahri' && p.url() === url, 'no reemplazó el detalle o cambió la página');
  await capturar(p, 'CF-05'); return 'Garen → Ahri, misma URL';
});
await caso('CF-06', 'HU-004', 'La tabla muestra Q, W, E y R por nivel y un cooldown igual en todos los niveles una sola vez', async () => {
  const cab = await textos(p, '.tabla thead .codigo');
  const unicos = await p.$$eval('.tabla td.unico', (e) => e.length);
  esperar(cab.join('') === 'QWER' && unicos === 2, `columnas ${cab}, celdas únicas ${unicos}`);
  esperar((await celda(p, 1, 2)) === '12 s' && (await textos(p, '.tabla tbody tr')).length === 5, 'cooldown o niveles inesperados');
  await capturar(p, 'CF-06'); return 'Ahri: 5 niveles, Q y E con valor único';
});
await caso('CF-07', 'HU-004', 'Un campeón con 6 niveles muestra las 6 filas', async () => {
  await elegir(p, 'Jayce');
  const filas = (await textos(p, '.tabla tbody tr')).length;
  esperar(filas === 6, `filas: ${filas}`);
  await capturar(p, 'CF-07'); await elegir(p, 'Ahri'); return 'Jayce: 6 niveles';
});
await caso('CF-08', 'HU-005', 'Con 100 de Ability Haste, W nivel 1 pasa de 12 s a 6 s', async () => {
  await escribirAh(p, '100');
  const v = await celda(p, 1, 2);
  esperar(v === '6 s', `W nivel 1 = ${v}`);
  await capturar(p, 'CF-08'); return 'CD real = 12 / (1 + 100/100) = 6 s';
});
await caso('CF-09', 'HU-005', 'Valores no numéricos o negativos muestran un aviso y no recalculan', async () => {
  for (const malo of ['-5', 'abc']) {
    await escribirAh(p, malo);
    const ayuda = await p.$eval('#ayuda-ah', (e) => ({ t: e.textContent, err: e.classList.contains('ayuda-error') }));
    esperar(ayuda.err, `"${malo}" no mostró aviso`);
    esperar((await celda(p, 1, 2)) === '6 s', `"${malo}" cambió el cálculo`);
  }
  await capturar(p, 'CF-09'); return '"-5" y "abc" rechazados; se mantiene el último valor válido';
});
await caso('CF-10', 'HU-005', 'Campo vacío equivale a 0: se muestran los cooldowns base', async () => {
  await escribirAh(p, '');
  esperar((await celda(p, 1, 2)) === '12 s', 'no volvió al valor base');
  await capturar(p, 'CF-10'); return 'W nivel 1 = 12 s';
});
await caso('CF-11', 'HU-010', 'Los ítems muestran imagen, nombre, Ability Haste y la habilidad a la que aplican', async () => {
  const fichas = await textos(p, 'section[aria-label="Ítems con Ability Haste"] .ficha');
  esperar(fichas.length === 7 && fichas.some((t) => t.includes('solo R')), 'faltan ítems o el alcance');
  await capturar(p, 'CF-11'); return `${fichas.length} ítems, uno marcado "solo R"`;
});
await caso('CF-12', 'HU-011', 'Se pueden elegir hasta 6 ítems; el séptimo se bloquea con un aviso', async () => {
  const sec = 'Ítems con Ability Haste';
  for (const n of [3, 4, 5, 6, 7]) await (await ficha(p, sec, `Ítem de prueba ${n}`)).click();
  await (await ficha(p, sec, 'Ítem de prueba general')).click();
  const contador = await p.$eval(`section[aria-label="${sec}"] .contador`, (e) => e.textContent);
  const septimo = await (await ficha(p, sec, 'Ítem de prueba solo R')).evaluate((b) => b.disabled);
  const aviso = await p.$eval(`section[aria-label="${sec}"] .aviso`, (e) => e.textContent).catch(() => '');
  esperar(contador === '6 / 6' && septimo && aviso.includes('máximo de 6'), `contador ${contador}, bloqueado ${septimo}`);
  await capturar(p, 'CF-12');
  await p.click(`section[aria-label="${sec}"] .enlace`);
  return 'contador 6 / 6, séptimo deshabilitado y aviso visible';
});
await caso('CF-13', 'HU-012', 'Una runa con alcance "básicas" se suma a Q, W y E, pero no a la R', async () => {
  await (await ficha(p, 'Runas con Ability Haste', 'Runa de prueba básicas')).click();
  const ah = await ahColumnas(p);
  esperar(ah.join('|') === '10 AH|10 AH|10 AH|0 AH', `AH por columna: ${ah}`);
  await capturar(p, 'CF-13'); return ah.join(', ');
});
await caso('CF-14', 'HU-013', 'Se suman manual, ítems y runas: 20 manual + ítem 20 + ítem 15 solo R + runa 10 básicas', async () => {
  await escribirAh(p, '20');
  await (await ficha(p, 'Ítems con Ability Haste', 'Ítem de prueba general')).click();
  await (await ficha(p, 'Ítems con Ability Haste', 'Ítem de prueba solo R')).click();
  const ah = await ahColumnas(p);
  const r1 = await celda(p, 1, 4);
  esperar(ah.join('|') === '50 AH|50 AH|50 AH|55 AH' && r1 === '64.52 s', `AH ${ah}, R nivel 1 ${r1}`);
  await capturar(p, 'CF-14'); return `Q/W/E 50 AH, R 55 AH; R nivel 1 = 100 / 1,55 = ${r1}`;
});
await caso('CF-15', 'HU-014', 'El tema cambia al instante y se mantiene al volver a abrir', async () => {
  await p.click('.boton-tema');
  esperar((await p.$eval('html', (e) => e.dataset.tema)) === 'claro', 'no cambió a claro');
  await p.reload({ waitUntil: 'networkidle0' });
  esperar((await p.$eval('html', (e) => e.dataset.tema)) === 'claro', 'no se mantuvo al recargar');
  await elegir(p, 'Ahri'); await capturar(p, 'CF-15');
  await p.click('.boton-tema'); return 'oscuro → claro, se mantiene tras recargar';
});
await caso('CF-16', 'HU-015', 'En celular (390 px) no hay desborde horizontal', async () => {
  const q = await nuevaPagina({ ancho: 390, alto: 844 });
  await q.goto(APP, { waitUntil: 'networkidle0' });
  await elegir(q, 'Ahri');
  const desborde = await q.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  esperar(!desborde, 'hay desborde horizontal');
  await capturar(q, 'CF-16'); await q.close(); return 'sin desborde';
});
await caso('CF-17', 'HU-017', 'La API rechaza un identificador inválido sin llegar a la base de datos', async () => {
  const r = await fetch(`${API}/campeones/ab$c`);
  const cuerpo = await r.json();
  esperar(r.status === 400 && cuerpo.error === 'Identificador inválido', `respuesta ${r.status} ${JSON.stringify(cuerpo)}`);
  const q = await nuevaPagina(); await q.goto(`${API}/campeones/ab$c`); await capturar(q, 'CF-17'); await q.close();
  return `400 ${JSON.stringify(cuerpo)}`;
});

anotar(`=== Resumen: ${total} casos, ${total - fallas} OK, ${fallas} FALLA ===`);
await writeFile(`${SALIDA}resultado.log`, log.join('\n') + '\n');
await navegador.close();
process.exit(fallas ? 1 : 0);
