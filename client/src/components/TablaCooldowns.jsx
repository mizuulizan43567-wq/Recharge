import { abilityHasteTotal, cooldownReal, formatearSegundos } from '../logic/cooldown';

// HU-004 cooldown por nivel, HU-005 y HU-013 cooldown real. Una columna por habilidad y una fila por nivel.
export function TablaCooldowns({ habilidades, ahManual, items, runas }) {
  const niveles = Math.max(...habilidades.map((h) => h.nivelMaximo));
  const columnas = habilidades.map((h) => ({ ...h, ah: abilityHasteTotal(h.codigo, ahManual, items, runas) }));
  const celda = (h, base) => {
    const real = cooldownReal(base, h.ah);
    return (
      <>
        <strong>{formatearSegundos(real)} s</strong>
        {h.ah > 0 && <small className="base">base {formatearSegundos(base)} s</small>}
      </>
    );
  };

  return (
    <div className="tabla-envoltura">
      <table className="tabla">
        <caption className="sr-only">Cooldown de cada habilidad por nivel, en segundos</caption>
        <thead>
          <tr>
            <th scope="col">Nivel</th>
            {columnas.map((h) => (
              <th scope="col" key={h.codigo}>
                <span className="codigo">{h.codigo}</span>
                <span className="nombre-habilidad">{h.nombre}</span>
                <span className="ah">{h.ah} AH</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: niveles }, (_, i) => (
            <tr key={i}>
              <th scope="row">{i + 1}</th>
              {columnas.map((h) => {
                if (h.cooldownUnico) {
                  return i === 0 ? (
                    <td key={h.codigo} rowSpan={niveles} className="unico">
                      {celda(h, h.cooldownPorNivel[0])}
                      <small>igual en todos los niveles</small>
                    </td>
                  ) : null;
                }
                return i < h.nivelMaximo
                  ? <td key={h.codigo}>{celda(h, h.cooldownPorNivel[i] ?? h.cooldownPorNivel.at(-1))}</td>
                  : <td key={h.codigo} className="vacio" aria-label="no aplica">—</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
