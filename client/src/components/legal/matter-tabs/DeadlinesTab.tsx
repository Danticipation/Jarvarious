/**
 * LegalFlow - Matter Deadlines Tab
 * Deadline tracking, court rules calculation, and reminder management
 */

import React, { useState } from 'react';
import { Calendar, Plus, Bell, AlertTriangle, Check, Clock, Trash2, Edit } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalTable } from '../ui/LegalTable';
import { LegalModal } from '../ui/LegalModal';
import { LegalInput } from '../ui/LegalInput';
import { LegalSelect } from '../ui/LegalSelect';
import { LegalTextarea } from '../ui/LegalTextarea';
import { DeadlineIndicator } from '../domain/DeadlineIndicator';
import { formatDate, daysUntilDeadline, DeadlineTypeConfig } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

interface Deadline {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  type: keyof typeof DeadlineTypeConfig;
  priority: 'critical' | 'high' | 'medium' | 'low';
  completed: boolean;
  completedDate?: string;
  assignedTo: string;
  reminders: {
    days: number;
    sent: boolean;
  }[];
  courtRule?: string;
  notes?: string;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockDeadlines: Deadline[] = [
  {
    id: '1',
    title: 'File Answer to Complaint',
    description: 'Respond to plaintiff complaint with formal answer',
    dueDate: '2025-01-05',
    type: 'court-filing',
    priority: 'critical',
    completed: false,
    assignedTo: 'Sarah Johnson',
    reminders: [
      { days: 7, sent: false },
      { days: 3, sent: false },
      { days: 1, sent: false },
    ],
    courtRule: 'FRCP 12(a)(1)(A) - 21 days from service',
  },
  {
    id: '2',
    title: 'Complete Discovery Requests',
    description: 'Respond to interrogatories and requests for production',
    dueDate: '2025-01-15',
    type: 'discovery',
    priority: 'high',
    completed: false,
    assignedTo: 'Michael Chen',
    reminders: [
      { days: 7, sent: false },
      { days: 3, sent: false },
    ],
    courtRule: 'FRCP 33, 34 - 30 days from service',
  },
  {
    id: '3',
    title: 'Statute of Limitations - Filing Deadline',
    description: 'Last day to file lawsuit for this claim',
    dueDate: '2025-02-28',
    type: 'statute-of-limitations',
    priority: 'critical',
    completed: false,
    assignedTo: 'Sarah Johnson',
    reminders: [
      { days: 30, sent: false },
      { days: 14, sent: false },
      { days: 7, sent: false },
    ],
    notes: 'CA Code of Civil Procedure § 335.1 - 2 year statute for personal injury',
  },
  {
    id: '4',
    title: 'Expert Witness Disclosure',
    description: 'Disclose expert witnesses and provide expert reports',
    dueDate: '2025-03-01',
    type: 'discovery',
    priority: 'high',
    completed: false,
    assignedTo: 'Sarah Johnson',
    reminders: [{ days: 14, sent: false }],
  },
  {
    id: '5',
    title: 'Preliminary Hearing',
    description: 'Case management conference with the court',
    dueDate: '2024-12-28',
    type: 'hearing',
    priority: 'high',
    completed: true,
    completedDate: '2024-12-28',
    assignedTo: 'Sarah Johnson',
    reminders: [],
  },
];

const deadlineTypes = Object.keys(DeadlineTypeConfig) as (keyof typeof DeadlineTypeConfig)[];

// ============================================================================
// COMPONENT
// ============================================================================

export const DeadlinesTab: React.FC = () => {
  const [showNewDeadline, setShowNewDeadline] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('active');

  const filteredDeadlines = mockDeadlines.filter((deadline) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'active') return !deadline.completed;
    return deadline.completed;
  });

  const sortedDeadlines = [...filteredDeadlines].sort((a, b) => {
    if (a.completed && !b.completed) return 1;
    if (!a.completed && b.completed) return -1;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });

  const getPriorityColor = (priority: Deadline['priority']) => {
    const colors = {
      critical: 'text-red-500',
      high: 'text-orange-500',
      medium: 'text-amber-500',
      low: 'text-blue-500',
    };
    return colors[priority];
  };

  const upcomingCount = mockDeadlines.filter((d) => !d.completed && daysUntilDeadline(d.dueDate) <= 7).length;
  const overdueCount = mockDeadlines.filter((d) => !d.completed && daysUntilDeadline(d.dueDate) < 0).length;
  const totalActive = mockDeadlines.filter((d) => !d.completed).length;

  const columns = [
    {
      key: 'status',
      header: '',
      render: (deadline: Deadline) => (
        <div className="flex items-center justify-center">
          {deadline.completed ? (
            <div className="w-5 h-5 rounded-full bg-green-500/20 border-2 border-green-500 flex items-center justify-center">
              <Check className="w-3 h-3 text-green-500" />
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full border-2 border-legal-border"></div>
          )}
        </div>
      ),
    },
    {
      key: 'title',
      header: 'Deadline',
      render: (deadline: Deadline) => {
        const typeConfig = DeadlineTypeConfig[deadline.type];
        return (
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm">{typeConfig.icon}</span>
              <span className={`text-sm font-semibold ${deadline.completed ? 'line-through text-legal-text-muted' : 'text-legal-text-primary'}`}>
                {deadline.title}
              </span>
            </div>
            <p className="text-xs text-legal-text-muted line-clamp-1">{deadline.description}</p>
          </div>
        );
      },
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (deadline: Deadline) => {
        const daysUntil = daysUntilDeadline(deadline.dueDate);
        return (
          <div>
            <p className="text-sm text-legal-text-primary">{formatDate(deadline.dueDate)}</p>
            {!deadline.completed && (
              <DeadlineIndicator deadline={deadline.dueDate} showIcon={false} compact />
            )}
          </div>
        );
      },
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (deadline: Deadline) => (
        <div className="flex items-center gap-1">
          <AlertTriangle className={`w-4 h-4 ${getPriorityColor(deadline.priority)}`} />
          <span className={`text-sm font-medium capitalize ${getPriorityColor(deadline.priority)}`}>
            {deadline.priority}
          </span>
        </div>
      ),
    },
    {
      key: 'assignedTo',
      header: 'Assigned To',
      render: (deadline: Deadline) => (
        <span className="text-sm text-legal-text-secondary">{deadline.assignedTo}</span>
      ),
    },
    {
      key: 'reminders',
      header: 'Reminders',
      render: (deadline: Deadline) => (
        <div className="flex items-center gap-1">
          <Bell className="w-4 h-4 text-legal-text-muted" />
          <span className="text-sm text-legal-text-muted">{deadline.reminders.length}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (deadline: Deadline) => (
        <div className="flex items-center gap-2">
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="Edit deadline"
          >
            <Edit className="w-4 h-4 text-legal-primary" />
          </button>
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="Delete deadline"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Alert Cards */}
      <div className="grid grid-cols-3 gap-4">
        <LegalCard variant="danger" padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-red-500">{overdueCount}</p>
              <p className="text-sm text-legal-text-muted">Overdue</p>
            </div>
          </div>
        </LegalCard>

        <LegalCard variant="premium" padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/20 rounded-lg">
              <Clock className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-500">{upcomingCount}</p>
              <p className="text-sm text-legal-text-muted">Due in 7 Days</p>
            </div>
          </div>
        </LegalCard>

        <LegalCard padding="md">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-legal-primary/20 rounded-lg">
              <Calendar className="w-6 h-6 text-legal-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-legal-text-primary">{totalActive}</p>
              <p className="text-sm text-legal-text-muted">Active Deadlines</p>
            </div>
          </div>
        </LegalCard>
      </div>

      {/* Deadlines Table */}
      <LegalCard padding="none">
        <div className="p-4 border-b border-legal-border flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h3 className="text-lg font-semibold text-legal-text-primary">Deadlines</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-legal-primary/20 text-legal-primary border border-legal-primary'
                    : 'text-legal-text-secondary hover:bg-legal-surface-elevated'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterStatus('active')}
                className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                  filterStatus === 'active'
                    ? 'bg-legal-primary/20 text-legal-primary border border-legal-primary'
                    : 'text-legal-text-secondary hover:bg-legal-surface-elevated'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setFilterStatus('completed')}
                className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                  filterStatus === 'completed'
                    ? 'bg-legal-primary/20 text-legal-primary border border-legal-primary'
                    : 'text-legal-text-secondary hover:bg-legal-surface-elevated'
                }`}
              >
                Completed
              </button>
            </div>
          </div>
          <LegalButton
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setShowNewDeadline(true)}
          >
            Add Deadline
          </LegalButton>
        </div>
        <LegalTable columns={columns} data={sortedDeadlines} />
      </LegalCard>

      {/* New Deadline Modal */}
      <LegalModal
        isOpen={showNewDeadline}
        onClose={() => setShowNewDeadline(false)}
        title="Add Deadline"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Deadline Type</label>
            <LegalSelect>
              {deadlineTypes.map((type) => {
                const config = DeadlineTypeConfig[type];
                return (
                  <option key={type} value={type}>
                    {config.icon} {config.label}
                  </option>
                );
              })}
            </LegalSelect>
          </div>

          <div>
            <label className="legal-label">Title</label>
            <LegalInput placeholder="e.g., File Motion for Summary Judgment" />
          </div>

          <div>
            <label className="legal-label">Description</label>
            <LegalTextarea rows={3} placeholder="Describe the deadline..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Due Date</label>
              <LegalInput type="date" />
            </div>
            <div>
              <label className="legal-label">Priority</label>
              <LegalSelect>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </LegalSelect>
            </div>
          </div>

          <div>
            <label className="legal-label">Assigned To</label>
            <LegalSelect>
              <option>Sarah Johnson</option>
              <option>Michael Chen</option>
              <option>Jessica Brown</option>
            </LegalSelect>
          </div>

          <div>
            <label className="legal-label">Court Rule / Statute Reference (Optional)</label>
            <LegalInput placeholder="e.g., FRCP 12(a)(1)(A)" />
          </div>

          <div>
            <label className="legal-label">Reminders</label>
            <div className="space-y-2">
              {[30, 14, 7, 3, 1].map((days) => (
                <div key={days} className="flex items-center gap-2">
                  <input type="checkbox" id={`reminder-${days}`} className="rounded" />
                  <label htmlFor={`reminder-${days}`} className="text-sm text-legal-text-primary">
                    {days} day{days > 1 ? 's' : ''} before deadline
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="legal-label">Notes (Optional)</label>
            <LegalTextarea rows={2} placeholder="Add any additional notes..." />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton variant="ghost" onClick={() => setShowNewDeadline(false)}>
              Cancel
            </LegalButton>
            <LegalButton variant="primary">Add Deadline</LegalButton>
          </div>
        </div>
      </LegalModal>
    </div>
  );
};
