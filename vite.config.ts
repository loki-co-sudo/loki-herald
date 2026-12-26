import { readFile } from 'node:fs/promises';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const EMPTY_DIGEST = JSON.stringify({ updatedAt: null, articles: [] });

// `vite dev` には本物のVercel Functionsが無いので、/api/news だけ
// `.local/news.json`(`npm run collect:local` が作る)を返す簡易モックにする。
// 本番相当の動作確認は `vercel dev` を使う。
function mockNewsApi(): Plugin {
  return {
    name: 'mock-news-api',
    configureServer(server) {
      server.middlewares.use('/api/news', async (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        try {
          res.end(await readFile('.local/news.json', 'utf-8'));
        } catch {
          res.end(EMPTY_DIGEST);
        }
      });
    },
  };
}

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  plugins: [
    react(),
    mockNewsApi(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Loki Herald',
        short_name: 'Herald',
        description: '毎日AI関連ニュースを自動収集して表示するPWA',
        lang: 'ja',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#141417',
        theme_color: '#141417',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // /api/news はオフライン時に前回分を出せるよう NetworkFirst でキャッシュする
            urlPattern: /\/api\/news$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'news-digest',
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts', 'shared/**/*.test.ts'],
    css: true,
  },
});
