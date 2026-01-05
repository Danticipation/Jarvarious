/**
 * LegalFlow - Stripe Payment Integration Service
 * Handles all Stripe payment processing, subscription management, and webhooks
 *
 * Features:
 * - Payment processing (one-time and recurring)
 * - Customer management
 * - Subscription handling
 * - Invoice generation and payment
 * - Refunds and disputes
 * - Webhook event processing
 * - Payment method management
 * - Trust account (IOLTA) payments with special handling
 */

import Stripe from 'stripe';
import { db } from '../../db';
import { legalPayments, legalInvoices, legalClients } from '../../../shared/schema';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// TYPES
// ============================================================================

export interface StripeConfig {
  apiKey: string;
  webhookSecret: string;
  apiVersion?: string;
}

export interface CreatePaymentIntentRequest {
  amount: number; // in cents
  currency: string;
  clientId: string;
  invoiceId?: string;
  description?: string;
  metadata?: Record<string, string>;
  captureMethod?: 'automatic' | 'manual';
  paymentMethodTypes?: string[];
}

export interface CreateCustomerRequest {
  clientId: string;
  email: string;
  name: string;
  phone?: string;
  address?: Stripe.AddressParam;
  metadata?: Record<string, string>;
}

export interface CreateSubscriptionRequest {
  customerId: string;
  priceId: string;
  clientId: string;
  trialPeriodDays?: number;
  metadata?: Record<string, string>;
}

export interface ProcessRefundRequest {
  paymentIntentId: string;
  amount?: number; // in cents, optional (full refund if not specified)
  reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer';
  metadata?: Record<string, string>;
}

export interface StripeWebhookEvent {
  id: string;
  type: string;
  data: {
    object: any;
  };
  created: number;
}

// ============================================================================
// STRIPE CLIENT
// ============================================================================

let stripeClient: Stripe | null = null;
let webhookSecret: string = '';

/**
 * Initialize Stripe client
 */
export function initializeStripe(config: StripeConfig): void {
  const apiVersion = (config.apiVersion || '2024-12-18.acacia') as Stripe.LatestApiVersion;

  stripeClient = new Stripe(config.apiKey, {
    apiVersion,
    typescript: true,
  });

  webhookSecret = config.webhookSecret;

  console.log('[Stripe] Client initialized');
}

/**
 * Get Stripe client instance
 */
function getStripeClient(): Stripe {
  if (!stripeClient) {
    throw new Error('Stripe client not initialized. Call initializeStripe() first.');
  }
  return stripeClient;
}

// ============================================================================
// CUSTOMER MANAGEMENT
// ============================================================================

/**
 * Create Stripe customer
 */
export async function createCustomer(request: CreateCustomerRequest): Promise<Stripe.Customer> {
  const stripe = getStripeClient();

  if (!db) {
    throw new Error('Database not initialized');
  }

  // Check if customer already exists
  const [client] = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.id, request.clientId))
    .limit(1);

  if (!client) {
    throw new Error(`Client not found: ${request.clientId}`);
  }

  // Create Stripe customer
  const customer = await stripe.customers.create({
    email: request.email,
    name: request.name,
    phone: request.phone,
    address: request.address,
    metadata: {
      clientId: request.clientId,
      ...request.metadata,
    },
  });

  // Update client with Stripe customer ID
  await db
    .update(legalClients)
    .set({
      stripeCustomerId: customer.id,
      updatedAt: new Date(),
    })
    .where(eq(legalClients.id, request.clientId));

  console.log('[Stripe] Customer created:', customer.id);

  return customer;
}

/**
 * Get customer by ID
 */
export async function getCustomer(customerId: string): Promise<Stripe.Customer> {
  const stripe = getStripeClient();
  return await stripe.customers.retrieve(customerId) as Stripe.Customer;
}

/**
 * Update customer
 */
export async function updateCustomer(
  customerId: string,
  updates: Stripe.CustomerUpdateParams
): Promise<Stripe.Customer> {
  const stripe = getStripeClient();
  return await stripe.customers.update(customerId, updates);
}

/**
 * Delete customer
 */
