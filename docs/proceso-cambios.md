# Proceso de solicitud de cambios — Recharge

Este documento define cómo un cliente o usuario pide una modificación a Recharge después de su entrega, y cómo se evalúa, aprueba e implementa. Aplica a funciones nuevas, cambios de las existentes, correcciones de errores y ajustes de datos.

## Roles

| Rol | Quién | Responsabilidad |
|---|---|---|
| Solicitante | Cliente o usuario | Completa la solicitud y valida el resultado |
| Product Owner | Oscar Javier Lizana Abarca | Recibe, clasifica, prioriza y aprueba o rechaza |
| Desarrollador | Oscar Javier Lizana Abarca | Analiza el impacto, estima, implementa y prueba |

En un equipo de una persona, los roles los cumple la misma persona, pero cada etapa se registra por separado en la solicitud.

## 1. Canal formal de solicitud

| Canal | Cuándo usarlo |
|---|---|
| **GitHub Issues** del repositorio, con la plantilla **"Solicitud de cambio"** (principal) | Siempre que el solicitante tenga cuenta de GitHub |
| **Correo** a la dirección indicada en el aula virtual, asunto `[Recharge] Solicitud de cambio`, con la [plantilla](plantillas/solicitud-cambio.md) completa | Si el solicitante no usa GitHub. El Product Owner la registra como issue |

No se aceptan pedidos por mensajes informales (chat o conversación) sin una solicitud registrada: sin registro no hay trazabilidad.

## 2. Formato de la solicitud

Toda solicitud usa la [plantilla de Solicitud de Cambio](plantillas/solicitud-cambio.md) y debe incluir:

| Campo | Descripción |
|---|---|
| Título | Una línea que resume el cambio |
| Tipo | Error, mejora, función nueva, datos o documentación |
| Descripción | Qué se quiere y por qué; si es un error, pasos para reproducirlo |
| Prioridad sugerida | Crítica, alta, media o baja (ver tabla de la sección 4) |
| Impacto | A quién afecta y qué pasa si no se hace |
| Fecha requerida | Fecha en que el solicitante necesita el cambio |
| Evidencia | Capturas, datos de ejemplo o enlaces |

Una solicitud incompleta se devuelve al solicitante pidiendo los datos que faltan, y su plazo empieza a correr cuando se completa.

## 3. Flujo de evaluación

```mermaid
flowchart TD
  A[Solicitud recibida<br/>issue o correo] --> B{¿Está completa?}
  B -- No --> B1[Pedir datos<br/>al solicitante] --> A
  B -- Sí --> C[Registrar ID CR-AAAA-NN<br/>estado: Recibida]
  C --> D[Clasificar tipo y prioridad]
  D --> E[Análisis de impacto<br/>código, datos, pruebas, documentación]
  E --> F[Estimación<br/>talla S / M / L]
  F --> G{Decisión del<br/>Product Owner}
  G -- Rechazada --> H[Comunicar motivo<br/>estado: Rechazada]
  G -- Postergada --> I[Backlog<br/>próximo sprint]
  G -- Aprobada --> J[Rama feature/ o fix/<br/>implementar y probar]
  J --> K{¿Pasan todas<br/>las pruebas?}
  K -- No --> J
  K -- Sí --> L[Merge a main<br/>despliegue automático]
  L --> M[Validación del solicitante<br/>estado: Cerrada]
```

**Análisis de impacto.** Para cada solicitud se responde:

- ¿Qué historias de usuario y requerimientos afecta?
- ¿Qué capas cambia: frontend, API, base de datos o carga de datos?
- ¿Cambia el esquema de la base o las vistas? Si es así, se aplica con `db/script.js` y se respalda antes con `rc_respaldarCatalogo`.
- ¿Qué pruebas hay que agregar o modificar?
- ¿Qué documentos hay que actualizar (manuales, README)?

**Estimación** con tallas, como en la planificación del proyecto:

| Talla | Esfuerzo | Ejemplo en Recharge |
|---|---|---|
| S | Hasta 4 horas | Corregir el valor de una runa, cambiar un texto |
| M | 1 a 2 días | Agregar un filtro por rol de campeón |
| L | Más de 2 días | Agregar inicio de sesión y favoritos; se divide en solicitudes más pequeñas |

## 4. Tiempos de respuesta

Plazos en días hábiles, desde que la solicitud está completa:

| Prioridad | Criterio | Primera respuesta | Decisión | Implementación |
|---|---|---|---|---|
| Crítica | La aplicación no funciona o calcula mal para todos | 1 día | 1 día | 2 días |
| Alta | Una función principal falla o un dato importante es incorrecto | 2 días | 3 días | Próximo despliegue, máximo 1 semana |
| Media | Mejora útil o error con alternativa | 3 días | 5 días | Próximo sprint (2 semanas) |
| Baja | Cambio estético o deseable | 5 días | 10 días | Según capacidad del backlog |

## 5. Criterios de aceptación y rechazo

**Se aprueba** si cumple todo lo siguiente:

- Está dentro del propósito de Recharge: calcular cooldowns con Ability Haste.
- Respeta la política de Riot Games para proyectos de fans: gratuito y sin muros de pago.
- No reduce la seguridad (credenciales, privilegios, validaciones).
- Su costo cabe en la capacidad del sprint o en el presupuesto disponible.

**Se rechaza**, con el motivo por escrito, si:

- Requiere cobrar a los usuarios o usar recursos de Riot fuera de su política.
- Exige datos que Data Dragon no entrega y no se pueden verificar.
- Duplica una función existente o contradice un requerimiento vigente sin justificación.
- Requiere guardar datos personales sin un diseño que cumpla la ley de protección de datos.

**Se da por cerrada** cuando:

1. Todas las pruebas automatizadas pasan y hay una prueba nueva para el cambio.
2. Se actualizó la documentación afectada.
3. El cambio está desplegado y el solicitante lo validó, o no respondió en 5 días hábiles.

## 6. Estados de una solicitud

| Estado | Significado |
|---|---|
| Recibida | Registrada, pendiente de clasificar |
| En análisis | Se está evaluando el impacto y estimando |
| Aprobada / Rechazada / Postergada | Decisión del Product Owner |
| En desarrollo | En una rama `feature/` o `fix/` |
| En validación | Desplegada, esperando la confirmación del solicitante |
| Cerrada | Validada y documentada |

En GitHub, cada estado se marca con una etiqueta en el issue, y el pull request que implementa el cambio lo referencia (`Closes #12`).
