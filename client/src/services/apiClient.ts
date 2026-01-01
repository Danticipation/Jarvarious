/**
 * LegalFlow - Enterprise API Client
 * Production-grade HTTP client with advanced features:
 * - Request/Response Interceptors
 * - Request Cancellation
 * - Rate Limiting
 * - Response Caching
 * - Retry Logic with Exponential Backoff
 * - Type Safety
 * - Error Telemetry
 */

// ============================================================================
// TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError | null;
  statusCode?: number;
  timestamp?: string;
  cached?: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  statusCode?: number;
  timestamp: string;
  details?: any;
  retryable?: boolean;
}

export interface RequestConfig extends RequestInit {
  timeout?: number;
  retry?: {
    attempts?: number;
    delay?: number;
    backoff?: 'linear' | 'exponential';
    statusCodes?: number[]; // Which status codes to retry on
  };
  cache?: {
    enabled?: boolean;
    ttl?: number; // Time to live in milliseconds
    key?: string; // Custom cache key
  };
  rateLimit?: {
    enabled?: boolean;
    maxRequests?: number;
    windowMs?: number;
  };
  onRetry?: (attempt: number, error: Error) => void;
  onUploadProgress?: (progress: number) => void;
  cancelToken?: AbortController;
}

export type RequestInterceptor = (
  url: string,
  config: RequestConfig
) => Promise<{ url: string; config: RequestConfig }> | { url: string; config: RequestConfig };

export type ResponseInterceptor = <T>(
  response: ApiResponse<T>
) => Promise<ApiResponse<T>> | ApiResponse<T>;

export type ErrorInterceptor = (
  error: ApiError
) => Promise<ApiError | void> | ApiError | void;

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: RequestConfig = {
  timeout: 30000, // 30 seconds
  retry: {
    attempts: 3,
    delay: 1000,
    backoff: 'exponential',
    statusCodes: [408, 429, 500, 502, 503, 504], // Retry on these status codes
  },
  cache: {
    enabled: false,
    ttl: 5 * 60 * 1000, // 5 minutes default
  },
  rateLimit: {
    enabled: false,
    maxRequests: 100,
    windowMs: 60 * 1000, // 1 minute window
  },
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if response has JSON content-type
 */
function hasJsonContentType(response: Response): boolean {
  const contentType = response.headers.get('content-type');
  return contentType?.includes('application/json') ?? false;
}

/**
 * Safely parse JSON response
 */
async function safeJsonParse<T>(response: Response): Promise<T | null> {
  const text = await response.text();

  if (!text || text.trim() === '') {
    return null;
  }

  try {
    return JSON.parse(text) as T;
  } catch (error) {
    console.warn('Failed to parse JSON response:', text.substring(0, 100));
    throw new Error(`Invalid JSON response: ${text.substring(0, 50)}...`);
  }
}

/**
 * Calculate retry delay with exponential backoff
 */
function getRetryDelay(
  attempt: number,
  baseDelay: number,
  backoff: 'linear' | 'exponential'
): number {
  if (backoff === 'exponential') {
    // Exponential backoff with jitter
    const exponentialDelay = baseDelay * Math.pow(2, attempt - 1);
    const jitter = Math.random() * 0.3 * exponentialDelay; // ±30% jitter
    return Math.min(exponentialDelay + jitter, 30000);
  }
  return baseDelay;
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create timeout promise
 */
function createTimeout(ms: number, signal?: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error(`Request timeout after ${ms}ms`));
    }, ms);

    // Clear timeout if request is aborted
    signal?.addEventListener('abort', () => {
      clearTimeout(timeout);
      reject(new Error('Request aborted'));
    });
  });
}

/**
 * Generate cache key from URL and config
 */
function generateCacheKey(url: string, config: RequestConfig): string {
  if (config.cache?.key) {
    return config.cache.key;
  }

  const method = config.method || 'GET';
  const body = config.body ? JSON.stringify(config.body) : '';
  return `${method}:${url}:${body}`;
}

/**
 * Check if HTTP method is cacheable
 */
