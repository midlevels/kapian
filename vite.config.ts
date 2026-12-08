import { defineConfig } from 'vite';

const base = process.env.GITHUB_ACTIONS === 'true' ? '/kapian/' : '/';

export default defineConfig({
  base,
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist/client',
  },
});
