import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Same-origin in dev: the browser talks to Vite, which forwards API and socket traffic to the backend,
// so the HttpOnly session cookie works without CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
});
