/**
 * Jest Configuration for YoBot Command Center
 * 
 * Enterprise-grade test configuration with optimized memory management,
 * proper TypeScript transformation, and intelligent test isolation.
 */

import type { Config } from 'jest';

const config: Config = {
  // Use ts-jest for TypeScript transformation
  preset: 'ts-jest',
  
  // Node environment for server-side testing
  testEnvironment: 'node',
  
  // Root directory for tests
  rootDir: '.',
  
  // Test file patterns
  testMatch: [
    '<rootDir>/tests/**/*.test.ts',
    '<rootDir>/server/**/*.test.ts',
  ],
  
  // Module path aliases matching tsconfig
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/client/src/$1',
    '^@shared/(.*)$': '<rootDir>/shared/$1',
    '^@server/(.*)$': '<rootDir>/server/$1',
  },
  
  // Transform configuration for TypeScript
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
          declaration: false,
          declarationMap: false,
          sourceMap: true,
          outDir: './dist',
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
  
  // Files to ignore during transformation (speeds up tests significantly)
  transformIgnorePatterns: [
    'node_modules/(?!(drizzle-orm|drizzle-zod)/)',
  ],
  
  // Module file extensions
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  
  // Coverage configuration
  collectCoverageFrom: [
    'server/**/*.ts',
    'shared/**/*.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!server/**/*.test.ts',
  ],
  
  // Coverage thresholds for enterprise quality
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 50,
      lines: 50,
      statements: 50,
    },
  },
  
  // Performance optimizations to prevent memory issues
  maxWorkers: 2,
  workerIdleMemoryLimit: '512MB',
  
  // Cache for faster subsequent runs
  cache: true,
  cacheDirectory: '<rootDir>/.jest-cache',
  
  // Clear mocks between tests
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,
  
  // Fail fast on first error in CI
  bail: process.env.CI ? 1 : 0,
  
  // Verbose output for debugging
  verbose: true,
  
  // Timeout for slow tests (30 seconds)
  testTimeout: 30000,
  
  // Setup files to run before tests
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  
  // Global teardown to clean up resources
  globalTeardown: '<rootDir>/tests/teardown.ts',
  
  // Detect open handles that prevent Jest from exiting
  detectOpenHandles: true,
  
  // Force exit after tests complete
  forceExit: true,
  
  // Error on deprecated APIs
  errorOnDeprecated: true,
  
  // Display individual test results
  reporters: [
    'default',
    [
      'jest-junit',
      {
        outputDirectory: './coverage',
        outputName: 'junit.xml',
      },
    ],
  ],
  
  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/client/',
  ],
  
  // Watch plugins for development
  watchPlugins: [
    'jest-watch-typeahead/filename',
    'jest-watch-typeahead/testname',
  ],
};

export default config;