import { Router, Request, Response } from 'express';
import { hrService } from './hrService.js';

const router = Router();

// POST /api/hr/employees
router.post('/employees', async (req: Request, res: Response) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      hireDate,
      employmentType,
      department,
      position,
      managerId,
      salary,
      currency,
      workLocation,
      emergencyContact,
      address,
      skills,
      certifications,
    } = req.body;
    if (
      !firstName ||
      !lastName ||
      !email ||
      !hireDate ||
      !employmentType ||
      !department ||
      !position ||
      salary === undefined ||
      !workLocation
    ) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const employee = await hrService.createEmployee({
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      hireDate,
      employmentType,
      department,
      position,
      managerId,
      salary,
      currency,
      workLocation,
      emergencyContact,
      address,
      skills,
      certifications,
    });
    res.status(201).json({ success: true, employee });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/employees
router.get('/employees', async (req: Request, res: Response) => {
  try {
    const { status, department, position, managerId, employmentType, limit } = req.query;
    const employees = await hrService.listEmployees({
      status: status as any,
      department: department as string,
      position: position as string,
      managerId: managerId as string,
      employmentType: employmentType as any,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json({ success: true, count: employees.length, employees });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/employees/:employeeId
router.get('/employees/:employeeId', async (req: Request, res: Response) => {
  try {
    const employee = await hrService.getEmployee(req.params.employeeId);
    if (!employee) return res.status(404).json({ success: false, error: 'Employee not found' });
    res.json({ success: true, employee });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/hr/employees/:employeeId
router.patch('/employees/:employeeId', async (req: Request, res: Response) => {
  try {
    const employee = await hrService.updateEmployee(req.params.employeeId, req.body);
    res.json({ success: true, employee });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/hr/employees/:employeeId
router.delete('/employees/:employeeId', async (req: Request, res: Response) => {
  try {
    await hrService.deleteEmployee(req.params.employeeId);
    res.json({ success: true, message: 'Employee deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/leave-requests
router.post('/leave-requests', async (req: Request, res: Response) => {
  try {
    const { employeeId, leaveType, startDate, endDate, reason } = req.body;
    if (!employeeId || !leaveType || !startDate || !endDate) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: employeeId, leaveType, startDate, endDate' });
    }
    const leaveRequest = await hrService.createLeaveRequest({ employeeId, leaveType, startDate, endDate, reason });
    res.status(201).json({ success: true, leaveRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/leave-requests
router.get('/leave-requests', async (req: Request, res: Response) => {
  try {
    const { employeeId, status, leaveType, startDate, endDate } = req.query;
    const leaveRequests = await hrService.listLeaveRequests({
      employeeId: employeeId as string,
      status: status as any,
      leaveType: leaveType as any,
      startDate: startDate as string,
      endDate: endDate as string,
    });
    res.json({ success: true, count: leaveRequests.length, leaveRequests });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/leave-requests/:requestId/approve
router.post('/leave-requests/:requestId/approve', async (req: Request, res: Response) => {
  try {
    const { approvedBy } = req.body;
    if (!approvedBy) return res.status(400).json({ success: false, error: 'Missing approvedBy field' });
    const leaveRequest = await hrService.approveLeaveRequest(req.params.requestId, approvedBy);
    res.json({ success: true, leaveRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/leave-requests/:requestId/reject
router.post('/leave-requests/:requestId/reject', async (req: Request, res: Response) => {
  try {
    const { rejectionReason } = req.body;
    if (!rejectionReason) return res.status(400).json({ success: false, error: 'Missing rejectionReason field' });
    const leaveRequest = await hrService.rejectLeaveRequest(req.params.requestId, rejectionReason);
    res.json({ success: true, leaveRequest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/attendance
router.post('/attendance', async (req: Request, res: Response) => {
  try {
    const { employeeId, date, status, checkInTime, checkOutTime, notes, location } = req.body;
    if (!employeeId || !date || !status) {
      return res.status(400).json({ success: false, error: 'Missing required fields: employeeId, date, status' });
    }
    const attendance = await hrService.recordAttendance({
      employeeId,
      date,
      status,
      checkInTime,
      checkOutTime,
      notes,
      location,
    });
    res.status(201).json({ success: true, attendance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/attendance
router.get('/attendance', async (req: Request, res: Response) => {
  try {
    const { employeeId, startDate, endDate, status } = req.query;
    const attendance = await hrService.listAttendance({
      employeeId: employeeId as string,
      startDate: startDate as string,
      endDate: endDate as string,
      status: status as any,
    });
    res.json({ success: true, count: attendance.length, attendance });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/performance-reviews
router.post('/performance-reviews', async (req: Request, res: Response) => {
  try {
    const { employeeId, reviewerId, reviewCycle, reviewPeriod, scheduledDate } = req.body;
    if (!employeeId || !reviewerId || !reviewCycle || !reviewPeriod) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: employeeId, reviewerId, reviewCycle, reviewPeriod' });
    }
    const review = await hrService.createPerformanceReview({
      employeeId,
      reviewerId,
      reviewCycle,
      reviewPeriod,
      scheduledDate,
    });
    res.status(201).json({ success: true, review });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/performance-reviews
router.get('/performance-reviews', async (req: Request, res: Response) => {
  try {
    const { employeeId, reviewerId, status, reviewCycle } = req.query;
    const reviews = await hrService.listPerformanceReviews({
      employeeId: employeeId as string,
      reviewerId: reviewerId as string,
      status: status as any,
      reviewCycle: reviewCycle as any,
    });
    res.json({ success: true, count: reviews.length, reviews });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/hr/performance-reviews/:reviewId
router.patch('/performance-reviews/:reviewId', async (req: Request, res: Response) => {
  try {
    const review = await hrService.updatePerformanceReview(req.params.reviewId, req.body);
    res.json({ success: true, review });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/performance-reviews/:reviewId/complete
router.post('/performance-reviews/:reviewId/complete', async (req: Request, res: Response) => {
  try {
    const { overallRating, competencies, goals, strengths, areasForImprovement, feedback, actionItems } = req.body;
    if (
      overallRating === undefined ||
      !competencies ||
      !goals ||
      !strengths ||
      !areasForImprovement ||
      !feedback ||
      !actionItems
    ) {
      return res.status(400).json({ success: false, error: 'Missing required fields for review completion' });
    }
    const review = await hrService.completePerformanceReview(req.params.reviewId, {
      overallRating,
      competencies,
      goals,
      strengths,
      areasForImprovement,
      feedback,
      actionItems,
    });
    res.json({ success: true, review });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/trainings
router.post('/trainings', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      trainer,
      startDate,
      endDate,
      location,
      isOnline,
      maxParticipants,
      materials,
      cost,
      currency,
    } = req.body;
    if (!title || !description || !startDate || !endDate || isOnline === undefined) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: title, description, startDate, endDate, isOnline' });
    }
    const training = await hrService.createTraining({
      title,
      description,
      trainer,
      startDate,
      endDate,
      location,
      isOnline,
      maxParticipants,
      materials,
      cost,
      currency,
    });
    res.status(201).json({ success: true, training });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/trainings
router.get('/trainings', async (req: Request, res: Response) => {
  try {
    const { status, isOnline, startDate, endDate } = req.query;
    const trainings = await hrService.listTrainings({
      status: status as any,
      isOnline: isOnline === 'true',
      startDate: startDate as string,
      endDate: endDate as string,
    });
    res.json({ success: true, count: trainings.length, trainings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/trainings/:trainingId/enroll
router.post('/trainings/:trainingId/enroll', async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.body;
    if (!employeeId) return res.status(400).json({ success: false, error: 'Missing employeeId field' });
    const training = await hrService.enrollInTraining(req.params.trainingId, employeeId);
    res.json({ success: true, training });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/trainings/:trainingId/complete
router.post('/trainings/:trainingId/complete', async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.body;
    if (!employeeId) return res.status(400).json({ success: false, error: 'Missing employeeId field' });
    const training = await hrService.completeTraining(req.params.trainingId, employeeId);
    res.json({ success: true, training });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/payrolls
router.post('/payrolls', async (req: Request, res: Response) => {
  try {
    const { employeeId, periodStart, periodEnd, baseSalary, bonuses, deductions, taxes, currency, breakdown } =
      req.body;
    if (!employeeId || !periodStart || !periodEnd || baseSalary === undefined) {
      return res
        .status(400)
        .json({ success: false, error: 'Missing required fields: employeeId, periodStart, periodEnd, baseSalary' });
    }
    const payroll = await hrService.createPayroll({
      employeeId,
      periodStart,
      periodEnd,
      baseSalary,
      bonuses,
      deductions,
      taxes,
      currency,
      breakdown,
    });
    res.status(201).json({ success: true, payroll });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/payrolls
router.get('/payrolls', async (req: Request, res: Response) => {
  try {
    const { employeeId, status, periodStart, periodEnd } = req.query;
    const payrolls = await hrService.listPayrolls({
      employeeId: employeeId as string,
      status: status as string,
      periodStart: periodStart as string,
      periodEnd: periodEnd as string,
    });
    res.json({ success: true, count: payrolls.length, payrolls });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/payrolls/:payrollId/process
router.post('/payrolls/:payrollId/process', async (req: Request, res: Response) => {
  try {
    const { paymentDate, paymentMethod } = req.body;
    if (!paymentDate || !paymentMethod) {
      return res.status(400).json({ success: false, error: 'Missing required fields: paymentDate, paymentMethod' });
    }
    const payroll = await hrService.processPayroll(req.params.payrollId, paymentDate, paymentMethod);
    res.json({ success: true, payroll });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/benefits
router.post('/benefits', async (req: Request, res: Response) => {
  try {
    const { name, description, type, provider, monthlyCost, employeeContribution, employerContribution, currency } =
      req.body;
    if (
      !name ||
      !description ||
      !type ||
      monthlyCost === undefined ||
      employeeContribution === undefined ||
      employerContribution === undefined
    ) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const benefit = await hrService.createBenefit({
      name,
      description,
      type,
      provider,
      monthlyCost,
      employeeContribution,
      employerContribution,
      currency,
    });
    res.status(201).json({ success: true, benefit });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/benefits
router.get('/benefits', async (req: Request, res: Response) => {
  try {
    const { isActive, type } = req.query;
    const benefits = await hrService.listBenefits({
      isActive: isActive === 'true',
      type: type as any,
    });
    res.json({ success: true, count: benefits.length, benefits });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/benefits/:benefitId/enroll
router.post('/benefits/:benefitId/enroll', async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.body;
    if (!employeeId) return res.status(400).json({ success: false, error: 'Missing employeeId field' });
    const benefit = await hrService.enrollInBenefit(req.params.benefitId, employeeId);
    res.json({ success: true, benefit });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/onboardings
router.post('/onboardings', async (req: Request, res: Response) => {
  try {
    const { employeeId, startDate, buddyId, tasks, documentsRequired, equipmentProvided } = req.body;
    if (!employeeId || !startDate || !tasks || !documentsRequired || !equipmentProvided) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: employeeId, startDate, tasks, documentsRequired, equipmentProvided',
      });
    }
    const onboarding = await hrService.createOnboarding({
      employeeId,
      startDate,
      buddyId,
      tasks,
      documentsRequired,
      equipmentProvided,
    });
    res.status(201).json({ success: true, onboarding });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/onboardings
router.get('/onboardings', async (req: Request, res: Response) => {
  try {
    const { status, employeeId } = req.query;
    const onboardings = await hrService.listOnboardings({
      status: status as string,
      employeeId: employeeId as string,
    });
    res.json({ success: true, count: onboardings.length, onboardings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/hr/onboardings/:onboardingId
router.patch('/onboardings/:onboardingId', async (req: Request, res: Response) => {
  try {
    const onboarding = await hrService.updateOnboarding(req.params.onboardingId, req.body);
    res.json({ success: true, onboarding });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/hr/onboardings/:onboardingId/tasks/:taskId/complete
router.post('/onboardings/:onboardingId/tasks/:taskId/complete', async (req: Request, res: Response) => {
  try {
    const onboarding = await hrService.completeOnboardingTask(req.params.onboardingId, req.params.taskId);
    res.json({ success: true, onboarding });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/hr/health
router.get('/health', (req: Request, res: Response) => {
  res.json({ success: true, module: 'hr', status: 'healthy', timestamp: new Date().toISOString() });
});

export default router;
