import Airtable from 'airtable';

const base = new Airtable({ apiKey: process.env.AIRTABLE_PAT }).base(process.env.AIRTABLE_BASE_ID!);

// Type definitions
export type EventType =
  | 'conference'
  | 'webinar'
  | 'workshop'
  | 'seminar'
  | 'networking'
  | 'trade-show'
  | 'product-launch'
  | 'training'
  | 'fundraiser'
  | 'other';
export type EventStatus =
  | 'draft'
  | 'published'
  | 'registration-open'
  | 'registration-closed'
  | 'in-progress'
  | 'completed'
  | 'cancelled'
  | 'postponed';
export type EventFormat = 'in-person' | 'virtual' | 'hybrid';
export type RegistrationStatus = 'pending' | 'confirmed' | 'waitlisted' | 'cancelled' | 'attended' | 'no-show';
export type TicketType = 'free' | 'paid' | 'donation' | 'vip' | 'early-bird' | 'group' | 'student' | 'member';
export type AttendeeCheckInStatus = 'not-checked-in' | 'checked-in' | 'checked-out';
export type SessionStatus = 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
export type SpeakerRole = 'keynote' | 'speaker' | 'panelist' | 'moderator' | 'workshop-leader' | 'host';
export type VenueType = 'conference-center' | 'hotel' | 'auditorium' | 'office' | 'outdoor' | 'virtual' | 'hybrid';
export type FeedbackRating = 1 | 2 | 3 | 4 | 5;

export interface Event {
  id: string;
  eventNumber: string; // EVT-XXXX-XXXX
  name: string;
  description?: string;
  eventType: EventType;
  format: EventFormat;
  status: EventStatus;
  startDate: string;
  endDate: string;
  timezone: string;
  organizerId?: string;
  organizerName?: string;
  organizerEmail?: string;
  capacity?: number;
  registrationCount?: number;
  attendeeCount?: number;
  waitlistCount?: number;
  registrationStartDate?: string;
  registrationEndDate?: string;
  earlyBirdDeadline?: string;
  venueId?: string;
  venueName?: string;
  bannerUrl?: string;
  websiteUrl?: string;
  tags?: string[];
  isPublic?: boolean;
  requiresApproval?: boolean;
  allowWaitlist?: boolean;
  sendReminders?: boolean;
  currency?: string;
  totalRevenue?: number;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
}

