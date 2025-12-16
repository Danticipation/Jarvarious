// Field Service Module - Estimate Service
// Handles estimate creation, good-better-best options, PDF generation, and conversion to jobs

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  combineFilters,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import { jobService } from './jobService';
import type {
  Estimate,
  EstimateLineItem,
  Customer,
  ServiceLocation,
  Job,
  ServiceResponse,
} from '../types';
import { EstimateStatus, DEFAULTS, VALIDATION } from '../constants';

// ============================================================================
// ESTIMATE SERVICE CLASS
// ============================================================================

class EstimateService {
  /**
   * Create a new estimate
   */
  async createEstimate(
    data: Partial<Estimate>,
    userId: string
  ): Promise<ServiceResponse<Estimate>> {
    try {
      // Validate required fields
      if (!data['Customer'] || data['Customer'].length === 0) {
        return { success: false, error: 'Customer is required' };
      }

      // Validate customer exists
      const customer = await findRecordById<Customer>(Tables.CUSTOMERS, data['Customer'][0]);
      if (!customer) {
        return { success: false, error: 'Customer not found' };
      }

      // Calculate valid until date if not provided
      let validUntil = data['Valid Until'];
      if (!validUntil) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 30); // Default 30 days
        validUntil = futureDate.toISOString().split('T')[0];
      }

      const estimateFields: Record<string, any> = {
        'Customer': data['Customer'],
        'Location': data['Location'],
        'Job': data['Job'],
        'Technician': data['Technician'],
        'Estimate Type': data['Estimate Type'] || 'standard',
        'Status': 'draft',
        'Title': data['Title'],
        'Description': data['Description'],
        'Valid Until': validUntil,
        'Deposit Required': data['Deposit Required'] || false,
        'Deposit Amount': data['Deposit Amount'],
        'Financing Available': data['Financing Available'] || false,
        'Notes': data['Notes'],
        'Created By': userId,
      };

      if (data['Options JSON']) {
        estimateFields['Options JSON'] =
          typeof data['Options JSON'] === 'string'
            ? data['Options JSON']
            : JSON.stringify(data['Options JSON']);
      }

      if (data['Financing Terms JSON']) {
        estimateFields['Financing Terms JSON'] =
          typeof data['Financing Terms JSON'] === 'string'
            ? data['Financing Terms JSON']
            : JSON.stringify(data['Financing Terms JSON']);
      }

      const estimate = await createRecord<Estimate>(Tables.ESTIMATES, estimateFields);

