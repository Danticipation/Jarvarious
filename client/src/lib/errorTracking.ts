/**
 * LegalFlow - Error Tracking Service
 *
 * Centralized error tracking integration point for:
 * - Sentry (recommended)
 * - LogRocket
 * - Rollbar
 * - Custom error reporting endpoint
 *
 * Usage:
 * 1. Install your error tracking service: npm install @sentry/react
 * 2. Initialize in main.tsx: errorTracking.init({ dsn: 'your-dsn' })
 * 3. Errors will automatically be tracked
 */

import type { ErrorInfo } from 'react';

interface ErrorTrackingConfig {
  enabled: boolean;
  dsn?: string;
  environment: string;
  release?: string;
  sampleRate?: number;
}

interface ErrorContext {
  module?: string;
  userId?: string;
  userEmail?: string;
  componentStack?: string;
  [key: string]: any;
}

class ErrorTrackingService {
  private config: ErrorTrackingConfig;
  private initialized = false;

  constructor() {
    this.config = {
      enabled: import.meta.env.PROD, // Only track errors in production by default
      environment: import.meta.env.MODE || 'development',
      sampleRate: 1.0,
    };
  }

  /**
   * Initialize error tracking service
   */
  init(config: Partial<ErrorTrackingConfig> = {}): void {
    this.config = { ...this.config, ...config };

    if (!this.config.enabled) {
      console.log('[ErrorTracking] Disabled - errors will not be reported');
      return;
    }

    // TODO: Initialize your error tracking service here
    // Example for Sentry:
    // import * as Sentry from '@sentry/react';
    // Sentry.init({
    //   dsn: this.config.dsn,
    //   environment: this.config.environment,
    //   release: this.config.release,
    //   tracesSampleRate: this.config.sampleRate,
    //   integrations: [
    //     new Sentry.BrowserTracing(),
    //     new Sentry.Replay(),
    //   ],
    //   replaysSessionSampleRate: 0.1,
    //   replaysOnErrorSampleRate: 1.0,
    // });

    this.initialized = true;
    console.log('[ErrorTracking] Initialized for environment:', this.config.environment);
  }

  /**
   * Capture an exception with context
   */
  captureException(error: Error, context?: ErrorContext): void {
    if (!this.config.enabled) return;

    // Log to console in development
    if (!import.meta.env.PROD) {
      console.error('[ErrorTracking] Captured exception:', error, context);
    }

    // TODO: Send to error tracking service
    // Example for Sentry:
    // import * as Sentry from '@sentry/react';
    // Sentry.captureException(error, {
    //   tags: {
    //     module: context?.module,
    //   },
    //   user: {
    //     id: context?.userId,
    //     email: context?.userEmail,
    //   },
    //   extra: context,
    // });

    // Example for custom endpoint:
    // fetch('/api/errors', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     error: {
    //       name: error.name,
    //       message: error.message,
    //       stack: error.stack,
    //     },
    //     context,
    //     environment: this.config.environment,
    //     timestamp: new Date().toISOString(),
    //   }),
    // }).catch(console.error);
  }

  /**
   * Capture a React error boundary error
   */
  captureReactError(error: Error, errorInfo: ErrorInfo, module?: string): void {
    this.captureException(error, {
      module,
      componentStack: errorInfo.componentStack,
      errorBoundary: true,
    });
  }

  /**
   * Capture a custom message
   */
  captureMessage(message: string, level: 'info' | 'warning' | 'error' = 'info', context?: ErrorContext): void {
    if (!this.config.enabled) return;

    if (!import.meta.env.PROD) {
      console.log(`[ErrorTracking] Message (${level}):`, message, context);
    }

    // TODO: Send to error tracking service
    // Example for Sentry:
    // import * as Sentry from '@sentry/react';
    // Sentry.captureMessage(message, {
    //   level,
    //   extra: context,
    // });
  }

  /**
   * Set user context for error tracking
   */
  setUser(userId: string, email?: string, username?: string): void {
    if (!this.config.enabled) return;

    // TODO: Set user context in error tracking service
    // Example for Sentry:
    // import * as Sentry from '@sentry/react';
    // Sentry.setUser({
    //   id: userId,
    //   email,
    //   username,
    // });
  }

  /**
   * Clear user context
   */
  clearUser(): void {
    if (!this.config.enabled) return;

    // TODO: Clear user context in error tracking service
    // Example for Sentry:
    // import * as Sentry from '@sentry/react';
    // Sentry.setUser(null);
  }

  /**
   * Add breadcrumb (useful for debugging)
   */
  addBreadcrumb(message: string, category?: string, data?: any): void {
    if (!this.config.enabled) return;

    // TODO: Add breadcrumb to error tracking service
    // Example for Sentry:
    // import * as Sentry from '@sentry/react';
    // Sentry.addBreadcrumb({
    //   message,
    //   category,
    //   data,
    //   timestamp: Date.now() / 1000,
    // });
  }

  /**
   * Get configuration status
   */
  isEnabled(): boolean {
    return this.config.enabled && this.initialized;
  }
}

// Export singleton instance
export const errorTracking = new ErrorTrackingService();

// Export types
export type { ErrorTrackingConfig, ErrorContext };
