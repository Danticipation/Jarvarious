// Field Service Module - Dispatch Service
// Dispatch board data aggregation, WebSocket broadcasting, and AI suggestions

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  updateRecord,
  combineFilters,
  buildLinkedRecordFilter,
  buildDateRangeFilter,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import { jobService } from './jobService';
import { aiService } from './aiService';
import type {
  Job,
  Technician,
  ScheduleEvent,
  DispatchBoardData,
  TechnicianSchedule,
  DispatchStats,
  WebSocketClient,
  TimeSlot,
  ServiceResponse,
  AIDispatchSuggestion,
  AssignJobRequest,
} from '../types';
import {
  JobStatus,
  TechnicianStatus,
  DEFAULTS,
  TIME,
} from '../constants';
import type { JobStatusType } from '../constants';

// ============================================================================
// WEBSOCKET CLIENT MANAGEMENT
// ============================================================================

const connectedClients = new Map<string, WebSocketClient>();

/**
 * Register a WebSocket client for real-time updates
 */
export function registerWebSocketClient(
  ws: any,
  userId: string,
  technicianId?: string
): void {
  const client: WebSocketClient = {
    ws,
    userId,
    technicianId,
    connectedAt: new Date(),
    lastHeartbeat: new Date(),
  };

  const clientId = `${userId}-${Date.now()}`;
  connectedClients.set(clientId, client);

  console.log(`WebSocket client registered: ${clientId} (technician: ${technicianId || 'none'})`);
}

/**
 * Unregister a WebSocket client
 */
export function unregisterWebSocketClient(ws: any): void {
  const entries = Array.from(connectedClients.entries());
  for (const [clientId, client] of entries) {
    if (client.ws === ws) {
      connectedClients.delete(clientId);
      console.log(`WebSocket client unregistered: ${clientId}`);
      break;
    }
  }
}

/**
 * Update client heartbeat
 */
export function updateHeartbeat(ws: any): void {
  const entries = Array.from(connectedClients.entries());
  for (const [clientId, client] of entries) {
    if (client.ws === ws) {
      client.lastHeartbeat = new Date();
      break;
    }
  }
}

/**
 * Get connected client count
 */
export function getConnectedClientCount(): number {
  return connectedClients.size;
}

// ============================================================================
// DISPATCH SERVICE CLASS
// ============================================================================

class DispatchService {
  /**
   * Get complete dispatch board data for a specific date
   */
  async getDispatchBoardData(
    date: Date,
    filters?: {
      tradeFilter?: string;
      technicianIds?: string[];
    }
  ): Promise<ServiceResponse<DispatchBoardData>> {
    try {
      const dateStr = date.toISOString().split('T')[0];

      // Fetch all technicians
      let technicians = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula: `{Is Active} = TRUE()`,
        sort: [{ field: 'Last Name', direction: 'asc' }],
      });

      // Apply filters
      if (filters?.tradeFilter) {
        technicians = technicians.filter((tech) =>
          tech['Trades']?.includes(filters.tradeFilter as any)
        );
      }

      if (filters?.technicianIds && filters.technicianIds.length > 0) {
        technicians = technicians.filter((tech) => filters.technicianIds!.includes(tech.id));
      }

