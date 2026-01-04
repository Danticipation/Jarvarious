/**
 * LegalFlow - Toast Notification System
 * 
 * Enterprise-grade toast notifications with global API support,
 * allowing use both inside and outside React components.
 * 
 * Features:
 * - Global toast API (toast.success(), toast.error(), etc.)
 * - React hook API (useToast())
 * - Auto-dismiss with configurable duration
 * - Keyboard accessible (Escape to dismiss)
 * - Screen reader announcements
 * - Stacking with animation
 * - Promise-based toasts for async operations
 * - Customizable positioning
 * - Dark mode support
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  CheckCircle,
  AlertCircle,
  Info,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export interface ToastData {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  dismissible?: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
  onDismiss?: () => void;
  createdAt: number;
}

export interface ToastOptions {
  title?: string;
  message?: string;
  duration?: number;
  dismissible?: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
  onDismiss?: () => void;
}

export interface ToastContextValue {
  toasts: ToastData[];
  addToast: (type: ToastType, options: ToastOptions | string) => string;
  removeToast: (id: string) => void;
  removeAllToasts: () => void;
  updateToast: (id: string, options: Partial<ToastOptions> & { type?: ToastType }) => void;
}

export interface ToastPromiseOptions<T> {
  loading: string | ToastOptions;
  success: string | ToastOptions | ((data: T) => string | ToastOptions);
  error: string | ToastOptions | ((err: Error) => string | ToastOptions);
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_DURATION: Record<ToastType, number> = {
  success: 4000,
  error: 6000,
  warning: 5000,
  info: 4000,
  loading: Infinity,
};

const MAX_TOASTS = 5;

const TOAST_ICONS: Record<ToastType, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  loading: Loader2,
};

const TOAST_STYLES: Record<ToastType, string> = {
  success: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100',
  error: 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100',
  warning: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100',
  info: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100',
  loading: 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100',
};

const TOAST_ICON_STYLES: Record<ToastType, string> = {
  success: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-red-600 dark:text-red-400',
  warning: 'text-amber-600 dark:text-amber-400',
  info: 'text-blue-600 dark:text-blue-400',
  loading: 'text-slate-600 dark:text-slate-400 animate-spin',
};

const POSITION_STYLES: Record<ToastPosition, string> = {
  'top-left': 'top-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'top-right': 'top-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
  'bottom-right': 'bottom-4 right-4',
};

// ============================================================================
// UTILITIES
// ============================================================================

let toastIdCounter = 0;

function generateToastId(): string {
  return `toast-${Date.now()}-${++toastIdCounter}`;
}

function normalizeOptions(options: ToastOptions | string): ToastOptions {
  if (typeof options === 'string') {
    return { title: options };
  }
  return options;
}

// ============================================================================
// CONTEXT
// ============================================================================

const ToastContext = createContext<ToastContextValue | null>(null);

// ============================================================================
// GLOBAL TOAST STORE (for imperative API)
// ============================================================================

type ToastListener = (toasts: ToastData[]) => void;

class ToastStore {
  private toasts: ToastData[] = [];
  private listeners: Set<ToastListener> = new Set();

  subscribe(listener: ToastListener): () => void {
    this.listeners.add(listener);
    listener(this.toasts);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener(this.toasts));
  }

  getToasts(): ToastData[] {
    return this.toasts;
  }

  addToast(type: ToastType, options: ToastOptions | string): string {
    const normalized = normalizeOptions(options);
    const id = generateToastId();
    const duration = normalized.duration ?? DEFAULT_DURATION[type];

    const newToast: ToastData = {
      id,
      type,
      title: normalized.title || this.getDefaultTitle(type),
      message: normalized.message,
      duration,
      dismissible: normalized.dismissible ?? true,
      action: normalized.action,
      onDismiss: normalized.onDismiss,
      createdAt: Date.now(),
    };

    // Add new toast and limit to MAX_TOASTS
    this.toasts = [newToast, ...this.toasts].slice(0, MAX_TOASTS);
    this.notify();

    // Auto-dismiss if duration is not Infinity
    if (duration !== Infinity && duration > 0) {
      setTimeout(() => {
        this.removeToast(id);
      }, duration);
    }

    return id;
  }

  removeToast(id: string): void {
    const toast = this.toasts.find((t) => t.id === id);
    if (toast?.onDismiss) {
      toast.onDismiss();
    }
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  removeAllToasts(): void {
    this.toasts.forEach((toast) => {
      if (toast.onDismiss) {
        toast.onDismiss();
      }
    });
    this.toasts = [];
    this.notify();
  }

  updateToast(id: string, options: Partial<ToastOptions> & { type?: ToastType }): void {
    this.toasts = this.toasts.map((toast) => {
      if (toast.id === id) {
        return {
          ...toast,
          ...options,
          title: options.title ?? toast.title,
        };
      }
      return toast;
    });
    this.notify();
  }

  private getDefaultTitle(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'Success';
      case 'error':
        return 'Error';
      case 'warning':
        return 'Warning';
      case 'info':
        return 'Info';
      case 'loading':
        return 'Loading...';
      default:
        return 'Notification';
    }
  }
}

// Singleton instance
const toastStore = new ToastStore();

// ============================================================================
// GLOBAL TOAST API (imperative usage)
// ============================================================================

interface ToastAPI {
  /**
   * Show a success toast
   */
  success: (options: ToastOptions | string) => string;
  
  /**
   * Show an error toast
   */
  error: (options: ToastOptions | string) => string;
  
  /**
   * Show a warning toast
   */
  warning: (options: ToastOptions | string) => string;
  
  /**
   * Show an info toast
   */
  info: (options: ToastOptions | string) => string;
  
  /**
   * Show a loading toast
   */
  loading: (options: ToastOptions | string) => string;
  
  /**
   * Show a toast and update it based on promise resolution
   */
  promise: <T>(
    promise: Promise<T>,
    options: ToastPromiseOptions<T>
  ) => Promise<T>;
  
  /**
   * Dismiss a specific toast by ID
   */
  dismiss: (id: string) => void;
  
  /**
   * Dismiss all toasts
   */
  dismissAll: () => void;
  
  /**
   * Update an existing toast
   */
  update: (id: string, options: Partial<ToastOptions> & { type?: ToastType }) => void;
  
  /**
   * Create a custom toast
   */
  custom: (type: ToastType, options: ToastOptions | string) => string;
}

