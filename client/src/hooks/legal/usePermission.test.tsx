/**
 * usePermission Hook Tests
 */

import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePermission } from './usePermission';
import type { LegalRole, LegalPermission } from './usePermission';

// Mock AuthContext
const mockUseAuth = vi.fn();
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('usePermission', () => {
  beforeEach(() => {
    mockUseAuth.mockClear();
  });

  describe('Role Mapping', () => {
    it('maps admin role to partner', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'admin@firm.com', role: 'admin' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole('partner')).toBe(true);
    });

    it('maps manager role to attorney', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'manager@firm.com', role: 'manager' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole('attorney')).toBe(true);
    });

    it('maps agent role to paralegal', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'agent@firm.com', role: 'agent' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole('paralegal')).toBe(true);
    });

    it('defaults to attorney for unknown roles', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'user@firm.com', role: 'unknown' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole('attorney')).toBe(true);
    });
  });

  describe('Partner Permissions', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'partner@firm.com', role: 'admin' },
        hasRole: vi.fn((role) => role === 'admin'),
        hasPermission: vi.fn(),
      });
    });

    it('has admin:full-access permission', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('admin:full-access')).toBe(true);
    });

    it('has matter creation permissions', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('matter:create')).toBe(true);
      expect(result.current.hasPermission('matter:edit')).toBe(true);
      expect(result.current.hasPermission('matter:delete')).toBe(true);
    });

    it('has client management permissions', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('client:create')).toBe(true);
      expect(result.current.hasPermission('client:edit')).toBe(true);
      expect(result.current.hasPermission('client:delete')).toBe(true);
    });

    it('has financial permissions', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('invoice:create')).toBe(true);
      expect(result.current.hasPermission('trust:reconcile')).toBe(true);
    });
  });

  describe('Attorney Permissions', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'attorney@firm.com', role: 'manager' },
        hasRole: vi.fn((role) => role === 'manager'),
        hasPermission: vi.fn(),
      });
    });

    it('has matter permissions', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('matter:create')).toBe(true);
      expect(result.current.hasPermission('matter:edit')).toBe(true);
    });

    it('does not have admin permissions', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('admin:full-access')).toBe(false);
    });

    it('can approve time entries', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('time:approve')).toBe(true);
    });
  });

  describe('Paralegal Permissions', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'paralegal@firm.com', role: 'agent' },
        hasRole: vi.fn((role) => role === 'agent'),
        hasPermission: vi.fn(),
      });
    });

    it('can view matters but not create', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('matter:view')).toBe(true);
      expect(result.current.hasPermission('matter:create')).toBe(false);
    });

    it('can manage documents', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('document:create')).toBe(true);
      expect(result.current.hasPermission('document:edit')).toBe(true);
    });

    it('cannot approve time entries', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('time:approve')).toBe(false);
    });
  });

  describe('Client Permissions', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'client@example.com', role: 'user' },
        hasRole: vi.fn((role) => role === 'user'),
        hasPermission: vi.fn(),
      });
    });

    it('has very limited read-only access', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('matter:view')).toBe(true);
      expect(result.current.hasPermission('document:view')).toBe(true);
      expect(result.current.hasPermission('document:download')).toBe(true);
    });

    it('cannot create or edit anything', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.hasPermission('matter:create')).toBe(false);
      expect(result.current.hasPermission('document:create')).toBe(false);
      expect(result.current.hasPermission('client:edit')).toBe(false);
    });
  });

  describe('Permission Checking Methods', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'attorney@firm.com', role: 'manager' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });
    });

    it('hasAnyPermission returns true if user has any permission', () => {
      const { result } = renderHook(() => usePermission());
      expect(
        result.current.hasAnyPermission(['matter:create', 'matter:edit', 'admin:full-access'])
      ).toBe(true);
    });

    it('hasAnyPermission returns false if user has none', () => {
      const { result } = renderHook(() => usePermission());
      expect(
        result.current.hasAnyPermission(['admin:full-access', 'admin:audit-log'])
      ).toBe(false);
    });

    it('hasAllPermissions returns true if user has all', () => {
      const { result } = renderHook(() => usePermission());
      expect(
        result.current.hasAllPermissions(['matter:create', 'matter:edit', 'matter:view'])
      ).toBe(true);
    });

    it('hasAllPermissions returns false if user lacks one', () => {
      const { result } = renderHook(() => usePermission());
      expect(
        result.current.hasAllPermissions(['matter:create', 'admin:full-access'])
      ).toBe(false);
    });

    it('can() is alias for hasPermission', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.can('matter:create')).toBe(
        result.current.hasPermission('matter:create')
      );
    });

    it('cannot() is inverse of hasPermission', () => {
      const { result } = renderHook(() => usePermission());
      expect(result.current.cannot('admin:full-access')).toBe(true);
      expect(result.current.cannot('matter:create')).toBe(false);
    });
  });

  describe('System-Level Permissions', () => {
    it('grants full access with full_system_access', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'superadmin@firm.com', role: 'admin' },
        hasRole: vi.fn(),
        hasPermission: vi.fn((perm) => perm === 'full_system_access'),
      });

      const { result } = renderHook(() => usePermission());

      // Should have access to everything
      expect(result.current.hasPermission('admin:full-access' as any)).toBe(true);
      expect(result.current.hasPermission('trust:reconcile')).toBe(true);
      expect(result.current.hasPermission('matter:delete')).toBe(true);
    });
  });

  describe('Role Checking', () => {
    it('checks single role', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'partner@firm.com', role: 'admin' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole('partner')).toBe(true);
      expect(result.current.hasLegalRole('attorney')).toBe(false);
    });

    it('checks multiple roles (OR logic)', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'attorney@firm.com', role: 'manager' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole(['partner', 'attorney'])).toBe(true);
      expect(result.current.hasLegalRole(['partner', 'paralegal'])).toBe(false);
    });

    it('returns false when no user', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.hasLegalRole('partner')).toBe(false);
    });
  });

  describe('getUserPermissions', () => {
    it('returns all permissions for current user', () => {
      mockUseAuth.mockReturnValue({
        user: { id: '1', email: 'paralegal@firm.com', role: 'agent' },
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      const permissions = result.current.getUserPermissions();

      expect(permissions).toContain('matter:view');
      expect(permissions).toContain('document:create');
      expect(permissions).toContain('time:create');
      expect(permissions).not.toContain('matter:create');
      expect(permissions).not.toContain('admin:full-access');
    });

    it('returns empty array when no user', () => {
      mockUseAuth.mockReturnValue({
        user: null,
        hasRole: vi.fn(),
        hasPermission: vi.fn(),
      });

      const { result } = renderHook(() => usePermission());
      expect(result.current.getUserPermissions()).toEqual([]);
    });
  });
});
