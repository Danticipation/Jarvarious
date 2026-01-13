/**
 * Test Utilities
 * Custom render functions and test helpers
 */

import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

// ============================================================================
// MOCK AUTH CONTEXT
// ============================================================================

interface MockUser {
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
}

interface MockAuthContextValue {
  user: MockUser | null;
  loading: boolean;
  hasRole: (role: string | string[]) => boolean;
  hasPermission: (permission: string) => boolean;
}

const defaultMockUser: MockUser = {
  id: 'test-user-1',
  email: 'test@example.com',
  name: 'Test User',
  role: 'admin',
  permissions: ['full_system_access'],
};

export const createMockAuthContext = (overrides?: Partial<MockAuthContextValue>): MockAuthContextValue => {
  return {
    user: defaultMockUser,
    loading: false,
    hasRole: vi.fn((role) => {
      const user = overrides?.user || defaultMockUser;
      if (!user) return false;
      const roles = Array.isArray(role) ? role : [role];
      return roles.includes(user.role);
    }),
    hasPermission: vi.fn((permission) => {
      const user = overrides?.user || defaultMockUser;
      if (!user) return false;
      return user.permissions.includes(permission);
    }),
    ...overrides,
  };
};

// Mock AuthContext
export const MockAuthProvider: React.FC<{
  children: React.ReactNode;
  value?: Partial<MockAuthContextValue>;
}> = ({ children, value }) => {
  const mockContext = createMockAuthContext(value);

  // Create a mock context
  const AuthContext = React.createContext(mockContext);

  return <AuthContext.Provider value={mockContext}>{children}</AuthContext.Provider>;
};

// ============================================================================
// CUSTOM RENDER
// ============================================================================

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  authContext?: Partial<MockAuthContextValue>;
  route?: string;
}

const AllTheProviders: React.FC<{
  children: React.ReactNode;
  authContext?: Partial<MockAuthContextValue>;
  route?: string;
}> = ({ children, authContext, route = '/' }) => {
  // Set initial route
  if (route !== '/') {
    window.history.pushState({}, 'Test page', route);
  }

  return (
    <BrowserRouter>
      <MockAuthProvider value={authContext}>{children}</MockAuthProvider>
    </BrowserRouter>
  );
};

export function renderWithProviders(
  ui: ReactElement,
  options?: CustomRenderOptions
) {
  const { authContext, route, ...renderOptions } = options || {};

  return render(ui, {
    wrapper: ({ children }) => (
      <AllTheProviders authContext={authContext} route={route}>
        {children}
      </AllTheProviders>
    ),
    ...renderOptions,
  });
}

// ============================================================================
// TEST HELPERS
// ============================================================================

/**
 * Wait for element to be removed from document
 */
export const waitForElementToBeRemoved = async (
  element: HTMLElement | null,
  options?: { timeout?: number }
) => {
  if (!element) return;

  const timeout = options?.timeout || 1000;
  const startTime = Date.now();

  while (document.contains(element)) {
    if (Date.now() - startTime > timeout) {
      throw new Error('Element was not removed within timeout');
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
};

/**
 * Create mock event
 */
export const createMockEvent = <T extends Event>(
  type: string,
  eventInit?: Partial<T>
): T => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  return Object.assign(event, eventInit) as T;
};

/**
 * Create mock keyboard event
 */
export const createMockKeyboardEvent = (
  key: string,
  options?: Partial<KeyboardEvent>
): KeyboardEvent => {
  return new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options,
  });
};

/**
 * Create mock mouse event
 */
export const createMockMouseEvent = (
  type: string,
  options?: Partial<MouseEvent>
): MouseEvent => {
  return new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    ...options,
  });
};

/**
 * Mock console methods
 */
export const mockConsole = () => {
  const originalConsole = { ...console };
  const mocks = {
    log: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  };

  beforeEach(() => {
    console.log = mocks.log;
    console.warn = mocks.warn;
    console.error = mocks.error;
    console.info = mocks.info;
  });

  afterEach(() => {
    console.log = originalConsole.log;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
    console.info = originalConsole.info;
  });

  return mocks;
};

/**
 * Wait for async operations (custom implementation)
 * For testing-library's waitFor, import from '@testing-library/react'
 */
export const waitForCondition = async (
  callback: () => void | boolean,
  options?: { timeout?: number; interval?: number }
) => {
  const timeout = options?.timeout || 1000;
  const interval = options?.interval || 50;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    try {
      const result = callback();
      if (result !== false) return;
    } catch (error) {
      // Continue waiting
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error('Condition not met within timeout');
};

// ============================================================================
// EXPORTS
// ============================================================================

export * from '@testing-library/react';
export { fireEvent } from '@testing-library/react'; // Explicit export for fireEvent
export { default as userEvent } from '@testing-library/user-event';
export { vi } from 'vitest';