export const toast: ToastAPI = {
  success: (options) => toastStore.addToast('success', options),
  error: (options) => toastStore.addToast('error', options),
  warning: (options) => toastStore.addToast('warning', options),
  info: (options) => toastStore.addToast('info', options),
  loading: (options) => toastStore.addToast('loading', options),
  
  promise: async <T,>(
    promise: Promise<T>,
    options: ToastPromiseOptions<T>
  ): Promise<T> => {
    const loadingOptions = normalizeOptions(options.loading);
    const id = toastStore.addToast('loading', loadingOptions);

    try {
      const result = await promise;
      
      const successOptions = typeof options.success === 'function'
        ? options.success(result)
        : options.success;
      
      toastStore.updateToast(id, {
        type: 'success',
        ...normalizeOptions(successOptions),
        duration: normalizeOptions(successOptions).duration ?? DEFAULT_DURATION.success,
      });

      // Auto-dismiss after success duration
      const duration = normalizeOptions(successOptions).duration ?? DEFAULT_DURATION.success;
      if (duration !== Infinity) {
        setTimeout(() => toastStore.removeToast(id), duration);
      }

      return result;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      
      const errorOptions = typeof options.error === 'function'
        ? options.error(err)
        : options.error;
      
      toastStore.updateToast(id, {
        type: 'error',
        ...normalizeOptions(errorOptions),
        duration: normalizeOptions(errorOptions).duration ?? DEFAULT_DURATION.error,
      });

      // Auto-dismiss after error duration
      const duration = normalizeOptions(errorOptions).duration ?? DEFAULT_DURATION.error;
      if (duration !== Infinity) {
        setTimeout(() => toastStore.removeToast(id), duration);
      }

      throw error;
    }
  },
  
  dismiss: (id) => toastStore.removeToast(id),
  dismissAll: () => toastStore.removeAllToasts(),
  update: (id, options) => toastStore.updateToast(id, options),
  custom: (type, options) => toastStore.addToast(type, options),
};

