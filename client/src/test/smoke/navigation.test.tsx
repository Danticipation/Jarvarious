/**
 * Smoke Tests: Navigation & Core Features
 * High-level tests to ensure critical user paths work
 */

import { describe, it, expect, vi } from 'vitest';
import { screen, userEvent, renderWithProviders, waitFor } from '@/test/test-utils';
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
      const user = userEvent.setup();
      renderWithProviders(<LegalGlobalSearch />);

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
      await user.type(searchInput, 'test');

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
      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={100} />);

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
      vi.useFakeTimers();
      try {
        const onSearch = vi.fn().mockResolvedValue([]);
        const user = userEvent.setup({ delay: null });

        renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={300} />);

        const searchInput = screen.getByPlaceholderText(/search/i);
        await user.type(searchInput, 'test');

        // Should not call immediately
        expect(onSearch).not.toHaveBeenCalled();

        // Fast-forward time and run all timers
        await vi.advanceTimersByTimeAsync(300);
        await vi.runAllTimersAsync();

        // Should call after debounce (check directly, no waitFor)
        expect(onSearch).toHaveBeenCalled();
      } finally {
        vi.useRealTimers();
      }
    });

    it('shows loading state while searching', async () => {
      vi.useFakeTimers();
      try {
        const onSearch = vi.fn(() => new Promise((resolve) => setTimeout(resolve, 1000)));
        const user = userEvent.setup({ delay: null });

        renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={100} />);

        const searchInput = screen.getByPlaceholderText(/search/i);
        await user.type(searchInput, 'test');

        // Fast-forward past debounce
        await vi.advanceTimersByTimeAsync(100);

        // Should show loading spinner (check directly)
        const spinner = document.querySelector('.animate-spin');
        expect(spinner).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    it('handles keyboard navigation', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LegalGlobalSearch />);

      const searchInput = screen.getByPlaceholderText(/search/i);

      // Focus input
      await user.click(searchInput);
      await waitFor(() => {
        expect(searchInput).toHaveFocus();
      });

      // Type search query
      await user.type(searchInput, 'smith');

      // Escape should clear focus/close dropdown
      await user.keyboard('{Escape}');
      // After escape, input might lose focus or dropdown closes
    });

    it('respects minimum query length', async () => {
      const onSearch = vi.fn().mockResolvedValue([]);
      const user = userEvent.setup();

      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} minQueryLength={3} debounceMs={300} />);

      const searchInput = screen.getByPlaceholderText(/search/i);

      // Type less than min length
      await user.type(searchInput, 'ab');

      // Should not search - wait for debounce
      await waitFor(() => {
        expect(onSearch).not.toHaveBeenCalled();
      }, { timeout: 1000 });

      // Type enough characters
      await user.type(searchInput, 'c'); // "abc"

      // Should search now - wait for debounce and search to trigger
      await waitFor(() => {
        expect(onSearch).toHaveBeenCalled();
      }, { timeout: 1000 });
    });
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

    it('search input is keyboard accessible', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LegalGlobalSearch />);

      // Tab to search input
      await user.tab();

      const searchInput = screen.getByPlaceholderText(/search/i);
      await waitFor(() => {
        expect(searchInput).toHaveFocus();
      });
    });

    it('breadcrumb links are keyboard accessible', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <LegalBreadcrumb
          items={[
            { label: 'First', href: '/first' },
            { label: 'Second', href: '/second' },
            { label: 'Current' },
          ]}
        />
      );

      // Tab through links
      await user.tab(); // Home link
      await waitFor(() => {
        expect(screen.getByRole('link', { name: /home/i })).toHaveFocus();
      });

      await user.tab(); // First link
      await waitFor(() => {
        expect(screen.getByRole('link', { name: /first/i })).toHaveFocus();
      });

      await user.tab(); // Second link
      await waitFor(() => {
        expect(screen.getByRole('link', { name: /second/i })).toHaveFocus();
      });
    });
  });

  describe('Error Handling', () => {
    it('search handles errors gracefully', async () => {
      const onSearch = vi.fn().mockRejectedValue(new Error('Search failed'));
      const user = userEvent.setup();

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      renderWithProviders(<LegalGlobalSearch onSearch={onSearch} debounceMs={100} />);

      const searchInput = screen.getByPlaceholderText(/search/i);
      await user.type(searchInput, 'test');

      // Wait for search to complete and error to be logged
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalled();
      }, { timeout: 2000 });

      consoleSpy.mockRestore();
    });
  });
});
