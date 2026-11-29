import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Σχετικό base ('./') ώστε να δουλεύει από οποιονδήποτε φάκελο και μέσα σε Capacitor.
// Στο GitHub Pages το Action ορίζει BASE_PATH=/<όνομα-repository>/.
const base = process.env.BASE_PATH ?? './';

export default defineConfig({
  base,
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
        name: 'Αναλόγιο',
        short_name: 'Αναλόγιο',
        description: 'Παρακολούθηση των ορθοδόξων ακολουθιών στον ναό',
        lang: 'el',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fbf8f1',
        theme_color: '#7a1414',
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
