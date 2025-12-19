/**
 * LegalBot.ai - API Integration Hooks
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
      const response = await fetch(`${API_BASE}/matters?${params}`);
      const data: ServiceResponse<Matter[]> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch matters');
      }

      return data.data || [];
    },
  });
}

export function useMatter(matterId: string) {
  return useQuery({
    queryKey: legalQueryKeys.matter(matterId),
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/matters/${matterId}`);
      const data: ServiceResponse<Matter> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch matter');
      }

      return data.data;
    },
    enabled: !!matterId,
  });
}

export function useCreateMatter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (matterData: Partial<Matter>) => {
      const response = await fetch(`${API_BASE}/matters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(matterData),
      });

      const data: ServiceResponse<Matter> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create matter');
      }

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
      const response = await fetch(`${API_BASE}/matters/${matterId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      const data: ServiceResponse<Matter> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to update matter');
      }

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
      const response = await fetch(`${API_BASE}/clients?${params}`);
      const data: ServiceResponse<Client[]> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch clients');
      }

      return data.data || [];
    },
  });
}

export function useClient(clientId: string) {
  return useQuery({
    queryKey: legalQueryKeys.client(clientId),
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/clients/${clientId}`);
      const data: ServiceResponse<Client> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch client');
      }

      return data.data;
    },
    enabled: !!clientId,
  });
}

export function useCreateClient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clientData: Partial<Client>) => {
      const response = await fetch(`${API_BASE}/clients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clientData),
      });

      const data: ServiceResponse<Client> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create client');
      }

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
      const url = matterId
        ? `${API_BASE}/documents?matterId=${matterId}`
        : `${API_BASE}/documents`;

      const response = await fetch(url);
      const data: ServiceResponse<Document[]> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch documents');
      }

      return data.data || [];
    },
  });
}

export function useDocument(documentId: string) {
  return useQuery({
    queryKey: legalQueryKeys.document(documentId),
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/documents/${documentId}`);
      const data: ServiceResponse<Document> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch document');
      }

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
      const url = matterId
        ? `${API_BASE}/time-entries?matterId=${matterId}`
        : `${API_BASE}/time-entries`;

      const response = await fetch(url);
      const data: ServiceResponse<TimeEntry[]> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch time entries');
      }

      return data.data || [];
    },
  });
}

export function useCreateTimeEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (entryData: Partial<TimeEntry>) => {
      const response = await fetch(`${API_BASE}/time-entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entryData),
      });

      const data: ServiceResponse<TimeEntry> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create time entry');
      }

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

      const response = await fetch(`${API_BASE}/deadlines?${params}`);
      const data: ServiceResponse<Deadline[]> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch deadlines');
      }

      return data.data || [];
    },
  });
}

export function useCreateDeadline() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deadlineData: Partial<Deadline>) => {
      const response = await fetch(`${API_BASE}/deadlines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deadlineData),
      });

      const data: ServiceResponse<Deadline> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create deadline');
      }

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
      const response = await fetch(`${API_BASE}/dashboard-metrics`);
      const data: ServiceResponse<any> = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch dashboard metrics');
      }

      return data.data;
    },
    refetchInterval: 60000, // Refetch every minute
  });
}
