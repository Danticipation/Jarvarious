/**
 * LegalFlo - API Integration Hooks
 * React Query hooks for legal module data fetching
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  Matter,
  Client,
  Document,
  TimeEntry,
  Invoice,
  Deadline,
  ServiceResponse,
  PaginatedResponse,
} from '@/types/legal';

// ============================================================================
// API BASE URL
// ============================================================================

const API_BASE = '/api/legal';

// ============================================================================
// SAFE FETCH HELPER
// ============================================================================

/**
 * Safe fetch wrapper that checks content-type before parsing JSON.
 * Prevents JSON parse errors when server returns HTML error pages.
 */
async function safeFetch<T>(url: string, options?: RequestInit): Promise<ServiceResponse<T>> {
  const response = await fetch(url, options);

  // Check content-type before attempting to parse
  const contentType = response.headers.get('content-type');
  const isJson = contentType?.includes('application/json');

  if (!response.ok) {
    // Handle error responses
    if (isJson) {
      const errorData: ServiceResponse<T> = await response.json();
      throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
    } else {
      // HTML or text error page - don't try to parse as JSON
      const text = await response.text();
      throw new Error(`HTTP ${response.status}: ${response.statusText}${text.length < 200 ? `\n${text}` : ''}`);
    }
  }

  // For successful responses, verify JSON content-type
  if (!isJson) {
    throw new Error(`Expected JSON response but received ${contentType || 'unknown content type'}`);
  }

  const data: ServiceResponse<T> = await response.json();

  if (!data.success) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

// ============================================================================
// QUERY KEYS
// ============================================================================

export const legalQueryKeys = {
  all: ['legal'] as const,
  matters: () => [...legalQueryKeys.all, 'matters'] as const,
  matter: (id: string) => [...legalQueryKeys.matters(), id] as const,
  clients: () => [...legalQueryKeys.all, 'clients'] as const,
  client: (id: string) => [...legalQueryKeys.clients(), id] as const,
  documents: () => [...legalQueryKeys.all, 'documents'] as const,
  document: (id: string) => [...legalQueryKeys.documents(), id] as const,
  timeEntries: () => [...legalQueryKeys.all, 'time-entries'] as const,
  invoices: () => [...legalQueryKeys.all, 'invoices'] as const,
  deadlines: () => [...legalQueryKeys.all, 'deadlines'] as const,
  dashboard: () => [...legalQueryKeys.all, 'dashboard'] as const,
};

// ============================================================================
// MATTERS
// ============================================================================

export function useMatters(filters?: Record<string, any>) {
  return useQuery({
    queryKey: [...legalQueryKeys.matters(), filters],
    queryFn: async () => {
      const params = new URLSearchParams(filters);
      const data = await safeFetch<Matter[]>(`${API_BASE}/matters?${params}`);
      return data.data || [];
    },
  });
}

export function useMatter(matterId: string) {
  return useQuery({
    queryKey: legalQueryKeys.matter(matterId),
    queryFn: async () => {
      const data = await safeFetch<Matter>(`${API_BASE}/matters/${matterId}`);
      return data.data;
    },
    enabled: !!matterId,
  });
}

export function useCreateMatter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (matterData: Partial<Matter>) => {
      const data = await safeFetch<Matter>(`${API_BASE}/matters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(matterData),
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.matters() });
    },
  });
}

export function useUpdateMatter(matterId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: Partial<Matter>) => {
      const data = await safeFetch<Matter>(`${API_BASE}/matters/${matterId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.matter(matterId) });
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.matters() });
    },
  });
}

// ============================================================================
// CLIENTS
// ============================================================================

export function useClients(filters?: Record<string, any>) {
  return useQuery({
    queryKey: [...legalQueryKeys.clients(), filters],
    queryFn: async () => {
      const params = new URLSearchParams(filters);
      const data = await safeFetch<Client[]>(`${API_BASE}/clients?${params}`);
      return data.data || [];
    },
  });
}

export function useClient(clientId: string) {
  return useQuery({
    queryKey: legalQueryKeys.client(clientId),
    queryFn: async () => {
      const data = await safeFetch<Client>(`${API_BASE}/clients/${clientId}`);
      return data.data;
    },
    enabled: !!clientId,
  });
}

export function useCreateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clientData: Partial<Client>) => {
      const data = await safeFetch<Client>(`${API_BASE}/clients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clientData),
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.clients() });
    },
  });
}

// ============================================================================
// DOCUMENTS
// ============================================================================

export function useDocuments(matterId?: string) {
  return useQuery({
    queryKey: [...legalQueryKeys.documents(), { matterId }],
    queryFn: async () => {
      const url = matterId ? `${API_BASE}/documents?matterId=${matterId}` : `${API_BASE}/documents`;
      const data = await safeFetch<Document[]>(url);
      return data.data || [];
    },
  });
}

export function useDocument(documentId: string) {
  return useQuery({
    queryKey: legalQueryKeys.document(documentId),
    queryFn: async () => {
      const data = await safeFetch<Document>(`${API_BASE}/documents/${documentId}`);
      return data.data;
    },
    enabled: !!documentId,
  });
}

// ============================================================================
// TIME ENTRIES
// ============================================================================

export function useTimeEntries(matterId?: string) {
  return useQuery({
    queryKey: [...legalQueryKeys.timeEntries(), { matterId }],
    queryFn: async () => {
      const url = matterId ? `${API_BASE}/time-entries?matterId=${matterId}` : `${API_BASE}/time-entries`;
      const data = await safeFetch<TimeEntry[]>(url);
      return data.data || [];
    },
  });
}

export function useCreateTimeEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (entryData: Partial<TimeEntry>) => {
      const data = await safeFetch<TimeEntry>(`${API_BASE}/time-entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entryData),
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.timeEntries() });
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.dashboard() });
    },
  });
}

// ============================================================================
// DEADLINES
// ============================================================================

export function useDeadlines(matterId?: string, upcoming?: boolean) {
  return useQuery({
    queryKey: [...legalQueryKeys.deadlines(), { matterId, upcoming }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (matterId) params.append('matterId', matterId);
      if (upcoming) params.append('upcoming', 'true');

      const data = await safeFetch<Deadline[]>(`${API_BASE}/deadlines?${params}`);
      return data.data || [];
    },
  });
}

export function useCreateDeadline() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deadlineData: Partial<Deadline>) => {
      const data = await safeFetch<Deadline>(`${API_BASE}/deadlines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deadlineData),
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.deadlines() });
      queryClient.invalidateQueries({ queryKey: legalQueryKeys.dashboard() });
    },
  });
}

// ============================================================================
// DASHBOARD
// ============================================================================

export function useDashboardMetrics() {
  return useQuery({
    queryKey: legalQueryKeys.dashboard(),
    queryFn: async () => {
      const data = await safeFetch<any>(`${API_BASE}/dashboard-metrics`);
      return data.data;
    },
    refetchInterval: 60000, // Refetch every minute
  });
}
