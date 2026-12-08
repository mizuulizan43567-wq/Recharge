# Plan de pruebas — Recharge

Este plan define qué se prueba, cómo y con qué criterio se aprueba. Los resultados de su ejecución están en [resultados.md](resultados.md) y la evidencia en [evidencias/](evidencias/).

## 1. Objetivo

Verificar que Recharge cumple sus requerimientos funcionales (RF01 a RF05) y los criterios de aceptación de sus historias de usuario. El foco está en la integridad del cálculo, porque es el riesgo principal del sistema: un cooldown mal calculado no se nota y el usuario toma una decisión equivocada.

## 2. Alcance

| Incluido | Excluido |
|---|---|
| Lógica de cálculo del frontend (fórmula, suma de Ability Haste, validaciones) | Valores de Data Dragon: se toman como fuente oficial y no se verifican contra el juego |
| API REST: rutas, errores, seguridad (CORS, cabeceras, límite de peticiones) | Rendimiento del cluster de Atlas (plan gratuito, sin SLA) |
| Base de datos: esquemas, vistas, carga desde Data Dragon y procedimientos de mantención | Firefox: no se probó; la app usa solo HTML, CSS y JavaScript estándar |
| Flujos completos del usuario en el navegador (pruebas funcionales y de sistema) | Funciones fuera del alcance del MVP (favoritos, inicio de sesión) |
| Carga y estrés de la API | |
| Funcionamiento de la versión desplegada en la nube | |

## 3. Niveles y técnicas

| Nivel | Qué verifica | Técnica | Herramienta | Ubicación |
|---|---|---|---|---|
| Unitarias (frontend) | Fórmula, suma de Ability Haste por alcance, validación, búsqueda | Caja blanca y caja negra | `node:test` | `client/src/logic/cooldown.test.js` |
| Unitarias (servidor) | Transformación y validación de los datos de Data Dragon | Caja blanca | `node:test` | `server/tests/unitarias/` |
| Integración API ↔ base de datos | Endpoints, errores y seguridad contra un MongoDB real | Caja negra | `node:test` + MongoDB | `server/tests/integracion/api.test.js` |
| Integración carga ↔ base de datos | Esquemas, vistas, carga, idempotencia y despliegue | Caja negra | `node:test` + MongoDB | `server/tests/integracion/base-de-datos.test.js` |
| Procedimientos de mantención | Que cada procedimiento corra sin error y haga lo que promete | Caja negra | `mongosh` | `tests/db/probar-procedimientos.js` |
| Funcionales y de sistema | Flujos del usuario: frontend + API + base de datos juntos | Caja negra | Chromium automatizado (Puppeteer) | `tests/e2e/funcionales.mjs` |
| Carga y estrés | Estabilidad con muchas peticiones y límite por usuario | Caja negra | autocannon | `tests/carga/carga.js` |
| Despliegue (aceptación) | La versión publicada funciona con los datos reales | Caja negra, manual | Navegador en modo incógnito | Casos CF-18 a CF-20 |

Las pruebas incluyen casos **positivos** (uso normal), **negativos** (datos inválidos, campos vacíos, API caída) y **de borde** (6 ítems, 6 niveles, valor 0, límite de peticiones).

## 4. Entorno

- Node.js 20.19 o superior. Las pruebas se ejecutaron con Node 22.
- MongoDB 8 **local** con bases temporales (`recharge_prueba`, `recharge_api_*`). Las pruebas que escriben datos **nunca** se ejecutan contra Atlas.
- Datos de prueba fijos: los crea `db/script.js` con `DATOS_PRUEBA=true` (3 campeones, 7 ítems y 2 runas). Así los resultados esperados no cambian con cada parche del juego.
- Chromium sin interfaz gráfica para las pruebas funcionales. En un entorno sin acceso a Data Dragon, las imágenes se reemplazan por un cuadro de color (`SIN_IMAGENES=1`), lo que no afecta a lo que se verifica.

## 5. Criterios de aceptación de la prueba