// ============================================================================
// TOAST ITEM COMPONENT
// ============================================================================

interface ToastItemProps {
  toast: ToastData;
  onDismiss: (id: string) => void;
  index: number;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast: toastData, onDismiss, index }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const toastRef = useRef<HTMLDivElement>(null);

  const Icon = TOAST_ICONS[toastData.type];

  // Entrance animation
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 10);
    return () => clearTimeout(timer);
  }, []);

  // Handle dismiss with exit animation
  const handleDismiss = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      onDismiss(toastData.id);
    }, 200);
  }, [onDismiss, toastData.id]);

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && toastData.dismissible) {
        handleDismiss();
      }
    };

    if (index === 0) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [handleDismiss, index, toastData.dismissible]);

  // Focus management for accessibility
  useEffect(() => {
    if (index === 0 && toastRef.current) {
      toastRef.current.focus();
    }
  }, [index]);

  return (
    <div
      ref={toastRef}
      role="alert"
      aria-live={toastData.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      tabIndex={-1}
      className={`
        relative flex items-start gap-3 p-4 rounded-lg border shadow-lg
        backdrop-blur-sm transition-all duration-200 ease-out
        min-w-[320px] max-w-[420px]
        ${TOAST_STYLES[toastData.type]}
        ${isVisible && !isExiting ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
        ${isExiting ? 'opacity-0 translate-y-2' : ''}
        focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
      `}
      style={{
        transform: `translateY(${index * 8}px) scale(${1 - index * 0.02})`,
        zIndex: 100 - index,
      }}
    >
      {/* Icon */}
      <div className={`flex-shrink-0 mt-0.5 ${TOAST_ICON_STYLES[toastData.type]}`}>
        <Icon className="w-5 h-5" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm leading-tight">{toastData.title}</p>
        {toastData.message && (
          <p className="mt-1 text-sm opacity-90 leading-snug">{toastData.message}</p>
        )}
        {toastData.action && (
          <button
            onClick={() => {
              toastData.action?.onClick();
              handleDismiss();
            }}
            className="mt-2 text-sm font-medium underline underline-offset-2 hover:no-underline focus:outline-none focus:ring-2 focus:ring-current rounded"
          >
            {toastData.action.label}
          </button>
        )}
      </div>

      {/* Dismiss button */}
      {toastData.dismissible && (
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 p-1 rounded-md opacity-70 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current transition-opacity"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Progress bar for auto-dismiss */}
      {toastData.duration && toastData.duration !== Infinity && (
        <div className="absolute bottom-0 left-0 right-0 h-1 rounded-b-lg overflow-hidden bg-black/5 dark:bg-white/5">
          <div
            className={`h-full ${
              toastData.type === 'success'
                ? 'bg-emerald-500'
                : toastData.type === 'error'
                ? 'bg-red-500'
                : toastData.type === 'warning'
                ? 'bg-amber-500'
                : 'bg-blue-500'
            }`}
            style={{
              animation: `toast-progress ${toastData.duration}ms linear forwards`,
            }}
          />
        </div>
      )}
    </div>
  );
};

// ============================================================================
// TOAST CONTAINER COMPONENT
// ============================================================================

interface ToastContainerProps {
  position?: ToastPosition;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ position = 'top-right' }) => {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  // Subscribe to toast store
  useEffect(() => {
    return toastStore.subscribe(setToasts);
  }, []);

  // Create portal container if it doesn't exist
  const portalContainer = useMemo(() => {
    if (typeof document === 'undefined') return null;
    
    let container = document.getElementById('toast-portal');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-portal';
      document.body.appendChild(container);
    }
    return container;
  }, []);

  if (!portalContainer || toasts.length === 0) {
    return null;
  }

  return createPortal(
    <div
      className={`fixed z-[9999] flex flex-col gap-2 ${POSITION_STYLES[position]}`}
      aria-label="Notifications"
    >
      {/* Global styles for progress animation */}
      <style>
        {`
          @keyframes toast-progress {
            from { width: 100%; }
            to { width: 0%; }
          }
        `}
      </style>
      
      {toasts.map((toastItem, index) => (
        <ToastItem
          key={toastItem.id}
          toast={toastItem}
          onDismiss={toastStore.removeToast.bind(toastStore)}
          index={index}
        />
      ))}
    </div>,
    portalContainer
  );
};

