# Manual de instalación — Recharge

Este manual explica cómo dejar Recharge funcionando en un computador: requisitos, dependencias, base de datos, variables de entorno y ejecución. Para publicarlo en la nube, ver [deploy.md](deploy.md).

## 1. Requisitos

| Requisito | Versión | Para qué |
|---|---|---|
| Node.js (incluye npm) | 20.19 o superior | Ejecutar la API, el frontend y los scripts |
| Navegador moderno | Chrome, Edge, Firefox u Opera | Usar la aplicación |
| Cuenta de MongoDB Atlas | Plan gratuito M0 | Base de datos en la nube (también sirve un MongoDB local) |
| Conexión a internet | — | Descargar dependencias, conectarse a Atlas y cargar datos desde Data Dragon |
| mongosh (opcional) | 2.x | Ejecutar `db/script.js` y `db/procedimientos.js` |
| Git (opcional) | — | Clonar el repositorio |

Recharge no requiere Python ni instalar MongoDB en el computador si se usa Atlas.

## 2. Dependencias del proyecto

No se instalan una por una: `npm install` lee el `package.json` de cada carpeta.

| Carpeta | Dependencias |
|---|---|
| `server` | express, mongodb (controlador oficial), helmet, cors, express-rate-limit, dotenv |
| `client` | react, react-dom, vite, @vitejs/plugin-react |
| `tests/e2e` (solo pruebas) | puppeteer |
| `tests/carga` (solo pruebas) | autocannon |

## 3. Instalar Node.js

**Opción A, instalador:** descargar la versión LTS desde [nodejs.org](https://nodejs.org) y ejecutarla con las opciones por defecto.

**Opción B, Windows con winget:**

```powershell
winget install OpenJS.NodeJS.LTS
```

Después, **cerrar y volver a abrir la terminal** (o VS Code completo) y comprobar:

```powershell
node --version
npm --version
```

## 4. Obtener el código

```bash
git clone https://github.com/<usuario>/recharge.git
cd recharge
```

También se puede descargar como `.zip` desde GitHub (botón **Code → Download ZIP**) y descomprimirlo.

## 5. Instalar las dependencias

```bash
cd server
npm install
cd ../client
npm install
```

Cada comando crea una carpeta `node_modules`. Los avisos en amarillo (`warn`) no son errores.

## 6. Preparar la base de datos en MongoDB Atlas

1. Crear una cuenta en [mongodb.com/atlas](https://www.mongodb.com/atlas) y un cluster gratuito **M0**. Recharge usa la región São Paulo (`sa-east-1`), la más cercana a Chile.

   ![Creación del cluster gratuito en Atlas](img/atlas-cluster.png)

2. En **Security → Database Access**, crear dos usuarios con autenticación por contraseña:

   | Usuario | Rol | Lo usa |
   |---|---|---|
   | `api_lector` | `read` sobre la base `recharge` | La API (solo lee) |
   | `carga_escritura` | `readWrite` y `dbAdmin` sobre la base `recharge` | Los scripts de configuración, carga y mantención |

3. En **Security → Network Access**, agregar la IP del computador con **Add Current IP Address**. Para la nube, ver [deploy.md](deploy.md).

4. En **Database → Connect → Drivers**, copiar la cadena de conexión y reemplazar el usuario y la contraseña. Se necesita una cadena para cada usuario.

## 7. Configurar las variables de entorno

En `server`, copiar la plantilla y completarla:

```bash
cd server
cp .env.example .env          # Windows: copy .env.example .env
```

| Variable | Obligatoria | Ejemplo | Descripción |
|---|---|---|---|
| `MONGODB_URI_LECTURA` | Sí, para la API | `mongodb+srv://api_lector:<contraseña>@<cluster>.mongodb.net/` | Conexión con el usuario de solo lectura |
| `MONGODB_URI_CARGA` | Sí, para los scripts | `mongodb+srv://carga_escritura:<contraseña>@<cluster>.mongodb.net/` | Conexión con el usuario de escritura |
| `MONGODB_DB` | No | `recharge` | Nombre de la base |
| `FRONTEND_URL` | Sí, para la API | `http://localhost:5173` | Único origen al que la API responde (CORS) |
| `PORT` | No | `3000` | Puerto de la API |
| `TRUST_PROXY` | No | `0` | Proxies delante de la API: `0` en local, `1` en Render |
| `DDRAGON_LOCALE` | No | `es_MX` | Idioma de los nombres descargados |

En `client`, el archivo `.env` es opcional. Si no existe, el frontend usa `http://localhost:3000`:

| Variable | Ejemplo | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Dirección de la API |

El archivo `.env` **nunca** se sube al repositorio: ya está en `.gitignore`.

## 8. Crear la base y cargar los datos

Desde `server`:

```bash
npm run db:setup        # colecciones con validación, índices y vistas
npm run db:seed         # descarga el parche actual desde Data Dragon y lo publica
npm run db:verificar    # comprueba que cada usuario tenga solo los permisos que le corresponden
```

| `db:setup` | `db:seed` | `db:verificar` |
|---|---|---|
| ![db:setup](img/db-setup.png) | ![db:seed](img/db-seed.png) | ![db:verificar](img/db-verificar.png) |

Con `npm run db:seed:prueba` se puede simular la carga sin escribir en la base.

**Alternativa con mongosh:** el mismo resultado de `db:setup` se obtiene con el script de la raíz:

```bash
mongosh "<MONGODB_URI_CARGA>" --file db/script.js
```

## 9. Ejecutar

Se necesitan dos terminales abiertas al mismo tiempo.

```bash
# Terminal 1: API
cd server
npm start               # API de Recharge escuchando en http://localhost:3000

# Terminal 2: frontend
cd client
npm run dev             # http://localhost:5173
```

Abrir `http://localhost:5173` en el navegador. Para comprobar solo la API: `http://localhost:3000/campeones`. Para detener, presionar **Ctrl + C** en cada terminal.

**Versión de producción del frontend:** `npm run build` en `client` genera la carpeta `client/dist`, que puede servirse desde cualquier hosting de archivos estáticos.

## 10. Problemas comunes

| Síntoma | Causa | Solución |
|---|---|---|
| `npm` o `node` "no se reconoce como nombre de un cmdlet" | La terminal se abrió antes de instalar Node | Cerrar y abrir la terminal (o VS Code completo) |
| "la ejecución de scripts está deshabilitada en este sistema" | Política de PowerShell | Usar `npm.cmd` en lugar de `npm`, o ejecutar `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| "Missing script" al escribir `db:setup` | Falta `npm run` | Escribir `npm run db:setup` |
| `querySrv ECONNREFUSED` | La red no resuelve las direcciones `mongodb+srv://` | En Atlas, usar la cadena de conexión estándar (`mongodb://` con los 3 servidores) |
| "SSL alert number 80" | La IP del computador no está autorizada en Atlas | Agregarla en Network Access y esperar a que diga *Active* |
| "Server selection timed out" | Atlas no es alcanzable o la IP aún no se activa | Revisar Network Access; probar `Test-NetConnection <servidor> -Port 27017` |
| "Faltan variables de entorno" | No existe `server/.env` o está incompleto | Copiar `.env.example` como `.env` y completarlo |
| El frontend dice "No se pudo cargar la lista de campeones" | La API no está encendida o `FRONTEND_URL` no coincide | Levantar la API y revisar que `FRONTEND_URL` sea `http://localhost:5173` |
| `MODULE_NOT_FOUND` al hacer `npm start` | Carpetas mal copiadas (por ejemplo `src\src`) | Revisar que exista `server/src/server.js` |
