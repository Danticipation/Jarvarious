import Airtable from 'airtable';

// Initialize Airtable
const apiKey = process.env.AIRTABLE_API_KEY || '';
const baseId = process.env.AIRTABLE_BASE_ID || '';
const base = new Airtable({ apiKey }).base(baseId);

// Types
export type EmployeeStatus = 'active' | 'on-leave' | 'terminated' | 'retired';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'intern' | 'temporary';
export type LeaveType = 'vacation' | 'sick' | 'personal' | 'maternity' | 'paternity' | 'bereavement' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half-day' | 'work-from-home';
export type ReviewCycle = 'quarterly' | 'semi-annual' | 'annual';
export type ReviewStatus = 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
export type TrainingStatus = 'scheduled' | 'in-progress' | 'completed' | 'cancelled';

export interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  hireDate: string;
  status: EmployeeStatus;
  employmentType: EmploymentType;
  department: string;
  position: string;
  managerId?: string;
  salary: number;
  currency: string;
  workLocation: string;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };
  address?: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  skills: string[];
  certifications: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  status: LeaveStatus;
  reason?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  hoursWorked?: number;
  notes?: string;
  location?: string;
  createdAt: string;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  reviewerId: string;
  reviewCycle: ReviewCycle;
  reviewPeriod: {
    startDate: string;
    endDate: string;
  };
  status: ReviewStatus;
  scheduledDate?: string;
  completedDate?: string;
  overallRating?: number; // 1-5
  competencies: {
    name: string;
    rating: number;
    comments?: string;
  }[];
  goals: {
    description: string;
    achieved: boolean;
    comments?: string;
  }[];
  strengths: string[];
  areasForImprovement: string[];
  feedback: string;
  employeeComments?: string;
  actionItems: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Training {
  id: string;
  title: string;
  description: string;
  trainer?: string;
  startDate: string;
  endDate: string;
  status: TrainingStatus;
  location?: string;
  isOnline: boolean;
  maxParticipants?: number;
  enrolledEmployees: string[];
  completedEmployees: string[];
  materials: string[];
  cost?: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payroll {
  id: string;
  employeeId: string;
  periodStart: string;
  periodEnd: string;
  baseSalary: number;
  bonuses: number;
  deductions: number;
  taxes: number;
  netPay: number;
  currency: string;
  paymentDate?: string;
  paymentMethod?: string;
  status: 'pending' | 'processed' | 'paid';
  breakdown: {
    component: string;
    amount: number;
    type: 'earning' | 'deduction';
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface Benefit {
  id: string;
  name: string;
  description: string;
  type: 'health' | 'dental' | 'vision' | 'retirement' | 'life-insurance' | 'disability' | 'other';
  provider?: string;
  monthlyCost: number;
  employeeContribution: number;
  employerContribution: number;
  currency: string;
  isActive: boolean;
  eligibleEmployees: string[];
  enrolledEmployees: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Onboarding {
  id: string;
  employeeId: string;
  startDate: string;
  buddyId?: string;
  tasks: {
    id: string;
    title: string;
    description: string;
    assignedTo?: string;
    dueDate?: string;
    completed: boolean;
    completedAt?: string;
  }[];
  documentsRequired: {
    name: string;
    uploaded: boolean;
    uploadedAt?: string;
  }[];
  equipmentProvided: {
    item: string;
    serialNumber?: string;
    assignedDate: string;
  }[];
  trainingCompleted: string[];
  status: 'in-progress' | 'completed';
  completedDate?: string;
  createdAt: string;
  updatedAt: string;
}

class HRService {
  private base = base;

  // Employee Management
  async createEmployee(params: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    hireDate: string;
    employmentType: EmploymentType;
    department: string;
    position: string;
    managerId?: string;
    salary: number;
    currency?: string;
    workLocation: string;
    emergencyContact?: Employee['emergencyContact'];
    address?: Employee['address'];
    skills?: string[];
    certifications?: string[];
  }): Promise<Employee> {
    const employeeId = this.generateEmployeeId();
    const now = new Date().toISOString();

    const record = await this.base('Employees').create({
      employeeId,
      firstName: params.firstName,
      lastName: params.lastName,
      email: params.email,
      phone: params.phone,
      dateOfBirth: params.dateOfBirth,
      hireDate: params.hireDate,
      status: 'active',
      employmentType: params.employmentType,
      department: params.department,
      position: params.position,
      managerId: params.managerId,
      salary: params.salary,
      currency: params.currency || 'USD',
      workLocation: params.workLocation,
      emergencyContact: params.emergencyContact,
      address: params.address,
      skills: params.skills || [],
      certifications: params.certifications || [],
      createdAt: now,
      updatedAt: now,
    });

    return this.formatEmployeeRecord(record);
  }

  async getEmployee(employeeId: string): Promise<Employee | null> {
    try {
      const record = await this.base('Employees').find(employeeId);
      return this.formatEmployeeRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listEmployees(filters: {
    status?: EmployeeStatus;
    department?: string;
    position?: string;
    managerId?: string;
    employmentType?: EmploymentType;
    limit?: number;
  }): Promise<Employee[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.department) conditions.push(`{department} = '${filters.department}'`);
    if (filters.position) conditions.push(`{position} = '${filters.position}'`);
    if (filters.managerId) conditions.push(`{managerId} = '${filters.managerId}'`);
    if (filters.employmentType) conditions.push(`{employmentType} = '${filters.employmentType}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Employees')
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters.limit || 100,
        sort: [{ field: 'hireDate', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatEmployeeRecord(record));
  }

  async updateEmployee(employeeId: string, updates: Partial<Employee>): Promise<Employee> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const record = await this.base('Employees').update(employeeId, updateData);
    return this.formatEmployeeRecord(record);
  }

  async deleteEmployee(employeeId: string): Promise<void> {
    await this.base('Employees').destroy(employeeId);
  }

  // Leave Management
  async createLeaveRequest(params: {
    employeeId: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason?: string;
  }): Promise<LeaveRequest> {
    const now = new Date().toISOString();
    const totalDays = this.calculateDaysBetween(params.startDate, params.endDate);

    const record = await this.base('LeaveRequests').create({
      employeeId: params.employeeId,
      leaveType: params.leaveType,
      startDate: params.startDate,
      endDate: params.endDate,
      totalDays,
      status: 'pending',
      reason: params.reason,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatLeaveRequestRecord(record);
  }

  async listLeaveRequests(filters: {
    employeeId?: string;
    status?: LeaveStatus;
    leaveType?: LeaveType;
    startDate?: string;
    endDate?: string;
  }): Promise<LeaveRequest[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.employeeId) conditions.push(`{employeeId} = '${filters.employeeId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.leaveType) conditions.push(`{leaveType} = '${filters.leaveType}'`);
    if (filters.startDate) conditions.push(`IS_AFTER({startDate}, '${filters.startDate}')`);
    if (filters.endDate) conditions.push(`IS_BEFORE({endDate}, '${filters.endDate}')`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('LeaveRequests')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatLeaveRequestRecord(record));
  }

  async approveLeaveRequest(requestId: string, approvedBy: string): Promise<LeaveRequest> {
    const now = new Date().toISOString();

    const record = await this.base('LeaveRequests').update(requestId, {
      status: 'approved',
      approvedBy,
      approvedAt: now,
      updatedAt: now,
    });

    return this.formatLeaveRequestRecord(record);
  }

  async rejectLeaveRequest(requestId: string, rejectionReason: string): Promise<LeaveRequest> {
    const record = await this.base('LeaveRequests').update(requestId, {
      status: 'rejected',
      rejectionReason,
      updatedAt: new Date().toISOString(),
    });

    return this.formatLeaveRequestRecord(record);
  }

  // Attendance Management
  async recordAttendance(params: {
    employeeId: string;
    date: string;
    status: AttendanceStatus;
    checkInTime?: string;
    checkOutTime?: string;
    notes?: string;
    location?: string;
  }): Promise<Attendance> {
    const now = new Date().toISOString();
    const hoursWorked =
      params.checkInTime && params.checkOutTime
        ? this.calculateHoursBetween(params.checkInTime, params.checkOutTime)
        : undefined;

    const record = await this.base('Attendance').create({
      employeeId: params.employeeId,
      date: params.date,
      status: params.status,
      checkInTime: params.checkInTime,
      checkOutTime: params.checkOutTime,
      hoursWorked,
      notes: params.notes,
      location: params.location,
      createdAt: now,
    });

    return this.formatAttendanceRecord(record);
  }

  async listAttendance(filters: {
    employeeId?: string;
    startDate?: string;
    endDate?: string;
    status?: AttendanceStatus;
  }): Promise<Attendance[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.employeeId) conditions.push(`{employeeId} = '${filters.employeeId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.startDate) conditions.push(`IS_AFTER({date}, '${filters.startDate}')`);
    if (filters.endDate) conditions.push(`IS_BEFORE({date}, '${filters.endDate}')`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Attendance')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'date', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatAttendanceRecord(record));
  }

  // Performance Reviews
  async createPerformanceReview(params: {
    employeeId: string;
    reviewerId: string;
    reviewCycle: ReviewCycle;
    reviewPeriod: { startDate: string; endDate: string };
    scheduledDate?: string;
  }): Promise<PerformanceReview> {
    const now = new Date().toISOString();

    const record = await this.base('PerformanceReviews').create({
      employeeId: params.employeeId,
      reviewerId: params.reviewerId,
      reviewCycle: params.reviewCycle,
      reviewPeriod: params.reviewPeriod,
      status: 'scheduled',
      scheduledDate: params.scheduledDate,
      competencies: [],
      goals: [],
      strengths: [],
      areasForImprovement: [],
      feedback: '',
      actionItems: [],
      createdAt: now,
      updatedAt: now,
    });

    return this.formatPerformanceReviewRecord(record);
  }

  async updatePerformanceReview(reviewId: string, updates: Partial<PerformanceReview>): Promise<PerformanceReview> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const record = await this.base('PerformanceReviews').update(reviewId, updateData);
    return this.formatPerformanceReviewRecord(record);
  }

  async completePerformanceReview(
    reviewId: string,
    data: {
      overallRating: number;
      competencies: PerformanceReview['competencies'];
      goals: PerformanceReview['goals'];
      strengths: string[];
      areasForImprovement: string[];
      feedback: string;
      actionItems: string[];
    }
  ): Promise<PerformanceReview> {
    const now = new Date().toISOString();

    const record = await this.base('PerformanceReviews').update(reviewId, {
      status: 'completed',
      completedDate: now,
      overallRating: data.overallRating,
      competencies: data.competencies,
      goals: data.goals,
      strengths: data.strengths,
      areasForImprovement: data.areasForImprovement,
      feedback: data.feedback,
      actionItems: data.actionItems,
      updatedAt: now,
    });

    return this.formatPerformanceReviewRecord(record);
  }

  async listPerformanceReviews(filters: {
    employeeId?: string;
    reviewerId?: string;
    status?: ReviewStatus;
    reviewCycle?: ReviewCycle;
  }): Promise<PerformanceReview[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.employeeId) conditions.push(`{employeeId} = '${filters.employeeId}'`);
    if (filters.reviewerId) conditions.push(`{reviewerId} = '${filters.reviewerId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.reviewCycle) conditions.push(`{reviewCycle} = '${filters.reviewCycle}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('PerformanceReviews')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatPerformanceReviewRecord(record));
  }

  // Training Management
  async createTraining(params: {
    title: string;
    description: string;
    trainer?: string;
    startDate: string;
    endDate: string;
    location?: string;
    isOnline: boolean;
    maxParticipants?: number;
    materials?: string[];
    cost?: number;
    currency?: string;
  }): Promise<Training> {
    const now = new Date().toISOString();

    const record = await this.base('Trainings').create({
      title: params.title,
      description: params.description,
      trainer: params.trainer,
      startDate: params.startDate,
      endDate: params.endDate,
      status: 'scheduled',
      location: params.location,
      isOnline: params.isOnline,
      maxParticipants: params.maxParticipants,
      enrolledEmployees: [],
      completedEmployees: [],
      materials: params.materials || [],
      cost: params.cost,
      currency: params.currency || 'USD',
      createdAt: now,
      updatedAt: now,
    });

    return this.formatTrainingRecord(record);
  }

  async enrollInTraining(trainingId: string, employeeId: string): Promise<Training> {
    const training = await this.getTraining(trainingId);
    if (!training) throw new Error('Training not found');

    if (training.maxParticipants && training.enrolledEmployees.length >= training.maxParticipants) {
      throw new Error('Training is full');
    }

    if (training.enrolledEmployees.includes(employeeId)) {
      throw new Error('Employee already enrolled');
    }

    const record = await this.base('Trainings').update(trainingId, {
      enrolledEmployees: [...training.enrolledEmployees, employeeId],
      updatedAt: new Date().toISOString(),
    });

    return this.formatTrainingRecord(record);
  }

  async completeTraining(trainingId: string, employeeId: string): Promise<Training> {
    const training = await this.getTraining(trainingId);
    if (!training) throw new Error('Training not found');

    if (!training.enrolledEmployees.includes(employeeId)) {
      throw new Error('Employee not enrolled in this training');
    }

    if (training.completedEmployees.includes(employeeId)) {
      throw new Error('Employee already completed this training');
    }

    const record = await this.base('Trainings').update(trainingId, {
      completedEmployees: [...training.completedEmployees, employeeId],
      updatedAt: new Date().toISOString(),
    });

    return this.formatTrainingRecord(record);
  }

  async listTrainings(filters: {
    status?: TrainingStatus;
    isOnline?: boolean;
    startDate?: string;
    endDate?: string;
  }): Promise<Training[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.isOnline !== undefined) {
      conditions.push(`{isOnline} = ${filters.isOnline ? 'TRUE()' : 'FALSE()'}`);
    }
    if (filters.startDate) conditions.push(`IS_AFTER({startDate}, '${filters.startDate}')`);
    if (filters.endDate) conditions.push(`IS_BEFORE({endDate}, '${filters.endDate}')`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Trainings')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'startDate', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatTrainingRecord(record));
  }

  private async getTraining(trainingId: string): Promise<Training | null> {
    try {
      const record = await this.base('Trainings').find(trainingId);
      return this.formatTrainingRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  // Payroll Management
  async createPayroll(params: {
    employeeId: string;
    periodStart: string;
    periodEnd: string;
    baseSalary: number;
    bonuses?: number;
    deductions?: number;
    taxes?: number;
    currency?: string;
    breakdown?: Payroll['breakdown'];
  }): Promise<Payroll> {
    const now = new Date().toISOString();
    const bonuses = params.bonuses || 0;
    const deductions = params.deductions || 0;
    const taxes = params.taxes || 0;
    const netPay = params.baseSalary + bonuses - deductions - taxes;

    const record = await this.base('Payrolls').create({
      employeeId: params.employeeId,
      periodStart: params.periodStart,
      periodEnd: params.periodEnd,
      baseSalary: params.baseSalary,
      bonuses,
      deductions,
      taxes,
      netPay,
      currency: params.currency || 'USD',
      status: 'pending',
      breakdown: params.breakdown || [],
      createdAt: now,
      updatedAt: now,
    });

    return this.formatPayrollRecord(record);
  }

  async processPayroll(payrollId: string, paymentDate: string, paymentMethod: string): Promise<Payroll> {
    const record = await this.base('Payrolls').update(payrollId, {
      status: 'processed',
      paymentDate,
      paymentMethod,
      updatedAt: new Date().toISOString(),
    });

    return this.formatPayrollRecord(record);
  }

  async listPayrolls(filters: {
    employeeId?: string;
    status?: string;
    periodStart?: string;
    periodEnd?: string;
  }): Promise<Payroll[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.employeeId) conditions.push(`{employeeId} = '${filters.employeeId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.periodStart) conditions.push(`IS_AFTER({periodStart}, '${filters.periodStart}')`);
    if (filters.periodEnd) conditions.push(`IS_BEFORE({periodEnd}, '${filters.periodEnd}')`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Payrolls')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'periodStart', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatPayrollRecord(record));
  }

  // Benefits Management
  async createBenefit(params: {
    name: string;
    description: string;
    type: Benefit['type'];
    provider?: string;
    monthlyCost: number;
    employeeContribution: number;
    employerContribution: number;
    currency?: string;
  }): Promise<Benefit> {
    const now = new Date().toISOString();

    const record = await this.base('Benefits').create({
      name: params.name,
      description: params.description,
      type: params.type,
      provider: params.provider,
      monthlyCost: params.monthlyCost,
      employeeContribution: params.employeeContribution,
      employerContribution: params.employerContribution,
      currency: params.currency || 'USD',
      isActive: true,
      eligibleEmployees: [],
      enrolledEmployees: [],
      createdAt: now,
      updatedAt: now,
    });

    return this.formatBenefitRecord(record);
  }

  async enrollInBenefit(benefitId: string, employeeId: string): Promise<Benefit> {
    const benefit = await this.getBenefit(benefitId);
    if (!benefit) throw new Error('Benefit not found');

    if (benefit.enrolledEmployees.includes(employeeId)) {
      throw new Error('Employee already enrolled in this benefit');
    }

    const record = await this.base('Benefits').update(benefitId, {
      enrolledEmployees: [...benefit.enrolledEmployees, employeeId],
      updatedAt: new Date().toISOString(),
    });

    return this.formatBenefitRecord(record);
  }

  async listBenefits(filters: { isActive?: boolean; type?: Benefit['type'] }): Promise<Benefit[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.isActive !== undefined) {
      conditions.push(`{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`);
    }
    if (filters.type) conditions.push(`{type} = '${filters.type}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Benefits')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatBenefitRecord(record));
  }

  private async getBenefit(benefitId: string): Promise<Benefit | null> {
    try {
      const record = await this.base('Benefits').find(benefitId);
      return this.formatBenefitRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  // Onboarding Management
  async createOnboarding(params: {
    employeeId: string;
    startDate: string;
    buddyId?: string;
    tasks: Onboarding['tasks'];
    documentsRequired: Onboarding['documentsRequired'];
    equipmentProvided: Onboarding['equipmentProvided'];
  }): Promise<Onboarding> {
    const now = new Date().toISOString();

    const record = await this.base('Onboardings').create({
      employeeId: params.employeeId,
      startDate: params.startDate,
      buddyId: params.buddyId,
      tasks: params.tasks,
      documentsRequired: params.documentsRequired,
      equipmentProvided: params.equipmentProvided,
      trainingCompleted: [],
      status: 'in-progress',
      createdAt: now,
      updatedAt: now,
    });

    return this.formatOnboardingRecord(record);
  }

  async updateOnboarding(onboardingId: string, updates: Partial<Onboarding>): Promise<Onboarding> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const record = await this.base('Onboardings').update(onboardingId, updateData);
    return this.formatOnboardingRecord(record);
  }

  async completeOnboardingTask(onboardingId: string, taskId: string): Promise<Onboarding> {
    const onboarding = await this.getOnboarding(onboardingId);
    if (!onboarding) throw new Error('Onboarding not found');

    const tasks = onboarding.tasks.map(task =>
      task.id === taskId ? { ...task, completed: true, completedAt: new Date().toISOString() } : task
    );

    const allTasksCompleted = tasks.every(task => task.completed);
    const allDocsUploaded = onboarding.documentsRequired.every(doc => doc.uploaded);

    const status = allTasksCompleted && allDocsUploaded ? 'completed' : 'in-progress';
    const completedDate = status === 'completed' ? new Date().toISOString() : undefined;

    const record = await this.base('Onboardings').update(onboardingId, {
      tasks,
      status,
      completedDate,
      updatedAt: new Date().toISOString(),
    });

    return this.formatOnboardingRecord(record);
  }

  async listOnboardings(filters: { status?: string; employeeId?: string }): Promise<Onboarding[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.employeeId) conditions.push(`{employeeId} = '${filters.employeeId}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Onboardings')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'startDate', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatOnboardingRecord(record));
  }

  private async getOnboarding(onboardingId: string): Promise<Onboarding | null> {
    try {
      const record = await this.base('Onboardings').find(onboardingId);
      return this.formatOnboardingRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  // Helper methods
  private generateEmployeeId(): string {
    const prefix = 'EMP';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }

  private calculateDaysBetween(startDate: string, endDate: string): number {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
  }

  private calculateHoursBetween(checkIn: string, checkOut: string): number {
    const start = new Date(checkIn).getTime();
    const end = new Date(checkOut).getTime();
    return (end - start) / (1000 * 60 * 60);
  }

  // Format methods
  private formatEmployeeRecord(record: any): Employee {
    return {
      id: record.id,
      employeeId: record.fields.employeeId,
      firstName: record.fields.firstName,
      lastName: record.fields.lastName,
      email: record.fields.email,
      phone: record.fields.phone,
      dateOfBirth: record.fields.dateOfBirth,
      hireDate: record.fields.hireDate,
      status: record.fields.status,
      employmentType: record.fields.employmentType,
      department: record.fields.department,
      position: record.fields.position,
      managerId: record.fields.managerId,
      salary: record.fields.salary,
      currency: record.fields.currency || 'USD',
      workLocation: record.fields.workLocation,
      emergencyContact: record.fields.emergencyContact,
      address: record.fields.address,
      skills: record.fields.skills || [],
      certifications: record.fields.certifications || [],
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatLeaveRequestRecord(record: any): LeaveRequest {
    return {
      id: record.id,
      employeeId: record.fields.employeeId,
      leaveType: record.fields.leaveType,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      totalDays: record.fields.totalDays,
      status: record.fields.status,
      reason: record.fields.reason,
      approvedBy: record.fields.approvedBy,
      approvedAt: record.fields.approvedAt,
      rejectionReason: record.fields.rejectionReason,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatAttendanceRecord(record: any): Attendance {
    return {
      id: record.id,
      employeeId: record.fields.employeeId,
      date: record.fields.date,
      status: record.fields.status,
      checkInTime: record.fields.checkInTime,
      checkOutTime: record.fields.checkOutTime,
      hoursWorked: record.fields.hoursWorked,
      notes: record.fields.notes,
      location: record.fields.location,
      createdAt: record.fields.createdAt,
    };
  }

  private formatPerformanceReviewRecord(record: any): PerformanceReview {
    return {
      id: record.id,
      employeeId: record.fields.employeeId,
      reviewerId: record.fields.reviewerId,
      reviewCycle: record.fields.reviewCycle,
      reviewPeriod: record.fields.reviewPeriod,
      status: record.fields.status,
      scheduledDate: record.fields.scheduledDate,
      completedDate: record.fields.completedDate,
      overallRating: record.fields.overallRating,
      competencies: record.fields.competencies || [],
      goals: record.fields.goals || [],
      strengths: record.fields.strengths || [],
      areasForImprovement: record.fields.areasForImprovement || [],
      feedback: record.fields.feedback || '',
      employeeComments: record.fields.employeeComments,
      actionItems: record.fields.actionItems || [],
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatTrainingRecord(record: any): Training {
    return {
      id: record.id,
      title: record.fields.title,
      description: record.fields.description,
      trainer: record.fields.trainer,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      status: record.fields.status,
      location: record.fields.location,
      isOnline: record.fields.isOnline || false,
      maxParticipants: record.fields.maxParticipants,
      enrolledEmployees: record.fields.enrolledEmployees || [],
      completedEmployees: record.fields.completedEmployees || [],
      materials: record.fields.materials || [],
      cost: record.fields.cost,
      currency: record.fields.currency || 'USD',
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatPayrollRecord(record: any): Payroll {
    return {
      id: record.id,
      employeeId: record.fields.employeeId,
      periodStart: record.fields.periodStart,
      periodEnd: record.fields.periodEnd,
      baseSalary: record.fields.baseSalary,
      bonuses: record.fields.bonuses || 0,
      deductions: record.fields.deductions || 0,
      taxes: record.fields.taxes || 0,
      netPay: record.fields.netPay,
      currency: record.fields.currency || 'USD',
      paymentDate: record.fields.paymentDate,
      paymentMethod: record.fields.paymentMethod,
      status: record.fields.status,
      breakdown: record.fields.breakdown || [],
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatBenefitRecord(record: any): Benefit {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      type: record.fields.type,
      provider: record.fields.provider,
      monthlyCost: record.fields.monthlyCost,
      employeeContribution: record.fields.employeeContribution,
      employerContribution: record.fields.employerContribution,
      currency: record.fields.currency || 'USD',
      isActive: record.fields.isActive || false,
      eligibleEmployees: record.fields.eligibleEmployees || [],
      enrolledEmployees: record.fields.enrolledEmployees || [],
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatOnboardingRecord(record: any): Onboarding {
    return {
      id: record.id,
      employeeId: record.fields.employeeId,
      startDate: record.fields.startDate,
      buddyId: record.fields.buddyId,
      tasks: record.fields.tasks || [],
      documentsRequired: record.fields.documentsRequired || [],
      equipmentProvided: record.fields.equipmentProvided || [],
      trainingCompleted: record.fields.trainingCompleted || [],
      status: record.fields.status,
      completedDate: record.fields.completedDate,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }
}

export const hrService = new HRService();
