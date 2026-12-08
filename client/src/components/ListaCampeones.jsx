import { filtrarCampeones } from '../logic/cooldown';
import { Cargando, Error } from './Estado';

// HU-001 listado, HU-002 búsqueda y HU-003 selección.
export function ListaCampeones({ carga, busqueda, onBuscar, seleccionado, onSeleccionar }) {
  const visibles = carga.datos ? filtrarCampeones(carga.datos, busqueda) : [];
  return (
    <aside className="panel lista">
      <label className="buscador">
        <span className="sr-only">Buscar campeón por nombre</span>
        <input type="search" placeholder="Buscar campeón por nombre" value={busqueda} maxLength={30}
          onChange={(e) => onBuscar(e.target.value)} />
      </label>
      {carga.cargando && <Cargando texto="Cargando campeones…" />}
      {carga.error && <Error texto="No se pudo cargar la lista de campeones. Revisa que la API esté encendida." />}
      {carga.datos && visibles.length === 0 && <p className="estado">Sin resultados para "{busqueda.trim()}"</p>}
      <ul className="campeones">
        {visibles.map((c) => (
          <li key={c.id}>
            <button type="button" className="campeon" aria-pressed={c.id === seleccionado} onClick={() => onSeleccionar(c.id)}>
              <img src={c.imagenUrl} alt="" width="36" height="36" loading="lazy" />
              <span>{c.nombre}</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
