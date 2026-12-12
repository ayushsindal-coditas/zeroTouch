import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const api = 'http://127.0.0.1:3000';
// The API refuses cross-origin POSTs, so the dev proxy drops the browser's Origin header.
const proxied = {
  target: api,
  configure: (p: { on: (e: 'proxyReq', f: (r: { removeHeader: (n: string) => void }) => void) => void }) =>
    p.on('proxyReq', (r) => r.removeHeader('origin')),
};

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/health': proxied, '/runs': proxied } },
  build: { outDir: 'dist', emptyOutDir: true },
});