      // Fetch all jobs for the date
      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: `{Scheduled Date} = '${dateStr}'`,
        sort: [{ field: 'Scheduled Start Time', direction: 'asc' }],
      });

      // Fetch all schedule events for the date
      const scheduleEvents = await fetchAllRecords<ScheduleEvent>(Tables.SCHEDULE_EVENTS, {
        filterFormula: combineFilters([
          buildDateRangeFilter('Start Time', dateStr, dateStr),
        ]),
        sort: [{ field: 'Start Time', direction: 'asc' }],
      });

      // Build technician schedules
      const technicianSchedules: TechnicianSchedule[] = [];

      for (const technician of technicians) {
        const techJobs = jobs.filter(
          (job) => job['Technician']?.[0] === technician.id
        );

        const techEvents = scheduleEvents.filter(
          (event) => event['Technician']?.[0] === technician.id
        );

        const availableSlots = this.calculateAvailableSlots(
          technician,
          techJobs,
          techEvents,
          date
        );

        // Calculate metrics
        const completedJobs = techJobs.filter(
          (job) => job['Status'] === JobStatus.COMPLETED || job['Status'] === JobStatus.PAID
        ).length;

        const scheduledMinutes = techJobs.reduce((sum, job) => {
          return sum + (job['Duration Minutes'] || DEFAULTS.DEFAULT_JOB_DURATION_MINUTES);
        }, 0);

        const workdayMinutes = this.getWorkdayDurationMinutes();
        const availableMinutes = workdayMinutes - scheduledMinutes;
        const utilizationPercent = (scheduledMinutes / workdayMinutes) * 100;

        technicianSchedules.push({
          technician,
          jobs: techJobs,
          scheduleEvents: techEvents,
          availableSlots,
          metrics: {
            totalJobsToday: techJobs.length,
            completedJobs,
            scheduledMinutes,
            availableMinutes: Math.max(0, availableMinutes),
            utilizationPercent: Math.min(100, utilizationPercent),
          },
        });
      }

      // Get unassigned jobs
      const unassignedJobs = jobs.filter(
        (job) => !job['Technician'] || job['Technician'].length === 0
      );

      // Calculate stats
      const stats: DispatchStats = {
        totalJobs: jobs.length,
        assignedJobs: jobs.length - unassignedJobs.length,
        unassignedJobs: unassignedJobs.length,
        completedJobs: jobs.filter(
          (job) => job['Status'] === JobStatus.COMPLETED || job['Status'] === JobStatus.PAID
        ).length,
        availableTechnicians: technicians.filter(
          (tech) => tech['Status'] === TechnicianStatus.AVAILABLE
        ).length,
        busyTechnicians: technicians.filter(
          (tech) =>
            tech['Status'] === TechnicianStatus.ON_JOB ||
            tech['Status'] === TechnicianStatus.EN_ROUTE
        ).length,
        avgUtilizationPercent:
          technicianSchedules.reduce((sum, ts) => sum + ts.metrics.utilizationPercent, 0) /
          (technicianSchedules.length || 1),
      };

      const boardData: DispatchBoardData = {
        date: dateStr,
        technicians: technicianSchedules,
        unassignedJobs,
        stats,
      };

      return { success: true, data: boardData };
    } catch (error: any) {
      console.error('Error getting dispatch board data:', error);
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
    const dateStr = date.toISOString().split('T')[0];

    // Convert workday times to minutes since midnight
    const workdayStart = this.timeToMinutes(DEFAULTS.WORKDAY_START_TIME);
    const workdayEnd = this.timeToMinutes(DEFAULTS.WORKDAY_END_TIME);

    // Create array of busy periods
    const busyPeriods: Array<{ start: number; end: number }> = [];

    // Add jobs as busy periods
    for (const job of jobs) {
      if (job['Scheduled Start Time'] && job['Scheduled End Time']) {
        const start = this.timeToMinutes(job['Scheduled Start Time']);
        const end = this.timeToMinutes(job['Scheduled End Time']);
        busyPeriods.push({ start, end });
      } else if (job['Scheduled Start Time']) {
        const start = this.timeToMinutes(job['Scheduled Start Time']);
        const duration = job['Duration Minutes'] || DEFAULTS.DEFAULT_JOB_DURATION_MINUTES;
        busyPeriods.push({ start, end: start + duration });
      }
    }

    // Add schedule events as busy periods
    for (const event of events) {
      if (event['Start Time'] && event['End Time']) {
        const start = this.timeToMinutes(
          new Date(event['Start Time']).toISOString().split('T')[1].substring(0, 5)
        );
        const end = this.timeToMinutes(
          new Date(event['End Time']).toISOString().split('T')[1].substring(0, 5)
        );
        busyPeriods.push({ start, end });
      }
    }

    // Sort busy periods by start time
    busyPeriods.sort((a, b) => a.start - b.start);

    // Find gaps between busy periods
    let currentTime = workdayStart;

    for (const busy of busyPeriods) {
      if (busy.start > currentTime) {
        // There's a gap before this busy period
        const duration = busy.start - currentTime;
        if (duration >= 15) {
          // Only include slots >= 15 minutes
          slots.push({
            start: `${dateStr}T${this.minutesToTime(currentTime)}:00`,
            end: `${dateStr}T${this.minutesToTime(busy.start)}:00`,
            durationMinutes: duration,
          });
        }
      }
      currentTime = Math.max(currentTime, busy.end);
    }

    // Add final gap if any
    if (currentTime < workdayEnd) {
      const duration = workdayEnd - currentTime;
      if (duration >= 15) {
        slots.push({
          start: `${dateStr}T${this.minutesToTime(currentTime)}:00`,
          end: `${dateStr}T${this.minutesToTime(workdayEnd)}:00`,
          durationMinutes: duration,
        });
      }
    }

    return slots;
  }

  /**
   * Convert HH:MM time string to minutes since midnight
   */
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * TIME.MINUTES_PER_HOUR + minutes;
  }

  /**
   * Convert minutes since midnight to HH:MM time string
   */
  private minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / TIME.MINUTES_PER_HOUR);
    const mins = minutes % TIME.MINUTES_PER_HOUR;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  /**
   * Get workday duration in minutes
   */
  private getWorkdayDurationMinutes(): number {
    const start = this.timeToMinutes(DEFAULTS.WORKDAY_START_TIME);
    const end = this.timeToMinutes(DEFAULTS.WORKDAY_END_TIME);
    return end - start;
  }

  /**
   * Get AI dispatch suggestions for a job
   */
  async getDispatchSuggestions(jobId: string): Promise<ServiceResponse<AIDispatchSuggestion[]>> {
    try {
      const jobResult = await jobService.getJobById(jobId);
      if (!jobResult.success || !jobResult.data) {
        return { success: false, error: 'Job not found' };
      }

      const job = jobResult.data;

      // Get all active technicians with matching trade
      const technicians = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula: `AND({Is Active} = TRUE(), FIND('${job['Trade']}', ARRAYJOIN({Trades})))`,
      });

      if (technicians.length === 0) {
        return {
          success: true,
          data: [],
          message: 'No available technicians found for this trade',
        };
      }

      // Use AI service to score technicians
      const suggestions = await aiService.scoreTechniciansForJob(job, technicians);

      return { success: true, data: suggestions };
    } catch (error: any) {
      console.error('Error getting dispatch suggestions:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Assign job to technician with validation
   */
  async assignJobToTechnician(
    request: AssignJobRequest,
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      // Use jobService to assign
      const result = await jobService.assignJob(request, userId);

      if (result.success && result.data) {
        // Broadcast update to all connected clients
        this.broadcastUpdate({
          type: 'job:assigned',
          payload: {
            job: result.data,
            technicianId: request.technicianId,
          },
        });
      }

      return result;
    } catch (error: any) {
      console.error('Error assigning job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Reschedule job to different time slot
   */
  async rescheduleJob(
    jobId: string,
    scheduledDate: string,
    scheduledStartTime: string,
    scheduledEndTime?: string,
    userId?: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      const updateFields: Record<string, any> = {
        'Scheduled Date': scheduledDate,
        'Scheduled Start Time': scheduledStartTime,
      };

      if (scheduledEndTime) {
        updateFields['Scheduled End Time'] = scheduledEndTime;
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, jobId, updateFields);

      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOBS);

      // Broadcast update
      this.broadcastUpdate({
        type: 'job:rescheduled',
        payload: {
          job: updatedJob,
        },
      });

      return { success: true, data: updatedJob };
    } catch (error: any) {
      console.error('Error rescheduling job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Broadcast update to all connected WebSocket clients
   */
  broadcastUpdate(data: { type: string; payload: any }): void {
    const message = JSON.stringify(data);
    const clients = Array.from(connectedClients.values());

    let sentCount = 0;
    for (const client of clients) {
      if (client.ws.readyState === 1) {
        // WebSocket.OPEN
        client.ws.send(message);
        sentCount++;
      }
    }

    console.log(`Broadcast: ${data.type} to ${sentCount} clients`);
  }

  /**
   * Broadcast update to specific technician's clients
   */
  broadcastToTechnician(technicianId: string, data: { type: string; payload: any }): void {
    const message = JSON.stringify(data);
    const clients = Array.from(connectedClients.values());

    let sentCount = 0;
    for (const client of clients) {
      if (client.technicianId === technicianId && client.ws.readyState === 1) {
        client.ws.send(message);
        sentCount++;
      }
    }

    console.log(`Broadcast to technician ${technicianId}: ${data.type} to ${sentCount} clients`);
  }

  /**
   * Clean up stale WebSocket connections
   */
  cleanupStaleConnections(): void {
    const now = new Date();
    const STALE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes
    const entries = Array.from(connectedClients.entries());

    let cleanedCount = 0;
    for (const [clientId, client] of entries) {
      const timeSinceHeartbeat = now.getTime() - client.lastHeartbeat.getTime();

      if (timeSinceHeartbeat > STALE_THRESHOLD_MS) {
        connectedClients.delete(clientId);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      console.log(`Cleaned up ${cleanedCount} stale WebSocket connections`);
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const dispatchService = new DispatchService();
export default dispatchService;

// ============================================================================
// SETUP EVENT LISTENERS
// ============================================================================

// Listen to job events and broadcast to WebSocket clients
jobService.on('job:created', (job: Job) => {
  dispatchService.broadcastUpdate({
    type: 'job:created',
    payload: { job },
  });
});

jobService.on('job:assigned', (data: { job: Job; technicianId: string }) => {
  dispatchService.broadcastUpdate({
    type: 'job:assigned',
    payload: data,
  });

  dispatchService.broadcastToTechnician(data.technicianId, {
    type: 'job:assigned_to_you',
    payload: { job: data.job },
  });
});

jobService.on('job:statusChanged', (data: { job: Job; previousStatus: string; newStatus: string }) => {
  dispatchService.broadcastUpdate({
    type: 'job:statusChanged',
    payload: data,
  });

  if (data.job['Technician']?.[0]) {
    dispatchService.broadcastToTechnician(data.job['Technician'][0], {
      type: 'job:statusChanged',
      payload: data,
    });
  }
});

jobService.on('job:completed', (data: { job: Job }) => {
  dispatchService.broadcastUpdate({
    type: 'job:completed',
    payload: data,
  });
});

// Setup periodic cleanup of stale connections
setInterval(() => {
  dispatchService.cleanupStaleConnections();
}, 60000); // Every minute
