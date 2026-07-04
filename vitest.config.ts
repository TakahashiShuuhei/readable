import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Only the pure core logic (no VS Code API dependency) is unit-tested here.
    include: ['src/core/**/*.test.ts'],
  },
});
