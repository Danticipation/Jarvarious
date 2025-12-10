import Airtable from 'airtable';

// ============================================================================
// Types and Interfaces
// ============================================================================

export type PaymentStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled' | 'refunded';
export type PaymentMethod = 'credit_card' | 'debit_card' | 'bank_account' | 'paypal' | 'apple_pay' | 'google_pay';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';
export type SubscriptionStatus = 'active' | 'cancelled' | 'past_due' | 'unpaid' | 'trialing';
export type BillingInterval = 'day' | 'week' | 'month' | 'year';
export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'void' | 'uncollectible';
export type RefundStatus = 'pending' | 'succeeded' | 'failed' | 'cancelled';

export interface Payment {
  id: string;
  amount: number;
  currency: Currency;
  status: PaymentStatus;
  method: PaymentMethod;
  description?: string;
  customerId: string;
  subscriptionId?: string;
  invoiceId?: string;
  metadata: Record<string, any>;
  paymentDetails: PaymentDetails;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
  succeededAt?: string;
  failedAt?: string;
}

export interface PaymentDetails {
  last4?: string;
  brand?: string;
  expiryMonth?: number;
  expiryYear?: number;
  country?: string;
  fingerprint?: string;
}

export interface PaymentMethodRecord {
  id: string;
  customerId: string;
  type: PaymentMethod;
  isDefault: boolean;
  details: PaymentDetails;
  billing: BillingDetails;
  createdAt: string;
  updatedAt: string;
}

export interface BillingDetails {
  name: string;
  email: string;
  phone?: string;
  address: Address;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  phone?: string;
  description?: string;
  defaultPaymentMethod?: string;
  currency: Currency;
  balance: number;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  status: SubscriptionStatus;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  cancelledAt?: string;
  trialStart?: string;
  trialEnd?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description?: string;
  amount: number;
  currency: Currency;
  interval: BillingInterval;
  intervalCount: number;
  trialPeriodDays?: number;
  metadata: Record<string, any>;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  customerId: string;
  subscriptionId?: string;
  status: InvoiceStatus;
  amount: number;
  amountDue: number;
  amountPaid: number;
  currency: Currency;
  lineItems: LineItem[];
  tax?: number;
  discount?: number;
  subtotal: number;
  total: number;
  dueDate?: string;
  paidAt?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
  taxRate?: number;
  metadata: Record<string, any>;
}

export interface Refund {
  id: string;
  paymentId: string;
  amount: number;
  currency: Currency;
  reason?: string;
  status: RefundStatus;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  succeededAt?: string;
}

export interface PaymentIntent {
  id: string;
  amount: number;
  currency: Currency;
  customerId: string;
  paymentMethod?: string;
  description?: string;
  status: 'requires_payment_method' | 'requires_confirmation' | 'requires_action' | 'processing' | 'succeeded' | 'cancelled';
  clientSecret: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Payout {
  id: string;
  amount: number;
  currency: Currency;
  destination: string;
  method: 'standard' | 'instant';
  status: 'pending' | 'in_transit' | 'paid' | 'failed' | 'cancelled';
  arrivalDate?: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Payments Service
// ============================================================================

export class PaymentsService {
  private base: Airtable.Base;

  constructor() {
    const apiKey = process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;

    if (!apiKey || !baseId) {
      throw new Error('Missing Airtable configuration');
    }

    this.base = new Airtable({ apiKey }).base(baseId);
  }

  // ==========================================================================
  // Customer Management
  // ==========================================================================

  async createCustomer(params: {
    email: string;
    name: string;
    phone?: string;
    description?: string;
    currency?: Currency;
    metadata?: Record<string, any>;
  }): Promise<Customer> {
    const now = new Date().toISOString();

    const record = await this.base('PaymentCustomers').create({
      email: params.email,
      name: params.name,
      phone: params.phone,
      description: params.description,
      currency: params.currency || 'USD',
      balance: 0,
      metadata: JSON.stringify(params.metadata || {}),
      createdAt: now,
      updatedAt: now
    });

    return this.formatCustomerRecord(record);
  }

  async getCustomer(customerId: string): Promise<Customer | null> {
    try {
      const record = await this.base('PaymentCustomers').find(customerId);
      return this.formatCustomerRecord(record);
    } catch (error) {
      return null;
    }
  }

  async updateCustomer(customerId: string, params: {
    email?: string;
    name?: string;
    phone?: string;
    description?: string;
    defaultPaymentMethod?: string;
    metadata?: Record<string, any>;
  }): Promise<Customer> {
    const updates: any = {
      updatedAt: new Date().toISOString()
    };

    if (params.email !== undefined) updates.email = params.email;
    if (params.name !== undefined) updates.name = params.name;
    if (params.phone !== undefined) updates.phone = params.phone;
    if (params.description !== undefined) updates.description = params.description;
    if (params.defaultPaymentMethod !== undefined) updates.defaultPaymentMethod = params.defaultPaymentMethod;
    if (params.metadata !== undefined) updates.metadata = JSON.stringify(params.metadata);

    const record = await this.base('PaymentCustomers').update(customerId, updates);
    return this.formatCustomerRecord(record);
  }

  async deleteCustomer(customerId: string): Promise<void> {
    await this.base('PaymentCustomers').destroy(customerId);
  }

  async listCustomers(params?: {
    email?: string;
    limit?: number;
  }): Promise<Customer[]> {
    const filterByFormula = params?.email
      ? `{email} = '${params.email}'`
      : '';

    const records = await this.base('PaymentCustomers')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params?.limit || 100
      })
      .all();

    return records.map(record => this.formatCustomerRecord(record));
  }