      return { success: true, data: estimate };
    } catch (error: any) {
      console.error('Error creating estimate:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get estimate by ID with line items
   */
  async getEstimateById(estimateId: string): Promise<ServiceResponse<Estimate>> {
    try {
      const estimate = await findRecordById<Estimate>(Tables.ESTIMATES, estimateId);
      if (!estimate) {
        return { success: false, error: 'Estimate not found' };
      }

      // Fetch line items
      const lineItems = await fetchAllRecords<EstimateLineItem>(Tables.ESTIMATE_LINE_ITEMS, {
        filterFormula: `FIND('${estimateId}', ARRAYJOIN({Estimate}))`,
        sort: [{ field: 'Sort Order', direction: 'asc' }],
      });

      // Fetch customer
      const customer = estimate['Customer']?.[0]
        ? await findRecordById<Customer>(Tables.CUSTOMERS, estimate['Customer'][0])
        : null;

      // Fetch location if exists
      const location = estimate['Location']?.[0]
        ? await findRecordById<ServiceLocation>(Tables.SERVICE_LOCATIONS, estimate['Location'][0])
        : null;

      const enrichedEstimate: Estimate = {
        ...estimate,
        lineItems,
        customer: customer || undefined,
        location: location || undefined,
      };

      return { success: true, data: enrichedEstimate };
    } catch (error: any) {
      console.error('Error fetching estimate:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get estimates for a customer
   */
  async getEstimatesForCustomer(
    customerId: string,
    filters?: { status?: string; limit?: number }
  ): Promise<ServiceResponse<Estimate[]>> {
    try {
      const filterParts: string[] = [
        `FIND('${customerId}', ARRAYJOIN({Customer}))`,
      ];

      if (filters?.status) {
        filterParts.push(`{Status} = '${filters.status}'`);
      }

      const filterFormula = combineFilters(filterParts);

      const estimates = await fetchAllRecords<Estimate>(Tables.ESTIMATES, {
        filterFormula,
        sort: [{ field: 'Created At', direction: 'desc' }],
        maxRecords: filters?.limit || 50,
      });

      return { success: true, data: estimates };
    } catch (error: any) {
      console.error('Error fetching estimates:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Add line item to estimate
   */
  async addLineItem(
    estimateId: string,
    lineItem: Partial<EstimateLineItem>
  ): Promise<ServiceResponse<EstimateLineItem>> {
    try {
      const estimate = await findRecordById<Estimate>(Tables.ESTIMATES, estimateId);
      if (!estimate) {
        return { success: false, error: 'Estimate not found' };
      }

      // Get current line item count for sort order
      const existingLineItems = await fetchAllRecords<EstimateLineItem>(
        Tables.ESTIMATE_LINE_ITEMS,
        {
          filterFormula: `FIND('${estimateId}', ARRAYJOIN({Estimate}))`,
        }
      );

      const lineItemFields: Record<string, any> = {
        'Estimate': [estimateId],
        'Option Name': lineItem['Option Name'],
        'Pricebook Item': lineItem['Pricebook Item'],
        'Item Type': lineItem['Item Type'] || 'part',
        'Name': lineItem['Name'],
        'Description': lineItem['Description'],
        'Quantity': lineItem['Quantity'] || 1,
        'Unit Price': lineItem['Unit Price'] || 0,
        'Is Taxable': lineItem['Is Taxable'] !== false,
        'Sort Order': existingLineItems.length + 1,
      };

      const createdLineItem = await createRecord<EstimateLineItem>(
        Tables.ESTIMATE_LINE_ITEMS,
        lineItemFields
      );

      // Clear cache
      clearCache(`${Tables.ESTIMATES}:${estimateId}`);
      clearTableCache(Tables.ESTIMATE_LINE_ITEMS);

      return { success: true, data: createdLineItem };
    } catch (error: any) {
      console.error('Error adding line item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update estimate status
   */
  async updateEstimateStatus(
    estimateId: string,
    status: typeof EstimateStatus[keyof typeof EstimateStatus],
    notes?: string
  ): Promise<ServiceResponse<Estimate>> {
    try {
      const estimate = await findRecordById<Estimate>(Tables.ESTIMATES, estimateId);
      if (!estimate) {
        return { success: false, error: 'Estimate not found' };
      }

      const updateFields: Record<string, any> = {
        'Status': status,
      };

      const now = new Date().toISOString();

      // Set timestamps based on status
      switch (status) {
        case EstimateStatus.SENT:
          updateFields['Sent At'] = now;
          break;
        case EstimateStatus.VIEWED:
          if (!estimate['Viewed At']) {
            updateFields['Viewed At'] = now;
          }
          break;
        case EstimateStatus.APPROVED:
          updateFields['Approved At'] = now;
          break;
        case EstimateStatus.DECLINED:
          updateFields['Declined At'] = now;
          if (notes) {
            updateFields['Decline Reason'] = notes;
          }
          break;
      }

      const updatedEstimate = await updateRecord<Estimate>(
        Tables.ESTIMATES,
        estimateId,
        updateFields
      );

      clearCache(`${Tables.ESTIMATES}:${estimateId}`);
      clearTableCache(Tables.ESTIMATES);

      return { success: true, data: updatedEstimate };
    } catch (error: any) {
      console.error('Error updating estimate status:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Convert estimate to job
   */
  async convertToJob(
    estimateId: string,
    userId: string,
    options?: {
      scheduledDate?: string;
      scheduledStartTime?: string;
      technicianId?: string;
    }
  ): Promise<ServiceResponse<Job>> {
    try {
      const estimateResult = await this.getEstimateById(estimateId);
      if (!estimateResult.success || !estimateResult.data) {
        return { success: false, error: 'Estimate not found' };
      }

      const estimate = estimateResult.data;

      // Validate estimate can be converted
      if (estimate['Status'] === 'converted') {
        return { success: false, error: 'Estimate has already been converted to a job' };
      }

      if (estimate['Status'] !== 'approved') {
        return {
          success: false,
          error: 'Only approved estimates can be converted to jobs',
        };
      }

      if (!estimate['Customer'] || estimate['Customer'].length === 0) {
        return { success: false, error: 'Estimate has no customer' };
      }

      if (!estimate['Location'] || estimate['Location'].length === 0) {
        return { success: false, error: 'Estimate has no service location' };
      }

      // Create job from estimate
      const jobResult = await jobService.createJob(
        {
          customerId: estimate['Customer'][0],
          locationId: estimate['Location'][0],
          jobType: 'installation', // Default, can be customized
          trade: 'hvac', // TODO: Determine from estimate line items
          priority: 'medium',
          customerReportedIssue: estimate['Description'] || estimate['Title'],
          technicianId: options?.technicianId,
          scheduledDate: options?.scheduledDate,
          scheduledStartTime: options?.scheduledStartTime,
        },
        userId
      );

      if (!jobResult.success || !jobResult.data) {
        return {
          success: false,
          error: `Failed to create job: ${jobResult.error}`,
        };
      }

      const job = jobResult.data;

      // Copy line items from estimate to job
      if (estimate.lineItems && estimate.lineItems.length > 0) {
        for (const estimateItem of estimate.lineItems) {
          await jobService.addLineItem(
            job.id,
            {
              'Item Type': estimateItem['Item Type'] as any,
              'Name': estimateItem['Name'],
              'Description': estimateItem['Description'],
              'Quantity': estimateItem['Quantity'],
              'Unit Price': estimateItem['Unit Price'],
              'Is Taxable': estimateItem['Is Taxable'],
              'Pricebook Item': estimateItem['Pricebook Item'],
            },
            userId
          );
        }
      }

      // Update estimate status to converted
      await updateRecord(Tables.ESTIMATES, estimateId, {
        'Status': 'converted',
        'Converted To Job': [job.id],
      });

      clearCache(`${Tables.ESTIMATES}:${estimateId}`);
      clearTableCache(Tables.ESTIMATES);

      return { success: true, data: job };
    } catch (error: any) {
      console.error('Error converting estimate to job:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Mark estimate as sent
   */
  async markAsSent(estimateId: string): Promise<ServiceResponse<Estimate>> {
    return this.updateEstimateStatus(estimateId, EstimateStatus.SENT);
  }

  /**
   * Mark estimate as viewed
   */
  async markAsViewed(estimateId: string): Promise<ServiceResponse<Estimate>> {
    return this.updateEstimateStatus(estimateId, EstimateStatus.VIEWED);
  }

  /**
   * Approve estimate
   */
  async approveEstimate(
    estimateId: string,
    signature?: any,
    signedByName?: string
  ): Promise<ServiceResponse<Estimate>> {
    try {
      const estimate = await findRecordById<Estimate>(Tables.ESTIMATES, estimateId);
      if (!estimate) {
        return { success: false, error: 'Estimate not found' };
      }

      const updateFields: Record<string, any> = {
        'Status': 'approved',
        'Approved At': new Date().toISOString(),
      };

      if (signature) {
        updateFields['Customer Signature'] = signature;
        updateFields['Signed By Name'] = signedByName;
        updateFields['Signed At'] = new Date().toISOString();
      }

      const updatedEstimate = await updateRecord<Estimate>(
        Tables.ESTIMATES,
        estimateId,
        updateFields
      );

      clearCache(`${Tables.ESTIMATES}:${estimateId}`);
      clearTableCache(Tables.ESTIMATES);

      return { success: true, data: updatedEstimate };
    } catch (error: any) {
      console.error('Error approving estimate:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Decline estimate
   */
  async declineEstimate(
    estimateId: string,
    reason?: string
  ): Promise<ServiceResponse<Estimate>> {
    return this.updateEstimateStatus(estimateId, EstimateStatus.DECLINED, reason);
  }

  /**
   * Create good-better-best estimate
   */
  async createGoodBetterBest(
    customerId: string,
    locationId: string,
    options: {
      good: { name: string; description: string; items: Partial<EstimateLineItem>[] };
      better: { name: string; description: string; items: Partial<EstimateLineItem>[] };
      best: { name: string; description: string; items: Partial<EstimateLineItem>[] };
    },
    userId: string
  ): Promise<ServiceResponse<Estimate>> {
    try {
      // Create the estimate
      const estimateResult = await this.createEstimate(
        {
          'Customer': [customerId],
          'Location': [locationId],
          'Estimate Type': 'good_better_best',
          'Title': 'Good-Better-Best Options',
          'Options JSON': JSON.stringify({
            good: { name: options.good.name, description: options.good.description },
            better: { name: options.better.name, description: options.better.description },
            best: { name: options.best.name, description: options.best.description },
          }),
        },
        userId
      );

      if (!estimateResult.success || !estimateResult.data) {
        return estimateResult;
      }

      const estimate = estimateResult.data;

      // Add line items for each option
      const allItems = [
        ...options.good.items.map((item) => ({ ...item, 'Option Name': 'Good' })),
        ...options.better.items.map((item) => ({ ...item, 'Option Name': 'Better' })),
        ...options.best.items.map((item) => ({ ...item, 'Option Name': 'Best' })),
      ];

      for (const item of allItems) {
        await this.addLineItem(estimate.id, item as Partial<EstimateLineItem>);
      }

      // Fetch the complete estimate with line items
      return this.getEstimateById(estimate.id);
    } catch (error: any) {
      console.error('Error creating good-better-best estimate:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate estimate totals
   */
  async calculateTotals(estimateId: string, selectedOption?: string): Promise<ServiceResponse<{
    subtotal: number;
    taxAmount: number;
    total: number;
  }>> {
    try {
      const estimateResult = await this.getEstimateById(estimateId);
      if (!estimateResult.success || !estimateResult.data) {
        return { success: false, error: 'Estimate not found' };
      }

      const estimate = estimateResult.data;
      let lineItems = estimate.lineItems || [];

      // Filter by selected option if provided
      if (selectedOption) {
        lineItems = lineItems.filter((item) => item['Option Name'] === selectedOption);
      }

      // Calculate subtotal
      const subtotal = lineItems.reduce((sum, item) => {
        const quantity = item['Quantity'] || 1;
        const unitPrice = item['Unit Price'] || 0;
        return sum + quantity * unitPrice;
      }, 0);

      // Calculate tax (default to Phoenix rate)
      const taxRate = DEFAULTS.TAX_RATE_PERCENT / 100;
      const taxableAmount = lineItems
        .filter((item) => item['Is Taxable'] !== false)
        .reduce((sum, item) => {
          const quantity = item['Quantity'] || 1;
          const unitPrice = item['Unit Price'] || 0;
          return sum + quantity * unitPrice;
        }, 0);

      const taxAmount = taxableAmount * taxRate;
      const total = subtotal + taxAmount;

      return {
        success: true,
        data: {
          subtotal,
          taxAmount,
          total,
        },
      };
    } catch (error: any) {
      console.error('Error calculating estimate totals:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const estimateService = new EstimateService();
export default estimateService;
