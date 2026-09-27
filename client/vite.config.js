// client/vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      // Проксируем API запросы на Express-бэкенд
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      }
    }
  }
})