/**
 * LegalBot.ai - Date Picker Component
 * Enhanced date picker with legal-specific styling
 */

import React, { useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { LegalButton } from '../ui/LegalButton';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalDatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalDatePicker: React.FC<LegalDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date',
  disabled = false,
  minDate,
  maxDate,
  className,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <LegalButton
          variant={value ? 'secondary' : 'ghost'}
          size="md"
          className={cn('w-full justify-start text-left font-normal', !value && 'text-legal-text-muted', className)}
          disabled={disabled}
        >
          <CalendarIcon className="w-4 h-4" />
          {value ? format(value, 'PPP') : placeholder}
        </LegalButton>
      </PopoverTrigger>
      <PopoverContent className="legal-card p-0 w-auto border-2 border-legal-primary" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={date => {
            onChange?.(date);
            setOpen(false);
          }}
          disabled={date => {
            if (minDate && date < minDate) return true;
            if (maxDate && date > maxDate) return true;
            return false;
          }}
          initialFocus
          className="bg-transparent"
        />
      </PopoverContent>
    </Popover>
  );
};
