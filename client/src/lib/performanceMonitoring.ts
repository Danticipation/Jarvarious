/**
 * LegalFlow - Performance Monitoring Utilities
 *
 * Track and monitor application performance:
 * - Component render times
 * - API request durations
 * - Page load metrics
 * - Custom performance marks
 *
 * Integrates with browser Performance API
 */

interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

interface PerformanceThresholds {
  /** Warn if component render takes longer than this (ms) */
  slowRender: number;
  /** Warn if API call takes longer than this (ms) */
  slowApiCall: number;
  /** Warn if page load takes longer than this (ms) */
  slowPageLoad: number;
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private enabled: boolean;
  private thresholds: PerformanceThresholds;
  private maxMetrics = 1000; // Prevent memory leaks

  constructor() {
    this.enabled = !import.meta.env.PROD; // Enabled in development by default
    this.thresholds = {
      slowRender: 100, // 100ms
      slowApiCall: 2000, // 2s
      slowPageLoad: 3000, // 3s
    };
  }

  /**
   * Enable or disable performance monitoring
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Update performance thresholds
   */
  setThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  /**
   * Start a performance measurement
   * Returns a function to end the measurement
   */
  measure(name: string, metadata?: Record<string, any>): () => void {
    if (!this.enabled) {
      return () => {}; // No-op
    }

    const startTime = performance.now();
    const markName = `${name}-start`;

    // Use Performance API mark
    if (performance.mark) {
      performance.mark(markName);
    }

    return () => {
      const endTime = performance.now();
      const duration = endTime - startTime;

      // Create measure
      if (performance.mark && performance.measure) {
        const endMarkName = `${name}-end`;
        performance.mark(endMarkName);
        performance.measure(name, markName, endMarkName);
      }

      // Store metric
      this.recordMetric({
        name,
        duration,
        timestamp: Date.now(),
        metadata,
      });

      // Check against thresholds
      this.checkThreshold(name, duration);

      return duration;
    };
  }

  /**
   * Measure a synchronous function
   */
  measureSync<T>(name: string, fn: () => T, metadata?: Record<string, any>): T {
    const end = this.measure(name, metadata);
    try {
      return fn();
    } finally {
      end();
    }
  }

  /**
   * Measure an async function
   */
  async measureAsync<T>(
    name: string,
    fn: () => Promise<T>,
    metadata?: Record<string, any>
  ): Promise<T> {
    const end = this.measure(name, metadata);
    try {
      return await fn();
    } finally {
      end();
    }
  }