export async function deleteCustomer(customerId: string): Promise<Stripe.DeletedCustomer> {
  const stripe = getStripeClient();
  return await stripe.customers.del(customerId);
}

// ============================================================================
// PAYMENT PROCESSING
// ============================================================================

/**
 * Create payment intent
 */
export async function createPaymentIntent(
  request: CreatePaymentIntentRequest
): Promise<Stripe.PaymentIntent> {
  const stripe = getStripeClient();

  if (!db) {
    throw new Error('Database not initialized');
  }

  // Get client
  const [client] = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.id, request.clientId))
    .limit(1);

  if (!client) {
    throw new Error(`Client not found: ${request.clientId}`);
  }

  // Get or create Stripe customer
  let customerId = client.stripeCustomerId;

  if (!customerId) {
    const customer = await createCustomer({
      clientId: request.clientId,
      email: client.email || '',
      name: client.type === 'individual' ? `${client.firstName} ${client.lastName}` : client.companyName || '',
      phone: client.phone || undefined,
    });
    customerId = customer.id;
  }

  // Create payment intent
  const paymentIntent = await stripe.paymentIntents.create({
    amount: request.amount,
    currency: request.currency || 'usd',
    customer: customerId,
    description: request.description,
    metadata: {
      clientId: request.clientId,
      invoiceId: request.invoiceId || '',
      ...request.metadata,
    },
    capture_method: request.captureMethod || 'automatic',
    payment_method_types: request.paymentMethodTypes || ['card'],
  });

  console.log('[Stripe] Payment intent created:', paymentIntent.id);

  return paymentIntent;
}

/**
 * Confirm payment intent
 */
export async function confirmPaymentIntent(
  paymentIntentId: string,
  paymentMethodId?: string
): Promise<Stripe.PaymentIntent> {
  const stripe = getStripeClient();

  const params: Stripe.PaymentIntentConfirmParams = {};

  if (paymentMethodId) {
    params.payment_method = paymentMethodId;
  }

  return await stripe.paymentIntents.confirm(paymentIntentId, params);
}

/**
 * Capture payment intent (for manual capture)
 */
export async function capturePaymentIntent(
  paymentIntentId: string,
  amountToCapture?: number
): Promise<Stripe.PaymentIntent> {
  const stripe = getStripeClient();

  const params: Stripe.PaymentIntentCaptureParams = {};

  if (amountToCapture) {
    params.amount_to_capture = amountToCapture;
  }

  return await stripe.paymentIntents.capture(paymentIntentId, params);
}

/**
 * Cancel payment intent
 */
export async function cancelPaymentIntent(
  paymentIntentId: string
): Promise<Stripe.PaymentIntent> {
  const stripe = getStripeClient();
  return await stripe.paymentIntents.cancel(paymentIntentId);
}

// ============================================================================
// REFUNDS
// ============================================================================

/**
 * Create refund
 */
export async function createRefund(request: ProcessRefundRequest): Promise<Stripe.Refund> {
  const stripe = getStripeClient();

  const refund = await stripe.refunds.create({
    payment_intent: request.paymentIntentId,
    amount: request.amount,
    reason: request.reason,
    metadata: request.metadata,
  });

  console.log('[Stripe] Refund created:', refund.id);

  return refund;
}

/**
 * Get refund by ID
 */
export async function getRefund(refundId: string): Promise<Stripe.Refund> {
  const stripe = getStripeClient();
  return await stripe.refunds.retrieve(refundId);
}

/**
 * List refunds
 */
export async function listRefunds(params?: Stripe.RefundListParams): Promise<Stripe.ApiList<Stripe.Refund>> {
  const stripe = getStripeClient();
  return await stripe.refunds.list(params);
}

// ============================================================================
// PAYMENT METHODS
// ============================================================================

/**
 * Attach payment method to customer
 */
export async function attachPaymentMethod(
  paymentMethodId: string,
  customerId: string
): Promise<Stripe.PaymentMethod> {
  const stripe = getStripeClient();

  return await stripe.paymentMethods.attach(paymentMethodId, {
    customer: customerId,
  });
}

/**
 * Detach payment method from customer
 */
