/**
 * PermissionGate Component Tests
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';
import { PermissionGate } from './PermissionGate';
import type { LegalPermission } from '@/hooks/legal/usePermission';

// Mock usePermission hook
const mockUsePermission = vi.fn();
vi.mock('@/hooks/legal/usePermission', () => ({
  usePermission: () => mockUsePermission(),
}));

describe('PermissionGate', () => {
  beforeEach(() => {
    mockUsePermission.mockClear();
  });

  describe('Single Permission', () => {
    it('renders children when user has permission', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => true),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate permission="matter:create">
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('does not render children when user lacks permission', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => false),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate permission="matter:create">
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });

  describe('Multiple Permissions - ANY Mode', () => {
    it('renders when user has any of the permissions', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(),
        hasAnyPermission: vi.fn(() => true),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission={['matter:create', 'matter:edit', 'matter:delete']}
          mode="any"
        >
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('does not render when user has none of the permissions', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(),
        hasAnyPermission: vi.fn(() => false),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission={['matter:create', 'matter:edit']}
          mode="any"
        >
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });

  describe('Multiple Permissions - ALL Mode', () => {
    it('renders when user has all permissions', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(() => true),
      });

      render(
        <PermissionGate
          permission={['matter:create', 'matter:edit']}
          mode="all"
        >
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('does not render when user lacks one permission', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(() => false),
      });

      render(
        <PermissionGate
          permission={['matter:create', 'matter:edit', 'matter:delete']}
          mode="all"
        >
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });

  describe('Fallback Content', () => {
    it('renders fallback when permission check fails', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => false),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission="matter:create"
          fallback={<div>Access Denied</div>}
        >
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
      expect(screen.getByText('Access Denied')).toBeInTheDocument();
    });

    it('renders children when permission check passes with fallback defined', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => true),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission="matter:create"
          fallback={<div>Access Denied</div>}
        >
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
      expect(screen.queryByText('Access Denied')).not.toBeInTheDocument();
    });
  });

  describe('Render Prop', () => {
    it('calls render prop with permission status', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => true),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission="matter:create"
          render={(hasPermission) => (
            <div>{hasPermission ? 'Has Access' : 'No Access'}</div>
          )}
        />
      );

      expect(screen.getByText('Has Access')).toBeInTheDocument();
    });

    it('render prop receives false when permission lacking', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => false),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission="matter:create"
          render={(hasPermission) => (
            <div>{hasPermission ? 'Has Access' : 'No Access'}</div>
          )}
        />
      );

      expect(screen.getByText('No Access')).toBeInTheDocument();
    });

    it('render prop takes precedence over children', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => true),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission="matter:create"
          render={() => <div>Render Prop Content</div>}
        >
          <div>Children Content</div>
        </PermissionGate>
      );

      expect(screen.getByText('Render Prop Content')).toBeInTheDocument();
      expect(screen.queryByText('Children Content')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles empty permission array', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => false),
        hasAnyPermission: vi.fn(() => false),
        hasAllPermissions: vi.fn(() => true), // Empty array would return true for "all"
      });

      render(
        <PermissionGate permission={[] as LegalPermission[]}>
          <div>Protected Content</div>
        </PermissionGate>
      );

      // Should not render with empty array
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('defaults to "any" mode when not specified', () => {
      const hasAnyPermission = vi.fn(() => true);
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(),
        hasAnyPermission,
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate permission={['matter:create', 'matter:edit']}>
          <div>Protected Content</div>
        </PermissionGate>
      );

      expect(hasAnyPermission).toHaveBeenCalled();
    });
  });

  describe('Real-World Scenarios', () => {
    it('protects create button for matter creation', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn((perm) => perm === 'matter:create'),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate permission="matter:create">
          <button>Create New Matter</button>
        </PermissionGate>
      );

      expect(screen.getByRole('button', { name: /create new matter/i })).toBeInTheDocument();
    });

    it('hides edit/delete actions when lacking permissions', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => false),
        hasAnyPermission: vi.fn(() => false),
        hasAllPermissions: vi.fn(),
      });

      render(
        <div>
          <PermissionGate permission={['matter:edit', 'matter:delete']} mode="any">
            <button>Edit</button>
            <button>Delete</button>
          </PermissionGate>
        </div>
      );

      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    });

    it('shows upgrade prompt for premium features', () => {
      mockUsePermission.mockReturnValue({
        hasPermission: vi.fn(() => false),
        hasAnyPermission: vi.fn(),
        hasAllPermissions: vi.fn(),
      });

      render(
        <PermissionGate
          permission="admin:full-access"
          fallback={<div>Upgrade to access this feature</div>}
        >
          <div>Premium Feature</div>
        </PermissionGate>
      );

      expect(screen.getByText('Upgrade to access this feature')).toBeInTheDocument();
    });
  });
});
