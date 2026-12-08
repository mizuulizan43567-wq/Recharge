# Documentación del código — Recharge

Recharge está escrito en JavaScript. No usa clases: cada archivo es un **módulo** que agrupa funciones con una sola responsabilidad. Este documento describe cada módulo, sus funciones públicas, sus parámetros y lo que devuelven.

## Dependencias entre módulos

```mermaid
flowchart TB
  subgraph Frontend [client/src]
    App[App.jsx] --> LC[ListaCampeones]
    App --> TC[TablaCooldowns]
    App --> SEL[Selector]
    App --> BT[BotonTema]
    App --> UC[useCarga]
    UC --> API[services/api.js]
    LC --> CD[logic/cooldown.js]
    TC --> CD
    App --> CD
    LC --> EST[Estado]
    SEL --> EST
  end
  subgraph Backend [server/src]
    SRV[server.js] --> ENV[config/env.js]
    SRV --> MG[config/mongo.js]
    SRV --> APP[app.js]
    APP --> RT[routes] --> CT[controllers] --> RP[repositories]
    RT --> VID[middlewares/validarId]
    APP --> ERR[middlewares/errores]
  end
  subgraph Carga [server/src/data y server/db]
    SEED[scripts/seed.js] --> CAR[data/carga.js]
    CAR --> DD[data/ddragon.js]
    CAR --> TR[data/transformadores.js]
    CAR --> VAL[data/validadores.js]
    CAR --> DSP[db/despliegue.js]
    SETUP[scripts/db-setup.js] --> CFG[db/configurar.js]
    CFG --> ESQ[db/esquemas.js]
    CFG --> VIS[db/procedimientos.js]
  end
  API -->|HTTP GET| RT
  RP -->|vistas v_*| DB[(MongoDB)]
  DSP --> DB
  CFG --> DB
```

## Frontend (`client/src`)

### `logic/cooldown.js` — cálculo (HU-005, HU-013)

Funciones puras: no dependen de React ni de la API.

| Función | Parámetros | Devuelve | Descripción |
|---|---|---|---|
| `MAX_ITEMS` | — | `6` | Espacios de ítems, como en el juego |
| `cooldownReal(cooldownBase, abilityHaste)` | segundos; Ability Haste ≥ 0 | segundos | `cooldownBase / (1 + abilityHaste / 100)` |
| `abilityHasteTotal(codigo, manual, items, runas)` | `'Q'`…`'R'`; número; listas de `{ abilityHaste, habilidadEspecifica }` | número | Suma el valor manual y el de cada ítem o runa que aplica a esa habilidad (`null` = todas, `'basicas'` = Q, W y E, `'Q'`…`'R'` = solo esa) |
| `validarAbilityHaste(texto)` | texto del campo | `{ ok, valor }` o `{ ok: false, mensaje }` | Vacío = 0; rechaza negativos y texto no numérico |
| `formatearSegundos(s)` | número | texto | Hasta 2 decimales sin ceros sobrantes (`7.5`, `10`) |
| `filtrarCampeones(campeones, texto)` | lista; texto | lista | Búsqueda parcial sin mayúsculas ni tildes; el texto nunca se interpreta como expresión regular |

### `services/api.js` — comunicación con la API

| Función | Devuelve | Ruta |
|---|---|---|
| `api.campeones()` | lista `{ id, nombre, imagenUrl }` | `GET /campeones` |
| `api.campeon(id)` | campeón con 4 habilidades | `GET /campeones/:id` |
| `api.items()` | ítems con Ability Haste | `GET /items` |
| `api.runas()` | runas con Ability Haste | `GET /runas` |

La dirección base se lee de `VITE_API_URL`. Si la respuesta no es 2xx, lanza un error con un mensaje genérico.

### `useCarga.js` — hook de carga

`useCarga(pedir, clave)` ejecuta `pedir()` y devuelve `{ datos, cargando, error }`. Se repite cuando cambia `clave` (por ejemplo, el campeón elegido) e ignora respuestas que llegan después de cambiar la selección.

### Componentes

