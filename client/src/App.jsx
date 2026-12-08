import { useEffect, useState } from 'react';
import { api } from './services/api';
import { useCarga } from './useCarga';
import { MAX_ITEMS, validarAbilityHaste } from './logic/cooldown';
import { ListaCampeones } from './components/ListaCampeones';
import { TablaCooldowns } from './components/TablaCooldowns';
import { Selector } from './components/Selector';
import { BotonTema } from './components/BotonTema';
import { Cargando, Error } from './components/Estado';

// La preferencia de tema es solo de interfaz: se guarda en el navegador. Si el navegador lo bloquea, se ignora.
const leerTema = () => { try { return localStorage.getItem('recharge-tema') || 'oscuro'; } catch { return 'oscuro'; } };
const guardarTema = (t) => { try { localStorage.setItem('recharge-tema', t); } catch { /* sin almacenamiento */ } };

export default function App() {
  const [tema, setTema] = useState(leerTema);
  const [busqueda, setBusqueda] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);
  const [textoAh, setTextoAh] = useState('');
  const [ahManual, setAhManual] = useState(0);
  const [items, setItems] = useState([]);
  const [runas, setRunas] = useState([]);

  const campeones = useCarga(api.campeones, 'campeones');
  const detalle = useCarga(() => api.campeon(seleccionado), seleccionado);
  const listaItems = useCarga(api.items, 'items');
  const listaRunas = useCarga(api.runas, 'runas');

  useEffect(() => { document.documentElement.dataset.tema = tema; guardarTema(tema); }, [tema]);

  const validacion = validarAbilityHaste(textoAh);
  const cambiarAh = (texto) => {
    setTextoAh(texto);
    const r = validarAbilityHaste(texto);
    if (r.ok) setAhManual(r.valor);  // un valor inválido no recalcula: se mantiene el último válido
  };

  return (
    <div className="app">
      <header className="barra">
        <h1 className="marca">Recharge</h1>
        <p className="lema">Calculadora de cooldown de League of Legends</p>
        <BotonTema tema={tema} onCambiar={setTema} />
      </header>

      <div className="contenido">
        <ListaCampeones carga={campeones} busqueda={busqueda} onBuscar={setBusqueda}
          seleccionado={seleccionado} onSeleccionar={setSeleccionado} />

        <main className="principal">
          <section className="panel detalle" aria-live="polite">
            {!seleccionado && (
              <div className="vacio-detalle">
                <h2>Elige un campeón</h2>
                <p>Selecciónalo en la lista para ver el cooldown de sus habilidades en cada nivel.</p>
              </div>
            )}
            {seleccionado && detalle.cargando && <Cargando texto="Cargando habilidades…" />}
            {seleccionado && detalle.error && <Error texto="No se pudo cargar el detalle del campeón." />}
            {detalle.datos && (
              <>
                <div className="cabecera-campeon">
                  <img src={detalle.datos.imagenUrl} alt="" width="64" height="64" />
                  <div>
                    <h2>{detalle.datos.nombre}</h2>
                    {detalle.datos.titulo && <p className="titulo">{detalle.datos.titulo}</p>}
                  </div>
                  <label className="campo-ah">
                    <span>Ability Haste manual</span>
                    <input type="text" inputMode="decimal" autoComplete="off" maxLength={6} placeholder="0" value={textoAh}
                      aria-invalid={!validacion.ok} aria-describedby="ayuda-ah" onChange={(e) => cambiarAh(e.target.value)} />
                  </label>
                </div>
                <p id="ayuda-ah" className={validacion.ok ? 'ayuda' : 'ayuda ayuda-error'} role={validacion.ok ? undefined : 'alert'}>
                  {validacion.ok
                    ? 'El Ability Haste de cada columna suma el valor manual y el de los ítems y runas seleccionados.'
                    : validacion.mensaje}
                </p>
                <TablaCooldowns habilidades={detalle.datos.habilidades} ahManual={ahManual} items={items} runas={runas} />
              </>
            )}
          </section>

          <div className="selectores">
            <Selector titulo="Ítems con Ability Haste" carga={listaItems} seleccion={items} onCambiar={setItems} limite={MAX_ITEMS} />
            {/* shortcut: las runas no tienen límite de selección; definir el máximo cuando se decida (CA-012.3) */}
            <Selector titulo="Runas con Ability Haste" carga={listaRunas} seleccion={runas} onCambiar={setRunas} />
          </div>
        </main>
      </div>

      {/* Aviso exigido por la política "Legal Jibber Jabber" de Riot Games para proyectos de fans */}
      <footer className="pie">
        Recharge no está respaldado por Riot Games y no refleja las opiniones de Riot Games ni de nadie oficialmente
        involucrado en la producción o gestión de sus propiedades. Riot Games y todas las propiedades asociadas son marcas
        comerciales o marcas registradas de Riot Games, Inc.
      </footer>
    </div>
  );
}
