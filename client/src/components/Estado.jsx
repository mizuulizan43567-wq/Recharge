// Indicador de carga y mensaje de error reutilizables (RNF07: los errores se informan sin romper la interfaz).
export function Cargando({ texto = 'Cargando…' }) {
  return <p className="estado" role="status"><span className="girando" aria-hidden="true" />{texto}</p>;
}

export function Error({ texto }) {
  return <p className="estado estado-error" role="alert">{texto}</p>;
}
