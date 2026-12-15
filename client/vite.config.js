import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite runs the frontend on http://localhost:5173.
// The "proxy" forwards every request that starts with /api to our Express
// backend on port 3000, so the frontend can just call fetch('/api/...').
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
