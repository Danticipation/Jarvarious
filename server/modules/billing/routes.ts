import { Router, type Request, type Response } from 'express';
import quoteService from './quoteService.js';
import invoiceService from './invoiceService.js';
import pricingService from './pricingService.js';

const router = Router();

// ============================================
// QUOTE ENDPOINTS
// ============================================

/**
 * Create a new quote
 * POST /api/billing/quotes
 */
router.post('/quotes', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.createQuote(req.body);

    if (result.success) {
      res.json({
        success: true,
        quoteId: result.quoteId,
        quoteNumber: result.quoteNumber,
        message: `Quote ${result.quoteNumber} created successfully`
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Quote creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error creating quote'
    });
  }
});

/**
 * Get quote by ID
 * GET /api/billing/quotes/:quoteId
 */
router.get('/quotes/:quoteId', async (req: Request, res: Response) => {
  try {
    const quote = await quoteService.getQuote(req.params.quoteId);

    if (quote) {
      res.json({ success: true, quote });
    } else {
      res.status(404).json({ success: false, error: 'Quote not found' });
    }
  } catch (error) {
    console.error('Quote fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching quote'
    });
  }
});

/**
 * List quotes with optional filters
 * GET /api/billing/quotes?status=sent&companyName=Acme
 */
router.get('/quotes', async (req: Request, res: Response) => {
  try {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.companyName) filters.companyName = req.query.companyName;

    const quotes = await quoteService.listQuotes(filters);
    res.json({ success: true, quotes, count: quotes.length });
  } catch (error) {
    console.error('Quote list error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error listing quotes'
    });
  }
});

/**
 * Update quote
 * PATCH /api/billing/quotes/:quoteId
 */
router.patch('/quotes/:quoteId', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.updateQuote({
      quoteId: req.params.quoteId,
      ...req.body
    });

    if (result.success) {
      res.json({ success: true, message: 'Quote updated successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Quote update error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error updating quote'
    });
  }
});

/**
 * Generate PDF for quote
 * POST /api/billing/quotes/:quoteId/generate-pdf
 */
router.post('/quotes/:quoteId/generate-pdf', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.generateQuotePDF(req.params.quoteId);

    if (result.success) {
      res.json({
        success: true,
        filePath: result.filePath,
        driveLink: result.driveLink,
        message: 'PDF generated successfully'
      });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error generating PDF'
    });
  }
});

/**
 * Send quote to customer
 * POST /api/billing/quotes/:quoteId/send
 */
router.post('/quotes/:quoteId/send', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.sendQuote(req.params.quoteId);

    if (result.success) {
      res.json({ success: true, message: 'Quote sent successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Quote send error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error sending quote'
    });
  }
});

/**
 * Accept quote
 * POST /api/billing/quotes/:quoteId/accept
 */
router.post('/quotes/:quoteId/accept', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.acceptQuote(req.params.quoteId);

    if (result.success) {
      res.json({ success: true, message: 'Quote accepted successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Quote accept error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error accepting quote'
    });
  }
});

/**
 * Reject quote
 * POST /api/billing/quotes/:quoteId/reject
 */
router.post('/quotes/:quoteId/reject', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.rejectQuote(req.params.quoteId);

    if (result.success) {
      res.json({ success: true, message: 'Quote rejected' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Quote reject error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error rejecting quote'
    });
  }
});

/**
 * Delete quote
 * DELETE /api/billing/quotes/:quoteId
 */
router.delete('/quotes/:quoteId', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.deleteQuote(req.params.quoteId);

    if (result.success) {
      res.json({ success: true, message: 'Quote deleted successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Quote delete error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error deleting quote'
    });
  }
});

/**
 * Mark expired quotes
 * POST /api/billing/quotes/mark-expired
 */
router.post('/quotes/mark-expired', async (req: Request, res: Response) => {
  try {
    const result = await quoteService.markExpiredQuotes();
    res.json({
      success: true,
      expiredCount: result.expiredCount,
      message: `Marked ${result.expiredCount} quotes as expired`
    });
  } catch (error) {
    console.error('Mark expired quotes error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error marking expired quotes'
    });
  }
});