export interface Venue {
  id: string;
  venueNumber: string; // VEN-XXXX-XXXX
  name: string;
  venueType: VenueType;
  description?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  capacity?: number;
  rooms?: Array<{
    name: string;
    capacity: number;
    features?: string[];
  }>;
  amenities?: string[];
  parkingInfo?: string;
  accessibilityInfo?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  websiteUrl?: string;
  virtualPlatform?: string;
  virtualMeetingUrl?: string;
  isActive?: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Registration {
  id: string;
  registrationNumber: string; // REG-XXXX-XXXX
  eventId: string;
  eventName?: string;
  status: RegistrationStatus;
  attendeeId?: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone?: string;
  ticketType: TicketType;
  ticketPrice?: number;
  currency?: string;
  quantity?: number;
  totalAmount?: number;
  paymentStatus?: 'pending' | 'paid' | 'refunded' | 'failed';
  paymentMethod?: string;
  paymentTransactionId?: string;
  discountCode?: string;
  discountAmount?: number;
  customFields?: Record<string, any>;
  dietaryRestrictions?: string;
  accessibilityNeeds?: string;
  emergencyContact?: {
    name: string;
    phone: string;
    relationship?: string;
  };
  checkInStatus?: AttendeeCheckInStatus;
  checkInTime?: string;
  badgeNumber?: string;
  badgePrinted?: boolean;
  registeredBy?: string;
  registrationSource?: string;
  confirmationSentAt?: string;
  remindersSentCount?: number;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  cancelledAt?: string;
  cancelReason?: string;
}

export interface Session {
  id: string;
  sessionNumber: string; // SES-XXXX-XXXX
  eventId: string;
  eventName?: string;
  title: string;
  description?: string;
  sessionType?: string;
  status: SessionStatus;
  startTime: string;
  endTime: string;
  duration?: number; // minutes
  venueId?: string;
  venueName?: string;
  roomName?: string;
  capacity?: number;
  registeredCount?: number;
  attendeeCount?: number;
  speakerIds?: string[];
  speakers?: Array<{
    speakerId: string;
    speakerName: string;
    role: SpeakerRole;
  }>;
  track?: string;
  level?: string; // beginner, intermediate, advanced
  tags?: string[];
  materials?: Array<{
    name: string;
    url: string;
    type: string;
  }>;
  recordingUrl?: string;
  slidesUrl?: string;
  isRecorded?: boolean;
  requiresRegistration?: boolean;
  isFull?: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Speaker {
  id: string;
  speakerNumber: string; // SPK-XXXX-XXXX
  name: string;
  email: string;
  phone?: string;
  title?: string;
  organization?: string;
  bio?: string;
  photoUrl?: string;
  websiteUrl?: string;
  linkedinUrl?: string;
  twitterHandle?: string;
  expertise?: string[];
  eventIds?: string[];
  sessionIds?: string[];
  speakerRole?: SpeakerRole;
  travelRequired?: boolean;
  accommodationRequired?: boolean;
  speakerFee?: number;
  currency?: string;
  paymentStatus?: 'pending' | 'paid' | 'not-applicable';
  availabilityNotes?: string;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface EventTicket {
  id: string;
  ticketNumber: string; // TKT-XXXX-XXXX
  eventId: string;
  eventName?: string;
  name: string;
  description?: string;
  ticketType: TicketType;
  price: number;
  currency?: string;
  quantity?: number;
  quantitySold?: number;
  quantityAvailable?: number;
  salesStartDate?: string;
  salesEndDate?: string;
  isActive?: boolean;
  minPurchase?: number;
  maxPurchase?: number;
  includesBenefits?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface EventFeedback {
  id: string;
  feedbackNumber: string; // FDB-XXXX-XXXX
  eventId: string;
  eventName?: string;
  sessionId?: string;
  sessionTitle?: string;
  attendeeId?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  overallRating?: FeedbackRating;
  contentRating?: FeedbackRating;
  speakerRating?: FeedbackRating;
  venueRating?: FeedbackRating;
  organizationRating?: FeedbackRating;
  comments?: string;
  suggestions?: string;
  wouldRecommend?: boolean;
  wouldAttendAgain?: boolean;
  customResponses?: Record<string, any>;
  submittedAt: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface CheckIn {
  id: string;
  checkInNumber: string; // CHK-XXXX-XXXX
  eventId: string;
  eventName?: string;
  registrationId: string;
  registrationNumber?: string;
  attendeeId?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  checkInTime: string;
  checkInMethod?: string; // manual, qr-code, nfc, self-service
  checkInLocation?: string;
  checkInBy?: string;
  checkOutTime?: string;
  badgeNumber?: string;
  materialsDistributed?: string[];
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface EventSchedule {
  id: string;
  scheduleNumber: string; // SCH-XXXX-XXXX
  eventId: string;
  eventName?: string;
  date: string;
  timeSlots: Array<{
    startTime: string;
    endTime: string;
    sessionId?: string;
    sessionTitle?: string;
    type: string; // session, break, meal, networking, registration
    venueId?: string;
    venueName?: string;
    roomName?: string;
  }>;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

// Service class
class EventsService {
  private eventsTable = base(process.env.AIRTABLE_TABLE_EVENTS || 'Events');
  private venuesTable = base(process.env.AIRTABLE_TABLE_VENUES || 'Venues');
  private registrationsTable = base(process.env.AIRTABLE_TABLE_EVENT_REGISTRATIONS || 'EventRegistrations');
  private sessionsTable = base(process.env.AIRTABLE_TABLE_SESSIONS || 'Sessions');
  private speakersTable = base(process.env.AIRTABLE_TABLE_SPEAKERS || 'Speakers');
  private ticketsTable = base(process.env.AIRTABLE_TABLE_EVENT_TICKETS || 'EventTickets');
  private feedbackTable = base(process.env.AIRTABLE_TABLE_EVENT_FEEDBACK || 'EventFeedback');
  private checkInsTable = base(process.env.AIRTABLE_TABLE_CHECK_INS || 'CheckIns');
  private schedulesTable = base(process.env.AIRTABLE_TABLE_EVENT_SCHEDULES || 'EventSchedules');

  private generateEventNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `EVT-${timestamp}-${random}`;
  }

  private generateVenueNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `VEN-${timestamp}-${random}`;
  }

  private generateRegistrationNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `REG-${timestamp}-${random}`;
  }

  private generateSessionNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SES-${timestamp}-${random}`;
  }

  private generateSpeakerNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SPK-${timestamp}-${random}`;
  }

  private generateTicketNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TKT-${timestamp}-${random}`;
  }

  private generateFeedbackNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `FDB-${timestamp}-${random}`;
  }

  private generateCheckInNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `CHK-${timestamp}-${random}`;
  }

  private generateScheduleNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SCH-${timestamp}-${random}`;
  }

  private generateBadgeNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 4).toUpperCase();
    return `BDG-${timestamp}-${random}`;
  }

