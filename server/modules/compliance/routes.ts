import { Router, Request, Response } from 'express';
import { complianceService } from './complianceService.js';

const router = Router();

// POST /api/compliance/frameworks
router.post('/frameworks', async (req: Request, res: Response) => {
  try {
    const { name, framework, version, description, applicableRegions, ownerId, ownerName, metadata } = req.body;

    if (!name || !framework) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, framework'
      });
    }

    const complianceFramework = await complianceService.createFramework({
      name,
      framework,
      version,
      description,
      applicableRegions,
      ownerId,
      ownerName,
      metadata
    });

    res.status(201).json({ success: true, framework: complianceFramework });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/frameworks
router.get('/frameworks', async (req: Request, res: Response) => {
  try {
    const { framework, status, ownerId, isActive } = req.query;

    const frameworks = await complianceService.listFrameworks({
      framework: framework as any,
      status: status as any,
      ownerId: ownerId as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: frameworks.length, frameworks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/frameworks/:frameworkId
router.get('/frameworks/:frameworkId', async (req: Request, res: Response) => {
  try {
    const framework = await complianceService.getFramework(req.params.frameworkId);
    if (!framework) {
      return res.status(404).json({ success: false, error: 'Framework not found' });
    }
    res.json({ success: true, framework });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/compliance/frameworks/:frameworkId
router.patch('/frameworks/:frameworkId', async (req: Request, res: Response) => {
  try {
    const framework = await complianceService.updateFramework(req.params.frameworkId, req.body);
    res.json({ success: true, framework });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/compliance/controls
router.post('/controls', async (req: Request, res: Response) => {
  try {
    const {
      controlId,
      frameworkId,
      framework,
      title,
      description,
      category,
      domain,
      priority,
      ownerId,
      ownerName,
      testingFrequency
    } = req.body;

    if (!controlId || !frameworkId || !framework || !title) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: controlId, frameworkId, framework, title'
      });
    }

    const control = await complianceService.createControl({
      controlId,
      frameworkId,
      framework,
      title,
      description,
      category,
      domain,
      priority,
      ownerId,
      ownerName,
      testingFrequency
    });

    res.status(201).json({ success: true, control });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/controls
router.get('/controls', async (req: Request, res: Response) => {
  try {
    const { frameworkId, framework, status, priority, ownerId } = req.query;

    const controls = await complianceService.listControls({
      frameworkId: frameworkId as string,
      framework: framework as any,
      status: status as any,
      priority: priority as any,
      ownerId: ownerId as string
    });

    res.json({ success: true, count: controls.length, controls });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/compliance/controls/:controlId
router.patch('/controls/:controlId', async (req: Request, res: Response) => {
  try {
    const control = await complianceService.updateControl(req.params.controlId, req.body);
    res.json({ success: true, control });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/compliance/audits
router.post('/audits', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      frameworkId,
      framework,
      auditType,
      auditorName,
      auditorOrganization,
      scope,
      scheduledDate,
      assignedTo
    } = req.body;

    if (!title || !auditType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, auditType'
      });
    }

    const audit = await complianceService.createAudit({
      title,
      description,
      frameworkId,
      framework,
      auditType,
      auditorName,
      auditorOrganization,
      scope,
      scheduledDate,
      assignedTo
    });

    res.status(201).json({ success: true, audit });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/audits
router.get('/audits', async (req: Request, res: Response) => {
  try {
    const { frameworkId, auditType, status } = req.query;

    const audits = await complianceService.listAudits({
      frameworkId: frameworkId as string,
      auditType: auditType as string,
      status: status as any
    });

    res.json({ success: true, count: audits.length, audits });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/compliance/audits/:auditId/complete
router.post('/audits/:auditId/complete', async (req: Request, res: Response) => {
  try {
    const { findings, overallScore, passed, reportUrl, certificateUrl, nextAuditDate } = req.body;

    const audit = await complianceService.completeAudit(req.params.auditId, {
      findings,
      overallScore,
      passed,
      reportUrl,
      certificateUrl,
      nextAuditDate
    });

    res.json({ success: true, audit });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/compliance/incidents
router.post('/incidents', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      severity,
      frameworkId,
      affectedSystems,
      affectedData,
      detectedDate,
      reportedBy,
      assignedTo,
      metadata
    } = req.body;

    if (!title || !description || !severity || !detectedDate || !reportedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, description, severity, detectedDate, reportedBy'
      });
    }

    const incident = await complianceService.createIncident({
      title,
      description,
      severity,
      frameworkId,
      affectedSystems,
      affectedData,
      detectedDate,
      reportedBy,
      assignedTo,
      metadata
    });

    res.status(201).json({ success: true, incident });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/incidents
router.get('/incidents', async (req: Request, res: Response) => {
  try {
    const { frameworkId, severity, status, assignedTo } = req.query;

    const incidents = await complianceService.listIncidents({
      frameworkId: frameworkId as string,
      severity: severity as any,
      status: status as any,
      assignedTo: assignedTo as string
    });

    res.json({ success: true, count: incidents.length, incidents });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/compliance/incidents/:incidentId
router.patch('/incidents/:incidentId', async (req: Request, res: Response) => {
  try {
    const incident = await complianceService.updateIncident(req.params.incidentId, req.body);
    res.json({ success: true, incident });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/compliance/remediations
router.post('/remediations', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      relatedTo,
      relatedId,
      priority,
      assignedTo,
      assignedToName,
      dueDate,
      steps
    } = req.body;

    if (!title || !description || !relatedTo || !relatedId || !priority) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, description, relatedTo, relatedId, priority'
      });
    }

    const remediation = await complianceService.createRemediation({
      title,
      description,
      relatedTo,
      relatedId,
      priority,
      assignedTo,
      assignedToName,
      dueDate,
      steps
    });

    res.status(201).json({ success: true, remediation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/remediations
router.get('/remediations', async (req: Request, res: Response) => {
  try {
    const { relatedTo, relatedId, status, priority, assignedTo } = req.query;

    const remediations = await complianceService.listRemediations({
      relatedTo: relatedTo as string,
      relatedId: relatedId as string,
      status: status as any,
      priority: priority as any,
      assignedTo: assignedTo as string
    });

    res.json({ success: true, count: remediations.length, remediations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/compliance/remediations/:remediationId
router.patch('/remediations/:remediationId', async (req: Request, res: Response) => {
  try {
    const remediation = await complianceService.updateRemediation(req.params.remediationId, req.body);
    res.json({ success: true, remediation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/compliance/health
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'compliance',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;
