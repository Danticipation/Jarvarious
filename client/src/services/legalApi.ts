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
  private maxRetries = 2;
  private retryDelay = 1000; // ms

  /**
   * Retry logic for transient failures
   */
  private async fetchWithRetry<T>(endpoint: string, options?: RequestInit, retryCount = 0): Promise<Response> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, options);

      // Retry on 5xx errors or network issues (except for mutations)
      const isRetryable = response.status >= 500 && response.status < 600;
      const isReadOnly = !options?.method || options.method === 'GET';

      if (isRetryable && isReadOnly && retryCount < this.maxRetries) {
        console.warn(`[LegalAPI] Retrying ${endpoint} (attempt ${retryCount + 1}/${this.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * (retryCount + 1)));
        return this.fetchWithRetry(endpoint, options, retryCount + 1);
      }

      return response;
    } catch (networkError) {
      // Retry network errors for read-only operations
      const isReadOnly = !options?.method || options.method === 'GET';
      if (isReadOnly && retryCount < this.maxRetries) {
        console.warn(`[LegalAPI] Network error, retrying ${endpoint} (attempt ${retryCount + 1}/${this.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * (retryCount + 1)));
        return this.fetchWithRetry(endpoint, options, retryCount + 1);
      }
      throw networkError;
    }
  }

  /**
   * Generic fetch wrapper with error handling and safe JSON parsing
   */
  private async fetch<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
    try {
      // Build headers, only set Content-Type if not FormData
      const headers: Record<string, string> = {};
      const isFormData = options?.body instanceof FormData;

      if (!isFormData) {
        headers['Content-Type'] = 'application/json';
      }

      // Merge with provided headers
      if (options?.headers) {
        Object.assign(headers, options.headers);
      }

      const response = await this.fetchWithRetry(endpoint, {
        ...options,
        headers,
      });

      // Safe JSON parsing
      let data: any = null;
      const contentType = response.headers.get('content-type');
      const contentLength = response.headers.get('content-length');

      // Only attempt parsing if we have content
      if (contentLength !== '0' && response.status !== 204) {
        // Read response body as text first (can only read once!)
        const textBody = await response.text();

        // If empty body despite content-length header, treat as empty
        if (!textBody || textBody.trim() === '') {
          console.warn('[LegalAPI] Empty response body despite content-length:', {
            endpoint,
            contentLength,
            status: response.status,
          });
          data = null;
        } else if (contentType?.includes('application/json')) {
          // Attempt to parse as JSON
          try {
            data = JSON.parse(textBody);
          } catch (parseError: any) {
            console.error('[LegalAPI] JSON parse error:', {
              endpoint,
              status: response.status,
              statusText: response.statusText,
              contentType,
              bodyPreview: textBody.substring(0, 200),
              error: parseError.message,
            });

            if (!response.ok) {
              return {
                success: false,
                error: `Server error (${response.status}): Invalid JSON response`,
              };
            }

            // Success but invalid JSON - treat as empty
            data = null;
          }
        } else {
          // Non-JSON response
          console.warn('[LegalAPI] Non-JSON response:', {
            endpoint,
            contentType,
            bodyPreview: textBody.substring(0, 200),
          });

          if (!response.ok) {
            return {
              success: false,
              error: `Server error (${response.status}): ${response.statusText}`,
            };
          }

          // Return text as data for successful non-JSON responses
          data = { raw: textBody };
        }
      }

      if (!response.ok) {
        return {
          success: false,
          error: data?.error || data?.message || `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      // Handle different response shapes from backend
      // If data has a 'data' property, unwrap it; otherwise use as-is
      const responseData = data?.data !== undefined ? data.data : data;

      return {
        success: true,
        data: responseData,
      };
    } catch (error: any) {
      console.error('[LegalAPI] Network error:', {
        endpoint,
        message: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        error: error.message || 'Network error occurred. Please check your connection.',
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

  async createMatter(dataMode: DataMode, matterData: Partial<Matter>): Promise<ApiResponse<Matter>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: createMatter', matterData);
      const newMatter: Matter = {
        ...matterData,
        matterId: `m_${Date.now()}`,
        matterNumber: `2024-${String(mockMatters.length + 1).padStart(4, '0')}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: matterData.status || 'active',
      } as Matter;

      mockMatters.push(newMatter);
      return { success: true, data: newMatter };
    }

    // Live mode
    return this.fetch<Matter>('/matters', {
      method: 'POST',
      body: JSON.stringify(matterData),
    });
  }

  async bulkUpdateMatterStatus(
    dataMode: DataMode,
    matterIds: string[],
    status: string
  ): Promise<ApiResponse<{ updated: number }>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: bulkUpdateMatterStatus', matterIds, status);
      let updated = 0;

      matterIds.forEach(matterId => {
        const index = mockMatters.findIndex((m) => m.matterId === matterId);
        if (index >= 0) {
          mockMatters[index] = {
            ...mockMatters[index],
            status: status as any,
            updatedAt: new Date().toISOString(),
          };
          updated++;
        }
      });

      return { success: true, data: { updated } };
    }

    // Live mode
    return this.fetch<{ updated: number }>('/matters/bulk-update', {
      method: 'PATCH',
      body: JSON.stringify({ matterIds, status }),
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

  async createClient(dataMode: DataMode, clientData: Partial<Client>): Promise<ApiResponse<Client>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: createClient', clientData);
      const newClient: Client = {
        ...clientData,
        clientId: `c_${Date.now()}`,
        fullName: clientData.isCompany
          ? clientData.companyName || ''
          : `${clientData.firstName || ''} ${clientData.lastName || ''}`.trim(),
        status: clientData.status || 'active',
        conflictCheckStatus: clientData.conflictCheckStatus || 'cleared',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Client;

      mockClients.push(newClient);
      return { success: true, data: newClient };
    }

    // Live mode
    return this.fetch<Client>('/clients', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });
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

  async getTimeEntries(
    dataMode: DataMode,
    filters?: { matterId?: string; startDate?: string; endDate?: string }
  ): Promise<ApiResponse<TimeEntry[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getTimeEntries');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.matterId) params.append('matterId', filters.matterId);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<TimeEntry[]>(`/time-entries${queryString}`);
  }

  async createTimeEntry(dataMode: DataMode, entry: Partial<TimeEntry>): Promise<ApiResponse<TimeEntry>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: createTimeEntry', entry);
      return {
        success: true,
        data: { ...entry, timeEntryId: `te_${Date.now()}` } as TimeEntry,
      };
    }

    return this.fetch<TimeEntry>('/time-entries', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }

  async getInvoices(
    dataMode: DataMode,
    filters?: { matterId?: string; clientId?: string; status?: string }
  ): Promise<ApiResponse<Invoice[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getInvoices');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.matterId) params.append('matterId', filters.matterId);
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.status) params.append('status', filters.status);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<Invoice[]>(`/invoices${queryString}`);
  }

  async createInvoice(dataMode: DataMode, invoice: Partial<Invoice>): Promise<ApiResponse<Invoice>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: createInvoice', invoice);
      return {
        success: true,
        data: { ...invoice, invoiceId: `inv_${Date.now()}` } as Invoice,
      };
    }

    return this.fetch<Invoice>('/invoices', {
      method: 'POST',
      body: JSON.stringify(invoice),
    });
  }

  // ==========================================================================
  // DOCUMENTS
  // ==========================================================================

  async getDocuments(
    dataMode: DataMode,
    filters?: { matterId?: string; clientId?: string; folderId?: string }
  ): Promise<ApiResponse<any[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getDocuments');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.matterId) params.append('matterId', filters.matterId);
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.folderId) params.append('folderId', filters.folderId);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<any[]>(`/documents${queryString}`);
  }

  async uploadDocument(dataMode: DataMode, file: File, metadata: any): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: uploadDocument', file.name, metadata);
      return {
        success: true,
        data: {
          documentId: `doc_${Date.now()}`,
          fileName: file.name,
          ...metadata,
        },
      };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('metadata', JSON.stringify(metadata));

    // Fetch wrapper automatically detects FormData and avoids setting Content-Type
    return this.fetch<any>('/documents/upload', {
      method: 'POST',
      body: formData,
    });
  }

  // ==========================================================================
  // COMMUNICATIONS
  // ==========================================================================

  async getCommunications(
    dataMode: DataMode,
    filters?: { matterId?: string; clientId?: string; type?: string }
  ): Promise<ApiResponse<any[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getCommunications');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.matterId) params.append('matterId', filters.matterId);
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.type) params.append('type', filters.type);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<any[]>(`/communications${queryString}`);
  }

  async logCommunication(dataMode: DataMode, communication: any): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: logCommunication', communication);
      return {
        success: true,
        data: { ...communication, communicationId: `comm_${Date.now()}` },
      };
    }

    return this.fetch<any>('/communications', {
      method: 'POST',
      body: JSON.stringify(communication),
    });
  }

  // ==========================================================================
  // NOTES
  // ==========================================================================

  async getNotes(dataMode: DataMode, filters?: { matterId?: string; clientId?: string }): Promise<ApiResponse<any[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getNotes');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.matterId) params.append('matterId', filters.matterId);
    if (filters?.clientId) params.append('clientId', filters.clientId);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<any[]>(`/notes${queryString}`);
  }

  async createNote(dataMode: DataMode, note: any): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: createNote', note);
      return {
        success: true,
        data: { ...note, noteId: `note_${Date.now()}` },
      };
    }

    return this.fetch<any>('/notes', {
      method: 'POST',
      body: JSON.stringify(note),
    });
  }

  async updateNote(dataMode: DataMode, noteId: string, updates: any): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: updateNote', noteId, updates);
      return {
        success: true,
        data: { noteId, ...updates },
      };
    }

    return this.fetch<any>(`/notes/${noteId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteNote(dataMode: DataMode, noteId: string): Promise<ApiResponse<void>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: deleteNote', noteId);
      return { success: true };
    }

    return this.fetch<void>(`/notes/${noteId}`, {
      method: 'DELETE',
    });
  }

  // ==========================================================================
  // CALENDAR / EVENTS
  // ==========================================================================

  async getCalendarEvents(
    dataMode: DataMode,
    filters?: { startDate?: string; endDate?: string; matterId?: string }
  ): Promise<ApiResponse<any[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getCalendarEvents');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    if (filters?.matterId) params.append('matterId', filters.matterId);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<any[]>(`/calendar/events${queryString}`);
  }

  async createEvent(dataMode: DataMode, event: any): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: createEvent', event);
      return {
        success: true,
        data: { ...event, eventId: `event_${Date.now()}` },
      };
    }

    return this.fetch<any>('/calendar/events', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  // ==========================================================================
  // TRUST ACCOUNTING
  // ==========================================================================

  async getTrustTransactions(
    dataMode: DataMode,
    filters?: { clientId?: string; startDate?: string; endDate?: string }
  ): Promise<ApiResponse<any[]>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getTrustTransactions');
      return { success: true, data: [] };
    }

    const params = new URLSearchParams();
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    return this.fetch<any[]>(`/trust/transactions${queryString}`);
  }

  async getTrustBalance(dataMode: DataMode, clientId?: string): Promise<ApiResponse<number>> {
    if (dataMode === 'mock') {
      return { success: true, data: 45280 };
    }

    const queryString = clientId ? `?clientId=${clientId}` : '';
    return this.fetch<number>(`/trust/balance${queryString}`);
  }

  // ==========================================================================
  // REPORTS
  // ==========================================================================

  async getReportData(
    dataMode: DataMode,
    reportType: string,
    filters?: { startDate?: string; endDate?: string }
  ): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: getReportData', reportType);
      return {
        success: true,
        data: {
          reportType,
          generatedAt: new Date().toISOString(),
          data: [],
        },
      };
    }

    const params = new URLSearchParams();
    params.append('type', reportType);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);

    return this.fetch<any>(`/reports?${params.toString()}`);
  }

  // ==========================================================================
  // BULK OPERATIONS
  // ==========================================================================

  async bulkUpdateMatters(
    dataMode: DataMode,
    matterIds: string[],
    updates: Partial<Matter>
  ): Promise<ApiResponse<{ updated: number }>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: bulkUpdateMatters', matterIds, updates);
      return {
        success: true,
        data: { updated: matterIds.length },
      };
    }

    return this.fetch<{ updated: number }>('/matters/bulk-update', {
      method: 'PATCH',
      body: JSON.stringify({ matterIds, updates }),
    });
  }

  async bulkUpdateClients(
    dataMode: DataMode,
    clientIds: string[],
    updates: Partial<Client>
  ): Promise<ApiResponse<{ updated: number }>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: bulkUpdateClients', clientIds, updates);
      return {
        success: true,
        data: { updated: clientIds.length },
      };
    }

    return this.fetch<{ updated: number }>('/clients/bulk-update', {
      method: 'PATCH',
      body: JSON.stringify({ clientIds, updates }),
    });
  }

  // ==========================================================================
  // SEARCH
  // ==========================================================================

  async globalSearch(dataMode: DataMode, query: string): Promise<ApiResponse<any>> {
    if (dataMode === 'mock') {
      console.log('[LegalAPI] Mock mode: globalSearch', query);
      return {
        success: true,
        data: {
          matters: [],
          clients: [],
          documents: [],
          deadlines: [],
        },
      };
    }

    return this.fetch<any>(`/search?q=${encodeURIComponent(query)}`);
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const legalApi = new LegalApiClient();
