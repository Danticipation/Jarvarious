/**
 * LegalFlow - Error Boundary Component
 * Catches React errors and provides graceful fallback UI
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { LegalButton } from './ui/LegalButton';
import { LegalCard } from './ui/LegalCard';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { logger } from '@/lib/legalLogger';
import { errorTracking } from '@/lib/errorTracking';

// ============================================================================
// TYPES
// ============================================================================

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

// ============================================================================
// COMPONENT
// ============================================================================

export class LegalErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log error locally
    logger.error('ErrorBoundary', 'Caught unhandled error', error);

    // Send to error tracking service (Sentry, LogRocket, etc.)
    errorTracking.captureReactError(error, errorInfo, 'ErrorBoundary');

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/legal/dashboard';
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="min-h-screen bg-[var(--lf-bg)] flex items-center justify-center p-6">
          <LegalCard variant="danger" padding="lg" className="max-w-2xl">
            <div className="text-center">
              {/* Error Icon */}
              <div className="flex justify-center mb-6">
                <div className="p-4 bg-red-500/10 rounded-full">
                  <AlertCircle className="w-16 h-16 text-red-500" strokeWidth={2} />
                </div>
              </div>

              {/* Error Title */}
              <h1 className="text-3xl font-display font-bold text-[var(--lf-text)] mb-3">
                Something Went Wrong
              </h1>

              <p className="text-[var(--lf-text-secondary)] mb-6 text-lg">
                We encountered an unexpected error. Our team has been notified and is working on a fix.
              </p>

              {/* Error Details (Development Only) */}
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <LegalCard variant="default" padding="md" className="mb-6 text-left">
                  <h3 className="font-semibold text-[var(--lf-text)] mb-2 text-sm">Error Details:</h3>
                  <pre className="text-xs text-red-400 bg-red-950/20 p-3 rounded overflow-x-auto">
                    {this.state.error.toString()}
                  </pre>

                  {this.state.errorInfo && (
                    <>
                      <h3 className="font-semibold text-[var(--lf-text)] mb-2 text-sm mt-4">Stack Trace:</h3>
                      <pre className="text-xs text-[var(--lf-text-muted)] bg-black/20 p-3 rounded overflow-x-auto max-h-64">
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </>
                  )}
                </LegalCard>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <LegalButton
                  variant="primary"
                  size="lg"
                  leftIcon={<RefreshCw className="w-5 h-5" />}
                  onClick={this.handleReset}
                >
                  Try Again
                </LegalButton>

                <LegalButton
                  variant="secondary"
                  size="lg"
                  leftIcon={<Home className="w-5 h-5" />}
                  onClick={this.handleGoHome}
                >
                  Go to Dashboard
                </LegalButton>

                <LegalButton
                  variant="ghost"
                  size="lg"
                  onClick={this.handleReload}
                >
                  Reload Page
                </LegalButton>
              </div>

              {/* Help Text */}
              <p className="text-sm text-[var(--lf-text-muted)] mt-6">
                If this problem persists, please contact support with error code: {' '}
                <code className="px-2 py-1 bg-[var(--lf-surface-raised)] rounded text-[var(--lf-accent)] font-mono">
                  {this.state.error?.name || 'UNKNOWN'}
                </code>
              </p>
            </div>
          </LegalCard>
        </div>
      );
    }

    return this.props.children;
  }
}

// ============================================================================
// FUNCTIONAL ERROR BOUNDARY (for hooks)
// ============================================================================

interface FunctionalErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

export function useLegalErrorHandler() {
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    if (error) {
      // Log error locally
      logger.error('ErrorHandler', 'Caught error in component', error);

      // Send to error tracking service
      errorTracking.captureException(error, {
        module: 'ErrorHandler',
        hookBased: true,
      });
    }
  }, [error]);

  const handleError = React.useCallback((error: Error) => {
    setError(error);
  }, []);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  return {
    error,
    handleError,
    resetError,
    hasError: !!error,
  };
}

export default LegalErrorBoundary;
