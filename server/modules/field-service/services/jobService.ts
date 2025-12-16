// Field Service Module - Job Service
// Handles all job-related operations

import { EventEmitter } from 'events';
import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  buildSearchFilter,
  buildDateRangeFilter,
  buildMultiValueFilter,
  combineFilters,
  clearCache,
  clearTableCache,
  fetchFirstPage,
} from './fieldServiceAirtable';
import type {
  Job,
  JobLineItem,
  Customer,
  ServiceLocation,
  Technician,
  Equipment,
  CreateJobRequest,
  UpdateJobStatusRequest,
  AssignTechnicianRequest,
  JobFilters,
  PaginatedResult,
  ServiceResponse,
} from '../types';
import {
  JobStatus,
  VALID_JOB_STATUS_TRANSITIONS,
  DEFAULTS,
} from '../constants';
import type { JobStatusType } from '../constants';

// ============================================================================
// JOB SERVICE CLASS
// ============================================================================

class JobService extends EventEmitter {
  /**
   * Create a new job
   */
  async createJob(
    request: CreateJobRequest,
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      // Validate customer exists
      const customer = await findRecordById<Customer>(Tables.CUSTOMERS, request.customerId);
      if (!customer) {
        return { success: false, error: 'Customer not found' };
      }

      // Validate location exists
      const location = await findRecordById<ServiceLocation>(
        Tables.SERVICE_LOCATIONS,
        request.locationId
      );
      if (!location) {
        return { success: false, error: 'Service location not found' };
      }

      // Validate technician if provided
      if (request.technicianId) {
        const technician = await findRecordById<Technician>(
          Tables.TECHNICIANS,
          request.technicianId
        );
        if (!technician) {
          return { success: false, error: 'Technician not found' };
        }
      }

      // Build job fields
      const jobFields: Record<string, any> = {
        'Customer': [request.customerId],
        'Location': [request.locationId],
        'Job Type': request.jobType,
        'Trade': request.trade,
        'Priority': request.priority || 'medium',
        'Status': 'unscheduled',
        'Customer Reported Issue': request.customerReportedIssue,
        'Estimated Duration Minutes': request.estimatedDurationMinutes || DEFAULTS.ESTIMATED_DURATION_MINUTES,
        'Source': request.source || 'phone',
        'Created By': userId,
      };

      if (request.campaignId) {
        jobFields['Campaign'] = [request.campaignId];
      }

      if (request.equipmentId) {
        // Validate equipment
        const equipment = await findRecordById<Equipment>(Tables.EQUIPMENT, request.equipmentId);
        if (!equipment) {
          return { success: false, error: 'Equipment not found' };
        }
      }

      // Create the job
      const job = await createRecord<Job>(Tables.JOBS, jobFields);

      // Emit event for real-time updates
      this.emit('job:created', job);

      // If job should be scheduled immediately
      if (request.technicianId && request.scheduledDate) {
        const assignResult = await this.assignTechnician(
          {
            jobId: job.id,
            technicianId: request.technicianId,
            scheduledDate: request.scheduledDate,
            scheduledStartTime: request.scheduledStartTime,
            scheduledEndTime: request.scheduledEndTime,
          },
          userId
        );

        if (!assignResult.success) {
          console.warn('Job created but assignment failed:', assignResult.error);
        }
      }

      return { success: true, data: job };
    } catch (error: any) {
      console.error('Error creating job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get job by ID with related data
   */
  async getJobById(jobId: string): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      // Fetch related data in parallel
      const [lineItems, customer, location, technician] = await Promise.all([
        fetchAllRecords<JobLineItem>(Tables.JOB_LINE_ITEMS, {
          filterFormula: `{Job} = '${jobId}'`,
          sort: [{ field: 'Sort Order', direction: 'asc' }],
        }),
        job['Customer']?.[0]
          ? findRecordById<Customer>(Tables.CUSTOMERS, job['Customer'][0])
          : null,
        job['Location']?.[0]
          ? findRecordById<ServiceLocation>(Tables.SERVICE_LOCATIONS, job['Location'][0])
          : null,
        job['Technician']?.[0]
          ? findRecordById<Technician>(Tables.TECHNICIANS, job['Technician'][0])
          : null,
      ]);

      const enrichedJob: Job = {
        ...job,
        lineItems,
        customer: customer || undefined,
        location: location || undefined,
        technician: technician || undefined,
      };

      return { success: true, data: enrichedJob };
    } catch (error: any) {
      console.error('Error fetching job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get jobs with filters and pagination
   */
  async getJobs(filters: JobFilters = {}): Promise<ServiceResponse<PaginatedResult<Job>>> {
    try {
      const filterParts: string[] = [];

      // Status filter
      if (filters.status) {
        const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
        filterParts.push(buildMultiValueFilter('Status', statuses));
      }

      // Technician filter
      if (filters.technicianId) {
        filterParts.push(`FIND('${filters.technicianId}', ARRAYJOIN({Technician}))`);
      }

      // Customer filter
      if (filters.customerId) {
        filterParts.push(`FIND('${filters.customerId}', ARRAYJOIN({Customer}))`);
      }

      // Trade filter
      if (filters.trade) {
        filterParts.push(`{Trade} = '${filters.trade}'`);
      }

      // Priority filter
      if (filters.priority) {
        filterParts.push(`{Priority} = '${filters.priority}'`);
      }

      // Date range filter
      if (filters.dateFrom || filters.dateTo) {
        filterParts.push(buildDateRangeFilter('Scheduled Date', filters.dateFrom, filters.dateTo));
      }

      // Source filter
      if (filters.source) {
        filterParts.push(`{Source} = '${filters.source}'`);
      }

      // Search term (search across job number, customer reported issue, work performed)
      if (filters.searchTerm) {
        filterParts.push(
          buildSearchFilter(
            ['Job Number', 'Customer Reported Issue', 'Work Performed'],
            filters.searchTerm
          )
        );
      }

      const filterFormula = combineFilters(filterParts);

      // Fetch with pagination
      const { records: jobs, offset } = await fetchFirstPage<Job>(Tables.JOBS, {
        filterFormula,
        sort: [{ field: 'Created At', direction: 'desc' }],
        maxRecords: filters.limit || 50,
      });

      return {
        success: true,
        data: {
          items: jobs,
          total: jobs.length,
          limit: filters.limit || 50,
          offset: filters.offset || 0,
          hasMore: Boolean(offset),
        },
      };
    } catch (error: any) {
      console.error('Error fetching jobs:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update job status with validation
   */
  async updateJobStatus(
    request: UpdateJobStatusRequest,
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      const currentStatus = job['Status'] as JobStatusType;
      const newStatus = request.status;

      // Validate status transition
      if (!this.isValidStatusTransition(currentStatus, newStatus)) {
        return {
          success: false,
          error: `Invalid status transition from ${currentStatus} to ${newStatus}`,
        };
      }

      // Build update fields
      const updateFields: Record<string, any> = {
        'Status': newStatus,
      };

      // Add notes if provided
      if (request.notes) {
        const existingNotes = job['Technician Notes'] || '';
        const timestamp = new Date().toISOString();
        updateFields['Technician Notes'] =
          existingNotes + `\n\n[${timestamp}] ${request.notes}`.trim();
      }

      // Set timestamps based on new status
      const now = new Date().toISOString();
      switch (newStatus) {
        case JobStatus.DISPATCHED:
          updateFields['Dispatched At'] = now;
          break;
        case JobStatus.EN_ROUTE:
          updateFields['En Route At'] = now;
          break;
        case JobStatus.ON_SITE:
          updateFields['Arrived At'] = now;
          break;
        case JobStatus.IN_PROGRESS:
          updateFields['Started At'] = now;
          break;
        case JobStatus.COMPLETED:
          updateFields['Completed At'] = now;
          // Calculate actual duration if we have a start time
          if (job['Started At']) {
            const startedAt = new Date(job['Started At']);
            const completedAt = new Date(now);
            const durationMinutes = Math.round(
              (completedAt.getTime() - startedAt.getTime()) / 60000
            );
            updateFields['Actual Duration Minutes'] = durationMinutes;
          }
          break;
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, request.jobId, updateFields);

      // Clear cache
      clearCache(`${Tables.JOBS}:${request.jobId}`);
      clearTableCache(Tables.JOBS);

      // Emit event for real-time updates
      this.emit('job:statusChanged', {
        job: updatedJob,
        previousStatus: currentStatus,
        newStatus,
      });

      return { success: true, data: updatedJob };
    } catch (error: any) {
      console.error('Error updating job status:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Assign technician to job
   */
  async assignTechnician(
    request: AssignTechnicianRequest,
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      const technician = await findRecordById<Technician>(
        Tables.TECHNICIANS,
        request.technicianId
      );
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      // Check if technician is active
      if (!technician['Is Active']) {
        return { success: false, error: 'Technician is not active' };
      }

      // TODO: Check for scheduling conflicts (implement in dispatch service)

      // Update job
      const updateFields: Record<string, any> = {
        'Technician': [request.technicianId],
        'Scheduled Date': request.scheduledDate,
        'Scheduled Start Time': request.scheduledStartTime || DEFAULTS.DEFAULT_START_TIME,
        'Scheduled End Time': request.scheduledEndTime || '09:00', // Default 1 hour
        'Status': 'scheduled',
      };

      const updatedJob = await updateRecord<Job>(Tables.JOBS, request.jobId, updateFields);

      // Create schedule event
      try {
        await createRecord(Tables.SCHEDULE_EVENTS, {
          'Technician': [request.technicianId],
          'Event Type': 'job',
          'Job': [request.jobId],
          'Title': `Job ${job['Job Number'] || request.jobId}`,
          'Date': request.scheduledDate,
          'Start Time': request.scheduledStartTime || DEFAULTS.DEFAULT_START_TIME,
          'End Time': request.scheduledEndTime || '09:00',
          'Created By': userId,
        });
      } catch (scheduleError) {
        console.error('Failed to create schedule event:', scheduleError);
        // Continue - assignment succeeded even if schedule event failed
      }

      // Clear cache
      clearCache(`${Tables.JOBS}:${request.jobId}`);
      clearTableCache(Tables.JOBS);
      clearTableCache(Tables.SCHEDULE_EVENTS);

      // Emit event
      this.emit('job:assigned', { job: updatedJob, technician });

      return { success: true, data: updatedJob };
    } catch (error: any) {
      console.error('Error assigning technician:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Add line item to job
   */
  async addLineItem(
    jobId: string,
    lineItem: Partial<JobLineItem>,
    userId: string
  ): Promise<ServiceResponse<JobLineItem>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      // Get current line item count for sort order
      const existingLineItems = await fetchAllRecords<JobLineItem>(Tables.JOB_LINE_ITEMS, {
        filterFormula: `{Job} = '${jobId}'`,
      });

      const lineItemFields: Record<string, any> = {
        'Job': [jobId],
        'Item Type': lineItem['Item Type'] || 'part',
        'Name': lineItem['Name'],
        'Description': lineItem['Description'],
        'SKU': lineItem['SKU'],
        'Quantity': lineItem['Quantity'] || 1,
        'Unit Price': lineItem['Unit Price'] || 0,
        'Cost': lineItem['Cost'],
        'Is Taxable': lineItem['Is Taxable'] !== false, // Default to true
        'Warranty': lineItem['Warranty'],
        'Warranty Months': lineItem['Warranty Months'],
        'Labor Hours': lineItem['Labor Hours'],
        'Sort Order': existingLineItems.length + 1,
      };

      if (lineItem['Pricebook Item']) {
        lineItemFields['Pricebook Item'] = lineItem['Pricebook Item'];
      }

      if (lineItem['Added By Tech']) {
        lineItemFields['Added By Tech'] = lineItem['Added By Tech'];
      }

      if (lineItem['Inventory Item']) {
        lineItemFields['Inventory Item'] = lineItem['Inventory Item'];
      }

      const createdLineItem = await createRecord<JobLineItem>(Tables.JOB_LINE_ITEMS, lineItemFields);

      // Clear cache for this job
      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOB_LINE_ITEMS);

      // Emit event
      this.emit('job:lineItemAdded', { jobId, lineItem: createdLineItem });

      return { success: true, data: createdLineItem };
    } catch (error: any) {
      console.error('Error adding line item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Complete job
   */
  async completeJob(
    jobId: string,
    data: {
      workPerformed?: string;
      diagnosis?: string;
      technicianNotes?: string;
      customerSignature?: any;
      signedByName?: string;
      beforePhotos?: any[];
      afterPhotos?: any[];
      equipmentPhotos?: any[];
      customerFeedbackRating?: number;
      customerFeedbackText?: string;
    },
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      const currentStatus = job['Status'] as JobStatusType;
      if (currentStatus === 'completed') {
        return { success: false, error: 'Job is already completed' };
      }

      // Build completion fields
      const updateFields: Record<string, any> = {
        'Status': 'completed',
        'Completed At': new Date().toISOString(),
      };

      if (data.workPerformed) {
        updateFields['Work Performed'] = data.workPerformed;
      }

      if (data.diagnosis) {
        updateFields['Diagnosis'] = data.diagnosis;
      }

      if (data.technicianNotes) {
        updateFields['Technician Notes'] = data.technicianNotes;
      }

      if (data.customerSignature) {
        updateFields['Customer Signature'] = data.customerSignature;
        updateFields['Signed By Name'] = data.signedByName;
        updateFields['Signed At'] = new Date().toISOString();
      }

      if (data.beforePhotos) {
        updateFields['Before Photos'] = data.beforePhotos;
      }

      if (data.afterPhotos) {
        updateFields['After Photos'] = data.afterPhotos;
      }

      if (data.equipmentPhotos) {
        updateFields['Equipment Photos'] = data.equipmentPhotos;
      }

      if (data.customerFeedbackRating) {
        updateFields['Customer Feedback Rating'] = data.customerFeedbackRating;
      }

      if (data.customerFeedbackText) {
        updateFields['Customer Feedback Text'] = data.customerFeedbackText;
      }

      // Calculate actual duration if we have a start time
      if (job['Started At']) {
        const startedAt = new Date(job['Started At']);
        const completedAt = new Date();
        const durationMinutes = Math.round((completedAt.getTime() - startedAt.getTime()) / 60000);
        updateFields['Actual Duration Minutes'] = durationMinutes;
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, jobId, updateFields);

      // Clear cache
      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOBS);

      // Emit event
      this.emit('job:completed', { job: updatedJob });

      return { success: true, data: updatedJob };
    } catch (error: any) {
      console.error('Error completing job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete job
   */
  async deleteJob(jobId: string, userId: string): Promise<ServiceResponse<boolean>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      // Delete line items first
      const lineItems = await fetchAllRecords<JobLineItem>(Tables.JOB_LINE_ITEMS, {
        filterFormula: `{Job} = '${jobId}'`,
      });

      for (const lineItem of lineItems) {
        await deleteRecord(Tables.JOB_LINE_ITEMS, lineItem.id);
      }

      // Delete schedule events
      const scheduleEvents = await fetchAllRecords(Tables.SCHEDULE_EVENTS, {
        filterFormula: `FIND('${jobId}', ARRAYJOIN({Job}))`,
      });

      for (const event of scheduleEvents) {
        await deleteRecord(Tables.SCHEDULE_EVENTS, event.id);
      }

      // Delete the job
      await deleteRecord(Tables.JOBS, jobId);

      // Clear cache
      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOBS);
      clearTableCache(Tables.JOB_LINE_ITEMS);
      clearTableCache(Tables.SCHEDULE_EVENTS);

      // Emit event
      this.emit('job:deleted', { jobId, userId });

      return { success: true, data: true };
    } catch (error: any) {
      console.error('Error deleting job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Validate status transition
   */
  private isValidStatusTransition(from: JobStatusType, to: JobStatusType): boolean {
    const validTransitions = VALID_JOB_STATUS_TRANSITIONS[from];
    return validTransitions?.includes(to) ?? false;
  }

  /**
   * Get jobs for today (for dispatch board)
   */
  async getTodayJobs(date?: Date): Promise<ServiceResponse<Job[]>> {
    try {
      const targetDate = date || new Date();
      const dateStr = targetDate.toISOString().split('T')[0];

      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: `{Scheduled Date} = '${dateStr}'`,
        sort: [{ field: 'Scheduled Start Time', direction: 'asc' }],
      });

      return { success: true, data: jobs };
    } catch (error: any) {
      console.error('Error fetching today jobs:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get unassigned jobs
   */
  async getUnassignedJobs(): Promise<ServiceResponse<Job[]>> {
    try {
      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: `AND({Status} = 'unscheduled', {Technician} = BLANK())`,
        sort: [
          { field: 'Priority', direction: 'desc' },
          { field: 'Created At', direction: 'asc' },
        ],
      });

      return { success: true, data: jobs };
    } catch (error: any) {
      console.error('Error fetching unassigned jobs:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const jobService = new JobService();
export default jobService;
