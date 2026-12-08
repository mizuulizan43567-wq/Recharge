# Resultados de las pruebas — Recharge

Resultados de la ejecución del [plan de pruebas](plan-pruebas.md). Fecha de ejecución: **8 de diciembre de 2026** (hora de Chile, UTC-3). Cada fila enlaza a su evidencia en [evidencias/](evidencias/).

## Resumen ejecutivo

| Nivel | Casos | OK | FALLA | Pendientes | Evidencia |
|---|---|---|---|---|---|
| Unitarias del frontend (PU-C) | 7 | 7 | 0 | 0 | [cliente-npm-test.log](evidencias/cliente-npm-test.log) |
| Unitarias del servidor (PU-S) | 15 | 15 | 0 | 0 | [servidor-npm-test.log](evidencias/servidor-npm-test.log) |
| Integración API ↔ base de datos (PI-A) | 12 | 12 | 0 | 0 | [servidor-npm-test.log](evidencias/servidor-npm-test.log) |
| Integración carga ↔ base de datos (PI-D) | 10 | 10 | 0 | 0 | [servidor-npm-test.log](evidencias/servidor-npm-test.log) |
| Procedimientos de mantención (PM) | 12 | 12 | 0 | 0 | [procedimientos-mongosh.log](evidencias/procedimientos-mongosh.log) |
| Funcionales y de sistema (CF-01 a CF-17) | 17 | 17 | 0 | 0 | [funcionales/](evidencias/funcionales/) |
| Carga y estrés (PC) | 4 | 4 | 0 | 0 | [carga-autocannon.log](evidencias/carga-autocannon.log) |
| Despliegue en la nube (CF-18 a CF-20) | 3 | 3 | 0 | 0 | [despliegue/](evidencias/despliegue/) |
| **Total** | **80** | **80** | **0** | **0** | |

Los 80 casos están en OK, incluida la versión publicada en https://recharge-self.vercel.app. Además, el frontend compila sin errores para producción ([cliente-build.log](evidencias/cliente-build.log)).

## Funcionales y de sistema

Ejecutados en Chromium automatizado sobre la base `recharge_prueba` (3 campeones, 7 ítems y 2 runas de prueba). Cada captura muestra el ID del caso con la fecha y la hora de ejecución. Registro completo: [resultado.log](evidencias/funcionales/resultado.log).

