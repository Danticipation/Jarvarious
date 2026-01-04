/**
 * LegalFlow Task Service - PostgreSQL/Drizzle Implementation
 * Full task management + AI-enhanced features
 *
 * Enterprise features:
 * - Create/assign/complete tasks
 * - Subtasks and dependencies
 * - Kanban board support
 * - AI task generation from matter status
 * - AI priority suggestions
 * - Time estimation
 * - Task templates
 * - Integration with calendar deadlines
 */

import { db } from '../../db';
import { eq, and, or, desc, asc, sql, isNull } from 'drizzle-orm';
import {
  legalTasks,
  legalMatters,
  legalClients,
  legalCalendarEvents,
  type InsertLegalTask,
  type LegalTask,
} from '../../db/schema/legal';
import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// TYPES
// ============================================================================

export interface CreateTaskRequest extends Omit<InsertLegalTask, 'id' | 'createdAt' | 'updatedAt'> {
  autoEstimateTime?: boolean;
  autoSetPriority?: boolean;
  createCalendarEvent?: boolean;
}

export interface UpdateTaskRequest extends Partial<Omit<InsertLegalTask, 'id' | 'createdAt' | 'updatedAt'>> {}

export interface TaskSearchParams {
  matterId?: string;
  clientId?: string;
  assignedTo?: string;
  status?: string;
  priority?: string;
  parentTaskId?: string;
  includeCompleted?: boolean;
  limit?: number;
  offset?: number;
  sortBy?: 'created' | 'due' | 'priority' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface TaskDependency {
  taskId: string;
  dependsOnTaskId: string;
  dependencyType: 'finish_to_start' | 'start_to_start' | 'finish_to_finish' | 'start_to_finish';
}

export interface KanbanBoard {
  columns: Array<{
    status: string;
    title: string;
    tasks: LegalTask[];
    count: number;
  }>;
  totalTasks: number;
}

export interface TaskTemplate {
  id: string;
  name: string;
  description: string;
  tasks: Array<{
    title: string;
    description: string;
    priority: string;
    estimatedMinutes: number;
    daysFromStart: number;
    dependencies?: number[]; // Indices of dependent tasks
  }>;
}

export interface AITaskSuggestion {
  title: string;
  description: string;
  priority: 'low' | 'normal' | 'high';
  suggestedDueDate: Date;
  estimatedMinutes: number;
  confidence: number;
  reasoning: string;
}

export interface TaskStats {
  totalTasks: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  completionRate: number;
  averageCompletionTime: number; // In days
  overdueTasks: number;
}

// ============================================================================
// CREATE TASKS
// ============================================================================

/**
 * Create a task
 */
export async function createTask(request: CreateTaskRequest): Promise<LegalTask> {
  if (!db) throw new Error('Database not initialized');

  // Validate matter if provided
  if (request.matterId) {
    const [matter] = await db
      .select()
      .from(legalMatters)
      .where(eq(legalMatters.id, request.matterId))
      .limit(1);

    if (!matter) {
      throw new Error(`Matter ${request.matterId} not found`);
    }
  }

  // Validate client if provided
  if (request.clientId) {
    const [client] = await db
      .select()
      .from(legalClients)
      .where(eq(legalClients.id, request.clientId))
      .limit(1);

    if (!client) {
      throw new Error(`Client ${request.clientId} not found`);
    }
  }

  // Auto-estimate time if requested
  let estimatedMinutes = request.estimatedMinutes;
  if (request.autoEstimateTime && !estimatedMinutes) {
    estimatedMinutes = await estimateTaskTime(request.title, request.description || '');
  }

  // Auto-set priority if requested
  let priority = request.priority;
  if (request.autoSetPriority && !priority) {
    priority = await suggestTaskPriority(request.title, request.description || '', request.dueDate);
  }

  // Create task
  const [task] = await db
    .insert(legalTasks)
    .values({
      ...request,
      id: uuidv4(),
      status: request.status || 'pending',
      priority: priority || request.priority || 'normal',
      estimatedMinutes,
      aiGenerated: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  console.log(`✅ Created task: ${task.title} (${task.id})`);

  // Create calendar event if requested and has due date
  if (request.createCalendarEvent && task.dueDate) {
    await createCalendarEventFromTask(task);
  }

  return task;
}

/**
 * Create multiple tasks from template
 */
export async function createTasksFromTemplate(
  templateId: string,
  matterId: string,
  startDate?: Date
): Promise<LegalTask[]> {
  if (!db) throw new Error('Database not initialized');

  // TODO: Fetch template from database
  // For now, use a mock template
  const template = getMockTemplate(templateId);

  if (!template) {
    throw new Error(`Template ${templateId} not found`);
  }

  const tasks: LegalTask[] = [];
  const taskIdMap = new Map<number, string>(); // Map template index to created task ID
  const baseDate = startDate || new Date();

  // Create tasks
  for (let i = 0; i < template.tasks.length; i++) {
    const templateTask = template.tasks[i];

    const dueDate = new Date(baseDate);
    dueDate.setDate(dueDate.getDate() + templateTask.daysFromStart);

    const task = await createTask({
      matterId,
      title: templateTask.title,
      description: templateTask.description,
      priority: templateTask.priority,
      estimatedMinutes: templateTask.estimatedMinutes,
      dueDate,
      status: 'pending',
    });

    tasks.push(task);
    taskIdMap.set(i, task.id);
  }

  // Set up dependencies
  for (let i = 0; i < template.tasks.length; i++) {
    const templateTask = template.tasks[i];
    if (templateTask.dependencies && templateTask.dependencies.length > 0) {
      const taskId = taskIdMap.get(i)!;
      const dependencies = templateTask.dependencies.map(depIndex => taskIdMap.get(depIndex)!);

      await updateTask(taskId, {
        aiDependencies: dependencies as any,
      });
    }
  }

  console.log(`✅ Created ${tasks.length} tasks from template`);

  return tasks;
}

/**
 * Mock template getter (TODO: Implement database storage)
 */
function getMockTemplate(templateId: string): TaskTemplate | null {
  const templates: Record<string, TaskTemplate> = {
    'litigation_standard': {
      id: 'litigation_standard',
      name: 'Standard Litigation Workflow',
      description: 'Standard tasks for litigation matters',
      tasks: [
        {
          title: 'Initial client consultation',
          description: 'Meet with client to discuss case details',
          priority: 'high',
          estimatedMinutes: 120,
          daysFromStart: 0,
        },
        {
          title: 'File complaint',
          description: 'Draft and file complaint with court',
          priority: 'high',
          estimatedMinutes: 240,
          daysFromStart: 7,
          dependencies: [0],
        },
        {
          title: 'Serve defendant',
          description: 'Arrange service of process',
          priority: 'high',
          estimatedMinutes: 60,
          daysFromStart: 10,
          dependencies: [1],
        },
        {
          title: 'Begin discovery',
          description: 'Prepare and send initial discovery requests',
          priority: 'normal',
          estimatedMinutes: 180,
          daysFromStart: 30,
          dependencies: [2],
        },
      ],
    },
  };

  return templates[templateId] || null;
}

/**
 * Create subtask
 */
export async function createSubtask(parentTaskId: string, request: CreateTaskRequest): Promise<LegalTask> {
  if (!db) throw new Error('Database not initialized');

  // Validate parent task exists
  const parentTask = await getTaskById(parentTaskId);
  if (!parentTask) {
    throw new Error(`Parent task ${parentTaskId} not found`);
  }

  // Create subtask with parent reference
  return await createTask({
    ...request,
    parentTaskId,
    matterId: request.matterId || parentTask.matterId || undefined,
    clientId: request.clientId || parentTask.clientId || undefined,
  });
}

// ============================================================================
// READ & SEARCH
// ============================================================================

/**
 * Get task by ID
 */
export async function getTaskById(taskId: string): Promise<LegalTask | null> {
  if (!db) throw new Error('Database not initialized');

  const [task] = await db
    .select()
    .from(legalTasks)
    .where(eq(legalTasks.id, taskId))
    .limit(1);

  return task || null;
}

/**
 * Search tasks with advanced filtering
 */
export async function searchTasks(params: TaskSearchParams = {}): Promise<{
  tasks: LegalTask[];
  total: number;
  hasMore: boolean;
}> {
  if (!db) throw new Error('Database not initialized');

  const {
    matterId,
    clientId,
    assignedTo,
    status,
    priority,
    parentTaskId,
    includeCompleted = false,
    limit = 50,
    offset = 0,
    sortBy = 'created',
    sortOrder = 'desc',
  } = params;

  const conditions = [];

  if (matterId) {
    conditions.push(eq(legalTasks.matterId, matterId));
  }

  if (clientId) {
    conditions.push(eq(legalTasks.clientId, clientId));
  }

  if (assignedTo) {
    conditions.push(eq(legalTasks.assignedTo, assignedTo));
  }

  if (status) {
    conditions.push(eq(legalTasks.status, status));
  }

  if (priority) {
    conditions.push(eq(legalTasks.priority, priority));
  }

  if (parentTaskId !== undefined) {
    if (parentTaskId === null) {
      conditions.push(isNull(legalTasks.parentTaskId));
    } else {
      conditions.push(eq(legalTasks.parentTaskId, parentTaskId));
    }
  }

  if (!includeCompleted) {
    conditions.push(sql`${legalTasks.status} != 'completed'`);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Determine sort column
  const sortColumn =
    sortBy === 'due' ? legalTasks.dueDate :
    sortBy === 'priority' ? legalTasks.priority :
    sortBy === 'title' ? legalTasks.title :
    legalTasks.createdAt;

  const orderFn = sortOrder === 'asc' ? asc : desc;

  const tasks = await db
    .select()
    .from(legalTasks)
    .where(whereClause)
    .orderBy(orderFn(sortColumn))
    .limit(limit + 1)
    .offset(offset);

  const hasMore = tasks.length > limit;
  const results = hasMore ? tasks.slice(0, limit) : tasks;

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(legalTasks)
    .where(whereClause);

  return {
    tasks: results,
    total: Number(count),
    hasMore,
  };
}

/**
 * Get subtasks for a task
 */
export async function getSubtasks(parentTaskId: string): Promise<LegalTask[]> {
  if (!db) throw new Error('Database not initialized');

  return await db
    .select()
    .from(legalTasks)
    .where(eq(legalTasks.parentTaskId, parentTaskId))
    .orderBy(asc(legalTasks.createdAt));
}

/**
 * Get overdue tasks
 */
export async function getOverdueTasks(filters?: {
  matterId?: string;
  assignedTo?: string;
}): Promise<LegalTask[]> {
  if (!db) throw new Error('Database not initialized');

  const today = new Date();
  const conditions = [
    sql`${legalTasks.dueDate} < ${today}`,
    sql`${legalTasks.status} != 'completed'`,
    sql`${legalTasks.status} != 'cancelled'`,
  ];

  if (filters?.matterId) {
    conditions.push(eq(legalTasks.matterId, filters.matterId));
  }

  if (filters?.assignedTo) {
    conditions.push(eq(legalTasks.assignedTo, filters.assignedTo));
  }

  return await db
    .select()
    .from(legalTasks)
    .where(and(...conditions))
    .orderBy(asc(legalTasks.dueDate));
}

// ============================================================================
// UPDATE & COMPLETE
// ============================================================================

/**
 * Update a task
 */
export async function updateTask(taskId: string, request: UpdateTaskRequest): Promise<LegalTask> {
  if (!db) throw new Error('Database not initialized');

  const [updated] = await db
    .update(legalTasks)
    .set({
      ...request,
      updatedAt: new Date(),
    })
    .where(eq(legalTasks.id, taskId))
    .returning();

  if (!updated) {
    throw new Error(`Task ${taskId} not found`);
  }

  console.log(`✅ Updated task: ${taskId}`);

  return updated;
}

/**
 * Assign task to user
 */
export async function assignTask(taskId: string, userId: string): Promise<LegalTask> {
  return await updateTask(taskId, {
    assignedTo: userId,
  });
}

/**
 * Start working on a task
 */
export async function startTask(taskId: string): Promise<LegalTask> {
  return await updateTask(taskId, {
    status: 'in_progress',
    startDate: new Date(),
  });
}

/**
 * Complete a task
 */
export async function completeTask(taskId: string, actualMinutes?: number): Promise<LegalTask> {
  const task = await getTaskById(taskId);
  if (!task) {
    throw new Error('Task not found');
  }

  // Calculate actual time if not provided
  let calculatedMinutes = actualMinutes;
  if (!calculatedMinutes && task.startDate) {
    const elapsed = Date.now() - new Date(task.startDate).getTime();
    calculatedMinutes = Math.round(elapsed / (1000 * 60));
  }

  const updated = await updateTask(taskId, {
    status: 'completed',
    completedAt: new Date(),
    actualMinutes: calculatedMinutes,
  });

  // Check if all subtasks are completed, if so, complete parent
  if (task.parentTaskId) {
    await checkAndCompleteParentTask(task.parentTaskId);
  }

  return updated;
}

/**
 * Check if all subtasks are completed and complete parent if so
 */
async function checkAndCompleteParentTask(parentTaskId: string): Promise<void> {
  if (!db) throw new Error('Database not initialized');

  const subtasks = await getSubtasks(parentTaskId);
  const allCompleted = subtasks.every(t => t.status === 'completed');

  if (allCompleted && subtasks.length > 0) {
    await completeTask(parentTaskId);
  }
}

/**
 * Cancel a task
 */
export async function cancelTask(taskId: string): Promise<LegalTask> {
  return await updateTask(taskId, {
    status: 'cancelled',
  });
}

/**
 * Defer a task
 */
export async function deferTask(taskId: string, newDueDate: Date): Promise<LegalTask> {
  return await updateTask(taskId, {
    status: 'deferred',
    dueDate: newDueDate,
  });
}

// ============================================================================
// DELETE
// ============================================================================

/**
 * Delete a task
 */
export async function deleteTask(taskId: string, deleteSubtasks: boolean = false): Promise<boolean> {
  if (!db) throw new Error('Database not initialized');

  if (deleteSubtasks) {
    // Delete all subtasks first
    const subtasks = await getSubtasks(taskId);
    for (const subtask of subtasks) {
      await deleteTask(subtask.id, true);
    }
  } else {
    // Check for subtasks
    const subtasks = await getSubtasks(taskId);
    if (subtasks.length > 0) {
      throw new Error('Cannot delete task with subtasks. Delete subtasks first or use deleteSubtasks=true');
    }
  }

  await db.delete(legalTasks).where(eq(legalTasks.id, taskId));

  console.log(`✅ Deleted task: ${taskId}`);

  return true;
}

// ============================================================================
// KANBAN BOARD
// ============================================================================

/**
 * Get tasks organized as Kanban board
 */
export async function getKanbanBoard(filters?: {
  matterId?: string;
  assignedTo?: string;
}): Promise<KanbanBoard> {
  if (!db) throw new Error('Database not initialized');

  const conditions = [isNull(legalTasks.parentTaskId)]; // Only top-level tasks

  if (filters?.matterId) {
    conditions.push(eq(legalTasks.matterId, filters.matterId));
  }

  if (filters?.assignedTo) {
    conditions.push(eq(legalTasks.assignedTo, filters.assignedTo));
  }

  const allTasks = await db
    .select()
    .from(legalTasks)
    .where(and(...conditions))
    .orderBy(desc(legalTasks.priority), asc(legalTasks.dueDate));

  // Group by status
  const columns = [
    { status: 'pending', title: 'To Do', tasks: [] as LegalTask[], count: 0 },
    { status: 'in_progress', title: 'In Progress', tasks: [] as LegalTask[], count: 0 },
    { status: 'completed', title: 'Completed', tasks: [] as LegalTask[], count: 0 },
    { status: 'deferred', title: 'Deferred', tasks: [] as LegalTask[], count: 0 },
  ];

  allTasks.forEach(task => {
    const column = columns.find(c => c.status === task.status);
    if (column) {
      column.tasks.push(task);
      column.count++;
    }
  });

  return {
    columns,
    totalTasks: allTasks.length,
  };
}

/**
 * Move task between columns (change status)
 */
export async function moveTaskToColumn(taskId: string, newStatus: string): Promise<LegalTask> {
  return await updateTask(taskId, { status: newStatus });
}

// ============================================================================
// AI-ENHANCED FEATURES
// ============================================================================

/**
 * Generate tasks for a matter using AI
 */
export async function generateTasksForMatter(matterId: string): Promise<AITaskSuggestion[]> {
  if (!db) throw new Error('Database not initialized');

  const [matter] = await db
    .select()
    .from(legalMatters)
    .where(eq(legalMatters.id, matterId))
    .limit(1);

  if (!matter) {
    throw new Error('Matter not found');
  }

  // TODO: Use AI to generate tasks based on:
  // - Matter type and practice area
  // - Current status
  // - Court rules and deadlines
  // - Similar matter patterns
  // - Best practices

  const suggestions: AITaskSuggestion[] = [
    {
      title: 'Conduct initial legal research',
      description: `Research relevant case law and statutes for ${matter.practiceArea}`,
      priority: 'high',
      suggestedDueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      estimatedMinutes: 180,
      confidence: 0.85,
      reasoning: 'Standard task for new matters in this practice area',
    },
  ];

  return suggestions;
}

/**
 * Estimate task completion time using AI
 */
async function estimateTaskTime(title: string, description: string): Promise<number> {
  // TODO: Use AI to estimate time based on:
  // - Task description
  // - Historical data for similar tasks
  // - Complexity indicators

  // Default to 60 minutes
  return 60;
}

/**
 * Suggest task priority using AI
 */
async function suggestTaskPriority(
  title: string,
  description: string,
  dueDate?: Date | null
): Promise<'low' | 'normal' | 'high'> {
  // TODO: Use AI to suggest priority based on:
  // - Due date proximity
  // - Keywords in title/description
  // - Matter importance
  // - Dependencies

  if (dueDate) {
    const daysUntilDue = (new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (daysUntilDue < 3) return 'high';
    if (daysUntilDue < 7) return 'normal';
  }

  return 'normal';
}

/**
 * Get AI-suggested next task
 */
export async function suggestNextTask(matterId: string, userId?: string): Promise<AITaskSuggestion | null> {
  const suggestions = await generateTasksForMatter(matterId);

  // Filter by assigned user if provided
  // Return highest priority/confidence suggestion

  return suggestions.length > 0 ? suggestions[0] : null;
}

// ============================================================================
// CALENDAR INTEGRATION
// ============================================================================

/**
 * Create calendar event from task
 */
async function createCalendarEventFromTask(task: LegalTask): Promise<void> {
  if (!db || !task.dueDate) return;

  await db.insert(legalCalendarEvents).values({
    id: uuidv4(),
    matterId: task.matterId || undefined,
    clientId: task.clientId || undefined,
    title: task.title,
    description: task.description || undefined,
    eventType: 'task',
    startDate: task.dueDate,
    allDay: true,
    isDeadline: false,
    priority: task.priority,
    status: 'scheduled',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

/**
 * Sync task with calendar event
 */
export async function syncTaskWithCalendar(taskId: string): Promise<void> {
  const task = await getTaskById(taskId);
  if (!task || !task.dueDate) return;

  // TODO: Find and update existing calendar event or create new one
  await createCalendarEventFromTask(task);
}

// ============================================================================
// ANALYTICS
// ============================================================================

/**
 * Get task statistics
 */
export async function getTaskStats(filters?: {
  matterId?: string;
  assignedTo?: string;
}): Promise<TaskStats> {
  if (!db) throw new Error('Database not initialized');

  const conditions = [];

  if (filters?.matterId) {
    conditions.push(eq(legalTasks.matterId, filters.matterId));
  }

  if (filters?.assignedTo) {
    conditions.push(eq(legalTasks.assignedTo, filters.assignedTo));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const tasks = await db
    .select()
    .from(legalTasks)
    .where(whereClause);

  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  let completedCount = 0;
  let totalCompletionTime = 0;
  let overdueCount = 0;

  const now = new Date();

  tasks.forEach(task => {
    byStatus[task.status] = (byStatus[task.status] || 0) + 1;
    byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;

    if (task.status === 'completed') {
      completedCount++;

      if (task.completedAt && task.createdAt) {
        const completionTime = (new Date(task.completedAt).getTime() - new Date(task.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        totalCompletionTime += completionTime;
      }
    }

    if (task.dueDate && new Date(task.dueDate) < now && task.status !== 'completed') {
      overdueCount++;
    }
  });

  const completionRate = tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0;
  const averageCompletionTime = completedCount > 0 ? totalCompletionTime / completedCount : 0;

  return {
    totalTasks: tasks.length,
    byStatus,
    byPriority,
    completionRate,
    averageCompletionTime,
    overdueTasks: overdueCount,
  };
}
