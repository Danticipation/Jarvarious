module.exports = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  testMatch: ['**/?(*.)+(test).ts'],
  modulePathIgnorePatterns: ['<rootDir>/client'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@lib/(.*)$': '<rootDir>/src/lib/$1',
    '^@components/(.*)$': '<rootDir>/src/components/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1'
  },
  // Performance optimizations
  maxWorkers: 2,
  maxConcurrency: 2,
  workerIdleMemoryLimit: '512MB',
  testTimeout: 30000, // 30 seconds
  // Disable coverage by default (use test:coverage script for coverage)
  collectCoverage: false,
  // Clear mocks between tests to prevent memory leaks
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
};
