/**
 * LegalFlow - Toast Notification System
 * 
 * Enterprise-grade toast notifications with global API support,
 * allowing use both inside and outside React components.
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { cva } from 'class-variance-authority';

// ============================================================================
// TYPES
// ============================================================================

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

export interface ToastOptions {
  title?: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (toast: Omit<Toast, 'id'>) => void;
  hideToast: (id: string) => void;
}

// ============================================================================
// GLOBAL TOAST EVENT SYSTEM
// ============================================================================

type ToastEventCallback = (toast: Omit<Toast, 'id'>) => void;

class ToastEventEmitter {
  private listeners: ToastEventCallback[] = [];

  subscribe(callback: ToastEventCallback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback);
    };
  }

  emit(toast: Omit<Toast, 'id'>) {
    this.listeners.forEach((listener) => listener(toast));
  }
}

const toastEventEmitter = new ToastEventEmitter();

// ============================================================================
// GLOBAL TOAST API
// ============================================================================

/**
 * Global toast API for use anywhere in the application.
 * Works both inside and outside React components.
 * 
 * @example
 * // Simple usage
 * toast.success('Saved successfully');
 * toast.error('Something went wrong');
 * 
 * // With message
 * toast.success('Client Added', 'The client has been added to your list.');
 * 
 * // With options
 * toast.info('Processing', { message: 'Please wait...', duration: 10000 });
 */
export const toast = {
  /**
   * Show a success toast
   */
  success: (title: string, messageOrOptions?: string | ToastOptions) => {
    const options = typeof messageOrOptions === 'string' 
      ? { message: messageOrOptions } 
      : messageOrOptions || {};
    toastEventEmitter.emit({
      type: 'success',
      title,
      message: options.message,
      duration: options.duration ?? 5000,
    });
  },

  /**
   * Show an error toast
   */
  error: (title: string, messageOrOptions?: string | ToastOptions) => {
    const options = typeof messageOrOptions === 'string' 
      ? { message: messageOrOptions } 
      : messageOrOptions || {};
    toastEventEmitter.emit({
      type: 'error',
      title,
      message: options.message,
      duration: options.duration ?? 7000, // Errors show longer
    });
  },

  /**
   * Show a warning toast
   */
  warning: (title: string, messageOrOptions?: string | ToastOptions) => {
    const options = typeof messageOrOptions === 'string' 
      ? { message: messageOrOptions } 
      : messageOrOptions || {};
    toastEventEmitter.emit({
      type: 'warning',
      title,
      message: options.message,
      duration: options.duration ?? 6000,
    });
  },

  /**
   * Show an info toast
   */
  info: (title: string, messageOrOptions?: string | ToastOptions) => {
    const options = typeof messageOrOptions === 'string' 
      ? { message: messageOrOptions } 
      : messageOrOptions || {};
    toastEventEmitter.emit({
      type: 'info',
      title,
      message: options.message,
      duration: options.duration ?? 5000,
    });
  },

  /**
   * Show a custom toast with full options
   */
  show: (options: Omit<Toast, 'id'>) => {
    toastEventEmitter.emit(options);
  },

  /**
   * Show a promise-based toast that updates based on promise state
   */
  promise: async <T,>(
    promise: Promise<T>,
    options: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((err: Error) => string);
    }
  ): Promise<T> => {
    toastEventEmitter.emit({
      type: 'info',
      title: options.loading,
      duration: 0, // Don't auto-dismiss
    });

    try {
      const result = await promise;
      const successMessage = typeof options.success === 'function' 
        ? options.success(result) 
        : options.success;
      toastEventEmitter.emit({
        type: 'success',
        title: successMessage,
      });
      return result;
    } catch (err) {
      const errorMessage = typeof options.error === 'function' 
        ? options.error(err as Error) 
        : options.error;
      toastEventEmitter.emit({
        type: 'error',
        title: errorMessage,
      });
      throw err;
    }
  },
};

// ============================================================================
// CONTEXT
// ============================================================================

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

// ============================================================================
// STYLES
// ============================================================================

