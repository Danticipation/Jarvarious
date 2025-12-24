import Airtable from 'airtable';
import type { FieldSet, Records } from 'airtable';

const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID!);

// Types and Interfaces
export type AppointmentStatus =
  | 'scheduled'
  | 'confirmed'
  | 'in-progress'
  | 'completed'
  | 'cancelled'
  | 'no-show'
  | 'rescheduled';
export type AppointmentType =
  | 'consultation'
  | 'meeting'
  | 'service'
  | 'interview'
  | 'demo'
  | 'training'
  | 'follow-up'
  | 'other';
export type RecurrencePattern = 'none' | 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';
export type ReminderType = 'email' | 'sms' | 'push' | 'in-app';
export type BookingSource = 'web' | 'mobile' | 'phone' | 'walk-in' | 'api' | 'staff';

export interface Appointment {
  id: string;
  appointmentNumber: string;
  title: string;
  description?: string;
  type: AppointmentType;
  status: AppointmentStatus;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  assignedTo?: string; // Staff/provider ID
  assignedToName?: string;
  startTime: string; // ISO datetime
  endTime: string; // ISO datetime
  duration: number; // minutes
  timezone: string;
  location?: string;
  locationDetails?: {
    type?: 'in-person' | 'virtual' | 'phone';
    address?: string;
    room?: string;
    meetingLink?: string;
    phoneNumber?: string;
  };
  recurrence?: {
    pattern: RecurrencePattern;
    interval: number; // e.g., every 2 weeks
    endDate?: string;
    occurrences?: number;
  };
  parentAppointmentId?: string; // For recurring appointments
  resources?: string[]; // Room, equipment, etc.
  notes?: string;
  internalNotes?: string;
  reminders?: Reminder[];
  bookingSource: BookingSource;
  bookingDate: string;
  bookedBy?: string;
  cancellationReason?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  rescheduledFrom?: string; // Original appointment ID
  noShowReason?: string;
  checkedInAt?: string;
  completedAt?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  appointmentId: string;
  type: ReminderType;
  scheduledTime: string;
  sentAt?: string;
  status: 'pending' | 'sent' | 'failed';
  recipient: string;
  message?: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  id: string;
  providerId: string;
  providerName?: string;
  dayOfWeek: number; // 0 = Sunday, 6 = Saturday
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
  slotDuration: number; // minutes
  maxBookings: number;
  isRecurring: boolean;
  specificDate?: string; // For one-time availability
  location?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlockedTime {
  id: string;
  providerId: string;
  startTime: string;
  endTime: string;
  reason: string;
  isRecurring: boolean;
  recurrencePattern?: RecurrencePattern;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  appointmentType: AppointmentType;
  preferredProviderId?: string;
  preferredTimeSlots?: {
    dayOfWeek?: number;
    startTime?: string;
    endTime?: string;
  }[];
  requestedDate?: string;
  priority: number;
  status: 'active' | 'notified' | 'booked' | 'expired' | 'cancelled';
  notes?: string;
  addedAt: string;
  notifiedAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentStats {
  totalAppointments: number;
  byStatus: Record<AppointmentStatus, number>;
  byType: Record<AppointmentType, number>;
  noShowRate: number;
  cancellationRate: number;
  averageDuration: number;
  upcomingAppointments: number;
  completedToday: number;
}

class AppointmentsService {
  private base: Airtable.Base;

  constructor() {
    this.base = base;
  }

  // Generate appointment number
  private generateAppointmentNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `APT-${timestamp}-${random}`;
  }

  // Format appointment record
  private formatAppointmentRecord(record: any): Appointment {
    const fields = record.fields;
    return {
      id: record.id,
      appointmentNumber: fields['Appointment Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'],
      type: fields['Type'] || 'consultation',
      status: fields['Status'] || 'scheduled',
      customerId: fields['Customer ID'] || '',
      customerName: fields['Customer Name'],
      customerEmail: fields['Customer Email'],
      customerPhone: fields['Customer Phone'],
      assignedTo: fields['Assigned To'],
      assignedToName: fields['Assigned To Name'],
      startTime: fields['Start Time'] || '',
      endTime: fields['End Time'] || '',
      duration: fields['Duration'] || 30,
      timezone: fields['Timezone'] || 'UTC',
      location: fields['Location'],
      locationDetails: fields['Location Details'] ? JSON.parse(fields['Location Details']) : undefined,
      recurrence: fields['Recurrence'] ? JSON.parse(fields['Recurrence']) : undefined,
      parentAppointmentId: fields['Parent Appointment ID'],
      resources: fields['Resources'] ? JSON.parse(fields['Resources']) : undefined,
      notes: fields['Notes'],
      internalNotes: fields['Internal Notes'],
      reminders: fields['Reminders'] ? JSON.parse(fields['Reminders']) : undefined,
      bookingSource: fields['Booking Source'] || 'web',
      bookingDate: fields['Booking Date'] || '',
      bookedBy: fields['Booked By'],
      cancellationReason: fields['Cancellation Reason'],
      cancelledBy: fields['Cancelled By'],
      cancelledAt: fields['Cancelled At'],
      rescheduledFrom: fields['Rescheduled From'],
      noShowReason: fields['No Show Reason'],
      checkedInAt: fields['Checked In At'],
      completedAt: fields['Completed At'],
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined,
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString(),
    };
  }

  private formatAvailabilityRecord(record: any): AvailabilitySlot {
    const fields = record.fields;
    return {
      id: record.id,
      providerId: fields['Provider ID'] || '',
      providerName: fields['Provider Name'],
      dayOfWeek: fields['Day of Week'] || 0,
      startTime: fields['Start Time'] || '09:00',
      endTime: fields['End Time'] || '17:00',
      slotDuration: fields['Slot Duration'] || 30,
      maxBookings: fields['Max Bookings'] || 1,
      isRecurring: fields['Is Recurring'] !== false,
      specificDate: fields['Specific Date'],
      location: fields['Location'],
      isActive: fields['Is Active'] !== false,
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString(),
    };
  }

  private formatWaitlistRecord(record: any): WaitlistEntry {
    const fields = record.fields;
    return {
      id: record.id,
      customerId: fields['Customer ID'] || '',
      customerName: fields['Customer Name'] || '',
      customerEmail: fields['Customer Email'],
      customerPhone: fields['Customer Phone'],
      appointmentType: fields['Appointment Type'] || 'consultation',
      preferredProviderId: fields['Preferred Provider ID'],
      preferredTimeSlots: fields['Preferred Time Slots'] ? JSON.parse(fields['Preferred Time Slots']) : undefined,
      requestedDate: fields['Requested Date'],
      priority: fields['Priority'] || 0,
      status: fields['Status'] || 'active',
      notes: fields['Notes'],
      addedAt: fields['Added At'] || new Date().toISOString(),
      notifiedAt: fields['Notified At'],
      expiresAt: fields['Expires At'],
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString(),
    };
  }

  // Create appointment
  async createAppointment(params: {
    title: string;
    description?: string;
    type: AppointmentType;
    customerId: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    assignedTo?: string;
    assignedToName?: string;
    startTime: string;
    endTime: string;
    duration?: number;
    timezone?: string;
    location?: string;
    locationDetails?: any;
    recurrence?: any;
    resources?: string[];
    notes?: string;
    internalNotes?: string;
    bookingSource?: BookingSource;
    bookedBy?: string;
    metadata?: Record<string, any>;
  }): Promise<Appointment> {
    const now = new Date().toISOString();
    const appointmentNumber = this.generateAppointmentNumber();

    // Calculate duration if not provided
    const duration = params.duration || this.calculateDuration(params.startTime, params.endTime);

    const record = await this.base('Appointments').create({
      'Appointment Number': appointmentNumber,
      Title: params.title,
      Description: params.description,
      Type: params.type,
      Status: 'scheduled',
      'Customer ID': params.customerId,
      'Customer Name': params.customerName,
      'Customer Email': params.customerEmail,
      'Customer Phone': params.customerPhone,
      'Assigned To': params.assignedTo,
      'Assigned To Name': params.assignedToName,
      'Start Time': params.startTime,
      'End Time': params.endTime,
      Duration: duration,
      Timezone: params.timezone || 'UTC',
      Location: params.location,
      'Location Details': params.locationDetails ? JSON.stringify(params.locationDetails) : undefined,
      Recurrence: params.recurrence ? JSON.stringify(params.recurrence) : undefined,
      Resources: params.resources ? JSON.stringify(params.resources) : undefined,
      Notes: params.notes,
      'Internal Notes': params.internalNotes,
      'Booking Source': params.bookingSource || 'web',
      'Booking Date': now,
      'Booked By': params.bookedBy,
      Metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      'Created At': now,
      'Updated At': now,
    });

    // Create recurring appointments if needed
    if (params.recurrence && params.recurrence.pattern !== 'none') {
      await this.createRecurringAppointments(record.id, params);
    }

    return this.formatAppointmentRecord(record);
  }

  // Calculate duration in minutes
  private calculateDuration(startTime: string, endTime: string): number {
    const start = new Date(startTime);
    const end = new Date(endTime);
    return Math.round((end.getTime() - start.getTime()) / (1000 * 60));
  }

  // Create recurring appointments
  private async createRecurringAppointments(parentId: string, params: any): Promise<void> {
    const { recurrence, startTime, endTime, ...baseParams } = params;
    const occurrences = recurrence.occurrences || 10; // Default to 10 occurrences
    const now = new Date().toISOString();

    for (let i = 1; i < occurrences; i++) {
      const nextStart = this.calculateNextOccurrence(startTime, recurrence.pattern, recurrence.interval * i);
      const nextEnd = this.calculateNextOccurrence(endTime, recurrence.pattern, recurrence.interval * i);

      // Check if we've passed the end date
      if (recurrence.endDate && nextStart > recurrence.endDate) {
        break;
      }

      await this.base('Appointments').create({
        'Appointment Number': this.generateAppointmentNumber(),
        Title: baseParams.title,
        Description: baseParams.description,
        Type: baseParams.type,
        Status: 'scheduled',
        'Customer ID': baseParams.customerId,
        'Customer Name': baseParams.customerName,
        'Customer Email': baseParams.customerEmail,
        'Customer Phone': baseParams.customerPhone,
        'Assigned To': baseParams.assignedTo,
        'Assigned To Name': baseParams.assignedToName,
        'Start Time': nextStart,
        'End Time': nextEnd,
        Duration: this.calculateDuration(nextStart, nextEnd),
        Timezone: baseParams.timezone || 'UTC',
        Location: baseParams.location,
        'Parent Appointment ID': parentId,
        Resources: baseParams.resources ? JSON.stringify(baseParams.resources) : undefined,
        Notes: baseParams.notes,
        'Internal Notes': baseParams.internalNotes,
        'Booking Source': baseParams.bookingSource || 'web',
        'Booking Date': now,
        'Created At': now,
        'Updated At': now,
      });
    }
  }

  // Calculate next occurrence based on pattern
  private calculateNextOccurrence(datetime: string, pattern: RecurrencePattern, multiplier: number): string {
    const date = new Date(datetime);

    switch (pattern) {
      case 'daily':
        date.setDate(date.getDate() + multiplier);
        break;
      case 'weekly':
        date.setDate(date.getDate() + 7 * multiplier);
        break;
      case 'biweekly':
        date.setDate(date.getDate() + 14 * multiplier);
        break;
      case 'monthly':
        date.setMonth(date.getMonth() + multiplier);
        break;
      case 'yearly':
        date.setFullYear(date.getFullYear() + multiplier);
        break;
      default:
        break;
    }

    return date.toISOString();
  }

  // Get appointment by ID
  async getAppointment(appointmentId: string): Promise<Appointment | null> {
    try {
      const record = await this.base('Appointments').find(appointmentId);
      return this.formatAppointmentRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  // List appointments
  async listAppointments(filters?: {
    status?: AppointmentStatus;
    type?: AppointmentType;
    customerId?: string;
    assignedTo?: string;
    startDate?: string;
    endDate?: string;
    bookingSource?: BookingSource;
    limit?: number;
  }): Promise<Appointment[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }
    if (filters?.type) {
      conditions.push(`{Type} = '${filters.type}'`);
    }
    if (filters?.customerId) {
      conditions.push(`{Customer ID} = '${filters.customerId}'`);
    }
    if (filters?.assignedTo) {
      conditions.push(`{Assigned To} = '${filters.assignedTo}'`);
    }
    if (filters?.startDate) {
      conditions.push(`{Start Time} >= '${filters.startDate}'`);
    }
    if (filters?.endDate) {
      conditions.push(`{End Time} <= '${filters.endDate}'`);
    }
    if (filters?.bookingSource) {
      conditions.push(`{Booking Source} = '${filters.bookingSource}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Appointments')
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'Start Time', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatAppointmentRecord(record));
  }

  // Update appointment
  async updateAppointment(appointmentId: string, updates: Partial<Appointment>): Promise<Appointment> {
    const updateFields: any = {
      'Updated At': new Date().toISOString(),
    };

    if (updates.title !== undefined) updateFields['Title'] = updates.title;
    if (updates.description !== undefined) updateFields['Description'] = updates.description;
    if (updates.type !== undefined) updateFields['Type'] = updates.type;
    if (updates.status !== undefined) updateFields['Status'] = updates.status;
    if (updates.assignedTo !== undefined) updateFields['Assigned To'] = updates.assignedTo;
    if (updates.assignedToName !== undefined) updateFields['Assigned To Name'] = updates.assignedToName;
    if (updates.startTime !== undefined) updateFields['Start Time'] = updates.startTime;
    if (updates.endTime !== undefined) updateFields['End Time'] = updates.endTime;
    if (updates.duration !== undefined) updateFields['Duration'] = updates.duration;
    if (updates.location !== undefined) updateFields['Location'] = updates.location;
    if (updates.locationDetails !== undefined)
      updateFields['Location Details'] = JSON.stringify(updates.locationDetails);
    if (updates.notes !== undefined) updateFields['Notes'] = updates.notes;
    if (updates.internalNotes !== undefined) updateFields['Internal Notes'] = updates.internalNotes;
    if (updates.metadata !== undefined) updateFields['Metadata'] = JSON.stringify(updates.metadata);

    const record = await this.base('Appointments').update(appointmentId, updateFields);
    return this.formatAppointmentRecord(record);
  }

  // Confirm appointment
  async confirmAppointment(appointmentId: string, confirmedBy?: string): Promise<Appointment> {
    return this.updateAppointment(appointmentId, {
      status: 'confirmed',
      metadata: { confirmedBy, confirmedAt: new Date().toISOString() },
    });
  }

  // Check in for appointment
  async checkInAppointment(appointmentId: string): Promise<Appointment> {
    const updateFields = {
      Status: 'in-progress',
      'Checked In At': new Date().toISOString(),
      'Updated At': new Date().toISOString(),
    };

    const record = await this.base('Appointments').update(appointmentId, updateFields);
    return this.formatAppointmentRecord(record);
  }

  // Complete appointment
  async completeAppointment(appointmentId: string, notes?: string): Promise<Appointment> {
    const now = new Date().toISOString();
    const updateFields: any = {
      Status: 'completed',
      'Completed At': now,
      'Updated At': now,
    };

    if (notes) {
      updateFields['Notes'] = notes;
    }

    const record = await this.base('Appointments').update(appointmentId, updateFields);
    return this.formatAppointmentRecord(record);
  }

  // Cancel appointment
  async cancelAppointment(
    appointmentId: string,
    params: {
      reason: string;
      cancelledBy: string;
      notifyCustomer?: boolean;
    }
  ): Promise<Appointment> {
    const now = new Date().toISOString();
    const updateFields = {
      Status: 'cancelled' as AppointmentStatus,
      'Cancellation Reason': params.reason,
      'Cancelled By': params.cancelledBy,
      'Cancelled At': now,
      'Updated At': now,
    };

    const record = await this.base('Appointments').update(appointmentId, updateFields);

    // TODO: Send notification if requested
    if (params.notifyCustomer) {
      // Implement notification logic
    }

    return this.formatAppointmentRecord(record);
  }

  // Reschedule appointment
  async rescheduleAppointment(
    appointmentId: string,
    params: {
      newStartTime: string;
      newEndTime: string;
      reason?: string;
      rescheduledBy?: string;
    }
  ): Promise<Appointment> {
    const originalAppointment = await this.getAppointment(appointmentId);
    if (!originalAppointment) {
      throw new Error('Appointment not found');
    }

    // Mark original as rescheduled
    await this.base('Appointments').update(appointmentId, {
      Status: 'rescheduled',
      'Updated At': new Date().toISOString(),
    });

    // Create new appointment
    const newAppointment = await this.createAppointment({
      ...originalAppointment,
      startTime: params.newStartTime,
      endTime: params.newEndTime,
      metadata: {
        ...originalAppointment.metadata,
        rescheduledFrom: appointmentId,
        rescheduleReason: params.reason,
        rescheduledBy: params.rescheduledBy,
      },
    });

    return newAppointment;
  }

  // Mark as no-show
  async markNoShow(appointmentId: string, reason?: string): Promise<Appointment> {
    const updateFields = {
      Status: 'no-show' as AppointmentStatus,
      'No Show Reason': reason,
      'Updated At': new Date().toISOString(),
    };

    const record = await this.base('Appointments').update(appointmentId, updateFields);
    return this.formatAppointmentRecord(record);
  }

  // Delete appointment
  async deleteAppointment(appointmentId: string): Promise<void> {
    await this.base('Appointments').destroy(appointmentId);
  }

  // Availability Management
  async createAvailabilitySlot(params: {
    providerId: string;
    providerName?: string;
    dayOfWeek?: number;
    startTime: string;
    endTime: string;
    slotDuration?: number;
    maxBookings?: number;
    isRecurring?: boolean;
    specificDate?: string;
    location?: string;
  }): Promise<AvailabilitySlot> {
    const now = new Date().toISOString();

    const record = await this.base('Availability Slots').create({
      'Provider ID': params.providerId,
      'Provider Name': params.providerName,
      'Day of Week': params.dayOfWeek,
      'Start Time': params.startTime,
      'End Time': params.endTime,
      'Slot Duration': params.slotDuration || 30,
      'Max Bookings': params.maxBookings || 1,
      'Is Recurring': params.isRecurring !== false,
      'Specific Date': params.specificDate,
      Location: params.location,
      'Is Active': true,
      'Created At': now,
      'Updated At': now,
    });

    return this.formatAvailabilityRecord(record);
  }

  async listAvailableSlots(params: {
    providerId?: string;
    date?: string;
    dayOfWeek?: number;
    location?: string;
  }): Promise<AvailabilitySlot[]> {
    const conditions: string[] = ['{Is Active} = TRUE()'];

    if (params.providerId) {
      conditions.push(`{Provider ID} = '${params.providerId}'`);
    }
    if (params.dayOfWeek !== undefined) {
      conditions.push(`{Day of Week} = ${params.dayOfWeek}`);
    }
    if (params.location) {
      conditions.push(`{Location} = '${params.location}'`);
    }

    const filterFormula = `AND(${conditions.join(', ')})`;

    const records = await this.base('Availability Slots').select({ filterByFormula: filterFormula }).all();

    return records.map(record => this.formatAvailabilityRecord(record));
  }

  async blockTime(params: {
    providerId: string;
    startTime: string;
    endTime: string;
    reason: string;
    isRecurring?: boolean;
    recurrencePattern?: RecurrencePattern;
  }): Promise<BlockedTime> {
    const now = new Date().toISOString();

    const record = await this.base('Blocked Times').create({
      'Provider ID': params.providerId,
      'Start Time': params.startTime,
      'End Time': params.endTime,
      Reason: params.reason,
      'Is Recurring': params.isRecurring || false,
      'Recurrence Pattern': params.recurrencePattern,
      'Created At': now,
    });

    const fields = record.fields as any;
    return {
      id: record.id,
      providerId: (fields['Provider ID'] || '') as string,
      startTime: (fields['Start Time'] || '') as string,
      endTime: (fields['End Time'] || '') as string,
      reason: (fields['Reason'] || '') as string,
      isRecurring: (fields['Is Recurring'] || false) as boolean,
      recurrencePattern: fields['Recurrence Pattern'] as any,
      createdAt: (fields['Created At'] || now) as string,
    };
  }

  // Waitlist Management
  async addToWaitlist(params: {
    customerId: string;
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    appointmentType: AppointmentType;
    preferredProviderId?: string;
    preferredTimeSlots?: any[];
    requestedDate?: string;
    priority?: number;
    notes?: string;
    expiresAt?: string;
  }): Promise<WaitlistEntry> {
    const now = new Date().toISOString();

    const record = await this.base('Waitlist').create({
      'Customer ID': params.customerId,
      'Customer Name': params.customerName,
      'Customer Email': params.customerEmail,
      'Customer Phone': params.customerPhone,
      'Appointment Type': params.appointmentType,
      'Preferred Provider ID': params.preferredProviderId,
      'Preferred Time Slots': params.preferredTimeSlots ? JSON.stringify(params.preferredTimeSlots) : undefined,
      'Requested Date': params.requestedDate,
      Priority: params.priority || 0,
      Status: 'active',
      Notes: params.notes,
      'Added At': now,
      'Expires At': params.expiresAt,
      'Created At': now,
      'Updated At': now,
    });

    return this.formatWaitlistRecord(record);
  }

  async listWaitlist(filters?: {
    status?: string;
    appointmentType?: AppointmentType;
    preferredProviderId?: string;
  }): Promise<WaitlistEntry[]> {
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }
    if (filters?.appointmentType) {
      conditions.push(`{Appointment Type} = '${filters.appointmentType}'`);
    }
    if (filters?.preferredProviderId) {
      conditions.push(`{Preferred Provider ID} = '${filters.preferredProviderId}'`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Waitlist')
      .select({
        filterByFormula: filterFormula,
        sort: [
          { field: 'Priority', direction: 'desc' },
          { field: 'Added At', direction: 'asc' },
        ],
      })
      .all();

    return records.map(record => this.formatWaitlistRecord(record));
  }

  async notifyWaitlistEntry(entryId: string): Promise<WaitlistEntry> {
    const updateFields = {
      Status: 'notified',
      'Notified At': new Date().toISOString(),
      'Updated At': new Date().toISOString(),
    };

    const record = await this.base('Waitlist').update(entryId, updateFields);
    return this.formatWaitlistRecord(record);
  }

  // Reminders
  async createReminder(params: {
    appointmentId: string;
    type: ReminderType;
    scheduledTime: string;
    recipient: string;
    message?: string;
  }): Promise<Reminder> {
    const now = new Date().toISOString();

    const record = await this.base('Reminders').create({
      'Appointment ID': params.appointmentId,
      Type: params.type,
      'Scheduled Time': params.scheduledTime,
      Status: 'pending',
      Recipient: params.recipient,
      Message: params.message,
      'Created At': now,
    });

    const fields = record.fields as any;
    return {
      id: record.id,
      appointmentId: (fields['Appointment ID'] || '') as string,
      type: (fields['Type'] || 'email') as ReminderType,
      scheduledTime: (fields['Scheduled Time'] || '') as string,
      sentAt: fields['Sent At'] as string | undefined,
      status: (fields['Status'] || 'pending') as 'pending' | 'sent' | 'failed',
      recipient: (fields['Recipient'] || '') as string,
      message: fields['Message'] as string | undefined,
      createdAt: (fields['Created At'] || now) as string,
    };
  }

  async listReminders(appointmentId?: string): Promise<Reminder[]> {
    const filterFormula = appointmentId ? `{Appointment ID} = '${appointmentId}'` : undefined;

    const records = await this.base('Reminders')
      .select({
        filterByFormula: filterFormula,
        sort: [{ field: 'Scheduled Time', direction: 'asc' }],
      })
      .all();

    return records.map(record => {
      const fields = record.fields;
      return {
        id: record.id,
        appointmentId: fields['Appointment ID'] || '',
        type: fields['Type'] || 'email',
        scheduledTime: fields['Scheduled Time'] || '',
        sentAt: fields['Sent At'],
        status: fields['Status'] || 'pending',
        recipient: fields['Recipient'] || '',
        message: fields['Message'],
        createdAt: fields['Created At'] || new Date().toISOString(),
      };
    });
  }

  // Statistics
  async getAppointmentStats(filters?: {
    startDate?: string;
    endDate?: string;
    providerId?: string;
  }): Promise<AppointmentStats> {
    const conditions: string[] = [];

    if (filters?.startDate) {
      conditions.push(`{Start Time} >= '${filters.startDate}'`);
    }
    if (filters?.endDate) {
      conditions.push(`{End Time} <= '${filters.endDate}'`);
    }
    if (filters?.providerId) {
      conditions.push(`{Assigned To} = '${filters.providerId}'`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Appointments').select({ filterByFormula: filterFormula }).all();

    const appointments = records.map(record => this.formatAppointmentRecord(record));

    const byStatus: Record<AppointmentStatus, number> = {
      scheduled: 0,
      confirmed: 0,
      'in-progress': 0,
      completed: 0,
      cancelled: 0,
      'no-show': 0,
      rescheduled: 0,
    };

    const byType: Record<AppointmentType, number> = {
      consultation: 0,
      meeting: 0,
      service: 0,
      interview: 0,
      demo: 0,
      training: 0,
      'follow-up': 0,
      other: 0,
    };

    let totalDuration = 0;
    const now = new Date().toISOString();
    let upcomingAppointments = 0;
    let completedToday = 0;
    const today = new Date().toISOString().split('T')[0];

    appointments.forEach(apt => {
      byStatus[apt.status]++;
      byType[apt.type]++;
      totalDuration += apt.duration;

      if (apt.startTime > now) {
        upcomingAppointments++;
      }

      if (apt.status === 'completed' && apt.completedAt?.startsWith(today)) {
        completedToday++;
      }
    });

    const totalAppointments = appointments.length;
    const noShowRate = totalAppointments > 0 ? (byStatus['no-show'] / totalAppointments) * 100 : 0;
    const cancellationRate = totalAppointments > 0 ? (byStatus['cancelled'] / totalAppointments) * 100 : 0;
    const averageDuration = totalAppointments > 0 ? totalDuration / totalAppointments : 0;

    return {
      totalAppointments,
      byStatus,
      byType,
      noShowRate,
      cancellationRate,
      averageDuration,
      upcomingAppointments,
      completedToday,
    };
  }
}

export const appointmentsService = new AppointmentsService();
