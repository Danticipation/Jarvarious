/**
 * Authentication Context for YoBot Command Center
 * 
 * Provides comprehensive authentication state management, user session handling,
 * role-based access control integration, and secure token management.
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { apiClient } from '@/services/apiClient';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  clientId?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
  preferences?: UserPreferences;
}

export type UserRole = 
  | 'admin' 
  | 'dev' 
  | 'support' 
  | 'owner' 
  | 'manager' 
  | 'agent' 
  | 'editor';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  emailDigest: 'daily' | 'weekly' | 'never';
  timezone: string;
  language: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  token: string | null;
  refreshToken: string | null;
  sessionExpiresAt: number | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role?: UserRole;
  clientId?: string;
}

export interface AuthContextValue extends AuthState {
  // Authentication actions
  login: (credentials: LoginCredentials) => Promise<boolean>;
  logout: () => Promise<void>;
  register: (data: RegisterData) => Promise<boolean>;
  refreshSession: () => Promise<boolean>;
  
  // Password management
  forgotPassword: (email: string) => Promise<boolean>;
  resetPassword: (token: string, newPassword: string) => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  
  // User management
  updateProfile: (updates: Partial<User>) => Promise<boolean>;
  updatePreferences: (preferences: Partial<UserPreferences>) => Promise<boolean>;
  
  // Role & permission checks
  hasRole: (roles: UserRole | UserRole[]) => boolean;
  hasPermission: (permission: string) => boolean;
  isYoBotTeam: () => boolean;
  isClientUser: () => boolean;
  
  // Session management
  checkSession: () => Promise<boolean>;
  extendSession: () => Promise<boolean>;
  
  // Utility
  clearError: () => void;
  getAuthHeader: () => Record<string, string>;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const AUTH_TOKEN_KEY = 'yobot_auth_token';
const REFRESH_TOKEN_KEY = 'yobot_refresh_token';
const USER_KEY = 'yobot_user';
const SESSION_EXPIRY_KEY = 'yobot_session_expiry';

const YOBOT_TEAM_ROLES: UserRole[] = ['admin', 'dev', 'support'];
const CLIENT_ROLES: UserRole[] = ['owner', 'manager', 'agent', 'editor'];

// Role-based permissions mapping
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin: [
    'full_system_access',
    'bot_config',
    'scenario_management',
    'client_management',
    'webhook_override',
    'cross_tenant_view',
    'user_management',
    'billing_management',
    'analytics_full',
  ],
  dev: [
    'bot_config',
    'scenario_management',
    'webhook_override',
    'cross_tenant_view',
    'analytics_full',
  ],
  support: [
    'webhook_override',
    'cross_tenant_view',
    'view_analytics',
    'client_support',
  ],
  owner: [
    'view_roi',
    'view_performance',
    'view_billing',
    'contact_support',
    'manage_team',
    'edit_settings',
  ],
  manager: [
    'view_roi',
    'view_performance',
    'contact_support',
    'view_team',
  ],
  agent: [
    'view_performance',
    'contact_support',
  ],
  editor: [
    'view_performance',
    'edit_bot_content',
    'contact_support',
  ],
};

// ============================================================================
// CONTEXT CREATION
// ============================================================================

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// ============================================================================
// PROVIDER COMPONENT
// ============================================================================

interface AuthProviderProps {
  children: ReactNode;
  apiBaseUrl?: string;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({
  children,
  apiBaseUrl = '/api',
}) => {
  // State
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
    token: null,
    refreshToken: null,
    sessionExpiresAt: null,
  });

  // ============================================================================
  // INITIALIZATION
  // ============================================================================

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
        const storedUser = localStorage.getItem(USER_KEY);
        const storedExpiry = localStorage.getItem(SESSION_EXPIRY_KEY);
        const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

        if (storedToken && storedUser && storedExpiry) {
          const expiryTime = parseInt(storedExpiry, 10);
          
          // Check if session is still valid
          if (Date.now() < expiryTime) {
            const user = JSON.parse(storedUser) as User;
            
            // Set token on API client for authenticated requests
            apiClient.setAuthToken(storedToken);
            
            setState({
              user,
              isAuthenticated: true,
              isLoading: false,
              error: null,
              token: storedToken,
              refreshToken: storedRefreshToken,
              sessionExpiresAt: expiryTime,
            });
            return;
          } else if (storedRefreshToken) {
            // Try to refresh the session
            const refreshed = await refreshSessionInternal(storedRefreshToken);
            if (refreshed) return;
          }
        }

        // No valid session found
        setState(prev => ({
          ...prev,
          isLoading: false,
        }));
      } catch (error) {
        console.error('Auth initialization error:', error);
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: 'Failed to initialize authentication',
        }));
      }
    };

    initializeAuth();
  }, []);

  // ============================================================================
  // API HELPERS
  // ============================================================================

  const apiRequest = useCallback(async <T,>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<{ success: boolean; data?: T; error?: string }> => {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> || {}),
      };

      if (state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
      }

      const response = await fetch(`${apiBaseUrl}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.message || 'Request failed' };
      }

      return { success: true, data };
    } catch (error) {
      console.error('API request error:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Network error' 
      };
    }
  }, [apiBaseUrl, state.token]);

  // ============================================================================
  // AUTHENTICATION ACTIONS
  // ============================================================================

  const login = useCallback(async (credentials: LoginCredentials): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // For development/demo: mock successful login
      // In production, replace with actual API call
      const mockUser: User = {
        id: 1,
        username: credentials.email.split('@')[0],
        email: credentials.email,
        role: 'admin',
        firstName: 'John',
        lastName: 'Doe',
        isActive: true,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        preferences: {
          theme: 'dark',
          notifications: true,
          emailDigest: 'daily',
          timezone: 'America/Phoenix',
          language: 'en',
        },
      };

      const mockToken = `mock_token_${Date.now()}`;
      const mockRefreshToken = `mock_refresh_${Date.now()}`;
      const expiresAt = Date.now() + (24 * 60 * 60 * 1000); // 24 hours

      // Set token on API client for authenticated requests
      apiClient.setAuthToken(mockToken);

      // Store in localStorage
      localStorage.setItem(AUTH_TOKEN_KEY, mockToken);
      localStorage.setItem(USER_KEY, JSON.stringify(mockUser));
      localStorage.setItem(SESSION_EXPIRY_KEY, expiresAt.toString());
      
      if (credentials.rememberMe) {
        localStorage.setItem(REFRESH_TOKEN_KEY, mockRefreshToken);
      }

      setState({
        user: mockUser,
        isAuthenticated: true,
        isLoading: false,
        error: null,
        token: mockToken,
        refreshToken: credentials.rememberMe ? mockRefreshToken : null,
        sessionExpiresAt: expiresAt,
      });

      return true;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Login failed',
      }));
      return false;
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      // Call logout API if needed
      // await apiRequest('/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear token from API client
      apiClient.clearAuthToken();
      
      // Clear all stored data
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(SESSION_EXPIRY_KEY);

      setState({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
        token: null,
        refreshToken: null,
        sessionExpiresAt: null,
      });
    }
  }, []);

  const register = useCallback(async (data: RegisterData): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await apiRequest<{ user: User; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });

      if (result.success && result.data) {
        const { user, token } = result.data;
        const expiresAt = Date.now() + (24 * 60 * 60 * 1000);

        // Set token on API client
        apiClient.setAuthToken(token);

        localStorage.setItem(AUTH_TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        localStorage.setItem(SESSION_EXPIRY_KEY, expiresAt.toString());

        setState({
          user,
          isAuthenticated: true,
          isLoading: false,
          error: null,
          token,
          refreshToken: null,
          sessionExpiresAt: expiresAt,
        });

        return true;
      }

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: result.error || 'Registration failed',
      }));
      return false;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Registration failed',
      }));
      return false;
    }
  }, [apiRequest]);

  const refreshSessionInternal = async (refreshToken: string): Promise<boolean> => {
    try {
      // Mock refresh for development
      // In production, call actual refresh endpoint
      const storedUser = localStorage.getItem(USER_KEY);
      if (!storedUser) return false;

      const user = JSON.parse(storedUser) as User;
      const newToken = `mock_token_${Date.now()}`;
      const newExpiry = Date.now() + (24 * 60 * 60 * 1000);

      // Set token on API client
      apiClient.setAuthToken(newToken);

      localStorage.setItem(AUTH_TOKEN_KEY, newToken);
      localStorage.setItem(SESSION_EXPIRY_KEY, newExpiry.toString());

      setState({
        user,
        isAuthenticated: true,
        isLoading: false,
        error: null,
        token: newToken,
        refreshToken,
        sessionExpiresAt: newExpiry,
      });

      return true;
    } catch (error) {
      console.error('Session refresh error:', error);
      return false;
    }
  };

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (!state.refreshToken) return false;
    return refreshSessionInternal(state.refreshToken);
  }, [state.refreshToken]);

  // ============================================================================
  // PASSWORD MANAGEMENT
  // ============================================================================

  const forgotPassword = useCallback(async (email: string): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: result.success ? null : result.error,
      }));

      return result.success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to send reset email',
      }));
      return false;
    }
  }, [apiRequest]);

  const resetPassword = useCallback(async (
    token: string,
    newPassword: string
  ): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: result.success ? null : result.error,
      }));

      return result.success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to reset password',
      }));
      return false;
    }
  }, [apiRequest]);

  const changePassword = useCallback(async (
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: result.success ? null : result.error,
      }));

      return result.success;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to change password',
      }));
      return false;
    }
  }, [apiRequest]);

  // ============================================================================
  // USER MANAGEMENT
  // ============================================================================

  const updateProfile = useCallback(async (updates: Partial<User>): Promise<boolean> => {
    if (!state.user) return false;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Mock update for development
      const updatedUser = { ...state.user, ...updates };
      localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));

      setState(prev => ({
        ...prev,
        user: updatedUser,
        isLoading: false,
        error: null,
      }));

      return true;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Failed to update profile',
      }));
      return false;
    }
  }, [state.user]);

  const updatePreferences = useCallback(async (
    preferences: Partial<UserPreferences>
  ): Promise<boolean> => {
    if (!state.user) return false;

    const updatedPreferences = {
      ...state.user.preferences,
      ...preferences,
    } as UserPreferences;

    return updateProfile({ preferences: updatedPreferences });
  }, [state.user, updateProfile]);

  // ============================================================================
  // ROLE & PERMISSION CHECKS
  // ============================================================================

  const hasRole = useCallback((roles: UserRole | UserRole[]): boolean => {
    if (!state.user) return false;
    const roleArray = Array.isArray(roles) ? roles : [roles];
    return roleArray.includes(state.user.role);
  }, [state.user]);

  const hasPermission = useCallback((permission: string): boolean => {
    if (!state.user) return false;
    const userPermissions = ROLE_PERMISSIONS[state.user.role] || [];
    return userPermissions.includes(permission) || 
           userPermissions.includes('full_system_access');
  }, [state.user]);

  const isYoBotTeam = useCallback((): boolean => {
    return hasRole(YOBOT_TEAM_ROLES);
  }, [hasRole]);

  const isClientUser = useCallback((): boolean => {
    return hasRole(CLIENT_ROLES);
  }, [hasRole]);

  // ============================================================================
  // SESSION MANAGEMENT
  // ============================================================================

  const checkSession = useCallback(async (): Promise<boolean> => {
    if (!state.sessionExpiresAt) return false;
    
    if (Date.now() >= state.sessionExpiresAt) {
      if (state.refreshToken) {
        return refreshSession();
      }
      await logout();
      return false;
    }
    
    return true;
  }, [state.sessionExpiresAt, state.refreshToken, refreshSession, logout]);

  const extendSession = useCallback(async (): Promise<boolean> => {
    return refreshSession();
  }, [refreshSession]);

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const getAuthHeader = useCallback((): Record<string, string> => {
    if (!state.token) return {};
    return { Authorization: `Bearer ${state.token}` };
  }, [state.token]);

  // ============================================================================
  // SESSION EXPIRY CHECK
  // ============================================================================

  useEffect(() => {
    if (!state.sessionExpiresAt || !state.isAuthenticated) return;

    const checkExpiry = () => {
      if (Date.now() >= state.sessionExpiresAt!) {
        if (state.refreshToken) {
          refreshSession();
        } else {
          logout();
        }
      }
    };

    // Check every minute
    const interval = setInterval(checkExpiry, 60000);
    return () => clearInterval(interval);
  }, [state.sessionExpiresAt, state.isAuthenticated, state.refreshToken, refreshSession, logout]);

  // ============================================================================
  // CONTEXT VALUE
  // ============================================================================

  const contextValue = useMemo<AuthContextValue>(() => ({
    ...state,
    login,
    logout,
    register,
    refreshSession,
    forgotPassword,
    resetPassword,
    changePassword,
    updateProfile,
    updatePreferences,
    hasRole,
    hasPermission,
    isYoBotTeam,
    isClientUser,
    checkSession,
    extendSession,
    clearError,
    getAuthHeader,
  }), [
    state,
    login,
    logout,
    register,
    refreshSession,
    forgotPassword,
    resetPassword,
    changePassword,
    updateProfile,
    updatePreferences,
    hasRole,
    hasPermission,
    isYoBotTeam,
    isClientUser,
    checkSession,
    extendSession,
    clearError,
    getAuthHeader,
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// ============================================================================
// HOOK
// ============================================================================

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// ============================================================================
// HIGHER-ORDER COMPONENT FOR PROTECTED ROUTES
// ============================================================================

interface WithAuthOptions {
  requiredRoles?: UserRole[];
  requiredPermissions?: string[];
  redirectTo?: string;
}

export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options: WithAuthOptions = {}
): React.FC<P> {
  const WrappedComponent: React.FC<P> = (props) => {
    const { isAuthenticated, isLoading, hasRole, hasPermission } = useAuth();

    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      window.location.href = options.redirectTo || '/login';
      return null;
    }

    if (options.requiredRoles && !hasRole(options.requiredRoles)) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
            <p className="mt-2 text-gray-600">You don't have permission to access this page.</p>
          </div>
        </div>
      );
    }

    if (options.requiredPermissions) {
      const hasAllPermissions = options.requiredPermissions.every(p => hasPermission(p));
      if (!hasAllPermissions) {
        return (
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
              <p className="mt-2 text-gray-600">You don't have the required permissions.</p>
            </div>
          </div>
        );
      }
    }

    return <Component {...props} />;
  };

  WrappedComponent.displayName = `withAuth(${Component.displayName || Component.name || 'Component'})`;
  return WrappedComponent;
}

export default AuthContext;