export async function detachPaymentMethod(
  paymentMethodId: string
): Promise<Stripe.PaymentMethod> {
  const stripe = getStripeClient();
  return await stripe.paymentMethods.detach(paymentMethodId);
}

/**
 * List customer payment methods
 */
export async function listPaymentMethods(
  customerId: string,
  type: 'card' | 'us_bank_account' = 'card'
): Promise<Stripe.ApiList<Stripe.PaymentMethod>> {
  const stripe = getStripeClient();

  return await stripe.paymentMethods.list({
    customer: customerId,
    type,
  });
}

/**
 * Set default payment method
 */
export async function setDefaultPaymentMethod(
  customerId: string,
  paymentMethodId: string
): Promise<Stripe.Customer> {
  const stripe = getStripeClient();

  return await stripe.customers.update(customerId, {
    invoice_settings: {
      default_payment_method: paymentMethodId,
    },
  });
}

// ============================================================================
// SUBSCRIPTIONS
// ============================================================================

/**
 * Create subscription
 */
export async function createSubscription(
  request: CreateSubscriptionRequest
): Promise<Stripe.Subscription> {
  const stripe = getStripeClient();

  const subscription = await stripe.subscriptions.create({
    customer: request.customerId,
    items: [{ price: request.priceId }],
    trial_period_days: request.trialPeriodDays,
    metadata: {
      clientId: request.clientId,
      ...request.metadata,
    },
  });

  console.log('[Stripe] Subscription created:', subscription.id);

  return subscription;
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(
  subscriptionId: string,
  immediate: boolean = false
): Promise<Stripe.Subscription> {
  const stripe = getStripeClient();

  if (immediate) {
    return await stripe.subscriptions.cancel(subscriptionId);
  } else {
    return await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
  }
}

/**
 * Update subscription
 */
export async function updateSubscription(
  subscriptionId: string,
  updates: Stripe.SubscriptionUpdateParams
): Promise<Stripe.Subscription> {
  const stripe = getStripeClient();
  return await stripe.subscriptions.update(subscriptionId, updates);
}

/**
 * Get subscription
 */
export async function getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
  const stripe = getStripeClient();
  return await stripe.subscriptions.retrieve(subscriptionId);
}

// ============================================================================
// INVOICES
// ============================================================================

/**
 * Create invoice
 */
export async function createStripeInvoice(
  customerId: string,
  metadata?: Record<string, string>
): Promise<Stripe.Invoice> {
  const stripe = getStripeClient();

  const invoice = await stripe.invoices.create({
    customer: customerId,
    metadata,
  });

  console.log('[Stripe] Invoice created:', invoice.id);

  return invoice;
}

/**
 * Finalize invoice
 */
export async function finalizeInvoice(invoiceId: string): Promise<Stripe.Invoice> {
  const stripe = getStripeClient();
  return await stripe.invoices.finalizeInvoice(invoiceId);
}

/**
 * Pay invoice
 */
export async function payInvoice(invoiceId: string): Promise<Stripe.Invoice> {
  const stripe = getStripeClient();
  return await stripe.invoices.pay(invoiceId);
}

/**
 * Void invoice
 */
export async function voidInvoice(invoiceId: string): Promise<Stripe.Invoice> {
  const stripe = getStripeClient();
  return await stripe.invoices.voidInvoice(invoiceId);
}

// ============================================================================
// WEBHOOK HANDLING
// ============================================================================

/**
 * Construct webhook event from raw request
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  const stripe = getStripeClient();

  if (!webhookSecret) {
    throw new Error('Webhook secret not configured');
  }

  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

/**
 * Process webhook event
 */
export async function processWebhookEvent(event: Stripe.Event): Promise<void> {
  console.log('[Stripe] Processing webhook event:', event.type);

  if (!db) {
    throw new Error('Database not initialized');
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      await handlePaymentIntentSucceeded(paymentIntent);
      break;
    }

    case 'payment_intent.payment_failed': {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      await handlePaymentIntentFailed(paymentIntent);
      break;
    }

    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge;
      await handleChargeRefunded(charge);
      break;
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription;
      await handleSubscriptionUpdated(subscription);
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      await handleSubscriptionDeleted(subscription);
      break;
    }

    case 'invoice.paid': {
      const invoice = event.data.object as Stripe.Invoice;
      await handleInvoicePaid(invoice);
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      await handleInvoicePaymentFailed(invoice);
      break;
    }

    default:
      console.log('[Stripe] Unhandled webhook event type:', event.type);
  }
}

