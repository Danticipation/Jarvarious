import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface CalendarEvent {
  eventId?: string;
  title: string;
  description?: string;
  eventType: 'meeting' | 'call' | 'task_deadline' | 'reminder' | 'personal' | 'other';
  startTime: string; // ISO 8601 format
  endTime: string; // ISO 8601 format
  allDay?: boolean;
  location?: string;
  attendees?: Attendee[];
  organizer?: string;
  status: 'tentative' | 'confirmed' | 'cancelled';
  visibility: 'public' | 'private' | 'confidential';
  recurrence?: RecurrenceRule;
  reminders?: Reminder[];
  relatedRecordId?: string;
  relatedRecordType?: string;
  metadata?: Record<string, any>;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Attendee {
  email: string;
  name?: string;
  role?: 'required' | 'optional' | 'informational';
  status?: 'pending' | 'accepted' | 'declined' | 'tentative';
  responseTime?: string;
}

export interface RecurrenceRule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval?: number; // Every N days/weeks/months/years
  count?: number; // Number of occurrences
  until?: string; // End date (ISO 8601)
  byDay?: string[]; // ['MO', 'TU', 'WE', etc.]
  byMonthDay?: number[]; // [1-31]
  byMonth?: number[]; // [1-12]
}

export interface Reminder {
  type: 'email' | 'sms' | 'push' | 'popup';
  minutesBefore: number;
}

export interface Calendar {
  calendarId?: string;
  name: string;
  description?: string;
  color?: string;
  timezone?: string;
  ownerId: string;
  shared?: boolean;
  sharedWith?: string[]; // User IDs
  isDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AvailabilitySlot {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: string;
}

export interface CalendarStatistics {
  totalEvents: number;
  upcomingEvents: number;
  pastEvents: number;
  todayEvents: number;
  thisWeekEvents: number;
  thisMonthEvents: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
}

export interface SmartSchedulingSuggestion {
  startTime: string;
  endTime: string;
  score: number; // 0-100, higher is better
  reasons: string[];
  conflictFree: boolean;
  duringWorkingHours: boolean;
  hasFocusTime: boolean;
}

export interface MeetingAnalytics {
  totalMeetings: number;
  totalHours: number;
  averageDuration: number; // minutes
  meetingsByDayOfWeek: Record<string, number>;
  meetingsByHour: Record<number, number>;
  mostFrequentAttendees: Array<{ email: string; count: number }>;
  peakMeetingDays: string[];
  focusTimeAvailable: number; // hours per week
  meetingCost: number; // estimated cost based on attendee hours
}

export interface CalendarInsights {
  summary: string;
  recommendations: string[];
  patterns: Array<{ pattern: string; frequency: string }>;
  overbooked: boolean;
  focusTimeScore: number; // 0-100
  meetingEfficiencyScore: number; // 0-100
}

export interface TimeZoneSuggestion {
  timezone: string;
  localTime: string;
  offset: string;
  isDuringWorkHours: boolean;
}

export interface MeetingPrepSuggestion {
  eventId: string;
  title: string;
  startTime: string;
  prepTasks: string[];
  relatedDocuments: string[];
  attendeeInfo: Array<{ email: string; recentInteractions: number; responseRate: string }>;
}

export interface WorkingHoursConfig {
  monday?: { start: string; end: string };
  tuesday?: { start: string; end: string };
  wednesday?: { start: string; end: string };
  thursday?: { start: string; end: string };
  friday?: { start: string; end: string };
  saturday?: { start: string; end: string };
  sunday?: { start: string; end: string };
  timezone: string;
}

export interface TravelTime {
  from: string;
  to: string;
  duration: number; // minutes
  mode: 'driving' | 'walking' | 'transit' | 'flying';
}

// ============================================================================
// CALENDAR SERVICE
// ============================================================================

class CalendarService {
  private eventsCache: Map<string, { data: CalendarEvent; timestamp: number }> = new Map();
  private calendarsCache: Map<string, { data: Calendar; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create calendar
   */
  async createCalendar(calendar: Calendar): Promise<{ success: boolean; calendarId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Calendars').create([
        {
          fields: {
            name: calendar.name,
            description: calendar.description || '',
            color: calendar.color || '#3B82F6',
            timezone: calendar.timezone || 'America/New_York',
            owner_id: calendar.ownerId,
            shared: calendar.shared || false,
            shared_with: JSON.stringify(calendar.sharedWith || []),
            is_default: calendar.isDefault || false,
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const calendarId = record[0].id;
      console.log(`Calendar created: ${calendar.name}`);

      return { success: true, calendarId };

    } catch (error) {
      console.error('Error creating calendar:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create calendar'
      };
    }
  }

  /**
   * Get calendar by ID
   */
  async getCalendar(calendarId: string): Promise<Calendar | null> {
    const cached = this.calendarsCache.get(calendarId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Calendars').find(calendarId);

      const calendar: Calendar = {
        calendarId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        color: record.get('color') as string,
        timezone: record.get('timezone') as string,
        ownerId: record.get('owner_id') as string,
        shared: record.get('shared') as boolean,
        sharedWith: record.get('shared_with') ? JSON.parse(record.get('shared_with') as string) : [],
        isDefault: record.get('is_default') as boolean,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      this.calendarsCache.set(calendarId, { data: calendar, timestamp: Date.now() });
      return calendar;

    } catch (error) {
      console.error('Error fetching calendar:', error);
      return null;
    }
  }

  /**
   * List calendars with filters
   */
  async listCalendars(filters: {
    ownerId?: string;
    shared?: boolean;
    limit?: number;
  } = {}): Promise<Calendar[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.ownerId) {
        filterFormulas.push(`{owner_id} = '${filters.ownerId}'`);
      }

      if (filters.shared !== undefined) {
        filterFormulas.push(`{shared} = ${filters.shared ? '1' : '0'}`);
      }

      const records = await base('Calendars')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'name', direction: 'asc' }]
        })
        .all();

