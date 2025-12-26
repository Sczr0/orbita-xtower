import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export const pwaManifest = {
  name: 'Orbita · Solar System',
  short_name: 'Orbita',
  description: '太阳系粒子可视化（支持离线使用）',
  theme_color: '#000000',
  background_color: '#000000',
  display: 'standalone',
  scope: '/',
  start_url: '/',
  icons: [
    {
      src: '/icons/icon-192.png',
      sizes: '192x192',
      type: 'image/png',
    },
    {
      src: '/icons/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
    },
    {
      src: '/icons/maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: pwaManifest,
      workbox: {
        cleanupOutdatedCaches: true,
        // SPA 站点：导航请求返回应用壳（index.html），保证离线时也能进入应用。
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        runtimeCaching: [
          {
            // 对图片走 CacheFirst，提升二次打开速度（并且离线时可用）。
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
});
