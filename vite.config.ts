// Конфіг збирача Vite: React, Tailwind і PWA (іконка, офлайн, «апка» на домашньому екрані)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'

// Прев'ю гілки збирається в підпапку /my-planner-app/preview/<гілка>/.
// Адресу передає GitHub Actions через змінну оточення BASE_PATH.
// 📖 Змінна оточення (env) — налаштування, яке передають програмі ззовні, не змінюючи код
const base = process.env.BASE_PATH || '/my-planner-app/'
const isPreview = !!process.env.VITE_PREVIEW_BRANCH

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // У прев'ю PWA вимкнена: воно живе тимчасово, офлайн і іконка йому не потрібні
      disable: isPreview,
      registerType: 'autoUpdate',
      workbox: {
        // Головна апка не має перехоплювати сторінки прев'ю, інакше замість прев'ю відкриється вона
        navigateFallbackDenylist: [/\/preview\//],
      },
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Мій планер',
        short_name: 'Планер',
        lang: 'uk',
        start_url: '/my-planner-app/',
        scope: '/my-planner-app/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f2f2f7',
        theme_color: '#ffffff',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
})
