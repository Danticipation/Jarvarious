// Field Service Module - Dispatch Service
// Handles dispatch board data, technician assignment, and scheduling

import type { WebSocket } from 'ws';
import {
  Tables,
  fetchAllRecords,
  findRecordById,
  updateRecord,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import { jobService } from './jobService';
import type {
  Job,
  Technician,
  ScheduleEvent,
  DispatchBoardData,
  TechnicianSchedule,
  DispatchStats,
  AIDispatchSuggestion,
  TimeSlot,
  ServiceResponse,
} from '../types';
import { TechnicianStatus, JobStatus, DEFAULTS } from '../constants';

// ============================================================================
// WEBSOCKET CLIENT MANAGEMENT
// ============================================================================

interface WebSocketClient {
  id: string;
  ws: WebSocket;
  subscriptions: Set<string>;
}

const connectedClients = new Map<string, WebSocketClient>();

// ============================================================================
// DISPATCH SERVICE CLASS
// ============================================================================

class DispatchService {
  /**
   * Register a WebSocket client
   */
  registerClient(clientId: string, ws: WebSocket): void {
    connectedClients.set(clientId, {
      id: clientId,
      ws,
      subscriptions: new Set(),
    });

    console.log(`📡 Dispatch client registered: ${clientId}`);
  }

  /**
   * Unregister a WebSocket client
   */
  unregisterClient(clientId: string): void {
    connectedClients.delete(clientId);
    console.log(`📡 Dispatch client unregistered: ${clientId}`);
  }

  /**
   * Broadcast update to all connected clients
   */
  broadcastUpdate(data: { type: string; payload: any }): void {
    const message = JSON.stringify(data);

    const clients = Array.from(connectedClients.values());
    for (const client of clients) {
      if (client.ws.readyState === 1) {
        // OPEN state
        try {
          client.ws.send(message);
        } catch (error) {
          console.error(`Error broadcasting to client ${client.id}:`, error);
        }
      }
    }
  }

  /**
   * Get dispatch board data for a specific date
   */
  async getDispatchBoardData(
    date: Date,
    filters?: {
      trade?: string;
      status?: string;
      priority?: string;
    }
  ): Promise<DispatchBoardData> {
    try {
      const dateStr = date.toISOString().split('T')[0];

      // Fetch all active technicians
      const technicians = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula: `{Is Active} = TRUE()`,
        sort: [{ field: 'First Name', direction: 'asc' }],
      });

      // Filter by trade if specified
      let filteredTechnicians = technicians;
      if (filters?.trade) {
        filteredTechnicians = technicians.filter((tech) =>
          tech['Trades']?.includes(filters.trade as any)
        );
      }

      // Fetch jobs for the date
      let jobsFilterFormula = `{Scheduled Date} = '${dateStr}'`;
      if (filters?.status) {
        jobsFilterFormula = `AND(${jobsFilterFormula}, {Status} = '${filters.status}')`;
      }
      if (filters?.priority) {
        jobsFilterFormula = `AND(${jobsFilterFormula}, {Priority} = '${filters.priority}')`;
      }
      if (filters?.trade) {
        jobsFilterFormula = `AND(${jobsFilterFormula}, {Trade} = '${filters.trade}')`;
      }

      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: jobsFilterFormula,
        sort: [{ field: 'Scheduled Start Time', direction: 'asc' }],
      });

      // Fetch schedule events for the date
      const scheduleEvents = await fetchAllRecords<ScheduleEvent>(Tables.SCHEDULE_EVENTS, {
        filterFormula: `{Date} = '${dateStr}'`,
      });

      // Fetch unassigned jobs
      const unassignedJobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: `AND({Status} = 'unscheduled', OR({Technician} = BLANK(), {Scheduled Date} = BLANK()))`,
        sort: [
          { field: 'Priority', direction: 'desc' },
          { field: 'Created At', direction: 'asc' },
        ],
        maxRecords: 50, // Limit to first 50 unassigned
      });

      // Build technician schedules
      const technicianSchedules: TechnicianSchedule[] = [];

      for (const technician of filteredTechnicians) {
        // Get jobs for this technician
        const techJobs = jobs.filter(
          (job) =>
            job['Technician'] &&
            job['Technician'].length > 0 &&
            job['Technician'][0] === technician.id
        );

        // Get schedule events for this technician
        const techEvents = scheduleEvents.filter(
          (event) =>
            event['Technician'] &&
            event['Technician'].length > 0 &&
            event['Technician'][0] === technician.id
        );

        // Calculate available slots
        const availableSlots = this.calculateAvailableSlots(
          technician,
          techJobs,
          techEvents,
          date
        );

        // Calculate metrics
        const completedJobs = techJobs.filter((job) => job['Status'] === 'completed');
        const revenueToday = techJobs.reduce((sum, job) => sum + (job['Total'] || 0), 0);
        const totalMinutesScheduled = techJobs.reduce(
          (sum, job) => sum + (job['Estimated Duration Minutes'] || 60),
          0
        );
        const workdayMinutes =
          this.calculateWorkdayMinutes(
            technician['Default Start Time'],
            technician['Default End Time']
          ) || 480; // Default 8 hours

        technicianSchedules.push({
          technician,
          jobs: techJobs,
          scheduleEvents: techEvents,
          availableSlots,
          metrics: {
            totalJobs: techJobs.length,
            completedJobs: completedJobs.length,
            revenueToday,
            utilizationPercent: Math.round((totalMinutesScheduled / workdayMinutes) * 100),
          },
        });
      }

      // Calculate overall stats
      const stats: DispatchStats = {
        totalJobs: jobs.length,
        scheduledJobs: jobs.filter((job) => job['Status'] === 'scheduled').length,
        unassignedJobs: unassignedJobs.length,
        inProgressJobs: jobs.filter((job) =>
          ['dispatched', 'en_route', 'on_site', 'in_progress'].includes(job['Status'] as string)
        ).length,
        completedJobs: jobs.filter((job) => job['Status'] === 'completed').length,
        totalRevenue: jobs.reduce((sum, job) => sum + (job['Total'] || 0), 0),
        averageTicket:
          jobs.length > 0
            ? jobs.reduce((sum, job) => sum + (job['Total'] || 0), 0) / jobs.length
            : 0,
      };

      return {
        date: dateStr,
        technicians: technicianSchedules,
        unassignedJobs,
        stats,
      };
    } catch (error: any) {
      console.error('Error getting dispatch board data:', error);
      throw new Error(`Failed to get dispatch board data: ${error.message}`);
    }
  }

  /**
   * Get AI-powered dispatch suggestions for a job
   */
  async getAIDispatchSuggestions(jobId: string): Promise<AIDispatchSuggestion[]> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        throw new Error('Job not found');
      }

      // Get all available technicians for the job's trade
      const technicians = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula: `AND({Is Active} = TRUE(), FIND('${job['Trade']}', ARRAYJOIN({Trades})))`,
      });

      if (technicians.length === 0) {
        return [];
      }

      // Score each technician
      const suggestions: AIDispatchSuggestion[] = [];

      for (const tech of technicians) {
        let score = 0;
        const reasons: string[] = [];

        // Trade match (0-30 points)
        const trades = tech['Trades'] || [];
        if (trades.includes(job['Trade'])) {
          score += 30;
          reasons.push(`Certified in ${job['Trade']}`);
        }

        // Skill level (0-20 points)
        const skillPoints: Record<string, number> = {
          master: 20,
          senior: 15,
          journeyman: 10,
          apprentice: 5,
        };
        score += skillPoints[tech['Skill Level']] || 0;
        if (tech['Skill Level'] === 'master' || tech['Skill Level'] === 'senior') {
          reasons.push(`${tech['Skill Level']} level technician`);
        }

        // Availability (0-25 points)
        if (tech['Status'] === 'available') {
          score += 25;
          reasons.push('Currently available');
        } else if (tech['Status'] === 'on_job') {
          score += 10;
        }

        // Rating (0-15 points)
        const rating = tech['Avg Rating'] || 0;
        score += Math.round((rating / 5) * 15);
        if (rating >= 4.5) {
          reasons.push(`Excellent rating (${rating.toFixed(1)}⭐)`);
        }

        // Low callback rate (0-10 points)
        const callbackRate = tech['Callback Rate Percent'] || 0;
        if (callbackRate < 5) {
          score += 10;
          reasons.push('Low callback rate');
        }

        // TODO: Add distance/travel time calculation when GPS service is implemented
        // For now, add placeholder
        const estimatedArrivalTime = undefined;
        const travelDistanceMiles = undefined;
        const travelTimeMinutes = undefined;

        suggestions.push({
          technicianId: tech.id,
          technicianName: `${tech['First Name']} ${tech['Last Name']}`,
          score,
          reasons,
          estimatedArrivalTime,
          travelDistanceMiles,
          travelTimeMinutes,
        });
      }

      // Sort by score (highest first)
      suggestions.sort((a, b) => b.score - a.score);

      return suggestions;
    } catch (error: any) {
      console.error('Error getting AI dispatch suggestions:', error);
      throw new Error(`Failed to get AI dispatch suggestions: ${error.message}`);
    }
  }

  /**
   * Reschedule a job
   */
  async rescheduleJob(
    jobId: string,
    newDate: string,
    newStartTime?: string,
    newEndTime?: string,
    userId?: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      // Update job
      const updateFields: Record<string, any> = {
        'Scheduled Date': newDate,
      };

      if (newStartTime) {
        updateFields['Scheduled Start Time'] = newStartTime;
      }

      if (newEndTime) {
        updateFields['Scheduled End Time'] = newEndTime;
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, jobId, updateFields);

      // Update schedule event if exists
      const scheduleEvents = await fetchAllRecords<ScheduleEvent>(Tables.SCHEDULE_EVENTS, {
        filterFormula: `FIND('${jobId}', ARRAYJOIN({Job}))`,
        maxRecords: 1,
      });

      if (scheduleEvents.length > 0) {
        const event = scheduleEvents[0];
        await updateRecord(Tables.SCHEDULE_EVENTS, event.id, {
          'Date': newDate,
          'Start Time': newStartTime || event['Start Time'],
          'End Time': newEndTime || event['End Time'],
        });
      }

      // Clear cache
      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOBS);
      clearTableCache(Tables.SCHEDULE_EVENTS);

      // Broadcast update
      this.broadcastUpdate({
        type: 'job_rescheduled',
        payload: { job: updatedJob, newDate, newStartTime, newEndTime },
      });

      return { success: true, data: updatedJob };
    } catch (error: any) {
      console.error('Error rescheduling job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate available time slots for a technician
   */
  private calculateAvailableSlots(
    technician: Technician,
    jobs: Job[],
    events: ScheduleEvent[],
    date: Date
  ): TimeSlot[] {
    const slots: TimeSlot[] = [];

    const startTime = technician['Default Start Time'] || DEFAULTS.DEFAULT_START_TIME;
    const endTime = technician['Default End Time'] || DEFAULTS.DEFAULT_END_TIME;

    const workdayStart = this.timeToMinutes(startTime);
    const workdayEnd = this.timeToMinutes(endTime);

    // Create busy periods from jobs and events
    const busyPeriods: Array<{ start: number; end: number }> = [];

    for (const job of jobs) {
      if (job['Scheduled Start Time'] && job['Scheduled End Time']) {
        busyPeriods.push({
          start: this.timeToMinutes(job['Scheduled Start Time']),
          end: this.timeToMinutes(job['Scheduled End Time']),
        });
      }
    }

    for (const event of events) {
      if (event['Start Time'] && event['End Time']) {
        busyPeriods.push({
          start: this.timeToMinutes(event['Start Time']),
          end: this.timeToMinutes(event['End Time']),
        });
      }
    }

    // Sort busy periods
    busyPeriods.sort((a, b) => a.start - b.start);

    // Find gaps (available slots)
    let currentTime = workdayStart;

    for (const busy of busyPeriods) {
      if (busy.start > currentTime) {
        // There's a gap
        slots.push({
          startTime: this.minutesToTime(currentTime),
          endTime: this.minutesToTime(busy.start),
          durationMinutes: busy.start - currentTime,
          isAvailable: true,
        });
      }
      currentTime = Math.max(currentTime, busy.end);
    }

    // Add final slot if there's time left
    if (currentTime < workdayEnd) {
      slots.push({
        startTime: this.minutesToTime(currentTime),
        endTime: this.minutesToTime(workdayEnd),
        durationMinutes: workdayEnd - currentTime,
        isAvailable: true,
      });
    }

    return slots;
  }

  /**
   * Calculate workday minutes from start/end times
   */
  private calculateWorkdayMinutes(
    startTime?: string,
    endTime?: string
  ): number | null {
    if (!startTime || !endTime) {
      return null;
    }

    const start = this.timeToMinutes(startTime);
    const end = this.timeToMinutes(endTime);

    return end - start;
  }

  /**
   * Convert time string (HH:MM) to minutes since midnight
   */
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Convert minutes since midnight to time string (HH:MM)
   */
  private minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  /**
   * Check for scheduling conflicts
   */
  async checkConflicts(
    technicianId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeJobId?: string
  ): Promise<{
    hasConflict: boolean;
    conflicts: Array<{ type: 'job' | 'event'; id: string; title: string }>;
  }> {
    try {
      const start = this.timeToMinutes(startTime);
      const end = this.timeToMinutes(endTime);

      const conflicts: Array<{ type: 'job' | 'event'; id: string; title: string }> = [];

      // Check job conflicts
      let jobsFilter = `AND({Scheduled Date} = '${date}', FIND('${technicianId}', ARRAYJOIN({Technician})))`;
      if (excludeJobId) {
        jobsFilter = `AND(${jobsFilter}, RECORD_ID() != '${excludeJobId}')`;
      }

      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: jobsFilter,
      });

      for (const job of jobs) {
        if (job['Scheduled Start Time'] && job['Scheduled End Time']) {
          const jobStart = this.timeToMinutes(job['Scheduled Start Time']);
          const jobEnd = this.timeToMinutes(job['Scheduled End Time']);

          // Check for overlap
          if (!(end <= jobStart || start >= jobEnd)) {
            conflicts.push({
              type: 'job',
              id: job.id,
              title: job['Job Number'] || job.id,
            });
          }
        }
      }

      // Check schedule event conflicts
      const events = await fetchAllRecords<ScheduleEvent>(Tables.SCHEDULE_EVENTS, {
        filterFormula: `AND({Date} = '${date}', FIND('${technicianId}', ARRAYJOIN({Technician})))`,
      });

      for (const event of events) {
        if (event['Start Time'] && event['End Time']) {
          const eventStart = this.timeToMinutes(event['Start Time']);
          const eventEnd = this.timeToMinutes(event['End Time']);

          // Check for overlap
          if (!(end <= eventStart || start >= eventEnd)) {
            conflicts.push({
              type: 'event',
              id: event.id,
              title: event['Title'],
            });
          }
        }
      }

      return {
        hasConflict: conflicts.length > 0,
        conflicts,
      };
    } catch (error: any) {
      console.error('Error checking conflicts:', error);
      throw new Error(`Failed to check conflicts: ${error.message}`);
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const dispatchService = new DispatchService();
export default dispatchService;
