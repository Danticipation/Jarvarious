import { Router, Request, Response } from 'express';
import { assetsService } from './assetsService.js';

const router = Router();

// POST /api/assets
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      type,
      category,
      serialNumber,
      manufacturer,
      model,
      purchaseDate,
      purchasePrice,
      currency,
      salvageValue,
      usefulLife,
      depreciationMethod,
      location,
      warrantyExpiry,
      specifications,
      tags,
      images,
      createdBy,
    } = req.body;
    if (
      !name ||
      !type ||
      !category ||
      !purchaseDate ||
      purchasePrice === undefined ||
      usefulLife === undefined ||
      !createdBy
    ) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const asset = await assetsService.createAsset({
      name,
      description,
      type,
      category,
      serialNumber,
      manufacturer,
      model,
      purchaseDate,
      purchasePrice,
      currency,
      salvageValue,
      usefulLife,
      depreciationMethod,
      location,
      warrantyExpiry,
      specifications,
      tags,
      images,
      createdBy,
    });
    res.status(201).json({ success: true, asset });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, type, category, assignedTo, location, limit } = req.query;
    const assets = await assetsService.listAssets({
      status: status as any,
      type: type as any,
      category: category as string,
      assignedTo: assignedTo as string,
      location: location as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json({ success: true, count: assets.length, assets });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/:assetId
router.get('/:assetId', async (req: Request, res: Response) => {
  try {
    const asset = await assetsService.getAsset(req.params.assetId);
    if (!asset) return res.status(404).json({ success: false, error: 'Asset not found' });
    res.json({ success: true, asset });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/assets/:assetId
router.patch('/:assetId', async (req: Request, res: Response) => {
  try {
    const asset = await assetsService.updateAsset(req.params.assetId, req.body);
    res.json({ success: true, asset });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/assets/:assetId
router.delete('/:assetId', async (req: Request, res: Response) => {
  try {
    await assetsService.deleteAsset(req.params.assetId);
    res.json({ success: true, message: 'Asset deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/:assetId/assign
router.post('/:assetId/assign', async (req: Request, res: Response) => {
  try {
    const { assignedTo, assignedBy, location, notes } = req.body;
    if (!assignedTo || !assignedBy) {
      return res.status(400).json({ success: false, error: 'Missing required fields: assignedTo, assignedBy' });
    }
    const assignment = await assetsService.assignAsset({
      assetId: req.params.assetId,
      assignedTo,
      assignedBy,
      location,
      notes,
    });
    res.status(201).json({ success: true, assignment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/:assetId/return
router.post('/:assetId/return', async (req: Request, res: Response) => {
  try {
    const { notes } = req.body;
    const asset = await assetsService.returnAsset(req.params.assetId, notes);
    res.json({ success: true, asset });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/assignments/list
router.get('/assignments/list', async (req: Request, res: Response) => {
  try {
    const { assetId, assignedTo, isActive } = req.query;
    const assignments = await assetsService.listAssignments({
      assetId: assetId as string,
      assignedTo: assignedTo as string,
      isActive: isActive === 'true',
    });
    res.json({ success: true, count: assignments.length, assignments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/:assetId/maintenance
router.post('/:assetId/maintenance', async (req: Request, res: Response) => {
  try {
    const { maintenanceType, title, description, scheduledDate, assignedTo, cost, currency, vendor, notes } = req.body;
    if (!maintenanceType || !title || !scheduledDate) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: maintenanceType, title, scheduledDate' });
    }
    const maintenance = await assetsService.scheduleMaintenance({
      assetId: req.params.assetId,
      maintenanceType,
      title,
      description,
      scheduledDate,
      assignedTo,
      cost,
      currency,
      vendor,
      notes,
    });
    res.status(201).json({ success: true, maintenance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/maintenance/:maintenanceId/complete
router.post('/maintenance/:maintenanceId/complete', async (req: Request, res: Response) => {
  try {
    const { completedDate, cost, notes, nextMaintenanceDate } = req.body;
    if (!completedDate) {
      return res.status(400).json({ success: false, error: 'Missing completedDate field' });
    }
    const maintenance = await assetsService.completeMaintenance(req.params.maintenanceId, {
      completedDate,
      cost,
      notes,
      nextMaintenanceDate,
    });
    res.json({ success: true, maintenance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/maintenance/list
router.get('/maintenance/list', async (req: Request, res: Response) => {
  try {
    const { assetId, status, maintenanceType, scheduledAfter } = req.query;
    const maintenance = await assetsService.listMaintenance({
      assetId: assetId as string,
      status: status as any,
      maintenanceType: maintenanceType as any,
      scheduledAfter: scheduledAfter as string,
    });
    res.json({ success: true, count: maintenance.length, maintenance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/:assetId/depreciation
router.post('/:assetId/depreciation', async (req: Request, res: Response) => {
  try {
    const { periodStart, periodEnd } = req.body;
    if (!periodStart || !periodEnd) {
      return res.status(400).json({ success: false, error: 'Missing required fields: periodStart, periodEnd' });
    }
    const depreciation = await assetsService.calculateDepreciation(req.params.assetId, periodStart, periodEnd);
    res.status(201).json({ success: true, depreciation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/:assetId/depreciation
router.get('/:assetId/depreciation', async (req: Request, res: Response) => {
  try {
    const depreciations = await assetsService.listDepreciations(req.params.assetId);
    res.json({ success: true, count: depreciations.length, depreciations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/:assetId/dispose
router.post('/:assetId/dispose', async (req: Request, res: Response) => {
  try {
    const {
      disposalDate,
      disposalMethod,
      salePrice,
      buyerDetails,
      reason,
      approvedBy,
      documentationUrl,
      currency,
      createdBy,
    } = req.body;
    if (!disposalDate || !disposalMethod || !reason || !createdBy) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: disposalDate, disposalMethod, reason, createdBy' });
    }
    const disposal = await assetsService.disposeAsset({
      assetId: req.params.assetId,
      disposalDate,
      disposalMethod,
      salePrice,
      buyerDetails,
      reason,
      approvedBy,
      documentationUrl,
      currency,
      createdBy,
    });
    res.status(201).json({ success: true, disposal });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/disposals/list
router.get('/disposals/list', async (req: Request, res: Response) => {
  try {
    const { assetId, disposalMethod } = req.query;
    const disposals = await assetsService.listDisposals({
      assetId: assetId as string,
      disposalMethod: disposalMethod as any,
    });
    res.json({ success: true, count: disposals.length, disposals });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/assets/audits
router.post('/audits', async (req: Request, res: Response) => {
  try {
    const { title, description, auditDate, conductedBy, assetsChecked } = req.body;
    if (!title || !auditDate || !conductedBy || !assetsChecked) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: title, auditDate, conductedBy, assetsChecked' });
    }
    const audit = await assetsService.createAudit({ title, description, auditDate, conductedBy, assetsChecked });
    res.status(201).json({ success: true, audit });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/assets/audits/:auditId
router.patch('/audits/:auditId', async (req: Request, res: Response) => {
  try {
    const audit = await assetsService.updateAudit(req.params.auditId, req.body);
    res.json({ success: true, audit });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/audits/list
router.get('/audits/list', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const audits = await assetsService.listAudits({ status: status as string });
    res.json({ success: true, count: audits.length, audits });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/assets/health
router.get('/health', (req: Request, res: Response) => {
  res.json({ success: true, module: 'assets', status: 'healthy', timestamp: new Date().toISOString() });
});

export default router;
