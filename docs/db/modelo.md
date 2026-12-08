# Modelo de datos — Recharge

Base de datos **MongoDB** `recharge`, alojada en MongoDB Atlas (M0, São Paulo, réplica de 3 nodos). Las reglas de validación están en [`server/db/esquemas.js`](../../server/db/esquemas.js) y se aplican con [`db/script.js`](../../db/script.js) o `npm run db:setup`.

## Diagrama

MongoDB guarda documentos, no tablas. Las habilidades van **dentro** de cada campeón (documento embebido) porque siempre se consultan juntas y nunca por separado. Las colecciones no tienen claves foráneas: se relacionan por la versión del parche.

```mermaid
erDiagram
  CAMPEONES ||--|{ HABILIDADES : "embebe 4 (Q, W, E, R)"
  METADATOS ||..o{ CAMPEONES : "version del parche"
  METADATOS ||..o{ ITEMS : "version del parche"
  METADATOS ||..o{ RUNAS : "version del parche"

  CAMPEONES {
    string _id PK "id de Data Dragon, ej. Ahri"
    string nombre "obligatorio"
    string titulo "opcional"
    string imagenUrl "https://..."
    string version "parche, ej. 16.23.1"
  }
  HABILIDADES {
    string codigo "Q, W, E o R"
    string nombre
    int nivelMaximo "1 a 6"
    number_array cooldownPorNivel "segundos, >= 0"
  }
  ITEMS {
    string _id PK "id de Data Dragon"
    string nombre
    string imagenUrl "https://..."
    number abilityHaste "> 0"
    string habilidadEspecifica "null, basicas, Q, W, E o R"
    string version
  }
  RUNAS {
    string _id PK "id de Data Dragon"
    string nombre
    string arbol "ej. Dominación"
    string imagenUrl "https://..."
    number abilityHaste "> 0"
    string habilidadEspecifica "null, basicas, Q, W, E o R"
    string version
  }
  METADATOS {
    string _id PK "catalogo"
    string version "parche cargado"
    date fechaCarga
    object totales "cantidad por colección"
  }
```

## Colecciones

| Colección | Contenido | Índices | Validación |
|---|---|---|---|
| `campeones` | 173 campeones con sus 4 habilidades | `_id`, `idx_campeones_nombre` | `$jsonSchema` estricto: exactamente 4 habilidades, código Q/W/E/R, 1 a 6 niveles, cooldowns numéricos ≥ 0, sin campos extra |
| `items` | 70 ítems que otorgan Ability Haste | `_id`, `idx_items_nombre` | Ability Haste > 0 y alcance válido |
| `runas` | 5 runas que otorgan Ability Haste | `_id`, `idx_runas_nombre` | Ability Haste > 0, alcance válido y árbol obligatorio |
| `metadatos` | Registro de la última carga | `_id` | Versión, fecha y totales obligatorios |

Un documento que no cumple su esquema es **rechazado por la base de datos**, aunque lo envíe un programa con permisos de escritura.

**Normalización:** cada dato está en un solo lugar. Las habilidades se embeben porque pertenecen a un solo campeón (relación 1 a 4) y se leen siempre con él. Ítems y runas van en colecciones separadas porque son independientes de los campeones: cualquier ítem sirve para cualquier campeón y se combinan en el navegador.

## Vistas (procedimientos de extracción)

La API **solo** lee desde estas vistas, nunca desde las colecciones. Definición: [`server/db/procedimientos.js`](../../server/db/procedimientos.js).

| Vista | Origen | Devuelve | Equivalente SQL |
|---|---|---|---|
| `v_campeones_listado` | `campeones` | id, nombre e imagen, ordenado por nombre | `sp_listar_campeones` |
| `v_campeon_detalle` | `campeones` | Campeón con sus habilidades y la marca `cooldownUnico` | `sp_obtener_campeon(id)` |
| `v_items_ability_haste` | `items` | Ítems con Ability Haste, ordenados | `sp_listar_items` |
| `v_runas_ability_haste` | `runas` | Runas con Ability Haste, ordenadas por árbol y nombre | `sp_listar_runas` |

## Colecciones auxiliares

| Patrón | Uso | Ciclo de vida |
|---|---|---|
| `stg_*` | Copia temporal durante una carga; se publica con `$merge` | Se borran al terminar la carga, o con `rc_limpiarTemporales()` |
| `bak_<colección>_<sufijo>` | Respaldos creados con `rc_respaldarCatalogo(sufijo)` | Se borran con `rc_eliminarRespaldo(sufijo)` |

## Usuarios y privilegios

| Usuario | Rol | Puede | No puede |
|---|---|---|---|
| `api_lector` | `read` sobre `recharge` | Leer colecciones y vistas | Insertar, modificar ni borrar |
| `carga_escritura` | `readWrite` y `dbAdmin` sobre `recharge` | Crear colecciones, vistas e índices, y cargar datos | Administrar otras bases o usuarios |

`npm run db:verificar` comprueba estos privilegios contra la base real: intenta escribir con `api_lector` y espera que Atlas lo rechace.

## Flujo de datos

```mermaid
flowchart LR
  DD[Data Dragon] --> T[Transformar<br/>y validar]
  T --> S[(stg_*)]
  S -->|$merge| C[(campeones, items, runas)]
  C --> V[Vistas v_*]
  V --> API[API Express]
```
