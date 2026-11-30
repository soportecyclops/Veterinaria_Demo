import { defineConfig } from 'vite';
// base './' → el build funciona en cualquier subcarpeta (p. ej. /demos/barberia/)
export default defineConfig({ base: './', build: { target: 'es2020', chunkSizeWarningLimit: 900 } });