// ============================================
// INVOICE ENDPOINTS
// ============================================

/**
 * Create a new invoice
 * POST /api/billing/invoices
 */
router.post('/invoices', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.createInvoice(req.body);

    if (result.success) {
      res.json({
        success: true,
        invoiceId: result.invoiceId,
        invoiceNumber: result.invoiceNumber,
        message: `Invoice ${result.invoiceNumber} created successfully`
      });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Invoice creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error creating invoice'
    });
  }
});

/**
 * Create invoice from quote
 * POST /api/billing/invoices/from-quote
 */
router.post('/invoices/from-quote', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.createInvoiceFromQuote(req.body);

    if (result.success) {
      res.json({
        success: true,
        invoiceId: result.invoiceId,
        invoiceNumber: result.invoiceNumber,
        message: `Invoice ${result.invoiceNumber} created from quote`
      });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Invoice from quote error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error creating invoice from quote'
    });
  }
});

/**
 * Get invoice by ID
 * GET /api/billing/invoices/:invoiceId
 */
router.get('/invoices/:invoiceId', async (req: Request, res: Response) => {
  try {
    const invoice = await invoiceService.getInvoice(req.params.invoiceId);

    if (invoice) {
      res.json({ success: true, invoice });
    } else {
      res.status(404).json({ success: false, error: 'Invoice not found' });
    }
  } catch (error) {
    console.error('Invoice fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching invoice'
    });
  }
});

/**
 * List invoices with optional filters
 * GET /api/billing/invoices?status=sent&companyName=Acme
 */
router.get('/invoices', async (req: Request, res: Response) => {
  try {
    const filters: any = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.companyName) filters.companyName = req.query.companyName;

    const invoices = await invoiceService.listInvoices(filters);
    res.json({ success: true, invoices, count: invoices.length });
  } catch (error) {
    console.error('Invoice list error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error listing invoices'
    });
  }
});

/**
 * Update invoice status
 * PATCH /api/billing/invoices/:invoiceId/status
 */
router.patch('/invoices/:invoiceId/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const result = await invoiceService.updateInvoiceStatus(req.params.invoiceId, status);

    if (result.success) {
      res.json({ success: true, message: 'Invoice status updated successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Invoice status update error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error updating invoice status'
    });
  }
});

/**
 * Send invoice to customer
 * POST /api/billing/invoices/:invoiceId/send
 */
router.post('/invoices/:invoiceId/send', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.sendInvoice(req.params.invoiceId);

    if (result.success) {
      res.json({ success: true, message: 'Invoice sent successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Invoice send error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error sending invoice'
    });
  }
});

/**
 * Record payment for invoice
 * POST /api/billing/invoices/:invoiceId/payments
 */
router.post('/invoices/:invoiceId/payments', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.recordPayment({
      invoiceId: req.params.invoiceId,
      ...req.body
    });

    if (result.success) {
      res.json({ success: true, message: 'Payment recorded successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Payment record error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error recording payment'
    });
  }
});

/**
 * Create Stripe payment intent for invoice
 * POST /api/billing/invoices/:invoiceId/stripe-payment-intent
 */
router.post('/invoices/:invoiceId/stripe-payment-intent', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.createStripePaymentIntent(req.params.invoiceId);

    if (result.success) {
      res.json({
        success: true,
        clientSecret: result.clientSecret,
        message: 'Stripe payment intent created'
      });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Stripe payment intent error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error creating Stripe payment intent'
    });
  }
});

/**
 * Cancel invoice
 * POST /api/billing/invoices/:invoiceId/cancel
 */
router.post('/invoices/:invoiceId/cancel', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.cancelInvoice(req.params.invoiceId);

    if (result.success) {
      res.json({ success: true, message: 'Invoice cancelled successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Invoice cancel error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error cancelling invoice'
    });
  }
});

/**
 * Delete invoice (draft only)
 * DELETE /api/billing/invoices/:invoiceId
 */