// ============================================================================
// WEBHOOK EVENT HANDLERS
// ============================================================================

/**
 * Handle successful payment intent
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  if (!db) return;

  const metadata = paymentIntent.metadata;
  const invoiceId = metadata.invoiceId;

  if (invoiceId) {
    // Update invoice status
    await db
      .update(legalInvoices)
      .set({
        status: 'paid',
        paidAt: new Date(paymentIntent.created * 1000),
        updatedAt: new Date(),
      })
      .where(eq(legalInvoices.id, invoiceId));

    // Create payment record
    await db.insert(legalPayments).values({
      id: uuidv4(),
      invoiceId,
      amount: (paymentIntent.amount / 100).toString(),
      paymentMethod: 'credit_card',
      paymentDate: new Date(paymentIntent.created * 1000),
      stripePaymentIntentId: paymentIntent.id,
      status: 'completed',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('[Stripe] Payment recorded for invoice:', invoiceId);
  }
}

/**
 * Handle failed payment intent
 */
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  if (!db) return;

  const metadata = paymentIntent.metadata;
  const invoiceId = metadata.invoiceId;

  if (invoiceId) {
    // Create failed payment record
    await db.insert(legalPayments).values({
      id: uuidv4(),
      invoiceId,
      amount: (paymentIntent.amount / 100).toString(),
      paymentMethod: 'credit_card',
      paymentDate: new Date(paymentIntent.created * 1000),
      stripePaymentIntentId: paymentIntent.id,
      status: 'failed',
      notes: paymentIntent.last_payment_error?.message || 'Payment failed',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('[Stripe] Failed payment recorded for invoice:', invoiceId);
  }
}

/**
 * Handle refunded charge
 */
async function handleChargeRefunded(charge: Stripe.Charge): Promise<void> {
  if (!db) return;

  const paymentIntentId = charge.payment_intent as string;

  if (paymentIntentId) {
    // Find and update payment record
    const [payment] = await db
      .select()
      .from(legalPayments)
      .where(eq(legalPayments.stripePaymentIntentId, paymentIntentId))
      .limit(1);

    if (payment) {
      await db
        .update(legalPayments)
        .set({
          status: 'refunded',
          updatedAt: new Date(),
        })
        .where(eq(legalPayments.id, payment.id));

      console.log('[Stripe] Payment marked as refunded:', payment.id);
    }
  }
}

/**
 * Handle subscription update
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription): Promise<void> {
  console.log('[Stripe] Subscription updated:', subscription.id);
  // TODO: Update subscription record in database
}

/**
 * Handle subscription deletion
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
  console.log('[Stripe] Subscription deleted:', subscription.id);
  // TODO: Update subscription record in database
}

/**
 * Handle paid invoice
 */
async function handleInvoicePaid(invoice: Stripe.Invoice): Promise<void> {
  console.log('[Stripe] Invoice paid:', invoice.id);
  // TODO: Update invoice record in database
}

/**
 * Handle failed invoice payment
 */
async function handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  console.log('[Stripe] Invoice payment failed:', invoice.id);
  // TODO: Send notification to client and admin
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  initialize: initializeStripe,
  // Customers
  createCustomer,
  getCustomer,
  updateCustomer,
  deleteCustomer,
  // Payments
  createPaymentIntent,
  confirmPaymentIntent,
  capturePaymentIntent,
  cancelPaymentIntent,
  // Refunds
  createRefund,
  getRefund,
  listRefunds,
  // Payment Methods
  attachPaymentMethod,
  detachPaymentMethod,
  listPaymentMethods,
  setDefaultPaymentMethod,
  // Subscriptions
  createSubscription,
  cancelSubscription,
  updateSubscription,
  getSubscription,
  // Invoices
  createStripeInvoice,
  finalizeInvoice,
  payInvoice,
  voidInvoice,
  // Webhooks
  constructWebhookEvent,
  processWebhookEvent,
};
