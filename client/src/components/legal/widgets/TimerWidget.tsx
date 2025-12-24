/**
 * LegalBot.ai - Timer Widget Component
 * Floating timer for tracking billable time with matter selection
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Clock, Minimize2, Maximize2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalButton } from '../ui/LegalButton';
import { LegalSelect } from '../ui/LegalSelect';
import { LegalTextarea } from '../ui/LegalTextarea';
import { LegalCard } from '../ui/LegalCard';
import { formatHours } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

export interface TimerEntry {
  matterId: string;
  matterNumber: string;
  description: string;
  startTime: Date;
  elapsedSeconds: number;
}

export interface TimerWidgetProps {
  matters?: Array<{ matterId: string; matterNumber: string; title: string }>;
  onSaveEntry?: (entry: TimerEntry) => Promise<void>;
  defaultPosition?: { x: number; y: number };
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const TimerWidget: React.FC<TimerWidgetProps> = ({
  matters = [],
  onSaveEntry,
  defaultPosition = { x: 20, y: 20 },
  className,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedMatter, setSelectedMatter] = useState('');
  const [description, setDescription] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [position, setPosition] = useState(defaultPosition);
  const [isDragging, setIsDragging] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);

  const intervalRef = useRef<NodeJS.Timeout>();
  const dragRef = useRef({ startX: 0, startY: 0, startPosX: 0, startPosY: 0 });

  // Timer logic
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  const handleStart = () => {
    if (!isRunning) {
      setStartTime(new Date());
      setIsRunning(true);
    }
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleStop = () => {
    setIsRunning(false);
    setElapsedSeconds(0);
    setStartTime(null);
  };

  const handleSave = async () => {
    if (!selectedMatter || elapsedSeconds === 0 || !startTime || !onSaveEntry) return;

    const matter = matters.find(m => m.matterId === selectedMatter);
    if (!matter) return;

    const entry: TimerEntry = {
      matterId: selectedMatter,
      matterNumber: matter.matterNumber,
      description: description || 'Time entry',
      startTime,
      elapsedSeconds,
    };

    try {
      await onSaveEntry(entry);
      // Reset after save
      handleStop();
      setDescription('');
    } catch (error) {
      console.error('Failed to save time entry:', error);
    }
  };

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, input, select, textarea')) return;

    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPosX: position.x,
      startPosY: position.y,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const deltaX = e.clientX - dragRef.current.startX;
      const deltaY = e.clientY - dragRef.current.startY;

      setPosition({
        x: dragRef.current.startPosX + deltaX,
        y: dragRef.current.startPosY + deltaY,
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const hours = elapsedSeconds / 3600;

  if (isMinimized) {
    return (
      <div
        className={cn(
          'fixed z-[var(--legal-z-fixed)] cursor-move',
          'legal-card p-3 border-2',
          isRunning ? 'border-legal-status-active animate-pulse-glow' : 'border-legal-primary',
          className
        )}
        style={{ left: position.x, top: position.y }}
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-3">
          <Clock className={cn('w-5 h-5', isRunning ? 'text-legal-status-active' : 'text-legal-text-muted')} />
          <span className="text-legal-text-primary font-mono text-lg font-bold">{formatTime(elapsedSeconds)}</span>

          {isRunning ? (
            <LegalButton variant="ghost" size="icon" onClick={handlePause}>
              <Pause className="w-4 h-4" />
            </LegalButton>
          ) : (
            <LegalButton variant="ghost" size="icon" onClick={handleStart} disabled={!selectedMatter}>
              <Play className="w-4 h-4" />
            </LegalButton>
          )}

          <LegalButton variant="ghost" size="icon" onClick={() => setIsMinimized(false)}>
            <Maximize2 className="w-4 h-4" />
          </LegalButton>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'fixed z-[var(--legal-z-fixed)] cursor-move',
        'legal-card p-4 w-96 border-2',
        isRunning ? 'border-legal-status-active animate-pulse-glow' : 'border-legal-primary',
        className
      )}
      style={{ left: position.x, top: position.y }}
      onMouseDown={handleMouseDown}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className={cn('w-5 h-5', isRunning ? 'text-legal-status-active' : 'text-legal-text-muted')} />
          <h3 className="text-legal-text-primary font-semibold">Time Tracker</h3>
        </div>

        <LegalButton variant="ghost" size="icon" onClick={() => setIsMinimized(true)}>
          <Minimize2 className="w-4 h-4" />
        </LegalButton>
      </div>

      {/* Timer Display */}
      <div className="text-center mb-4">
        <div className="text-4xl font-mono font-bold text-legal-text-primary mb-2">{formatTime(elapsedSeconds)}</div>
        <div className="text-legal-text-muted text-sm">
          {hours > 0 ? `${formatHours(hours)} hours` : 'No time logged'}
        </div>
      </div>

      {/* Matter Selection */}
      <div className="mb-4">
        <label className="legal-label">Matter</label>
        <LegalSelect
          value={selectedMatter}
          onChange={e => setSelectedMatter(e.target.value)}
          options={[
            { value: '', label: 'Select a matter...' },
            ...matters.map(m => ({
              value: m.matterId,
              label: `${m.matterNumber} - ${m.title}`,
            })),
          ]}
          disabled={isRunning}
        />
      </div>

      {/* Description */}
      <div className="mb-4">
        <label className="legal-label">Description</label>
        <LegalTextarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="What are you working on?"
          rows={3}
        />
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        {!isRunning ? (
          <LegalButton variant="success" onClick={handleStart} disabled={!selectedMatter} fullWidth>
            <Play className="w-4 h-4" />
            Start Timer
          </LegalButton>
        ) : (
          <LegalButton variant="secondary" onClick={handlePause} fullWidth>
            <Pause className="w-4 h-4" />
            Pause
          </LegalButton>
        )}

        {elapsedSeconds > 0 && (
          <>
            <LegalButton variant="danger" size="icon" onClick={handleStop}>
              <Square className="w-4 h-4" />
            </LegalButton>

            <LegalButton variant="primary" size="icon" onClick={handleSave} disabled={isRunning || !selectedMatter}>
              <Save className="w-4 h-4" />
            </LegalButton>
          </>
        )}
      </div>
    </div>
  );
};
