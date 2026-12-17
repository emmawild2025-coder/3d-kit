import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  publicDir: false,
  base: './',
  server: {
    host: true,
    port: 5173,
    open: false,
    fs: { allow: ['.'] },
  },
  resolve: {
    alias: [
      { find: /^three$/, replacement: '/node_modules/three/build/three.module.js' },
      { find: /^three\/addons\/(.*)$/, replacement: '/node_modules/three/examples/jsm/$1' },
    ],
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    rollupOptions: {
      input: '/app/index.html',
    },
  },
});
