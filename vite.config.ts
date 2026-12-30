/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  base: './',
  server: { host: true, port: 5173 },
  build: { outDir: '../dist', emptyOutDir: true },
  test: {
    environment: 'node',
    include: ['core/*.test.ts'],
    maxWorkers: 10, // 로컬 PC 코어의 절반까지만 쓴다
  },
});
