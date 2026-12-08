// URL de la API en VITE_API_URL (.env)
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function pedir(ruta) {
  const resp = await fetch(`${BASE}${ruta}`);
  if (!resp.ok) throw new Error(resp.status === 404 ? 'No encontrado' : 'No se pudo cargar la información');
  return resp.json();
}

export const api = {
  campeones: () => pedir('/campeones'),
  campeon: (id) => pedir(`/campeones/${encodeURIComponent(id)}`),
  items: () => pedir('/items'),
  runas: () => pedir('/runas'),
};
