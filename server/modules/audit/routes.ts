import { Router, Request, Response } from "express";
import { auditService } from "./auditService.js";

const router = Router();

// ============================================================================
// Audit Logging Endpoints
// ============================================================================

/**
 * POST /api/audit/logs
 * Create an audit log entry
 */
router.post('/logs', async (req: Request, res: Response) => {
  try {
    const {
      action,
      actor,
      resource,
      changes,
      metadata,
      ipAddress,
      userAgent,
      status,
      errorMessage
    } = req.body;

    if (!action || !actor || !resource) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: action, actor, resource'
      });
    }

    const log = await auditService.logAction({
      action,
      actor,
      resource,
      changes,
      metadata,
      ipAddress,
      userAgent,
      status,
      errorMessage
    });

    res.status(201).json({ success: true, log });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/logs
 * List audit logs with filters
 */
router.get('/logs', async (req: Request, res: Response) => {
  try {
    const { actions, actors, modules, status, limit } = req.query;

    const logs = await auditService.listAuditLogs({
      actions: actions ? (actions as string).split(',') as any : undefined,
      actors: actors ? (actors as string).split(',') : undefined,
      modules: modules ? (modules as string).split(',') : undefined,
      status: status ? (status as string).split(',') as any : undefined,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: logs.length, logs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/logs/:logId
 * Get audit log by ID
 */
router.get('/logs/:logId', async (req: Request, res: Response) => {
  try {
    const { logId } = req.params;

    const log = await auditService.getAuditLog(logId);
    if (!log) {
      return res.status(404).json({ success: false, error: 'Audit log not found' });
    }

    res.json({ success: true, log });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/logs/search
 * Search audit logs
 */
router.get('/logs/search', async (req: Request, res: Response) => {
  try {
    const { query, actions, actors, modules, limit } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: query'
      });
    }

    const logs = await auditService.searchAuditLogs({
      query: query as string,
      filters: {
        actions: actions ? (actions as string).split(',') as any : undefined,
        actors: actors ? (actors as string).split(',') : undefined,
        modules: modules ? (modules as string).split(',') : undefined
      },
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: logs.length, logs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Compliance Management Endpoints
// ============================================================================

/**
 * POST /api/audit/compliance/rules
 * Create a compliance rule
 */
router.post('/compliance/rules', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      framework,
      requirements,
      severity,
      automatedCheck,
      checkSchedule,
      isActive
    } = req.body;

    if (!name || !framework || !requirements || !Array.isArray(requirements) || !severity) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, framework, requirements (array), severity'
      });
    }

    const rule = await auditService.createComplianceRule({
      name,
      description,
      framework,
      requirements,
      severity,
      automatedCheck,
      checkSchedule,
      isActive
    });

    res.status(201).json({ success: true, rule });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/compliance/rules
 * List compliance rules
 */
router.get('/compliance/rules', async (req: Request, res: Response) => {
  try {
    const { framework, severity, isActive } = req.query;

    const rules = await auditService.listComplianceRules({
      framework: framework as any,
      severity: severity as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: rules.length, rules });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/audit/compliance/checks
 * Run a compliance check
 */
router.post('/compliance/checks', async (req: Request, res: Response) => {
  try {
    const { ruleId, checkedBy } = req.body;

    if (!ruleId || !checkedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: ruleId, checkedBy'
      });
    }

    const check = await auditService.runComplianceCheck(ruleId, checkedBy);
    res.status(201).json({ success: true, check });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/compliance/checks
 * List compliance checks
 */
router.get('/compliance/checks', async (req: Request, res: Response) => {
  try {
    const { ruleId, status, limit } = req.query;

    const checks = await auditService.listComplianceChecks({
      ruleId: ruleId as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: checks.length, checks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/compliance/checks/:checkId
 * Get compliance check by ID
 */
router.get('/compliance/checks/:checkId', async (req: Request, res: Response) => {
  try {
    const { checkId } = req.params;

    const check = await auditService.getComplianceCheck(checkId);
    if (!check) {
      return res.status(404).json({ success: false, error: 'Compliance check not found' });
    }

    res.json({ success: true, check });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Data Retention Endpoints
// ============================================================================

/**
 * POST /api/audit/retention/policies
 * Create a data retention policy
 */
router.post('/retention/policies', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      dataType,
      module,
      retentionPeriod,
      deleteAfterRetention,
      archiveBeforeDelete,
      legalHoldExempt,
      isActive
    } = req.body;

    if (!name || !dataType || !module || retentionPeriod === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, dataType, module, retentionPeriod'
      });
    }

    const policy = await auditService.createRetentionPolicy({
      name,
      description,
      dataType,
      module,
      retentionPeriod,
      deleteAfterRetention,
      archiveBeforeDelete,
      legalHoldExempt,
      isActive
    });

    res.status(201).json({ success: true, policy });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/retention/policies
 * List data retention policies
 */
router.get('/retention/policies', async (req: Request, res: Response) => {
  try {
    const { module, isActive } = req.query;

    const policies = await auditService.listRetentionPolicies({
      module: module as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: policies.length, policies });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/audit/retention/enforce
 * Enforce retention policies
 */
router.post('/retention/enforce', async (req: Request, res: Response) => {
  try {
    const result = await auditService.enforceRetentionPolicies();
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Data Access Request Endpoints (GDPR, CCPA)
// ============================================================================

/**
 * POST /api/audit/data-access-requests
 * Create a data access request
 */
router.post('/data-access-requests', async (req: Request, res: Response) => {
  try {
    const { type, subjectId, subjectEmail, requestedBy, dueDate, notes } = req.body;

    if (!type || !subjectId || !subjectEmail || !requestedBy || !dueDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: type, subjectId, subjectEmail, requestedBy, dueDate'
      });
    }

    const request = await auditService.createDataAccessRequest({
      type,
      subjectId,
      subjectEmail,
      requestedBy,
      dueDate,
      notes
    });

    res.status(201).json({ success: true, request });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/data-access-requests
 * List data access requests
 */
router.get('/data-access-requests', async (req: Request, res: Response) => {
  try {
    const { type, status, limit } = req.query;

    const requests = await auditService.listDataAccessRequests({
      type: type as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: requests.length, requests });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/audit/data-access-requests/:requestId
 * Update data access request
 */
router.patch('/data-access-requests/:requestId', async (req: Request, res: Response) => {
  try {
    const { requestId } = req.params;
    const { status, notes, attachments } = req.body;

    const request = await auditService.updateDataAccessRequest(requestId, {
      status,
      notes,
      attachments
    });

    res.json({ success: true, request });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Audit Report Endpoints
// ============================================================================

/**
 * POST /api/audit/reports
 * Generate an audit report
 */
router.post('/reports', async (req: Request, res: Response) => {
  try {
    const { name, type, period, filters, generatedBy } = req.body;

    if (!name || !type || !period || !generatedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, period, generatedBy'
      });
    }

    const report = await auditService.generateReport({
      name,
      type,
      period,
      filters,
      generatedBy
    });

    res.status(201).json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Security Incident Endpoints
// ============================================================================

/**
 * POST /api/audit/security-incidents
 * Create a security incident
 */
router.post('/security-incidents', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      severity,
      category,
      detectedBy,
      assignedTo,
      affectedSystems,
      affectedUsers
    } = req.body;

    if (!title || !description || !severity || !category || !detectedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, description, severity, category, detectedBy'
      });
    }

    const incident = await auditService.createSecurityIncident({
      title,
      description,
      severity,
      category,
      detectedBy,
      assignedTo,
      affectedSystems,
      affectedUsers
    });

    res.status(201).json({ success: true, incident });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/security-incidents
 * List security incidents
 */
router.get('/security-incidents', async (req: Request, res: Response) => {
  try {
    const { severity, status, limit } = req.query;

    const incidents = await auditService.listSecurityIncidents({
      severity: severity as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: incidents.length, incidents });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/audit/security-incidents/:incidentId
 * Update security incident
 */
router.patch('/security-incidents/:incidentId', async (req: Request, res: Response) => {
  try {
    const { incidentId } = req.params;
    const { status, assignedTo, rootCause, remediation, reportedToAuthorities } = req.body;

    const incident = await auditService.updateSecurityIncident(incidentId, {
      status,
      assignedTo,
      rootCause,
      remediation,
      reportedToAuthorities
    });

    res.json({ success: true, incident });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/audit/clear-cache
 * Clear audit cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await auditService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/audit/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'audit',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      auditLogging: 'available',
      complianceManagement: 'available',
      dataRetention: 'available',
      dataAccessRequests: 'available',
      reporting: 'available',
      securityIncidents: 'available'
    }
  });
});

export default router;
