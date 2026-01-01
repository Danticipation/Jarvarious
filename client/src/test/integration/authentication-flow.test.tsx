/**
 * Integration Test: Authentication Flow
 * Tests the complete authentication and authorization flow
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, userEvent, waitFor } from '@/test/test-utils';
import { PermissionGate } from '@/components/legal/ui/PermissionGate';
import { RoleGate } from '@/components/legal/ui/RoleGate';
import { ProtectedComponent } from '@/components/legal/ui/ProtectedComponent';

// Mock usePermission hook
const mockHasPermission = vi.fn();
const mockHasLegalRole = vi.fn();

vi.mock('@/hooks/legal/usePermission', () => ({
  usePermission: () => ({
    hasPermission: mockHasPermission,
    hasAnyPermission: (perms: string[]) => perms.some((p) => mockHasPermission(p)),
    hasAllPermissions: (perms: string[]) => perms.every((p) => mockHasPermission(p)),
    hasLegalRole: mockHasLegalRole,
    getUserPermissions: vi.fn(() => []),
    can: mockHasPermission,
    cannot: (perm: string) => !mockHasPermission(perm),
  }),
}));

// Mock AuthContext
const mockUser = vi.fn();
const mockLoading = vi.fn();

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser(),
    loading: mockLoading(),
    hasRole: vi.fn(),
    hasPermission: vi.fn(),
  }),
}));

describe('Authentication & Authorization Integration', () => {
  beforeEach(() => {
    mockHasPermission.mockClear();
    mockHasLegalRole.mockClear();
    mockUser.mockClear();
    mockLoading.mockClear();
  });

  describe('Partner Access Flow', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({ id: '1', email: 'partner@firm.com', role: 'admin' });
      mockLoading.mockReturnValue(false);
      mockHasLegalRole.mockImplementation((role) =>
        Array.isArray(role) ? role.includes('partner') : role === 'partner'
      );
      mockHasPermission.mockReturnValue(true); // Partners have all permissions
    });

    it('allows partner to access all features', () => {
      render(
        <div>
          <PermissionGate permission="matter:create">
            <div>Create Matter</div>
          </PermissionGate>
          <PermissionGate permission="matter:delete">
            <div>Delete Matter</div>
          </PermissionGate>
          <PermissionGate permission="admin:full-access">
            <div>Admin Panel</div>
          </PermissionGate>
          <PermissionGate permission="trust:reconcile">
            <div>Trust Accounting</div>
          </PermissionGate>
        </div>
      );

      expect(screen.getByText('Create Matter')).toBeInTheDocument();
      expect(screen.getByText('Delete Matter')).toBeInTheDocument();
      expect(screen.getByText('Admin Panel')).toBeInTheDocument();
      expect(screen.getByText('Trust Accounting')).toBeInTheDocument();
    });

    it('partner can access role-gated content', () => {
      render(
        <RoleGate role={['partner', 'attorney']}>
          <div>Legal Brief Editor</div>
        </RoleGate>
      );

      expect(screen.getByText('Legal Brief Editor')).toBeInTheDocument();
    });
  });

  describe('Attorney Access Flow', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({ id: '2', email: 'attorney@firm.com', role: 'manager' });
      mockLoading.mockReturnValue(false);
      mockHasLegalRole.mockImplementation((role) =>
        Array.isArray(role) ? role.includes('attorney') : role === 'attorney'
      );
      mockHasPermission.mockImplementation((perm) => {
        const attorneyPerms = [
          'matter:create',
          'matter:edit',
          'matter:view',
          'document:create',
          'document:edit',
          'time:approve',
        ];
        return attorneyPerms.includes(perm);
      });
    });

    it('allows attorney operational access', () => {
      render(
        <div>
          <PermissionGate permission="matter:create">
            <div>Create Matter</div>
          </PermissionGate>
          <PermissionGate permission="document:edit">
            <div>Edit Documents</div>
          </PermissionGate>
        </div>
      );

      expect(screen.getByText('Create Matter')).toBeInTheDocument();
      expect(screen.getByText('Edit Documents')).toBeInTheDocument();
    });

    it('blocks attorney from admin functions', () => {
      render(
        <PermissionGate permission="admin:full-access">
          <div>Admin Panel</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
    });

    it('blocks attorney from deleting matters', () => {
      render(
        <PermissionGate permission="matter:delete">
          <div>Delete Matter</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Delete Matter')).not.toBeInTheDocument();
    });
  });

  describe('Paralegal Access Flow', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({ id: '3', email: 'paralegal@firm.com', role: 'agent' });
      mockLoading.mockReturnValue(false);
      mockHasLegalRole.mockImplementation((role) =>
        Array.isArray(role) ? role.includes('paralegal') : role === 'paralegal'
      );
      mockHasPermission.mockImplementation((perm) => {
        const paralegalPerms = [
          'matter:view',
          'document:create',
          'document:edit',
          'document:view',
          'time:create',
        ];
        return paralegalPerms.includes(perm);
      });
    });

    it('allows paralegal document management', () => {
      render(
        <div>
          <PermissionGate permission="document:create">
            <div>Upload Document</div>
          </PermissionGate>
          <PermissionGate permission="document:edit">
            <div>Edit Document</div>
          </PermissionGate>
        </div>
      );

      expect(screen.getByText('Upload Document')).toBeInTheDocument();
      expect(screen.getByText('Edit Document')).toBeInTheDocument();
    });

    it('blocks paralegal from creating matters', () => {
      render(
        <PermissionGate permission="matter:create">
          <div>Create Matter</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Create Matter')).not.toBeInTheDocument();
    });

    it('blocks paralegal from approving time', () => {
      render(
        <PermissionGate permission="time:approve">
          <div>Approve Time</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Approve Time')).not.toBeInTheDocument();
    });
  });

  describe('Client Access Flow', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({ id: '4', email: 'client@example.com', role: 'user' });
      mockLoading.mockReturnValue(false);
      mockHasLegalRole.mockImplementation((role) =>
        Array.isArray(role) ? role.includes('client') : role === 'client'
      );
      mockHasPermission.mockImplementation((perm) => {
        const clientPerms = ['matter:view', 'document:view', 'document:download', 'invoice:view'];
        return clientPerms.includes(perm);
      });
    });

    it('allows client read-only access', () => {
      render(
        <div>
          <PermissionGate permission="matter:view">
            <div>View Cases</div>
          </PermissionGate>
          <PermissionGate permission="document:view">
            <div>View Documents</div>
          </PermissionGate>
          <PermissionGate permission="invoice:view">
            <div>View Invoices</div>
          </PermissionGate>
        </div>
      );

      expect(screen.getByText('View Cases')).toBeInTheDocument();
      expect(screen.getByText('View Documents')).toBeInTheDocument();
      expect(screen.getByText('View Invoices')).toBeInTheDocument();
    });

    it('blocks client from all write operations', () => {
      render(
        <div>
          <PermissionGate permission="matter:create">
            <div>Create Matter</div>
          </PermissionGate>
          <PermissionGate permission="document:edit">
            <div>Edit Document</div>
          </PermissionGate>
          <PermissionGate permission="time:create">
            <div>Log Time</div>
          </PermissionGate>
        </div>
      );

      expect(screen.queryByText('Create Matter')).not.toBeInTheDocument();
      expect(screen.queryByText('Edit Document')).not.toBeInTheDocument();
      expect(screen.queryByText('Log Time')).not.toBeInTheDocument();
    });

    it('blocks client from internal staff content', () => {
      render(
        <RoleGate role="client" invert>
          <div>Internal Staff Tools</div>
        </RoleGate>
      );

      expect(screen.queryByText('Internal Staff Tools')).not.toBeInTheDocument();
    });
  });

  describe('Unauthenticated User Flow', () => {
    beforeEach(() => {
      mockUser.mockReturnValue(null);
      mockLoading.mockReturnValue(false);
      mockHasLegalRole.mockReturnValue(false);
      mockHasPermission.mockReturnValue(false);
    });

    it('shows access denied for protected content', () => {
      render(
        <ProtectedComponent permissions="matter:view" showAccessDenied>
          <div>Protected Content</div>
        </ProtectedComponent>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    it('hides all permission-gated content', () => {
      render(
        <div>
          <PermissionGate permission="matter:view">
            <div>View Matters</div>
          </PermissionGate>
          <PermissionGate permission="document:view">
            <div>View Documents</div>
          </PermissionGate>
        </div>
      );

      expect(screen.queryByText('View Matters')).not.toBeInTheDocument();
      expect(screen.queryByText('View Documents')).not.toBeInTheDocument();
    });
  });

  describe('Loading State Flow', () => {
    beforeEach(() => {
      mockUser.mockReturnValue(null);
      mockLoading.mockReturnValue(true);
    });

    it('shows loading state while checking auth', () => {
      render(
        <ProtectedComponent permissions="matter:view" showLoading>
          <div>Protected Content</div>
        </ProtectedComponent>
      );

      expect(screen.getByText('Checking permissions...')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });

  describe('Combined Permission Checks', () => {
    beforeEach(() => {
      mockUser.mockReturnValue({ id: '2', email: 'attorney@firm.com', role: 'manager' });
      mockLoading.mockReturnValue(false);
      mockHasPermission.mockImplementation((perm) => {
        return ['invoice:create', 'invoice:edit'].includes(perm);
      });
    });

    it('requires ALL permissions for sensitive operations', () => {
      render(
        <PermissionGate permission={['invoice:create', 'invoice:edit']} mode="all">
          <div>Invoice Workflow</div>
        </PermissionGate>
      );

      expect(screen.getByText('Invoice Workflow')).toBeInTheDocument();
    });

    it('blocks when lacking one required permission', () => {
      mockHasPermission.mockImplementation((perm) => {
        return perm === 'invoice:create'; // Has create but not edit
      });

      render(
        <PermissionGate permission={['invoice:create', 'invoice:edit']} mode="all">
          <div>Invoice Workflow</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Invoice Workflow')).not.toBeInTheDocument();
    });

    it('allows ANY permission for flexible access', () => {
      mockHasPermission.mockImplementation((perm) => {
        return perm === 'matter:edit'; // Has edit but not delete
      });

      render(
        <PermissionGate permission={['matter:edit', 'matter:delete']} mode="any">
          <div>Matter Actions</div>
        </PermissionGate>
      );

      expect(screen.getByText('Matter Actions')).toBeInTheDocument();
    });
  });
});
