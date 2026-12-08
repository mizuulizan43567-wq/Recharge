import { Cargando, Error } from './Estado';

const ALCANCE = { basicas: 'Q, W y E', Q: 'solo Q', W: 'solo W', E: 'solo E', R: 'solo R' };

// HU-010, HU-011, HU-012 · limite = máx. de espacios (6 para ítems)
export function Selector({ titulo, carga, seleccion, onCambiar, limite }) {
  const ids = new Set(seleccion.map((s) => s.id));
  const lleno = limite && seleccion.length >= limite;
  const alternar = (x) => {
    if (ids.has(x.id)) onCambiar(seleccion.filter((s) => s.id !== x.id));
    else if (!lleno) onCambiar([...seleccion, x]);
  };

  return (
    <section className="panel selector" aria-label={titulo}>
      <header className="selector-cabecera">
        <h3>{titulo}</h3>
        <span className="contador">{limite ? `${seleccion.length} / ${limite}` : `${seleccion.length} seleccionada${seleccion.length === 1 ? '' : 's'}`}</span>
        {seleccion.length > 0 && <button type="button" className="enlace" onClick={() => onCambiar([])}>Quitar todo</button>}
      </header>
      {lleno && <p className="aviso" role="status">Alcanzaste el máximo de {limite} espacios. Quita uno para agregar otro.</p>}
      {carga.cargando && <Cargando />}
      {carga.error && <Error texto={`No se pudo cargar la sección ${titulo}.`} />}
      <ul className="rejilla">
        {(carga.datos || []).map((x) => {
          const activo = ids.has(x.id);
          return (
            <li key={x.id}>
              <button type="button" className="ficha" aria-pressed={activo} disabled={!activo && lleno}
                title={`${x.nombre}: ${x.abilityHaste} Ability Haste${x.habilidadEspecifica ? ` (${ALCANCE[x.habilidadEspecifica]})` : ''}`}
                onClick={() => alternar(x)}>
                <img src={x.imagenUrl} alt="" width="40" height="40" loading="lazy" />
                <span className="ficha-nombre">{x.nombre}</span>
                <span className="ficha-ah">+{x.abilityHaste}{x.habilidadEspecifica && <em> {ALCANCE[x.habilidadEspecifica]}</em>}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
