/**
 * LegalBot.ai - Time Entry Timer Component
 * Timer widget for tracking billable time
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalButton } from '../ui/LegalButton';

// ============================================================================
// TYPES
// ============================================================================

export interface TimeEntryTimerProps {
  matterId?: string;
  onSave?: (seconds: number) => void;
  initialSeconds?: number;
  compact?: boolean;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const TimeEntryTimer: React.FC<TimeEntryTimerProps> = ({
  matterId,
  onSave,
  initialSeconds = 0,
  compact = false,
  className,
}) => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  const formatTime = (totalSeconds: number): string => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatHours = (totalSeconds: number): string => {
    return (totalSeconds / 3600).toFixed(2);
  };

  const handleStart = () => setIsRunning(true);
  const handlePause = () => setIsRunning(false);

  const handleStop = () => {
    setIsRunning(false);
    setSeconds(0);
  };

  const handleSave = () => {
    setIsRunning(false);
    onSave?.(seconds);
  };

  if (compact) {
    return (
      <div
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg bg-legal-surface-light border border-legal-primary/30',
          className
        )}
      >
        <span className="font-mono text-sm text-legal-text-primary min-w-[80px]">
          {formatTime(seconds)}
        </span>

        <div className="flex items-center gap-1">
          {!isRunning ? (
            <button
              onClick={handleStart}
              className="p-1.5 rounded hover:bg-legal-primary/20 transition-colors"
              title="Start timer"
            >
              <Play className="w-4 h-4 text-legal-status-active" />
            </button>
          ) : (
            <button
              onClick={handlePause}
              className="p-1.5 rounded hover:bg-legal-primary/20 transition-colors"
              title="Pause timer"
            >
              <Pause className="w-4 h-4 text-legal-status-pending" />
            </button>
          )}

          {seconds > 0 && (
            <>
              <button
                onClick={handleStop}
                className="p-1.5 rounded hover:bg-legal-primary/20 transition-colors"
                title="Stop timer"
              >
                <Square className="w-4 h-4 text-legal-status-urgent" />
              </button>

              <button
                onClick={handleSave}
                className="p-1.5 rounded hover:bg-legal-primary/20 transition-colors"
                title="Save time entry"
              >
                <Save className="w-4 h-4 text-legal-gold" />
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('legal-card p-6', className)}>
      <div className="flex flex-col items-center">
        <div className="text-6xl font-mono font-bold text-legal-text-primary mb-2">
          {formatTime(seconds)}
        </div>

        <div className="text-sm text-legal-text-secondary mb-6">
          {formatHours(seconds)} billable hours
        </div>

        <div className="flex items-center gap-3">
          {!isRunning ? (
            <LegalButton onClick={handleStart} variant="success" leftIcon={<Play className="w-4 h-4" />}>
              Start
            </LegalButton>
          ) : (
            <LegalButton onClick={handlePause} variant="premium" leftIcon={<Pause className="w-4 h-4" />}>
              Pause
            </LegalButton>
          )}

          {seconds > 0 && (
            <>
              <LegalButton onClick={handleStop} variant="danger" leftIcon={<Square className="w-4 h-4" />}>
                Stop
              </LegalButton>

              <LegalButton onClick={handleSave} variant="primary" leftIcon={<Save className="w-4 h-4" />}>
                Save Entry
              </LegalButton>
            </>
          )}
        </div>

        {matterId && (
          <div className="mt-4 text-xs text-legal-text-muted">
            Matter: {matterId}
          </div>
        )}
      </div>
    </div>
  );
};

TimeEntryTimer.displayName = 'TimeEntryTimer';
