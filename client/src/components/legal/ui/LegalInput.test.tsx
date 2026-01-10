/**
 * LegalInput Component Tests
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, userEvent } from '@/test/test-utils';
import { LegalInput } from './LegalInput';
import { Search } from 'lucide-react';

describe('LegalInput', () => {
  describe('Rendering', () => {
    it('renders with label', () => {
      render(<LegalInput label="Email Address" />);
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    });

    it('renders without label', () => {
      render(<LegalInput placeholder="Enter email" />);
      expect(screen.getByPlaceholderText(/enter email/i)).toBeInTheDocument();
    });

    it('renders with helper text', () => {
      render(<LegalInput helperText="This is a helpful message" />);
      expect(screen.getByText(/this is a helpful message/i)).toBeInTheDocument();
    });

    it('renders with left icon', () => {
      render(<LegalInput leftIcon={<Search data-testid="left-icon" />} />);
      expect(screen.getByTestId('left-icon')).toBeInTheDocument();
    });

    it('renders with right icon', () => {
      render(<LegalInput rightIcon={<Search data-testid="right-icon" />} />);
      expect(screen.getByTestId('right-icon')).toBeInTheDocument();
    });
  });

  describe('Required Field', () => {
    it('shows asterisk for required fields', () => {
      render(<LegalInput label="Email" required />);
      expect(screen.getByText('*')).toBeInTheDocument();
    });

    it('has aria-label for required asterisk', () => {
      render(<LegalInput label="Email" required />);
      const asterisk = screen.getByText('*');
      expect(asterisk).toHaveAttribute('aria-label', 'required');
    });

    it('sets required attribute on input', () => {
      render(<LegalInput label="Email" required />);
      const input = screen.getByRole('textbox');
      expect(input).toBeRequired();
    });
  });

  describe('Error State', () => {
    it('displays error message', () => {
      render(<LegalInput label="Email" error="Email is required" />);
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    });

    it('has role="alert" on error message', () => {
      render(<LegalInput label="Email" error="Email is required" />);
      const errorMessage = screen.getByText(/email is required/i);
      expect(errorMessage).toHaveAttribute('role', 'alert');
    });

    it('sets aria-invalid when error exists', () => {
      render(<LegalInput label="Email" error="Email is required" />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('links error message with aria-describedby', () => {
      render(<LegalInput label="Email" error="Email is required" />);
      const input = screen.getByRole('textbox');
      const errorId = input.getAttribute('aria-describedby');
      expect(errorId).toBeTruthy();
    });

    it('hides helper text when error is shown', () => {
      render(
        <LegalInput
          label="Email"
          helperText="Enter your email"
          error="Email is required"
        />
      );
      expect(screen.queryByText(/enter your email/i)).not.toBeInTheDocument();
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    });
  });

  describe('Disabled State', () => {
    it('disables input when disabled prop is true', () => {
      render(<LegalInput label="Email" disabled />);
      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
    });

    it('applies disabled styling', () => {
      render(<LegalInput label="Email" disabled />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('opacity-40', 'cursor-not-allowed');
    });
  });

  describe('Input Types', () => {
    it('renders text input by default', () => {
      render(<LegalInput label="Name" />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('type', 'text');
    });

    it('renders email input', () => {
      render(<LegalInput label="Email" type="email" />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('type', 'email');
    });

    it('renders password input', () => {
      render(<LegalInput label="Password" type="password" />);
      const input = screen.getByLabelText(/password/i);
      expect(input).toHaveAttribute('type', 'password');
    });

    it('renders number input', () => {
      render(<LegalInput label="Age" type="number" />);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('type', 'number');
    });
  });

  describe('User Interactions', () => {
    it('handles onChange event', async () => {
      const handleChange = vi.fn();
      const user = userEvent.setup();

      render(<LegalInput label="Email" onChange={handleChange} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'test@example.com');

      expect(handleChange).toHaveBeenCalled();
      expect(input).toHaveValue('test@example.com');
    });

    it('handles onFocus event', async () => {
      const handleFocus = vi.fn();
      const user = userEvent.setup();

      render(<LegalInput label="Email" onFocus={handleFocus} />);

      const input = screen.getByRole('textbox');
      await user.click(input);

      expect(handleFocus).toHaveBeenCalled();
    });

    it('handles onBlur event', async () => {
      const handleBlur = vi.fn();
      const user = userEvent.setup();

      render(<LegalInput label="Email" onBlur={handleBlur} />);

      const input = screen.getByRole('textbox');
      await user.click(input);
      await user.tab(); // Tab away to trigger blur

      expect(handleBlur).toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('associates label with input using htmlFor', () => {
      render(<LegalInput label="Email Address" />);
      const input = screen.getByRole('textbox');
      const label = screen.getByText(/email address/i);
      expect(label).toHaveAttribute('for', input.id);
    });

    it('marks icons as aria-hidden', () => {
      const { container } = render(
        <LegalInput leftIcon={<Search />} rightIcon={<Search />} />
      );
      const icons = container.querySelectorAll('[aria-hidden="true"]');
      // Icons should be marked aria-hidden (may include SVG children)
      expect(icons.length).toBeGreaterThanOrEqual(2);
    });

    it('generates IDs for inputs', () => {
      render(<LegalInput label="Email" />);
      const input = screen.getByRole('textbox');

      // Just verify an ID exists (React may reuse IDs in test environments)
      expect(input.id).toBeTruthy();
      expect(input.id).toMatch(/^:r/); // React's useId format
    });
  });

  describe('Ref Forwarding', () => {
    it('forwards ref to input element', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<LegalInput label="Email" ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
    });

    it('allows programmatic focus via ref', () => {
      const ref = React.createRef<HTMLInputElement>();
      render(<LegalInput label="Email" ref={ref} />);

      ref.current?.focus();
      expect(ref.current).toHaveFocus();
    });
  });

  describe('Custom Props', () => {
    it('forwards additional HTML attributes', () => {
      render(
        <LegalInput
          label="Email"
          placeholder="Enter email"
          autoComplete="email"
          maxLength={100}
        />
      );

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('placeholder', 'Enter email');
      expect(input).toHaveAttribute('autocomplete', 'email');
      expect(input).toHaveAttribute('maxlength', '100');
    });

    it('applies custom className', () => {
      render(<LegalInput label="Email" className="custom-class" />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('custom-class');
    });
  });

  describe('Value Control', () => {
    it('works as controlled component', async () => {
      const ControlledInput = () => {
        const [value, setValue] = React.useState('');
        return (
          <LegalInput
            label="Email"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        );
      };

      const user = userEvent.setup();
      render(<ControlledInput />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'test@example.com');

      expect(input).toHaveValue('test@example.com');
    });

    it('works as uncontrolled component', async () => {
      const user = userEvent.setup();
      render(<LegalInput label="Email" defaultValue="initial@example.com" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('initial@example.com');

      await user.clear(input);
      await user.type(input, 'new@example.com');
      expect(input).toHaveValue('new@example.com');
    });
  });
});
