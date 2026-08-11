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
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Loki Huginn',
        short_name: 'Huginn',
        description: '毎日AI関連ニュースを自動収集して表示するPWA',
        lang: 'ja',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f1115',
        theme_color: '#0f1115',
        // ラスターアイコン(PNG)は未用意。SVG1枚で any/maskable 両方をまかなう(MVP方針)。
        // 本格的なアイコンを作ったら zenbu の `npm run icons` 相当のスクリプトに置き換える。
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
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