// ============================================================================
// TOAST PROVIDER
// ============================================================================

interface ToastProviderProps {
  children: ReactNode;
  position?: ToastPosition;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  position = 'top-right',
}) => {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  // Subscribe to toast store
  useEffect(() => {
    return toastStore.subscribe(setToasts);
  }, []);

  const contextValue: ToastContextValue = useMemo(
    () => ({
      toasts,
      addToast: (type: ToastType, options: ToastOptions | string) =>
        toastStore.addToast(type, options),
      removeToast: (id: string) => toastStore.removeToast(id),
      removeAllToasts: () => toastStore.removeAllToasts(),
      updateToast: (id: string, options: Partial<ToastOptions> & { type?: ToastType }) =>
        toastStore.updateToast(id, options),
    }),
    [toasts]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer position={position} />
    </ToastContext.Provider>
  );
};

// ============================================================================
// HOOKS
// ============================================================================

/**
 * Hook to access toast functionality within React components
 * 
 * @example
 * ```tsx
 * const { success, error } = useToast();
 * 
 * const handleSave = async () => {
 *   try {
 *     await saveData();
 *     success('Data saved successfully');
 *   } catch (err) {
 *     error('Failed to save data');
 *   }
 * };
 * ```
 */
export function useToast() {
  const context = useContext(ToastContext);

  // Even if not in provider, return working functions that use the global store
  const success = useCallback(
    (options: ToastOptions | string) => toast.success(options),
    []
  );

  const error = useCallback(
    (options: ToastOptions | string) => toast.error(options),
    []
  );

  const warning = useCallback(
    (options: ToastOptions | string) => toast.warning(options),
    []
  );

  const info = useCallback(
    (options: ToastOptions | string) => toast.info(options),
    []
  );

  const loading = useCallback(
    (options: ToastOptions | string) => toast.loading(options),
    []
  );

  const dismiss = useCallback((id: string) => toast.dismiss(id), []);

  const dismissAll = useCallback(() => toast.dismissAll(), []);

  const promise = useCallback(
    <T,>(promiseArg: Promise<T>, options: ToastPromiseOptions<T>) =>
      toast.promise(promiseArg, options),
    []
  );

  return {
    toasts: context?.toasts ?? [],
    success,
    error,
    warning,
    info,
    loading,
    dismiss,
    dismissAll,
    promise,
    addToast: context?.addToast ?? toast.custom,
    removeToast: context?.removeToast ?? toast.dismiss,
    removeAllToasts: context?.removeAllToasts ?? toast.dismissAll,
    updateToast: context?.updateToast ?? toast.update,
  };
}

/**
 * Hook for toast actions (legacy API, use useToast instead)
 * @deprecated Use useToast() instead
 */
export function useToastActions() {
  const { success, error, warning, info, dismiss, dismissAll } = useToast();
  return { success, error, warning, info, dismiss, dismissAll };
}

// ============================================================================
// EXPORTS
// ============================================================================

export type { ToastProviderProps, ToastContainerProps, ToastItemProps };
export { ToastContainer, ToastItem, ToastContext };