import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@paddleocr/paddleocr-js'] },
  build: { rollupOptions: { input: ['index.html', 'scale/index.html', 'storage/index.html', 'scanner/index.html'] } },
});