  // ==========================================================================
  // Payment Method Management
  // ==========================================================================

  async addPaymentMethod(params: {
    customerId: string;
    type: PaymentMethod;
    details: PaymentDetails;
    billing: BillingDetails;
    isDefault?: boolean;
  }): Promise<PaymentMethodRecord> {
    const now = new Date().toISOString();

    const record = await this.base('PaymentMethods').create({
      customerId: params.customerId,
      type: params.type,
      isDefault: params.isDefault || false,
      details: JSON.stringify(params.details),
      billing: JSON.stringify(params.billing),
      createdAt: now,
      updatedAt: now
    });

    // If set as default, update customer
    if (params.isDefault) {
      await this.updateCustomer(params.customerId, {
        defaultPaymentMethod: record.id
      });
    }

    return this.formatPaymentMethodRecord(record);
  }

  async listPaymentMethods(customerId: string): Promise<PaymentMethodRecord[]> {
    const records = await this.base('PaymentMethods')
      .select({
        filterByFormula: `{customerId} = '${customerId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatPaymentMethodRecord(record));
  }

  async setDefaultPaymentMethod(customerId: string, paymentMethodId: string): Promise<PaymentMethodRecord> {
    // Remove default from all other payment methods
    const methods = await this.listPaymentMethods(customerId);
    for (const method of methods) {
      if (method.isDefault && method.id !== paymentMethodId) {
        await this.base('PaymentMethods').update(method.id, { isDefault: false });
      }
    }

    // Set new default
    const record = await this.base('PaymentMethods').update(paymentMethodId, {
      isDefault: true,
      updatedAt: new Date().toISOString()
    });

    // Update customer
    await this.updateCustomer(customerId, {
      defaultPaymentMethod: paymentMethodId
    });

    return this.formatPaymentMethodRecord(record);
  }

  async deletePaymentMethod(paymentMethodId: string): Promise<void> {
    await this.base('PaymentMethods').destroy(paymentMethodId);
  }

  // ==========================================================================
  // Payment Processing
  // ==========================================================================

  async createPayment(params: {
    amount: number;
    currency: Currency;
    customerId: string;
    method: PaymentMethod;
    description?: string;
    metadata?: Record<string, any>;
  }): Promise<Payment> {
    const now = new Date().toISOString();

    // Simulate payment processing
    const status: PaymentStatus = Math.random() > 0.1 ? 'succeeded' : 'failed';

    const record = await this.base('Payments').create({
      amount: params.amount,
      currency: params.currency,
      status,
      method: params.method,
      description: params.description,
      customerId: params.customerId,
      metadata: JSON.stringify(params.metadata || {}),
      paymentDetails: JSON.stringify({
        last4: '4242',
        brand: 'visa',
        country: 'US'
      }),
      failureReason: status === 'failed' ? 'Insufficient funds' : undefined,
      createdAt: now,
      updatedAt: now,
      succeededAt: status === 'succeeded' ? now : undefined,
      failedAt: status === 'failed' ? now : undefined
    });

    return this.formatPaymentRecord(record);
  }

  async getPayment(paymentId: string): Promise<Payment | null> {
    try {
      const record = await this.base('Payments').find(paymentId);
      return this.formatPaymentRecord(record);
    } catch (error) {
      return null;
    }
  }

  async listPayments(params?: {
    customerId?: string;
    status?: PaymentStatus;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<Payment[]> {
    const filterFormulas: string[] = [];

    if (params?.customerId) {
      filterFormulas.push(`{customerId} = '${params.customerId}'`);
    }
    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }
    if (params?.startDate) {
      filterFormulas.push(`{createdAt} >= '${params.startDate}'`);
    }
    if (params?.endDate) {
      filterFormulas.push(`{createdAt} <= '${params.endDate}'`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('Payments')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params?.limit || 100
      })
      .all();

    return records.map(record => this.formatPaymentRecord(record));
  }

  // ==========================================================================
  // Subscriptions
  // ==========================================================================

  async createSubscription(params: {
    customerId: string;
    planId: string;
    trialPeriodDays?: number;
    metadata?: Record<string, any>;
  }): Promise<Subscription> {
    const now = new Date().toISOString();
    const plan = await this.getSubscriptionPlan(params.planId);

    if (!plan) {
      throw new Error('Subscription plan not found');
    }

    const currentPeriodStart = new Date();
    const currentPeriodEnd = new Date(currentPeriodStart);

    // Calculate period end based on interval
    switch (plan.interval) {
      case 'day':
        currentPeriodEnd.setDate(currentPeriodEnd.getDate() + plan.intervalCount);
        break;
      case 'week':
        currentPeriodEnd.setDate(currentPeriodEnd.getDate() + (plan.intervalCount * 7));
        break;
      case 'month':
        currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + plan.intervalCount);
        break;
      case 'year':
        currentPeriodEnd.setFullYear(currentPeriodEnd.getFullYear() + plan.intervalCount);
        break;
    }

    let trialStart: string | undefined;
    let trialEnd: string | undefined;
    let status: SubscriptionStatus = 'active';

    if (params.trialPeriodDays && params.trialPeriodDays > 0) {
      trialStart = now;
      const trialEndDate = new Date(currentPeriodStart);
      trialEndDate.setDate(trialEndDate.getDate() + params.trialPeriodDays);
      trialEnd = trialEndDate.toISOString();
      status = 'trialing';
    }

    const record = await this.base('Subscriptions').create({
      customerId: params.customerId,
      planId: params.planId,
      status,
      currentPeriodStart: currentPeriodStart.toISOString(),
      currentPeriodEnd: currentPeriodEnd.toISOString(),
      cancelAtPeriodEnd: false,
      trialStart,
      trialEnd,
      metadata: JSON.stringify(params.metadata || {}),
      createdAt: now,
      updatedAt: now
    });

    return this.formatSubscriptionRecord(record);
  }

  async getSubscription(subscriptionId: string): Promise<Subscription | null> {
    try {
      const record = await this.base('Subscriptions').find(subscriptionId);
      return this.formatSubscriptionRecord(record);
    } catch (error) {
      return null;
    }
  }

  async cancelSubscription(subscriptionId: string, cancelAtPeriodEnd: boolean = true): Promise<Subscription> {
    const now = new Date().toISOString();

    const updates: any = {
      cancelAtPeriodEnd,
      updatedAt: now
    };

    if (!cancelAtPeriodEnd) {
      updates.status = 'cancelled';
      updates.cancelledAt = now;
    }

    const record = await this.base('Subscriptions').update(subscriptionId, updates);
    return this.formatSubscriptionRecord(record);
  }

  async listSubscriptions(params?: {
    customerId?: string;
    status?: SubscriptionStatus;
    limit?: number;
  }): Promise<Subscription[]> {
    const filterFormulas: string[] = [];

    if (params?.customerId) {
      filterFormulas.push(`{customerId} = '${params.customerId}'`);
    }
    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('Subscriptions')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params?.limit || 100
      })
      .all();

    return records.map(record => this.formatSubscriptionRecord(record));
  }

  // ==========================================================================
  // Subscription Plans
  // ==========================================================================

  async createSubscriptionPlan(params: {
    name: string;
    description?: string;
    amount: number;
    currency: Currency;
    interval: BillingInterval;
    intervalCount: number;
    trialPeriodDays?: number;
    metadata?: Record<string, any>;
  }): Promise<SubscriptionPlan> {
    const now = new Date().toISOString();

    const record = await this.base('SubscriptionPlans').create({
      name: params.name,
      description: params.description,
      amount: params.amount,
      currency: params.currency,
      interval: params.interval,
      intervalCount: params.intervalCount,
      trialPeriodDays: params.trialPeriodDays,
      metadata: JSON.stringify(params.metadata || {}),
      active: true,
      createdAt: now,
      updatedAt: now
    });

    return this.formatSubscriptionPlanRecord(record);
  }

  async getSubscriptionPlan(planId: string): Promise<SubscriptionPlan | null> {
    try {
      const record = await this.base('SubscriptionPlans').find(planId);
      return this.formatSubscriptionPlanRecord(record);
    } catch (error) {
      return null;
    }
  }

  async listSubscriptionPlans(activeOnly: boolean = true): Promise<SubscriptionPlan[]> {
    const filterByFormula = activeOnly ? '{active} = TRUE()' : '';

    const records = await this.base('SubscriptionPlans')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'amount', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatSubscriptionPlanRecord(record));
  }

  // ==========================================================================
  // Invoices
  // ==========================================================================

  async createInvoice(params: {
    customerId: string;
    subscriptionId?: string;
    lineItems: LineItem[];
    tax?: number;
    discount?: number;
    dueDate?: string;
    metadata?: Record<string, any>;
  }): Promise<Invoice> {
    const now = new Date().toISOString();

    const subtotal = params.lineItems.reduce((sum, item) => sum + item.amount, 0);
    const tax = params.tax || 0;
    const discount = params.discount || 0;
    const total = subtotal + tax - discount;

    const record = await this.base('Invoices').create({
      customerId: params.customerId,
      subscriptionId: params.subscriptionId,
      status: 'open',
      amount: total,
      amountDue: total,
      amountPaid: 0,
      currency: 'USD',
      lineItems: JSON.stringify(params.lineItems),
      tax,
      discount,
      subtotal,
      total,
      dueDate: params.dueDate,
      metadata: JSON.stringify(params.metadata || {}),
      createdAt: now,
      updatedAt: now
    });

    return this.formatInvoiceRecord(record);
  }

  async payInvoice(invoiceId: string): Promise<Invoice> {
    const now = new Date().toISOString();

    const invoice = await this.getInvoice(invoiceId);
    if (!invoice) {
      throw new Error('Invoice not found');
    }

    const record = await this.base('Invoices').update(invoiceId, {
      status: 'paid',
      amountPaid: invoice.total,
      amountDue: 0,
      paidAt: now,
      updatedAt: now
    });

    return this.formatInvoiceRecord(record);
  }

  async getInvoice(invoiceId: string): Promise<Invoice | null> {
    try {
      const record = await this.base('Invoices').find(invoiceId);
      return this.formatInvoiceRecord(record);
    } catch (error) {
      return null;
    }
  }

  async listInvoices(params?: {
    customerId?: string;
    status?: InvoiceStatus;
    limit?: number;
  }): Promise<Invoice[]> {
    const filterFormulas: string[] = [];

    if (params?.customerId) {
      filterFormulas.push(`{customerId} = '${params.customerId}'`);
    }
    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('Invoices')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params?.limit || 100
      })
      .all();

    return records.map(record => this.formatInvoiceRecord(record));
  }

  // ==========================================================================
  // Refunds
  // ==========================================================================

  async createRefund(params: {
    paymentId: string;
    amount?: number;
    reason?: string;
    metadata?: Record<string, any>;
  }): Promise<Refund> {
    const now = new Date().toISOString();

    const payment = await this.getPayment(params.paymentId);
    if (!payment) {
      throw new Error('Payment not found');
    }

    const refundAmount = params.amount || payment.amount;

    if (refundAmount > payment.amount) {
      throw new Error('Refund amount cannot exceed payment amount');
    }

    // Simulate refund processing
    const status: RefundStatus = Math.random() > 0.05 ? 'succeeded' : 'failed';

    const record = await this.base('Refunds').create({
      paymentId: params.paymentId,
      amount: refundAmount,
      currency: payment.currency,
      reason: params.reason,
      status,
      metadata: JSON.stringify(params.metadata || {}),
      createdAt: now,
      updatedAt: now,
      succeededAt: status === 'succeeded' ? now : undefined
    });

    // Update payment status if full refund
    if (status === 'succeeded' && refundAmount === payment.amount) {
      await this.base('Payments').update(params.paymentId, {
        status: 'refunded',
        updatedAt: now
      });
    }

    return this.formatRefundRecord(record);
  }

  async getRefund(refundId: string): Promise<Refund | null> {
    try {
      const record = await this.base('Refunds').find(refundId);
      return this.formatRefundRecord(record);
    } catch (error) {
      return null;
    }
  }

  async listRefunds(paymentId?: string): Promise<Refund[]> {
    const filterByFormula = paymentId
      ? `{paymentId} = '${paymentId}'`
      : '';

    const records = await this.base('Refunds')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatRefundRecord(record));
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private formatCustomerRecord(record: any): Customer {
    return {
      id: record.id,
      email: record.fields.email,
      name: record.fields.name,
      phone: record.fields.phone,
      description: record.fields.description,
      defaultPaymentMethod: record.fields.defaultPaymentMethod,
      currency: record.fields.currency,
      balance: record.fields.balance,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatPaymentMethodRecord(record: any): PaymentMethodRecord {
    return {
      id: record.id,
      customerId: record.fields.customerId,
      type: record.fields.type,
      isDefault: record.fields.isDefault,
      details: JSON.parse(record.fields.details || '{}'),
      billing: JSON.parse(record.fields.billing || '{}'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatPaymentRecord(record: any): Payment {
    return {
      id: record.id,
      amount: record.fields.amount,
      currency: record.fields.currency,
      status: record.fields.status,
      method: record.fields.method,
      description: record.fields.description,
      customerId: record.fields.customerId,
      subscriptionId: record.fields.subscriptionId,
      invoiceId: record.fields.invoiceId,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      paymentDetails: JSON.parse(record.fields.paymentDetails || '{}'),
      failureReason: record.fields.failureReason,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      succeededAt: record.fields.succeededAt,
      failedAt: record.fields.failedAt
    };
  }

  private formatSubscriptionRecord(record: any): Subscription {
    return {
      id: record.id,
      customerId: record.fields.customerId,
      planId: record.fields.planId,
      status: record.fields.status,
      currentPeriodStart: record.fields.currentPeriodStart,
      currentPeriodEnd: record.fields.currentPeriodEnd,
      cancelAtPeriodEnd: record.fields.cancelAtPeriodEnd,
      cancelledAt: record.fields.cancelledAt,
      trialStart: record.fields.trialStart,
      trialEnd: record.fields.trialEnd,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatSubscriptionPlanRecord(record: any): SubscriptionPlan {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      amount: record.fields.amount,
      currency: record.fields.currency,
      interval: record.fields.interval,
      intervalCount: record.fields.intervalCount,
      trialPeriodDays: record.fields.trialPeriodDays,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      active: record.fields.active,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatInvoiceRecord(record: any): Invoice {
    return {
      id: record.id,
      customerId: record.fields.customerId,
      subscriptionId: record.fields.subscriptionId,
      status: record.fields.status,
      amount: record.fields.amount,
      amountDue: record.fields.amountDue,
      amountPaid: record.fields.amountPaid,
      currency: record.fields.currency,
      lineItems: JSON.parse(record.fields.lineItems || '[]'),
      tax: record.fields.tax,
      discount: record.fields.discount,
      subtotal: record.fields.subtotal,
      total: record.fields.total,
      dueDate: record.fields.dueDate,
      paidAt: record.fields.paidAt,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatRefundRecord(record: any): Refund {
    return {
      id: record.id,
      paymentId: record.fields.paymentId,
      amount: record.fields.amount,
      currency: record.fields.currency,
      reason: record.fields.reason,
      status: record.fields.status,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      succeededAt: record.fields.succeededAt
    };
  }
}

export const paymentsService = new PaymentsService();
