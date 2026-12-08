# Despliegue en la nube — Recharge

Recharge se publica en tres servicios gratuitos: el frontend en **Vercel**, la API en **Render** y la base de datos en **MongoDB Atlas**.

| Parte | Servicio | URL |
|---|---|---|
| Frontend | Vercel | [recharge-self.vercel.app](https://recharge-self.vercel.app) |
| API | Render | [recharge-api-68wx.onrender.com](https://recharge-api-68wx.onrender.com/campeones) |
| Base de datos | MongoDB Atlas (M0, São Paulo) | Privada: solo accesible con usuario y contraseña |

## Arquitectura de despliegue

```mermaid
flowchart LR
  subgraph Usuario
    N[Navegador]
  end
  subgraph Vercel
    F[Frontend React<br/>archivos estáticos de client/dist]
  end
  subgraph Render
    A[API Express<br/>server/ · npm start]
  end
  subgraph Atlas[MongoDB Atlas]
    B[(Base recharge<br/>3 réplicas)]
  end
  DD[Data Dragon<br/>CDN de Riot]
  PC[Computador del<br/>administrador]

  N -->|1. HTTPS: descarga la app| F
  N -->|2. HTTPS GET /campeones, /items, /runas| A
  A -->|3. TLS, usuario api_lector solo lectura| B
  N -->|imágenes| DD
  PC -->|npm run db:seed, una vez por parche<br/>usuario carga_escritura| B
  DD -->|datos del parche| PC
```

1. El navegador descarga la aplicación desde Vercel.
2. La aplicación pide los datos a la API en Render. CORS solo acepta peticiones del dominio de Vercel.
3. La API lee la base de datos con el usuario de solo lectura. La carga de un parche nuevo se hace desde el computador del administrador, con el otro usuario; no requiere volver a desplegar.

## Variables de entorno por plataforma

| Plataforma | Variable | Valor |
|---|---|---|
| Render | `MONGODB_URI_LECTURA` | Cadena de conexión de `api_lector` (se ingresa en el panel, nunca en el código) |
| Render | `MONGODB_DB` | `recharge` |
| Render | `FRONTEND_URL` | URL de producción de Vercel, sin `/` al final: `https://recharge-self.vercel.app`. No usar la URL de un despliegue puntual (`recharge-xxxx-...vercel.app`), que Vercel protege con inicio de sesión |
| Render | `TRUST_PROXY` | `1` (Render pone un proxy delante de la API) |
| Render | `NODE_VERSION` | `22` |
| Vercel | `VITE_API_URL` | URL de Render, sin `/` al final: `https://recharge-api-68wx.onrender.com` |

`PORT` no se define: Render lo asigna y la API lo lee automáticamente.

## Paso 1: permitir la conexión desde Render en Atlas

Render, en su plan gratuito, no tiene una dirección IP fija, así que Atlas no puede autorizar una IP específica. En **Security → Network Access → Add IP Address**, se agrega `0.0.0.0/0` (cualquier IP) **sin** marcarla como temporal.

Este riesgo se acepta con estas medidas:

- La base sigue exigiendo usuario y contraseña, y la conexión va cifrada con TLS.
- La API se conecta con `api_lector`, que **solo puede leer**. Aunque alguien obtuviera esa cadena, no podría modificar los datos.
- Las contraseñas son largas y únicas, y solo están en el panel de Render y en el `.env` del administrador.
- Con un plan pagado de Render (IP de salida fija) se reemplazaría `0.0.0.0/0` por esas IP.

## Paso 2: publicar la API en Render

1. Entrar a [render.com](https://render.com) con la cuenta de GitHub.
2. **New → Blueprint** y elegir el repositorio. Render lee [`render.yaml`](../render.yaml) y propone el servicio `recharge-api`.
   - Alternativa manual: **New → Web Service**, con *Root Directory* `server`, *Build Command* `npm ci`, *Start Command* `npm start` y plan *Free*.
3. Completar las variables de la tabla anterior. En `FRONTEND_URL` se puede poner temporalmente `http://localhost:5173`; se corrige en el paso 4.
4. **Deploy**. Cuando termine, abrir `https://<servicio>.onrender.com/campeones`: debe mostrar la lista de campeones en JSON.

## Paso 3: publicar el frontend en Vercel

1. Entrar a [vercel.com](https://vercel.com) con la cuenta de GitHub.
2. **Add New → Project** e importar el repositorio.
3. En **Root Directory**, elegir `client`. Vercel detecta Vite: *Build Command* `npm run build`, *Output Directory* `dist`.
4. En **Environment Variables**, agregar `VITE_API_URL` con la URL de Render.
5. **Deploy**. Vercel entrega una URL de producción del tipo `https://<proyecto>.vercel.app`.

## Paso 4: conectar ambos

1. En Render → **Environment**, cambiar `FRONTEND_URL` por la URL de producción de Vercel y guardar. Render vuelve a desplegar solo.
2. Anotar ambas URL en el [README](../README.md), en esta página y en el aula virtual.

## Paso 5: verificar

Abrir la URL de Vercel en una **ventana de incógnito** (evita datos guardados en el navegador) y ejecutar los casos CF-18 a CF-20 del [plan de pruebas](../tests/plan-pruebas.md):

- [ ] CF-18: carga el listado con los 173 campeones.
- [ ] CF-19: al elegir un campeón, escribir 20 de Ability Haste y marcar un ítem y una runa, la tabla se recalcula.
- [ ] CF-20: lo mismo funciona en Firefox y Edge.
- [ ] En la consola del navegador (F12) no hay errores de CORS.

Resultado del 8 de diciembre de 2026: los tres casos en OK (ver [resultados](../tests/resultados.md)). Para repetirlo, guardar una captura de cada caso, con la fecha visible (por ejemplo, el reloj de la barra de tareas), en `tests/evidencias/despliegue/`, y completar la tabla "Despliegue" de [resultados.md](../tests/resultados.md).

## Operación

- **Arranque en frío:** el plan gratuito de Render suspende la API tras unos 15 minutos sin uso, y la primera petición puede tardar cerca de un minuto. Antes de una presentación, abrir `https://<servicio>.onrender.com/campeones` y esperar a que responda. Una API "dormida" no está caída: responde al despertar.
- **Revisar 24 horas antes de entregar o presentar** que ambas URL respondan.
- **Nuevo parche del juego:** desde el computador del administrador, `npm run db:seed` en `server`. La app publicada muestra los datos nuevos sin volver a desplegar.
- **Nueva versión del código:** cada `git push` a `main` vuelve a desplegar Render y Vercel automáticamente.
- **Volver atrás:** Render y Vercel guardan los despliegues anteriores; desde su panel, **Rollback** o **Promote** sobre la versión anterior.
- **Registros:** en Render → **Logs** se ven los errores de la API; en Vercel → **Deployments** el resultado de cada compilación.
