// Field Service Module - Payment Service
// Handles Stripe payment processing, field payments, receipts, and refunds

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
  Payment,
  Customer,
  Job,
  Estimate,
  ServiceAgreement,
  CreatePaymentRequest,
  RefundPaymentRequest,
  ServiceResponse,
} from '../types';
import {
  PaymentStatus,
  PaymentMethod,
  VALIDATION,
  DEFAULTS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
} from '../constants';
import type { PaymentStatusType, PaymentMethodType } from '../constants';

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
    console.log('✅ Stripe initialized for Field Service payments');
  } catch (error) {
    console.warn('⚠️  Stripe package not installed. Install with: npm install stripe');
  }
}

// ============================================================================
// PAYMENT SERVICE CLASS
// ============================================================================

class PaymentService {
  /**
   * Create a payment (Stripe or field-collected)
   */
  async createPayment(
    request: CreatePaymentRequest,
    userId: string
  ): Promise<ServiceResponse<Payment>> {
    try {
      // Validate amount
      if (
        request.amount < VALIDATION.PAYMENT_AMOUNT_MIN ||
        request.amount > VALIDATION.PAYMENT_AMOUNT_MAX
      ) {
        return {
          success: false,
          error: `${ERROR_MESSAGES.PAYMENT_AMOUNT_INVALID}: Must be between $${VALIDATION.PAYMENT_AMOUNT_MIN} and $${VALIDATION.PAYMENT_AMOUNT_MAX}`,
        };
      }

      // Validate customer exists
      const customer = await findRecordById<Customer>(Tables.CUSTOMERS, request.customerId);
      if (!customer) {
        return { success: false, error: ERROR_MESSAGES.CUSTOMER_NOT_FOUND };
      }

      // Generate payment number
      const paymentNumber = await generateNextNumber(Tables.PAYMENTS, 'Payment Number', 'PAY');

      let paymentResult: any;

      if (
        request.paymentMethod === PaymentMethod.CREDIT_CARD &&
        request.stripePaymentMethodId
      ) {
        // Process Stripe payment
        paymentResult = await this.processStripePayment(
          request,
          customer,
          paymentNumber
        );
      } else {
        // Field-collected payment (cash, check, etc.)
        paymentResult = await this.processFieldPayment(
          request,
          customer,
          paymentNumber
        );
      }

      if (!paymentResult.success) {
        return paymentResult;
      }

      const payment = paymentResult.data;

      // Update job status to paid if applicable
      if (request.jobId && payment['Status'] === PaymentStatus.COMPLETED) {
        const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
        if (job && job['Status'] === 'invoiced') {
          await updateRecord(Tables.JOBS, request.jobId, {
            'Status': 'paid',
            'Paid At': new Date().toISOString(),
          });
          clearCache(`${Tables.JOBS}:${request.jobId}`);
        }
      }

      return {
        success: true,
        data: payment,
        message: SUCCESS_MESSAGES.PAYMENT_PROCESSED,
      };
    } catch (error: any) {
      console.error('Error creating payment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Process Stripe credit card payment
   */
  private async processStripePayment(
    request: CreatePaymentRequest,
    customer: Customer,
    paymentNumber: string
  ): Promise<ServiceResponse<Payment>> {
    try {
      if (!stripe) {
        return {
          success: false,
          error: 'Stripe is not configured. Please set STRIPE_SECRET_KEY.',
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

        // Save Stripe customer ID to Airtable
        await updateRecord(Tables.CUSTOMERS, customer.id, {
          'Stripe Customer ID': stripeCustomerId,
        });
      }

      // Calculate processing fee
      const amountCents = Math.round(request.amount * 100);
      const feeAmount =
        request.amount * (DEFAULTS.STRIPE_PROCESSING_FEE_PERCENT / 100) +
        DEFAULTS.STRIPE_PROCESSING_FEE_FIXED;
      const netAmount = request.amount - feeAmount;

      // Create payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountCents,
        currency: 'usd',
        customer: stripeCustomerId,
        payment_method: request.stripePaymentMethodId,
        confirm: true,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never',
        },
        metadata: {
          payment_number: paymentNumber,
          customer_id: customer.id,
          job_id: request.jobId || '',
          estimate_id: request.estimateId || '',
        },
      });

      if (paymentIntent.status !== 'succeeded') {
        return {
          success: false,
          error: `${ERROR_MESSAGES.PAYMENT_FAILED}: ${paymentIntent.status}`,
        };
      }

      // Get payment method details for card info
      const paymentMethod = await stripe.paymentMethods.retrieve(
        request.stripePaymentMethodId
      );

      // Create payment record in Airtable
      const paymentFields: Record<string, any> = {
        'Payment Number': paymentNumber,
        'Customer': [request.customerId],
        'Payment Method': PaymentMethod.CREDIT_CARD,
        'Status': PaymentStatus.COMPLETED,
        'Amount': request.amount,
        'Fee Amount': parseFloat(feeAmount.toFixed(2)),
        'Net Amount': parseFloat(netAmount.toFixed(2)),
        'Stripe Payment Intent ID': paymentIntent.id,
        'Stripe Charge ID': paymentIntent.latest_charge,
        'Card Last 4': paymentMethod.card?.last4,
        'Card Brand': paymentMethod.card?.brand,
        'Payment Date': new Date().toISOString().split('T')[0],
        'Receipt URL': paymentIntent.charges?.data[0]?.receipt_url,
      };

      if (request.jobId) {
        paymentFields['Job'] = [request.jobId];
      }

      if (request.estimateId) {
        paymentFields['Estimate'] = [request.estimateId];
      }

      if (request.serviceAgreementId) {
        paymentFields['Service Agreement'] = [request.serviceAgreementId];
      }

      if (request.notes) {
        paymentFields['Notes'] = request.notes;
      }

      const payment = await createRecord<Payment>(Tables.PAYMENTS, paymentFields);

      return { success: true, data: payment };
    } catch (error: any) {
      console.error('Error processing Stripe payment:', error);
      return {
        success: false,
        error: `${ERROR_MESSAGES.PAYMENT_FAILED}: ${error.message}`,
      };
    }
  }

  /**
   * Process field-collected payment (cash, check, ACH)
   */
  private async processFieldPayment(
    request: CreatePaymentRequest,
    customer: Customer,
    paymentNumber: string
  ): Promise<ServiceResponse<Payment>> {
    try {
      const paymentFields: Record<string, any> = {
        'Payment Number': paymentNumber,
        'Customer': [request.customerId],
        'Payment Method': request.paymentMethod,
        'Status': PaymentStatus.COMPLETED,
        'Amount': request.amount,
        'Net Amount': request.amount, // No fees for field-collected payments
        'Payment Date': new Date().toISOString().split('T')[0],
      };

      if (request.jobId) {
        paymentFields['Job'] = [request.jobId];
      }

      if (request.estimateId) {
        paymentFields['Estimate'] = [request.estimateId];
      }

      if (request.serviceAgreementId) {
        paymentFields['Service Agreement'] = [request.serviceAgreementId];
      }

      if (request.technicianId) {
        paymentFields['Collected By Technician'] = [request.technicianId];
      }

      if (request.checkNumber) {
        paymentFields['Check Number'] = request.checkNumber;
      }

      if (request.notes) {
        paymentFields['Notes'] = request.notes;
      }

      const payment = await createRecord<Payment>(Tables.PAYMENTS, paymentFields);

      return { success: true, data: payment };
    } catch (error: any) {
      console.error('Error processing field payment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get payment by ID
   */
  async getPaymentById(paymentId: string): Promise<ServiceResponse<Payment>> {
    try {
      const payment = await findRecordById<Payment>(Tables.PAYMENTS, paymentId);
      if (!payment) {
        return { success: false, error: 'Payment not found' };
      }

      // Fetch related customer and job if applicable
      const [customer, job] = await Promise.all([
        payment['Customer']?.[0]
          ? findRecordById<Customer>(Tables.CUSTOMERS, payment['Customer'][0])
          : Promise.resolve(null),
        payment['Job']?.[0]
          ? findRecordById<Job>(Tables.JOBS, payment['Job'][0])
          : Promise.resolve(null),
      ]);

      const enrichedPayment: Payment = {
        ...payment,
        customer: customer || undefined,
        job: job || undefined,
      };

      return { success: true, data: enrichedPayment };
    } catch (error: any) {
      console.error('Error fetching payment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get payments with filters
   */
  async getPayments(filters?: {
    customerId?: string;
    jobId?: string;
    status?: PaymentStatusType;
    paymentMethod?: PaymentMethodType;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<ServiceResponse<Payment[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.customerId) {
        filterParts.push(buildLinkedRecordFilter('Customer', filters.customerId));
      }

      if (filters?.jobId) {
        filterParts.push(buildLinkedRecordFilter('Job', filters.jobId));
      }

      if (filters?.status) {
        filterParts.push(`{Status} = '${filters.status}'`);
      }

      if (filters?.paymentMethod) {
        filterParts.push(`{Payment Method} = '${filters.paymentMethod}'`);
      }

      if (filters?.startDate) {
        filterParts.push(`IS_AFTER({Payment Date}, '${filters.startDate}')`);
      }

      if (filters?.endDate) {
        filterParts.push(`IS_BEFORE({Payment Date}, '${filters.endDate}')`);
      }

      const filterFormula = combineFilters(filterParts);

      const payments = await fetchAllRecords<Payment>(Tables.PAYMENTS, {
        filterFormula,
        sort: [{ field: 'Payment Date', direction: 'desc' }],
        maxRecords: filters?.limit || 100,
      });

      return { success: true, data: payments };
    } catch (error: any) {
      console.error('Error fetching payments:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Refund a payment
   */
  async refundPayment(
    request: RefundPaymentRequest,
    userId: string
  ): Promise<ServiceResponse<Payment>> {
    try {
      const payment = await findRecordById<Payment>(Tables.PAYMENTS, request.paymentId);
      if (!payment) {
        return { success: false, error: 'Payment not found' };
      }

      if (payment['Status'] !== PaymentStatus.COMPLETED) {
        return {
          success: false,
          error: 'Only completed payments can be refunded',
        };
      }

      const maxRefund = (payment['Amount'] || 0) - (payment['Refund Amount'] || 0);
      if (request.amount > maxRefund) {
        return {
          success: false,
          error: `${ERROR_MESSAGES.REFUND_AMOUNT_EXCEEDS}: Maximum refund amount is $${maxRefund.toFixed(2)}`,
        };
      }

      let status: PaymentStatusType = PaymentStatus.REFUNDED;
      const totalRefunded = (payment['Refund Amount'] || 0) + request.amount;
      if (totalRefunded < payment['Amount']) {
        status = PaymentStatus.PARTIALLY_REFUNDED;
      }

      const updateFields: Record<string, any> = {
        'Status': status,
        'Refund Amount': totalRefunded,
        'Refund Date': new Date().toISOString().split('T')[0],
        'Refund Reason': request.reason,
      };

      // Process Stripe refund if applicable
      if (payment['Payment Method'] === PaymentMethod.CREDIT_CARD && payment['Stripe Payment Intent ID']) {
        if (!stripe) {
          return {
            success: false,
            error: 'Stripe is not configured. Cannot process refund.',
          };
        }

        try {
          const refund = await stripe.refunds.create({
            payment_intent: payment['Stripe Payment Intent ID'],
            amount: Math.round(request.amount * 100),
            reason: 'requested_by_customer',
            metadata: {
              refund_reason: request.reason,
              refunded_by: userId,
            },
          });

          if (refund.status !== 'succeeded' && refund.status !== 'pending') {
            return {
              success: false,
              error: `Stripe refund failed: ${refund.status}`,
            };
          }
        } catch (error: any) {
          console.error('Error processing Stripe refund:', error);
          return {
            success: false,
            error: `Stripe refund error: ${error.message}`,
          };
        }
      }

      const updatedPayment = await updateRecord<Payment>(
        Tables.PAYMENTS,
        request.paymentId,
        updateFields
      );

      clearCache(`${Tables.PAYMENTS}:${request.paymentId}`);
      clearTableCache(Tables.PAYMENTS);

      return { success: true, data: updatedPayment };
    } catch (error: any) {
      console.error('Error refunding payment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get payment summary for a customer
   */
  async getCustomerPaymentSummary(customerId: string): Promise<ServiceResponse<{
    totalPaid: number;
    totalRefunded: number;
    paymentCount: number;
    averagePayment: number;
    lastPaymentDate?: string;
  }>> {
    try {
      const payments = await fetchAllRecords<Payment>(Tables.PAYMENTS, {
        filterFormula: buildLinkedRecordFilter('Customer', customerId),
      });

      const totalPaid = payments
        .filter((p) => p['Status'] === PaymentStatus.COMPLETED || p['Status'] === PaymentStatus.PARTIALLY_REFUNDED)
        .reduce((sum, p) => sum + (p['Amount'] || 0), 0);

      const totalRefunded = payments.reduce((sum, p) => sum + (p['Refund Amount'] || 0), 0);

      const paymentCount = payments.filter(
        (p) => p['Status'] === PaymentStatus.COMPLETED || p['Status'] === PaymentStatus.PARTIALLY_REFUNDED
      ).length;

      const averagePayment = paymentCount > 0 ? totalPaid / paymentCount : 0;

      const lastPayment = payments
        .filter((p) => p['Status'] === PaymentStatus.COMPLETED || p['Status'] === PaymentStatus.PARTIALLY_REFUNDED)
        .sort((a, b) => {
          const dateA = a['Payment Date'] || '';
          const dateB = b['Payment Date'] || '';
          return dateB.localeCompare(dateA);
        })[0];

      return {
        success: true,
        data: {
          totalPaid,
          totalRefunded,
          paymentCount,
          averagePayment,
          lastPaymentDate: lastPayment?.['Payment Date'],
        },
      };
    } catch (error: any) {
      console.error('Error getting customer payment summary:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const paymentService = new PaymentService();
export default paymentService;