  // Event management
  async createEvent(params: {
    name: string;
    description?: string;
    eventType: EventType;
    format: EventFormat;
    startDate: string;
    endDate: string;
    timezone: string;
    organizerId?: string;
    organizerName?: string;
    organizerEmail?: string;
    capacity?: number;
    registrationStartDate?: string;
    registrationEndDate?: string;
    earlyBirdDeadline?: string;
    venueId?: string;
    venueName?: string;
    bannerUrl?: string;
    websiteUrl?: string;
    tags?: string[];
    isPublic?: boolean;
    requiresApproval?: boolean;
    allowWaitlist?: boolean;
    sendReminders?: boolean;
    currency?: string;
    metadata?: Record<string, any>;
  }): Promise<Event> {
    const eventNumber = this.generateEventNumber();
    const now = new Date().toISOString();

    const record = await this.eventsTable.create({
      eventNumber,
      name: params.name,
      description: params.description || '',
      eventType: params.eventType,
      format: params.format,
      status: 'draft',
      startDate: params.startDate,
      endDate: params.endDate,
      timezone: params.timezone,
      organizerId: params.organizerId || '',
      organizerName: params.organizerName || '',
      organizerEmail: params.organizerEmail || '',
      capacity: params.capacity || 0,
      registrationCount: 0,
      attendeeCount: 0,
      waitlistCount: 0,
      registrationStartDate: params.registrationStartDate || '',
      registrationEndDate: params.registrationEndDate || '',
      earlyBirdDeadline: params.earlyBirdDeadline || '',
      venueId: params.venueId || '',
      venueName: params.venueName || '',
      bannerUrl: params.bannerUrl || '',
      websiteUrl: params.websiteUrl || '',
      tags: params.tags ? JSON.stringify(params.tags) : '[]',
      isPublic: params.isPublic ?? true,
      requiresApproval: params.requiresApproval ?? false,
      allowWaitlist: params.allowWaitlist ?? true,
      sendReminders: params.sendReminders ?? true,
      currency: params.currency || 'USD',
      totalRevenue: 0,
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapEventRecord(record);
  }

  async listEvents(filters?: {
    status?: EventStatus;
    eventType?: EventType;
    format?: EventFormat;
    organizerId?: string;
    startDate?: string;
    endDate?: string;
    isPublic?: boolean;
    limit?: number;
  }): Promise<Event[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.eventType) {
      conditions.push(`{eventType} = '${filters.eventType}'`);
    }
    if (filters?.format) {
      conditions.push(`{format} = '${filters.format}'`);
    }
    if (filters?.organizerId) {
      conditions.push(`{organizerId} = '${filters.organizerId}'`);
    }
    if (filters?.startDate) {
      conditions.push(`IS_AFTER({startDate}, '${filters.startDate}')`);
    }
    if (filters?.endDate) {
      conditions.push(`IS_BEFORE({endDate}, '${filters.endDate}')`);
    }
    if (filters?.isPublic !== undefined) {
      conditions.push(`{isPublic} = ${filters.isPublic ? 1 : 0}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.eventsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'startDate', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapEventRecord);
  }

  async getEvent(eventId: string): Promise<Event | null> {
    try {
      const record = await this.eventsTable.find(eventId);
      return this.mapEventRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async updateEvent(eventId: string, updates: Partial<Event>): Promise<Event> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.tags) {
      updateFields.tags = JSON.stringify(updates.tags);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.eventsTable.update(eventId, updateFields);
    return this.mapEventRecord(record);
  }

  async publishEvent(eventId: string): Promise<Event> {
    const record = await this.eventsTable.update(eventId, {
      status: 'published',
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return this.mapEventRecord(record);
  }

  async cancelEvent(eventId: string, reason: string): Promise<Event> {
    const record = await this.eventsTable.update(eventId, {
      status: 'cancelled',
      cancelReason: reason,
      cancelledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return this.mapEventRecord(record);
  }

  // Venue management
  async createVenue(params: {
    name: string;
    venueType: VenueType;
    description?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    coordinates?: {
      latitude: number;
      longitude: number;
    };
    capacity?: number;
    rooms?: Array<{
      name: string;
      capacity: number;
      features?: string[];
    }>;
    amenities?: string[];
    parkingInfo?: string;
    accessibilityInfo?: string;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    websiteUrl?: string;
    virtualPlatform?: string;
    virtualMeetingUrl?: string;
    metadata?: Record<string, any>;
  }): Promise<Venue> {
    const venueNumber = this.generateVenueNumber();
    const now = new Date().toISOString();

    const record = await this.venuesTable.create({
      venueNumber,
      name: params.name,
      venueType: params.venueType,
      description: params.description || '',
      address: params.address ? JSON.stringify(params.address) : '{}',
      coordinates: params.coordinates ? JSON.stringify(params.coordinates) : '{}',
      capacity: params.capacity || 0,
      rooms: params.rooms ? JSON.stringify(params.rooms) : '[]',
      amenities: params.amenities ? JSON.stringify(params.amenities) : '[]',
      parkingInfo: params.parkingInfo || '',
      accessibilityInfo: params.accessibilityInfo || '',
      contactName: params.contactName || '',
      contactEmail: params.contactEmail || '',
      contactPhone: params.contactPhone || '',
      websiteUrl: params.websiteUrl || '',
      virtualPlatform: params.virtualPlatform || '',
      virtualMeetingUrl: params.virtualMeetingUrl || '',
      isActive: true,
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapVenueRecord(record);
  }

  async listVenues(filters?: { venueType?: VenueType; isActive?: boolean; limit?: number }): Promise<Venue[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.venueType) {
      conditions.push(`{venueType} = '${filters.venueType}'`);
    }
    if (filters?.isActive !== undefined) {
      conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.venuesTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapVenueRecord);
  }

  async updateVenue(venueId: string, updates: Partial<Venue>): Promise<Venue> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.address) {
      updateFields.address = JSON.stringify(updates.address);
    }
    if (updates.coordinates) {
      updateFields.coordinates = JSON.stringify(updates.coordinates);
    }
    if (updates.rooms) {
      updateFields.rooms = JSON.stringify(updates.rooms);
    }
    if (updates.amenities) {
      updateFields.amenities = JSON.stringify(updates.amenities);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.venuesTable.update(venueId, updateFields);
    return this.mapVenueRecord(record);
  }

  // Registration management
  async createRegistration(params: {
    eventId: string;
    eventName?: string;
    attendeeName: string;
    attendeeEmail: string;
    attendeePhone?: string;
    attendeeId?: string;
    ticketType: TicketType;
    ticketPrice?: number;
    currency?: string;
    quantity?: number;
    discountCode?: string;
    discountAmount?: number;
    customFields?: Record<string, any>;
    dietaryRestrictions?: string;
    accessibilityNeeds?: string;
    emergencyContact?: {
      name: string;
      phone: string;
      relationship?: string;
    };
    registeredBy?: string;
    registrationSource?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<Registration> {
    const registrationNumber = this.generateRegistrationNumber();
    const badgeNumber = this.generateBadgeNumber();
    const now = new Date().toISOString();

    const quantity = params.quantity || 1;
    const ticketPrice = params.ticketPrice || 0;
    const discountAmount = params.discountAmount || 0;
    const totalAmount = ticketPrice * quantity - discountAmount;

    const record = await this.registrationsTable.create({
      registrationNumber,
      eventId: params.eventId,
      eventName: params.eventName || '',
      status: 'confirmed',
      attendeeId: params.attendeeId || '',
      attendeeName: params.attendeeName,
      attendeeEmail: params.attendeeEmail,
      attendeePhone: params.attendeePhone || '',
      ticketType: params.ticketType,
      ticketPrice,
      currency: params.currency || 'USD',
      quantity,
      totalAmount,
      paymentStatus: ticketPrice > 0 ? 'pending' : 'paid',
      discountCode: params.discountCode || '',
      discountAmount,
      customFields: params.customFields ? JSON.stringify(params.customFields) : '{}',
      dietaryRestrictions: params.dietaryRestrictions || '',
      accessibilityNeeds: params.accessibilityNeeds || '',
      emergencyContact: params.emergencyContact ? JSON.stringify(params.emergencyContact) : '{}',
      checkInStatus: 'not-checked-in',
      badgeNumber,
      badgePrinted: false,
      registeredBy: params.registeredBy || '',
      registrationSource: params.registrationSource || 'web',
      confirmationSentAt: now,
      remindersSentCount: 0,
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    // Update event registration count
    const event = await this.getEvent(params.eventId);
    if (event) {
      await this.updateEvent(params.eventId, {
        registrationCount: (event.registrationCount || 0) + 1,
      });
    }

    return this.mapRegistrationRecord(record);
  }

  async listRegistrations(filters?: {
    eventId?: string;
    status?: RegistrationStatus;
    ticketType?: TicketType;
    attendeeEmail?: string;
    checkInStatus?: AttendeeCheckInStatus;
    limit?: number;
  }): Promise<Registration[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.eventId) {
      conditions.push(`{eventId} = '${filters.eventId}'`);
    }
    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.ticketType) {
      conditions.push(`{ticketType} = '${filters.ticketType}'`);
    }
    if (filters?.attendeeEmail) {
      conditions.push(`{attendeeEmail} = '${filters.attendeeEmail}'`);
    }
    if (filters?.checkInStatus) {
      conditions.push(`{checkInStatus} = '${filters.checkInStatus}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.registrationsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapRegistrationRecord);
  }

  async updateRegistration(registrationId: string, updates: Partial<Registration>): Promise<Registration> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.customFields) {
      updateFields.customFields = JSON.stringify(updates.customFields);
    }
    if (updates.emergencyContact) {
      updateFields.emergencyContact = JSON.stringify(updates.emergencyContact);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.registrationsTable.update(registrationId, updateFields);
    return this.mapRegistrationRecord(record);
  }

  async cancelRegistration(registrationId: string, reason: string): Promise<Registration> {
    const record = await this.registrationsTable.update(registrationId, {
      status: 'cancelled',
      cancelReason: reason,
      cancelledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Update event registration count
    const registration = this.mapRegistrationRecord(record);
    const event = await this.getEvent(registration.eventId);
    if (event && event.registrationCount && event.registrationCount > 0) {
      await this.updateEvent(registration.eventId, {
        registrationCount: event.registrationCount - 1,
      });
    }

    return registration;
  }

  // Session management
  async createSession(params: {
    eventId: string;
    eventName?: string;
    title: string;
    description?: string;
    sessionType?: string;
    startTime: string;
    endTime: string;
    duration?: number;
    venueId?: string;
    venueName?: string;
    roomName?: string;
    capacity?: number;
    speakerIds?: string[];
    speakers?: Array<{
      speakerId: string;
      speakerName: string;
      role: SpeakerRole;
    }>;
    track?: string;
    level?: string;
    tags?: string[];
    materials?: Array<{
      name: string;
      url: string;
      type: string;
    }>;
    isRecorded?: boolean;
    requiresRegistration?: boolean;
    metadata?: Record<string, any>;
  }): Promise<Session> {
    const sessionNumber = this.generateSessionNumber();
    const now = new Date().toISOString();

    const record = await this.sessionsTable.create({
      sessionNumber,
      eventId: params.eventId,
      eventName: params.eventName || '',
      title: params.title,
      description: params.description || '',
      sessionType: params.sessionType || '',
      status: 'scheduled',
      startTime: params.startTime,
      endTime: params.endTime,
      duration: params.duration || 0,
      venueId: params.venueId || '',
      venueName: params.venueName || '',
      roomName: params.roomName || '',
      capacity: params.capacity || 0,
      registeredCount: 0,
      attendeeCount: 0,
      speakerIds: params.speakerIds ? JSON.stringify(params.speakerIds) : '[]',
      speakers: params.speakers ? JSON.stringify(params.speakers) : '[]',
      track: params.track || '',
      level: params.level || '',
      tags: params.tags ? JSON.stringify(params.tags) : '[]',
      materials: params.materials ? JSON.stringify(params.materials) : '[]',
      isRecorded: params.isRecorded ?? false,
      requiresRegistration: params.requiresRegistration ?? false,
      isFull: false,
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapSessionRecord(record);
  }

  async listSessions(filters?: {
    eventId?: string;
    status?: SessionStatus;
    venueId?: string;
    speakerId?: string;
    track?: string;
    level?: string;
    limit?: number;
  }): Promise<Session[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.eventId) {
      conditions.push(`{eventId} = '${filters.eventId}'`);
    }
    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.venueId) {
      conditions.push(`{venueId} = '${filters.venueId}'`);
    }
    if (filters?.track) {
      conditions.push(`{track} = '${filters.track}'`);
    }
    if (filters?.level) {
      conditions.push(`{level} = '${filters.level}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.sessionsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'startTime', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapSessionRecord);
  }

  async updateSession(sessionId: string, updates: Partial<Session>): Promise<Session> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.speakerIds) {
      updateFields.speakerIds = JSON.stringify(updates.speakerIds);
    }
    if (updates.speakers) {
      updateFields.speakers = JSON.stringify(updates.speakers);
    }
    if (updates.tags) {
      updateFields.tags = JSON.stringify(updates.tags);
    }
    if (updates.materials) {
      updateFields.materials = JSON.stringify(updates.materials);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.sessionsTable.update(sessionId, updateFields);
    return this.mapSessionRecord(record);
  }

  // Speaker management
  async createSpeaker(params: {
    name: string;
    email: string;
    phone?: string;
    title?: string;
    organization?: string;
    bio?: string;
    photoUrl?: string;
    websiteUrl?: string;
    linkedinUrl?: string;
    twitterHandle?: string;
    expertise?: string[];
    speakerRole?: SpeakerRole;
    travelRequired?: boolean;
    accommodationRequired?: boolean;
    speakerFee?: number;
    currency?: string;
    availabilityNotes?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<Speaker> {
    const speakerNumber = this.generateSpeakerNumber();
    const now = new Date().toISOString();

    const record = await this.speakersTable.create({
      speakerNumber,
      name: params.name,
      email: params.email,
      phone: params.phone || '',
      title: params.title || '',
      organization: params.organization || '',
      bio: params.bio || '',
      photoUrl: params.photoUrl || '',
      websiteUrl: params.websiteUrl || '',
      linkedinUrl: params.linkedinUrl || '',
      twitterHandle: params.twitterHandle || '',
      expertise: params.expertise ? JSON.stringify(params.expertise) : '[]',
      eventIds: '[]',
      sessionIds: '[]',
      speakerRole: params.speakerRole || 'speaker',
      travelRequired: params.travelRequired ?? false,
      accommodationRequired: params.accommodationRequired ?? false,
      speakerFee: params.speakerFee || 0,
      currency: params.currency || 'USD',
      paymentStatus: params.speakerFee && params.speakerFee > 0 ? 'pending' : 'not-applicable',
      availabilityNotes: params.availabilityNotes || '',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapSpeakerRecord(record);
  }

  async listSpeakers(filters?: { eventId?: string; expertise?: string; limit?: number }): Promise<Speaker[]> {
    const records = await this.speakersTable
      .select({
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapSpeakerRecord);
  }

  async updateSpeaker(speakerId: string, updates: Partial<Speaker>): Promise<Speaker> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.expertise) {
      updateFields.expertise = JSON.stringify(updates.expertise);
    }
    if (updates.eventIds) {
      updateFields.eventIds = JSON.stringify(updates.eventIds);
    }
    if (updates.sessionIds) {
      updateFields.sessionIds = JSON.stringify(updates.sessionIds);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.speakersTable.update(speakerId, updateFields);
    return this.mapSpeakerRecord(record);
  }

  // Ticket management
  async createTicket(params: {
    eventId: string;
    eventName?: string;
    name: string;
    description?: string;
    ticketType: TicketType;
    price: number;
    currency?: string;
    quantity?: number;
    salesStartDate?: string;
    salesEndDate?: string;
    minPurchase?: number;
    maxPurchase?: number;
    includesBenefits?: string[];
    metadata?: Record<string, any>;
  }): Promise<EventTicket> {
    const ticketNumber = this.generateTicketNumber();
    const now = new Date().toISOString();

    const record = await this.ticketsTable.create({
      ticketNumber,
      eventId: params.eventId,
      eventName: params.eventName || '',
      name: params.name,
      description: params.description || '',
      ticketType: params.ticketType,
      price: params.price,
      currency: params.currency || 'USD',
      quantity: params.quantity || 0,
      quantitySold: 0,
      quantityAvailable: params.quantity || 0,
      salesStartDate: params.salesStartDate || '',
      salesEndDate: params.salesEndDate || '',
      isActive: true,
      minPurchase: params.minPurchase || 1,
      maxPurchase: params.maxPurchase || 10,
      includesBenefits: params.includesBenefits ? JSON.stringify(params.includesBenefits) : '[]',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapTicketRecord(record);
  }

  async listTickets(filters?: {
    eventId?: string;
    ticketType?: TicketType;
    isActive?: boolean;
    limit?: number;
  }): Promise<EventTicket[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.eventId) {
      conditions.push(`{eventId} = '${filters.eventId}'`);
    }
    if (filters?.ticketType) {
      conditions.push(`{ticketType} = '${filters.ticketType}'`);
    }
    if (filters?.isActive !== undefined) {
      conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.ticketsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'price', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapTicketRecord);
  }

  // Check-in management
  async checkInAttendee(params: {
    eventId: string;
    eventName?: string;
    registrationId: string;
    registrationNumber?: string;
    attendeeId?: string;
    attendeeName?: string;
    attendeeEmail?: string;
    checkInMethod?: string;
    checkInLocation?: string;
    checkInBy?: string;
    materialsDistributed?: string[];
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<CheckIn> {
    const checkInNumber = this.generateCheckInNumber();
    const now = new Date().toISOString();

    // Update registration check-in status
    await this.updateRegistration(params.registrationId, {
      checkInStatus: 'checked-in',
      checkInTime: now,
    });

    const record = await this.checkInsTable.create({
      checkInNumber,
      eventId: params.eventId,
      eventName: params.eventName || '',
      registrationId: params.registrationId,
      registrationNumber: params.registrationNumber || '',
      attendeeId: params.attendeeId || '',
      attendeeName: params.attendeeName || '',
      attendeeEmail: params.attendeeEmail || '',
      checkInTime: now,
      checkInMethod: params.checkInMethod || 'manual',
      checkInLocation: params.checkInLocation || '',
      checkInBy: params.checkInBy || '',
      materialsDistributed: params.materialsDistributed ? JSON.stringify(params.materialsDistributed) : '[]',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
    });

    // Update event attendee count
    const event = await this.getEvent(params.eventId);
    if (event) {
      await this.updateEvent(params.eventId, {
        attendeeCount: (event.attendeeCount || 0) + 1,
      });
    }

    return this.mapCheckInRecord(record);
  }

  async listCheckIns(filters?: {
    eventId?: string;
    registrationId?: string;
    checkInMethod?: string;
    limit?: number;
  }): Promise<CheckIn[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.eventId) {
      conditions.push(`{eventId} = '${filters.eventId}'`);
    }
    if (filters?.registrationId) {
      conditions.push(`{registrationId} = '${filters.registrationId}'`);
    }
    if (filters?.checkInMethod) {
      conditions.push(`{checkInMethod} = '${filters.checkInMethod}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.checkInsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'checkInTime', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapCheckInRecord);
  }

  // Feedback management
  async createFeedback(params: {
    eventId: string;
    eventName?: string;
    sessionId?: string;
    sessionTitle?: string;
    attendeeId?: string;
    attendeeName?: string;
    attendeeEmail?: string;
    overallRating?: FeedbackRating;
    contentRating?: FeedbackRating;
    speakerRating?: FeedbackRating;
    venueRating?: FeedbackRating;
    organizationRating?: FeedbackRating;
    comments?: string;
    suggestions?: string;
    wouldRecommend?: boolean;
    wouldAttendAgain?: boolean;
    customResponses?: Record<string, any>;
    metadata?: Record<string, any>;
  }): Promise<EventFeedback> {
    const feedbackNumber = this.generateFeedbackNumber();
    const now = new Date().toISOString();

    const record = await this.feedbackTable.create({
      feedbackNumber,
      eventId: params.eventId,
      eventName: params.eventName || '',
      sessionId: params.sessionId || '',
      sessionTitle: params.sessionTitle || '',
      attendeeId: params.attendeeId || '',
      attendeeName: params.attendeeName || '',
      attendeeEmail: params.attendeeEmail || '',
      overallRating: params.overallRating || 0,
      contentRating: params.contentRating || 0,
      speakerRating: params.speakerRating || 0,
      venueRating: params.venueRating || 0,
      organizationRating: params.organizationRating || 0,
      comments: params.comments || '',
      suggestions: params.suggestions || '',
      wouldRecommend: params.wouldRecommend ?? true,
      wouldAttendAgain: params.wouldAttendAgain ?? true,
      customResponses: params.customResponses ? JSON.stringify(params.customResponses) : '{}',
      submittedAt: now,
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
    });

    return this.mapFeedbackRecord(record);
  }

  async listFeedback(filters?: {
    eventId?: string;
    sessionId?: string;
    minRating?: FeedbackRating;
    limit?: number;
  }): Promise<EventFeedback[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.eventId) {
      conditions.push(`{eventId} = '${filters.eventId}'`);
    }
    if (filters?.sessionId) {
      conditions.push(`{sessionId} = '${filters.sessionId}'`);
    }
    if (filters?.minRating) {
      conditions.push(`{overallRating} >= ${filters.minRating}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.feedbackTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'submittedAt', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapFeedbackRecord);
  }

  // Schedule management
  async createSchedule(params: {
    eventId: string;
    eventName?: string;
    date: string;
    timeSlots: Array<{
      startTime: string;
      endTime: string;
      sessionId?: string;
      sessionTitle?: string;
      type: string;
      venueId?: string;
      venueName?: string;
      roomName?: string;
    }>;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<EventSchedule> {
    const scheduleNumber = this.generateScheduleNumber();
    const now = new Date().toISOString();

    const record = await this.schedulesTable.create({
      scheduleNumber,
      eventId: params.eventId,
      eventName: params.eventName || '',
      date: params.date,
      timeSlots: JSON.stringify(params.timeSlots),
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapScheduleRecord(record);
  }

  async listSchedules(filters?: { eventId?: string; date?: string; limit?: number }): Promise<EventSchedule[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.eventId) {
      conditions.push(`{eventId} = '${filters.eventId}'`);
    }
    if (filters?.date) {
      conditions.push(`{date} = '${filters.date}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.schedulesTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'date', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapScheduleRecord);
  }

  // Statistics
  async getEventStats(eventId: string): Promise<{
    totalRegistrations: number;
    confirmedRegistrations: number;
    cancelledRegistrations: number;
    totalAttendees: number;
    checkInRate: number;
    totalRevenue: number;
    averageTicketPrice: number;
    sessionsCount: number;
    speakersCount: number;
    feedbackCount: number;
    averageRating: number;
  }> {
    const registrations = await this.listRegistrations({ eventId, limit: 1000 });
    const sessions = await this.listSessions({ eventId, limit: 1000 });
    const feedback = await this.listFeedback({ eventId, limit: 1000 });
    const checkIns = await this.listCheckIns({ eventId, limit: 1000 });

    const totalRegistrations = registrations.length;
    const confirmedRegistrations = registrations.filter(r => r.status === 'confirmed').length;
    const cancelledRegistrations = registrations.filter(r => r.status === 'cancelled').length;
    const totalAttendees = checkIns.length;
    const checkInRate = confirmedRegistrations > 0 ? (totalAttendees / confirmedRegistrations) * 100 : 0;

    const totalRevenue = registrations
      .filter(r => r.status === 'confirmed')
      .reduce((sum, r) => sum + (r.totalAmount || 0), 0);
    const averageTicketPrice = confirmedRegistrations > 0 ? totalRevenue / confirmedRegistrations : 0;

    const sessionsCount = sessions.length;
    const speakersCount = new Set(sessions.flatMap(s => s.speakerIds || [])).size;

    const feedbackCount = feedback.length;
    const averageRating =
      feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.overallRating || 0), 0) / feedbackCount : 0;

    return {
      totalRegistrations,
      confirmedRegistrations,
      cancelledRegistrations,
      totalAttendees,
      checkInRate: Math.round(checkInRate * 100) / 100,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      averageTicketPrice: Math.round(averageTicketPrice * 100) / 100,
      sessionsCount,
      speakersCount,
      feedbackCount,
      averageRating: Math.round(averageRating * 100) / 100,
    };
  }

  // Mapping functions
  private mapEventRecord(record: any): Event {
    return {
      id: record.id,
      eventNumber: record.fields.eventNumber || '',
      name: record.fields.name || '',
      description: record.fields.description || '',
      eventType: record.fields.eventType || 'other',
      format: record.fields.format || 'in-person',
      status: record.fields.status || 'draft',
      startDate: record.fields.startDate || '',
      endDate: record.fields.endDate || '',
      timezone: record.fields.timezone || 'UTC',
      organizerId: record.fields.organizerId || '',
      organizerName: record.fields.organizerName || '',
      organizerEmail: record.fields.organizerEmail || '',
      capacity: record.fields.capacity || 0,
      registrationCount: record.fields.registrationCount || 0,
      attendeeCount: record.fields.attendeeCount || 0,
      waitlistCount: record.fields.waitlistCount || 0,
      registrationStartDate: record.fields.registrationStartDate || '',
      registrationEndDate: record.fields.registrationEndDate || '',
      earlyBirdDeadline: record.fields.earlyBirdDeadline || '',
      venueId: record.fields.venueId || '',
      venueName: record.fields.venueName || '',
      bannerUrl: record.fields.bannerUrl || '',
      websiteUrl: record.fields.websiteUrl || '',
      tags: record.fields.tags ? JSON.parse(record.fields.tags) : [],
      isPublic: record.fields.isPublic ?? true,
      requiresApproval: record.fields.requiresApproval ?? false,
      allowWaitlist: record.fields.allowWaitlist ?? true,
      sendReminders: record.fields.sendReminders ?? true,
      currency: record.fields.currency || 'USD',
      totalRevenue: record.fields.totalRevenue || 0,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
      publishedAt: record.fields.publishedAt || '',
      cancelledAt: record.fields.cancelledAt || '',
      cancelReason: record.fields.cancelReason || '',
    };
  }

  private mapVenueRecord(record: any): Venue {
    return {
      id: record.id,
      venueNumber: record.fields.venueNumber || '',
      name: record.fields.name || '',
      venueType: record.fields.venueType || 'conference-center',
      description: record.fields.description || '',
      address: record.fields.address ? JSON.parse(record.fields.address) : {},
      coordinates: record.fields.coordinates ? JSON.parse(record.fields.coordinates) : undefined,
      capacity: record.fields.capacity || 0,
      rooms: record.fields.rooms ? JSON.parse(record.fields.rooms) : [],
      amenities: record.fields.amenities ? JSON.parse(record.fields.amenities) : [],
      parkingInfo: record.fields.parkingInfo || '',
      accessibilityInfo: record.fields.accessibilityInfo || '',
      contactName: record.fields.contactName || '',
      contactEmail: record.fields.contactEmail || '',
      contactPhone: record.fields.contactPhone || '',
      websiteUrl: record.fields.websiteUrl || '',
      virtualPlatform: record.fields.virtualPlatform || '',
      virtualMeetingUrl: record.fields.virtualMeetingUrl || '',
      isActive: record.fields.isActive ?? true,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapRegistrationRecord(record: any): Registration {
    return {
      id: record.id,
      registrationNumber: record.fields.registrationNumber || '',
      eventId: record.fields.eventId || '',
      eventName: record.fields.eventName || '',
      status: record.fields.status || 'confirmed',
      attendeeId: record.fields.attendeeId || '',
      attendeeName: record.fields.attendeeName || '',
      attendeeEmail: record.fields.attendeeEmail || '',
      attendeePhone: record.fields.attendeePhone || '',
      ticketType: record.fields.ticketType || 'free',
      ticketPrice: record.fields.ticketPrice || 0,
      currency: record.fields.currency || 'USD',
      quantity: record.fields.quantity || 1,
      totalAmount: record.fields.totalAmount || 0,
      paymentStatus: record.fields.paymentStatus || 'pending',
      paymentMethod: record.fields.paymentMethod || '',
      paymentTransactionId: record.fields.paymentTransactionId || '',
      discountCode: record.fields.discountCode || '',
      discountAmount: record.fields.discountAmount || 0,
      customFields: record.fields.customFields ? JSON.parse(record.fields.customFields) : {},
      dietaryRestrictions: record.fields.dietaryRestrictions || '',
      accessibilityNeeds: record.fields.accessibilityNeeds || '',
      emergencyContact: record.fields.emergencyContact ? JSON.parse(record.fields.emergencyContact) : undefined,
      checkInStatus: record.fields.checkInStatus || 'not-checked-in',
      checkInTime: record.fields.checkInTime || '',
      badgeNumber: record.fields.badgeNumber || '',
      badgePrinted: record.fields.badgePrinted ?? false,
      registeredBy: record.fields.registeredBy || '',
      registrationSource: record.fields.registrationSource || '',
      confirmationSentAt: record.fields.confirmationSentAt || '',
      remindersSentCount: record.fields.remindersSentCount || 0,
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
      cancelledAt: record.fields.cancelledAt || '',
      cancelReason: record.fields.cancelReason || '',
    };
  }

  private mapSessionRecord(record: any): Session {
    return {
      id: record.id,
      sessionNumber: record.fields.sessionNumber || '',
      eventId: record.fields.eventId || '',
      eventName: record.fields.eventName || '',
      title: record.fields.title || '',
      description: record.fields.description || '',
      sessionType: record.fields.sessionType || '',
      status: record.fields.status || 'scheduled',
      startTime: record.fields.startTime || '',
      endTime: record.fields.endTime || '',
      duration: record.fields.duration || 0,
      venueId: record.fields.venueId || '',
      venueName: record.fields.venueName || '',
      roomName: record.fields.roomName || '',
      capacity: record.fields.capacity || 0,
      registeredCount: record.fields.registeredCount || 0,
      attendeeCount: record.fields.attendeeCount || 0,
      speakerIds: record.fields.speakerIds ? JSON.parse(record.fields.speakerIds) : [],
      speakers: record.fields.speakers ? JSON.parse(record.fields.speakers) : [],
      track: record.fields.track || '',
      level: record.fields.level || '',
      tags: record.fields.tags ? JSON.parse(record.fields.tags) : [],
      materials: record.fields.materials ? JSON.parse(record.fields.materials) : [],
      recordingUrl: record.fields.recordingUrl || '',
      slidesUrl: record.fields.slidesUrl || '',
      isRecorded: record.fields.isRecorded ?? false,
      requiresRegistration: record.fields.requiresRegistration ?? false,
      isFull: record.fields.isFull ?? false,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapSpeakerRecord(record: any): Speaker {
    return {
      id: record.id,
      speakerNumber: record.fields.speakerNumber || '',
      name: record.fields.name || '',
      email: record.fields.email || '',
      phone: record.fields.phone || '',
      title: record.fields.title || '',
      organization: record.fields.organization || '',
      bio: record.fields.bio || '',
      photoUrl: record.fields.photoUrl || '',
      websiteUrl: record.fields.websiteUrl || '',
      linkedinUrl: record.fields.linkedinUrl || '',
      twitterHandle: record.fields.twitterHandle || '',
      expertise: record.fields.expertise ? JSON.parse(record.fields.expertise) : [],
      eventIds: record.fields.eventIds ? JSON.parse(record.fields.eventIds) : [],
      sessionIds: record.fields.sessionIds ? JSON.parse(record.fields.sessionIds) : [],
      speakerRole: record.fields.speakerRole || 'speaker',
      travelRequired: record.fields.travelRequired ?? false,
      accommodationRequired: record.fields.accommodationRequired ?? false,
      speakerFee: record.fields.speakerFee || 0,
      currency: record.fields.currency || 'USD',
      paymentStatus: record.fields.paymentStatus || 'not-applicable',
      availabilityNotes: record.fields.availabilityNotes || '',
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapTicketRecord(record: any): EventTicket {
    return {
      id: record.id,
      ticketNumber: record.fields.ticketNumber || '',
      eventId: record.fields.eventId || '',
      eventName: record.fields.eventName || '',
      name: record.fields.name || '',
      description: record.fields.description || '',
      ticketType: record.fields.ticketType || 'free',
      price: record.fields.price || 0,
      currency: record.fields.currency || 'USD',
      quantity: record.fields.quantity || 0,
      quantitySold: record.fields.quantitySold || 0,
      quantityAvailable: record.fields.quantityAvailable || 0,
      salesStartDate: record.fields.salesStartDate || '',
      salesEndDate: record.fields.salesEndDate || '',
      isActive: record.fields.isActive ?? true,
      minPurchase: record.fields.minPurchase || 1,
      maxPurchase: record.fields.maxPurchase || 10,
      includesBenefits: record.fields.includesBenefits ? JSON.parse(record.fields.includesBenefits) : [],
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapFeedbackRecord(record: any): EventFeedback {
    return {
      id: record.id,
      feedbackNumber: record.fields.feedbackNumber || '',
      eventId: record.fields.eventId || '',
      eventName: record.fields.eventName || '',
      sessionId: record.fields.sessionId || '',
      sessionTitle: record.fields.sessionTitle || '',
      attendeeId: record.fields.attendeeId || '',
      attendeeName: record.fields.attendeeName || '',
      attendeeEmail: record.fields.attendeeEmail || '',
      overallRating: record.fields.overallRating || 0,
      contentRating: record.fields.contentRating || 0,
      speakerRating: record.fields.speakerRating || 0,
      venueRating: record.fields.venueRating || 0,
      organizationRating: record.fields.organizationRating || 0,
      comments: record.fields.comments || '',
      suggestions: record.fields.suggestions || '',
      wouldRecommend: record.fields.wouldRecommend ?? true,
      wouldAttendAgain: record.fields.wouldAttendAgain ?? true,
      customResponses: record.fields.customResponses ? JSON.parse(record.fields.customResponses) : {},
      submittedAt: record.fields.submittedAt || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
    };
  }

  private mapCheckInRecord(record: any): CheckIn {
    return {
      id: record.id,
      checkInNumber: record.fields.checkInNumber || '',
      eventId: record.fields.eventId || '',
      eventName: record.fields.eventName || '',
      registrationId: record.fields.registrationId || '',
      registrationNumber: record.fields.registrationNumber || '',
      attendeeId: record.fields.attendeeId || '',
      attendeeName: record.fields.attendeeName || '',
      attendeeEmail: record.fields.attendeeEmail || '',
      checkInTime: record.fields.checkInTime || '',
      checkInMethod: record.fields.checkInMethod || '',
      checkInLocation: record.fields.checkInLocation || '',
      checkInBy: record.fields.checkInBy || '',
      checkOutTime: record.fields.checkOutTime || '',
      badgeNumber: record.fields.badgeNumber || '',
      materialsDistributed: record.fields.materialsDistributed ? JSON.parse(record.fields.materialsDistributed) : [],
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
    };
  }

  private mapScheduleRecord(record: any): EventSchedule {
    return {
      id: record.id,
      scheduleNumber: record.fields.scheduleNumber || '',
      eventId: record.fields.eventId || '',
      eventName: record.fields.eventName || '',
      date: record.fields.date || '',
      timeSlots: record.fields.timeSlots ? JSON.parse(record.fields.timeSlots) : [],
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }
}

export const eventsService = new EventsService();
