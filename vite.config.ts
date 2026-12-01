import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

// Σχετικό base ('./'): δουλεύει από οποιονδήποτε φάκελο (GitHub Pages, δικό σας domain, Capacitor).
// Προαιρετικά BASE_PATH για απόλυτη διαδρομή.
const base = process.env.BASE_PATH ?? './';

export default defineConfig({
  base,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Τα λειτουργικά κείμενα είναι μέρος του κώδικα· το μέγεθος είναι αναμενόμενο.
  build: { chunkSizeWarningLimit: 25000 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Ακόλουθος',
        short_name: 'Ακόλουθος',
        description: 'Οι ορθόδοξες ακολουθίες της ημέρας, όπως ψάλλονται στον ναό: Εσπερινός, Όρθρος, Θεία Λειτουργία, αναγνώσματα και νηστεία.',
        id: './',
        lang: 'el',
        categories: ['books', 'education', 'lifestyle'],
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f7f2e8',
        theme_color: '#f7f2e8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Τα λειτουργικά κείμενα (δική μας βάση) είναι μέσα στο bundle: να αποθηκεύονται για χρήση χωρίς δίκτυο.
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
