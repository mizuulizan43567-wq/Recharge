# Cómo contribuir a Recharge

Gracias por tu interés. Para pedir un cambio sin programarlo, usa el [proceso de solicitud de cambios](docs/proceso-cambios.md).

## Preparar el entorno

Sigue el [manual de instalación](docs/manual-instalacion.md). Para las pruebas de integración necesitas un MongoDB **local**: nunca ejecutes las pruebas contra Atlas.

## Ramas

| Rama | Uso |
|---|---|
| `main` | Siempre estable y desplegable. Cada push despliega en Render y Vercel |
| `feature/<descripcion>` | Funciones nuevas o mejoras, por ejemplo `feature/filtro-por-rol` |
| `fix/<descripcion>` | Corrección de errores, por ejemplo `fix/valor-runa-comodin` |
| `docs/<descripcion>` | Solo documentación |

No se hace push directo a `main`: los cambios entran por pull request.

## Commits

Mensajes cortos, en español e imperativo, con un prefijo según el tipo ([Conventional Commits](https://www.conventionalcommits.org/es/)):

| Prefijo | Uso | Ejemplo |
|---|---|---|
| `feat:` | Función nueva | `feat(client): filtrar campeones por rol` |
| `fix:` | Corrección de un error | `fix(api): responder 404 a ids inexistentes` |
| `test:` | Pruebas | `test(e2e): agregar caso del séptimo ítem` |
| `docs:` | Documentación | `docs: actualizar manual de usuario` |
| `data:` | Cambios de datos u overrides | `data: corregir Ability Haste de la runa Comodín` |
| `chore:` | Configuración, dependencias, despliegue | `chore: actualizar dependencias` |

Un commit = un cambio con sentido propio. Evita commits gigantes que mezclen varias cosas.

## Antes de abrir un pull request

```bash
cd server && MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm test
cd ../client && npm test && npm run build
```

- Todas las pruebas deben pasar, y el cambio debe traer su propia prueba.
- Actualiza la documentación que corresponda (README, manuales, plan de pruebas).
- Nunca subas el archivo `.env` ni credenciales. Si agregas una variable, documéntala en `.env.example` y en el manual de instalación.
- En la descripción del pull request, indica qué solicitud de cambio resuelve (`Closes #12`).

## Estilo del código

- Nombres en español: camelCase para funciones y variables, PascalCase para componentes, MAYÚSCULAS para constantes.
- La API solo lee desde las vistas `v_*`; la lógica de cálculo vive en `client/src/logic/` como funciones puras.
- Comentarios solo para explicar el porqué, no el qué.
