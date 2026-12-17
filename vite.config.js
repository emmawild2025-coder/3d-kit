import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const r = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: 'app',
  publicDir: false,
  base: './',
  server: {
    host: true,
    port: 5173,
    open: false,
    fs: { allow: [r('.')] },
  },
  resolve: {
    alias: [
      { find: /^three$/, replacement: r('./node_modules/three/build/three.module.js') },
      { find: /^three\/addons\/(.*)$/, replacement: r('./node_modules/three/examples/jsm/$1') },
    ],
  },
  build: {
    target: 'esnext',
    outDir: r('./dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: r('./app/index.html'),
    },
  },
});
