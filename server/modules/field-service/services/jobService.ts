// Field Service Module - Job Service
// Core job management with FSM-validated status transitions and event emitters

import { EventEmitter } from 'events';
import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  combineFilters,
  buildLinkedRecordFilter,
  buildDateRangeFilter,
  clearCache,
  clearTableCache,
  generateNextNumber,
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
  CompleteJobRequest,
  AssignJobRequest,
  ServiceResponse,
  GPSCoordinates,
} from '../types';
import {
  JobStatus,
  JobType,
  Priority,
  Trade,
  VALID_JOB_STATUS_TRANSITIONS,
  DEFAULTS,
  VALIDATION,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} from '../constants';
import type { JobStatusType, ItemTypeType } from '../constants';

// ============================================================================
// JOB SERVICE CLASS (WITH EVENT EMITTER)
// ============================================================================

class JobService extends EventEmitter {
  constructor() {
    super();
  }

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
        return { success: false, error: ERROR_MESSAGES.CUSTOMER_NOT_FOUND };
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
        if (technician['Status'] !== 'available') {
          return { success: false, error: ERROR_MESSAGES.TECHNICIAN_UNAVAILABLE };
        }
      }

      // Generate job number
      const jobNumber = await generateNextNumber(
        Tables.JOBS,
        'Job Number',
        VALIDATION.JOB_NUMBER_PREFIX
      );

      // Determine initial status
      let status: JobStatusType = JobStatus.UNSCHEDULED;
      if (request.scheduledDate && request.technicianId) {
        status = JobStatus.SCHEDULED;
      } else if (request.scheduledDate) {
        status = JobStatus.SCHEDULED;
      }

      const jobFields: Record<string, any> = {
        'Job Number': jobNumber,
        'Customer': [request.customerId],
        'Location': [request.locationId],
        'Job Type': request.jobType,
        'Trade': request.trade,
        'Priority': request.priority,
        'Status': status,
        'Customer Reported Issue': request.customerReportedIssue,
        'Is Callback': request.isCallback || false,
        'Created By': userId,
      };

      if (request.technicianId) {
        jobFields['Technician'] = [request.technicianId];
      }

      if (request.scheduledDate) {
        jobFields['Scheduled Date'] = request.scheduledDate;
      }

      if (request.scheduledStartTime) {
        jobFields['Scheduled Start Time'] = request.scheduledStartTime;
      }

      if (request.scheduledEndTime) {
        jobFields['Scheduled End Time'] = request.scheduledEndTime;
      }

      if (request.durationMinutes) {
        jobFields['Duration Minutes'] = request.durationMinutes;
      } else {
        jobFields['Duration Minutes'] = DEFAULTS.DEFAULT_JOB_DURATION_MINUTES;
      }

      if (request.callbackForJobId) {
        jobFields['Callback For Job'] = [request.callbackForJobId];
      }

      const job = await createRecord<Job>(Tables.JOBS, jobFields);

      // Emit event for real-time updates
      this.emit('job:created', job);

      return { success: true, data: job, message: SUCCESS_MESSAGES.JOB_CREATED };
    } catch (error: any) {
      console.error('Error creating job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get job by ID with all related data
   */
  async getJobById(jobId: string): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: ERROR_MESSAGES.JOB_NOT_FOUND };
      }

      // Fetch related data in parallel
      const [customer, location, technician, lineItems, equipment] = await Promise.all([
        job['Customer']?.[0]
          ? findRecordById<Customer>(Tables.CUSTOMERS, job['Customer'][0])
          : Promise.resolve(null),
        job['Location']?.[0]
          ? findRecordById<ServiceLocation>(Tables.SERVICE_LOCATIONS, job['Location'][0])
          : Promise.resolve(null),
        job['Technician']?.[0]
          ? findRecordById<Technician>(Tables.TECHNICIANS, job['Technician'][0])
          : Promise.resolve(null),
        fetchAllRecords<JobLineItem>(Tables.JOB_LINE_ITEMS, {
          filterFormula: buildLinkedRecordFilter('Job', jobId),
          sort: [{ field: 'Sort Order', direction: 'asc' }],
        }),
        location && location['Customer']?.[0]
          ? fetchAllRecords<Equipment>(Tables.EQUIPMENT, {
              filterFormula: buildLinkedRecordFilter('Location', location.id),
            })
          : Promise.resolve([]),
      ]);

      const enrichedJob: Job = {
        ...job,
        customer: customer || undefined,
        location: location || undefined,
        technician: technician || undefined,
        lineItems,
        equipment,
      };

      return { success: true, data: enrichedJob };
    } catch (error: any) {
      console.error('Error fetching job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get jobs with filters
   */
  async getJobs(filters?: {
    customerId?: string;
    technicianId?: string;
    status?: JobStatusType;
    startDate?: string;
    endDate?: string;
    priority?: string;
    trade?: string;
    limit?: number;
  }): Promise<ServiceResponse<Job[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.customerId) {
        filterParts.push(buildLinkedRecordFilter('Customer', filters.customerId));
      }

      if (filters?.technicianId) {
        filterParts.push(buildLinkedRecordFilter('Technician', filters.technicianId));
      }

      if (filters?.status) {
        filterParts.push(`{Status} = '${filters.status}'`);
      }

      if (filters?.priority) {
        filterParts.push(`{Priority} = '${filters.priority}'`);
      }

      if (filters?.trade) {
        filterParts.push(`{Trade} = '${filters.trade}'`);
      }

      const dateFilter = buildDateRangeFilter(
        'Scheduled Date',
        filters?.startDate,
        filters?.endDate
      );
      if (dateFilter) {
        filterParts.push(dateFilter);
      }

      const filterFormula = combineFilters(filterParts);

      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula,
        sort: [{ field: 'Created At', direction: 'desc' }],
        maxRecords: filters?.limit || 100,
      });

      return { success: true, data: jobs };
    } catch (error: any) {
      console.error('Error fetching jobs:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update job status with FSM validation
   */
  async updateJobStatus(
    request: UpdateJobStatusRequest,
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
      if (!job) {
        return { success: false, error: ERROR_MESSAGES.JOB_NOT_FOUND };
      }

      const currentStatus = job['Status'];
      const newStatus = request.status;

      // Validate status transition using FSM
      if (!this.isValidStatusTransition(currentStatus, newStatus)) {
        return {
          success: false,
          error: `${ERROR_MESSAGES.INVALID_STATUS_TRANSITION}: ${currentStatus} → ${newStatus}`,
        };
      }

      const updateFields: Record<string, any> = {
        'Status': newStatus,
      };

      const now = new Date().toISOString();

      // Set timestamps based on status
      switch (newStatus) {
        case JobStatus.DISPATCHED:
          updateFields['Dispatched At'] = now;
          break;
        case JobStatus.EN_ROUTE:
          updateFields['En Route At'] = now;
          break;
        case JobStatus.ON_SITE:
          updateFields['On Site At'] = now;
          break;
        case JobStatus.IN_PROGRESS:
          updateFields['Started At'] = now;
          updateFields['Actual Start Time'] = now;
          break;
        case JobStatus.COMPLETED:
          updateFields['Completed At'] = now;
          updateFields['Actual End Time'] = now;
          // Calculate actual duration
          if (job['Actual Start Time']) {
            const start = new Date(job['Actual Start Time']).getTime();
            const end = new Date(now).getTime();
            updateFields['Actual Duration Minutes'] = Math.round((end - start) / 60000);
          }
          break;
        case JobStatus.INVOICED:
          updateFields['Invoiced At'] = now;
          break;
        case JobStatus.PAID:
          updateFields['Paid At'] = now;
          break;
        case JobStatus.CANCELLED:
          updateFields['Cancelled At'] = now;
          break;
      }

      if (request.technicianNotes) {
        updateFields['Technician Notes'] = request.technicianNotes;
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, request.jobId, updateFields);

      clearCache(`${Tables.JOBS}:${request.jobId}`);
      clearTableCache(Tables.JOBS);

      // Emit event for real-time updates
      this.emit('job:statusChanged', {
        job: updatedJob,
        previousStatus: currentStatus,
        newStatus,
        userId,
      });

      return { success: true, data: updatedJob };
    } catch (error: any) {
      console.error('Error updating job status:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Validate status transition using FSM
   */
  private isValidStatusTransition(from: JobStatusType, to: JobStatusType): boolean {
    const validTransitions = VALID_JOB_STATUS_TRANSITIONS[from];
    return validTransitions ? validTransitions.includes(to) : false;
  }

  /**
   * Assign job to technician
   */
  async assignJob(request: AssignJobRequest, userId: string): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
      if (!job) {
        return { success: false, error: ERROR_MESSAGES.JOB_NOT_FOUND };
      }

      // Check if already assigned
      if (job['Technician'] && job['Technician'].length > 0) {
        return { success: false, error: ERROR_MESSAGES.JOB_ALREADY_ASSIGNED };
      }

      // Validate technician exists and is available
      const technician = await findRecordById<Technician>(
        Tables.TECHNICIANS,
        request.technicianId
      );
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      if (technician['Status'] !== 'available' && technician['Status'] !== 'on_job') {
        return { success: false, error: ERROR_MESSAGES.TECHNICIAN_UNAVAILABLE };
      }

      const updateFields: Record<string, any> = {
        'Technician': [request.technicianId],
        'Status': JobStatus.SCHEDULED,
      };

      if (request.scheduledDate) {
        updateFields['Scheduled Date'] = request.scheduledDate;
      }

      if (request.scheduledStartTime) {
        updateFields['Scheduled Start Time'] = request.scheduledStartTime;
      }

      if (request.scheduledEndTime) {
        updateFields['Scheduled End Time'] = request.scheduledEndTime;
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, request.jobId, updateFields);

      clearCache(`${Tables.JOBS}:${request.jobId}`);
      clearTableCache(Tables.JOBS);

      // Emit event
      this.emit('job:assigned', {
        job: updatedJob,
        technicianId: request.technicianId,
        userId,
      });

      return {
        success: true,
        data: updatedJob,
        message: SUCCESS_MESSAGES.JOB_ASSIGNED,
      };
    } catch (error: any) {
      console.error('Error assigning job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Complete job with all final details
   */
  async completeJob(
    request: CompleteJobRequest,
    userId: string
  ): Promise<ServiceResponse<Job>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
      if (!job) {
        return { success: false, error: ERROR_MESSAGES.JOB_NOT_FOUND };
      }

      if (job['Status'] !== JobStatus.IN_PROGRESS) {
        return {
          success: false,
          error: 'Job must be in progress to complete',
        };
      }

      const now = new Date().toISOString();
      const updateFields: Record<string, any> = {
        'Status': JobStatus.COMPLETED,
        'Completed At': now,
        'Actual End Time': now,
        'Work Performed': request.workPerformed,
      };

      if (request.diagnosis) {
        updateFields['Diagnosis'] = request.diagnosis;
      }

      if (request.technicianNotes) {
        updateFields['Technician Notes'] = request.technicianNotes;
      }

      if (request.signature) {
        updateFields['Customer Signature'] = request.signature;
        updateFields['Signed At'] = now;
      }

      if (request.photosBefore) {
        updateFields['Photos Before'] = request.photosBefore;
      }

      if (request.photosAfter) {
        updateFields['Photos After'] = request.photosAfter;
      }

      // Calculate actual duration
      if (job['Actual Start Time']) {
        const start = new Date(job['Actual Start Time']).getTime();
        const end = new Date(now).getTime();
        updateFields['Actual Duration Minutes'] = Math.round((end - start) / 60000);
      }

      const updatedJob = await updateRecord<Job>(Tables.JOBS, request.jobId, updateFields);

      clearCache(`${Tables.JOBS}:${request.jobId}`);
      clearTableCache(Tables.JOBS);

      // Emit event
      this.emit('job:completed', {
        job: updatedJob,
        userId,
      });

      return {
        success: true,
        data: updatedJob,
        message: SUCCESS_MESSAGES.JOB_COMPLETED,
      };
    } catch (error: any) {
      console.error('Error completing job:', error);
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
        return { success: false, error: ERROR_MESSAGES.JOB_NOT_FOUND };
      }

      // Get current line item count for sort order
      const existingLineItems = await fetchAllRecords<JobLineItem>(Tables.JOB_LINE_ITEMS, {
        filterFormula: buildLinkedRecordFilter('Job', jobId),
      });

      const lineItemFields: Record<string, any> = {
        'Job': [jobId],
        'Item Type': lineItem['Item Type'],
        'Name': lineItem['Name'],
        'Description': lineItem['Description'],
        'Quantity': lineItem['Quantity'] || 1,
        'Unit Price': lineItem['Unit Price'] || 0,
        'Is Taxable': lineItem['Is Taxable'] !== false,
        'Sort Order': existingLineItems.length + 1,
      };

      if (lineItem['Pricebook Item']) {
        lineItemFields['Pricebook Item'] = lineItem['Pricebook Item'];
      }

      if (lineItem['Inventory Item']) {
        lineItemFields['Inventory Item'] = lineItem['Inventory Item'];
      }

      if (lineItem['Discount Percent'] !== undefined) {
        lineItemFields['Discount Percent'] = lineItem['Discount Percent'];
      }

      if (lineItem['Discount Amount'] !== undefined) {
        lineItemFields['Discount Amount'] = lineItem['Discount Amount'];
      }

      if (lineItem['Serial Number']) {
        lineItemFields['Serial Number'] = lineItem['Serial Number'];
      }

      if (lineItem['Warranty Months']) {
        lineItemFields['Warranty Months'] = lineItem['Warranty Months'];
      }

      const createdLineItem = await createRecord<JobLineItem>(
        Tables.JOB_LINE_ITEMS,
        lineItemFields
      );

      // Clear cache
      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOB_LINE_ITEMS);

      return { success: true, data: createdLineItem };
    } catch (error: any) {
      console.error('Error adding line item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete job
   */
  async deleteJob(jobId: string): Promise<ServiceResponse<boolean>> {
    try {
      const job = await findRecordById<Job>(Tables.JOBS, jobId);
      if (!job) {
        return { success: false, error: ERROR_MESSAGES.JOB_NOT_FOUND };
      }

      // Only allow deletion of unscheduled or cancelled jobs
      if (job['Status'] !== JobStatus.UNSCHEDULED && job['Status'] !== JobStatus.CANCELLED) {
        return {
          success: false,
          error: 'Only unscheduled or cancelled jobs can be deleted',
        };
      }

      await deleteRecord(Tables.JOBS, jobId);

      clearCache(`${Tables.JOBS}:${jobId}`);
      clearTableCache(Tables.JOBS);

      return { success: true, data: true };
    } catch (error: any) {
      console.error('Error deleting job:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const jobService = new JobService();
export default jobService;