- **Aprobado (OK):** el resultado obtenido coincide con el esperado.
- **FALLA:** el resultado no coincide. Se registra, se corrige y se vuelve a ejecutar toda la batería (regresión).
- **Pendiente:** el caso no se pudo ejecutar todavía; se indica el motivo.
- La versión se entrega solo si **todos** los casos de cálculo, validación y seguridad están en OK.

## 6. Casos de prueba funcionales y de sistema (CF)

Precondición común de CF-01 a CF-17: base `recharge_prueba` con los datos de prueba, API y frontend en ejecución (ver sección 8). Todos se ejecutan con `tests/e2e/funcionales.mjs`, que guarda una captura fechada de cada uno.

| ID | HU / CA | Tipo | Precondición | Pasos | Resultado esperado |
|---|---|---|---|---|---|
| CF-01 | HU-001 / CA-001.1 | Positivo | Común | Abrir la aplicación | Se listan los 3 campeones con imagen y nombre |
| CF-02 | HU-001 / CA-001.3 | Negativo | La API no responde | Abrir la aplicación | Mensaje "No se pudo cargar la lista de campeones…"; el buscador sigue disponible |
| CF-03 | HU-002 / CA-002.1 | Positivo | Común | Escribir "AH" en el buscador | Solo aparece Ahri (sin distinguir mayúsculas) |
| CF-04 | HU-002 / CA-002.2, 002.3, 002.4 | Negativo y borde | Común | Escribir ".*"; luego borrar el texto | "Sin resultados" sin errores; al borrar vuelven los 3 campeones |
| CF-05 | HU-003 / CA-003.1, 003.2 | Positivo | Común | Seleccionar Garen y luego Ahri | El detalle se muestra en la misma página y se reemplaza por el de Ahri |
| CF-06 | HU-004 / CA-004.1, 004.2 | Positivo | Ahri seleccionada | Observar la tabla | Columnas Q, W, E y R, 5 niveles, W nivel 1 = 12 s; Q y E (cooldown único) se muestran una sola vez |
| CF-07 | HU-004 / CA-004.1 | Borde | Común | Seleccionar Jayce | Se muestran 6 niveles |
| CF-08 | HU-005 / CA-005.1 | Positivo | Ahri seleccionada | Escribir 100 en Ability Haste manual | W nivel 1 = 12 / (1 + 100/100) = 6 s |
| CF-09 | HU-005 / CA-005.2 | Negativo | Ahri con 100 de Ability Haste | Reemplazar el valor por "-5" y luego por "abc" | Aviso de valor inválido; el cálculo no cambia (sigue en 6 s) |
| CF-10 | HU-005 / CA-005.3 | Borde | Ahri seleccionada | Dejar el campo vacío | Equivale a 0: W nivel 1 = 12 s |
| CF-11 | HU-010 / CA-010.1, 010.2 | Positivo | Común | Observar la sección de ítems | 7 ítems con imagen, nombre y Ability Haste; el ítem específico dice "solo R" |
| CF-12 | HU-011 / CA-011.1, 011.2 | Borde | Común | Marcar 6 ítems e intentar marcar un séptimo | Contador "6 / 6", el séptimo queda deshabilitado y aparece un aviso |
| CF-13 | HU-012 / CA-012.2 | Positivo | Ahri, sin ítems | Marcar la runa con alcance "básicas" (+10) | Q, W y E suben a 10 AH; R queda en 0 AH |
| CF-14 | HU-013 / CA-013.1, 013.2, 013.3 | Positivo | CF-13 | Escribir 20; marcar el ítem general (+20) y el ítem solo R (+15) | Q, W y E = 50 AH; R = 55 AH; R nivel 1 = 100 / 1,55 = 64,52 s |
| CF-15 | HU-014 / CA-014.1, 014.2 | Positivo | Común | Pulsar el botón de tema y recargar la página | Cambia a claro de inmediato y se mantiene al recargar |
| CF-16 | HU-015 / CA-015.2 | Borde | Pantalla de 390 px | Abrir y seleccionar Ahri | Sin desborde horizontal |
| CF-17 | HU-017 / CA-017.3 | Negativo | API en ejecución | Pedir `GET /campeones/ab$c` | 400 con `{"error":"Identificador inválido"}` |
| CF-18 | HU-001, HU-017 / despliegue | Positivo | App desplegada (ver `docs/deploy.md`) | Abrir la URL pública en modo incógnito | Carga el listado real (173 campeones) sin errores |
| CF-19 | HU-013 / despliegue | Positivo | CF-18 | Elegir un campeón, escribir un Ability Haste manual y marcar una runa de alcance específico | El cooldown real se recalcula con los datos reales y la runa solo afecta a su habilidad |
| CF-20 | HU-015 / CA-015.3 | Positivo | CF-18 | En otro navegador (Edge), elegir un campeón y marcar varios ítems | Mismo comportamiento que en Opera GX; los ítems se suman a las 4 habilidades |

