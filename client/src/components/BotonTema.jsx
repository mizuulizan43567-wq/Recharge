// HU-014: alterna entre tema claro y oscuro.
export function BotonTema({ tema, onCambiar }) {
  const oscuro = tema === 'oscuro';
  return (
    <button type="button" className="boton-tema" aria-pressed={oscuro} onClick={() => onCambiar(oscuro ? 'claro' : 'oscuro')}>
      <span aria-hidden="true">{oscuro ? '☾' : '☀'}</span> {oscuro ? 'Tema oscuro' : 'Tema claro'}
    </button>
  );
}
