/**
 * Jest Test Setup
 * 
 * Global setup for all tests including environment configuration,
 * mock initialization, and test utilities.
 */

import { beforeAll, afterAll, beforeEach, afterEach } from '@jest/globals';

// Increase timeout for database operations
jest.setTimeout(30000);

// Suppress console output during tests unless debugging
if (process.env.DEBUG !== 'true') {
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    // Keep error for visibility
    error: console.error,
  };
}

// Global test lifecycle hooks
beforeAll(async () => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://localhost:5432/yobot_test';
});

afterAll(async () => {
  // Cleanup any global resources
  await new Promise<void>((resolve) => {
    // Allow pending async operations to complete
    setImmediate(resolve);
  });
});

beforeEach(() => {
  // Reset any stateful mocks before each test
  jest.clearAllMocks();
});

afterEach(() => {
  // Cleanup after each test
  jest.restoreAllMocks();
});

// Global error handler for unhandled rejections in tests
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Export empty object for module resolution
export {};