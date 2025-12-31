import { Router, Request, Response } from 'express';
import { supportService } from './supportService.js';
import { createAIChatService } from './aiChatService.js';

const router = Router();
const chatService = createAIChatService();

// POST /api/support/tickets
router.post('/tickets', async (req: Request, res: Response) => {
  try {
    const {
      subject,
      description,
      customerEmail,
      customerName,
      customerId,
      priority,
      category,
      channel,
      tags,
      assignedTo,
      assignedTeam,
      customFields,
      createdBy,
    } = req.body;
    if (!subject || !description || !customerEmail || !createdBy) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: subject, description, customerEmail, createdBy' });
    }
    const ticket = await supportService.createTicket({
      subject,
      description,
      customerEmail,
      customerName,
      customerId,
      priority,
      category,
      channel,
      tags,
      assignedTo,
      assignedTeam,
      customFields,
      createdBy,
    });
    res.status(201).json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/tickets
router.get('/tickets', async (req: Request, res: Response) => {
  try {
    const { status, priority, category, assignedTo, assignedTeam, customerId, slaStatus, createdAfter, limit } =
      req.query;
    const tickets = await supportService.listTickets({
      status: status as any,
      priority: priority as any,
      category: category as any,
      assignedTo: assignedTo as string,
      assignedTeam: assignedTeam as string,
      customerId: customerId as string,
      slaStatus: slaStatus as any,
      createdAfter: createdAfter as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json({ success: true, count: tickets.length, tickets });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/tickets/:ticketId
router.get('/tickets/:ticketId', async (req: Request, res: Response) => {
  try {
    const ticket = await supportService.getTicket(req.params.ticketId);
    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });
    res.json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/support/tickets/:ticketId
router.patch('/tickets/:ticketId', async (req: Request, res: Response) => {
  try {
    const ticket = await supportService.updateTicket(req.params.ticketId, req.body);
    res.json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/support/tickets/:ticketId
router.delete('/tickets/:ticketId', async (req: Request, res: Response) => {
  try {
    await supportService.deleteTicket(req.params.ticketId);
    res.json({ success: true, message: 'Ticket deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/tickets/:ticketId/status
router.post('/tickets/:ticketId/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, error: 'Missing status field' });
    const ticket = await supportService.updateTicketStatus(req.params.ticketId, status);
    res.json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/tickets/:ticketId/assign
router.post('/tickets/:ticketId/assign', async (req: Request, res: Response) => {
  try {
    const { assignedTo, assignedTeam } = req.body;
    const ticket = await supportService.assignTicket(req.params.ticketId, { assignedTo, assignedTeam });
    res.json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/tickets/:ticketId/responses
router.post('/tickets/:ticketId/responses', async (req: Request, res: Response) => {
  try {
    const { message, isInternal, agentId, agentName, attachments } = req.body;
    if (!message) return res.status(400).json({ success: false, error: 'Missing message field' });
    const response = await supportService.addResponse({
      ticketId: req.params.ticketId,
      message,
      isInternal,
      agentId,
      agentName,
      attachments,
    });
    res.status(201).json({ success: true, response });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/tickets/:ticketId/responses
router.get('/tickets/:ticketId/responses', async (req: Request, res: Response) => {
  try {
    const { includeInternal } = req.query;
    const responses = await supportService.listResponses(req.params.ticketId, includeInternal === 'true');
    res.json({ success: true, count: responses.length, responses });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/slas
router.post('/slas', async (req: Request, res: Response) => {
  try {
    const { name, description, severity, firstResponseTime, resolutionTime, businessHoursOnly, conditions } = req.body;
    if (!name || !severity || firstResponseTime === undefined || resolutionTime === undefined) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: name, severity, firstResponseTime, resolutionTime' });
    }
    const sla = await supportService.createSLA({
      name,
      description,
      severity,
      firstResponseTime,
      resolutionTime,
      businessHoursOnly,
      conditions,
    });
    res.status(201).json({ success: true, sla });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/slas
router.get('/slas', async (req: Request, res: Response) => {
  try {
    const { isActive } = req.query;
    const slas = await supportService.listSLAs({ isActive: isActive === 'true' });
    res.json({ success: true, count: slas.length, slas });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/support/slas/:slaId
router.patch('/slas/:slaId', async (req: Request, res: Response) => {
  try {
    const sla = await supportService.updateSLA(req.params.slaId, req.body);
    res.json({ success: true, sla });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/auto-assignment-rules
router.post('/auto-assignment-rules', async (req: Request, res: Response) => {
  try {
    const { name, priority, conditions, action } = req.body;
    if (!name || priority === undefined || !conditions || !action) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: name, priority, conditions, action' });
    }
    const rule = await supportService.createAutoAssignmentRule({ name, priority, conditions, action });
    res.status(201).json({ success: true, rule });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/auto-assignment-rules
router.get('/auto-assignment-rules', async (req: Request, res: Response) => {
  try {
    const rules = await supportService.listAutoAssignmentRules();
    res.json({ success: true, count: rules.length, rules });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/tickets/:ticketId/auto-assign
router.post('/tickets/:ticketId/auto-assign', async (req: Request, res: Response) => {
  try {
    const ticket = await supportService.applyAutoAssignmentRules(req.params.ticketId);
    res.json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/escalation-rules
router.post('/escalation-rules', async (req: Request, res: Response) => {
  try {
    const { name, conditions, action } = req.body;
    if (!name || !conditions || !action) {
      return res.status(400).json({ success: false, error: 'Missing required fields: name, conditions, action' });
    }
    const rule = await supportService.createEscalationRule({ name, conditions, action });
    res.status(201).json({ success: true, rule });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/escalation-rules
router.get('/escalation-rules', async (req: Request, res: Response) => {
  try {
    const rules = await supportService.listEscalationRules();
    res.json({ success: true, count: rules.length, rules });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/escalations/check
router.post('/escalations/check', async (req: Request, res: Response) => {
  try {
    const escalatedCount = await supportService.checkEscalations();
    res.json({ success: true, escalatedCount, message: `${escalatedCount} ticket(s) escalated` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/templates
router.post('/templates', async (req: Request, res: Response) => {
  try {
    const { name, category, subject, description, priority, tags, assignToTeam, isPublic } = req.body;
    if (!name || !category || !subject || !description) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: name, category, subject, description' });
    }
    const template = await supportService.createTemplate({
      name,
      category,
      subject,
      description,
      priority,
      tags,
      assignToTeam,
      isPublic,
    });
    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/templates
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const { category, isPublic } = req.query;
    const templates = await supportService.listTemplates({
      category: category as any,
      isPublic: isPublic === 'true',
    });
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/templates/:templateId/apply
router.post('/templates/:templateId/apply', async (req: Request, res: Response) => {
  try {
    const { customerEmail, customerName, customerId, channel, createdBy } = req.body;
    if (!customerEmail || !createdBy) {
      return res.status(400).json({ success: false, error: 'Missing required fields: customerEmail, createdBy' });
    }
    const ticket = await supportService.applyTemplate(req.params.templateId, {
      customerEmail,
      customerName,
      customerId,
      channel,
      createdBy,
    });
    res.status(201).json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/support/satisfaction-surveys
router.post('/satisfaction-surveys', async (req: Request, res: Response) => {
  try {
    const { ticketId, customerId, score, comment, helpful, wouldRecommend } = req.body;
    if (!ticketId || !customerId || score === undefined || helpful === undefined || wouldRecommend === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: ticketId, customerId, score, helpful, wouldRecommend',
      });
    }
    const survey = await supportService.createSatisfactionSurvey({
      ticketId,
      customerId,
      score,
      comment,
      helpful,
      wouldRecommend,
    });
    res.status(201).json({ success: true, survey });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/satisfaction-surveys/:ticketId
router.get('/satisfaction-surveys/:ticketId', async (req: Request, res: Response) => {
  try {
    const surveys = await supportService.getSurveysByTicket(req.params.ticketId);
    res.json({ success: true, count: surveys.length, surveys });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/support/stats
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, assignedTo, assignedTeam } = req.query;
    const stats = await supportService.getTicketStats({
      startDate: startDate as string,
      endDate: endDate as string,
      assignedTo: assignedTo as string,
      assignedTeam: assignedTeam as string,
    });
    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// AI CHAT ENDPOINTS
// ============================================================================

// POST /api/support/chat - AI chat completion
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { messages, context } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        error: 'Messages array is required',
      });
    }

    const result = await chatService.processChat(messages, context);
    res.json(result);
  } catch (error: any) {
    console.error('Chat API error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error',
    });
  }
});

// POST /api/support/ai-ticket - Create support ticket from AI chat
router.post('/ai-ticket', async (req: Request, res: Response) => {
  try {
    const {
      title,
      summary,
      reproductionSteps,
      expectedBehavior,
      actualBehavior,
      route,
      errorCode,
      transcript,
      context,
      userId,
      orgId,
    } = req.body;

    if (!title || !summary) {
      return res.status(400).json({
        success: false,
        error: 'Title and summary are required',
      });
    }

    const result = await chatService.createTicketFromChat({
      title,
      summary,
      reproductionSteps,
      expectedBehavior,
      actualBehavior,
      route,
      errorCode,
      transcript,
      context,
      userId,
      orgId,
    });

    res.json(result);
  } catch (error: any) {
    console.error('AI ticket creation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error',
    });
  }
});

// GET /api/support/kb/search - Search knowledge base
router.get('/kb/search', async (req: Request, res: Response) => {
  try {
    const { q, limit } = req.query;

    if (!q || typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required',
      });
    }

    const limitNum = limit ? parseInt(limit as string, 10) : 10;
    const result = await chatService.searchKB(q, limitNum);

    res.json(result);
  } catch (error: any) {
    console.error('KB search API error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error',
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

// GET /api/support/health
router.get('/health', (req: Request, res: Response) => {
  res.json({ success: true, module: 'support', status: 'healthy', timestamp: new Date().toISOString() });
});

export default router;
