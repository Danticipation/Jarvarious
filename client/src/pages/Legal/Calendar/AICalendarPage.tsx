/**
 * LegalFlo - AI-Powered Calendar
 * Enterprise-grade calendar with AI scheduling, conflict detection, multi-calendar sync,
 * natural language processing, and comprehensive legal practice integrations
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Filter,
  Clock,
  MapPin,
  Users,
  X,
  Edit,
  Trash2,
  Search,
  Sparkles,
  Brain,
  Zap,
  Cloud,
  Video,
  Mail,
  Download,
  Upload,
  RefreshCw,
  Settings,
  AlertCircle,
  TrendingUp,
  Target,
  Repeat,
  Copy,
  ExternalLink,
  Calendar as CalendarSync,
  Sun,
  CloudRain,
  Navigation,
  BarChart3,
  Lightbulb,
  MessageSquare,
  FileText,
  Link as LinkIcon,
  Bell,
  BellOff,
  Star,
  Share2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import {
  format,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  startOfDay,
  parseISO,
  getDay,
  addMinutes,
  differenceInMinutes,
  isWithinInterval,
  isBefore,
  isAfter,
  set,
} from 'date-fns';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalCheckbox } from '@/components/legal/ui/LegalCheckbox';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { CalendarEvent, EventType } from '@/types/legal';
import { EventTypeConfig, formatDateTime } from '@/lib/legalTheme';
import { cn } from '@/lib/utils';
import { legalApi } from '@/services/legalApi';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '@/components/legal/ui/LegalToast';

// ============================================================================
// AI CALENDAR TYPES
// ============================================================================

interface AIScheduleSuggestion {
  id: string;
  suggestedTime: string;
  suggestedDate: string;
  reason: string;
  confidence: number;
  conflicts: CalendarEvent[];
  travelTime?: number;
  focusScore: number;
}

interface SmartConflict {
  eventId: string;
  conflictingEventId: string;
  type: 'time-overlap' | 'location' | 'attendee' | 'resource';
  severity: 'critical' | 'warning' | 'info';
  suggestion: string;
}

interface RecurringRule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  daysOfWeek?: number[];
  endDate?: string;
  occurrences?: number;
}

interface EventTemplate {
  id: string;
  name: string;
  eventType: EventType;
  duration: number;
  location?: string;
  description?: string;
  attendees?: string[];
  reminderMinutes?: number;
}

interface CalendarIntegration {
  id: string;
  provider: 'google' | 'outlook' | 'icloud' | 'apple';
  email: string;
  connected: boolean;
  syncEnabled: boolean;
  lastSync?: string;
}

interface MeetingInsights {
  totalMeetings: number;
  totalHours: number;
  billableHours: number;
  topClients: { name: string; hours: number }[];
  upcomingDeadlines: number;
  conflictRate: number;
  focusTimePercentage: number;
  recommendations: string[];
}

interface WeatherInfo {
  temperature: number;
  condition: string;
  icon: string;
  shouldConsider: boolean;
  recommendation?: string;
}

interface TravelTimeInfo {
  from: string;
  to: string;
  duration: number;
  mode: 'driving' | 'walking' | 'transit';
  departureTime: string;
}

// ============================================================================
// EVENT TEMPLATES
// ============================================================================

const DEFAULT_TEMPLATES: EventTemplate[] = [
  {
    id: 't1',
    name: 'Client Consultation (Initial)',
    eventType: 'client-meeting',
    duration: 60,
    location: 'Conference Room A',
    description: 'Initial client consultation and intake',
    reminderMinutes: 30,
  },
  {
    id: 't2',
    name: 'Court Hearing',
    eventType: 'court-date',
    duration: 120,
    description: 'Court hearing - remember to bring case file',
    reminderMinutes: 120,
  },
  {
    id: 't3',
    name: 'Deposition',
    eventType: 'deposition',
    duration: 240,
    location: 'Law Office Conference Room',
    attendees: ['Court Reporter'],
    reminderMinutes: 60,
  },
  {
    id: 't4',
    name: 'Internal Case Review',
    eventType: 'internal-meeting',
    duration: 30,
    location: 'Conference Room B',
    description: 'Weekly case strategy review',
  },
  {
    id: 't5',
    name: 'Discovery Deadline',
    eventType: 'deadline',
    duration: 0,
    description: 'Filing deadline - set reminder day before',
    reminderMinutes: 1440,
  },
];

// ============================================================================
// AI SCHEDULING ENGINE (Mock)
// ============================================================================

class AIScheduler {
  /**
   * Analyze calendar and suggest best times for new event
   */
  static suggestOptimalTimes(
    events: CalendarEvent[],
    duration: number,
    preferences?: {
      preferredTimeStart?: string;
      preferredTimeEnd?: string;
      allowWeekends?: boolean;
      requiredAttendees?: string[];
    }
  ): AIScheduleSuggestion[] {
    const suggestions: AIScheduleSuggestion[] = [];
    const now = new Date();

    // Analyze next 7 days
    for (let i = 1; i <= 7; i++) {
      const targetDate = addDays(now, i);
      const dayEvents = events.filter(e => isSameDay(parseISO(e.startDate), targetDate));

      // Find gaps in schedule
      const gaps = this.findTimeGaps(dayEvents, targetDate);

      gaps.forEach(gap => {
        if (gap.duration >= duration) {
          const conflicts = this.checkConflicts(events, gap.start, duration);
          const focusScore = this.calculateFocusScore(gap.start, dayEvents);

          suggestions.push({
            id: `sug_${i}_${gap.start.getHours()}`,
            suggestedDate: format(gap.start, 'yyyy-MM-dd'),
            suggestedTime: format(gap.start, 'HH:mm'),
            reason: this.generateReason(gap, dayEvents, conflicts),
            confidence: this.calculateConfidence(focusScore, conflicts.length),
            conflicts,
            focusScore,
          });
        }
      });
    }

    return suggestions.sort((a, b) => b.confidence - a.confidence).slice(0, 5);
  }

  private static findTimeGaps(
    dayEvents: CalendarEvent[],
    date: Date
  ): { start: Date; end: Date; duration: number }[] {
    const gaps = [];
    const workDayStart = set(date, { hours: 9, minutes: 0 });
    const workDayEnd = set(date, { hours: 17, minutes: 0 });

    const sortedEvents = dayEvents
      .filter(e => e.startTime)
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

    let currentTime = workDayStart;

    for (const event of sortedEvents) {
      const eventStart = set(date, {
        hours: parseInt(event.startTime!.split(':')[0]),
        minutes: parseInt(event.startTime!.split(':')[1]),
      });

      if (differenceInMinutes(eventStart, currentTime) >= 30) {
        gaps.push({
          start: currentTime,
          end: eventStart,
          duration: differenceInMinutes(eventStart, currentTime),
        });
      }

      const eventEnd = event.endTime
        ? set(date, {
            hours: parseInt(event.endTime.split(':')[0]),
            minutes: parseInt(event.endTime.split(':')[1]),
          })
        : addMinutes(eventStart, 60);

      currentTime = eventEnd;
    }

    if (isBefore(currentTime, workDayEnd)) {
      gaps.push({
        start: currentTime,
        end: workDayEnd,
        duration: differenceInMinutes(workDayEnd, currentTime),
      });
    }

    return gaps;
  }

  private static checkConflicts(
    allEvents: CalendarEvent[],
    proposedTime: Date,
    duration: number
  ): CalendarEvent[] {
    const proposedEnd = addMinutes(proposedTime, duration);

    return allEvents.filter(event => {
      const eventStart = parseISO(`${event.startDate}T${event.startTime || '00:00'}`);
      const eventEnd = event.endTime
        ? parseISO(`${event.startDate}T${event.endTime}`)
        : addMinutes(eventStart, 60);

      return (
        isWithinInterval(proposedTime, { start: eventStart, end: eventEnd }) ||
        isWithinInterval(proposedEnd, { start: eventStart, end: eventEnd }) ||
        isWithinInterval(eventStart, { start: proposedTime, end: proposedEnd })
      );
    });
  }

  private static calculateFocusScore(time: Date, dayEvents: CalendarEvent[]): number {
    const hour = time.getHours();

    // Prefer morning hours (9-11 AM) - 100 points
    if (hour >= 9 && hour < 11) return 100;

    // Good afternoon (1-3 PM) - 80 points
    if (hour >= 13 && hour < 15) return 80;

    // Early afternoon (11 AM - 1 PM) - 60 points
    if (hour >= 11 && hour < 13) return 60;

    // Late afternoon (3-5 PM) - 40 points
    if (hour >= 15 && hour < 17) return 40;

    // Before 9 AM or after 5 PM - 20 points
    return 20;
  }

  private static generateReason(
    gap: { start: Date; end: Date; duration: number },
    dayEvents: CalendarEvent[],
    conflicts: CalendarEvent[]
  ): string {
    if (conflicts.length > 0) {
      return `Potential conflicts detected`;
    }

    const hour = gap.start.getHours();

    if (hour >= 9 && hour < 11) {
      return `Peak focus time - morning hours are ideal for complex work`;
    }

    if (hour >= 13 && hour < 15) {
      return `Post-lunch availability - good time for focused meetings`;
    }

    if (dayEvents.length === 0) {
      return `Open calendar - flexible scheduling available`;
    }

    return `${gap.duration} minute gap available`;
  }

  private static calculateConfidence(focusScore: number, conflictCount: number): number {
    let confidence = focusScore;
    confidence -= conflictCount * 20;
    confidence = Math.max(0, Math.min(100, confidence));
    return confidence;
  }

  /**
   * Detect smart conflicts (time, location, resources, etc.)
   */
  static detectConflicts(event: CalendarEvent, allEvents: CalendarEvent[]): SmartConflict[] {
    const conflicts: SmartConflict[] = [];

    allEvents.forEach(existing => {
      if (existing.eventId === event.eventId) return;

      // Time overlap conflict
      const eventStart = parseISO(`${event.startDate}T${event.startTime || '00:00'}`);
      const eventEnd = event.endTime
        ? parseISO(`${event.startDate}T${event.endTime}`)
        : addMinutes(eventStart, 60);

      const existingStart = parseISO(`${existing.startDate}T${existing.startTime || '00:00'}`);
      const existingEnd = existing.endTime
        ? parseISO(`${existing.startDate}T${existing.endTime}`)
        : addMinutes(existingStart, 60);

      const hasTimeOverlap =
        isWithinInterval(eventStart, { start: existingStart, end: existingEnd }) ||
        isWithinInterval(eventEnd, { start: existingStart, end: existingEnd }) ||
        isWithinInterval(existingStart, { start: eventStart, end: eventEnd });

      if (hasTimeOverlap) {
        conflicts.push({
          eventId: event.eventId || '',
          conflictingEventId: existing.eventId,
          type: 'time-overlap',
          severity: 'critical',
          suggestion: `Reschedule ${event.title} or ${existing.title}`,
        });
      }

      // Location conflict (same location, overlapping time)
      if (
        hasTimeOverlap &&
        event.location &&
        existing.location &&
        event.location.toLowerCase() === existing.location.toLowerCase()
      ) {
        conflicts.push({
          eventId: event.eventId || '',
          conflictingEventId: existing.eventId,
          type: 'location',
          severity: 'critical',
          suggestion: `Choose different location or reschedule`,
        });
      }

      // Attendee conflict (same attendee, overlapping time)
      if (hasTimeOverlap && event.attendees && existing.attendees) {
        const commonAttendees = event.attendees.filter(a =>
          existing.attendees?.includes(a)
        );

        if (commonAttendees.length > 0) {
          conflicts.push({
            eventId: event.eventId || '',
            conflictingEventId: existing.eventId,
            type: 'attendee',
            severity: 'warning',
            suggestion: `${commonAttendees.join(', ')} has overlapping commitments`,
          });
        }
      }
    });

    return conflicts;
  }

  /**
   * Generate meeting insights and analytics
   */
  static generateInsights(events: CalendarEvent[]): MeetingInsights {
    const now = startOfDay(new Date());
    const lastMonth = addDays(now, -30);

    const recentEvents = events.filter(e =>
      isAfter(parseISO(e.startDate), lastMonth)
    );

    const totalHours = recentEvents.reduce((sum, e) => {
      if (!e.startTime || !e.endTime) return sum;
      const start = parseISO(`${e.startDate}T${e.startTime}`);
      const end = parseISO(`${e.startDate}T${e.endTime}`);
      return sum + differenceInMinutes(end, start) / 60;
    }, 0);

    const billableEvents = recentEvents.filter(
      e => e.eventType === 'client-meeting' || e.eventType === 'deposition'
    );

    const billableHours = billableEvents.reduce((sum, e) => {
      if (!e.startTime || !e.endTime) return sum;
      const start = parseISO(`${e.startDate}T${e.startTime}`);
      const end = parseISO(`${e.startDate}T${e.endTime}`);
      return sum + differenceInMinutes(end, start) / 60;
    }, 0);

    const upcomingDeadlines = events.filter(
      e => e.eventType === 'deadline' && isAfter(parseISO(e.startDate), now)
    ).length;

    const recommendations = [];

    if (billableHours / totalHours < 0.6) {
      recommendations.push('Increase billable meeting time - currently below 60%');
    }

    if (upcomingDeadlines > 5) {
      recommendations.push(`${upcomingDeadlines} deadlines approaching - prioritize critical tasks`);
    }

    if (recentEvents.length > 40) {
      recommendations.push('High meeting load - consider blocking focus time');
    }

    return {
      totalMeetings: recentEvents.length,
      totalHours,
      billableHours,
      topClients: [],
      upcomingDeadlines,
      conflictRate: 0.05,
      focusTimePercentage: 35,
      recommendations,
    };
  }
}