      return records.map(record => ({
        calendarId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        color: record.get('color') as string,
        timezone: record.get('timezone') as string,
        ownerId: record.get('owner_id') as string,
        shared: record.get('shared') as boolean,
        sharedWith: record.get('shared_with') ? JSON.parse(record.get('shared_with') as string) : [],
        isDefault: record.get('is_default') as boolean,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

    } catch (error) {
      console.error('Error listing calendars:', error);
      return [];
    }
  }

  /**
   * Create event
   */
  async createEvent(event: CalendarEvent): Promise<{ success: boolean; eventId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Calendar_Events').create([
        {
          fields: {
            title: event.title,
            description: event.description || '',
            event_type: event.eventType || 'other',
            start_time: event.startTime,
            end_time: event.endTime,
            all_day: event.allDay || false,
            location: event.location || '',
            attendees: JSON.stringify(event.attendees || []),
            organizer: event.organizer || '',
            status: event.status || 'confirmed',
            visibility: event.visibility || 'public',
            recurrence: event.recurrence ? JSON.stringify(event.recurrence) : '',
            reminders: JSON.stringify(event.reminders || []),
            related_record_id: event.relatedRecordId || '',
            related_record_type: event.relatedRecordType || '',
            metadata: JSON.stringify(event.metadata || {}),
            created_by: event.createdBy || 'system',
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const eventId = record[0].id;
      console.log(`Calendar event created: ${event.title}`);

      return { success: true, eventId };

    } catch (error) {
      console.error('Error creating event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create event'
      };
    }
  }

  /**
   * Get event by ID
   */
  async getEvent(eventId: string): Promise<CalendarEvent | null> {
    const cached = this.eventsCache.get(eventId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Calendar_Events').find(eventId);

      const event: CalendarEvent = {
        eventId: record.id,
        title: record.get('title') as string,
        description: record.get('description') as string,
        eventType: record.get('event_type') as CalendarEvent['eventType'],
        startTime: record.get('start_time') as string,
        endTime: record.get('end_time') as string,
        allDay: record.get('all_day') as boolean,
        location: record.get('location') as string,
        attendees: record.get('attendees') ? JSON.parse(record.get('attendees') as string) : [],
        organizer: record.get('organizer') as string,
        status: record.get('status') as CalendarEvent['status'],
        visibility: record.get('visibility') as CalendarEvent['visibility'],
        recurrence: record.get('recurrence') ? JSON.parse(record.get('recurrence') as string) : undefined,
        reminders: record.get('reminders') ? JSON.parse(record.get('reminders') as string) : [],
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdBy: record.get('created_by') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      this.eventsCache.set(eventId, { data: event, timestamp: Date.now() });
      return event;

    } catch (error) {
      console.error('Error fetching event:', error);
      return null;
    }
  }

  /**
   * List events with filters
   */
  async listEvents(filters: {
    eventType?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    organizer?: string;
    limit?: number;
  } = {}): Promise<CalendarEvent[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.eventType) {
        filterFormulas.push(`{event_type} = '${filters.eventType}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      if (filters.startDate) {
        filterFormulas.push(`IS_AFTER({start_time}, '${filters.startDate}')`);
      }

      if (filters.endDate) {
        filterFormulas.push(`IS_BEFORE({end_time}, '${filters.endDate}')`);
      }

      if (filters.organizer) {
        filterFormulas.push(`{organizer} = '${filters.organizer}'`);
      }

      const records = await base('Calendar_Events')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'start_time', direction: 'asc' }]
        })
        .all();

      return records.map(record => ({
        eventId: record.id,
        title: record.get('title') as string,
        description: record.get('description') as string,
        eventType: record.get('event_type') as CalendarEvent['eventType'],
        startTime: record.get('start_time') as string,
        endTime: record.get('end_time') as string,
        allDay: record.get('all_day') as boolean,
        location: record.get('location') as string,
        attendees: record.get('attendees') ? JSON.parse(record.get('attendees') as string) : [],
        organizer: record.get('organizer') as string,
        status: record.get('status') as CalendarEvent['status'],
        visibility: record.get('visibility') as CalendarEvent['visibility'],
        recurrence: record.get('recurrence') ? JSON.parse(record.get('recurrence') as string) : undefined,
        reminders: record.get('reminders') ? JSON.parse(record.get('reminders') as string) : [],
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdBy: record.get('created_by') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

    } catch (error) {
      console.error('Error listing events:', error);
      return [];
    }
  }

  /**
   * Update event
   */
  async updateEvent(eventId: string, updates: Partial<CalendarEvent>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.title) fields.title = updates.title;
      if (updates.description !== undefined) fields.description = updates.description;
      if (updates.eventType) fields.event_type = updates.eventType;
      if (updates.startTime) fields.start_time = updates.startTime;
      if (updates.endTime) fields.end_time = updates.endTime;
      if (updates.allDay !== undefined) fields.all_day = updates.allDay;
      if (updates.location !== undefined) fields.location = updates.location;
      if (updates.attendees !== undefined) fields.attendees = JSON.stringify(updates.attendees);
      if (updates.organizer !== undefined) fields.organizer = updates.organizer;
      if (updates.status) fields.status = updates.status;
      if (updates.visibility) fields.visibility = updates.visibility;
      if (updates.recurrence !== undefined) fields.recurrence = updates.recurrence ? JSON.stringify(updates.recurrence) : '';
      if (updates.reminders !== undefined) fields.reminders = JSON.stringify(updates.reminders);
      if (updates.metadata !== undefined) fields.metadata = JSON.stringify(updates.metadata);

      await base('Calendar_Events').update([{ id: eventId, fields }]);

      // Clear cache
      this.eventsCache.delete(eventId);

      console.log(`Event updated: ${eventId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update event'
      };
    }
  }

  /**
   * Delete event
   */
  async deleteEvent(eventId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Calendar_Events').destroy([eventId]);
      this.eventsCache.delete(eventId);

      console.log(`Event deleted: ${eventId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete event'
      };
    }
  }

  /**
   * Check user availability
   */
  async checkAvailability(userId: string, startDate: string, endDate: string): Promise<AvailabilitySlot[]> {
    try {
      // Get all events for the user in the time range
      const events = await this.listEvents({
        organizer: userId,
        startDate,
        endDate,
        status: 'confirmed',
        limit: 1000
      });

      // Create availability slots (simplified - would need more sophisticated logic in production)
      const slots: AvailabilitySlot[] = [];
      const start = new Date(startDate);
      const end = new Date(endDate);

      // For each hour in the range
      for (let d = new Date(start); d < end; d.setHours(d.getHours() + 1)) {
        const slotStart = new Date(d);
        const slotEnd = new Date(d.getTime() + 60 * 60 * 1000);

        // Check if any event conflicts
        const hasConflict = events.some(event => {
          const eventStart = new Date(event.startTime);
          const eventEnd = new Date(event.endTime);
          return (slotStart < eventEnd && slotEnd > eventStart);
        });

        slots.push({
          startTime: slotStart.toISOString(),
          endTime: slotEnd.toISOString(),
          available: !hasConflict,
          reason: hasConflict ? 'Event scheduled' : undefined
        });
      }

      return slots;

    } catch (error) {
      console.error('Error checking availability:', error);
      return [];
    }
  }

  /**
   * Get calendar statistics
   */
  async getStatistics(filters?: { startDate?: string; endDate?: string }): Promise<CalendarStatistics> {
    try {
      const events = await this.listEvents({ ...filters, limit: 1000 });

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const byType: Record<string, number> = {};
      const byStatus: Record<string, number> = {};

      let upcomingEvents = 0;
      let pastEvents = 0;
      let todayEvents = 0;
      let thisWeekEvents = 0;
      let thisMonthEvents = 0;

      for (const event of events) {
        byType[event.eventType] = (byType[event.eventType] || 0) + 1;
        byStatus[event.status] = (byStatus[event.status] || 0) + 1;

        const eventStart = new Date(event.startTime);
        if (eventStart > now) {
          upcomingEvents++;
        } else {
          pastEvents++;
        }

        if (event.startTime >= todayStart) {
          todayEvents++;
        }

        if (event.startTime >= weekStart) {
          thisWeekEvents++;
        }

        if (event.startTime >= monthStart) {
          thisMonthEvents++;
        }
      }

      return {
        totalEvents: events.length,
        upcomingEvents,
        pastEvents,
        todayEvents,
        thisWeekEvents,
        thisMonthEvents,
        byType,
        byStatus
      };

    } catch (error) {
      console.error('Error fetching calendar statistics:', error);
      return {
        totalEvents: 0,
        upcomingEvents: 0,
        pastEvents: 0,
        todayEvents: 0,
        thisWeekEvents: 0,
        thisMonthEvents: 0,
        byType: {},
        byStatus: {}
      };
    }
  }

  /**
   * AI FEATURE: Smart scheduling - suggest optimal times for an event
   */
  async suggestSmartScheduling(params: {
    userId: string;
    duration: number; // minutes
    attendees?: string[];
    preferredTimeRanges?: Array<{ start: string; end: string }>;
    workingHours?: WorkingHoursConfig;
    bufferTime?: number; // minutes before/after
    limit?: number;
  }): Promise<SmartSchedulingSuggestion[]> {
    try {
      const { userId, duration, attendees = [], preferredTimeRanges, workingHours, bufferTime = 15, limit = 10 } = params;

      // Get user's existing events
      const startDate = new Date().toISOString();
      const endDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(); // Next 2 weeks
      const userEvents = await this.listEvents({ organizer: userId, startDate, endDate, limit: 1000 });

      // Get attendees' availability (stub - would integrate with their calendars)
      const suggestions: SmartSchedulingSuggestion[] = [];

      // Generate time slots for next 14 days
      const now = new Date();
      for (let day = 0; day < 14; day++) {
        const date = new Date(now.getTime() + day * 24 * 60 * 60 * 1000);

        // Check each hour of the day (9 AM to 5 PM)
        for (let hour = 9; hour <= 17; hour++) {
          const slotStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, 0);
          const slotEnd = new Date(slotStart.getTime() + duration * 60 * 1000);

          // Check for conflicts
          const hasConflict = userEvents.some(event => {
            const eventStart = new Date(event.startTime);
            const eventEnd = new Date(event.endTime);
            const bufferStart = new Date(eventStart.getTime() - bufferTime * 60 * 1000);
            const bufferEnd = new Date(eventEnd.getTime() + bufferTime * 60 * 1000);
            return (slotStart < bufferEnd && slotEnd > bufferStart);
          });

          if (hasConflict) continue;

          // Score the slot
          let score = 50; // Base score
          const reasons: string[] = [];

          // Bonus: Morning slots (10-12)
          if (hour >= 10 && hour < 12) {
            score += 15;
            reasons.push('Prime morning time');
          }

          // Bonus: Afternoon slots (2-4)
          if (hour >= 14 && hour < 16) {
            score += 10;
            reasons.push('Good afternoon slot');
          }

          // Penalty: Very early or late
          if (hour < 9 || hour >= 17) {
            score -= 20;
            reasons.push('Outside typical working hours');
          }

          // Bonus: Not Monday/Friday
          const dayOfWeek = slotStart.getDay();
          if (dayOfWeek !== 1 && dayOfWeek !== 5) {
            score += 5;
            reasons.push('Mid-week timing');
          }

          // Bonus: Has buffer time
          const nextEvent = userEvents.find(event => new Date(event.startTime) > slotEnd);
          if (nextEvent) {
            const timeUntilNext = (new Date(nextEvent.startTime).getTime() - slotEnd.getTime()) / 1000 / 60;
            if (timeUntilNext >= 30) {
              score += 10;
              reasons.push('Ample time before next meeting');
            }
          }

          suggestions.push({
            startTime: slotStart.toISOString(),
            endTime: slotEnd.toISOString(),
            score: Math.min(100, Math.max(0, score)),
            reasons,
            conflictFree: true,
            duringWorkingHours: hour >= 9 && hour < 17,
            hasFocusTime: true
          });
        }
      }

      // Sort by score and return top suggestions
      return suggestions.sort((a, b) => b.score - a.score).slice(0, limit);

    } catch (error) {
      console.error('Error suggesting smart scheduling:', error);
      return [];
    }
  }

  /**
   * AI FEATURE: Parse natural language to create event
   */
  parseNaturalLanguageEvent(text: string): Partial<CalendarEvent> {
    const event: Partial<CalendarEvent> = {
      status: 'tentative',
      visibility: 'public'
    };

    // Extract title (everything before time indicators)
    const timeKeywords = /\b(at|on|from|tomorrow|today|next|this)\b/i;
    const titleMatch = text.match(new RegExp(`^(.+?)\\s+${timeKeywords.source}`, 'i'));
    if (titleMatch) {
      event.title = titleMatch[1].trim();
    } else {
      event.title = text.split(' ').slice(0, 5).join(' '); // First 5 words
    }

    // Extract time
    const timePatterns = [
      /at (\d{1,2}):?(\d{2})?\s*(am|pm)?/i,
      /(\d{1,2}):(\d{2})\s*(am|pm)?/i,
      /(\d{1,2})\s*(am|pm)/i
    ];

    let hour = 10; // default
    let minute = 0;

    for (const pattern of timePatterns) {
      const match = text.match(pattern);
      if (match) {
        hour = parseInt(match[1]);
        minute = match[2] ? parseInt(match[2]) : 0;
        const meridiem = match[3] || match[4];

        if (meridiem) {
          if (meridiem.toLowerCase() === 'pm' && hour < 12) hour += 12;
          if (meridiem.toLowerCase() === 'am' && hour === 12) hour = 0;
        }
        break;
      }
    }

    // Extract date
    let startDate = new Date();

    if (/tomorrow/i.test(text)) {
      startDate.setDate(startDate.getDate() + 1);
    } else if (/next week/i.test(text)) {
      startDate.setDate(startDate.getDate() + 7);
    } else if (/next month/i.test(text)) {
      startDate.setMonth(startDate.getMonth() + 1);
    }

    // Days of week
    const daysMap: Record<string, number> = {
      'monday': 1, 'tuesday': 2, 'wednesday': 3, 'thursday': 4,
      'friday': 5, 'saturday': 6, 'sunday': 0
    };

    for (const [day, targetDay] of Object.entries(daysMap)) {
      if (new RegExp(day, 'i').test(text)) {
        const currentDay = startDate.getDay();
        let daysUntil = targetDay - currentDay;
        if (daysUntil <= 0) daysUntil += 7;
        startDate.setDate(startDate.getDate() + daysUntil);
        break;
      }
    }

    startDate.setHours(hour, minute, 0, 0);
    event.startTime = startDate.toISOString();

    // Duration (default 1 hour)
    let duration = 60;
    const durationMatch = text.match(/(\d+)\s*(hour|hr|minute|min)/i);
    if (durationMatch) {
      const value = parseInt(durationMatch[1]);
      const unit = durationMatch[2].toLowerCase();
      duration = unit.startsWith('hour') || unit === 'hr' ? value * 60 : value;
    }

    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);
    event.endTime = endDate.toISOString();

    // Event type detection
    if (/\b(call|phone|zoom|teams|meet)\b/i.test(text)) {
      event.eventType = 'call';
    } else if (/\b(meeting|discussion|sync|standup)\b/i.test(text)) {
      event.eventType = 'meeting';
    } else if (/\b(deadline|due|submit)\b/i.test(text)) {
      event.eventType = 'task_deadline';
    } else if (/\b(reminder|remember)\b/i.test(text)) {
      event.eventType = 'reminder';
    } else {
      event.eventType = 'other';
    }

    // Extract location
    const locationMatch = text.match(/\b(at|in|@)\s+([A-Za-z0-9\s]+?)(?:\s+(?:at|on|with)|$)/i);
    if (locationMatch) {
      event.location = locationMatch[2].trim();
    }

    return event;
  }

  /**
   * AI FEATURE: Get meeting analytics
   */
  async getMeetingAnalytics(params: {
    userId: string;
    startDate?: string;
    endDate?: string;
    hourlyRate?: number; // for cost calculation
  }): Promise<MeetingAnalytics> {
    try {
      const { userId, hourlyRate = 100 } = params;
      const startDate = params.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = params.endDate || new Date().toISOString();

      const events = await this.listEvents({ organizer: userId, startDate, endDate, limit: 1000 });
      const meetings = events.filter(e => e.eventType === 'meeting' || e.eventType === 'call');

      let totalMinutes = 0;
      const byDayOfWeek: Record<string, number> = {};
      const byHour: Record<number, number> = {};
      const attendeeCounts: Record<string, number> = {};

      for (const meeting of meetings) {
        const start = new Date(meeting.startTime);
        const end = new Date(meeting.endTime);
        const duration = (end.getTime() - start.getTime()) / 1000 / 60;
        totalMinutes += duration;

        // Day of week
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayName = dayNames[start.getDay()];
        byDayOfWeek[dayName] = (byDayOfWeek[dayName] || 0) + 1;

        // Hour of day
        const hour = start.getHours();
        byHour[hour] = (byHour[hour] || 0) + 1;

        // Attendees
        if (meeting.attendees) {
          for (const attendee of meeting.attendees) {
            attendeeCounts[attendee.email] = (attendeeCounts[attendee.email] || 0) + 1;
          }
        }
      }

      const mostFrequentAttendees = Object.entries(attendeeCounts)
        .map(([email, count]) => ({ email, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      const peakMeetingDays = Object.entries(byDayOfWeek)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([day]) => day);

      // Calculate focus time (assuming 40 hour work week)
      const workHoursPerWeek = 40 * 60; // minutes
      const meetingMinutesPerWeek = totalMinutes / 4; // Average per week from monthly data
      const focusTimeAvailable = Math.max(0, (workHoursPerWeek - meetingMinutesPerWeek) / 60);

      // Meeting cost (attendee count * hourly rate * meeting duration)
      const avgAttendeesPerMeeting = meetings.reduce((sum, m) => sum + (m.attendees?.length || 1), 0) / meetings.length;
      const meetingCost = (totalMinutes / 60) * hourlyRate * avgAttendeesPerMeeting;

      return {
        totalMeetings: meetings.length,
        totalHours: totalMinutes / 60,
        averageDuration: meetings.length > 0 ? totalMinutes / meetings.length : 0,
        meetingsByDayOfWeek: byDayOfWeek,
        meetingsByHour: byHour,
        mostFrequentAttendees,
        peakMeetingDays,
        focusTimeAvailable,
        meetingCost
      };

    } catch (error) {
      console.error('Error getting meeting analytics:', error);
      return {
        totalMeetings: 0,
        totalHours: 0,
        averageDuration: 0,
        meetingsByDayOfWeek: {},
        meetingsByHour: {},
        mostFrequentAttendees: [],
        peakMeetingDays: [],
        focusTimeAvailable: 40,
        meetingCost: 0
      };
    }
  }

  /**
   * AI FEATURE: Get calendar insights and recommendations
   */
  async getCalendarInsights(userId: string): Promise<CalendarInsights> {
    try {
      const analytics = await this.getMeetingAnalytics({ userId });
      const recommendations: string[] = [];
      const patterns: Array<{ pattern: string; frequency: string }> = [];

      // Check if overbooked
      const overbooked = analytics.totalHours / 4 > 20; // More than 20 hours of meetings per week

      // Focus time score (0-100)
      const focusTimeScore = Math.min(100, (analytics.focusTimeAvailable / 30) * 100);

      // Meeting efficiency score
      let efficiencyScore = 80;
      if (analytics.averageDuration > 60) efficiencyScore -= 20; // Long meetings
      if (analytics.totalMeetings / 4 > 15) efficiencyScore -= 15; // Too many meetings per week

      // Generate recommendations
      if (overbooked) {
        recommendations.push('You have too many meetings. Consider declining non-essential meetings.');
        recommendations.push('Block focus time on your calendar to prevent back-to-back meetings.');
      }

      if (analytics.averageDuration > 60) {
        recommendations.push('Your meetings average over 1 hour. Try to keep meetings to 30-45 minutes.');
      }

      if (analytics.focusTimeAvailable < 15) {
        recommendations.push('Critical: You have less than 15 hours of focus time per week. Consider blocking 2-hour focus blocks.');
      }

      if (analytics.peakMeetingDays.includes('Monday')) {
        recommendations.push('Consider moving Monday meetings to mid-week for better productivity.');
      }

      if (focusTimeScore > 70) {
        recommendations.push('Great job maintaining focus time! Keep protecting those calendar blocks.');
      }

      // Identify patterns
      const topDay = analytics.peakMeetingDays[0];
      if (topDay) {
        patterns.push({
          pattern: `Heavy meeting load on ${topDay}s`,
          frequency: 'Weekly'
        });
      }

      if (analytics.meetingsByHour[9] > 5) {
        patterns.push({
          pattern: 'Frequent 9 AM meetings',
          frequency: 'Daily'
        });
      }

      // Summary
      const summary = `You have ${analytics.totalMeetings} meetings (${analytics.totalHours.toFixed(1)} hours) with ${analytics.focusTimeAvailable.toFixed(1)} hours of focus time available.`;

      return {
        summary,
        recommendations,
        patterns,
        overbooked,
        focusTimeScore,
        meetingEfficiencyScore: Math.max(0, efficiencyScore)
      };

    } catch (error) {
      console.error('Error getting calendar insights:', error);
      return {
        summary: 'Unable to generate insights',
        recommendations: [],
        patterns: [],
        overbooked: false,
        focusTimeScore: 50,
        meetingEfficiencyScore: 50
      };
    }
  }

  /**
   * AI FEATURE: Suggest best meeting time across multiple timezones
   */
  suggestTimeZones(attendees: Array<{ email: string; timezone: string }>, proposedTime: string): TimeZoneSuggestion[] {
    const suggestions: TimeZoneSuggestion[] = [];
    const proposedDate = new Date(proposedTime);

    for (const attendee of attendees) {
      // Simplified timezone conversion (in production, use a proper timezone library)
      const offsetMap: Record<string, number> = {
        'America/New_York': -5,
        'America/Chicago': -6,
        'America/Denver': -7,
        'America/Los_Angeles': -8,
        'Europe/London': 0,
        'Europe/Paris': 1,
        'Asia/Tokyo': 9,
        'Asia/Shanghai': 8,
        'Australia/Sydney': 11
      };

      const offset = offsetMap[attendee.timezone] || 0;
      const localDate = new Date(proposedDate.getTime() + offset * 60 * 60 * 1000);
      const localHour = localDate.getHours();

      suggestions.push({
        timezone: attendee.timezone,
        localTime: localDate.toISOString(),
        offset: `UTC${offset >= 0 ? '+' : ''}${offset}`,
        isDuringWorkHours: localHour >= 9 && localHour < 17
      });
    }

    return suggestions;
  }

  /**
   * AI FEATURE: Get meeting prep suggestions
   */
  async getMeetingPrepSuggestions(userId: string, lookaheadHours: number = 24): Promise<MeetingPrepSuggestion[]> {
    try {
      const now = new Date();
      const endTime = new Date(now.getTime() + lookaheadHours * 60 * 60 * 1000);

      const upcomingEvents = await this.listEvents({
        organizer: userId,
        startDate: now.toISOString(),
        endDate: endTime.toISOString(),
        limit: 100
      });

      const suggestions: MeetingPrepSuggestion[] = [];

      for (const event of upcomingEvents) {
        const prepTasks: string[] = [];
        const relatedDocuments: string[] = [];
        const attendeeInfo: Array<{ email: string; recentInteractions: number; responseRate: string }> = [];

        // Generate prep tasks based on event type
        if (event.eventType === 'meeting') {
          prepTasks.push('Review meeting agenda');
          prepTasks.push('Prepare any presentation materials');
          prepTasks.push('Test video conferencing link');
        }

        if (event.eventType === 'call') {
          prepTasks.push('Review call notes from last discussion');
          prepTasks.push('Prepare questions or talking points');
        }

        if (event.attendees && event.attendees.length > 0) {
          prepTasks.push(`Review profiles of ${event.attendees.length} attendees`);

          // Stub: would pull real interaction data
          for (const attendee of event.attendees.slice(0, 5)) {
            attendeeInfo.push({
              email: attendee.email,
              recentInteractions: Math.floor(Math.random() * 10),
              responseRate: '85%'
            });
          }
        }

        // Check for related documents (stub - would integrate with document system)
        if (event.relatedRecordId) {
          relatedDocuments.push(`Document: ${event.relatedRecordId}`);
        }

        suggestions.push({
          eventId: event.eventId || '',
          title: event.title,
          startTime: event.startTime,
          prepTasks,
          relatedDocuments,
          attendeeInfo
        });
      }

      return suggestions;

    } catch (error) {
      console.error('Error getting meeting prep suggestions:', error);
      return [];
    }
  }

  /**
   * AI FEATURE: Calculate travel time between events
   */
  calculateTravelTime(fromLocation: string, toLocation: string, mode: 'driving' | 'walking' | 'transit' | 'flying' = 'driving'): TravelTime {
    // Stub implementation - would integrate with Google Maps API or similar
    const baseDurations: Record<string, number> = {
      'driving': 30,
      'walking': 60,
      'transit': 45,
      'flying': 180
    };

    return {
      from: fromLocation,
      to: toLocation,
      duration: baseDurations[mode],
      mode
    };
  }

  /**
   * AI FEATURE: Auto-block focus time based on calendar patterns
   */
  async suggestFocusTimeBlocks(userId: string, hoursPerWeek: number = 10): Promise<CalendarEvent[]> {
    try {
      const analytics = await this.getMeetingAnalytics({ userId });
      const focusBlocks: CalendarEvent[] = [];

      // Find least busy days
      const dayScores: Record<string, number> = {
        'Monday': 0, 'Tuesday': 0, 'Wednesday': 0, 'Thursday': 0, 'Friday': 0
      };

      for (const [day, count] of Object.entries(analytics.meetingsByDayOfWeek)) {
        if (day in dayScores) {
          dayScores[day] = count;
        }
      }

      const sortedDays = Object.entries(dayScores).sort((a, b) => a[1] - b[1]);

      // Create 2-hour focus blocks on least busy days
      const blocksNeeded = Math.ceil(hoursPerWeek / 2);
      let blocksCreated = 0;

      for (const [day] of sortedDays) {
        if (blocksCreated >= blocksNeeded) break;

        // Suggest morning focus block (9-11 AM)
        const dayIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(day);
        const nextOccurrence = new Date();
        const currentDay = nextOccurrence.getDay();
        let daysUntil = dayIndex - currentDay;
        if (daysUntil <= 0) daysUntil += 7;
        nextOccurrence.setDate(nextOccurrence.getDate() + daysUntil);
        nextOccurrence.setHours(9, 0, 0, 0);

        const endTime = new Date(nextOccurrence.getTime() + 2 * 60 * 60 * 1000);

        focusBlocks.push({
          title: 'Focus Time (AI Suggested)',
          description: 'Protected time for deep work',
          eventType: 'personal',
          startTime: nextOccurrence.toISOString(),
          endTime: endTime.toISOString(),
          allDay: false,
          status: 'tentative',
          visibility: 'public',
          metadata: {
            aiGenerated: true,
            reason: `Suggested based on low meeting density on ${day}s`
          }
        });

        blocksCreated++;
      }

      return focusBlocks;

    } catch (error) {
      console.error('Error suggesting focus time blocks:', error);
      return [];
    }
  }

  /**
   * AI FEATURE: Detect scheduling conflicts and suggest resolutions
   */
  async detectConflictsAndSuggestResolutions(userId: string): Promise<Array<{
    conflict: { event1: CalendarEvent; event2: CalendarEvent };
    suggestions: string[];
  }>> {
    try {
      const events = await this.listEvents({
        organizer: userId,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        limit: 1000
      });

      const conflicts: Array<{
        conflict: { event1: CalendarEvent; event2: CalendarEvent };
        suggestions: string[];
      }> = [];

      // Check for overlapping events
      for (let i = 0; i < events.length; i++) {
        for (let j = i + 1; j < events.length; j++) {
          const event1 = events[i];
          const event2 = events[j];

          const start1 = new Date(event1.startTime);
          const end1 = new Date(event1.endTime);
          const start2 = new Date(event2.startTime);
          const end2 = new Date(event2.endTime);

          // Check for overlap
          if (start1 < end2 && end1 > start2) {
            const suggestions: string[] = [];

            // Suggest moving lower priority event
            if (event1.status === 'tentative' && event2.status === 'confirmed') {
              suggestions.push(`Reschedule "${event1.title}" to avoid conflict`);
            } else if (event2.status === 'tentative' && event1.status === 'confirmed') {
              suggestions.push(`Reschedule "${event2.title}" to avoid conflict`);
            } else {
              suggestions.push(`Review and reschedule one of these events`);
            }

            // Suggest alternative times
            suggestions.push('Find alternative time using smart scheduling');
            suggestions.push('Decline one event if not critical');

            conflicts.push({
              conflict: { event1, event2 },
              suggestions
            });
          }
        }
      }

      return conflicts;

    } catch (error) {
      console.error('Error detecting conflicts:', error);
      return [];
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.eventsCache.clear();
    this.calendarsCache.clear();
    console.log('Calendar cache cleared');
  }
}

export default new CalendarService();
