import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'tests/unit/**/*.test.js',
      'tests/property/**/*.test.js',
      'tests/scripts/**/*.test.js',
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reporter: ['text', 'lcov'],
      thresholds: { lines: 95, functions: 95, branches: 95, statements: 95 },
    },
  },
});
