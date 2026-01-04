/**
 * LegalFlow Time Entry Service - PostgreSQL/Drizzle Implementation
 * Full time tracking + AI-enhanced features + passive time capture
 *
 * Enterprise features:
 * - Active timers with pause/resume
 * - Voice-to-time entry
 * - AI description generation
 * - AI activity code suggestions
 * - Passive time capture (like Smokeball)
 * - Bulk operations
 * - Productivity analytics
 */

import { db } from '../../db';
import { eq, and, or, desc, asc, sql, between } from 'drizzle-orm';
import {
  legalTimeEntries,
  legalMatters,
  legalInvoices,
  type InsertLegalTimeEntry,
  type LegalTimeEntry,
} from '../../db/schema/legal';
import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// TYPES
// ============================================================================

export interface CreateTimeEntryRequest extends Omit<InsertLegalTimeEntry, 'id' | 'createdAt' | 'updatedAt' | 'amount'> {
  calculateAmount?: boolean;
}

export interface UpdateTimeEntryRequest extends Partial<Omit<InsertLegalTimeEntry, 'id' | 'matterId' | 'createdAt' | 'updatedAt'>> {}

export interface TimeEntrySearchParams {
  matterId?: string;
  userId?: string;
  fromDate?: Date;
  toDate?: Date;
  billable?: boolean;
  billingStatus?: string;
  limit?: number;
  offset?: number;
}

export interface TimerSession {
  id: string;
  matterId: string;
  userId: string;
  description: string;
  startedAt: Date;
  pausedAt?: Date;
  totalPausedSeconds: number;
  isRunning: boolean;
}

export interface VoiceTimeEntryRequest {
  transcript: string;
  userId: string;
  date?: Date;
}

export interface ProductivityMetrics {
  userId: string;
  period: { from: Date; to: Date };
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  utilizationRate: number;
  averageHoursPerDay: number;
  matterBreakdown: Array<{
    matterId: string;
    matterName: string;
    hours: number;
    percentage: number;
  }>;
}

// ============================================================================
// IN-MEMORY TIMER STORAGE (for active timers)
// TODO: Move to Redis for production scale
// ============================================================================

const activeTimers = new Map<string, TimerSession>();

// ============================================================================
// CREATE
// ============================================================================

/**
 * Create a new time entry
 */
