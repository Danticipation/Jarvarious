/**
 * LegalFlow - API Service
 * Handles all API calls with mock mode fallback
 */

import { Matter, Client, Deadline, TimeEntry, Invoice } from '@/types/legal';

// ============================================================================
// TYPES
// ============================================================================

export type DataMode = 'mock' | 'live';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface DashboardStats {
  activeMatters: number;
  unbilledTime: number;
  trustBalance: number;
  upcomingDeadlines: number;
  recentActivity: ActivityItem[];
  criticalAlerts: Alert[];
}

export interface ActivityItem {
  id: string;
  type: 'matter' | 'client' | 'deadline' | 'invoice' | 'document';
  title: string;
  description: string;
  timestamp: string;
  matterId?: string;
  clientId?: string;
}

export interface Alert {
  id: string;
  type: 'deadline' | 'trust' | 'conflict' | 'billing';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  actionUrl?: string;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockDashboardStats: DashboardStats = {
  activeMatters: 12,
  unbilledTime: 18250,
  trustBalance: 45280,
  upcomingDeadlines: 3,
  recentActivity: [
    {
      id: 'a1',
      type: 'matter',
      title: 'New matter opened',
      description: 'Smith v. Jones - Personal Injury',
      timestamp: '2024-12-23T14:30:00Z',
      matterId: 'm1',
    },
    {
      id: 'a2',
      type: 'deadline',
      title: 'Deadline completed',
      description: 'Discovery response filed',
      timestamp: '2024-12-23T10:15:00Z',
      matterId: 'm2',
    },
    {
      id: 'a3',
      type: 'invoice',
      title: 'Invoice paid',
      description: 'INV-2024-0045 - $5,200.00',
      timestamp: '2024-12-22T16:45:00Z',
    },
  ],
  criticalAlerts: [
    {
      id: 'alert1',
      type: 'deadline',
      severity: 'critical',
      title: 'Deadline Tomorrow',
      message: 'File Answer to Complaint due Jan 5, 2025',
      actionUrl: '/legal/matters/m1',
    },
  ],
};

const mockMatters: Matter[] = [
  {
    matterId: 'm1',
    matterNumber: '2024-0001',
    clientId: 'c1',
    clientName: 'John Smith',
    title: 'Smith v. Jones - Personal Injury',
    description: 'Auto accident case involving rear-end collision on I-95.',
    practiceArea: 'litigation',
    status: 'active',
    openDate: '2024-01-15',
    responsibleAttorney: 'Sarah Johnson',
    originatingAttorney: 'Sarah Johnson',
    billingType: 'contingency',
    contingencyPercentage: 33,
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-12-15T14:30:00Z',
  },
  {
    matterId: 'm2',
    matterNumber: '2024-0002',
    clientId: 'c2',
    clientName: 'Acme Corporation',
    title: 'Contract Review - Merger Agreement',
    description: 'Review and negotiate merger agreement for Acme Corp acquisition.',
    practiceArea: 'corporate',
    status: 'active',
    openDate: '2024-02-10',
    responsibleAttorney: 'Michael Chen',
    originatingAttorney: 'Michael Chen',
    billingType: 'hourly',
    billingRate: 450,
    createdAt: '2024-02-10T09:00:00Z',
    updatedAt: '2024-12-20T11:15:00Z',
  },
];

const mockClients: Client[] = [
  {
    clientId: 'c1',
    firstName: 'John',
    lastName: 'Smith',
    fullName: 'John Smith',
    email: 'john.smith@example.com',
    phone: '(555) 123-4567',
    status: 'active',
    conflictCheckStatus: 'cleared',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
  },
  {
    clientId: 'c2',
    companyName: 'Acme Corporation',
    fullName: 'Acme Corporation',
    email: 'legal@acmecorp.com',
    phone: '(555) 987-6543',
    status: 'active',
    conflictCheckStatus: 'cleared',
    isCompany: true,
    createdAt: '2024-02-10T09:00:00Z',
    updatedAt: '2024-02-10T09:00:00Z',
  },
];

// ============================================================================
// API CLIENT CLASS
// ============================================================================

class LegalApiClient {
  private baseUrl = '/api/legal';

