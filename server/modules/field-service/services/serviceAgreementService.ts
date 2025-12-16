// Field Service Module - Service Agreement Service
// Service agreements, contracts, Stripe subscriptions, and benefit tracking

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  combineFilters,
  buildLinkedRecordFilter,
  clearCache,
  clearTableCache,
  generateNextNumber,
} from './fieldServiceAirtable';
import type {
  ServiceAgreement,
  Customer,
  ServiceLocation,
  ServiceResponse,
} from '../types';
import {
  ServiceAgreementStatus,
  VALIDATION,
  ERROR_MESSAGES,
} from '../constants';
import type { ServiceAgreementStatusType } from '../constants';

// Stripe configuration
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_AVAILABLE = Boolean(STRIPE_SECRET_KEY);

// Initialize Stripe if available
let stripe: any = null;
if (STRIPE_AVAILABLE) {
  try {
    const Stripe = require('stripe');
    stripe = new Stripe(STRIPE_SECRET_KEY, {
      apiVersion: '2023-10-16',
    });
  } catch (error) {
    console.warn('⚠️  Stripe package not installed for service agreements');
  }
}

// ============================================================================
// SERVICE AGREEMENT SERVICE CLASS
// ============================================================================

class ServiceAgreementService {
  /**
   * Create a new service agreement
   */
  async createServiceAgreement(
    data: Partial<ServiceAgreement>,
    userId: string,
    createStripeSubscription: boolean = false
  ): Promise<ServiceResponse<ServiceAgreement>> {
    try {
      // Validate required fields
      if (!data['Customer'] || data['Customer'].length === 0) {
        return { success: false, error: 'Customer is required' };
      }

      if (!data['Location'] || data['Location'].length === 0) {
        return { success: false, error: 'Service location is required' };
      }

      if (!data['Plan Name'] || !data['Monthly Price'] || !data['Start Date']) {
        return {
          success: false,
          error: 'Plan Name, Monthly Price, and Start Date are required',
        };
      }

      // Validate customer exists
      const customer = await findRecordById<Customer>(
        Tables.CUSTOMERS,
        data['Customer'][0]
      );
      if (!customer) {
        return { success: false, error: ERROR_MESSAGES.CUSTOMER_NOT_FOUND };
      }

      // Validate location exists
      const location = await findRecordById<ServiceLocation>(
        Tables.SERVICE_LOCATIONS,
        data['Location'][0]
      );
      if (!location) {
        return { success: false, error: 'Service location not found' };
      }

      // Validate duration
      const startDate = new Date(data['Start Date']);
      let endDate: Date | null = null;

      if (data['End Date']) {
        endDate = new Date(data['End Date']);
        const durationMonths = this.calculateMonthsDifference(startDate, endDate);

        if (
          durationMonths < VALIDATION.SERVICE_AGREEMENT_MIN_MONTHS ||
          durationMonths > VALIDATION.SERVICE_AGREEMENT_MAX_MONTHS
        ) {
          return {
            success: false,
            error: `Service agreement duration must be between ${VALIDATION.SERVICE_AGREEMENT_MIN_MONTHS} and ${VALIDATION.SERVICE_AGREEMENT_MAX_MONTHS} months`,
          };
        }
      }

      // Generate agreement number
      const agreementNumber = await generateNextNumber(
        Tables.SERVICE_AGREEMENTS,
        'Agreement Number',
        'SA'
      );

      let stripeSubscriptionId: string | undefined;

      // Create Stripe subscription if requested
      if (createStripeSubscription) {
        const stripeResult = await this.createStripeSubscription(
          customer,
          data['Monthly Price'],
          data['Plan Name']
        );

        if (!stripeResult.success) {
          return stripeResult;
        }

        stripeSubscriptionId = stripeResult.data;
      }

      const agreementFields: Record<string, any> = {
        'Agreement Number': agreementNumber,
        'Customer': data['Customer'],
        'Location': data['Location'],
        'Status': ServiceAgreementStatus.ACTIVE,
        'Plan Name': data['Plan Name'],
        'Description': data['Description'],
        'Monthly Price': data['Monthly Price'],
        'Annual Price': data['Annual Price'],
        'Start Date': data['Start Date'],
        'End Date': data['End Date'],
        'Auto Renew': data['Auto Renew'] !== false,
        'Visits Per Year': data['Visits Per Year'] || 2,
        'Visits Used': 0,
        'Discount Percent': data['Discount Percent'],
        'Priority Service': data['Priority Service'] || false,
        'Extended Hours': data['Extended Hours'] || false,
        'Notes': data['Notes'],
      };

      if (data['Benefits JSON']) {
        agreementFields['Benefits JSON'] =
          typeof data['Benefits JSON'] === 'string'
            ? data['Benefits JSON']
            : JSON.stringify(data['Benefits JSON']);
      }

      if (stripeSubscriptionId) {
        agreementFields['Stripe Subscription ID'] = stripeSubscriptionId;
      }

      const agreement = await createRecord<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementFields
      );

      return { success: true, data: agreement };
    } catch (error: any) {
      console.error('Error creating service agreement:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Create Stripe subscription for service agreement
   */
  private async createStripeSubscription(
    customer: Customer,
    monthlyPrice: number,
    planName: string
  ): Promise<ServiceResponse<string>> {
    try {
      if (!stripe) {
        return {
          success: false,
          error: 'Stripe is not configured. Cannot create subscription.',
        };
      }

      // Create or get Stripe customer
      let stripeCustomerId = (customer as any)['Stripe Customer ID'];
      if (!stripeCustomerId) {
        const stripeCustomer = await stripe.customers.create({
          email: customer['Email'],
          name: `${customer['First Name']} ${customer['Last Name']}`,
          phone: customer['Primary Phone'],
          metadata: {
            airtable_id: customer.id,
          },
        });
        stripeCustomerId = stripeCustomer.id;

        // Save Stripe customer ID
        await updateRecord(Tables.CUSTOMERS, customer.id, {
          'Stripe Customer ID': stripeCustomerId,
        });
      }

      // Create price object
      const price = await stripe.prices.create({
        unit_amount: Math.round(monthlyPrice * 100),
        currency: 'usd',
        recurring: {
          interval: 'month',
        },
        product_data: {
          name: planName,
        },
      });

      // Create subscription
      const subscription = await stripe.subscriptions.create({
        customer: stripeCustomerId,
        items: [{ price: price.id }],
        metadata: {
          plan_name: planName,
          customer_id: customer.id,
        },
      });

      return { success: true, data: subscription.id };
    } catch (error: any) {
      console.error('Error creating Stripe subscription:', error);
      return {
        success: false,
        error: `Stripe subscription failed: ${error.message}`,
      };
    }
  }

  /**
   * Get service agreement by ID
   */
  async getServiceAgreementById(
    agreementId: string
  ): Promise<ServiceResponse<ServiceAgreement>> {
    try {
      const agreement = await findRecordById<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId
      );
      if (!agreement) {
        return { success: false, error: 'Service agreement not found' };
      }

      // Fetch related data
      const [customer, location] = await Promise.all([
        agreement['Customer']?.[0]
          ? findRecordById<Customer>(Tables.CUSTOMERS, agreement['Customer'][0])
          : Promise.resolve(null),
        agreement['Location']?.[0]
          ? findRecordById<ServiceLocation>(
              Tables.SERVICE_LOCATIONS,
              agreement['Location'][0]
            )
          : Promise.resolve(null),
      ]);

      const enrichedAgreement: ServiceAgreement = {
        ...agreement,
        customer: customer || undefined,
        location: location || undefined,
      };

      return { success: true, data: enrichedAgreement };
    } catch (error: any) {
      console.error('Error fetching service agreement:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get service agreements with filters
   */
  async getServiceAgreements(filters?: {
    customerId?: string;
    status?: ServiceAgreementStatusType;
    expiringInDays?: number;
    limit?: number;
  }): Promise<ServiceResponse<ServiceAgreement[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.customerId) {
        filterParts.push(buildLinkedRecordFilter('Customer', filters.customerId));
      }

      if (filters?.status) {
        filterParts.push(`{Status} = '${filters.status}'`);
      }

      if (filters?.expiringInDays !== undefined) {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + filters.expiringInDays);
        const futureDateStr = futureDate.toISOString().split('T')[0];

        filterParts.push(`AND({End Date} <= '${futureDateStr}', {Auto Renew} = FALSE())`);
      }

      const filterFormula = combineFilters(filterParts);

      const agreements = await fetchAllRecords<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        {
          filterFormula,
          sort: [{ field: 'Start Date', direction: 'desc' }],
          maxRecords: filters?.limit || 100,
        }
      );

      return { success: true, data: agreements };
    } catch (error: any) {
      console.error('Error fetching service agreements:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update service agreement
   */
  async updateServiceAgreement(
    agreementId: string,
    updates: Partial<ServiceAgreement>
  ): Promise<ServiceResponse<ServiceAgreement>> {
    try {
      const agreement = await findRecordById<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId
      );
      if (!agreement) {
        return { success: false, error: 'Service agreement not found' };
      }

      const updateFields: Record<string, any> = {};

      const allowedFields = [
        'Plan Name',
        'Description',
        'Monthly Price',
        'Annual Price',
        'End Date',
        'Auto Renew',
        'Visits Per Year',
        'Discount Percent',
        'Priority Service',
        'Extended Hours',
        'Benefits JSON',
        'Notes',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof ServiceAgreement] !== undefined) {
          if (field === 'Benefits JSON' && typeof updates[field as keyof ServiceAgreement] === 'object') {
            updateFields[field] = JSON.stringify(updates[field as keyof ServiceAgreement]);
          } else {
            updateFields[field] = updates[field as keyof ServiceAgreement];
          }
        }
      }

      const updatedAgreement = await updateRecord<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId,
        updateFields
      );

      clearCache(`${Tables.SERVICE_AGREEMENTS}:${agreementId}`);
      clearTableCache(Tables.SERVICE_AGREEMENTS);

      return { success: true, data: updatedAgreement };
    } catch (error: any) {
      console.error('Error updating service agreement:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Increment visits used for service agreement
   */
  async incrementVisitsUsed(agreementId: string): Promise<ServiceResponse<ServiceAgreement>> {
    try {
      const agreement = await findRecordById<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId
      );
      if (!agreement) {
        return { success: false, error: 'Service agreement not found' };
      }

      if (agreement['Status'] !== ServiceAgreementStatus.ACTIVE) {
        return {
          success: false,
          error: ERROR_MESSAGES.SERVICE_AGREEMENT_NOT_ACTIVE,
        };
      }

      const visitsUsed = (agreement['Visits Used'] || 0) + 1;
      const visitsPerYear = agreement['Visits Per Year'] || 0;

      const updatedAgreement = await updateRecord<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId,
        { 'Visits Used': visitsUsed }
      );

      clearCache(`${Tables.SERVICE_AGREEMENTS}:${agreementId}`);
      clearTableCache(Tables.SERVICE_AGREEMENTS);

      return { success: true, data: updatedAgreement };
    } catch (error: any) {
      console.error('Error incrementing visits used:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Cancel service agreement
   */
  async cancelServiceAgreement(
    agreementId: string,
    reason: string,
    cancelStripeSubscription: boolean = false
  ): Promise<ServiceResponse<ServiceAgreement>> {
    try {
      const agreement = await findRecordById<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId
      );
      if (!agreement) {
        return { success: false, error: 'Service agreement not found' };
      }

      // Cancel Stripe subscription if requested
      if (cancelStripeSubscription && agreement['Stripe Subscription ID']) {
        if (!stripe) {
          return {
            success: false,
            error: 'Stripe is not configured. Cannot cancel subscription.',
          };
        }

        try {
          await stripe.subscriptions.cancel(agreement['Stripe Subscription ID']);
        } catch (error: any) {
          console.error('Error canceling Stripe subscription:', error);
          return {
            success: false,
            error: `Failed to cancel Stripe subscription: ${error.message}`,
          };
        }
      }

      const updatedAgreement = await updateRecord<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId,
        {
          'Status': ServiceAgreementStatus.CANCELLED,
          'Cancellation Date': new Date().toISOString().split('T')[0],
          'Cancellation Reason': reason,
        }
      );

      clearCache(`${Tables.SERVICE_AGREEMENTS}:${agreementId}`);
      clearTableCache(Tables.SERVICE_AGREEMENTS);

      return { success: true, data: updatedAgreement };
    } catch (error: any) {
      console.error('Error canceling service agreement:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Renew service agreement
   */
  async renewServiceAgreement(
    agreementId: string,
    newEndDate: string
  ): Promise<ServiceResponse<ServiceAgreement>> {
    try {
      const agreement = await findRecordById<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId
      );
      if (!agreement) {
        return { success: false, error: 'Service agreement not found' };
      }

      const updatedAgreement = await updateRecord<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId,
        {
          'Status': ServiceAgreementStatus.ACTIVE,
          'End Date': newEndDate,
          'Visits Used': 0, // Reset visits for new term
        }
      );

      clearCache(`${Tables.SERVICE_AGREEMENTS}:${agreementId}`);
      clearTableCache(Tables.SERVICE_AGREEMENTS);

      return { success: true, data: updatedAgreement };
    } catch (error: any) {
      console.error('Error renewing service agreement:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if service agreement has visits remaining
   */
  async hasVisitsRemaining(agreementId: string): Promise<ServiceResponse<{
    hasVisits: boolean;
    visitsUsed: number;
    visitsPerYear: number;
    visitsRemaining: number;
  }>> {
    try {
      const agreement = await findRecordById<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        agreementId
      );
      if (!agreement) {
        return { success: false, error: 'Service agreement not found' };
      }

      const visitsUsed = agreement['Visits Used'] || 0;
      const visitsPerYear = agreement['Visits Per Year'] || 0;
      const visitsRemaining = visitsPerYear - visitsUsed;

      return {
        success: true,
        data: {
          hasVisits: visitsRemaining > 0,
          visitsUsed,
          visitsPerYear,
          visitsRemaining: Math.max(0, visitsRemaining),
        },
      };
    } catch (error: any) {
      console.error('Error checking visits remaining:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get expiring service agreements (for reminders)
   */
  async getExpiringServiceAgreements(
    daysBeforeExpiration: number = 30
  ): Promise<ServiceResponse<ServiceAgreement[]>> {
    try {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + daysBeforeExpiration);
      const futureDateStr = futureDate.toISOString().split('T')[0];

      const agreements = await fetchAllRecords<ServiceAgreement>(
        Tables.SERVICE_AGREEMENTS,
        {
          filterFormula: `AND({Status} = '${ServiceAgreementStatus.ACTIVE}', {End Date} <= '${futureDateStr}', {Auto Renew} = FALSE())`,
          sort: [{ field: 'End Date', direction: 'asc' }],
        }
      );

      return { success: true, data: agreements };
    } catch (error: any) {
      console.error('Error fetching expiring service agreements:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate months difference between two dates
   */
  private calculateMonthsDifference(startDate: Date, endDate: Date): number {
    const yearsDiff = endDate.getFullYear() - startDate.getFullYear();
    const monthsDiff = endDate.getMonth() - startDate.getMonth();
    return yearsDiff * 12 + monthsDiff;
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const serviceAgreementService = new ServiceAgreementService();
export default serviceAgreementService;
