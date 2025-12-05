import { Router, Request, Response } from 'express';
import emailService from './emailService.js';
import smsService from './smsService.js';
import templateService from './templateService.js';

const router = Router();

// ============================================================================
// EMAIL ENDPOINTS
// ============================================================================

/**
 * POST /api/communications/email/send
 * Send a single email
 */
router.post('/email/send', async (req: Request, res: Response) => {
  try {
    const message = req.body;
    const result = await emailService.sendEmail(message);

    if (result.success) {
      res.json({
        success: true,
        messageId: result.messageId,
        message: 'Email sent successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email'
    });
  }
});

/**
 * POST /api/communications/email/send-bulk
 * Send bulk emails with rate limiting
 */
router.post('/email/send-bulk', async (req: Request, res: Response) => {
  try {
    const { messages, delayMs = 100 } = req.body;

    if (!Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'messages must be an array'
      });
    }

    const result = await emailService.sendBulkEmails(messages, delayMs);

    res.json({
      success: result.success,
      sent: result.sent,
      failed: result.failed,
      results: result.results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send bulk emails'
    });
  }
});

/**
 * POST /api/communications/email/send-template
 * Send email using a template
 */
router.post('/email/send-template', async (req: Request, res: Response) => {
  try {
    const { to, templateId, templateData } = req.body;

    if (!to || !templateId || !templateData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: to, templateId, templateData'
      });
    }

    const result = await emailService.sendTemplateEmail(to, templateId, templateData);

    if (result.success) {
      res.json({
        success: true,
        messageId: result.messageId,
        message: 'Template email sent successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send template email'
    });
  }
});

/**
 * GET /api/communications/email/logs
 * Get email logs with optional filters
 */
router.get('/email/logs', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.to) {
      filters.to = req.query.to as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const logs = await emailService.getEmailLogs(filters);

    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch email logs'
    });
  }
});

/**
 * GET /api/communications/email/verify
 * Verify email connection
 */
router.get('/email/verify', async (req: Request, res: Response) => {
  try {
    const result = await emailService.verifyConnection();

    if (result.success) {
      res.json({
        success: true,
        message: 'Email connection verified successfully'
      });
    } else {
      res.status(503).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to verify email connection'
    });
  }
});

// ============================================================================
// SMS ENDPOINTS
// ============================================================================

/**
 * POST /api/communications/sms/send
 * Send a single SMS
 */
router.post('/sms/send', async (req: Request, res: Response) => {
  try {
    const message = req.body;
    const result = await smsService.sendSMS(message);

    if (result.success) {
      res.json({
        success: true,
        messageId: result.messageId,
        message: 'SMS sent successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send SMS'
    });
  }
});

/**
 * POST /api/communications/sms/send-bulk
 * Send bulk SMS messages with rate limiting
 */
router.post('/sms/send-bulk', async (req: Request, res: Response) => {
  try {
    const { messages, delayMs = 250 } = req.body;

    if (!Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'messages must be an array'
      });
    }

    const result = await smsService.sendBulkSMS(messages, delayMs);

    res.json({
      success: result.success,
      sent: result.sent,
      failed: result.failed,
      results: result.results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send bulk SMS'
    });
  }
});

/**
 * POST /api/communications/sms/send-bulk-recipients
 * Send same SMS to multiple recipients
 */
router.post('/sms/send-bulk-recipients', async (req: Request, res: Response) => {
  try {
    const { recipients, body, from, mediaUrl, metadata } = req.body;

    if (!Array.isArray(recipients) || !body) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: recipients (array), body'
      });
    }

    const result = await smsService.sendBulkSMSToRecipients(
      recipients,
      body,
      { from, mediaUrl, metadata }
    );

    res.json({
      success: result.success,
      sent: result.sent,
      failed: result.failed,
      results: result.results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send bulk SMS to recipients'
    });
  }
});

/**
 * GET /api/communications/sms/status/:messageId
 * Get SMS status from Twilio
 */
router.get('/sms/status/:messageId', async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const result = await smsService.getSMSStatus(messageId);

    if (result.success) {
      res.json({
        success: true,
        status: result.status,
        segments: result.segments,
        price: result.price
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get SMS status'
    });
  }
});

/**
 * PATCH /api/communications/sms/status/:messageId
 * Update SMS status (for webhook callbacks)
 */
router.patch('/sms/status/:messageId', async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const { status, deliveredAt, failedAt, errorMessage } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: status'
      });
    }

    const result = await smsService.updateSMSStatus(messageId, status, {
      deliveredAt,
      failedAt,
      errorMessage
    });

    if (result) {
      res.json({
        success: true,
        message: 'SMS status updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Failed to update SMS status'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update SMS status'
    });
  }
});

