import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // PWA: la app se puede instalar y abre sin conexión (Service Worker con los archivos de la app).
    // Los DATOS clínicos no los guarda el Service Worker: viven en IndexedDB (src/offline/),
    // con reglas propias de qué se guarda, cuándo se borra y cómo se sincroniza.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'CESFAM • Gestión Clínica',
        short_name: 'CESFAM',
        description: 'Portal clínico del programa materno-infantil del CESFAM',
        lang: 'es-CL',
        start_url: '/',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#0ea5e9',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico}'],
        // El bundle principal supera los 2 MB por defecto de Workbox (Cognito + React).
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Cualquier ruta de la SPA (/citados, /consulta/…) abre index.html sin conexión.
        navigateFallback: '/index.html',
      },
    }),
  ],
  define: {
    global: 'window',
  },
})
