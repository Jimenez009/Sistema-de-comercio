import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readdirSync } from 'fs';

const dir = import.meta.dirname;

const paginas = Object.fromEntries(
  readdirSync(dir)
    .filter((archivo) => archivo.endsWith('.html'))
    .map((archivo) => [archivo.replace('.html', ''), resolve(dir, archivo)])
);

export default defineConfig({
  build: {
    rollupOptions: {
      input: paginas,
    },
  },
});