| Componente | Propiedades | Responsabilidad | HU |
|---|---|---|---|
| `App` | — | Estado de la pantalla: búsqueda, campeón elegido, Ability Haste, ítems, runas y tema (guardado en `localStorage`) | Todas |
| `ListaCampeones` | `carga, busqueda, onBuscar, seleccionado, onSeleccionar` | Buscador y listado; muestra carga, error y "Sin resultados" | HU-001, 002, 003 |
| `TablaCooldowns` | `habilidades, ahManual, items, runas` | Tabla nivel × habilidad con cooldown real y base; agrupa los cooldowns únicos | HU-004, 005, 013 |
| `Selector` | `titulo, carga, seleccion, onCambiar, limite` | Tarjetas de ítems o runas; agrega o quita con un clic y bloquea al llegar a `limite` | HU-010, 011, 012 |
| `BotonTema` | `tema, onCambiar` | Alterna entre tema claro y oscuro | HU-014 |
| `Cargando`, `Error` | `texto` | Indicador de carga y mensaje de error con roles de accesibilidad | RNF07 |

## API (`server/src`)

| Módulo | Función | Parámetros | Responsabilidad |
|---|---|---|---|
| `server.js` | (punto de entrada) | variables de entorno | Lee la configuración, se conecta con el usuario de solo lectura y levanta la API |
| `config/env.js` | `leerVariables(requeridas)` | nombres obligatorios | Devuelve `{ uriLectura, uriCarga, baseDatos, origenFrontend, puerto, proxiesConfiables, localeDdragon }`; falla si falta una variable |
| `config/mongo.js` | `conectar(uri, baseDatos)` | cadena de conexión; nombre de la base | Devuelve `{ cliente, db }`; espera hasta 10 s a encontrar el servidor |
| `app.js` | `crearApp({ db, origenFrontend, limitePorMinuto, proxiesConfiables })` | base; origen permitido; límite (100); proxies (0) | Arma Express con Helmet, CORS solo GET, límite de peticiones, rutas y manejo de errores |
| `routes/index.js` | `crearRutas(controladores)` | — | 4 rutas GET; `validarId` antes de `/campeones/:id` |
| `controllers/catalogo.js` | `crearControladores(repositorio)` | — | Arma cada respuesta; 404 si el campeón no existe |
| `repositories/catalogo.js` | `crearRepositorio(db)` | — | `listarCampeones`, `obtenerCampeon(id)`, `listarItems`, `listarRunas`; lee solo las vistas `v_*` |
| `middlewares/validarId.js` | `validarId(req, res, next)` | — | 400 si `:id` no es alfanumérico de 1 a 40 caracteres |
| `middlewares/errores.js` | `rutaNoEncontrada`, `manejarErrores` | — | 404 genérico; 500 genérico y registro del detalle en el servidor |

## Carga de datos (`server/src/data`, `server/db`, `server/scripts`)

| Módulo | Función | Responsabilidad |
|---|---|---|
| `data/ddragon.js` | `ddragon.ultimaVersion()`, `campeones()`, `campeon(id)`, `items()`, `runas()` | Descarga desde Data Dragon con hasta 3 reintentos |
| `data/transformadores.js` | `transformarCampeon`, `transformarItems`, `transformarRunas` | Convierte el formato de Data Dragon al modelo de Recharge; lee el Ability Haste de la descripción en inglés, filtra ítems de la Grieta comprables y elimina duplicados |
| `data/validadores.js` | `validarCampeon`, `validarItem`, `validarRuna` | Devuelven la lista de errores de un documento (`[]` = válido) |
| `data/carga.js` | `ejecutarCarga({ fuente, db, opciones })` | Descarga, transforma, valida, escribe en `stg_*` y despliega; con `simulacion` no escribe |
| `db/esquemas.js` | `colecciones` | `$jsonSchema` e índices de cada colección |
| `db/procedimientos.js` | `vistas` | Definición de las 4 vistas de extracción |
| `db/configurar.js` | `configurarBaseDeDatos(db)` | Crea o actualiza colecciones, índices y vistas (idempotente) |
| `db/despliegue.js` | `desplegarCatalogo(db, { version, totales })` | `$merge` desde `stg_*`, borra versiones anteriores y registra `metadatos` |
| `scripts/db-setup.js`, `seed.js`, `db-verificar.js` | `npm run db:setup`, `db:seed`, `db:verificar` | Comandos de configuración, carga y verificación de privilegios |

## Base de datos (`db/`)

| Archivo | Contenido |
|---|---|
| `db/script.js` | Creación de la base para `mongosh`, con datos de prueba opcionales |
| `db/procedimientos.js` | 8 procedimientos de mantención; detalle en el [protocolo de mantenciones](protocolo-mantenciones.md) |

El modelo de datos está en [db/modelo.md](db/modelo.md).
