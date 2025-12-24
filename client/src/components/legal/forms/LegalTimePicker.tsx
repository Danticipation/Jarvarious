/**
 * LegalBot.ai - Time Picker Component
 * Time selection with hour/minute inputs
 */

import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { LegalInput } from '../ui/LegalInput';
import { LegalSelect } from '../ui/LegalSelect';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalTimePickerProps {
  value?: string; // Format: "HH:MM" or "HH:MM AM/PM"
  onChange?: (time: string) => void;
  use24Hour?: boolean;
  disabled?: boolean;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalTimePicker: React.FC<LegalTimePickerProps> = ({
  value = '',
  onChange,
  use24Hour = false,
  disabled = false,
  className,
}) => {
  const [hour, setHour] = useState('12');
  const [minute, setMinute] = useState('00');
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  // Parse initial value
  useEffect(() => {
    if (value) {
      const parts = value.split(':');
      if (parts.length === 2) {
        let h = parseInt(parts[0]);
        const m = parts[1].substring(0, 2);

        if (!use24Hour) {
          const isPM = value.includes('PM');
          setPeriod(isPM ? 'PM' : 'AM');
          if (h > 12) h -= 12;
          if (h === 0) h = 12;
        }

        setHour(h.toString().padStart(2, '0'));
        setMinute(m);
      }
    }
  }, [value, use24Hour]);

  // Update parent when time changes
  useEffect(() => {
    if (!use24Hour) {
      let h = parseInt(hour);
      if (period === 'PM' && h !== 12) h += 12;
      if (period === 'AM' && h === 12) h = 0;
      onChange?.(`${h.toString().padStart(2, '0')}:${minute} ${period}`);
    } else {
      onChange?.(`${hour}:${minute}`);
    }
  }, [hour, minute, period, use24Hour, onChange]);

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '');
    const maxHour = use24Hour ? 23 : 12;
    const minHour = use24Hour ? 0 : 1;

    let num = parseInt(val) || 0;
    if (num > maxHour) num = maxHour;
    if (num < minHour && val.length > 0) num = minHour;

    setHour(num.toString().padStart(2, '0'));
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '');
    let num = parseInt(val) || 0;
    if (num > 59) num = 59;

    setMinute(num.toString().padStart(2, '0'));
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Clock className="w-4 h-4 text-legal-text-muted" />

      <LegalInput
        type="text"
        value={hour}
        onChange={handleHourChange}
        placeholder="HH"
        maxLength={2}
        disabled={disabled}
        className="w-16 text-center"
      />

      <span className="text-legal-text-primary">:</span>

      <LegalInput
        type="text"
        value={minute}
        onChange={handleMinuteChange}
        placeholder="MM"
        maxLength={2}
        disabled={disabled}
        className="w-16 text-center"
      />

      {!use24Hour && (
        <LegalSelect
          value={period}
          onChange={e => setPeriod(e.target.value as 'AM' | 'PM')}
          disabled={disabled}
          options={[
            { value: 'AM', label: 'AM' },
            { value: 'PM', label: 'PM' },
          ]}
          className="w-20"
        />
      )}
    </div>
  );
};
