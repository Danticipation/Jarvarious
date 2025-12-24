import { Router, Request, Response } from 'express';
import { supplyChainService } from './supplyChainService.js';

const router = Router();

// ==================== SUPPLIER MANAGEMENT ====================

// POST /api/supply-chain/suppliers
router.post('/suppliers', async (req: Request, res: Response) => {
  try {
    const {
      name,
      businessName,
      contactPerson,
      email,
      phone,
      address,
      country,
      taxId,
      supplierType,
      categories,
      paymentTerms,
      creditLimit,
      leadTime,
      minimumOrderValue,
      certifications,
      metadata,
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: name',
      });
    }

    const supplier = await supplyChainService.createSupplier({
      name,
      businessName,
      contactPerson,
      email,
      phone,
      address,
      country,
      taxId,
      supplierType,
      categories,
      paymentTerms,
      creditLimit,
      leadTime,
      minimumOrderValue,
      certifications,
      metadata,
    });

    res.status(201).json({ success: true, supplier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/suppliers
router.get('/suppliers', async (req: Request, res: Response) => {
  try {
    const { status, supplierType, country, minRating } = req.query;

    const suppliers = await supplyChainService.listSuppliers({
      status: status as any,
      supplierType: supplierType as any,
      country: country as string,
      minRating: minRating ? parseFloat(minRating as string) : undefined,
    });

    res.json({ success: true, count: suppliers.length, suppliers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/suppliers/:supplierId
router.get('/suppliers/:supplierId', async (req: Request, res: Response) => {
  try {
    const supplier = await supplyChainService.getSupplier(req.params.supplierId);
    if (!supplier) {
      return res.status(404).json({ success: false, error: 'Supplier not found' });
    }
    res.json({ success: true, supplier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/suppliers/:supplierId
router.patch('/suppliers/:supplierId', async (req: Request, res: Response) => {
  try {
    const supplier = await supplyChainService.updateSupplier(req.params.supplierId, req.body);
    res.json({ success: true, supplier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/supply-chain/suppliers/:supplierId/rate
router.post('/suppliers/:supplierId/rate', async (req: Request, res: Response) => {
  try {
    const { rating, performanceScore, notes } = req.body;

    const supplier = await supplyChainService.rateSupplier(req.params.supplierId, {
      rating,
      performanceScore,
      notes,
    });

    res.json({ success: true, supplier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== PROCUREMENT MANAGEMENT ====================

// POST /api/supply-chain/procurement
router.post('/procurement', async (req: Request, res: Response) => {
  try {
    const {
      requestedBy,
      requestedByName,
      department,
      purpose,
      items,
      totalEstimatedValue,
      currency,
      urgency,
      preferredSupplierId,
      deliveryLocation,
      requiredDate,
      metadata,
    } = req.body;

    if (!requestedBy || !items || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: requestedBy, items',
      });
    }

    const procurementRequest = await supplyChainService.createProcurementRequest({
      requestedBy,
      requestedByName,
      department,
      purpose,
      items,
      totalEstimatedValue,
      currency,
      urgency,
      preferredSupplierId,
      deliveryLocation,
      requiredDate,
      metadata,
    });

    res.status(201).json({ success: true, procurementRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/procurement
router.get('/procurement', async (req: Request, res: Response) => {
  try {
    const { status, urgency, requestedBy, supplierId } = req.query;

    const procurementRequests = await supplyChainService.listProcurementRequests({
      status: status as any,
      urgency: urgency as any,
      requestedBy: requestedBy as string,
      supplierId: supplierId as string,
    });

    res.json({ success: true, count: procurementRequests.length, procurementRequests });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/procurement/:requestId
router.get('/procurement/:requestId', async (req: Request, res: Response) => {
  try {
    const procurementRequest = await supplyChainService.getProcurementRequest(req.params.requestId);
    if (!procurementRequest) {
      return res.status(404).json({ success: false, error: 'Procurement request not found' });
    }
    res.json({ success: true, procurementRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/procurement/:requestId
router.patch('/procurement/:requestId', async (req: Request, res: Response) => {
  try {
    const procurementRequest = await supplyChainService.updateProcurementRequest(req.params.requestId, req.body);
    res.json({ success: true, procurementRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/supply-chain/procurement/:requestId/approve
router.post('/procurement/:requestId/approve', async (req: Request, res: Response) => {
  try {
    const { approvedBy, approvedByName, notes } = req.body;

    const procurementRequest = await supplyChainService.approveProcurementRequest(req.params.requestId, {
      approvedBy,
      approvedByName,
      notes,
    });

    res.json({ success: true, procurementRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== SHIPMENT MANAGEMENT ====================

// POST /api/supply-chain/shipments
router.post('/shipments', async (req: Request, res: Response) => {
  try {
    const {
      procurementRequestId,
      supplierId,
      carrierId,
      mode,
      incoTerm,
      originAddress,
      destinationAddress,
      estimatedDepartureDate,
      estimatedArrivalDate,
      trackingNumber,
      items,
      totalWeight,
      totalVolume,
      totalValue,
      currency,
      insuranceAmount,
      metadata,
    } = req.body;

    if (!supplierId || !mode || !originAddress || !destinationAddress) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: supplierId, mode, originAddress, destinationAddress',
      });
    }

    const shipment = await supplyChainService.createShipment({
      procurementRequestId,
      supplierId,
      carrierId,
      mode,
      incoTerm,
      originAddress,
      destinationAddress,
      estimatedDepartureDate,
      estimatedArrivalDate,
      trackingNumber,
      items,
      totalWeight,
      totalVolume,
      totalValue,
      currency,
      insuranceAmount,
      metadata,
    });

    res.status(201).json({ success: true, shipment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/shipments
router.get('/shipments', async (req: Request, res: Response) => {
  try {
    const { status, mode, supplierId, carrierId } = req.query;

    const shipments = await supplyChainService.listShipments({
      status: status as any,
      mode: mode as any,
      supplierId: supplierId as string,
      carrierId: carrierId as string,
    });

    res.json({ success: true, count: shipments.length, shipments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/shipments/:shipmentId
router.get('/shipments/:shipmentId', async (req: Request, res: Response) => {
  try {
    const shipment = await supplyChainService.getShipment(req.params.shipmentId);
    if (!shipment) {
      return res.status(404).json({ success: false, error: 'Shipment not found' });
    }
    res.json({ success: true, shipment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/supply-chain/shipments/:shipmentId/milestone
router.post('/shipments/:shipmentId/milestone', async (req: Request, res: Response) => {
  try {
    const { status, location, notes } = req.body;

    const shipment = await supplyChainService.addShipmentMilestone(req.params.shipmentId, {
      status,
      location,
      notes,
    });

    res.json({ success: true, shipment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/shipments/:shipmentId
router.patch('/shipments/:shipmentId', async (req: Request, res: Response) => {
  try {
    const shipment = await supplyChainService.updateShipment(req.params.shipmentId, req.body);
    res.json({ success: true, shipment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== CARRIER MANAGEMENT ====================

// POST /api/supply-chain/carriers
router.post('/carriers', async (req: Request, res: Response) => {
  try {
    const {
      name,
      carrierType,
      serviceOfferings,
      coverageAreas,
      contactPerson,
      email,
      phone,
      website,
      pricingModel,
      rating,
      metadata,
    } = req.body;

    if (!name || !carrierType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, carrierType',
      });
    }

    const carrier = await supplyChainService.createCarrier({
      name,
      carrierType,
      serviceOfferings,
      coverageAreas,
      contactPerson,
      email,
      phone,
      website,
      pricingModel,
      rating,
      metadata,
    });

    res.status(201).json({ success: true, carrier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/carriers
router.get('/carriers', async (req: Request, res: Response) => {
  try {
    const { status, carrierType, minRating } = req.query;

    const carriers = await supplyChainService.listCarriers({
      status: status as any,
      carrierType: carrierType as any,
      minRating: minRating ? parseFloat(minRating as string) : undefined,
    });

    res.json({ success: true, count: carriers.length, carriers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/carriers/:carrierId
router.get('/carriers/:carrierId', async (req: Request, res: Response) => {
  try {
    const carrier = await supplyChainService.getCarrier(req.params.carrierId);
    if (!carrier) {
      return res.status(404).json({ success: false, error: 'Carrier not found' });
    }
    res.json({ success: true, carrier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/carriers/:carrierId
router.patch('/carriers/:carrierId', async (req: Request, res: Response) => {
  try {
    const carrier = await supplyChainService.updateCarrier(req.params.carrierId, req.body);
    res.json({ success: true, carrier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== DEMAND FORECASTING ====================

// POST /api/supply-chain/forecasts
router.post('/forecasts', async (req: Request, res: Response) => {
  try {
    const {
      productId,
      productName,
      forecastPeriod,
      startDate,
      endDate,
      method,
      historicalData,
      forecastedDemand,
      confidence,
      safetyStock,
      reorderPoint,
      economicOrderQuantity,
      metadata,
    } = req.body;

    if (!productId || !forecastPeriod || !method || !forecastedDemand) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: productId, forecastPeriod, method, forecastedDemand',
      });
    }

    const forecast = await supplyChainService.createDemandForecast({
      productId,
      productName,
      forecastPeriod,
      startDate,
      endDate,
      method,
      historicalData,
      forecastedDemand,
      confidence,
      safetyStock,
      reorderPoint,
      economicOrderQuantity,
      metadata,
    });

    res.status(201).json({ success: true, forecast });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/forecasts
router.get('/forecasts', async (req: Request, res: Response) => {
  try {
    const { productId, forecastPeriod, method } = req.query;

    const forecasts = await supplyChainService.listDemandForecasts({
      productId: productId as string,
      forecastPeriod: forecastPeriod as any,
      method: method as any,
    });

    res.json({ success: true, count: forecasts.length, forecasts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/forecasts/:forecastId
router.get('/forecasts/:forecastId', async (req: Request, res: Response) => {
  try {
    const forecast = await supplyChainService.getDemandForecast(req.params.forecastId);
    if (!forecast) {
      return res.status(404).json({ success: false, error: 'Forecast not found' });
    }
    res.json({ success: true, forecast });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/forecasts/:forecastId
router.patch('/forecasts/:forecastId', async (req: Request, res: Response) => {
  try {
    const forecast = await supplyChainService.updateDemandForecast(req.params.forecastId, req.body);
    res.json({ success: true, forecast });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== ROUTE OPTIMIZATION ====================

// POST /api/supply-chain/routes
router.post('/routes', async (req: Request, res: Response) => {
  try {
    const {
      routeName,
      vehicleId,
      vehicleType,
      driverId,
      driverName,
      startLocation,
      endLocation,
      stops,
      optimizationCriteria,
      plannedDistance,
      plannedDuration,
      estimatedCost,
      currency,
      scheduledDate,
      metadata,
    } = req.body;

    if (!routeName || !startLocation || !endLocation || !stops || stops.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: routeName, startLocation, endLocation, stops',
      });
    }

    const route = await supplyChainService.createRoute({
      routeName,
      vehicleId,
      vehicleType,
      driverId,
      driverName,
      startLocation,
      endLocation,
      stops,
      optimizationCriteria,
      plannedDistance,
      plannedDuration,
      estimatedCost,
      currency,
      scheduledDate,
      metadata,
    });

    res.status(201).json({ success: true, route });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/routes
router.get('/routes', async (req: Request, res: Response) => {
  try {
    const { status, vehicleId, driverId } = req.query;

    const routes = await supplyChainService.listRoutes({
      status: status as any,
      vehicleId: vehicleId as string,
      driverId: driverId as string,
    });

    res.json({ success: true, count: routes.length, routes });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/routes/:routeId
router.get('/routes/:routeId', async (req: Request, res: Response) => {
  try {
    const route = await supplyChainService.getRoute(req.params.routeId);
    if (!route) {
      return res.status(404).json({ success: false, error: 'Route not found' });
    }
    res.json({ success: true, route });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/routes/:routeId
router.patch('/routes/:routeId', async (req: Request, res: Response) => {
  try {
    const route = await supplyChainService.updateRoute(req.params.routeId, req.body);
    res.json({ success: true, route });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/supply-chain/routes/:routeId/complete
router.post('/routes/:routeId/complete', async (req: Request, res: Response) => {
  try {
    const { actualDistance, actualDuration, actualCost, notes } = req.body;

    const route = await supplyChainService.completeRoute(req.params.routeId, {
      actualDistance,
      actualDuration,
      actualCost,
      notes,
    });

    res.json({ success: true, route });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== QUALITY INSPECTION ====================

// POST /api/supply-chain/inspections
router.post('/inspections', async (req: Request, res: Response) => {
  try {
    const {
      shipmentId,
      procurementRequestId,
      supplierId,
      inspectionType,
      inspectorId,
      inspectorName,
      inspectionDate,
      checkpoints,
      defectsFound,
      acceptanceRate,
      passed,
      notes,
      metadata,
    } = req.body;

    if (!inspectionType || !inspectorId || !checkpoints || checkpoints.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: inspectionType, inspectorId, checkpoints',
      });
    }

    const inspection = await supplyChainService.createQualityInspection({
      shipmentId,
      procurementRequestId,
      supplierId,
      inspectionType,
      inspectorId,
      inspectorName,
      inspectionDate,
      checkpoints,
      defectsFound,
      acceptanceRate,
      passed,
      notes,
      metadata,
    });

    res.status(201).json({ success: true, inspection });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/inspections
router.get('/inspections', async (req: Request, res: Response) => {
  try {
    const { shipmentId, supplierId, inspectionType, passed } = req.query;

    const inspections = await supplyChainService.listQualityInspections({
      shipmentId: shipmentId as string,
      supplierId: supplierId as string,
      inspectionType: inspectionType as any,
      passed: passed === 'true' ? true : passed === 'false' ? false : undefined,
    });

    res.json({ success: true, count: inspections.length, inspections });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/inspections/:inspectionId
router.get('/inspections/:inspectionId', async (req: Request, res: Response) => {
  try {
    const inspection = await supplyChainService.getQualityInspection(req.params.inspectionId);
    if (!inspection) {
      return res.status(404).json({ success: false, error: 'Inspection not found' });
    }
    res.json({ success: true, inspection });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/inspections/:inspectionId
router.patch('/inspections/:inspectionId', async (req: Request, res: Response) => {
  try {
    const inspection = await supplyChainService.updateQualityInspection(req.params.inspectionId, req.body);
    res.json({ success: true, inspection });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== RISK MANAGEMENT ====================

// POST /api/supply-chain/risks
router.post('/risks', async (req: Request, res: Response) => {
  try {
    const {
      riskTitle,
      description,
      riskCategory,
      riskLevel,
      probability,
      impact,
      affectedArea,
      supplierId,
      identifiedBy,
      identifiedByName,
      mitigationPlan,
      contingencyPlan,
      ownerId,
      ownerName,
      metadata,
    } = req.body;

    if (!riskTitle || !description || !riskCategory || !riskLevel) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: riskTitle, description, riskCategory, riskLevel',
      });
    }

    const risk = await supplyChainService.createSupplyChainRisk({
      riskTitle,
      description,
      riskCategory,
      riskLevel,
      probability,
      impact,
      affectedArea,
      supplierId,
      identifiedBy,
      identifiedByName,
      mitigationPlan,
      contingencyPlan,
      ownerId,
      ownerName,
      metadata,
    });

    res.status(201).json({ success: true, risk });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/risks
router.get('/risks', async (req: Request, res: Response) => {
  try {
    const { riskCategory, riskLevel, status, supplierId } = req.query;

    const risks = await supplyChainService.listSupplyChainRisks({
      riskCategory: riskCategory as any,
      riskLevel: riskLevel as any,
      status: status as any,
      supplierId: supplierId as string,
    });

    res.json({ success: true, count: risks.length, risks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/risks/:riskId
router.get('/risks/:riskId', async (req: Request, res: Response) => {
  try {
    const risk = await supplyChainService.getSupplyChainRisk(req.params.riskId);
    if (!risk) {
      return res.status(404).json({ success: false, error: 'Risk not found' });
    }
    res.json({ success: true, risk });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/supply-chain/risks/:riskId
router.patch('/risks/:riskId', async (req: Request, res: Response) => {
  try {
    const risk = await supplyChainService.updateSupplyChainRisk(req.params.riskId, req.body);
    res.json({ success: true, risk });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== METRICS & ANALYTICS ====================

// POST /api/supply-chain/metrics
router.post('/metrics', async (req: Request, res: Response) => {
  try {
    const {
      metricName,
      metricCategory,
      period,
      startDate,
      endDate,
      value,
      unit,
      target,
      benchmark,
      trend,
      dimensions,
      metadata,
    } = req.body;

    if (!metricName || !metricCategory || !period || !value) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: metricName, metricCategory, period, value',
      });
    }

    const metric = await supplyChainService.recordMetric({
      metricName,
      metricCategory,
      period,
      startDate,
      endDate,
      value,
      unit,
      target,
      benchmark,
      trend,
      dimensions,
      metadata,
    });

    res.status(201).json({ success: true, metric });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/metrics
router.get('/metrics', async (req: Request, res: Response) => {
  try {
    const { metricCategory, period, startDate, endDate } = req.query;

    const metrics = await supplyChainService.listMetrics({
      metricCategory: metricCategory as any,
      period: period as any,
      startDate: startDate as string,
      endDate: endDate as string,
    });

    res.json({ success: true, count: metrics.length, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/metrics/:metricId
router.get('/metrics/:metricId', async (req: Request, res: Response) => {
  try {
    const metric = await supplyChainService.getMetric(req.params.metricId);
    if (!metric) {
      return res.status(404).json({ success: false, error: 'Metric not found' });
    }
    res.json({ success: true, metric });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/supply-chain/analytics/dashboard
router.get('/analytics/dashboard', async (req: Request, res: Response) => {
  try {
    const { period } = req.query;

    const dashboard = await supplyChainService.getDashboardAnalytics(period as any);

    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== HEALTH CHECK ====================

// GET /api/supply-chain/health
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'supply-chain',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
