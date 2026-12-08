# Manual de usuario — Recharge

Recharge calcula cuánto tardan en recargarse las habilidades de un campeón de League of Legends según el Ability Haste que tenga. Funciona en el navegador, en computador o celular, sin instalar nada ni registrarse.

## Conceptos

- **Cooldown:** tiempo que tarda una habilidad en volver a estar disponible después de usarla.
- **Ability Haste (AH):** estadística que reduce el cooldown. Proviene de ítems, runas y otras bonificaciones.
- **Fórmula:** `cooldown real = cooldown base / (1 + Ability Haste / 100)`. Por ejemplo, una habilidad de 10 s con 100 de Ability Haste queda en 5 s.

## Pantalla principal

![Pantalla inicial de Recharge](img/inicio.png)

| Zona | Qué contiene |
|---|---|
| Izquierda | Buscador y listado de campeones |
| Centro | Detalle del campeón elegido: campo de Ability Haste manual y tabla de cooldowns |
| Abajo | Ítems y runas que otorgan Ability Haste |
| Arriba a la derecha | Botón de tema claro u oscuro |
| Pie de página | Aviso legal de Riot Games |

## Flujo principal: calcular el cooldown real

![Detalle de un campeón con ítems y runas](img/vista-completa.png)

1. **Busca el campeón.** Escribe parte de su nombre en el buscador. No importan las mayúsculas ni las tildes: "ahr" encuentra a Ahri. Si nada coincide, aparece "Sin resultados"; borra el texto para ver todos.
2. **Elígelo.** Haz clic en su nombre. El detalle aparece en la misma pantalla, sin cambiar de página. Para ver otro campeón, haz clic en otro nombre.
3. **Revisa la tabla.** Hay una columna por habilidad (Q, W, E y R) y una fila por nivel. Si una habilidad tiene el mismo cooldown en todos sus niveles, el valor aparece una sola vez con la nota "igual en todos los niveles". Los niveles que una habilidad no tiene se marcan con "—".
4. **Ingresa tu Ability Haste.** Escribe un número en **Ability Haste manual**. La tabla se recalcula al instante: cada celda muestra el cooldown real en grande y, debajo, el valor base.
5. **Agrega ítems y runas.** Haz clic en un ítem o una runa para sumarlo; vuelve a hacer clic para quitarlo. Su Ability Haste se suma al valor manual. El total de cada columna aparece en el encabezado (por ejemplo, "50 AH").

![Tabla de cooldowns con el valor real y el base](img/tabla-cooldowns.png)

## Ítems y runas

![Selector de ítems con el contador de espacios](img/selector-items.png)

- Cada tarjeta muestra la imagen, el nombre y el Ability Haste que otorga (por ejemplo, "+20").
- Algunas solo afectan a ciertas habilidades, y la tarjeta lo indica:
  - **"solo R"** (u otra letra): se suma solo a esa columna. Ejemplo: la runa Cazador Definitivo.
  - **"Q, W y E":** se suma a las habilidades básicas, pero no a la R. Ejemplo: la runa Leyenda: Aceleración.
  - Sin indicación: se suma a las cuatro habilidades.
- **Máximo 6 ítems**, igual que en el juego. El contador muestra los espacios usados ("2 / 6"). Con 6 elegidos, el resto se desactiva y aparece un aviso; quita uno para agregar otro.
- Las runas no tienen límite.
- **Quitar todo** vacía la selección de esa sección.

## Valores que no se aceptan

| Escribes | Qué pasa |
|---|---|
| Un número (por ejemplo `30` o `12.5`) | Se aplica al cálculo. Los decimales se escriben con punto, no con coma |
| Nada o `0` | Se muestran los cooldowns base, sin reducción |
| Un número negativo o texto (por ejemplo `-5` o `abc`) | Aparece un aviso en rojo y la tabla mantiene el último valor válido |

## Tema claro y oscuro

Pulsa el botón de la esquina superior derecha. La aplicación recuerda tu elección la próxima vez que la abras en el mismo navegador.

![Tema claro](img/tema-claro.png)

## En el celular

La pantalla se reorganiza en una sola columna: el listado arriba, luego el detalle y al final los ítems y runas. La tabla se ajusta al ancho de la pantalla.

## Mensajes de error

| Mensaje | Qué significa | Qué hacer |
|---|---|---|
| "No se pudo cargar la lista de campeones…" | No hay conexión con el servidor | Revisa tu conexión y recarga la página |
| "No se pudo cargar el detalle del campeón." | Falló la consulta de ese campeón | Vuelve a elegirlo o recarga la página |
| "No se pudo cargar la sección…" | No se pudieron obtener los ítems o las runas | Recarga la página |

La versión publicada puede tardar hasta un minuto en responder la primera vez si nadie la usó recientemente, porque el servidor gratuito se suspende cuando está inactivo. Después responde normal.

## Preguntas frecuentes

**¿Los datos están actualizados?** Se cargan desde Data Dragon, la fuente oficial de Riot Games, y se actualizan con cada parche del juego.

**¿Guarda mis datos?** No. Recharge no pide registro ni guarda información personal. Solo recuerda el tema elegido, en tu propio navegador.

**¿Encontraste un error o quieres pedir un cambio?** Sigue el [proceso de solicitud de cambios](proceso-cambios.md).
