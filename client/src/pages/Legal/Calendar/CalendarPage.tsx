/**
 * LegalBot.ai - Calendar Page
 * Full calendar view with events, deadlines, and court dates
 */

import React, { useState } from 'react';
import { Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday } from 'date-fns';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalDatePicker } from '@/components/legal/forms/LegalDatePicker';
import { LegalTimePicker } from '@/components/legal/forms/LegalTimePicker';
import { CalendarEvent, EventType } from '@/types/legal';
import { EventTypeConfig, formatDateTime } from '@/lib/legalTheme';
import { cn } from '@/lib/utils';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockEvents: CalendarEvent[] = [
  {
    eventId: 'e1',
    title: 'Hearing - Smith v. Jones',
    description: 'Motion to dismiss hearing',
    eventType: 'court-date',
    startDate: '2024-12-25',
    startTime: '09:00',
    allDay: false,
    matterId: 'm1',
    matterNumber: '2024-0001',
    location: 'Superior Court, Room 301',
    attendees: ['Sarah Johnson', 'John Smith'],
    reminderMinutes: 60,
    createdBy: 'Sarah Johnson',
    createdAt: '2024-12-20T10:00:00Z',
  },
  {
    eventId: 'e2',
    title: 'Client Meeting - Acme Corp',
    description: 'Review operating agreement',
    eventType: 'client-meeting',
    startDate: '2024-12-22',
    startTime: '14:00',
    endTime: '15:00',
    allDay: false,
    matterId: 'm2',
    matterNumber: '2024-0002',
    location: 'Conference Room A',
    attendees: ['Michael Chen', 'Jane Doe'],
    createdBy: 'Michael Chen',
    createdAt: '2024-12-19T08:00:00Z',
  },
  {
    eventId: 'e3',
    title: 'Filing Deadline - Discovery Responses',
    eventType: 'deadline',
    startDate: '2024-12-28',
    startTime: '17:00',
    allDay: false,
    matterId: 'm1',
    matterNumber: '2024-0001',
    createdBy: 'Sarah Johnson',
    createdAt: '2024-12-15T10:00:00Z',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const CalendarPage: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [newEventModalOpen, setNewEventModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getEventsForDate = (date: Date): CalendarEvent[] => {
    return mockEvents.filter(event => isSameDay(new Date(event.startDate), date));
  };

  const handlePrevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">Calendar</h1>
          <p className="text-legal-text-secondary mt-1">{mockEvents.length} upcoming events</p>
        </div>

        <LegalButton variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setNewEventModalOpen(true)}>
          New Event
        </LegalButton>
      </div>

      {/* Calendar Controls */}
      <LegalCard padding="md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <LegalButton variant="ghost" size="icon" onClick={handlePrevMonth}>
              <ChevronLeft className="w-5 h-5" />
            </LegalButton>

            <h2 className="text-xl font-semibold text-legal-text-primary min-w-[200px] text-center">
              {format(currentDate, 'MMMM yyyy')}
            </h2>

            <LegalButton variant="ghost" size="icon" onClick={handleNextMonth}>
              <ChevronRight className="w-5 h-5" />
            </LegalButton>

            <LegalButton variant="secondary" onClick={handleToday}>
              Today
            </LegalButton>
          </div>

          <div className="flex items-center gap-3">
            <LegalSelect
              value={viewMode}
              onChange={e => setViewMode(e.target.value as 'month' | 'week' | 'day')}
              options={[
                { value: 'month', label: 'Month' },
                { value: 'week', label: 'Week' },
                { value: 'day', label: 'Day' },
              ]}
              className="w-32"
            />

            <LegalButton variant="ghost" size="icon">
              <Filter className="w-4 h-4" />
            </LegalButton>
          </div>
        </div>
      </LegalCard>

      {/* Calendar Grid */}
      <LegalCard padding="md">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2 mb-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-legal-text-muted font-semibold text-sm py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-2">
          {daysInMonth.map(day => {
            const dayEvents = getEventsForDate(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isDayToday = isToday(day);
            const isSelected = selectedDate && isSameDay(day, selectedDate);

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  'min-h-[120px] p-2 rounded-lg border transition-all cursor-pointer',
                  isCurrentMonth ? 'bg-legal-surface-elevated border-legal-border' : 'bg-legal-surface/50 border-transparent',
                  isDayToday && 'border-legal-primary ring-2 ring-legal-primary/20',
                  isSelected && 'bg-legal-primary/10',
                  'hover:bg-legal-primary/5'
                )}
                onClick={() => setSelectedDate(day)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={cn(
                      'text-sm font-semibold',
                      isDayToday && 'text-legal-primary',
                      !isCurrentMonth && 'text-legal-text-muted'
                    )}
                  >
                    {format(day, 'd')}
                  </span>

                  {dayEvents.length > 0 && (
                    <span className="text-xs text-legal-gold font-semibold">{dayEvents.length}</span>
                  )}
                </div>

                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map(event => {
                    const config = EventTypeConfig[event.eventType];
                    return (
                      <div
                        key={event.eventId}
                        className="text-xs p-1 rounded truncate"
                        style={{
                          backgroundColor: `${config.color}20`,
                          borderLeft: `2px solid ${config.color}`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(event);
                        }}
                      >
                        <span className="font-medium" style={{ color: config.color }}>
                          {event.startTime} {event.title}
                        </span>
                      </div>
                    );
                  })}

                  {dayEvents.length > 3 && (
                    <div className="text-xs text-legal-text-muted text-center">
                      +{dayEvents.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </LegalCard>

      {/* Upcoming Events Sidebar */}
      <LegalCard padding="md">
        <h3 className="text-lg font-semibold text-legal-text-primary mb-4">Upcoming Events</h3>

        <div className="space-y-3">
          {mockEvents
            .filter(event => new Date(event.startDate) >= new Date())
            .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
            .slice(0, 5)
            .map(event => {
              const config = EventTypeConfig[event.eventType];
              return (
                <div
                  key={event.eventId}
                  className="p-3 rounded-lg bg-legal-surface-elevated border border-legal-border hover:border-legal-primary transition-colors cursor-pointer"
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="flex items-start gap-3">
                    <div className="text-2xl">{config.icon}</div>

                    <div className="flex-1">
                      <h4 className="text-legal-text-primary font-medium mb-1">{event.title}</h4>
                      <p className="text-legal-text-muted text-sm mb-2">
                        {formatDateTime(`${event.startDate}T${event.startTime}`)}
                      </p>
                      {event.location && (
                        <p className="text-legal-text-muted text-xs">{event.location}</p>
                      )}
                    </div>

                    <LegalBadge variant="ghost" size="sm" style={{ borderColor: config.color, color: config.color }}>
                      {config.label}
                    </LegalBadge>
                  </div>
                </div>
              );
            })}
        </div>
      </LegalCard>

      {/* New Event Modal */}
      <LegalModal
        isOpen={newEventModalOpen}
        onClose={() => setNewEventModalOpen(false)}
        title="Create Event"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Title</label>
            <LegalInput placeholder="Event title" />
          </div>

          <div>
            <label className="legal-label">Event Type</label>
            <LegalSelect
              options={[
                { value: 'court-date', label: 'Court Date' },
                { value: 'deposition', label: 'Deposition' },
                { value: 'client-meeting', label: 'Client Meeting' },
                { value: 'internal-meeting', label: 'Internal Meeting' },
                { value: 'deadline', label: 'Deadline' },
                { value: 'conference-call', label: 'Conference Call' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Start Date</label>
              <LegalDatePicker />
            </div>

            <div>
              <label className="legal-label">Start Time</label>
              <LegalTimePicker />
            </div>
          </div>

          <div>
            <label className="legal-label">Location</label>
            <LegalInput placeholder="Event location" />
          </div>

          <div className="flex gap-3">
            <LegalButton variant="ghost" onClick={() => setNewEventModalOpen(false)} fullWidth>
              Cancel
            </LegalButton>
            <LegalButton variant="primary" fullWidth>
              Create Event
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Event Detail Modal */}
      <LegalModal
        isOpen={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || ''}
        size="md"
      >
        {selectedEvent && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{EventTypeConfig[selectedEvent.eventType].icon}</span>
              <LegalBadge
                variant="ghost"
                style={{
                  borderColor: EventTypeConfig[selectedEvent.eventType].color,
                  color: EventTypeConfig[selectedEvent.eventType].color,
                }}
              >
                {EventTypeConfig[selectedEvent.eventType].label}
              </LegalBadge>
            </div>

            {selectedEvent.description && (
              <p className="text-legal-text-secondary">{selectedEvent.description}</p>
            )}

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-legal-text-muted">Date & Time:</span>
                <span className="text-legal-text-primary font-medium">
                  {formatDateTime(`${selectedEvent.startDate}T${selectedEvent.startTime}`)}
                </span>
              </div>

              {selectedEvent.location && (
                <div className="flex justify-between">
                  <span className="text-legal-text-muted">Location:</span>
                  <span className="text-legal-text-primary">{selectedEvent.location}</span>
                </div>
              )}

              {selectedEvent.matterNumber && (
                <div className="flex justify-between">
                  <span className="text-legal-text-muted">Matter:</span>
                  <span className="text-legal-text-primary font-mono">{selectedEvent.matterNumber}</span>
                </div>
              )}

              {selectedEvent.attendees && selectedEvent.attendees.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-legal-text-muted">Attendees:</span>
                  <span className="text-legal-text-primary">{selectedEvent.attendees.join(', ')}</span>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <LegalButton variant="secondary" fullWidth>
                Edit
              </LegalButton>
              <LegalButton variant="danger" fullWidth>
                Delete
              </LegalButton>
            </div>
          </div>
        )}
      </LegalModal>
    </div>
  );
};