## 7. Casos automatizados de unidad, integración, base de datos y carga

Cada prueba automatizada es un caso con resultado esperado definido en su código (`assert`). Los IDs y su trazabilidad:

| ID | Prueba | Requerimiento / CA | Tipo |
|---|---|---|---|
| PU-C01 | 10 s con 100 de Ability Haste da 5 s (CP-01) | RF02.2 / CA-005.1 | Positivo |
| PU-C02 | Valores no numéricos o negativos no son válidos (CP-02) | RF02.2 / CA-005.2 | Negativo |
| PU-C03 | Vacío equivale a 0 y un número válido se acepta (CP-03) | RF02.2 / CA-005.3 | Borde |
| PU-C04 | 20 manual + ítem 20 + runa 10 solo Q: Q usa 50 y W usa 40 (CP-04) | RF02.3 / CA-013.2, 013.3 | Positivo |
| PU-C05 | El alcance "básicas" aplica a Q, W y E, pero no a R | RF02.3 / CA-012.2 | Borde |
| PU-C06 | Formatea los segundos con hasta 2 decimales | RF02.1 | Positivo |
| PU-C07 | Búsqueda parcial, sin mayúsculas ni tildes; caracteres especiales como texto | RF01.2 / CA-002.1, 002.4 | Negativo |
| PU-S01 a PU-S09 | Transformadores: extracción del Ability Haste, "Ultimate Ability Haste", campeones, filtro de ítems, overrides, runas, duplicados, 6 rangos | RF05.1 / CA-016.1 | Caja blanca |
| PU-S10 a PU-S15 | Validadores: campeón válido, menos de 4 habilidades, cooldowns negativos, nivel fuera de rango, imagen sin https, ítems y runas, alcance "básicas" | RF05.1 / CA-016.3 | Negativo y borde |
| PI-A01 | `GET /campeones`: 200, ordenado, solo id, nombre e imagen | RF01.1 / CA-017.1 | Integración |
| PI-A02 | `GET /campeones/:id`: detalle con 4 habilidades y `cooldownUnico` | RF01.3, RF02.1 / CA-017.1 | Integración |
| PI-A03 | `GET /items` y `/runas`: solo los que otorgan Ability Haste | RF03.1, RF03.3 / CA-010.1, 012.1 | Integración |
| PI-A04 | Identificador inválido: 400 con mensaje genérico (CP-07) | RF05.2 / CA-017.3 | Negativo |
| PI-A05 | Identificador inexistente: 404 (CP-08) | RF05.2 / CA-017.4 | Negativo |
| PI-A06 | POST, PUT y DELETE no existen y no modifican datos (CP-09) | RF05.2 / CA-017.5 | Negativo |
| PI-A07 | Operadores NoSQL en la consulta se ignoran (CP-10) | Seguridad | Negativo |
| PI-A08 | CORS solo para el origen del frontend | RF05.2 / CA-017.6 | Negativo |
| PI-A09 | Cabeceras de seguridad y sin `x-powered-by` (SEG-06) | Seguridad | Positivo |
| PI-A10 | Límite de peticiones: 429 al superarlo (SEG-07) | Seguridad | Borde |
| PI-A11 | Detrás de un proxy, el límite se aplica por usuario (SEG-07) | Seguridad, despliegue | Borde |
| PI-A12 | Error de base de datos: 500 genérico sin detalles internos (SEG-08) | RF05.2 / CA-017.2 | Negativo |
| PI-D01 | Configura colecciones, índices y vistas; se puede repetir | RF05.1 | Integración |
| PI-D02 | La base rechaza documentos que no cumplen el esquema | RF05.1 / CA-016.3 | Negativo |
| PI-D03 | La carga completa deja la base consistente | RF05.1 / CA-016.1 | Integración |
| PI-D04 | Repetir la carga no duplica datos | RF05.1 / CA-016.2 | Borde |
| PI-D05 | Una versión nueva reemplaza los datos y elimina los obsoletos | RF05.1 | Integración |
| PI-D06 a PI-D08 | Vistas de listado, detalle (`cooldownUnico`), ítems y runas | RF01, RF03 | Integración |
| PI-D09 | El modo de prueba no escribe en la base | RF05.1 | Negativo |
| PI-D10 | Runas extra, alcance "básicas" y avisos de overrides sin coincidencia | RF03.3 | Integración |
| PM-01 a PM-12 | Procedimientos de mantención: estado, integridad, respaldo, restauración, actualización de Ability Haste, vistas, temporales | Mantención | Positivo y negativo |
| PC-01 a PC-04 | Carga normal (10 conexiones) en `/campeones` y `/campeones/:id`, estrés (100 conexiones) y límite real de 100 por minuto | RNF de rendimiento y seguridad | Carga y estrés |

