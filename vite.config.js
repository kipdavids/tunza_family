import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config/
export default defineConfig({
  // Use relative base so compiled assets load properly whether mounted at / or /tunza/
  base: './',
  plugins: [
    vue(),
    tailwindcss(),
  ],
  server: {
    host: '0.0.0.0',
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4100',
        changeOrigin: true,
        secure: false,
      },
      '/tunza/api': {
        target: 'http://127.0.0.1:4100',
        changeOrigin: true,
        secure: false,
      }
    }
  }
});
