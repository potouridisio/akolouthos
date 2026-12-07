import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { dataChunks } from './scripts/data-chunks.mjs';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [dataChunks()],
  test: {
    environment: 'node',
    // Όλα τα κομμάτια των βιβλίων φορτωμένα πριν από τα tests (η ανάγνωση είναι σύγχρονη).
    setupFiles: ['src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