## 8. Cómo ejecutar

Todas las pruebas usan un MongoDB **local** (por ejemplo `mongodb://127.0.0.1:27017`).

```bash
# 1. Unitarias e integración del servidor (37 casos)
cd server
MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm test

# 2. Unitarias del cliente (7 casos)
cd ../client
npm test

# 3. Base de datos de prueba y procedimientos de mantención (12 casos)
cd ..
mongosh "mongodb://127.0.0.1:27017" --eval "var BASE='recharge_prueba', DATOS_PRUEBA=true" --file db/script.js
mongosh "mongodb://127.0.0.1:27017" --eval "var BASE='recharge_prueba'" --file tests/db/probar-procedimientos.js

# 4. Funcionales en el navegador (17 casos), con la API y el frontend apuntando a la base de prueba
#    Terminal A:
cd server && MONGODB_URI_LECTURA=mongodb://127.0.0.1:27017 MONGODB_DB=recharge_prueba FRONTEND_URL=http://localhost:5173 npm start
#    Terminal B:
cd client && npm run dev
#    Terminal C:
cd tests/e2e && npm install && npm test

# 5. Carga y estrés (4 escenarios)
cd tests/carga && npm install && MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm test
```

En Windows PowerShell, las variables se definen antes del comando, por ejemplo: `$env:MONGODB_URI_PRUEBA="mongodb://127.0.0.1:27017"; npm test`.

Los casos CF-18 a CF-20 se ejecutan a mano sobre la versión desplegada y su captura se guarda en `tests/evidencias/despliegue/`.

## 9. Ajustes a criterios de aceptación

Al construir el sistema con los datos reales se ajustaron tres criterios, documentados en el informe de la Unidad 2:

| Criterio original | Ajuste | Motivo |
|---|---|---|
| CA-004.1: Q, W y E con 5 niveles y R con 3 | Hasta 6 niveles por habilidad (CF-07) | Algunos campeones, como Jayce o Udyr, tienen 6 rangos |
| CA-012.3: máximo de runas por definir | Sin límite de runas | Decisión del Product Owner: se usa el valor máximo de cada runa |
| CA-011 a CA-013 | Se agrega el alcance "básicas" (Q, W y E) | La runa Leyenda: Aceleración no aplica a la R |
