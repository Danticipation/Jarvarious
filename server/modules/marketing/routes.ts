import { Router, Request, Response } from 'express';
import { marketingService } from './marketingService.js';

const router = Router();

// POST /api/marketing/campaigns
router.post('/campaigns', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      type,
      budget,
      currency,
      startDate,
      endDate,
      targetAudience,
      goals,
      channels,
      creativeAssets,
      trackingParams,
      tags,
      createdBy,
    } = req.body;
    if (!name || !type || !budget || !startDate || !createdBy) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: name, type, budget, startDate, createdBy' });
    }
    const campaign = await marketingService.createCampaign({
      name,
      description,
      type,
      budget,
      currency,
      startDate,
      endDate,
      targetAudience,
      goals,
      channels,
      creativeAssets,
      trackingParams,
      tags,
      createdBy,
    });
    res.status(201).json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/campaigns
router.get('/campaigns', async (req: Request, res: Response) => {
  try {
    const { type, status, createdBy, limit } = req.query;
    const campaigns = await marketingService.listCampaigns({
      type: type as any,
      status: status as any,
      createdBy: createdBy as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json({ success: true, count: campaigns.length, campaigns });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/campaigns/:campaignId
router.get('/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const campaign = await marketingService.getCampaign(req.params.campaignId);
    if (!campaign) return res.status(404).json({ success: false, error: 'Campaign not found' });
    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/marketing/campaigns/:campaignId
router.patch('/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const campaign = await marketingService.updateCampaign(req.params.campaignId, req.body);
    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/marketing/campaigns/:campaignId
router.delete('/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    await marketingService.deleteCampaign(req.params.campaignId);
    res.json({ success: true, message: 'Campaign deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/campaigns/:campaignId/status
router.post('/campaigns/:campaignId/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ success: false, error: 'Missing status field' });
    const campaign = await marketingService.updateCampaignStatus(req.params.campaignId, status);
    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/audiences
router.post('/audiences', async (req: Request, res: Response) => {
  try {
    const { name, description, segmentType, criteria, tags, createdBy } = req.body;
    if (!name || !segmentType || !criteria || !createdBy) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const audience = await marketingService.createAudience({
      name,
      description,
      segmentType,
      criteria,
      tags,
      createdBy,
    });
    res.status(201).json({ success: true, audience });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/audiences
router.get('/audiences', async (req: Request, res: Response) => {
  try {
    const { segmentType, isActive } = req.query;
    const audiences = await marketingService.listAudiences({
      segmentType: segmentType as any,
      isActive: isActive === 'true',
    });
    res.json({ success: true, count: audiences.length, audiences });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/marketing/audiences/:audienceId
router.patch('/audiences/:audienceId', async (req: Request, res: Response) => {
  try {
    const audience = await marketingService.updateAudience(req.params.audienceId, req.body);
    res.json({ success: true, audience });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/ab-tests
router.post('/ab-tests', async (req: Request, res: Response) => {
  try {
    const { campaignId, name, hypothesis, variants, trafficSplit, startDate, endDate, createdBy } = req.body;
    if (!campaignId || !name || !variants || !trafficSplit || !startDate || !createdBy) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const abTest = await marketingService.createABTest({
      campaignId,
      name,
      hypothesis,
      variants,
      trafficSplit,
      startDate,
      endDate,
      createdBy,
    });
    res.status(201).json({ success: true, abTest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/ab-tests/:campaignId
router.get('/ab-tests/:campaignId', async (req: Request, res: Response) => {
  try {
    const abTests = await marketingService.listABTests(req.params.campaignId);
    res.json({ success: true, count: abTests.length, abTests });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/marketing/ab-tests/:testId
router.patch('/ab-tests/:testId', async (req: Request, res: Response) => {
  try {
    const abTest = await marketingService.updateABTest(req.params.testId, req.body);
    res.json({ success: true, abTest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/ab-tests/:testId/winner
router.post('/ab-tests/:testId/winner', async (req: Request, res: Response) => {
  try {
    const { winnerId } = req.body;
    if (!winnerId) return res.status(400).json({ success: false, error: 'Missing winnerId field' });
    const abTest = await marketingService.declareWinner(req.params.testId, winnerId);
    res.json({ success: true, abTest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/performance
router.post('/performance', async (req: Request, res: Response) => {
  try {
    const { campaignId, date, impressions, clicks, conversions, revenue, spent } = req.body;
    if (!campaignId || !date || impressions === undefined || clicks === undefined) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const performance = await marketingService.recordPerformance({
      campaignId,
      date,
      impressions,
      clicks,
      conversions,
      revenue,
      spent,
    });
    res.status(201).json({ success: true, performance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/performance/:campaignId
router.get('/performance/:campaignId', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    const performance = await marketingService.getPerformance({
      campaignId: req.params.campaignId,
      startDate: startDate as string,
      endDate: endDate as string,
    });
    res.json({ success: true, count: performance.length, performance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/assets
router.post('/assets', async (req: Request, res: Response) => {
  try {
    const { name, type, url, thumbnailUrl, size, dimensions, mimeType, tags, campaignIds, createdBy } = req.body;
    if (!name || !type || !url || !createdBy) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const asset = await marketingService.createAsset({
      name,
      type,
      url,
      thumbnailUrl,
      size,
      dimensions,
      mimeType,
      tags,
      campaignIds,
      createdBy,
    });
    res.status(201).json({ success: true, asset });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/assets
router.get('/assets', async (req: Request, res: Response) => {
  try {
    const { type, campaignId } = req.query;
    const assets = await marketingService.listAssets({ type: type as string, campaignId: campaignId as string });
    res.json({ success: true, count: assets.length, assets });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/marketing/assets/:assetId
router.patch('/assets/:assetId', async (req: Request, res: Response) => {
  try {
    const asset = await marketingService.updateAsset(req.params.assetId, req.body);
    res.json({ success: true, asset });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/leads
router.post('/leads', async (req: Request, res: Response) => {
  try {
    const { campaignId, source, email, firstName, lastName, company, phone, customFields, assignedTo } = req.body;
    if (!source || !email) {
      return res.status(400).json({ success: false, error: 'Missing required fields: source, email' });
    }
    const lead = await marketingService.createLead({
      campaignId,
      source,
      email,
      firstName,
      lastName,
      company,
      phone,
      customFields,
      assignedTo,
    });
    res.status(201).json({ success: true, lead });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/leads
router.get('/leads', async (req: Request, res: Response) => {
  try {
    const { campaignId, status, assignedTo, minScore } = req.query;
    const leads = await marketingService.listLeads({
      campaignId: campaignId as string,
      status: status as string,
      assignedTo: assignedTo as string,
      minScore: minScore ? parseInt(minScore as string) : undefined,
    });
    res.json({ success: true, count: leads.length, leads });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/marketing/leads/:leadId
router.patch('/leads/:leadId', async (req: Request, res: Response) => {
  try {
    const lead = await marketingService.updateLead(req.params.leadId, req.body);
    res.json({ success: true, lead });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/leads/:leadId/score
router.post('/leads/:leadId/score', async (req: Request, res: Response) => {
  try {
    const { score } = req.body;
    if (score === undefined) return res.status(400).json({ success: false, error: 'Missing score field' });
    const lead = await marketingService.updateLeadScore(req.params.leadId, score);
    res.json({ success: true, lead });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/marketing/attribution
router.post('/attribution', async (req: Request, res: Response) => {
  try {
    const { leadId, customerId, touchpoints, attributionModel, revenue } = req.body;
    if (!touchpoints || !attributionModel || revenue === undefined) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const attribution = await marketingService.createAttribution({
      leadId,
      customerId,
      touchpoints,
      attributionModel,
      revenue,
    });
    res.status(201).json({ success: true, attribution });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/attribution
router.get('/attribution', async (req: Request, res: Response) => {
  try {
    const { leadId, customerId, campaignId } = req.query;
    const attributions = await marketingService.getAttributions({
      leadId: leadId as string,
      customerId: customerId as string,
      campaignId: campaignId as string,
    });
    res.json({ success: true, count: attributions.length, attributions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/marketing/health
router.get('/health', (req: Request, res: Response) => {
  res.json({ success: true, module: 'marketing', status: 'healthy', timestamp: new Date().toISOString() });
});

export default router;
