import { Router, Request, Response } from "express";
import { paymentsService } from "./paymentsService.js";

const router = Router();

// ============================================================================
// Customer Management Endpoints
// ============================================================================

/**
 * POST /api/payments/customers
 * Create customer
 */
router.post('/customers', async (req: Request, res: Response) => {
  try {
    const { email, name, phone, description, currency, metadata } = req.body;

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, name'
      });
    }

    const customer = await paymentsService.createCustomer({
      email,
      name,
      phone,
      description,
      currency,
      metadata
    });

    res.status(201).json({ success: true, customer });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/customers
 * List customers
 */
router.get('/customers', async (req: Request, res: Response) => {
  try {
    const { email, limit } = req.query;

    const customers = await paymentsService.listCustomers({
      email: email as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: customers.length, customers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/customers/:customerId
 * Get customer
 */
router.get('/customers/:customerId', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    const customer = await paymentsService.getCustomer(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    res.json({ success: true, customer });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/payments/customers/:customerId
 * Update customer
 */
router.patch('/customers/:customerId', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const { email, name, phone, description, defaultPaymentMethod, metadata } = req.body;

    const customer = await paymentsService.updateCustomer(customerId, {
      email,
      name,
      phone,
      description,
      defaultPaymentMethod,
      metadata
    });

    res.json({ success: true, customer });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/payments/customers/:customerId
 * Delete customer
 */
router.delete('/customers/:customerId', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    await paymentsService.deleteCustomer(customerId);
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Payment Method Endpoints
// ============================================================================

/**
 * POST /api/payments/customers/:customerId/payment-methods
 * Add payment method
 */
router.post('/customers/:customerId/payment-methods', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const { type, details, billing, isDefault } = req.body;

    if (!type || !details || !billing) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: type, details, billing'
      });
    }

    const paymentMethod = await paymentsService.addPaymentMethod({
      customerId,
      type,
      details,
      billing,
      isDefault
    });

    res.status(201).json({ success: true, paymentMethod });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/customers/:customerId/payment-methods
 * List payment methods
 */
router.get('/customers/:customerId/payment-methods', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    const paymentMethods = await paymentsService.listPaymentMethods(customerId);
    res.json({ success: true, count: paymentMethods.length, paymentMethods });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/payments/customers/:customerId/payment-methods/:paymentMethodId/default
 * Set default payment method
 */
router.post('/customers/:customerId/payment-methods/:paymentMethodId/default', async (req: Request, res: Response) => {
  try {
    const { customerId, paymentMethodId } = req.params;

    const paymentMethod = await paymentsService.setDefaultPaymentMethod(customerId, paymentMethodId);
    res.json({ success: true, paymentMethod });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/payments/payment-methods/:paymentMethodId
 * Delete payment method
 */
router.delete('/payment-methods/:paymentMethodId', async (req: Request, res: Response) => {
  try {
    const { paymentMethodId } = req.params;

    await paymentsService.deletePaymentMethod(paymentMethodId);
    res.json({ success: true, message: 'Payment method deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Payment Processing Endpoints
// ============================================================================

/**
 * POST /api/payments/charges
 * Create payment
 */
router.post('/charges', async (req: Request, res: Response) => {
  try {
    const { amount, currency, customerId, method, description, metadata } = req.body;

    if (!amount || !currency || !customerId || !method) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, currency, customerId, method'
      });
    }

    const payment = await paymentsService.createPayment({
      amount,
      currency,
      customerId,
      method,
      description,
      metadata
    });

    res.status(201).json({ success: true, payment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/charges
 * List payments
 */
router.get('/charges', async (req: Request, res: Response) => {
  try {
    const { customerId, status, startDate, endDate, limit } = req.query;

    const payments = await paymentsService.listPayments({
      customerId: customerId as string,
      status: status as any,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: payments.length, payments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/charges/:paymentId
 * Get payment
 */
router.get('/charges/:paymentId', async (req: Request, res: Response) => {
  try {
    const { paymentId } = req.params;

    const payment = await paymentsService.getPayment(paymentId);
    if (!payment) {
      return res.status(404).json({ success: false, error: 'Payment not found' });
    }

    res.json({ success: true, payment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Subscription Endpoints
// ============================================================================

/**
 * POST /api/payments/subscriptions
 * Create subscription
 */
router.post('/subscriptions', async (req: Request, res: Response) => {
  try {
    const { customerId, planId, trialPeriodDays, metadata } = req.body;

    if (!customerId || !planId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: customerId, planId'
      });
    }

    const subscription = await paymentsService.createSubscription({
      customerId,
      planId,
      trialPeriodDays,
      metadata
    });

    res.status(201).json({ success: true, subscription });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/subscriptions
 * List subscriptions
 */
router.get('/subscriptions', async (req: Request, res: Response) => {
  try {
    const { customerId, status, limit } = req.query;

    const subscriptions = await paymentsService.listSubscriptions({
      customerId: customerId as string,
      status: status as any,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: subscriptions.length, subscriptions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/subscriptions/:subscriptionId
 * Get subscription
 */
router.get('/subscriptions/:subscriptionId', async (req: Request, res: Response) => {
  try {
    const { subscriptionId } = req.params;

    const subscription = await paymentsService.getSubscription(subscriptionId);
    if (!subscription) {
      return res.status(404).json({ success: false, error: 'Subscription not found' });
    }

    res.json({ success: true, subscription });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/payments/subscriptions/:subscriptionId
 * Cancel subscription
 */
router.delete('/subscriptions/:subscriptionId', async (req: Request, res: Response) => {
  try {
    const { subscriptionId } = req.params;
    const { cancelAtPeriodEnd } = req.body;

    const subscription = await paymentsService.cancelSubscription(
      subscriptionId,
      cancelAtPeriodEnd !== false
    );

    res.json({ success: true, subscription });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Subscription Plan Endpoints
// ============================================================================

/**
 * POST /api/payments/plans
 * Create subscription plan
 */
router.post('/plans', async (req: Request, res: Response) => {
  try {
    const { name, description, amount, currency, interval, intervalCount, trialPeriodDays, metadata } = req.body;

    if (!name || !amount || !currency || !interval || !intervalCount) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, amount, currency, interval, intervalCount'
      });
    }

    const plan = await paymentsService.createSubscriptionPlan({
      name,
      description,
      amount,
      currency,
      interval,
      intervalCount,
      trialPeriodDays,
      metadata
    });

    res.status(201).json({ success: true, plan });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/plans
 * List subscription plans
 */
router.get('/plans', async (req: Request, res: Response) => {
  try {
    const { activeOnly } = req.query;

    const plans = await paymentsService.listSubscriptionPlans(
      activeOnly !== 'false'
    );

    res.json({ success: true, count: plans.length, plans });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/plans/:planId
 * Get subscription plan
 */
router.get('/plans/:planId', async (req: Request, res: Response) => {
  try {
    const { planId } = req.params;

    const plan = await paymentsService.getSubscriptionPlan(planId);
    if (!plan) {
      return res.status(404).json({ success: false, error: 'Plan not found' });
    }

    res.json({ success: true, plan });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Invoice Endpoints
// ============================================================================

/**
 * POST /api/payments/invoices
 * Create invoice
 */
router.post('/invoices', async (req: Request, res: Response) => {
  try {
    const { customerId, subscriptionId, lineItems, tax, discount, dueDate, metadata } = req.body;

    if (!customerId || !lineItems || !Array.isArray(lineItems)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: customerId, lineItems'
      });
    }

    const invoice = await paymentsService.createInvoice({
      customerId,
      subscriptionId,
      lineItems,
      tax,
      discount,
      dueDate,
      metadata
    });

    res.status(201).json({ success: true, invoice });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/invoices
 * List invoices
 */
router.get('/invoices', async (req: Request, res: Response) => {
  try {
    const { customerId, status, limit } = req.query;

    const invoices = await paymentsService.listInvoices({
      customerId: customerId as string,
      status: status as any,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: invoices.length, invoices });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/invoices/:invoiceId
 * Get invoice
 */
router.get('/invoices/:invoiceId', async (req: Request, res: Response) => {
  try {
    const { invoiceId } = req.params;

    const invoice = await paymentsService.getInvoice(invoiceId);
    if (!invoice) {
      return res.status(404).json({ success: false, error: 'Invoice not found' });
    }

    res.json({ success: true, invoice });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/payments/invoices/:invoiceId/pay
 * Pay invoice
 */
router.post('/invoices/:invoiceId/pay', async (req: Request, res: Response) => {
  try {
    const { invoiceId } = req.params;

    const invoice = await paymentsService.payInvoice(invoiceId);
    res.json({ success: true, invoice });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Refund Endpoints
// ============================================================================

/**
 * POST /api/payments/refunds
 * Create refund
 */
router.post('/refunds', async (req: Request, res: Response) => {
  try {
    const { paymentId, amount, reason, metadata } = req.body;

    if (!paymentId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: paymentId'
      });
    }

    const refund = await paymentsService.createRefund({
      paymentId,
      amount,
      reason,
      metadata
    });

    res.status(201).json({ success: true, refund });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/refunds
 * List refunds
 */
router.get('/refunds', async (req: Request, res: Response) => {
  try {
    const { paymentId } = req.query;

    const refunds = await paymentsService.listRefunds(paymentId as string);
    res.json({ success: true, count: refunds.length, refunds });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/payments/refunds/:refundId
 * Get refund
 */
router.get('/refunds/:refundId', async (req: Request, res: Response) => {
  try {
    const { refundId } = req.params;

    const refund = await paymentsService.getRefund(refundId);
    if (!refund) {
      return res.status(404).json({ success: false, error: 'Refund not found' });
    }

    res.json({ success: true, refund });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/payments/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'payments',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      customers: 'available',
      payments: 'available',
      subscriptions: 'available',
      invoices: 'available',
      refunds: 'available'
    }
  });
});

export default router;