router.delete('/invoices/:invoiceId', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.deleteInvoice(req.params.invoiceId);

    if (result.success) {
      res.json({ success: true, message: 'Invoice deleted successfully' });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Invoice delete error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error deleting invoice'
    });
  }
});

/**
 * Mark overdue invoices
 * POST /api/billing/invoices/mark-overdue
 */
router.post('/invoices/mark-overdue', async (req: Request, res: Response) => {
  try {
    const result = await invoiceService.markOverdueInvoices();
    res.json({
      success: true,
      overdueCount: result.overdueCount,
      message: `Marked ${result.overdueCount} invoices as overdue`
    });
  } catch (error) {
    console.error('Mark overdue invoices error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error marking overdue invoices'
    });
  }
});

// ============================================
// PRICING ENDPOINTS
// ============================================

/**
 * Get all service packages
 * GET /api/billing/pricing/packages
 */
router.get('/pricing/packages', async (req: Request, res: Response) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const packages = await pricingService.getServicePackages(includeInactive);
    res.json({ success: true, packages, count: packages.length });
  } catch (error) {
    console.error('Get packages error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching packages'
    });
  }
});

/**
 * Get service package by ID
 * GET /api/billing/pricing/packages/:packageId
 */
router.get('/pricing/packages/:packageId', async (req: Request, res: Response) => {
  try {
    const pkg = await pricingService.getServicePackage(req.params.packageId);

    if (pkg) {
      res.json({ success: true, package: pkg });
    } else {
      res.status(404).json({ success: false, error: 'Package not found' });
    }
  } catch (error) {
    console.error('Get package error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching package'
    });
  }
});

/**
 * Get all add-ons
 * GET /api/billing/pricing/addons?category=voice
 */
router.get('/pricing/addons', async (req: Request, res: Response) => {
  try {
    const category = req.query.category as string | undefined;
    const includeInactive = req.query.includeInactive === 'true';
    const addons = await pricingService.getAddOns(category, includeInactive);
    res.json({ success: true, addons, count: addons.length });
  } catch (error) {
    console.error('Get add-ons error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching add-ons'
    });
  }
});

/**
 * Get add-on by ID
 * GET /api/billing/pricing/addons/:addonId
 */
router.get('/pricing/addons/:addonId', async (req: Request, res: Response) => {
  try {
    const addon = await pricingService.getAddOn(req.params.addonId);

    if (addon) {
      res.json({ success: true, addon });
    } else {
      res.status(404).json({ success: false, error: 'Add-on not found' });
    }
  } catch (error) {
    console.error('Get add-on error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching add-on'
    });
  }
});

/**
 * Get pricing rules
 * GET /api/billing/pricing/rules
 */
router.get('/pricing/rules', async (req: Request, res: Response) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const rules = await pricingService.getPricingRules(includeInactive);
    res.json({ success: true, rules, count: rules.length });
  } catch (error) {
    console.error('Get pricing rules error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error fetching pricing rules'
    });
  }
});

/**
 * Calculate pricing
 * POST /api/billing/pricing/calculate
 */
router.post('/pricing/calculate', async (req: Request, res: Response) => {
  try {
    const calculation = await pricingService.calculatePricing(req.body);
    res.json({ success: true, calculation });
  } catch (error) {
    console.error('Calculate pricing error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error calculating pricing'
    });
  }
});

/**
 * Clear pricing cache
 * POST /api/billing/pricing/clear-cache
 */
router.post('/pricing/clear-cache', async (req: Request, res: Response) => {
  try {
    pricingService.clearCache();
    res.json({ success: true, message: 'Pricing cache cleared' });
  } catch (error) {
    console.error('Clear cache error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error clearing cache'
    });
  }
});

// ============================================
// HEALTH CHECK
// ============================================

/**
 * Health check endpoint
 * GET /api/billing/health
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'operational',
    module: 'billing',
    capabilities: {
      quotes: true,
      invoices: true,
      pricing: true,
      stripe: !!process.env.STRIPE_SECRET_KEY,
      airtable: !!process.env.AIRTABLE_API_KEY
    },
    endpoints: {
      quotes: 10,
      invoices: 11,
      pricing: 7
    }
  });
});

export default router;