| ID | HU | Caso | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|---|
| CF-01 | HU-001 | El listado muestra imagen y nombre de cada campeón | Ahri, Garen, Jayce | OK | [captura](evidencias/funcionales/CF-01.png) |
| CF-02 | HU-001 | Si la API no responde se muestra un error sin bloquear la interfaz | No se pudo cargar la lista de campeones. Revisa que la API esté encendida. | OK | [captura](evidencias/funcionales/CF-02.png) |
| CF-03 | HU-002 | La búsqueda filtra sin distinguir mayúsculas | "AH" → Ahri | OK | [captura](evidencias/funcionales/CF-03.png) |
| CF-04 | HU-002 | Sin coincidencias muestra "Sin resultados" y caracteres especiales no rompen la búsqueda | ".*" → Sin resultados; al borrar vuelven los 3 | OK | [captura](evidencias/funcionales/CF-04.png) |
| CF-05 | HU-003 | Seleccionar un campeón muestra su detalle en la misma página y otro lo reemplaza | Garen → Ahri, misma URL | OK | [captura](evidencias/funcionales/CF-05.png) |
| CF-06 | HU-004 | La tabla muestra Q, W, E y R por nivel y un cooldown igual en todos los niveles una sola vez | Ahri: 5 niveles, Q y E con valor único | OK | [captura](evidencias/funcionales/CF-06.png) |
| CF-07 | HU-004 | Un campeón con 6 niveles muestra las 6 filas | Jayce: 6 niveles | OK | [captura](evidencias/funcionales/CF-07.png) |
| CF-08 | HU-005 | Con 100 de Ability Haste, W nivel 1 pasa de 12 s a 6 s | CD real = 12 / (1 + 100/100) = 6 s | OK | [captura](evidencias/funcionales/CF-08.png) |
| CF-09 | HU-005 | Valores no numéricos o negativos muestran un aviso y no recalculan | "-5" y "abc" rechazados; se mantiene el último valor válido | OK | [captura](evidencias/funcionales/CF-09.png) |
| CF-10 | HU-005 | Campo vacío equivale a 0: se muestran los cooldowns base | W nivel 1 = 12 s | OK | [captura](evidencias/funcionales/CF-10.png) |
| CF-11 | HU-010 | Los ítems muestran imagen, nombre, Ability Haste y la habilidad a la que aplican | 7 ítems, uno marcado "solo R" | OK | [captura](evidencias/funcionales/CF-11.png) |
| CF-12 | HU-011 | Se pueden elegir hasta 6 ítems; el séptimo se bloquea con un aviso | contador 6 / 6, séptimo deshabilitado y aviso visible | OK | [captura](evidencias/funcionales/CF-12.png) |
| CF-13 | HU-012 | Una runa con alcance "básicas" se suma a Q, W y E, pero no a la R | 10 AH, 10 AH, 10 AH, 0 AH | OK | [captura](evidencias/funcionales/CF-13.png) |
| CF-14 | HU-013 | Se suman manual, ítems y runas: 20 manual + ítem 20 + ítem 15 solo R + runa 10 básicas | Q/W/E 50 AH, R 55 AH; R nivel 1 = 100 / 1,55 = 64.52 s | OK | [captura](evidencias/funcionales/CF-14.png) |
| CF-15 | HU-014 | El tema cambia al instante y se mantiene al volver a abrir | oscuro → claro, se mantiene tras recargar | OK | [captura](evidencias/funcionales/CF-15.png) |
| CF-16 | HU-015 | En celular (390 px) no hay desborde horizontal | sin desborde | OK | [captura](evidencias/funcionales/CF-16.png) |
| CF-17 | HU-017 | La API rechaza un identificador inválido sin llegar a la base de datos | 400 {"error":"Identificador inválido"} | OK | [captura](evidencias/funcionales/CF-17.png) |

## Unitarias e integración

Las 44 pruebas automatizadas se ejecutaron con `npm test` en `server` (37) y `client` (7). El resultado esperado de cada una está definido en su código, y los registros muestran el nombre de cada prueba con su estado.

| Grupo | IDs | Resultado obtenido | Estado |
|---|---|---|---|
| Cálculo y validación del frontend | PU-C01 a PU-C07 | 7 de 7 aprobadas: fórmula, suma por alcance, valores inválidos, vacío como 0 y búsqueda | OK |
| Transformación de datos de Data Dragon | PU-S01 a PU-S09 | 9 de 9 aprobadas | OK |
| Validación de datos antes de cargar | PU-S10 a PU-S15 | 6 de 6 aprobadas: rechaza campeones incompletos, cooldowns negativos y niveles fuera de rango | OK |
| API REST | PI-A01 a PI-A12 | 12 de 12 aprobadas: códigos 200, 400, 404 y 500; CORS; cabeceras; límite 429, también detrás de un proxy | OK |
| Base de datos y carga | PI-D01 a PI-D10 | 10 de 10 aprobadas: esquemas, vistas, carga idempotente y despliegue con `$merge` | OK |

## Procedimientos de mantención

Ejecutados con `mongosh` sobre `recharge_prueba`, después de crearla con `db/script.js`. Registro: [procedimientos-mongosh.log](evidencias/procedimientos-mongosh.log).

| ID | Caso | Estado |
|---|---|---|
| PM-01 | `rc_estadoCatalogo` informa versión y totales | OK |
| PM-02 | `rc_verificarIntegridad` sin problemas en datos válidos | OK |
| PM-03 | `rc_verificarIntegridad` detecta un duplicado insertado saltando la validación | OK |
| PM-04 | `rc_respaldarCatalogo` copia las 4 colecciones | OK |
| PM-05 | `rc_respaldarCatalogo` rechaza un sufijo inválido | OK |
| PM-06 | `rc_actualizarAbilityHaste` cambia el valor de una runa | OK |
| PM-07 | `rc_actualizarAbilityHaste` rechaza valor 0, tipo inválido e id inexistente | OK |
| PM-08 | `rc_restaurarCatalogo` devuelve el valor respaldado | OK |
| PM-09 | `rc_restaurarCatalogo` falla sin cambios si el respaldo no existe | OK |
| PM-10 | `rc_recrearVistas` repone una vista borrada | OK |
| PM-11 | `rc_limpiarTemporales` borra colecciones `stg_*` | OK |
| PM-12 | `rc_eliminarRespaldo` borra las colecciones `bak_*` | OK |

