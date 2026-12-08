import { useEffect, useState } from 'react';

export function useCarga(pedir, clave) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  useEffect(() => {
    if (clave === null) return;
    let vigente = true;  // ignora respuestas viejas si ya cambió la selección
    setEstado({ datos: null, cargando: true, error: null });
    pedir()
      .then((datos) => vigente && setEstado({ datos, cargando: false, error: null }))
      .catch((e) => vigente && setEstado({ datos: null, cargando: false, error: e.message }));
    return () => { vigente = false; };
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
  return estado;
}
