import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  // 相対パスで出力する（GitHub Pages の https://hiroumi.github.io/moonwalking/ のようなサブフォルダでも動くように）
  base: './',
  server: { port: 5174 },
  build: {
    rollupOptions: {
      input: {
        compare: resolve(import.meta.dirname, 'index.html'),
        walk: resolve(import.meta.dirname, 'walk.html'),
        base: resolve(import.meta.dirname, 'base.html'),
        baseV1: resolve(import.meta.dirname, 'archive/v1/base.html'),
        baseV2: resolve(import.meta.dirname, 'archive/v2/base.html'),
        baseV3: resolve(import.meta.dirname, 'archive/v3/base.html'),
        baseV4: resolve(import.meta.dirname, 'archive/v4/base.html'),
      },
    },
  },
});
