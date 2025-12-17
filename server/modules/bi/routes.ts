import { Router, Request, Response } from 'express';
import { biService } from './biService.js';

const router = Router();

// Data Source Routes

// POST /api/bi/data-sources
router.post('/data-sources', async (req: Request, res: Response) => {
  try {
    const { name, type, connectionConfig, refreshInterval, ownerId, ownerName, metadata } = req.body;

    if (!name || !type || !connectionConfig) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, connectionConfig'
      });
    }

    const dataSource = await biService.createDataSource({
      name,
      type,
      connectionConfig,
      refreshInterval,
      ownerId,
      ownerName,
      metadata
    });

    res.status(201).json({ success: true, dataSource });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/data-sources
router.get('/data-sources', async (req: Request, res: Response) => {
  try {
    const { type, status, ownerId, isActive } = req.query;

    const dataSources = await biService.listDataSources({
      type: type as any,
      status: status as any,
      ownerId: ownerId as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: dataSources.length, dataSources });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/bi/data-sources/:sourceId
router.patch('/data-sources/:sourceId', async (req: Request, res: Response) => {
  try {
    const dataSource = await biService.updateDataSource(req.params.sourceId, req.body);
    res.json({ success: true, dataSource });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bi/data-sources/:sourceId/test
router.post('/data-sources/:sourceId/test', async (req: Request, res: Response) => {
  try {
    const result = await biService.testDataSource(req.params.sourceId);
    res.json({ success: true, result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ETL Job Routes

// POST /api/bi/etl-jobs
router.post('/etl-jobs', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      sourceId,
      sourceName,
      targetTable,
      frequency,
      schedule,
      transformRules,
      mappings,
      metadata
    } = req.body;

    if (!name || !sourceId || !targetTable || !frequency) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, sourceId, targetTable, frequency'
      });
    }

    const etlJob = await biService.createETLJob({
      name,
      description,
      sourceId,
      sourceName,
      targetTable,
      frequency,
      schedule,
      transformRules,
      mappings,
      metadata
    });

    res.status(201).json({ success: true, etlJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/etl-jobs
router.get('/etl-jobs', async (req: Request, res: Response) => {
  try {
    const { sourceId, status, frequency, isActive } = req.query;

    const etlJobs = await biService.listETLJobs({
      sourceId: sourceId as string,
      status: status as any,
      frequency: frequency as any,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: etlJobs.length, etlJobs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bi/etl-jobs/:jobId/run
router.post('/etl-jobs/:jobId/run', async (req: Request, res: Response) => {
  try {
    const etlJob = await biService.runETLJob(req.params.jobId);
    res.json({ success: true, etlJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dimension Routes

// POST /api/bi/dimensions
router.post('/dimensions', async (req: Request, res: Response) => {
  try {
    const { name, type, tableName, keyColumn, attributes, hierarchies, description, metadata } = req.body;

    if (!name || !type || !tableName || !keyColumn || !attributes) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, tableName, keyColumn, attributes'
      });
    }

    const dimension = await biService.createDimension({
      name,
      type,
      tableName,
      keyColumn,
      attributes,
      hierarchies,
      description,
      metadata
    });

    res.status(201).json({ success: true, dimension });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/dimensions
router.get('/dimensions', async (req: Request, res: Response) => {
  try {
    const { type, isActive } = req.query;

    const dimensions = await biService.listDimensions({
      type: type as any,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: dimensions.length, dimensions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Fact Table Routes

// POST /api/bi/fact-tables
router.post('/fact-tables', async (req: Request, res: Response) => {
  try {
    const { name, tableName, description, measures, dimensionKeys, partitioning, metadata } = req.body;

    if (!name || !tableName || !measures || !dimensionKeys) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, tableName, measures, dimensionKeys'
      });
    }

    const factTable = await biService.createFactTable({
      name,
      tableName,
      description,
      measures,
      dimensionKeys,
      partitioning,
      metadata
    });

    res.status(201).json({ success: true, factTable });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/fact-tables
router.get('/fact-tables', async (req: Request, res: Response) => {
  try {
    const { isActive } = req.query;

    const factTables = await biService.listFactTables({
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: factTables.length, factTables });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Data Cube Routes

// POST /api/bi/cubes
router.post('/cubes', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      factTableId,
      factTableName,
      dimensions,
      measures,
      filters,
      isPreAggregated,
      metadata
    } = req.body;

    if (!name || !factTableId || !dimensions || !measures) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, factTableId, dimensions, measures'
      });
    }

    const dataCube = await biService.createDataCube({
      name,
      description,
      factTableId,
      factTableName,
      dimensions,
      measures,
      filters,
      isPreAggregated,
      metadata
    });

    res.status(201).json({ success: true, dataCube });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/cubes
router.get('/cubes', async (req: Request, res: Response) => {
  try {
    const { factTableId, isActive } = req.query;

    const dataCubes = await biService.listDataCubes({
      factTableId: factTableId as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: dataCubes.length, dataCubes });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bi/cubes/:cubeId/refresh
router.post('/cubes/:cubeId/refresh', async (req: Request, res: Response) => {
  try {
    const dataCube = await biService.refreshDataCube(req.params.cubeId);
    res.json({ success: true, dataCube });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Query Builder Routes

// POST /api/bi/queries
router.post('/queries', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      cubeId,
      cubeName,
      selectFields,
      fromTable,
      joins,
      whereConditions,
      groupBy,
      orderBy,
      limit,
      offset,
      ownerId,
      ownerName,
      isPublic,
      metadata
    } = req.body;

    if (!name || !selectFields || !fromTable) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, selectFields, fromTable'
      });
    }

    const query = await biService.createQuery({
      name,
      description,
      cubeId,
      cubeName,
      selectFields,
      fromTable,
      joins,
      whereConditions,
      groupBy,
      orderBy,
      limit,
      offset,
      ownerId,
      ownerName,
      isPublic,
      metadata
    });

    res.status(201).json({ success: true, query });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/queries
router.get('/queries', async (req: Request, res: Response) => {
  try {
    const { cubeId, ownerId, isPublic } = req.query;

    const queries = await biService.listQueries({
      cubeId: cubeId as string,
      ownerId: ownerId as string,
      isPublic: isPublic === 'true'
    });

    res.json({ success: true, count: queries.length, queries });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bi/queries/:queryId/execute
router.post('/queries/:queryId/execute', async (req: Request, res: Response) => {
  try {
    const result = await biService.executeQuery(req.params.queryId);
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Visualization Routes

// POST /api/bi/visualizations
router.post('/visualizations', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      chartType,
      queryId,
      queryName,
      dataConfig,
      displayConfig,
      refreshInterval,
      ownerId,
      ownerName,
      isPublic,
      metadata
    } = req.body;

    if (!name || !chartType || !dataConfig || !displayConfig) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, chartType, dataConfig, displayConfig'
      });
    }

    const visualization = await biService.createVisualization({
      name,
      description,
      chartType,
      queryId,
      queryName,
      dataConfig,
      displayConfig,
      refreshInterval,
      ownerId,
      ownerName,
      isPublic,
      metadata
    });

    res.status(201).json({ success: true, visualization });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/visualizations
router.get('/visualizations', async (req: Request, res: Response) => {
  try {
    const { chartType, ownerId, isPublic } = req.query;

    const visualizations = await biService.listVisualizations({
      chartType: chartType as any,
      ownerId: ownerId as string,
      isPublic: isPublic === 'true'
    });

    res.json({ success: true, count: visualizations.length, visualizations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dashboard Routes

// POST /api/bi/dashboards
router.post('/dashboards', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      layout,
      filters,
      refreshInterval,
      ownerId,
      ownerName,
      sharedWith,
      isPublic,
      tags,
      metadata
    } = req.body;

    if (!name || !layout) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, layout'
      });
    }

    const dashboard = await biService.createDashboard({
      name,
      description,
      layout,
      filters,
      refreshInterval,
      ownerId,
      ownerName,
      sharedWith,
      isPublic,
      tags,
      metadata
    });

    res.status(201).json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/dashboards
router.get('/dashboards', async (req: Request, res: Response) => {
  try {
    const { status, ownerId, isPublic, tag } = req.query;

    const dashboards = await biService.listDashboards({
      status: status as any,
      ownerId: ownerId as string,
      isPublic: isPublic === 'true',
      tag: tag as string
    });

    res.json({ success: true, count: dashboards.length, dashboards });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/dashboards/:dashboardId
router.get('/dashboards/:dashboardId', async (req: Request, res: Response) => {
  try {
    const dashboard = await biService.getDashboard(req.params.dashboardId);
    if (!dashboard) {
      return res.status(404).json({ success: false, error: 'Dashboard not found' });
    }
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/bi/dashboards/:dashboardId
router.patch('/dashboards/:dashboardId', async (req: Request, res: Response) => {
  try {
    const dashboard = await biService.updateDashboard(req.params.dashboardId, req.body);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bi/dashboards/:dashboardId/publish
router.post('/dashboards/:dashboardId/publish', async (req: Request, res: Response) => {
  try {
    const dashboard = await biService.publishDashboard(req.params.dashboardId);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Scheduled Report Routes

// POST /api/bi/scheduled-reports
router.post('/scheduled-reports', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      dashboardId,
      dashboardName,
      queryId,
      queryName,
      frequency,
      schedule,
      format,
      recipients,
      filters,
      ownerId,
      ownerName,
      metadata
    } = req.body;

    if (!name || !frequency || !format || !recipients || recipients.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, frequency, format, recipients'
      });
    }

    const scheduledReport = await biService.createScheduledReport({
      name,
      description,
      dashboardId,
      dashboardName,
      queryId,
      queryName,
      frequency,
      schedule,
      format,
      recipients,
      filters,
      ownerId,
      ownerName,
      metadata
    });

    res.status(201).json({ success: true, scheduledReport });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/scheduled-reports
router.get('/scheduled-reports', async (req: Request, res: Response) => {
  try {
    const { dashboardId, frequency, status } = req.query;

    const scheduledReports = await biService.listScheduledReports({
      dashboardId: dashboardId as string,
      frequency: frequency as any,
      status: status as string
    });

    res.json({ success: true, count: scheduledReports.length, scheduledReports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Data Quality Check Routes

// POST /api/bi/data-quality-checks
router.post('/data-quality-checks', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      sourceId,
      sourceName,
      tableName,
      checkType,
      rules,
      frequency,
      schedule,
      notifyOnFailure,
      notificationEmails,
      metadata
    } = req.body;

    if (!name || !tableName || !checkType || !rules || !frequency) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, tableName, checkType, rules, frequency'
      });
    }

    const dataQualityCheck = await biService.createDataQualityCheck({
      name,
      description,
      sourceId,
      sourceName,
      tableName,
      checkType,
      rules,
      frequency,
      schedule,
      notifyOnFailure,
      notificationEmails,
      metadata
    });

    res.status(201).json({ success: true, dataQualityCheck });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/bi/data-quality-checks
router.get('/data-quality-checks', async (req: Request, res: Response) => {
  try {
    const { sourceId, checkType, status } = req.query;

    const dataQualityChecks = await biService.listDataQualityChecks({
      sourceId: sourceId as string,
      checkType: checkType as string,
      status: status as string
    });

    res.json({ success: true, count: dataQualityChecks.length, dataQualityChecks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bi/data-quality-checks/:checkId/run
router.post('/data-quality-checks/:checkId/run', async (req: Request, res: Response) => {
  try {
    const dataQualityCheck = await biService.runDataQualityCheck(req.params.checkId);
    res.json({ success: true, dataQualityCheck });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health Check
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'bi',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;
