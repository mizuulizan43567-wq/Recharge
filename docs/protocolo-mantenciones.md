# Protocolo de mantenciones — Recharge

Este protocolo define cómo se mantiene Recharge después de su entrega: los cuatro tipos de mantención, cuándo se activa cada uno, quién lo ejecuta y aprueba, y qué procedimientos almacenados se usan. Los cambios que pide un cliente entran por el [proceso de cambios](proceso-cambios.md) y, una vez aprobados, se ejecutan según este protocolo.

## 1. Tipos de mantención

| Tipo | Definición | Ejemplos concretos en Recharge | Disparador | Prioridad |
|---|---|---|---|---|
| **Correctiva** | Repara un error que ya ocurrió | Un ítem con el Ability Haste mal cargado; una vista borrada por error; la API responde 500; una carga interrumpida dejó datos inconsistentes | Reporte de un usuario, falla de `rc_verificarIntegridad`, error en los registros de Render | La más alta: se atiende según la prioridad del error (1 a 5 días) |
| **Preventiva** | Evita que ocurra un error | Revisar la integridad de los datos; respaldar el catálogo antes de cada carga; actualizar dependencias con parches de seguridad; limpiar colecciones temporales y respaldos antiguos | Calendario (sección 4) | Programada |
| **Adaptativa** | Ajusta el sistema a un cambio del entorno | Nuevo parche del juego (nuevos campeones o valores); Riot cambia el formato de Data Dragon; una nueva versión de Node.js o MongoDB; cambios en Atlas, Render o Vercel | Publicación de un parche (cada 2 semanas aprox.) o aviso de un proveedor | Alta: el catálogo debe estar al día |
| **Perfectiva** | Mejora algo que ya funciona | Filtrar campeones por rol; definir un máximo de runas; mejorar la accesibilidad o el rendimiento; agregar favoritos con inicio de sesión | Solicitud de cambio aprobada o retrospectiva del sprint | Según el backlog |

## 2. Procedimientos almacenados

Recharge usa MongoDB, que no tiene `CREATE PROCEDURE` ni ejecuta SQL. Los procedimientos son de dos clases:

- **De extracción:** las 4 vistas (`v_campeones_listado`, `v_campeon_detalle`, `v_items_ability_haste`, `v_runas_ability_haste`), guardadas en la base y creadas por [`db/script.js`](../db/script.js). Su detalle está en el [modelo de datos](db/modelo.md).
- **De mantención:** funciones con nombre y parámetros en [`db/procedimientos.js`](../db/procedimientos.js), que se cargan en `mongosh` y se ejecutan contra la base. Desde MongoDB 8.0 ya no se pueden guardar funciones JavaScript dentro del servidor, por eso viven en ese archivo versionado.

| Procedimiento | Parámetros | Qué hace | Tipo | ¿Modifica datos? |
|---|---|---|---|---|
| `rc_estadoCatalogo()` | — | Muestra la versión del parche, la fecha de la última carga, los totales y las vistas | Preventiva | No |
| `rc_verificarIntegridad()` | — | Busca documentos que no cumplan el esquema, nombres duplicados, cooldowns que no coinciden con los niveles y versiones mezcladas. Devuelve `{ ok, problemas }` | Preventiva y correctiva (diagnóstico) | No |
| `rc_respaldarCatalogo(sufijo)` | `sufijo`: letras, números o `_` (ej. `'20261208'`) | Copia `campeones`, `items`, `runas` y `metadatos` a `bak_<colección>_<sufijo>` | Preventiva | Crea copias |
| `rc_restaurarCatalogo(sufijo)` | `sufijo` de un respaldo existente | Reemplaza el catálogo por el respaldo; los documentos vuelven a pasar por la validación. Si el respaldo no existe, falla sin cambiar nada | Correctiva | Sí |
| `rc_eliminarRespaldo(sufijo)` | `sufijo` | Borra las colecciones `bak_*_<sufijo>` | Preventiva | Sí (solo respaldos) |
| `rc_recrearVistas()` | — | Borra y vuelve a crear las 4 vistas con su definición vigente | Correctiva | No toca los datos |
| `rc_actualizarAbilityHaste(tipo, id, valor, alcance)` | `tipo`: `'items'` o `'runas'`; `id`; `valor` > 0; `alcance` opcional: `null`, `'basicas'`, `'Q'`, `'W'`, `'E'` o `'R'` | Cambia el Ability Haste de un ítem o una runa | Correctiva y adaptativa | Sí |
| `rc_limpiarTemporales()` | — | Borra las colecciones `stg_*` que deja una carga interrumpida | Preventiva y correctiva | Solo temporales |

### Cómo ejecutarlos

Desde la raíz del repositorio, con la cadena de conexión del usuario de **carga** (`carga_escritura`):

```bash
# Un procedimiento
mongosh "<MONGODB_URI_CARGA>" --eval "load('db/procedimientos.js'); rc_estadoCatalogo()"

# Varios, en modo interactivo
mongosh "<MONGODB_URI_CARGA>" --shell db/procedimientos.js
> rc_respaldarCatalogo('20261208')
> rc_actualizarAbilityHaste('runas', '8316', 10)
> rc_verificarIntegridad()
```

