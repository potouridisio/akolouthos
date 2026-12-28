import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { dataChunks } from './scripts/data-chunks.mjs';

// Απόλυτο base ('/'): η εφαρμογή ζει στη ρίζα του akolouthos.gr και έχει σελίδες σε υποφακέλους (/2026-11-09/orthros/).
// Για άλλη φιλοξενία (υποφάκελος, Capacitor): BASE_PATH (π.χ. './').
const base = process.env.BASE_PATH ?? '/';

// Εφαρμογή κινητού (Capacitor): «vite build --mode app» → dist-app, χωρίς service worker (τα αρχεία είναι ήδη στη συσκευή).
export default defineConfig(({ isSsrBuild, mode }) => ({
  base,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Τα λειτουργικά κείμενα είναι μέρος του κώδικα (το Μηναίο, το Τριώδιο και το Πεντηκοστάριο σε χωριστά κομμάτια).
  build: {
    chunkSizeWarningLimit: 25000,
    rollupOptions: {
      output: {
        // Τα πρόσθετα του Capacitor (μόνο για την εφαρμογή κινητού) χωριστά, ώστε να μην αποθηκεύονται από τον browser.
        chunkFileNames: (c) => (c.moduleIds.length && c.moduleIds.every((id) => /[\\/]@capacitor[\\/]/.test(id)) ? 'assets/native/[name]-[hash].js' : 'assets/[name]-[hash].js'),
      },
    },
    ...(mode === 'app' ? { outDir: 'dist-app' } : {}),
  },
  plugins: [
    dataChunks(),
    react(),
    tailwindcss(),
    // Στο build των στατικών σελίδων (SSR) δεν χρειάζεται service worker.
    !isSsrBuild &&
    mode !== 'app' &&
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ακόλουθος',
        short_name: 'Ακόλουθος',
        description: 'Οι ορθόδοξες ακολουθίες της ημέρας, όπως ψάλλονται στον ναό: Όρθρος, Θεία Λειτουργία, Εσπερινός, Απόδειπνο και Παράκληση, με τα αναγνώσματα, τη νηστεία και οδηγίες για τους πιστούς.',
        id: './',
        lang: 'el',
        categories: ['books', 'education', 'lifestyle'],
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f8f7f3',
        theme_color: '#f8f7f3',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // (ttf: οι γραμματοσειρές του PDF, για λήψη PDF και χωρίς σύνδεση.)
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,ttf}'],
        // Οι στατικές σελίδες ανά ημέρα είναι για τις μηχανές αναζήτησης· η εφαρμογή χωρίς σύνδεση δεν τις χρειάζεται.
        // Ούτε τα πρόσθετα της εφαρμογής κινητού και οι γραμματοσειρές άλλων αλφαβήτων.
        globIgnores: ['**/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]/**', '404.html', 'og-image.png', 'assets/native/**', '**/*-{cyrillic,cyrillic-ext,vietnamese}-*.woff2'],
        // Τα λειτουργικά κείμενα (και τα κομμάτια των βιβλίων) αποθηκεύονται όλα, στο παρασκήνιο, για χρήση χωρίς δίκτυο.
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        navigateFallback: 'index.html',
        // (Το απόρρητο είναι ανεξάρτητη στατική σελίδα, όχι η εφαρμογή.)
        navigateFallbackDenylist: [/^\/aporrito\//],
        cleanupOutdatedCaches: true,
        // Οι ειδοποιήσεις του Web Push (push, notificationclick): public/push-sw.js.
        importScripts: ['push-sw.js'],
      },
    }),
  ],
}));