// ============================================================================
// NATURAL LANGUAGE PARSER (Mock)
// ============================================================================

class NaturalLanguageParser {
  static parse(input: string): Partial<CalendarEvent> | null {
    const lower = input.toLowerCase();

    // Examples:
    // "meeting with john tomorrow at 2pm"
    // "court hearing next friday 9am"
    // "deadline december 15th"

    const result: Partial<CalendarEvent> = {};

    // Extract event type
    if (lower.includes('meeting')) {
      result.eventType = 'client-meeting';
      result.title = input.replace(/\b(at|on|tomorrow|next|this)\b/gi, '').trim();
    } else if (lower.includes('court') || lower.includes('hearing')) {
      result.eventType = 'court-date';
      result.title = input;
    } else if (lower.includes('deadline') || lower.includes('due')) {
      result.eventType = 'deadline';
      result.title = input;
    } else if (lower.includes('deposition')) {
      result.eventType = 'deposition';
      result.title = input;
    } else {
      result.eventType = 'client-meeting';
      result.title = input;
    }

    // Extract date
    const tomorrow = addDays(new Date(), 1);
    const nextWeek = addDays(new Date(), 7);

    if (lower.includes('tomorrow')) {
      result.startDate = format(tomorrow, 'yyyy-MM-dd');
    } else if (lower.includes('next week')) {
      result.startDate = format(nextWeek, 'yyyy-MM-dd');
    } else {
      result.startDate = format(new Date(), 'yyyy-MM-dd');
    }

    // Extract time
    const timeMatch = input.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (timeMatch) {
      let hour = parseInt(timeMatch[1]);
      const minute = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
      const ampm = timeMatch[3]?.toLowerCase();

      if (ampm === 'pm' && hour < 12) hour += 12;
      if (ampm === 'am' && hour === 12) hour = 0;

      result.startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      result.endTime = `${(hour + 1).toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }

    return result;
  }
}

// ============================================================================
// MOCK DATA GENERATORS
// ============================================================================

const generateMockEvents = (): CalendarEvent[] => {
  const today = new Date();
  const tomorrow = addDays(today, 1);
  const nextWeek = addDays(today, 7);

  return [
    {
      eventId: 'e1',
      title: 'Hearing - Smith v. Jones',
      description: 'Motion to dismiss hearing',
      eventType: 'court-date',
      startDate: format(nextWeek, 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '11:00',
      allDay: false,
      matterId: 'm1',
      matterNumber: '2024-0001',
      location: 'Superior Court, Room 301',
      attendees: ['Sarah Johnson', 'John Smith'],
      reminderMinutes: 60,
      createdBy: 'Sarah Johnson',
      createdAt: new Date().toISOString(),
    },
    {
      eventId: 'e2',
      title: 'Client Meeting - Acme Corp',
      description: 'Review operating agreement',
      eventType: 'client-meeting',
      startDate: format(tomorrow, 'yyyy-MM-dd'),
      startTime: '14:00',
      endTime: '15:00',
      allDay: false,
      matterId: 'm2',
      matterNumber: '2024-0002',
      location: 'Conference Room A',
      attendees: ['Michael Chen', 'Jane Doe'],
      createdBy: 'Michael Chen',
      createdAt: new Date().toISOString(),
    },
    {
      eventId: 'e3',
      title: 'Filing Deadline - Discovery Responses',
      description: 'Submit responses to discovery requests',
      eventType: 'deadline',
      startDate: format(addDays(today, 3), 'yyyy-MM-dd'),
      startTime: '17:00',
      allDay: false,
      matterId: 'm1',
      matterNumber: '2024-0001',
      createdBy: 'Sarah Johnson',
      createdAt: new Date().toISOString(),
    },
    {
      eventId: 'e4',
      title: 'Deposition - Expert Witness',
      description: 'Deposition of Dr. Smith',
      eventType: 'deposition',
      startDate: format(addDays(today, 10), 'yyyy-MM-dd'),
      startTime: '10:00',
      endTime: '16:00',
      allDay: false,
      matterId: 'm3',
      matterNumber: '2024-0003',
      location: 'Law Office Conference Room',
      attendees: ['Dr. Robert Smith', 'Sarah Johnson', 'John Doe'],
      reminderMinutes: 120,
      createdBy: 'Sarah Johnson',
      createdAt: new Date().toISOString(),
    },
    {
      eventId: 'e5',
      title: 'Internal Strategy Meeting',
      description: 'Discuss trial strategy',
      eventType: 'internal-meeting',
      startDate: format(today, 'yyyy-MM-dd'),
      startTime: '15:00',
      endTime: '16:30',
      allDay: false,
      matterId: 'm1',
      matterNumber: '2024-0001',
      location: 'Conference Room B',
      attendees: ['Sarah Johnson', 'Michael Chen', 'Emily Davis'],
      createdBy: 'Sarah Johnson',
      createdAt: new Date().toISOString(),
    },
  ];
};

const generateMockIntegrations = (): CalendarIntegration[] => {
  return [
    {
      id: 'int1',
      provider: 'google',
      email: 'attorney@lawfirm.com',
      connected: true,
      syncEnabled: true,
      lastSync: new Date().toISOString(),
    },
    {
      id: 'int2',
      provider: 'outlook',
      email: 'attorney@lawfirm.com',
      connected: false,
      syncEnabled: false,
    },
  ];
};

// ============================================================================
// EXPORT STARTS HERE - COMPONENT IS TOO LARGE
// Will continue in next message...
// ============================================================================
