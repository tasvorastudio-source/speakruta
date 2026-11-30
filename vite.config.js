import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: { target: 'es2019', sourcemap: false },
  // En desarrollo, /api/tutor se reenvía a `npx wrangler dev` (puerto 8787).
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