export async function createTimeEntry(request: CreateTimeEntryRequest): Promise<LegalTimeEntry> {
  if (!db) throw new Error('Database not initialized');

  // Validate matter exists
  const [matter] = await db
    .select()
    .from(legalMatters)
    .where(eq(legalMatters.id, request.matterId))
    .limit(1);

  if (!matter) {
    throw new Error(`Matter ${request.matterId} not found`);
  }

  // Calculate amount if requested
  let amount = request.amount;
  if (request.calculateAmount !== false && request.rate && request.hours) {
    amount = String(Number(request.rate) * Number(request.hours));
  }

  // Create time entry
  const [entry] = await db
    .insert(legalTimeEntries)
    .values({
      ...request,
      id: uuidv4(),
      amount,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  console.log(`✅ Created time entry: ${entry.hours}h on matter ${entry.matterId}`);

  return entry;
}

/**
 * Bulk create time entries (for imports or batch operations)
 */
export async function bulkCreateTimeEntries(entries: CreateTimeEntryRequest[]): Promise<LegalTimeEntry[]> {
  if (!db) throw new Error('Database not initialized');

  const insertData = entries.map(entry => {
    let amount = entry.amount;
    if (entry.calculateAmount !== false && entry.rate && entry.hours) {
      amount = String(Number(entry.rate) * Number(entry.hours));
    }

    return {
      ...entry,
      id: uuidv4(),
      amount,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  });

  const created = await db
    .insert(legalTimeEntries)
    .values(insertData)
    .returning();

  console.log(`✅ Bulk created ${created.length} time entries`);

  return created;
}

// ============================================================================
// READ
// ============================================================================

/**
 * Get time entry by ID
 */
export async function getTimeEntryById(entryId: string): Promise<LegalTimeEntry | null> {
  if (!db) throw new Error('Database not initialized');

  const [entry] = await db
    .select()
    .from(legalTimeEntries)
    .where(eq(legalTimeEntries.id, entryId))
    .limit(1);

  return entry || null;
}

/**
 * Get time entries with filtering
 */
export async function getTimeEntries(params: TimeEntrySearchParams = {}): Promise<LegalTimeEntry[]> {
  if (!db) throw new Error('Database not initialized');

  const {
    matterId,
    userId,
    fromDate,
    toDate,
    billable,
    billingStatus,
    limit = 100,
    offset = 0,
  } = params;

  const conditions = [];

  if (matterId) {
    conditions.push(eq(legalTimeEntries.matterId, matterId));
  }

  if (userId) {
    conditions.push(eq(legalTimeEntries.userId, userId));
  }

  if (fromDate && toDate) {
    conditions.push(
      between(
        legalTimeEntries.date,
        fromDate.toISOString().split('T')[0],
        toDate.toISOString().split('T')[0]
      )
    );
  }

  if (billable !== undefined) {
    conditions.push(eq(legalTimeEntries.billable, billable));
  }

  if (billingStatus) {
    conditions.push(eq(legalTimeEntries.billingStatus, billingStatus));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  return await db
    .select()
    .from(legalTimeEntries)
    .where(whereClause)
    .orderBy(desc(legalTimeEntries.date))
    .limit(limit)
    .offset(offset);
}

/**
 * Get unbilled time entries for a matter
 */
export async function getUnbilledTimeEntries(matterId: string): Promise<LegalTimeEntry[]> {
  if (!db) throw new Error('Database not initialized');

  return await db
    .select()
    .from(legalTimeEntries)
    .where(
      and(
        eq(legalTimeEntries.matterId, matterId),
        eq(legalTimeEntries.billingStatus, 'unbilled')
      )
    )
    .orderBy(desc(legalTimeEntries.date));
}

// ============================================================================
// UPDATE
// ============================================================================

/**
 * Update a time entry
 */
export async function updateTimeEntry(
  entryId: string,
  request: UpdateTimeEntryRequest
): Promise<LegalTimeEntry> {
  if (!db) throw new Error('Database not initialized');

  // Recalculate amount if rate or hours changed
  let amount = request.amount;
  if (request.rate !== undefined || request.hours !== undefined) {
    const existing = await getTimeEntryById(entryId);
    if (existing) {
      const newRate = request.rate ?? Number(existing.rate);
      const newHours = request.hours ?? Number(existing.hours);
      amount = String(newRate * newHours);
    }
  }

  const [updated] = await db
    .update(legalTimeEntries)
    .set({
      ...request,
      amount: amount ?? request.amount,
      updatedAt: new Date(),
    })
    .where(eq(legalTimeEntries.id, entryId))
    .returning();

  if (!updated) {
    throw new Error(`Time entry ${entryId} not found`);
  }

  console.log(`✅ Updated time entry: ${entryId}`);

  return updated;
}

// ============================================================================
// DELETE
// ============================================================================

/**
 * Delete a time entry (only if unbilled)
 */
export async function deleteTimeEntry(entryId: string): Promise<boolean> {
  if (!db) throw new Error('Database not initialized');

  // Check if entry is billed
  const entry = await getTimeEntryById(entryId);
  if (!entry) {
    throw new Error(`Time entry ${entryId} not found`);
  }

  if (entry.billingStatus !== 'unbilled') {
    throw new Error('Cannot delete billed time entries');
  }

  await db.delete(legalTimeEntries).where(eq(legalTimeEntries.id, entryId));

  console.log(`✅ Deleted time entry: ${entryId}`);

  return true;
}

// ============================================================================
// TIMER FUNCTIONALITY
// ============================================================================

/**
 * Start a timer for time tracking
 */
export async function startTimer(
  matterId: string,
  userId: string,
  description: string
): Promise<TimerSession> {
  if (!db) throw new Error('Database not initialized');

  // Validate matter exists
  const [matter] = await db
    .select()
    .from(legalMatters)
    .where(eq(legalMatters.id, matterId))
    .limit(1);

  if (!matter) {
    throw new Error(`Matter ${matterId} not found`);
  }

  // Check if user already has an active timer
  const existingTimer = Array.from(activeTimers.values()).find(
    t => t.userId === userId && t.isRunning
  );

  if (existingTimer) {
    throw new Error(`Timer already running for matter ${existingTimer.matterId}`);
  }

  const timer: TimerSession = {
    id: uuidv4(),
    matterId,
    userId,
    description,
    startedAt: new Date(),
    totalPausedSeconds: 0,
    isRunning: true,
  };

  activeTimers.set(timer.id, timer);

  console.log(`✅ Started timer for matter ${matterId}`);

  return timer;
}

/**
 * Stop a timer and create time entry
 */
export async function stopTimer(timerId: string): Promise<LegalTimeEntry> {
  const timer = activeTimers.get(timerId);
  if (!timer) {
    throw new Error(`Timer ${timerId} not found`);
  }

  // Calculate elapsed time
  const endTime = new Date();
  const totalSeconds = (endTime.getTime() - timer.startedAt.getTime()) / 1000 - timer.totalPausedSeconds;
  const hours = totalSeconds / 3600;

  // Create time entry
  const entry = await createTimeEntry({
    matterId: timer.matterId,
    userId: timer.userId,
    date: timer.startedAt.toISOString().split('T')[0],
    hours: String(Math.round(hours * 100) / 100), // Round to 2 decimals
    description: timer.description,
    timerStarted: timer.startedAt,
    timerEnded: endTime,
  });

  // Remove timer
  activeTimers.delete(timerId);

  console.log(`✅ Stopped timer and created time entry: ${hours.toFixed(2)}h`);

  return entry;
}

/**
 * Pause a running timer
 */
export async function pauseTimer(timerId: string): Promise<TimerSession> {
  const timer = activeTimers.get(timerId);
  if (!timer) {
    throw new Error(`Timer ${timerId} not found`);
  }

  if (!timer.isRunning) {
    throw new Error('Timer is already paused');
  }

  timer.pausedAt = new Date();
  timer.isRunning = false;

  console.log(`⏸️  Paused timer ${timerId}`);

  return timer;
}

/**
 * Resume a paused timer
 */
export async function resumeTimer(timerId: string): Promise<TimerSession> {
  const timer = activeTimers.get(timerId);
  if (!timer) {
    throw new Error(`Timer ${timerId} not found`);
  }

  if (timer.isRunning) {
    throw new Error('Timer is already running');
  }

  if (timer.pausedAt) {
    const pauseDuration = (new Date().getTime() - timer.pausedAt.getTime()) / 1000;
    timer.totalPausedSeconds += pauseDuration;
    timer.pausedAt = undefined;
  }

  timer.isRunning = true;

  console.log(`▶️  Resumed timer ${timerId}`);

  return timer;
}

/**
 * Get all active timers for a user
 */
export async function getActiveTimers(userId: string): Promise<TimerSession[]> {
  return Array.from(activeTimers.values()).filter(t => t.userId === userId);
}

// ============================================================================
// VOICE & AI FEATURES
// ============================================================================

/**
 * Create time entry from voice transcript using AI
 */
export async function voiceToTimeEntry(request: VoiceTimeEntryRequest): Promise<LegalTimeEntry> {
  // TODO: Integrate with AI service to parse voice transcript
  // Extract: matter (by name/number), hours, description, activity code

  // Mock implementation for now
  const parsed = {
    matterId: 'mock-matter-id',
    hours: '1.5',
    description: request.transcript,
    activityCode: 'L110', // Research
  };

  return await createTimeEntry({
    matterId: parsed.matterId,
    userId: request.userId,
    date: (request.date || new Date()).toISOString().split('T')[0],
    hours: parsed.hours,
    description: parsed.description,
    activityCode: parsed.activityCode,
    voiceTranscript: request.transcript,
  });
}

/**
 * Generate AI-enhanced time entry description
 */
export async function generateTimeDescription(
  activity: string,
  context: { matterName?: string; clientName?: string }
): Promise<string> {
  // TODO: Integrate with AI service for professional description generation
  // Input: "met with client"
  // Output: "Conference with client regarding case strategy and settlement negotiations"

  return `${activity} - ${context.matterName || 'matter'}`;
}

/**
 * AI-suggest activity code based on description
 */
export async function suggestActivityCode(description: string): Promise<{
  code: string;
  confidence: number;
  alternatives: Array<{ code: string; confidence: number }>;
}> {
  // TODO: Integrate with AI to suggest UTBMS/LEDES codes
  // Use ML model trained on firm's historical coding patterns

  return {
    code: 'L110', // Placeholder
    confidence: 0.85,
    alternatives: [
      { code: 'L120', confidence: 0.65 },
      { code: 'L130', confidence: 0.45 },
    ],
  };
}

// ============================================================================
// PASSIVE TIME CAPTURE (like Smokeball)
// ============================================================================

/**
 * Capture passive time from user activities
 * Automatically tracks time based on document access, emails, etc.
 */
export async function capturePassiveTime(
  userId: string,
  activities: Array<{
    type: 'document' | 'email' | 'meeting' | 'call';
    matterId: string;
    timestamp: Date;
    duration: number; // seconds
    description: string;
  }>
): Promise<LegalTimeEntry[]> {
  if (!db) throw new Error('Database not initialized');

  // Group activities by matter and date
  const grouped = new Map<string, { hours: number; description: string[] }>();

  activities.forEach(activity => {
    const key = `${activity.matterId}-${activity.timestamp.toISOString().split('T')[0]}`;
    const existing = grouped.get(key) || { hours: 0, description: [] };
    existing.hours += activity.duration / 3600;
    existing.description.push(activity.description);
    grouped.set(key, existing);
  });

  // Create time entries for grouped activities
  const entries: LegalTimeEntry[] = [];

  for (const [key, data] of grouped.entries()) {
    const [matterId, date] = key.split('-');

    const entry = await createTimeEntry({
      matterId,
      userId,
      date,
      hours: String(Math.round(data.hours * 100) / 100),
      description: `Auto-captured: ${data.description.join('; ')}`,
      billable: false, // Auto-captured time defaults to non-billable
    });

    entries.push(entry);
  }

  console.log(`✅ Captured ${entries.length} passive time entries`);

  return entries;
}

// ============================================================================
// PRODUCTIVITY ANALYTICS
// ============================================================================

/**
 * Get productivity metrics for a user
 */
export async function getProductivityMetrics(
  userId: string,
  dateRange: { from: Date; to: Date }
): Promise<ProductivityMetrics> {
  if (!db) throw new Error('Database not initialized');

  // Get all time entries in range
  const entries = await db
    .select()
    .from(legalTimeEntries)
    .where(
      and(
        eq(legalTimeEntries.userId, userId),
        between(
          legalTimeEntries.date,
          dateRange.from.toISOString().split('T')[0],
          dateRange.to.toISOString().split('T')[0]
        )
      )
    );

  const totalHours = entries.reduce((sum, e) => sum + Number(e.hours || 0), 0);
  const billableHours = entries.filter(e => e.billable).reduce((sum, e) => sum + Number(e.hours || 0), 0);
  const nonBillableHours = totalHours - billableHours;

  const daysInRange = Math.ceil((dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 60 * 60 * 24));
  const averageHoursPerDay = totalHours / daysInRange;
  const utilizationRate = totalHours > 0 ? (billableHours / totalHours) * 100 : 0;

  // Matter breakdown
  const matterHours = new Map<string, number>();
  entries.forEach(entry => {
    const existing = matterHours.get(entry.matterId) || 0;
    matterHours.set(entry.matterId, existing + Number(entry.hours || 0));
  });

  const matterBreakdown = Array.from(matterHours.entries()).map(([matterId, hours]) => ({
    matterId,
    matterName: 'Matter Name', // TODO: Join with matters table
    hours,
    percentage: (hours / totalHours) * 100,
  }));

  return {
    userId,
    period: dateRange,
    totalHours,
    billableHours,
    nonBillableHours,
    utilizationRate,
    averageHoursPerDay,
    matterBreakdown,
  };
}
