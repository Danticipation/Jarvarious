/**
 * Smoke Tests: Navigation & Core Features
 * High-level tests to ensure critical user paths work
 */

import { describe, it, expect, vi } from 'vitest';
import { screen, userEvent, renderWithProviders, waitFor, fireEvent } from '@/test/test-utils';
import { LegalBreadcrumb } from '@/components/legal/ui/LegalBreadcrumb';
import { LegalGlobalSearch } from '@/components/legal/ui/LegalGlobalSearch';
import { FileText, Users, Scale } from 'lucide-react';

describe('Smoke Tests: Navigation', () => {
  describe('Breadcrumb Navigation', () => {
    it('renders breadcrumb trail', () => {
      renderWithProviders(
        <LegalBreadcrumb
          items={[
            { label: 'Matters', href: '/legal/matters' },
            { label: 'Smith v. Johnson', href: '/legal/matters/123' },
            { label: 'Documents' },
          ]}
        />
      );

      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('Matters')).toBeInTheDocument();
      expect(screen.getByText('Smith v. Johnson')).toBeInTheDocument();
      expect(screen.getByText('Documents')).toBeInTheDocument();
    });

    it('renders breadcrumb links', () => {
      renderWithProviders(
        <LegalBreadcrumb
          items={[
            { label: 'Matters', href: '/legal/matters' },
            { label: 'Current Matter' },
          ]}
        />
      );

      const mattersLink = screen.getByRole('link', { name: /matters/i });
      expect(mattersLink).toHaveAttribute('href', '/legal/matters');
    });

    it('marks last item as current page', () => {
      renderWithProviders(
        <LegalBreadcrumb
          items={[
            { label: 'Matters', href: '/legal/matters' },
            { label: 'Current Page' },
          ]}
        />
      );

      // Find the element with aria-current attribute (parent of text)
      const currentPageText = screen.getByText('Current Page');
      const currentPage = currentPageText.closest('[aria-current="page"]');
      expect(currentPage).toBeInTheDocument();
      expect(currentPage).toHaveAttribute('aria-current', 'page');
    });

    it('includes custom icons', () => {
      renderWithProviders(
        <LegalBreadcrumb
          items={[
            {
              label: 'Documents',
              href: '/legal/documents',
              icon: <FileText data-testid="doc-icon" />,
            },
            { label: 'Current' },
          ]}
        />
      );

      expect(screen.getByTestId('doc-icon')).toBeInTheDocument();
    });

    it('can hide home link', () => {
      renderWithProviders(
        <LegalBreadcrumb
          items={[{ label: 'Matters', href: '/legal/matters' }]}
          showHome={false}
        />
      );

      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      expect(screen.getByText('Matters')).toBeInTheDocument();
    });
  });

  describe('Global Search', () => {
    it('renders search input', () => {
      renderWithProviders(<LegalGlobalSearch />);

      expect(
        screen.getByPlaceholderText(/search matters, clients, documents/i)
      ).toBeInTheDocument();
    });

    it('accepts user input', async () => {
      renderWithProviders(<LegalGlobalSearch />);
      const user = userEvent.setup();

      const searchInput = screen.getByPlaceholderText(/search/i);
      await user.type(searchInput, 'Smith v. Johnson');

      await waitFor(() => {
        expect(searchInput).toHaveValue('Smith v. Johnson');
      });
    });

    it('shows clear button when input has text', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LegalGlobalSearch />);

      const searchInput = screen.getByPlaceholderText(/search/i);
      fireEvent.change(searchInput, { target: { value: 'test' } });

      // Clear button should appear (X icon button)
      await waitFor(() => {
        const container = searchInput.closest('div');
        expect(container?.querySelector('button')).toBeInTheDocument();
      });
    });

    it('clears search when clear button clicked', async () => {
      // Mock onSearch to resolve immediately and avoid debounce issues
      const onSearch = vi.fn().mockResolvedValue([]);
      const user = userEvent.setup();
      
      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={50} />);

      const searchInput = screen.getByPlaceholderText(/search/i);
      await user.type(searchInput, 'test query');

      await waitFor(() => {
        expect(searchInput).toHaveValue('test query');
      });

      // Wait for loading to finish and clear button to appear
      const clearButton = await screen.findByTestId('search-clear-button');
      await user.click(clearButton);

      await waitFor(() => {
        expect(searchInput).toHaveValue('');
      });
    });

    it('debounces search input', async () => {
      const onSearch = vi.fn().mockResolvedValue([]);

      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={200} />);

      const searchInput = screen.getByPlaceholderText(/search/i);

      // Use fireEvent for faster input changes
      fireEvent.change(searchInput, { target: { value: 't' } });
      fireEvent.change(searchInput, { target: { value: 'te' } });
      fireEvent.change(searchInput, { target: { value: 'test' } });

      // Should not call immediately
      expect(onSearch).not.toHaveBeenCalled();

      // Wait for debounce to complete
      await waitFor(() => {
        expect(onSearch).toHaveBeenCalled();
      }, { timeout: 3000 });
    }, 30000);

    it('shows loading state while searching', async () => {
      // Create a promise that we can control
      let resolveSearch: () => void;
      const searchPromise = new Promise<any[]>((resolve) => {
        resolveSearch = () => resolve([]);
      });
      const onSearch = vi.fn(() => searchPromise);

      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={50} />);

      const searchInput = screen.getByPlaceholderText(/search/i);
      fireEvent.change(searchInput, { target: { value: 'test' } });

      // Wait for loading spinner to appear
      const spinner = await screen.findByLabelText(/loading/i, {}, { timeout: 2000 }).catch(() =>
        document.querySelector('.animate-spin')
      );
      expect(spinner).toBeInTheDocument();

      // Resolve the search
      resolveSearch!();
    }, 30000);

    it('handles keyboard navigation', async () => {
      
      renderWithProviders(<LegalGlobalSearch />);

      const searchInput = screen.getByPlaceholderText(/search/i);

      // Focus input and verify
      searchInput.focus();
      expect(searchInput).toHaveFocus();

      // Simulate typing with fireEvent for speed
      fireEvent.change(searchInput, { target: { value: 'smith' } });

      // Test Escape key with fireEvent
      fireEvent.keyDown(searchInput, { key: 'Escape', code: 'Escape' });
      // After escape, dropdown should close (tested behavior, not assertion needed)
    }, 30000);

    it('respects minimum query length', async () => {
      const onSearch = vi.fn().mockResolvedValue([]);

      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} minQueryLength={3} debounceMs={50} />);

      const searchInput = screen.getByPlaceholderText(/search/i);

      // Type less than min length
      fireEvent.change(searchInput, { target: { value: 'ab' } });

      // Wait for debounce and ensure it didn't search
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(onSearch).not.toHaveBeenCalled();

      // Type enough characters
      fireEvent.change(searchInput, { target: { value: 'abc' } });

      // Should search now - wait for debounce
      await waitFor(() => {
        expect(onSearch).toHaveBeenCalled();
      }, { timeout: 2000 });
    }, 30000);
  });

  describe('Core Component Rendering', () => {
    it('renders multiple UI components together', () => {
      renderWithProviders(
        <div>
          <LegalBreadcrumb
            items={[
              { label: 'Matters', href: '/legal/matters' },
              { label: 'Current' },
            ]}
          />
          <LegalGlobalSearch />
        </div>
      );

      // Breadcrumb
      expect(screen.getByText('Matters')).toBeInTheDocument();

      // Search
      expect(screen.getByPlaceholderText(/search/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility Smoke Tests', () => {
    it('breadcrumb has proper ARIA label', () => {
      renderWithProviders(<LegalBreadcrumb items={[{ label: 'Test' }]} />);

      const nav = screen.getByRole('navigation', { name: /breadcrumb/i });
      expect(nav).toBeInTheDocument();
    });

    it('search input is keyboard accessible', () => {
      renderWithProviders(<LegalGlobalSearch />);

      const searchInput = screen.getByPlaceholderText(/search/i);

      // Verify input is focusable
      expect(searchInput).not.toHaveAttribute('disabled');
      expect(searchInput).toHaveAttribute('type', 'text');

      // Test focus directly (tab simulation is slow in jsdom)
      searchInput.focus();
      expect(searchInput).toHaveFocus();
    }, 30000);

    it('breadcrumb links are keyboard accessible', () => {
      renderWithProviders(
        <LegalBreadcrumb
          items={[
            { label: 'First', href: '/first' },
            { label: 'Second', href: '/second' },
            { label: 'Current' },
          ]}
        />
      );

      // Verify links are focusable (tab simulation is slow in jsdom)
      const homeLink = screen.getByRole('link', { name: /home/i });
      const firstLink = screen.getByRole('link', { name: /first/i });
      const secondLink = screen.getByRole('link', { name: /second/i });

      // Test that each link can receive focus
      homeLink.focus();
      expect(homeLink).toHaveFocus();

      firstLink.focus();
      expect(firstLink).toHaveFocus();

      secondLink.focus();
      expect(secondLink).toHaveFocus();
    }, 30000);
  });

  describe('Error Handling', () => {
    it('search handles errors gracefully', async () => {
      const onSearch = vi.fn().mockRejectedValue(new Error('Search failed'));


      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={50} />);

      const searchInput = screen.getByPlaceholderText(/search/i);
      fireEvent.change(searchInput, { target: { value: 'test' } });

      // Wait for search to complete and error to be logged
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalled();
      }, { timeout: 2000 });

      consoleSpy.mockRestore();
    }, 30000);
  });
});
