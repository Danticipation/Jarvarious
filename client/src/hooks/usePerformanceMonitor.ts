/**
 * LegalFlow - Performance Monitoring Hook
 *
 * React hook for monitoring component render performance
 *
 * Usage:
 * ```tsx
 * function MyComponent() {
 *   usePerformanceMonitor('MyComponent');
 *   // ... component code
 * }
 * ```
 */

import { useEffect, useRef, useLayoutEffect } from 'react';
import { performanceMonitor } from '@/lib/performanceMonitoring';

/**
 * Monitor component render performance
 * Tracks initial render and re-renders
 */
export function usePerformanceMonitor(
  componentName: string,
  options: {
    /** Track re-renders (default: false) */
    trackRerenders?: boolean;
    /** Log to console (default: false) */
    logToConsole?: boolean;
    /** Custom metadata to include */
    metadata?: Record<string, any>;
  } = {}
): void {
  const { trackRerenders = false, logToConsole = false, metadata } = options;

  // Track render count
  const renderCount = useRef(0);
  const renderStartTime = useRef(0);

  // Start timing before render
  useLayoutEffect(() => {
    renderStartTime.current = performance.now();
  });

  // Measure after render
  useEffect(() => {
    const renderDuration = performance.now() - renderStartTime.current;
    renderCount.current += 1;

    const isInitialRender = renderCount.current === 1;
    const shouldTrack = isInitialRender || trackRerenders;

    if (shouldTrack) {
      const metricName = isInitialRender
        ? `${componentName} - Initial Render`
        : `${componentName} - Re-render #${renderCount.current - 1}`;

      // Use performance monitor
      performanceMonitor.measureSync(
        metricName,
        () => {
          // No-op, we already measured the time
        },
        {
          ...metadata,
          renderCount: renderCount.current,
          isInitialRender,
        }
      );

      if (logToConsole) {
        console.debug(
          `[Performance] ${metricName}: ${renderDuration.toFixed(2)}ms`,
          metadata
        );
      }
    }
  });
}

/**
 * Monitor expensive computation performance
 * Useful for useMemo and useCallback dependencies
 */
export function useComputationMonitor<T>(
  name: string,
  fn: () => T,
  deps: React.DependencyList,
  logToConsole = false
): T {
  const result = useRef<T>();
  const computationCount = useRef(0);

  useEffect(() => {
    computationCount.current += 1;

    const end = performanceMonitor.measure(`${name} - Computation #${computationCount.current}`);
    result.current = fn();
    const duration = end();

    if (logToConsole) {
      console.debug(
        `[Performance] ${name} - Computation #${computationCount.current}: ${duration.toFixed(2)}ms`
      );
    }
  }, deps);

  return result.current as T;
}

/**
 * Monitor API call performance
 * Wraps async functions with performance tracking
 */
export function useApiMonitor() {
  const monitor = useRef({
    measure: async <T,>(
      name: string,
      fn: () => Promise<T>,
      metadata?: Record<string, any>
    ): Promise<T> => {
      return performanceMonitor.measureAsync(name, fn, metadata);
    },
  });

  return monitor.current;
}

/**
 * Get performance metrics for current session
 * Useful for debugging and performance analysis
 */
export function usePerformanceMetrics() {
  const getMetrics = () => performanceMonitor.getMetrics();
  const getSummary = () => performanceMonitor.getSummary();
  const getWebVitals = () => performanceMonitor.getWebVitals();
  const logSummary = () => performanceMonitor.logSummary();
  const clear = () => performanceMonitor.clear();

  return {
    getMetrics,
    getSummary,
    getWebVitals,
    logSummary,
    clear,
  };
}

/**
 * Monitor component mount/unmount lifecycle
 */
export function useLifecycleMonitor(
  componentName: string,
  logToConsole = false
): void {
  const mountTime = useRef(Date.now());

  useEffect(() => {
    if (logToConsole) {
      console.debug(`[Lifecycle] ${componentName} mounted`);
    }

    return () => {
      const lifespan = Date.now() - mountTime.current;

      if (logToConsole) {
        console.debug(
          `[Lifecycle] ${componentName} unmounted (lifespan: ${lifespan}ms)`
        );
      }

      // Track component lifespan
      performanceMonitor.measureSync(
        `${componentName} - Lifespan`,
        () => {
          // No-op
        },
        { lifespan }
      );
    };
  }, [componentName, logToConsole]);
}

/**
 * Detect and warn about unnecessary re-renders
 * Compares previous and current props/state
 */
export function useRenderOptimizationCheck(
  componentName: string,
  props: Record<string, any>,
  logToConsole = true
): void {
  const previousProps = useRef(props);
  const renderCount = useRef(0);

  useEffect(() => {
    renderCount.current += 1;

    if (renderCount.current === 1) {
      // Skip first render
      previousProps.current = props;
      return;
    }

    // Compare props to detect what changed
    const changedProps: string[] = [];

    Object.keys(props).forEach(key => {
      if (previousProps.current[key] !== props[key]) {
        changedProps.push(key);
      }
    });

    if (changedProps.length === 0 && logToConsole) {
      console.warn(
        `[Performance Warning] ${componentName} re-rendered with no prop changes (render #${renderCount.current})`
      );
    } else if (logToConsole && changedProps.length > 0) {
      console.debug(
        `[Performance] ${componentName} re-rendered due to: ${changedProps.join(', ')}`
      );
    }

    previousProps.current = props;
  });
}
