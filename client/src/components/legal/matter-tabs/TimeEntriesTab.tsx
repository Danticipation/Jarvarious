/**
 * LegalFlow - Matter Time Entries Tab
 * Time tracking with running timer, manual entry, and time log
 */

import React, { useState, useEffect, useRef } from 'react';
import { Clock, Play, Pause, Plus, Edit, Trash2, Calendar } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalTable } from '../ui/LegalTable';
import { LegalInput } from '../ui/LegalInput';
import { LegalTextarea } from '../ui/LegalTextarea';
import { LegalSelect } from '../ui/LegalSelect';
import { LegalModal } from '../ui/LegalModal';
import { formatCurrency, formatDateTime } from '@/lib/legalTheme';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '../ui/LegalToast';
import { legalApi } from '@/services/legalApi';

// ============================================================================
// TYPES
// ============================================================================

interface TimeEntry {
  id: string;
  date: string;
  attorney: string;
  taskCode: string;
  description: string;
  hours: number;
  rate: number;
  amount: number;
  billable: boolean;
  billed: boolean;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockTimeEntries: TimeEntry[] = [
  {
    id: '1',
    date: '2024-12-20T09:00:00Z',
    attorney: 'Sarah Johnson',
    taskCode: 'L110 - Legal Research',
    description: 'Research case law on negligence standards for auto accidents in California',
    hours: 2.5,
    rate: 350,
    amount: 875,
    billable: true,
    billed: false,
  },
  {
    id: '2',
    date: '2024-12-21T14:30:00Z',
    attorney: 'Sarah Johnson',
    taskCode: 'L310 - Draft Pleadings',
    description: 'Draft initial complaint for filing with Superior Court',
    hours: 3.0,
    rate: 350,
    amount: 1050,
    billable: true,
    billed: false,
  },
  {
    id: '3',
    date: '2024-12-22T10:00:00Z',
    attorney: 'Michael Chen',
    taskCode: 'L210 - Client Communication',
    description: 'Phone conference with client regarding case strategy and settlement options',
    hours: 1.0,
    rate: 300,
    amount: 300,
    billable: true,
    billed: false,
  },
  {
    id: '4',
    date: '2024-12-23T11:15:00Z',
    attorney: 'Sarah Johnson',
    taskCode: 'L120 - Document Review',
    description: 'Review medical records and police report',
    hours: 1.5,
    rate: 350,
    amount: 525,
    billable: true,
    billed: false,
  },
];

const taskCodes = [
  'L110 - Legal Research',
  'L120 - Document Review',
  'L210 - Client Communication',
  'L220 - Opposing Counsel Communication',
  'L310 - Draft Pleadings',
  'L320 - Draft Motions',
  'L410 - Court Appearance',
  'L510 - Deposition',
  'L610 - Settlement Negotiation',
];

// ============================================================================
// COMPONENT
// ============================================================================

export const TimeEntriesTab: React.FC = () => {
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToastActions();

  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerDescription, setTimerDescription] = useState('');
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [showTimerSave, setShowTimerSave] = useState(false);
  const [timerSaveData, setTimerSaveData] = useState<{ hours: number; description: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form refs for timer save dialog
  const timerTaskCodeRef = useRef<HTMLSelectElement>(null);
  const timerAttorneyRef = useRef<HTMLInputElement>(null);
  const timerRateRef = useRef<HTMLInputElement>(null);
  const timerBillableRef = useRef<HTMLInputElement>(null);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const formatTimer = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartTimer = () => {
    setIsTimerRunning(true);
  };

  const handlePauseTimer = () => {
    setIsTimerRunning(false);
  };

  const handleStopTimer = () => {
    setIsTimerRunning(false);
    const hours = parseFloat((timerSeconds / 3600).toFixed(2));
    setTimerSaveData({
      hours,
      description: timerDescription,
    });
    setShowTimerSave(true);
  };

  const handleSaveTimerEntry = async () => {
    if (
      !timerSaveData ||
      !timerTaskCodeRef.current ||
      !timerAttorneyRef.current ||
      !timerRateRef.current ||
      !timerBillableRef.current
    ) {
      showError('Error', 'Form data not available');
      return;
    }

    const attorney = timerAttorneyRef.current.value.trim();
    const taskCode = timerTaskCodeRef.current.value;
    const rate = parseFloat(timerRateRef.current.value);
    const isBillable = timerBillableRef.current.checked;

    // Validation
    if (!attorney) {
      showError('Validation Error', 'Attorney is required');
      return;
    }
    if (!taskCode) {
      showError('Validation Error', 'Task code is required');
      return;
    }
    if (isNaN(rate) || rate < 0) {
      showError('Validation Error', 'Valid hourly rate is required');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await legalApi.createTimeEntry(dataMode, {
        date: new Date().toISOString(),
        attorney,
        taskCode,
        description: timerSaveData.description,
        hours: timerSaveData.hours,
        rate,
        billable: isBillable,
      });

      if (response.success) {
        showSuccess(
          'Time Entry Saved',
          `${timerSaveData.hours.toFixed(2)} hours logged successfully`
        );
        setShowTimerSave(false);
        setTimerSaveData(null);
        setTimerSeconds(0);
        setTimerDescription('');
      } else {
        showError('Error', response.error || 'Failed to save time entry');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to save time entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate totals
  const totalHours = mockTimeEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const totalAmount = mockTimeEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const billableHours = mockTimeEntries.filter((e) => e.billable).reduce((sum, entry) => sum + entry.hours, 0);
  const unbilledAmount = mockTimeEntries.filter((e) => !e.billed).reduce((sum, entry) => sum + entry.amount, 0);

  const columns = [
    {
      key: 'date',
      header: 'Date',
      render: (entry: TimeEntry) => (
        <span className="text-sm text-legal-text-primary">{new Date(entry.date).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'attorney',
      header: 'Attorney',
      render: (entry: TimeEntry) => <span className="text-sm text-legal-text-primary">{entry.attorney}</span>,
    },
    {
      key: 'taskCode',
      header: 'Task',
      render: (entry: TimeEntry) => <span className="text-sm text-legal-text-secondary">{entry.taskCode}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (entry: TimeEntry) => (
        <span className="text-sm text-legal-text-primary line-clamp-2">{entry.description}</span>
      ),
    },
    {
      key: 'hours',
      header: 'Hours',
      render: (entry: TimeEntry) => (
        <span className="text-sm font-mono text-legal-text-primary">{entry.hours.toFixed(2)}</span>
      ),
    },
    {
      key: 'rate',
      header: 'Rate',
      render: (entry: TimeEntry) => (
        <span className="text-sm text-legal-text-secondary">{formatCurrency(entry.rate)}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (entry: TimeEntry) => (
        <span className="text-sm font-semibold text-legal-gold">{formatCurrency(entry.amount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (entry: TimeEntry) => (
        <div className="flex gap-1">
          {entry.billable && (
            <LegalBadge variant="success" size="sm">
              Billable
            </LegalBadge>
          )}
          {entry.billed && (
            <LegalBadge variant="primary" size="sm">
              Billed
            </LegalBadge>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (entry: TimeEntry) => (
        <div className="flex items-center gap-2">
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="Edit entry"
          >
            <Edit className="w-4 h-4 text-legal-primary" />
          </button>
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="Delete entry"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Timer Widget */}
      <LegalCard variant="premium">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-legal-primary/20 rounded-lg">
                <Clock className="w-6 h-6 text-legal-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-legal-text-primary">Active Timer</h3>
                <p className="text-sm text-legal-text-muted">Track time for this matter</p>
              </div>
            </div>
            <div className="text-4xl font-mono font-bold text-legal-primary">{formatTimer(timerSeconds)}</div>
          </div>

          <LegalInput
            placeholder="What are you working on?"
            value={timerDescription}
            onChange={(e) => setTimerDescription(e.target.value)}
            className="mb-4"
          />

          <div className="flex items-center gap-3">
            {!isTimerRunning ? (
              <LegalButton
                variant="primary"
                leftIcon={<Play className="w-4 h-4" />}
                onClick={handleStartTimer}
                disabled={!timerDescription.trim()}
              >
                Start Timer
              </LegalButton>
            ) : (
              <>
                <LegalButton variant="secondary" leftIcon={<Pause className="w-4 h-4" />} onClick={handlePauseTimer}>
                  Pause
                </LegalButton>
                <LegalButton variant="danger" onClick={handleStopTimer}>
                  Stop & Save
                </LegalButton>
              </>
            )}
            <LegalButton variant="ghost" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setShowManualEntry(true)}>
              Manual Entry
            </LegalButton>
          </div>
        </div>
      </LegalCard>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <LegalCard padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-1">Total Hours</p>
            <p className="text-3xl font-bold text-legal-text-primary">{totalHours.toFixed(1)}</p>
          </div>
        </LegalCard>

        <LegalCard padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-1">Billable Hours</p>
            <p className="text-3xl font-bold text-legal-primary">{billableHours.toFixed(1)}</p>
          </div>
        </LegalCard>

        <LegalCard padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-1">Total Value</p>
            <p className="text-3xl font-bold text-legal-gold">{formatCurrency(totalAmount)}</p>
          </div>
        </LegalCard>

        <LegalCard padding="md">
          <div className="text-center">
            <p className="text-sm text-legal-text-muted mb-1">Unbilled</p>
            <p className="text-3xl font-bold text-amber-500">{formatCurrency(unbilledAmount)}</p>
          </div>
        </LegalCard>
      </div>

      {/* Time Entries Table */}
      <LegalCard padding="none">
        <div className="p-4 border-b border-legal-border flex items-center justify-between">
          <h3 className="text-lg font-semibold text-legal-text-primary">Time Entries</h3>
          <div className="flex items-center gap-3">
            <LegalSelect defaultValue="all">
              <option value="all">All Entries</option>
              <option value="billable">Billable Only</option>
              <option value="unbilled">Unbilled Only</option>
              <option value="billed">Billed Only</option>
            </LegalSelect>
          </div>
        </div>
        <LegalTable columns={columns} data={mockTimeEntries} />
      </LegalCard>

      {/* Manual Entry Modal */}
      <LegalModal
        isOpen={showManualEntry}
        onClose={() => setShowManualEntry(false)}
        title="Add Time Entry"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Date</label>
              <LegalInput type="date" defaultValue={new Date().toISOString().split('T')[0]} />
            </div>
            <div>
              <label className="legal-label">Hours</label>
              <LegalInput type="number" step="0.25" min="0" placeholder="0.00" />
            </div>
          </div>

          <div>
            <label className="legal-label">Task Code</label>
            <LegalSelect>
              {taskCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </LegalSelect>
          </div>

          <div>
            <label className="legal-label">Description</label>
            <LegalTextarea rows={4} placeholder="Describe the work performed..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Hourly Rate</label>
              <LegalInput type="number" defaultValue="350" />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input type="checkbox" id="billable" defaultChecked className="rounded" />
              <label htmlFor="billable" className="text-sm text-legal-text-primary">
                Billable
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton variant="ghost" onClick={() => setShowManualEntry(false)}>
              Cancel
            </LegalButton>
            <LegalButton variant="primary">Save Entry</LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Timer Save Dialog */}
      {timerSaveData && (
        <LegalModal
          isOpen={showTimerSave}
          onClose={() => {
            setShowTimerSave(false);
            setTimerSaveData(null);
            setTimerSeconds(0);
            setTimerDescription('');
          }}
          title="Save Time Entry"
          size="lg"
        >
          <div className="space-y-4">
            <div className="p-4 bg-legal-surface-elevated rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-legal-text-muted">Time Tracked:</span>
                <span className="text-2xl font-mono font-bold text-legal-primary">
                  {timerSaveData.hours.toFixed(2)} hrs
                </span>
              </div>
              <p className="text-sm text-legal-text-secondary">{timerSaveData.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="legal-label">Attorney</label>
                <LegalInput
                  ref={timerAttorneyRef}
                  placeholder="Attorney name"
                  defaultValue="Current User"
                />
              </div>
              <div>
                <label className="legal-label">Hourly Rate</label>
                <LegalInput
                  ref={timerRateRef}
                  type="number"
                  step="0.01"
                  defaultValue="350"
                  placeholder="350.00"
                />
              </div>
            </div>

            <div>
              <label className="legal-label">Task Code</label>
              <LegalSelect ref={timerTaskCodeRef} defaultValue={taskCodes[0]}>
                {taskCodes.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </LegalSelect>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={timerBillableRef}
                type="checkbox"
                id="timer-billable"
                defaultChecked
                className="rounded"
              />
              <label htmlFor="timer-billable" className="text-sm text-legal-text-primary">
                Billable Time
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-legal-border">
              <LegalButton
                variant="ghost"
                onClick={() => {
                  setShowTimerSave(false);
                  setTimerSaveData(null);
                  setTimerSeconds(0);
                  setTimerDescription('');
                }}
                disabled={isSubmitting}
              >
                Cancel
              </LegalButton>
              <LegalButton variant="primary" onClick={handleSaveTimerEntry} disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Entry'}
              </LegalButton>
            </div>
          </div>
        </LegalModal>
      )}
    </div>
  );
};
