import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// 5173 tiene que ser igual a FRONTEND_URL de la API (CORS)
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
