// los ids de Data Dragon son alfanuméricos (ej. MonkeyKing); lo demás se corta antes de llegar a Mongo
const ID_VALIDO = /^[A-Za-z0-9]{1,40}$/;

function validarId(req, res, next) {
  if (!ID_VALIDO.test(req.params.id)) return res.status(400).json({ error: 'Identificador inválido' });
  next();
}

module.exports = { validarId };
