import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID || '');

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type ProjectStatus = 'planning' | 'active' | 'on-hold' | 'completed' | 'cancelled';
export type ProjectPriority = 'low' | 'medium' | 'high' | 'critical';
export type MilestoneStatus = 'pending' | 'in-progress' | 'completed' | 'overdue';
export type SprintStatus = 'planned' | 'active' | 'completed' | 'cancelled';
export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ResourceRole = 'project-manager' | 'developer' | 'designer' | 'qa' | 'stakeholder' | 'other';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type RiskStatus = 'identified' | 'analyzing' | 'mitigating' | 'resolved' | 'accepted';

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  startDate: string;
  endDate?: string;
  actualEndDate?: string;
  budget?: number;
  actualCost?: number;
  currency: string;
  progress: number; // 0-100
  ownerId: string;
  teamIds: string[];
  tags: string[];
  customFields?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  status: MilestoneStatus;
  dueDate: string;
  completedDate?: string;
  progress: number; // 0-100
  dependencies: string[]; // Milestone IDs
  deliverables: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal?: string;
  status: SprintStatus;
  startDate: string;
  endDate: string;
  capacity: number; // story points or hours
  velocity?: number; // actual completion rate
  taskIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  sprintId?: string;
  milestoneId?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string;
  estimatedHours?: number;
  actualHours?: number;
  storyPoints?: number;
  dueDate?: string;
  startDate?: string;
  completedDate?: string;
  dependencies: string[]; // Task IDs
  tags: string[];
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ResourceAllocation {
  id: string;
  projectId: string;
  userId: string;
  role: ResourceRole;
  allocationPercentage: number; // 0-100
  startDate: string;
  endDate?: string;
  hourlyRate?: number;
  totalHours?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description?: string;
  category: string;
  milestones: Omit<Milestone, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>[];
  tasks: Omit<ProjectTask, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>[];
  estimatedDuration: number; // days
  isPublic: boolean;
  createdBy: string;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  taskId?: string;
  userId: string;
  hours: number;
  date: string;
  description?: string;
  billable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Risk {
  id: string;
  projectId: string;
  title: string;
  description: string;
  level: RiskLevel;
  status: RiskStatus;
  probability: number; // 0-100
  impact: number; // 0-100
  mitigation?: string;
  owner?: string;
  identifiedDate: string;
  resolvedDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Dependency {
  id: string;
  projectId: string;
  fromTaskId: string;
  toTaskId: string;
  type: 'finish-to-start' | 'start-to-start' | 'finish-to-finish' | 'start-to-finish';
  lag: number; // days
  createdAt: string;
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

class ProjectsService {
  private base: Airtable.Base;

  constructor() {
    this.base = base;
  }

  // ==========================================================================
  // PROJECT CRUD
  // ==========================================================================

  async createProject(params: {
    name: string;
    description?: string;
    status?: ProjectStatus;
    priority?: ProjectPriority;
    startDate: string;
    endDate?: string;
    budget?: number;
    currency?: string;
    ownerId: string;
    teamIds?: string[];
    tags?: string[];
  }): Promise<Project> {
    const now = new Date().toISOString();

    const record = await this.base('Projects').create({
      name: params.name,
      description: params.description,
      status: params.status || 'planning',
      priority: params.priority || 'medium',
      startDate: params.startDate,
      endDate: params.endDate,
      budget: params.budget || 0,
      actualCost: 0,
      currency: params.currency || 'USD',
      progress: 0,
      ownerId: params.ownerId,
      teamIds: JSON.stringify(params.teamIds || []),
      tags: JSON.stringify(params.tags || []),
      createdAt: now,
      updatedAt: now,
    });

    return this.formatProjectRecord(record);
  }

  async getProject(projectId: string): Promise<Project | null> {
    try {
      const record = await this.base('Projects').find(projectId);
      return this.formatProjectRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listProjects(filters?: {
    status?: ProjectStatus;
    priority?: ProjectPriority;
    ownerId?: string;
    teamId?: string;
    tags?: string[];
    limit?: number;
  }): Promise<Project[]> {
    const formula = this.buildProjectFilterFormula(filters);
    const records = await this.base('Projects')
      .select({
        filterByFormula: formula,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatProjectRecord(r));
  }

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    const record = await this.base('Projects').update(projectId, {
      ...updates,
      teamIds: updates.teamIds ? JSON.stringify(updates.teamIds) : undefined,
      tags: updates.tags ? JSON.stringify(updates.tags) : undefined,
      updatedAt: new Date().toISOString(),
    });

    return this.formatProjectRecord(record);
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.base('Projects').destroy(projectId);
  }

  async updateProjectProgress(projectId: string): Promise<Project> {
    const tasks = await this.listProjectTasks(projectId);
    const completedTasks = tasks.filter(t => t.status === 'done').length;
    const progress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    return this.updateProject(projectId, { progress });
  }

  // ==========================================================================
  // MILESTONE CRUD
  // ==========================================================================

  async createMilestone(params: {
    projectId: string;
    name: string;
    description?: string;
    dueDate: string;
    dependencies?: string[];
    deliverables?: string[];
  }): Promise<Milestone> {
    const now = new Date().toISOString();

    const record = await this.base('Milestones').create({
      projectId: params.projectId,
      name: params.name,
      description: params.description,
      status: 'pending',
      dueDate: params.dueDate,
      progress: 0,
      dependencies: JSON.stringify(params.dependencies || []),
      deliverables: JSON.stringify(params.deliverables || []),
      createdAt: now,
      updatedAt: now,
    });

    return this.formatMilestoneRecord(record);
  }

  async listMilestones(projectId: string): Promise<Milestone[]> {
    const records = await this.base('Milestones')
      .select({
        filterByFormula: `{projectId} = '${projectId}'`,
        sort: [{ field: 'dueDate', direction: 'asc' }],
      })
      .all();

    return records.map(r => this.formatMilestoneRecord(r));
  }

  async updateMilestone(milestoneId: string, updates: Partial<Milestone>): Promise<Milestone> {
    const record = await this.base('Milestones').update(milestoneId, {
      ...updates,
      dependencies: updates.dependencies ? JSON.stringify(updates.dependencies) : undefined,
      deliverables: updates.deliverables ? JSON.stringify(updates.deliverables) : undefined,
      updatedAt: new Date().toISOString(),
    });

    return this.formatMilestoneRecord(record);
  }

  async completeMilestone(milestoneId: string): Promise<Milestone> {
    return this.updateMilestone(milestoneId, {
      status: 'completed',
      progress: 100,
      completedDate: new Date().toISOString(),
    });
  }

  // ==========================================================================
  // SPRINT CRUD
  // ==========================================================================

  async createSprint(params: {
    projectId: string;
    name: string;
    goal?: string;
    startDate: string;
    endDate: string;
    capacity: number;
  }): Promise<Sprint> {
    const now = new Date().toISOString();

    const record = await this.base('Sprints').create({
      projectId: params.projectId,
      name: params.name,
      goal: params.goal,
      status: 'planned',
      startDate: params.startDate,
      endDate: params.endDate,
      capacity: params.capacity,
      taskIds: JSON.stringify([]),
      createdAt: now,
      updatedAt: now,
    });

    return this.formatSprintRecord(record);
  }

  async listSprints(projectId: string, status?: SprintStatus): Promise<Sprint[]> {
    const formula = status
      ? `AND({projectId} = '${projectId}', {status} = '${status}')`
      : `{projectId} = '${projectId}'`;

    const records = await this.base('Sprints')
      .select({
        filterByFormula: formula,
        sort: [{ field: 'startDate', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatSprintRecord(r));
  }

  async updateSprint(sprintId: string, updates: Partial<Sprint>): Promise<Sprint> {
    const record = await this.base('Sprints').update(sprintId, {
      ...updates,
      taskIds: updates.taskIds ? JSON.stringify(updates.taskIds) : undefined,
      updatedAt: new Date().toISOString(),
    });

    return this.formatSprintRecord(record);
  }

  async startSprint(sprintId: string): Promise<Sprint> {
    return this.updateSprint(sprintId, { status: 'active' });
  }

  async completeSprint(sprintId: string): Promise<Sprint> {
    const sprint = await this.updateSprint(sprintId, { status: 'completed' });

    // Calculate velocity
    const tasks = await this.listProjectTasks(sprint.projectId, { sprintId });
    const completedPoints = tasks.filter(t => t.status === 'done').reduce((sum, t) => sum + (t.storyPoints || 0), 0);

    return this.updateSprint(sprintId, { velocity: completedPoints });
  }

  // ==========================================================================
  // PROJECT TASK CRUD
  // ==========================================================================

  async createProjectTask(params: {
    projectId: string;
    sprintId?: string;
    milestoneId?: string;
    title: string;
    description?: string;
    priority?: TaskPriority;
    assigneeId?: string;
    estimatedHours?: number;
    storyPoints?: number;
    dueDate?: string;
    dependencies?: string[];
    tags?: string[];
  }): Promise<ProjectTask> {
    const now = new Date().toISOString();

    const record = await this.base('ProjectTasks').create({
      projectId: params.projectId,
      sprintId: params.sprintId,
      milestoneId: params.milestoneId,
      title: params.title,
      description: params.description,
      status: 'todo',
      priority: params.priority || 'medium',
      assigneeId: params.assigneeId,
      estimatedHours: params.estimatedHours,
      storyPoints: params.storyPoints,
      dueDate: params.dueDate,
      dependencies: JSON.stringify(params.dependencies || []),
      tags: JSON.stringify(params.tags || []),
      attachments: JSON.stringify([]),
      createdAt: now,
      updatedAt: now,
    });

    return this.formatProjectTaskRecord(record);
  }

  async listProjectTasks(
    projectId: string,
    filters?: {
      sprintId?: string;
      milestoneId?: string;
      status?: TaskStatus;
      assigneeId?: string;
    }
  ): Promise<ProjectTask[]> {
    const formula = this.buildTaskFilterFormula(projectId, filters);
    const records = await this.base('ProjectTasks')
      .select({
        filterByFormula: formula,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatProjectTaskRecord(r));
  }

  async updateProjectTask(taskId: string, updates: Partial<ProjectTask>): Promise<ProjectTask> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };

    if (updates.dependencies) updateData.dependencies = JSON.stringify(updates.dependencies);
    if (updates.tags) updateData.tags = JSON.stringify(updates.tags);
    if (updates.attachments) updateData.attachments = JSON.stringify(updates.attachments);

    const record = await this.base('ProjectTasks').update(taskId, updateData);
    return this.formatProjectTaskRecord(record);
  }

  async deleteProjectTask(taskId: string): Promise<void> {
    await this.base('ProjectTasks').destroy(taskId);
  }

  // ==========================================================================
  // RESOURCE ALLOCATION
  // ==========================================================================

  async allocateResource(params: {
    projectId: string;
    userId: string;
    role: ResourceRole;
    allocationPercentage: number;
    startDate: string;
    endDate?: string;
    hourlyRate?: number;
  }): Promise<ResourceAllocation> {
    const now = new Date().toISOString();

    const record = await this.base('ResourceAllocations').create({
      projectId: params.projectId,
      userId: params.userId,
      role: params.role,
      allocationPercentage: params.allocationPercentage,
      startDate: params.startDate,
      endDate: params.endDate,
      hourlyRate: params.hourlyRate,
      totalHours: 0,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatResourceAllocationRecord(record);
  }

  async listResourceAllocations(projectId: string): Promise<ResourceAllocation[]> {
    const records = await this.base('ResourceAllocations')
      .select({
        filterByFormula: `{projectId} = '${projectId}'`,
      })
      .all();

    return records.map(r => this.formatResourceAllocationRecord(r));
  }

  async updateResourceAllocation(
    allocationId: string,
    updates: Partial<ResourceAllocation>
  ): Promise<ResourceAllocation> {
    const record = await this.base('ResourceAllocations').update(allocationId, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });

    return this.formatResourceAllocationRecord(record);
  }

  // ==========================================================================
  // PROJECT TEMPLATES
  // ==========================================================================

  async createTemplate(params: {
    name: string;
    description?: string;
    category: string;
    milestones: any[];
    tasks: any[];
    estimatedDuration: number;
    isPublic: boolean;
    createdBy: string;
  }): Promise<ProjectTemplate> {
    const now = new Date().toISOString();

    const record = await this.base('ProjectTemplates').create({
      name: params.name,
      description: params.description,
      category: params.category,
      milestones: JSON.stringify(params.milestones),
      tasks: JSON.stringify(params.tasks),
      estimatedDuration: params.estimatedDuration,
      isPublic: params.isPublic,
      createdBy: params.createdBy,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatTemplateRecord(record);
  }

  async listTemplates(category?: string, isPublic?: boolean): Promise<ProjectTemplate[]> {
    let formula = '';
    if (category && isPublic !== undefined) {
      formula = `AND({category} = '${category}', {isPublic} = ${isPublic ? 1 : 0})`;
    } else if (category) {
      formula = `{category} = '${category}'`;
    } else if (isPublic !== undefined) {
      formula = `{isPublic} = ${isPublic ? 1 : 0}`;
    }

    const records = await this.base('ProjectTemplates')
      .select({
        filterByFormula: formula || undefined,
        sort: [{ field: 'usageCount', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatTemplateRecord(r));
  }

  async applyTemplate(
    templateId: string,
    projectParams: {
      name: string;
      ownerId: string;
      startDate: string;
    }
  ): Promise<Project> {
    const template = await this.base('ProjectTemplates').find(templateId);
    const templateData = this.formatTemplateRecord(template);

    // Create project
    const project = await this.createProject({
      name: projectParams.name,
      ownerId: projectParams.ownerId,
      startDate: projectParams.startDate,
    });

    // Create milestones
    const milestoneMap = new Map<number, string>();
    for (let i = 0; i < templateData.milestones.length; i++) {
      const m = templateData.milestones[i];
      const milestone = await this.createMilestone({
        projectId: project.id,
        name: m.name,
        description: m.description,
        dueDate: this.addDays(projectParams.startDate, i * 14), // 2 weeks apart
      });
      milestoneMap.set(i, milestone.id);
    }

    // Create tasks
    for (const t of templateData.tasks) {
      await this.createProjectTask({
        projectId: project.id,
        title: t.title,
        description: t.description,
        priority: t.priority,
        estimatedHours: t.estimatedHours,
        storyPoints: t.storyPoints,
      });
    }

    // Increment usage count
    await this.base('ProjectTemplates').update(templateId, {
      usageCount: templateData.usageCount + 1,
    });

    return project;
  }

  // ==========================================================================
  // TIME TRACKING
  // ==========================================================================

  async logTime(params: {
    projectId: string;
    taskId?: string;
    userId: string;
    hours: number;
    date: string;
    description?: string;
    billable?: boolean;
  }): Promise<TimeEntry> {
    const now = new Date().toISOString();

    const record = await this.base('TimeEntries').create({
      projectId: params.projectId,
      taskId: params.taskId,
      userId: params.userId,
      hours: params.hours,
      date: params.date,
      description: params.description,
      billable: params.billable !== false,
      createdAt: now,
      updatedAt: now,
    });

    // Update task actual hours if taskId provided
    if (params.taskId) {
      const task = await this.base('ProjectTasks').find(params.taskId);
      const currentHours = (task.fields.actualHours as number) || 0;
      await this.base('ProjectTasks').update(params.taskId, {
        actualHours: currentHours + params.hours,
      });
    }

    return this.formatTimeEntryRecord(record);
  }

  async listTimeEntries(
    projectId: string,
    filters?: {
      taskId?: string;
      userId?: string;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<TimeEntry[]> {
    let formula = `{projectId} = '${projectId}'`;

    if (filters?.taskId) formula += ` AND({taskId} = '${filters.taskId}')`;
    if (filters?.userId) formula = `AND(${formula}, {userId} = '${filters.userId}')`;
    if (filters?.startDate) formula = `AND(${formula}, {date} >= '${filters.startDate}')`;
    if (filters?.endDate) formula = `AND(${formula}, {date} <= '${filters.endDate}')`;

    const records = await this.base('TimeEntries')
      .select({
        filterByFormula: formula,
        sort: [{ field: 'date', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatTimeEntryRecord(r));
  }

  // ==========================================================================
  // RISK MANAGEMENT
  // ==========================================================================

  async createRisk(params: {
    projectId: string;
    title: string;
    description: string;
    level: RiskLevel;
    probability: number;
    impact: number;
    mitigation?: string;
    owner?: string;
  }): Promise<Risk> {
    const now = new Date().toISOString();

    const record = await this.base('Risks').create({
      projectId: params.projectId,
      title: params.title,
      description: params.description,
      level: params.level,
      status: 'identified',
      probability: params.probability,
      impact: params.impact,
      mitigation: params.mitigation,
      owner: params.owner,
      identifiedDate: now,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatRiskRecord(record);
  }

  async listRisks(projectId: string, status?: RiskStatus): Promise<Risk[]> {
    const formula = status
      ? `AND({projectId} = '${projectId}', {status} = '${status}')`
      : `{projectId} = '${projectId}'`;

    const records = await this.base('Risks')
      .select({
        filterByFormula: formula,
        sort: [{ field: 'level', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatRiskRecord(r));
  }

  async updateRisk(riskId: string, updates: Partial<Risk>): Promise<Risk> {
    const record = await this.base('Risks').update(riskId, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });

    return this.formatRiskRecord(record);
  }

  // ==========================================================================
  // DEPENDENCIES
  // ==========================================================================

  async createDependency(params: {
    projectId: string;
    fromTaskId: string;
    toTaskId: string;
    type: 'finish-to-start' | 'start-to-start' | 'finish-to-finish' | 'start-to-finish';
    lag?: number;
  }): Promise<Dependency> {
    const record = await this.base('Dependencies').create({
      projectId: params.projectId,
      fromTaskId: params.fromTaskId,
      toTaskId: params.toTaskId,
      type: params.type,
      lag: params.lag || 0,
      createdAt: new Date().toISOString(),
    });

    return this.formatDependencyRecord(record);
  }

  async listDependencies(projectId: string): Promise<Dependency[]> {
    const records = await this.base('Dependencies')
      .select({
        filterByFormula: `{projectId} = '${projectId}'`,
      })
      .all();

    return records.map(r => this.formatDependencyRecord(r));
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  private formatProjectRecord(record: any): Project {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      status: record.fields.status,
      priority: record.fields.priority,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      actualEndDate: record.fields.actualEndDate,
      budget: record.fields.budget,
      actualCost: record.fields.actualCost,
      currency: record.fields.currency,
      progress: record.fields.progress,
      ownerId: record.fields.ownerId,
      teamIds: JSON.parse(record.fields.teamIds || '[]'),
      tags: JSON.parse(record.fields.tags || '[]'),
      customFields: record.fields.customFields ? JSON.parse(record.fields.customFields) : undefined,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatMilestoneRecord(record: any): Milestone {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      name: record.fields.name,
      description: record.fields.description,
      status: record.fields.status,
      dueDate: record.fields.dueDate,
      completedDate: record.fields.completedDate,
      progress: record.fields.progress,
      dependencies: JSON.parse(record.fields.dependencies || '[]'),
      deliverables: JSON.parse(record.fields.deliverables || '[]'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatSprintRecord(record: any): Sprint {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      name: record.fields.name,
      goal: record.fields.goal,
      status: record.fields.status,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      capacity: record.fields.capacity,
      velocity: record.fields.velocity,
      taskIds: JSON.parse(record.fields.taskIds || '[]'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatProjectTaskRecord(record: any): ProjectTask {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      sprintId: record.fields.sprintId,
      milestoneId: record.fields.milestoneId,
      title: record.fields.title,
      description: record.fields.description,
      status: record.fields.status,
      priority: record.fields.priority,
      assigneeId: record.fields.assigneeId,
      estimatedHours: record.fields.estimatedHours,
      actualHours: record.fields.actualHours,
      storyPoints: record.fields.storyPoints,
      dueDate: record.fields.dueDate,
      startDate: record.fields.startDate,
      completedDate: record.fields.completedDate,
      dependencies: JSON.parse(record.fields.dependencies || '[]'),
      tags: JSON.parse(record.fields.tags || '[]'),
      attachments: JSON.parse(record.fields.attachments || '[]'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatResourceAllocationRecord(record: any): ResourceAllocation {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      userId: record.fields.userId,
      role: record.fields.role,
      allocationPercentage: record.fields.allocationPercentage,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      hourlyRate: record.fields.hourlyRate,
      totalHours: record.fields.totalHours,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatTemplateRecord(record: any): ProjectTemplate {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      category: record.fields.category,
      milestones: JSON.parse(record.fields.milestones || '[]'),
      tasks: JSON.parse(record.fields.tasks || '[]'),
      estimatedDuration: record.fields.estimatedDuration,
      isPublic: record.fields.isPublic,
      createdBy: record.fields.createdBy,
      usageCount: record.fields.usageCount,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatTimeEntryRecord(record: any): TimeEntry {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      taskId: record.fields.taskId,
      userId: record.fields.userId,
      hours: record.fields.hours,
      date: record.fields.date,
      description: record.fields.description,
      billable: record.fields.billable,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatRiskRecord(record: any): Risk {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      title: record.fields.title,
      description: record.fields.description,
      level: record.fields.level,
      status: record.fields.status,
      probability: record.fields.probability,
      impact: record.fields.impact,
      mitigation: record.fields.mitigation,
      owner: record.fields.owner,
      identifiedDate: record.fields.identifiedDate,
      resolvedDate: record.fields.resolvedDate,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatDependencyRecord(record: any): Dependency {
    return {
      id: record.id,
      projectId: record.fields.projectId,
      fromTaskId: record.fields.fromTaskId,
      toTaskId: record.fields.toTaskId,
      type: record.fields.type,
      lag: record.fields.lag,
      createdAt: record.fields.createdAt,
    };
  }

  private buildProjectFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.priority) conditions.push(`{priority} = '${filters.priority}'`);
    if (filters.ownerId) conditions.push(`{ownerId} = '${filters.ownerId}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildTaskFilterFormula(projectId: string, filters?: any): string {
    const conditions: string[] = [`{projectId} = '${projectId}'`];

    if (filters?.sprintId) conditions.push(`{sprintId} = '${filters.sprintId}'`);
    if (filters?.milestoneId) conditions.push(`{milestoneId} = '${filters.milestoneId}'`);
    if (filters?.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters?.assigneeId) conditions.push(`{assigneeId} = '${filters.assigneeId}'`);

    return `AND(${conditions.join(', ')})`;
  }

  private addDays(dateString: string, days: number): string {
    const date = new Date(dateString);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }
}

export const projectsService = new ProjectsService();
export default projectsService;
