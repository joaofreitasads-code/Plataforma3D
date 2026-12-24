import fs from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      {
        name: "archive-assets",
        // The worker loads the WASM binary relative to its own URL.
        buildStart() {
          for (const name of ["worker-bundle.js", "libarchive.wasm"]) {
            this.emitFile({ type: "asset", fileName: "extractor/" + name, source: fs.readFileSync(path.resolve("node_modules/libarchive.js/dist", name)) });
          }
        },
        configureServer(server) {
          server.middlewares.use("/extractor", (req, res, next) => {
            if (req.url !== "/worker-bundle.js" && req.url !== "/libarchive.wasm") return next();
            res.setHeader("Content-Type", req.url.endsWith(".js") ? "text/javascript" : "application/wasm");
            fs.createReadStream("node_modules/libarchive.js/dist" + req.url).pipe(res);
          });
        },
      },
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Central 3D - Área de Membros',
          short_name: 'Central 3D',
          description: 'Central 3D - Biblioteca oficial de modelos 3D STL e 3MF prontos para impressão 3D.',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          lang: 'pt-BR',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Recebe as notificações no celular (push) e abre o link ao tocar
          importScripts: ['/push-sw.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
          // Página de entrega dos produtos fica fora do app instalado
          globIgnores: ['**/entrega.html'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//, /^\/entrega(\/|\.html|$)/, /^\/metodo-ml-shopee/, /^\/metodo-oferta/, /^\/metodo-ultima-chance/, /^\/modelos\//, /\.(zip|stl|3mf)$/i],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 3000,
      rollupOptions: {
        input: {
          main: path.resolve(import.meta.dirname, 'index.html'),
          entrega: path.resolve(import.meta.dirname, 'entrega.html'),
        },
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('scheduler')) {
                return 'vendor-react';
              }
              return 'vendor-libs';
            }
          },
        },
      },
    },
  };
});
