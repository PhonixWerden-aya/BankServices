import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Les appels /api/... sont redirigés vers le backend (npm run dev à la racine, port 3000).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