  /**
   * Generic fetch wrapper with error handling
   */
  private async fetch<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Network error',
      };
    }
  }

  // ==========================================================================
  // DASHBOARD
  // ==========================================================================

  async getDashboardStats(dataMode: DataMode): Promise<ApiResponse<DashboardStats>> {
    if (dataMode === 'mock') {
      return { success: true, data: mockDashboardStats };
    }

    // TODO: Implement live dashboard endpoint
    // For now, return mock data with a console log
    console.log('[LegalAPI] Live mode: getDashboardStats not yet implemented, using mock data');
    return { success: true, data: mockDashboardStats };
  }

  // ==========================================================================
  // MATTERS
  // ==========================================================================

  async getMatters(
    dataMode: DataMode,
    filters?: {
      query?: string;
      status?: string;
      practiceArea?: string;
      clientId?: string;
      limit?: number;
      offset?: string;
    }
  ): Promise<ApiResponse<Matter[]>> {
    if (dataMode === 'mock') {
      // Apply filters to mock data
      let filtered = [...mockMatters];

      if (filters?.status) {
        filtered = filtered.filter((m) => m.status === filters.status);
      }
      if (filters?.practiceArea) {
        filtered = filtered.filter((m) => m.practiceArea === filters.practiceArea);
      }
      if (filters?.clientId) {
        filtered = filtered.filter((m) => m.clientId === filters.clientId);
      }
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        filtered = filtered.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.clientName.toLowerCase().includes(q) ||
            m.matterNumber.includes(q)
        );
      }

      return { success: true, data: filtered };
    }

    // Live mode: make API call
    const params = new URLSearchParams();
    if (filters?.query) params.append('query', filters.query);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.practiceArea) params.append('practiceArea', filters.practiceArea);
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.offset) params.append('offset', filters.offset);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<Matter[]>(`/matters${queryString}`);
  }

  async getMatterById(dataMode: DataMode, matterId: string): Promise<ApiResponse<Matter>> {
    if (dataMode === 'mock') {
      const matter = mockMatters.find((m) => m.matterId === matterId);
      if (!matter) {
        return { success: false, error: 'Matter not found' };
      }
      return { success: true, data: matter };
    }

    // Live mode
    return this.fetch<Matter>(`/matters/${matterId}`);
  }

  async updateMatterStatus(
    dataMode: DataMode,
    matterId: string,
    status: string
  ): Promise<ApiResponse<Matter>> {
    if (dataMode === 'mock') {
      const matter = mockMatters.find((m) => m.matterId === matterId);
      if (!matter) {
        return { success: false, error: 'Matter not found' };
      }

      // Update in-memory mock data
      const updated = { ...matter, status: status as any };
      const index = mockMatters.findIndex((m) => m.matterId === matterId);
      if (index >= 0) mockMatters[index] = updated;

      return { success: true, data: updated };
    }

    // Live mode
    return this.fetch<Matter>(`/matters/${matterId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  // ==========================================================================
  // CLIENTS
  // ==========================================================================

  async getClients(
    dataMode: DataMode,
    filters?: {
      query?: string;
      status?: string;
      limit?: number;
      offset?: string;
    }
  ): Promise<ApiResponse<Client[]>> {
    if (dataMode === 'mock') {
      let filtered = [...mockClients];

      if (filters?.status) {
        filtered = filtered.filter((c) => c.status === filters.status);
      }
      if (filters?.query) {
        const q = filters.query.toLowerCase();
        filtered = filtered.filter(
          (c) =>
            c.fullName.toLowerCase().includes(q) ||
            c.email?.toLowerCase().includes(q) ||
            c.phone?.includes(q)
        );
      }

      return { success: true, data: filtered };
    }

    // Live mode
    const params = new URLSearchParams();
    if (filters?.query) params.append('query', filters.query);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.offset) params.append('offset', filters.offset);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<Client[]>(`/clients${queryString}`);
  }

  async getClientById(dataMode: DataMode, clientId: string): Promise<ApiResponse<Client>> {
    if (dataMode === 'mock') {
      const client = mockClients.find((c) => c.clientId === clientId);
      if (!client) {
        return { success: false, error: 'Client not found' };
      }
      return { success: true, data: client };
    }

    // Live mode
    return this.fetch<Client>(`/clients/${clientId}`);
  }

  // ==========================================================================
  // DEADLINES
  // ==========================================================================

  async getUpcomingDeadlines(dataMode: DataMode, days: number = 30): Promise<ApiResponse<Deadline[]>> {
    if (dataMode === 'mock') {
      const mockDeadlines: Deadline[] = [
        {
          deadlineId: 'd1',
          matterId: 'm1',
          matterTitle: 'Smith v. Jones - Personal Injury',
          title: 'File Answer to Complaint',
          dueDate: '2025-01-05',
          type: 'court-filing',
          priority: 'high',
          status: 'pending',
          createdAt: '2024-12-01T10:00:00Z',
          updatedAt: '2024-12-01T10:00:00Z',
        },
        {
          deadlineId: 'd2',
          matterId: 'm1',
          matterTitle: 'Smith v. Jones - Personal Injury',
          title: 'Complete Discovery Requests',
          dueDate: '2025-01-15',
          type: 'discovery',
          priority: 'medium',
          status: 'pending',
          createdAt: '2024-12-01T10:00:00Z',
          updatedAt: '2024-12-01T10:00:00Z',
        },
      ];
      return { success: true, data: mockDeadlines };
    }

    // Live mode
    return this.fetch<Deadline[]>(`/deadlines/upcoming/${days}`);
  }

  // ==========================================================================
  // TIME ENTRIES & BILLING
  // ==========================================================================

  async getUnbilledTime(
    dataMode: DataMode,
    filters?: { matterId?: string; clientId?: string }
  ): Promise<ApiResponse<{ total: number; entries: TimeEntry[] }>> {
    if (dataMode === 'mock') {
      return {
        success: true,
        data: {
          total: 18250,
          entries: [],
        },
      };
    }

    // Live mode
    const params = new URLSearchParams();
    if (filters?.matterId) params.append('matterId', filters.matterId);
    if (filters?.clientId) params.append('clientId', filters.clientId);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<{ total: number; entries: TimeEntry[] }>(`/unbilled-time${queryString}`);
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const legalApi = new LegalApiClient();