function isCacheableMethod(method?: string): boolean {
  return method === 'GET' || method === 'HEAD';
}

/**
 * Check if status code is retryable
 */
function isRetryableStatus(statusCode: number, retryStatusCodes: number[]): boolean {
  return retryStatusCodes.includes(statusCode);
}

// ============================================================================
// API CLIENT CLASS
// ============================================================================

class ApiClient {
  private baseURL: string;
  private defaultConfig: RequestConfig;
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];
  private cache: Map<string, CacheEntry<any>> = new Map();
  private rateLimitMap: Map<string, RateLimitEntry> = new Map();
  private pendingRequests: Map<string, Promise<ApiResponse<any>>> = new Map();

  constructor(baseURL: string = '', defaultConfig: Partial<RequestConfig> = {}) {
    this.baseURL = baseURL;
    this.defaultConfig = { ...DEFAULT_CONFIG, ...defaultConfig };
  }

  /**
   * Add request interceptor
   */
  addRequestInterceptor(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.push(interceptor);
    return () => {
      const index = this.requestInterceptors.indexOf(interceptor);
      if (index > -1) {
        this.requestInterceptors.splice(index, 1);
      }
    };
  }

  /**
   * Add response interceptor
   */
  addResponseInterceptor(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.push(interceptor);
    return () => {
      const index = this.responseInterceptors.indexOf(interceptor);
      if (index > -1) {
        this.responseInterceptors.splice(index, 1);
      }
    };
  }

  /**
   * Add error interceptor
   */
  addErrorInterceptor(interceptor: ErrorInterceptor): () => void {
    this.errorInterceptors.push(interceptor);
    return () => {
      const index = this.errorInterceptors.indexOf(interceptor);
      if (index > -1) {
        this.errorInterceptors.splice(index, 1);
      }
    };
  }

  /**
   * Check rate limit
   */
  private checkRateLimit(url: string, config: RequestConfig): boolean {
    if (!config.rateLimit?.enabled) {
      return true;
    }

    const now = Date.now();
    const key = `ratelimit:${url}`;
    const limit = config.rateLimit.maxRequests || 100;
    const window = config.rateLimit.windowMs || 60000;

    const entry = this.rateLimitMap.get(key);

    if (!entry || now > entry.resetTime) {
      // New window
      this.rateLimitMap.set(key, {
        count: 1,
        resetTime: now + window,
      });
      return true;
    }

    if (entry.count >= limit) {
      return false; // Rate limit exceeded
    }

    entry.count++;
    return true;
  }

  /**
   * Get cached response
   */
  private getCached<T>(key: string): ApiResponse<T> | null {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }

    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      // Cache expired
      this.cache.delete(key);
      return null;
    }

    return {
      success: true,
      data: entry.data as T,
      cached: true,
      timestamp: new Date(entry.timestamp).toISOString(),
    };
  }

  /**
   * Set cached response
   */
  private setCache<T>(key: string, data: T, ttl: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  /**
   * Clear cache
   */
  clearCache(pattern?: string): void {
    if (!pattern) {
      this.cache.clear();
      return;
    }

    const regex = new RegExp(pattern);
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Run request interceptors
   */
  private async runRequestInterceptors(
    url: string,
    config: RequestConfig
  ): Promise<{ url: string; config: RequestConfig }> {
    let currentUrl = url;
    let currentConfig = config;

    for (const interceptor of this.requestInterceptors) {
      const result = await interceptor(currentUrl, currentConfig);
      currentUrl = result.url;
      currentConfig = result.config;
    }

    return { url: currentUrl, config: currentConfig };
  }

  /**
   * Run response interceptors
   */
  private async runResponseInterceptors<T>(
    response: ApiResponse<T>
  ): Promise<ApiResponse<T>> {
    let currentResponse = response;

    for (const interceptor of this.responseInterceptors) {
      currentResponse = await interceptor(currentResponse);
    }

    return currentResponse;
  }

  /**
   * Run error interceptors
   */
  private async runErrorInterceptors(error: ApiError): Promise<ApiError> {
    let currentError = error;

    for (const interceptor of this.errorInterceptors) {
      const result = await interceptor(currentError);
      if (result) {
        currentError = result;
      }
    }

    return currentError;
  }

  /**
   * Make HTTP request with retry logic and error handling
   */
  private async request<T>(
    url: string,
    config: RequestConfig = {}
  ): Promise<ApiResponse<T>> {
    // Run request interceptors
    const intercepted = await this.runRequestInterceptors(url, config);
    url = intercepted.url;
    config = intercepted.config;

    const mergedConfig = { ...this.defaultConfig, ...config };
    const { retry, timeout, cache, rateLimit, onRetry, cancelToken, ...fetchOptions } =
      mergedConfig;

    // Check rate limit
    if (!this.checkRateLimit(url, mergedConfig)) {
      const error: ApiError = {
        message: 'Rate limit exceeded. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED',
        statusCode: 429,
        timestamp: new Date().toISOString(),
        retryable: true,
      };

      const processedError = await this.runErrorInterceptors(error);

      return {
        success: false,
        error: processedError,
        statusCode: 429,
        timestamp: new Date().toISOString(),
      };
    }

    // Check cache
    if (cache?.enabled && isCacheableMethod(fetchOptions.method)) {
      const cacheKey = generateCacheKey(url, mergedConfig);
      const cached = this.getCached<T>(cacheKey);
      if (cached) {
        return this.runResponseInterceptors(cached);
      }

      // Deduplication: return existing pending request
      const pending = this.pendingRequests.get(cacheKey);
      if (pending) {
        return pending as Promise<ApiResponse<T>>;
      }
    }

    const requestPromise = this.executeRequest<T>(
      url,
      fetchOptions,
      retry,
      timeout,
      onRetry,
      cancelToken
    );

    // Store pending request
    if (cache?.enabled && isCacheableMethod(fetchOptions.method)) {
      const cacheKey = generateCacheKey(url, mergedConfig);
      this.pendingRequests.set(cacheKey, requestPromise);

      requestPromise.finally(() => {
        this.pendingRequests.delete(cacheKey);
      });
    }

    const response = await requestPromise;

    // Cache successful GET requests
    if (
      response.success &&
      cache?.enabled &&
      isCacheableMethod(fetchOptions.method)
    ) {
      const cacheKey = generateCacheKey(url, mergedConfig);
      const ttl = cache.ttl || 5 * 60 * 1000;
      this.setCache(cacheKey, response.data, ttl);
    }

    // Run response interceptors
    return this.runResponseInterceptors(response);
  }

  /**
   * Execute the actual HTTP request with retries
   */
  private async executeRequest<T>(
    url: string,
    fetchOptions: RequestInit,
    retry: RequestConfig['retry'],
    timeout: number | undefined,
    onRetry: ((attempt: number, error: Error) => void) | undefined,
    cancelToken: AbortController | undefined
  ): Promise<ApiResponse<T>> {
    const maxAttempts = retry?.attempts ?? 3;
    const retryDelay = retry?.delay ?? 1000;
    const retryBackoff = retry?.backoff ?? 'exponential';
    const retryStatusCodes = retry?.statusCodes ?? [408, 429, 500, 502, 503, 504];

    let lastError: ApiError | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Create combined signal (timeout + cancellation)
        const controller = new AbortController();
        const signal = controller.signal;

        // Link to external cancel token
        if (cancelToken) {
          cancelToken.signal.addEventListener('abort', () => controller.abort());
        }

        // Create timeout race
        const fetchPromise = fetch(this.baseURL + url, {
          ...fetchOptions,
          signal,
        });

        const timeoutPromise = timeout ? createTimeout(timeout, signal) : null;

        const response = await (timeoutPromise
          ? Promise.race([fetchPromise, timeoutPromise])
          : fetchPromise);

        // Parse response
        const hasJson = hasJsonContentType(response);
        const data = hasJson ? await safeJsonParse<T>(response) : null;

        // Handle HTTP errors
        if (!response.ok) {
          const errorData = data as any;
          const error: ApiError = {
            message:
              errorData?.error?.message ||
              errorData?.error ||
              errorData?.message ||
              `HTTP ${response.status}: ${response.statusText}`,
            code: errorData?.error?.code || errorData?.code || `HTTP_${response.status}`,
            statusCode: response.status,
            timestamp: new Date().toISOString(),
            details: errorData?.error?.details || errorData?.details,
            retryable: isRetryableStatus(response.status, retryStatusCodes),
          };

          // Retry logic for retryable status codes
          if (attempt < maxAttempts && error.retryable) {
            lastError = error;
            const delay = getRetryDelay(attempt, retryDelay, retryBackoff);

            if (onRetry) {
              onRetry(attempt, new Error(error.message));
            }

            console.warn(
              `API request failed (attempt ${attempt}/${maxAttempts}): ${error.message}. Retrying in ${delay}ms...`
            );

            await sleep(delay);
            continue;
          }

          const processedError = await this.runErrorInterceptors(error);

          return {
            success: false,
            error: processedError,
            statusCode: response.status,
            timestamp: new Date().toISOString(),
          };
        }

        // Success
        return {
          success: true,
          data: data as T,
          statusCode: response.status,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        const apiError: ApiError = {
          message: error instanceof Error ? error.message : String(error),
          code: 'NETWORK_ERROR',
          statusCode: 0,
          timestamp: new Date().toISOString(),
          retryable: true,
        };

        lastError = apiError;

        // Retry logic
        if (attempt < maxAttempts) {
          const delay = getRetryDelay(attempt, retryDelay, retryBackoff);

          if (onRetry) {
            onRetry(attempt, error instanceof Error ? error : new Error(String(error)));
          }

          console.warn(
            `API request failed (attempt ${attempt}/${maxAttempts}): ${apiError.message}. Retrying in ${delay}ms...`
          );

          await sleep(delay);
          continue;
        }
      }
    }

    // All attempts failed
    const processedError = await this.runErrorInterceptors(
      lastError || {
        message: 'Network error: Failed to fetch',
        code: 'NETWORK_ERROR',
        statusCode: 0,
        timestamp: new Date().toISOString(),
        retryable: false,
      }
    );

    return {
      success: false,
      error: processedError,
      statusCode: 0,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * GET request
   */
  async get<T = any>(
    url: string,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      ...config,
      method: 'GET',
    });
  }

  /**
   * POST request
   */
  async post<T = any>(
    url: string,
    body?: any,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      ...config,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * PUT request
   */
  async put<T = any>(
    url: string,
    body?: any,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      ...config,
      method: 'PUT',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    url: string,
    body?: any,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      ...config,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * DELETE request
   */
  async delete<T = any>(
    url: string,
    config?: Omit<RequestConfig, 'method' | 'body'>
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, {
      ...config,
      method: 'DELETE',
    });
  }

  /**
   * Update base URL
   */
  setBaseURL(url: string): void {
    this.baseURL = url;
  }

  /**
   * Update default config
   */
  setDefaultConfig(config: Partial<RequestConfig>): void {
    this.defaultConfig = { ...this.defaultConfig, ...config };
  }

  /**
   * Set authorization header
   */
  setAuthToken(token: string): void {
    this.defaultConfig.headers = {
      ...this.defaultConfig.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  /**
   * Clear authorization header
   */
  clearAuthToken(): void {
    const { Authorization, ...rest } = this.defaultConfig.headers as Record<
      string,
      string
    >;
    this.defaultConfig.headers = rest;
  }

  /**
   * Create a cancel token
   */
  createCancelToken(): AbortController {
    return new AbortController();
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

const baseURL = import.meta.env.VITE_API_BASE || '/api';

export const apiClient = new ApiClient(baseURL, {
  retry: {
    attempts: 3,
    delay: 1000,
    backoff: 'exponential',
    statusCodes: [408, 429, 500, 502, 503, 504],
  },
  timeout: 30000,
  cache: {
    enabled: true,
    ttl: 5 * 60 * 1000, // 5 minutes
  },
});

// ============================================================================
// DEFAULT INTERCEPTORS
// ============================================================================

// Add timestamp to all requests
apiClient.addRequestInterceptor((url, config) => {
  return {
    url,
    config: {
      ...config,
      headers: {
        ...config.headers,
        'X-Request-Time': new Date().toISOString(),
      },
    },
  };
});

// Log errors to console (can be replaced with telemetry service)
apiClient.addErrorInterceptor((error) => {
  console.error('[API Error]', {
    message: error.message,
    code: error.code,
    statusCode: error.statusCode,
    timestamp: error.timestamp,
    details: error.details,
  });

  return error;
});

// ============================================================================
// GLOBAL ERROR HANDLERS
// ============================================================================

/**
 * Handle API errors globally (can be used in components)
 */
export function handleApiError(
  error: ApiError | string,
  showToast?: (title: string, message: string, type?: 'error' | 'warning' | 'info') => void
): void {
  const errorObj = typeof error === 'string' ? { message: error } : error;
  const message = errorObj.message || 'An unexpected error occurred';

  console.error('API Error:', errorObj);

  // Network errors
  if (message.includes('timeout') || message.includes('Failed to fetch')) {
    if (showToast) {
      showToast(
        'Network Error',
        'Unable to connect. Please check your internet connection.',
        'error'
      );
    }
    return;
  }

  // Rate limit
  if (errorObj.code === 'RATE_LIMIT_EXCEEDED' || message.includes('Rate limit')) {
    if (showToast) {
      showToast(
        'Too Many Requests',
        'You have exceeded the rate limit. Please try again later.',
        'warning'
      );
    }
    return;
  }

  // Server errors (5xx)
  if (errorObj.statusCode && errorObj.statusCode >= 500) {
    if (showToast) {
      showToast(
        'Server Error',
        'The server encountered an error. Please try again later.',
        'error'
      );
    }
    return;
  }

  // Client errors (4xx)
  if (errorObj.statusCode === 400) {
    if (showToast) {
      showToast('Invalid Request', message || 'The request was invalid.', 'error');
    }
    return;
  }

  if (errorObj.statusCode === 401) {
    if (showToast) {
      showToast('Unauthorized', 'Please log in to continue.', 'warning');
    }
    // Optionally redirect to login
    // window.location.href = '/login';
    return;
  }

  if (errorObj.statusCode === 403) {
    if (showToast) {
      showToast(
        'Access Denied',
        'You do not have permission to perform this action.',
        'error'
      );
    }
    return;
  }

  if (errorObj.statusCode === 404) {
    if (showToast) {
      showToast('Not Found', 'The requested resource was not found.', 'error');
    }
    return;
  }

  // Generic error
  if (showToast) {
    showToast('Error', message, 'error');
  }
}

// ============================================================================
// REACT QUERY HELPERS
// ============================================================================

/**
 * Transform ApiResponse to throw on error (for React Query)
 */
export async function throwOnError<T>(
  response: Promise<ApiResponse<T>>
): Promise<T> {
  const result = await response;

  if (!result.success) {
    const error = result.error || {
      message: 'API request failed',
      code: 'UNKNOWN_ERROR',
      statusCode: result.statusCode || 0,
      timestamp: new Date().toISOString(),
    };

    throw error;
  }

  if (!result.data) {
    throw {
      message: 'No data returned from API',
      code: 'NO_DATA',
      statusCode: result.statusCode || 0,
      timestamp: new Date().toISOString(),
    };
  }

  return result.data;
}

/**
 * Extract data from ApiResponse (for React Query)
 */
export function extractData<T>(response: ApiResponse<T>): T | undefined {
  return response.success ? response.data : undefined;
}

/**
 * Create a custom hook for API requests with React Query
 */
export function createApiHook<TData, TVariables = void>(
  fetcher: (variables: TVariables) => Promise<ApiResponse<TData>>
) {
  return async (variables: TVariables): Promise<TData> => {
    return throwOnError(fetcher(variables));
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export default apiClient;
export type { RequestConfig, RequestInterceptor, ResponseInterceptor, ErrorInterceptor };
