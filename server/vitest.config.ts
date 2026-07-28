import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./src/tests/setup.ts'],
    // Integration tests share one database, so run files sequentially to avoid races.
    fileParallelism: false,
    // Database calls go over the network, so allow generous timeouts.
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
