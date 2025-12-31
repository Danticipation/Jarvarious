/**
 * LegalFlow - Robust API Client
 * Enterprise-grade HTTP client with error handling, retry logic, and type safety
 *
 * PHASE 4: API Client Hardening
 */

// ============================================================================
// TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
  timestamp?: string;
}

export interface ApiError {
  message: string;
  code?: string;
  statusCode?: number;
  timestamp: string;
}

export interface RequestConfig extends RequestInit {
  timeout?: number;
  retry?: {
    attempts?: number;
    delay?: number;
    backoff?: 'linear' | 'exponential';
  };
  onRetry?: (attempt: number, error: Error) => void;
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
  },
  headers: {
    'Content-Type': 'application/json',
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
async function safeJsonParse(response: Response): Promise<any> {
  const text = await response.text();

  if (!text || text.trim() === '') {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    console.warn('Failed to parse JSON response:', text.substring(0, 100));
    return null;
  }
}

/**
 * Calculate retry delay with exponential backoff
 */
function getRetryDelay(attempt: number, baseDelay: number, backoff: 'linear' | 'exponential'): number {
  if (backoff === 'exponential') {
    return Math.min(baseDelay * Math.pow(2, attempt - 1), 30000);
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
function createTimeout(ms: number): Promise<never> {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Request timeout after ${ms}ms`)), ms)
  );
}

// ============================================================================
// API CLIENT CLASS
// ============================================================================

class ApiClient {
  private baseURL: string;
  private defaultConfig: RequestConfig;

  constructor(baseURL: string = '', defaultConfig: Partial<RequestConfig> = {}) {
    this.baseURL = baseURL;
    this.defaultConfig = { ...DEFAULT_CONFIG, ...defaultConfig };
  }

  /**
   * Make HTTP request with retry logic and error handling
   */
  private async request<T>(
    url: string,
    config: RequestConfig = {}
  ): Promise<ApiResponse<T>> {
    const mergedConfig = { ...this.defaultConfig, ...config };
    const { retry, timeout, onRetry, ...fetchOptions } = mergedConfig;
    const maxAttempts = retry?.attempts ?? 3;
    const retryDelay = retry?.delay ?? 1000;
    const retryBackoff = retry?.backoff ?? 'exponential';

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Create timeout race
        const fetchPromise = fetch(this.baseURL + url, fetchOptions);
        const timeoutPromise = timeout ? createTimeout(timeout) : null;

        const response = await (timeoutPromise
          ? Promise.race([fetchPromise, timeoutPromise])
          : fetchPromise);

        // Parse response
        const hasJson = hasJsonContentType(response);
        const data = hasJson ? await safeJsonParse(response) : null;

        // Handle HTTP errors
        if (!response.ok) {
          const errorMessage =
            data?.error ||
            data?.message ||
            `HTTP ${response.status}: ${response.statusText}`;

          return {
            success: false,
            error: errorMessage,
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
        lastError = error instanceof Error ? error : new Error(String(error));

        // Don't retry on client errors (4xx)
        if (error instanceof Response && error.status >= 400 && error.status < 500) {
          break;
        }

        // Retry logic
        if (attempt < maxAttempts) {
          const delay = getRetryDelay(attempt, retryDelay, retryBackoff);

          if (onRetry) {
            onRetry(attempt, lastError);
          }

          console.warn(
            `API request failed (attempt ${attempt}/${maxAttempts}): ${lastError.message}. Retrying in ${delay}ms...`
          );

          await sleep(delay);
          continue;
        }
      }
    }

    // All attempts failed
    return {
      success: false,
      error: lastError?.message || 'Network error: Failed to fetch',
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
    const { Authorization, ...rest } = this.defaultConfig.headers as Record<string, string>;
    this.defaultConfig.headers = rest;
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
  },
  timeout: 30000,
});

// ============================================================================
// GLOBAL ERROR HANDLERS
// ============================================================================

/**
 * Handle API errors globally (can be used in components)
 */
export function handleApiError(error: string, showToast?: (title: string, message: string) => void): void {
  console.error('API Error:', error);

  // Network errors
  if (error.includes('timeout') || error.includes('Failed to fetch')) {
    if (showToast) {
      showToast('Network Error', 'Unable to connect. Please check your internet connection.');
    }
    return;
  }

  // Server errors (5xx)
  if (error.includes('500') || error.includes('503')) {
    if (showToast) {
      showToast('Server Error', 'The server encountered an error. Please try again later.');
    }
    return;
  }

  // Client errors (4xx)
  if (error.includes('400') || error.includes('Bad Request')) {
    if (showToast) {
      showToast('Invalid Request', 'The request was invalid. Please check your input.');
    }
    return;
  }

  if (error.includes('401') || error.includes('Unauthorized')) {
    if (showToast) {
      showToast('Unauthorized', 'Please log in to continue.');
    }
    // Optionally redirect to login
    // window.location.href = '/login';
    return;
  }

  if (error.includes('403') || error.includes('Forbidden')) {
    if (showToast) {
      showToast('Access Denied', 'You do not have permission to perform this action.');
    }
    return;
  }

  if (error.includes('404') || error.includes('Not Found')) {
    if (showToast) {
      showToast('Not Found', 'The requested resource was not found.');
    }
    return;
  }

  // Generic error
  if (showToast) {
    showToast('Error', error || 'An unexpected error occurred.');
  }
}

// ============================================================================
// REACT QUERY HELPERS
// ============================================================================

/**
 * Transform ApiResponse to throw on error (for React Query)
 */
export async function throwOnError<T>(response: Promise<ApiResponse<T>>): Promise<T> {
  const result = await response;

  if (!result.success) {
    throw new Error(result.error || 'API request failed');
  }

  return result.data as T;
}

/**
 * Extract data from ApiResponse (for React Query)
 */
export function extractData<T>(response: ApiResponse<T>): T | undefined {
  return response.success ? response.data : undefined;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default apiClient;
export type { RequestConfig };