## Carga y estrés

Ejecutada con autocannon en un entorno local de 2 núcleos con MongoDB local y el catálogo de prueba. Los valores absolutos no representan el rendimiento en Atlas, pero sí la estabilidad de la API. Registro: [carga-autocannon.log](evidencias/carga-autocannon.log).

| ID | Escenario | Peticiones/s | Latencia p99 | Errores | Estado |
|---|---|---|---|---|---|
| PC-01 | `GET /campeones`, 10 conexiones, 10 s | 1.870 | 14 ms | 0 | OK |
| PC-02 | `GET /campeones/Ahri`, 10 conexiones, 10 s | 1.939 | 13 ms | 0 | OK |
| PC-03 | Estrés: `GET /campeones`, 100 conexiones, 10 s | 1.779 | 123 ms | 0 | OK |
| PC-04 | Límite real de 100 peticiones por minuto | — | 4 ms | 0 (100 atendidas, el resto rechazadas con 429) | OK |

## Despliegue

Ejecutados a mano el 8 de diciembre de 2026, entre las 15:00 y las 15:01, sobre https://recharge-self.vercel.app con los datos reales de Atlas (parche 16.23.1). La fecha y la hora se ven en la barra de tareas de cada captura.

| ID | Caso | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|
| CF-18 | La URL pública carga el listado real | Opera GX: carga el listado de campeones, los ítems y las 5 runas con sus imágenes, sin pedir inicio de sesión | OK | [CF-18](evidencias/despliegue/CF-18.png) |
| CF-19 | Cálculo con Ability Haste y runa en la versión publicada | Akali con 50 manual + Cazador Definitivo (+31 solo R): Q, W y E = 50 AH y R = 81 AH; W nivel 1 = 20 / 1,5 = 13,33 s y R nivel 1 = 120 / 1,81 = 66,3 s | OK | [CF-19](evidencias/despliegue/CF-19.png) |
| CF-20 | Mismo comportamiento en otro navegador | Microsoft Edge: Ambessa con Agrietador (+15), Antorcha de Fuegoscuro (+20) y Apariencia Espiritual (+10): 45 AH en las 4 habilidades; Q nivel 1 = 14 / 1,45 = 9,66 s y R nivel 1 = 130 / 1,45 = 89,66 s | OK | [CF-20](evidencias/despliegue/CF-20.png) |

## Incidencias registradas

| ID | Detectada en | Descripción | Causa | Corrección | Estado |
|---|---|---|---|---|---|
| INC-01 | CF-09, primera ejecución ([resultado-ejecucion-1.log](evidencias/funcionales/resultado-ejecucion-1.log)) | Al escribir "-5", el cálculo cambió | Error del script de prueba: vaciaba el campo antes de escribir, y un campo vacío vale 0 (comportamiento correcto según CA-005.3) | El script reemplaza el texto como lo hace un usuario; se volvió a ejecutar toda la batería | Cerrada |
| INC-02 | Revisión de la captura de CF-02 | El mensaje de error de ítems y runas aparecía en minúsculas ("ability haste") | El componente `Selector` pasaba el título a minúsculas | Mensaje corregido en `client/src/components/Selector.jsx` | Cerrada |
| INC-03 | Preparación del despliegue | En Render, todos los usuarios compartirían la IP del proxy y el límite de 100 peticiones por minuto se aplicaría a todos juntos | La API no consideraba el proxy de la plataforma | Variable `TRUST_PROXY` y nueva prueba PI-A11 | Cerrada |
