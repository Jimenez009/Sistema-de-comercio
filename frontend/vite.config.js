import { defineConfig } from 'vite';
import { resolve } from 'path';

const dir = import.meta.dirname;

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: resolve(dir, 'index.html'),
        login: resolve(dir, 'login.html'),
        perfil: resolve(dir, 'perfil.html'),
        admin: resolve(dir, 'admin.html'),
      },
    },
  },
});