/**
 * GET /api/communications/sms/logs
 * Get SMS logs with optional filters
 */
router.get('/sms/logs', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.to) {
      filters.to = req.query.to as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const logs = await smsService.getSMSLogs(filters);

    res.json({
      success: true,
      count: logs.length,
      logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch SMS logs'
    });
  }
});

/**
 * GET /api/communications/sms/verify
 * Verify Twilio connection
 */
router.get('/sms/verify', async (req: Request, res: Response) => {
  try {
    const result = await smsService.verifyConnection();

    if (result.success) {
      res.json({
        success: true,
        message: 'SMS connection verified successfully'
      });
    } else {
      res.status(503).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to verify SMS connection'
    });
  }
});

/**
 * GET /api/communications/sms/phone-numbers
 * Get available Twilio phone numbers
 */
router.get('/sms/phone-numbers', async (req: Request, res: Response) => {
  try {
    const result = await smsService.getAvailablePhoneNumbers();

    if (result.success) {
      res.json({
        success: true,
        numbers: result.numbers
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch phone numbers'
    });
  }
});

// ============================================================================
// TEMPLATE ENDPOINTS
// ============================================================================

/**
 * POST /api/communications/templates
 * Create a new template
 */
router.post('/templates', async (req: Request, res: Response) => {
  try {
    const template = req.body;
    const result = await templateService.createTemplate(template);

    if (result.success) {
      res.status(201).json({
        success: true,
        templateId: result.templateId,
        message: 'Template created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create template'
    });
  }
});

/**
 * GET /api/communications/templates/:templateId
 * Get template by ID
 */
router.get('/templates/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const template = await templateService.getTemplate(templateId);

    if (template) {
      res.json({
        success: true,
        template
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch template'
    });
  }
});

/**
 * GET /api/communications/templates/by-name/:name
 * Get template by name
 */
router.get('/templates/by-name/:name', async (req: Request, res: Response) => {
  try {
    const { name } = req.params;
    const template = await templateService.getTemplateByName(name);

    if (template) {
      res.json({
        success: true,
        template
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch template'
    });
  }
});

/**
 * GET /api/communications/templates
 * List templates with optional filters
 */
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.type) {
      filters.type = req.query.type as string;
    }
    if (req.query.category) {
      filters.category = req.query.category as string;
    }
    if (req.query.isActive !== undefined) {
      filters.isActive = req.query.isActive === 'true';
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const templates = await templateService.listTemplates(filters);

    res.json({
      success: true,
      count: templates.length,
      templates
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list templates'
    });
  }
});

/**
 * PATCH /api/communications/templates/:templateId
 * Update template
 */
router.patch('/templates/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const updates = req.body;

    const result = await templateService.updateTemplate(templateId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Template updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update template'
    });
  }
});

/**
 * DELETE /api/communications/templates/:templateId
 * Delete template
 */
router.delete('/templates/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const result = await templateService.deleteTemplate(templateId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Template deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete template'
    });
  }
});

/**
 * POST /api/communications/templates/:templateId/render
 * Render template with variables
 */
router.post('/templates/:templateId/render', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const variables = req.body;

    const result = await templateService.renderTemplate(templateId, variables);

    if (result.success) {
      res.json({
        success: true,
        rendered: result.rendered
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to render template'
    });
  }
});

/**
 * POST /api/communications/templates/render-by-name
 * Render template by name with variables
 */
router.post('/templates/render-by-name', async (req: Request, res: Response) => {
  try {
    const { name, variables } = req.body;

    if (!name || !variables) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, variables'
      });
    }

    const result = await templateService.renderTemplateByName(name, variables);

    if (result.success) {
      res.json({
        success: true,
        rendered: result.rendered
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to render template'
    });
  }
});

/**
 * POST /api/communications/templates/clear-cache
 * Clear template cache
 */
router.post('/templates/clear-cache', (req: Request, res: Response) => {
  try {
    templateService.clearCache();
    res.json({
      success: true,
      message: 'Template cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear template cache'
    });
  }
});

/**
 * GET /api/communications/templates/defaults
 * Get default templates (fallback)
 */
router.get('/templates/defaults', (req: Request, res: Response) => {
  try {
    const templates = templateService.getDefaultTemplates();
    res.json({
      success: true,
      count: templates.length,
      templates
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch default templates'
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * GET /api/communications/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Communications module operational',
    timestamp: new Date().toISOString(),
    services: {
      email: 'available',
      sms: 'available',
      templates: 'available'
    }
  });
});

export default router;