const toastVariants = cva(
  'flex items-start gap-3 p-4 rounded-xl border-2 shadow-2xl backdrop-blur-md transition-all duration-300 min-w-[320px] max-w-[420px]',
  {
    variants: {
      type: {
        success: 'bg-green-950/95 border-green-500/50 text-green-50',
        error: 'bg-red-950/95 border-red-500/50 text-red-50',
        warning: 'bg-amber-950/95 border-amber-500/50 text-amber-50',
        info: 'bg-blue-950/95 border-blue-500/50 text-blue-50',
      },
    },
    defaultVariants: {
      type: 'info',
    },
  }
);

const iconContainerVariants = cva(
  'flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center',
  {
    variants: {
      type: {
        success: 'bg-green-500/20 text-green-400',
        error: 'bg-red-500/20 text-red-400',
        warning: 'bg-amber-500/20 text-amber-400',
        info: 'bg-blue-500/20 text-blue-400',
      },
    },
    defaultVariants: {
      type: 'info',
    },
  }
);

// ============================================================================
// TOAST ITEM COMPONENT
// ============================================================================

interface ToastItemProps {
  toast: Toast;
  onClose: () => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast: toastItem, onClose }) => {
  const icons = {
    success: <CheckCircle className="w-5 h-5" />,
    error: <AlertCircle className="w-5 h-5" />,
    warning: <AlertTriangle className="w-5 h-5" />,
    info: <Info className="w-5 h-5" />,
  };

  return (
    <div 
      className={toastVariants({ type: toastItem.type })}
      role="alert"
      aria-live="polite"
    >
      <div className={iconContainerVariants({ type: toastItem.type })}>
        {icons[toastItem.type]}
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="font-semibold text-sm leading-tight">{toastItem.title}</p>
        {toastItem.message && (
          <p className="text-sm opacity-80 mt-1 leading-relaxed">{toastItem.message}</p>
        )}
      </div>
      <button
        onClick={onClose}
        className="flex-shrink-0 p-1.5 rounded-lg hover:bg-white/10 transition-colors -mr-1 -mt-1"
        aria-label="Close notification"
      >
        <X className="w-4 h-4 opacity-70" />
      </button>
    </div>
  );
};

// ============================================================================
// TOAST PROVIDER
// ============================================================================

interface ToastProviderProps {
  children: React.ReactNode;
  maxToasts?: number;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
}

const positionClasses = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
};

export const ToastProvider: React.FC<ToastProviderProps> = ({ 
  children, 
  maxToasts = 5,
  position = 'top-right',
}) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((toastData: Omit<Toast, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newToast: Toast = {
      ...toastData,
      id,
      duration: toastData.duration ?? 5000,
    };

    setToasts((prev) => {
      const updated = [...prev, newToast];
      // Limit number of toasts
      return updated.slice(-maxToasts);
    });

    // Auto-dismiss after duration
    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => {
        hideToast(id);
      }, newToast.duration);
    }
  }, [maxToasts]);

  const hideToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Subscribe to global toast events
  useEffect(() => {
    const unsubscribe = toastEventEmitter.subscribe(showToast);
    return unsubscribe;
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ toasts, showToast, hideToast }}>
      {children}

      {/* Toast Container */}
      <div 
        className={`fixed ${positionClasses[position]} z-[9999] flex flex-col gap-3 pointer-events-none`}
        aria-live="polite"
        aria-label="Notifications"
      >
        {toasts.map((toastItem) => (
          <div
            key={toastItem.id}
            className="pointer-events-auto animate-in slide-in-from-right-full fade-in duration-300"
          >
            <ToastItem toast={toastItem} onClose={() => hideToast(toastItem.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// ============================================================================
// CONVENIENCE HOOKS
// ============================================================================

/**
 * Hook for using toast actions within React components.
 * For use outside components, use the global `toast` object instead.
 */
export const useToastActions = () => {
  const { showToast } = useToast();

  return {
    success: (title: string, message?: string) =>
      showToast({ type: 'success', title, message }),
    error: (title: string, message?: string) =>
      showToast({ type: 'error', title, message }),
    warning: (title: string, message?: string) =>
      showToast({ type: 'warning', title, message }),
    info: (title: string, message?: string) =>
      showToast({ type: 'info', title, message }),
  };
};

export default toast;