/**
 * LegalButton Component Tests
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, userEvent } from '@/test/test-utils';
import { LegalButton } from './LegalButton';
import { Search } from 'lucide-react';

describe('LegalButton', () => {
  describe('Rendering', () => {
    it('renders with text', () => {
      render(<LegalButton>Click me</LegalButton>);
      expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
    });

    it('renders with left icon', () => {
      render(
        <LegalButton leftIcon={<Search data-testid="search-icon" />}>
          Search
        </LegalButton>
      );
      expect(screen.getByTestId('search-icon')).toBeInTheDocument();
      expect(screen.getByText('Search')).toBeInTheDocument();
    });

    it('renders with right icon', () => {
      render(
        <LegalButton rightIcon={<Search data-testid="search-icon" />}>
          Search
        </LegalButton>
      );
      expect(screen.getByTestId('search-icon')).toBeInTheDocument();
    });

    it('renders icon-only button with aria-label', () => {
      render(
        <LegalButton
          leftIcon={<Search data-testid="search-icon" />}
          aria-label="Search"
        />
      );
      expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
    });
  });

  describe('Variants', () => {
    it('renders primary variant', () => {
      render(<LegalButton variant="primary">Primary</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-[var(--lf-primary)]');
    });

    it('renders secondary variant', () => {
      render(<LegalButton variant="secondary">Secondary</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-[var(--lf-primary)]/10');
    });

    it('renders danger variant', () => {
      render(<LegalButton variant="danger">Delete</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-[var(--lf-danger)]');
    });

    it('renders ghost variant', () => {
      render(<LegalButton variant="ghost">Ghost</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-transparent');
    });
  });

  describe('Sizes', () => {
    it('renders small size', () => {
      render(<LegalButton size="sm">Small</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-8', 'px-3', 'text-xs');
    });

    it('renders medium size (default)', () => {
      render(<LegalButton>Medium</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-10', 'px-4', 'text-sm');
    });

    it('renders large size', () => {
      render(<LegalButton size="lg">Large</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('h-12', 'px-6', 'text-base');
    });
  });

  describe('States', () => {
    it('handles disabled state', () => {
      render(<LegalButton disabled>Disabled</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('handles loading state', () => {
      render(<LegalButton loading>Loading</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('shows loading spinner when loading', () => {
      const { container } = render(<LegalButton loading>Loading</LegalButton>);
      const spinner = container.querySelector('.animate-spin');
      expect(spinner).toBeInTheDocument();
    });

    it('hides icons when loading', () => {
      render(
        <LegalButton loading leftIcon={<Search data-testid="search-icon" />}>
          Loading
        </LegalButton>
      );
      expect(screen.queryByTestId('search-icon')).not.toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('calls onClick when clicked', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();

      render(<LegalButton onClick={handleClick}>Click me</LegalButton>);

      await user.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('does not call onClick when disabled', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();

      render(
        <LegalButton onClick={handleClick} disabled>
          Click me
        </LegalButton>
      );

      await user.click(screen.getByRole('button'));
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('does not call onClick when loading', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();

      render(
        <LegalButton onClick={handleClick} loading>
          Click me
        </LegalButton>
      );

      await user.click(screen.getByRole('button'));
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('warns when icon-only button lacks aria-label', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(<LegalButton leftIcon={<Search />} />);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('Icon-only buttons should have an aria-label')
      );

      consoleSpy.mockRestore();
    });

    it('does not warn when icon-only button has aria-label', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      render(<LegalButton leftIcon={<Search />} aria-label="Search" />);

      expect(consoleSpy).not.toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('has proper ARIA attributes', () => {
      render(
        <LegalButton aria-label="Custom action" aria-describedby="description">
          Action
        </LegalButton>
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Custom action');
      expect(button).toHaveAttribute('aria-describedby', 'description');
    });
  });

  describe('Full Width', () => {
    it('renders full width when specified', () => {
      render(<LegalButton fullWidth>Full Width</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('w-full');
    });

    it('renders auto width by default', () => {
      render(<LegalButton>Auto Width</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('w-auto');
    });
  });

  describe('Custom Props', () => {
    it('forwards additional props', () => {
      render(<LegalButton data-testid="custom-button">Custom</LegalButton>);
      expect(screen.getByTestId('custom-button')).toBeInTheDocument();
    });

    it('applies custom className', () => {
      render(<LegalButton className="custom-class">Custom</LegalButton>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('custom-class');
    });

    it('supports ref forwarding', () => {
      const ref = React.createRef<HTMLButtonElement>();
      render(<LegalButton ref={ref}>Button</LegalButton>);
      expect(ref.current).toBeInstanceOf(HTMLButtonElement);
    });
  });
});
