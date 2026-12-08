# Recharge

**Calculadora del cooldown real de las habilidades de League of Legends.**

Recharge muestra el tiempo de recarga de las cuatro habilidades (Q, W, E y R) de cada campeón en todos sus niveles, y lo recalcula al instante según el Ability Haste que el jugador ingresa a mano o que obtiene de hasta 6 ítems y de sus runas. Es gratuita, funciona en el navegador y no requiere registro.

| | |
|---|---|
| **Aplicación publicada** | [recharge-self.vercel.app](https://recharge-self.vercel.app) |
| **API publicada** | [recharge-api-68wx.onrender.com/campeones](https://recharge-api-68wx.onrender.com/campeones) (la primera petición puede tardar ~50 s si estaba inactiva) |
| **Elevator Pitch (YouTube)** | [youtu.be/wACumFuO0yU](https://youtu.be/wACumFuO0yU) |
| **Repositorio** | [github.com/mizuulizan43567-wq/Recharge](https://github.com/mizuulizan43567-wq/Recharge) |
| **Autor** | Oscar Javier Lizana Abarca — INACAP Sede Maipú, 2026 |

![Recharge: detalle de un campeón con la tabla de cooldowns, ítems y runas](docs/img/vista-completa.png)

## Qué hace

- Lista y busca los 173 campeones del juego, sin distinguir mayúsculas ni tildes.
- Muestra el cooldown base de Q, W, E y R en todos sus niveles (hasta 6).
- Calcula el cooldown real con la fórmula oficial: **CD real = CD base / (1 + Ability Haste / 100)**.
- Suma el Ability Haste manual, el de hasta 6 ítems y el de las runas, respetando a qué habilidad aplica cada uno (todas, solo Q/W/E o una sola).
- Tema claro y oscuro, recordado entre visitas, y diseño adaptable a celular.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite 8 (aplicación de una sola página) |
| API | Node.js + Express 5, con Helmet, CORS y límite de peticiones |
| Base de datos | MongoDB Atlas (plan gratuito M0, réplica de 3 nodos) |
| Datos | Data Dragon, la fuente oficial de datos de Riot Games |
| Pruebas | `node:test`, Puppeteer (navegador), autocannon (carga), mongosh |
| Despliegue | Vercel (frontend) y Render (API) |

```mermaid
flowchart LR
  U[Navegador] -->|HTTPS| F[Frontend React<br/>Vercel]
  F -->|GET JSON| A[API Express<br/>Render]
  A -->|usuario de solo lectura| B[(MongoDB Atlas<br/>vistas v_*)]
  D[Data Dragon] -->|npm run db:seed<br/>una vez por parche| B
```

## Cómo ejecutarlo en tu computador

Necesitas **Node.js 20.19 o superior** y una base MongoDB (Atlas o local). El paso a paso completo, con la configuración de Atlas y la solución de problemas, está en el [manual de instalación](docs/manual-instalacion.md).

```bash
# 1. Instalar dependencias
cd server && npm install
cd ../client && npm install

# 2. Configurar las variables de entorno
cd ../server
cp .env.example .env          # en Windows: copy .env.example .env
#    completar MONGODB_URI_LECTURA y MONGODB_URI_CARGA

# 3. Crear la base de datos y cargar el catálogo desde Data Dragon
npm run db:setup
npm run db:seed
npm run db:verificar          # comprueba los privilegios de cada usuario

# 4. Levantar la API (terminal 1)
npm start                     # http://localhost:3000

# 5. Levantar el frontend (terminal 2)
cd ../client
npm run dev                   # http://localhost:5173
```

## Estructura del repositorio

```
recharge/
├── client/            Frontend React (componentes, lógica de cálculo y sus pruebas)
├── server/            API Express, carga desde Data Dragon y pruebas unitarias y de integración
│   ├── src/           rutas → controladores → repositorios (capas)
│   ├── db/            esquemas, vistas y despliegue (usados por la API y los scripts)
│   └── scripts/       db:setup, db:seed, db:verificar
├── db/                script.js (creación de la base) y procedimientos.js (mantención)
├── tests/             plan y resultados de pruebas, pruebas funcionales, de carga y evidencias
├── docs/              manuales, despliegue, modelo de datos, cambios y mantenciones
└── render.yaml        configuración del despliegue de la API
```

## Base de datos: por qué no hay archivos `.sql`

Recharge usa **MongoDB**, una base de datos no relacional. MongoDB no ejecuta SQL ni tiene `CREATE PROCEDURE`, así que un `script.sql` no correría en la base entregada. En su lugar, el repositorio incluye los equivalentes que sí se ejecutan con `mongosh`:

| Pedido | Equivalente en Recharge | Qué hace |
|---|---|---|
| `script.sql` (creación + datos de prueba) | [`db/script.js`](db/script.js) | Crea las colecciones con validación `$jsonSchema`, los índices y las 4 vistas; opcionalmente inserta datos de prueba |
| Procedimientos almacenados de extracción | Vistas `v_*` ([`server/db/procedimientos.js`](server/db/procedimientos.js)) | Consultas guardadas en la base; la API solo lee desde ellas |
| `procedimientos.sql` (mantención) | [`db/procedimientos.js`](db/procedimientos.js) | 8 procedimientos con nombre y parámetros: estado, integridad, respaldo, restauración, ajustes de Ability Haste y limpieza |

```bash
mongosh "<MONGODB_URI_CARGA>" --file db/script.js
mongosh "<MONGODB_URI_CARGA>" --eval "load('db/procedimientos.js'); rc_estadoCatalogo()"
```

El modelo de datos y su diagrama están en [docs/db/modelo.md](docs/db/modelo.md).

## Pruebas

80 casos: 44 automatizados de unidad e integración, 12 de procedimientos de base de datos, 17 funcionales en el navegador, 4 de carga y 3 sobre la versión desplegada.

- [Plan de pruebas](tests/plan-pruebas.md)
- [Resultados](tests/resultados.md) con [evidencias](tests/evidencias/)

```bash
cd server && MONGODB_URI_PRUEBA=mongodb://127.0.0.1:27017 npm test   # nunca contra Atlas
cd client && npm test
```

## Documentación

| Documento | Contenido |
|---|---|
| [Manual de instalación](docs/manual-instalacion.md) | Requisitos, dependencias, configuración de Atlas, variables de entorno y problemas comunes |
| [Manual de usuario](docs/manual-usuario.md) | Funcionalidades y flujos principales, con capturas |
| [Despliegue](docs/deploy.md) | Arquitectura en la nube y pasos en Render, Vercel y Atlas |
| [Documentación del código](docs/documentacion-codigo.md) | Módulos, funciones públicas, parámetros y dependencias |
| [Modelo de datos](docs/db/modelo.md) | Colecciones, vistas, usuarios y diagrama |
| [Proceso de cambios](docs/proceso-cambios.md) | Cómo pedir modificaciones y cómo se evalúan |
| [Protocolo de mantenciones](docs/protocolo-mantenciones.md) | Mantención correctiva, preventiva, adaptativa y perfectiva |
| [Pruebas](docs/pruebas.md) | Índice del plan, resultados y evidencias |
| [Cómo contribuir](CONTRIBUTING.md) | Ramas, commits y revisión |

## Seguridad

- Las credenciales van en `server/.env`, que no se sube al repositorio. Usa `server/.env.example` como plantilla.
- La API usa un usuario de base de datos de **solo lectura**; la carga usa otro con permisos de escritura.
- CORS solo para el frontend y solo `GET`, cabeceras de seguridad con Helmet, límite de 100 peticiones por minuto y errores genéricos.

## Licencia y aviso legal

El código está bajo la [licencia MIT](LICENSE).

Recharge no está respaldado por Riot Games y no refleja las opiniones de Riot Games ni de nadie oficialmente involucrado en la producción o gestión de sus propiedades. Riot Games y todas las propiedades asociadas son marcas comerciales o marcas registradas de Riot Games, Inc. Los nombres, imágenes y valores del juego provienen de Data Dragon y se usan según la política "Legal Jibber Jabber" de Riot Games.
