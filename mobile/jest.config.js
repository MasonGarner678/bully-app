/**
 * Jest baseline. Current suites are integration tests for the local-first sync and
 * account-merge logic and run against the LOCAL Supabase stack ("bully", API on :55321).
 * Start it with `supabase start` from the repo root before `npm run test:integration`.
 */
module.exports = {
  preset: 'jest-expo',
  // Integration tests talk to a real HTTP server; no DOM / RN renderer needed.
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  setupFiles: ['<rootDir>/jest/setup.ts'],
  // Test-only helpers (local-stack keys, fixtures) live outside src/ so app code can't import them.
  moduleNameMapper: { '^@test/(.*)$': '<rootDir>/jest/testing/$1' },
  testTimeout: 60000,
};