Por defecto trabajan sobre la base `recharge`. Para otra base: `--eval "var BASE='recharge_prueba'; load('db/procedimientos.js'); ..."`.

**Antes de cualquier procedimiento que modifique datos, se ejecuta `rc_respaldarCatalogo`.**

Los 8 procedimientos se prueban con [`tests/db/probar-procedimientos.js`](../tests/db/probar-procedimientos.js) (12 casos, todos en OK; ver [resultados](../tests/resultados.md)).

### Cambios de datos que deben persistir

`npm run db:seed` vuelve a cargar todo desde Data Dragon. Un cambio hecho con `rc_actualizarAbilityHaste` se pierde en la siguiente carga si no se registra también en [`server/db/datos/overrides.json`](../server/db/datos/overrides.json), que la carga aplica siempre. Por eso, toda corrección de un valor se hace en los dos lugares: el procedimiento la aplica de inmediato y el archivo la hace permanente.

## 3. Procedimiento por tipo

### Correctiva

1. Registrar el error como solicitud de cambio (tipo "Error") con su prioridad.
2. Diagnosticar: `rc_estadoCatalogo()` y `rc_verificarIntegridad()`, y revisar los registros de Render.
3. Respaldar: `rc_respaldarCatalogo('<fecha>')`.
4. Corregir con el procedimiento que corresponda (por ejemplo `rc_recrearVistas()` o `rc_actualizarAbilityHaste(...)`), o en el código con una rama `fix/`.
5. Agregar una prueba que reproduzca el error y ejecutar todas las pruebas.
6. Verificar en la versión publicada y cerrar la solicitud.
7. Si algo empeora: `rc_restaurarCatalogo('<fecha>')`, o Rollback en Render o Vercel.

### Preventiva

1. `rc_estadoCatalogo()` y `rc_verificarIntegridad()`: deben terminar con `ok: true`.
2. `rc_limpiarTemporales()` y `rc_eliminarRespaldo()` de los respaldos con más de 3 meses.
3. `npm audit` en `server` y `client`; aplicar actualizaciones de seguridad en una rama, con todas las pruebas en verde.
4. `npm run db:verificar` para confirmar que los privilegios siguen correctos.
5. Revisar que la app publicada responda y registrar la revisión.

### Adaptativa (nuevo parche del juego)

1. `rc_respaldarCatalogo('<version-anterior>')`.
2. `npm run db:seed:prueba` (simulación): revisar los avisos, como runas sin valor claro u overrides que no coinciden.
3. Si hay avisos, actualizar `server/db/datos/overrides.json`.
4. `npm run db:seed` y luego `rc_verificarIntegridad()`.
5. Probar en la app publicada un campeón nuevo o modificado.
6. Si falla: `rc_restaurarCatalogo('<version-anterior>')`.

### Perfectiva

1. Parte de una solicitud de cambio aprobada.
2. Se planifica en un sprint, con la talla estimada.
3. Se desarrolla en una rama `feature/`, con pruebas nuevas y la documentación actualizada.
4. Se integra a `main` con un pull request y se despliega automáticamente.

## 4. Calendario sugerido

| Frecuencia | Tipo | Actividad |
|---|---|---|
| Con cada parche del juego (cada 2 semanas aprox.) | Adaptativa | Respaldo, simulación, carga y verificación del catálogo |
| Mensual | Preventiva | `rc_estadoCatalogo`, `rc_verificarIntegridad`, `rc_limpiarTemporales`, `npm audit`, revisar que la app publicada responda |
| Trimestral | Preventiva | Actualizar dependencias menores, `npm run db:verificar`, borrar respaldos antiguos, cambiar las contraseñas de los usuarios de la base |
| Anual | Adaptativa y perfectiva | Actualizar a la versión LTS vigente de Node.js; revisar las condiciones de Atlas, Render, Vercel y la política de Riot; priorizar mejoras del backlog |
| Cuando ocurra | Correctiva | Según la prioridad del error |

## 5. Responsables

| Actividad | Ejecuta | Aprueba |
|---|---|---|
| Correctiva crítica o alta | Desarrollador | Product Owner (puede aprobar después de aplicarla, si la app está caída) |
| Correctiva media o baja | Desarrollador | Product Owner, antes de aplicarla |
| Preventiva | Desarrollador | No requiere aprobación; se registra en el historial |
| Adaptativa por parche | Desarrollador | No requiere aprobación si `rc_verificarIntegridad` da `ok: true` |
| Adaptativa por cambio de plataforma | Desarrollador | Product Owner |
| Perfectiva | Desarrollador | Product Owner, mediante una solicitud de cambio |
| Restaurar un respaldo | Desarrollador | Product Owner |

En el proyecto actual, Oscar Javier Lizana Abarca cumple los dos roles. Si el equipo crece, el rol de Product Owner lo asume otra persona.

## 6. Registro

Cada mantención queda registrada en GitHub: un issue con la etiqueta `mantencion` y su tipo, y un commit con el prefijo correspondiente (`fix:`, `chore:`, `feat:` o `data:`). Así se puede saber qué se hizo, cuándo y por qué.
