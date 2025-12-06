import { Router, Request, Response } from "express";
import { aiService } from "./aiService.js";

const router = Router();

// ============================================================================
// Prediction Endpoints
// ============================================================================

/**
 * POST /api/ai/predict
 * Make a prediction using specified model
 */
router.post('/predict', async (req: Request, res: Response) => {
  try {
    const { modelType, inputData } = req.body;

    if (!modelType || !inputData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: modelType, inputData'
      });
    }

    const prediction = await aiService.predict(modelType, inputData);
    res.json({ success: true, prediction });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Recommendation Endpoints
// ============================================================================

/**
 * GET /api/ai/recommendations/:userId
 * Get recommendations for user
 */
router.get('/recommendations/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { type, limit } = req.query;

    if (!type) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: type'
      });
    }

    const recommendations = await aiService.getRecommendations(
      userId,
      type as any,
      limit ? parseInt(limit as string) : 10
    );

    res.json({ success: true, count: recommendations.length, recommendations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Sentiment Analysis Endpoints
// ============================================================================

/**
 * POST /api/ai/sentiment
 * Analyze sentiment of text
 */
router.post('/sentiment', async (req: Request, res: Response) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: text'
      });
    }

    const result = await aiService.analyzeSentiment(text);
    res.json({ success: true, sentiment: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Text Analysis Endpoints
// ============================================================================

/**
 * POST /api/ai/analyze-text
 * Comprehensive text analysis
 */
router.post('/analyze-text', async (req: Request, res: Response) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: text'
      });
    }

    const analysis = await aiService.analyzeText(text);
    res.json({ success: true, analysis });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Anomaly Detection Endpoints
// ============================================================================

/**
 * POST /api/ai/detect-anomalies
 * Detect anomalies in time series data
 */
router.post('/detect-anomalies', async (req: Request, res: Response) => {
  try {
    const { dataSource, data, threshold } = req.body;

    if (!dataSource || !data || !Array.isArray(data)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: dataSource, data (array)'
      });
    }

    const result = await aiService.detectAnomalies(
      dataSource,
      data,
      threshold
    );

    res.json({ success: true, anomalyDetection: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Forecasting Endpoints
// ============================================================================

/**
 * POST /api/ai/forecast
 * Generate forecast based on historical data
 */
router.post('/forecast', async (req: Request, res: Response) => {
  try {
    const { metric, historicalData, periodsAhead } = req.body;

    if (!metric || !historicalData || !Array.isArray(historicalData) || !periodsAhead) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: metric, historicalData (array), periodsAhead'
      });
    }

    const forecast = await aiService.forecast(metric, historicalData, periodsAhead);
    res.json({ success: true, forecast });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Clustering Endpoints
// ============================================================================

/**
 * POST /api/ai/cluster
 * Cluster data points
 */
router.post('/cluster', async (req: Request, res: Response) => {
  try {
    const { dataSource, data, numClusters } = req.body;

    if (!dataSource || !data || !Array.isArray(data) || !numClusters) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: dataSource, data (array), numClusters'
      });
    }

    const result = await aiService.cluster(dataSource, data, numClusters);
    res.json({ success: true, clustering: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Image Analysis Endpoints
// ============================================================================

/**
 * POST /api/ai/analyze-image
 * Analyze image content
 */
router.post('/analyze-image', async (req: Request, res: Response) => {
  try {
    const { imageUrl } = req.body;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: imageUrl'
      });
    }

    const analysis = await aiService.analyzeImage(imageUrl);
    res.json({ success: true, imageAnalysis: analysis });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// AutoML Endpoints
// ============================================================================

/**
 * POST /api/ai/automl/jobs
 * Create AutoML training job
 */
router.post('/automl/jobs', async (req: Request, res: Response) => {
  try {
    const { name, type, datasetId, config } = req.body;

    if (!name || !type || !datasetId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, datasetId'
      });
    }

    const job = await aiService.createAutoMLJob({
      name,
      type,
      datasetId,
      config
    });

    res.status(201).json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/ai/automl/jobs/:jobId
 * Get AutoML job status
 */
router.get('/automl/jobs/:jobId', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await aiService.getAutoMLJob(jobId);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found' });
    }

    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/ai/clear-cache
 * Clear AI cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await aiService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/ai/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'ai',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      predictions: 'available',
      recommendations: 'available',
      sentimentAnalysis: 'available',
      textAnalysis: 'available',
      anomalyDetection: 'available',
      forecasting: 'available',
      clustering: 'available',
      imageAnalysis: 'available',
      autoML: 'available'
    }
  });
});

export default router;
