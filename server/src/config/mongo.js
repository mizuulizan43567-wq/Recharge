const { MongoClient } = require('mongodb');

async function conectar(uri, nombreBaseDatos) {
  const cliente = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, appName: 'recharge' });
  await cliente.connect();
  return { cliente, db: cliente.db(nombreBaseDatos) };
}

module.exports = { conectar };
