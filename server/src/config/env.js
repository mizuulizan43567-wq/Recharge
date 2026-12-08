// Lectura y validación de las variables de entorno.
// Las credenciales viven en el archivo .env (excluido del repositorio), nunca en el código (SEG-01).
require('dotenv').config({ quiet: true });

function leerVariables(nombresRequeridos) {
  const faltantes = nombresRequeridos.filter((n) => !process.env[n] || process.env[n].trim() === '');
  if (faltantes.length > 0) {
    throw new Error(`Faltan variables de entorno: ${faltantes.join(', ')}. Copia .env.example como .env y completa los valores.`);
  }
  return {
    uriLectura: process.env.MONGODB_URI_LECTURA,
    uriCarga: process.env.MONGODB_URI_CARGA,
    baseDatos: process.env.MONGODB_DB || 'recharge',
    localeDdragon: process.env.DDRAGON_LOCALE || 'es_MX',
    origenFrontend: process.env.FRONTEND_URL,
    puerto: Number(process.env.PORT) || 3000,
    proxiesConfiables: Number(process.env.TRUST_PROXY) || 0,
  };
}

module.exports = { leerVariables };
