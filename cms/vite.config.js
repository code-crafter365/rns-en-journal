import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// UI source lives in ui/; built files go to ui/dist and are served by server/index.js.
export default defineConfig({
  root: 'ui',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
  server: {
    port: 5174,
    proxy: { '/api': 'http://127.0.0.1:4100', '/uploads': 'http://127.0.0.1:4100', '/import-files': 'http://127.0.0.1:4100' },
  },
});
