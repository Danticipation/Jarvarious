/**
 * Jest Configuration for YoBot Command Center
 * 
 * Enterprise-grade test configuration with proper TypeScript transformation,
 * optimized memory management, and comprehensive test coverage.
 */

import type { Config } from 'jest';

const config: Config = {
  // Use ts-jest for TypeScript transformation
  preset: 'ts-jest',
  
  // Node environment for server-side testing
  testEnvironment: 'node',
  
  // Root directory
  rootDir: '.',
  
  // Test file patterns - server-side tests only (client tests run separately with Vitest)
  testMatch: [
    '<rootDir>/tests/**/*.test.ts',
    '<rootDir>/server/**/*.test.ts',
  ],
  
  // Explicitly ignore client-side tests (handled by Vitest)
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/client/',
  ],
  
  // Module path aliases matching tsconfig
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/client/src/$1',
    '^@shared/(.*)$': '<rootDir>/shared/$1',
    '^@server/(.*)$': '<rootDir>/server/$1',
  },
  
  // Transform TypeScript files with ts-jest
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: false,
        tsconfig: {
          module: 'commonjs',
          moduleResolution: 'node',
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          strict: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          sourceMap: true,
          baseUrl: '.',
          paths: {
            '@/*': ['client/src/*'],
            '@shared/*': ['shared/*'],
            '@server/*': ['server/*'],
          },
        },
      },
    ],
  },
  
  // Module file extensions
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  
  // Performance optimizations
  maxWorkers: 2,
  workerIdleMemoryLimit: '512MB',
  
  // Cache configuration
  cache: true,
  cacheDirectory: '<rootDir>/.jest-cache',
  
  // Mock handling
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
  
  // Timeout for tests
  testTimeout: 30000,
  
  // Verbose output
  verbose: true,
  
  // Detect hanging tests
  detectOpenHandles: true,
  forceExit: true,
  
  // Coverage configuration (disabled by default, use test:coverage)
  collectCoverage: false,
  collectCoverageFrom: [
    'server/**/*.ts',
    'shared/**/*.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/*.test.ts',
  ],
  
  // Setup files
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  globalTeardown: '<rootDir>/tests/teardown.ts',
};

export default config;