  /**
   * Record a metric manually
   */
  private recordMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);

    // Prevent memory leaks by limiting stored metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics.shift();
    }

    // Log in development
    if (!import.meta.env.PROD) {
      console.debug(`[Performance] ${metric.name}: ${metric.duration.toFixed(2)}ms`, metric.metadata);
    }
  }

  /**
   * Check if metric exceeds threshold and warn
   */
  private checkThreshold(name: string, duration: number): void {
    const type = this.getMetricType(name);
    let threshold: number | null = null;

    if (type === 'render' && duration > this.thresholds.slowRender) {
      threshold = this.thresholds.slowRender;
    } else if (type === 'api' && duration > this.thresholds.slowApiCall) {
      threshold = this.thresholds.slowApiCall;
    } else if (type === 'page-load' && duration > this.thresholds.slowPageLoad) {
      threshold = this.thresholds.slowPageLoad;
    }

    if (threshold !== null) {
      console.warn(
        `[Performance Warning] ${name} took ${duration.toFixed(2)}ms (threshold: ${threshold}ms)`
      );
    }
  }

  /**
   * Determine metric type from name
   */
  private getMetricType(name: string): 'render' | 'api' | 'page-load' | 'other' {
    if (name.includes('render') || name.includes('component')) {
      return 'render';
    }
    if (name.includes('api') || name.includes('fetch') || name.includes('request')) {
      return 'api';
    }
    if (name.includes('page-load') || name.includes('navigation')) {
      return 'page-load';
    }
    return 'other';
  }

  /**
   * Get all metrics
   */
  getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  /**
   * Get metrics by name pattern
   */
  getMetricsByName(pattern: string | RegExp): PerformanceMetric[] {
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;
    return this.metrics.filter(m => regex.test(m.name));
  }

  /**
   * Get average duration for a metric name
   */
  getAverageDuration(name: string): number {
    const metrics = this.getMetricsByName(new RegExp(`^${name}$`));
    if (metrics.length === 0) return 0;

    const total = metrics.reduce((sum, m) => sum + m.duration, 0);
    return total / metrics.length;
  }

  /**
   * Get performance summary
   */
  getSummary(): {
    totalMetrics: number;
    slowRenders: number;
    slowApiCalls: number;
    averageRenderTime: number;
    averageApiTime: number;
  } {
    const renderMetrics = this.getMetricsByName(/render|component/);
    const apiMetrics = this.getMetricsByName(/api|fetch|request/);

    const slowRenders = renderMetrics.filter(
      m => m.duration > this.thresholds.slowRender
    ).length;

    const slowApiCalls = apiMetrics.filter(
      m => m.duration > this.thresholds.slowApiCall
    ).length;

    const averageRenderTime =
      renderMetrics.length > 0
        ? renderMetrics.reduce((sum, m) => sum + m.duration, 0) / renderMetrics.length
        : 0;

    const averageApiTime =
      apiMetrics.length > 0
        ? apiMetrics.reduce((sum, m) => sum + m.duration, 0) / apiMetrics.length
        : 0;

    return {
      totalMetrics: this.metrics.length,
      slowRenders,
      slowApiCalls,
      averageRenderTime,
      averageApiTime,
    };
  }

  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics = [];

    // Clear Performance API measurements
    if (performance.clearMarks && performance.clearMeasures) {
      performance.clearMarks();
      performance.clearMeasures();
    }
  }

  /**
   * Export metrics as JSON
   */
  exportMetrics(): string {
    return JSON.stringify(this.metrics, null, 2);
  }

  /**
   * Get Web Vitals metrics (if available)
   */
  getWebVitals(): {
    fcp?: number; // First Contentful Paint
    lcp?: number; // Largest Contentful Paint
    fid?: number; // First Input Delay
    cls?: number; // Cumulative Layout Shift
    ttfb?: number; // Time to First Byte
  } {
    const vitals: any = {};

    if (!performance.getEntriesByType) return vitals;

    // Get paint metrics
    const paintEntries = performance.getEntriesByType('paint');
    const fcpEntry = paintEntries.find(entry => entry.name === 'first-contentful-paint');
    if (fcpEntry) {
      vitals.fcp = fcpEntry.startTime;
    }

    // Get navigation timing
    const navEntries = performance.getEntriesByType('navigation');
    if (navEntries.length > 0) {
      const navEntry = navEntries[0] as PerformanceNavigationTiming;
      vitals.ttfb = navEntry.responseStart - navEntry.requestStart;
    }

    return vitals;
  }

  /**
   * Log performance summary to console
   */
  logSummary(): void {
    const summary = this.getSummary();
    const vitals = this.getWebVitals();

    console.group('[Performance Summary]');
    console.log('Total Metrics:', summary.totalMetrics);
    console.log('Slow Renders:', summary.slowRenders);
    console.log('Slow API Calls:', summary.slowApiCalls);
    console.log('Avg Render Time:', summary.averageRenderTime.toFixed(2) + 'ms');
    console.log('Avg API Time:', summary.averageApiTime.toFixed(2) + 'ms');

    if (Object.keys(vitals).length > 0) {
      console.group('Web Vitals');
      if (vitals.fcp) console.log('FCP:', vitals.fcp.toFixed(2) + 'ms');
      if (vitals.lcp) console.log('LCP:', vitals.lcp.toFixed(2) + 'ms');
      if (vitals.fid) console.log('FID:', vitals.fid.toFixed(2) + 'ms');
      if (vitals.cls) console.log('CLS:', vitals.cls.toFixed(4));
      if (vitals.ttfb) console.log('TTFB:', vitals.ttfb.toFixed(2) + 'ms');
      console.groupEnd();
    }

    console.groupEnd();
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Export types
export type { PerformanceMetric, PerformanceThresholds };
