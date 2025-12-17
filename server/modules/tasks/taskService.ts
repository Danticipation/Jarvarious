import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface Task {
  taskId?: string;
  title: string;
  description?: string;
  taskType: 'lead_followup' | 'call_scheduled' | 'email_required' | 'quote_pending' | 'payment_due' | 'general' | 'other';
  status: 'todo' | 'in_progress' | 'blocked' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
  relatedRecordId?: string;
  relatedRecordType?: string;
  dueDate?: string;
  completedAt?: string;
  createdBy?: string;
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskList {
  listId?: string;
  name: string;
  description?: string;
  listType: 'project' | 'workflow' | 'checklist' | 'general';
  isActive?: boolean;
  taskIds?: string[];
  createdBy?: string;
  metadata?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskComment {
  commentId?: string;
  taskId: string;
  userId: string;
  comment: string;
  createdAt: string;
}

export interface TaskStatistics {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byType: Record<string, number>;
  overdue: number;
  dueSoon: number;
  completedToday: number;
  completedThisWeek: number;
}

// ============================================================================
// TASK SERVICE
// ============================================================================

class TaskService {
  private tasksCache: Map<string, { data: Task; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 2 * 60 * 1000; // 2 minutes

  /**
   * Create task
   */
  async createTask(task: Task): Promise<{ success: boolean; taskId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Tasks').create([
        {
          fields: {
            title: task.title,
            description: task.description || '',
            task_type: task.taskType,
            status: task.status || 'todo',
            priority: task.priority || 'medium',
            assigned_to: task.assignedTo || '',
            related_record_id: task.relatedRecordId || '',
            related_record_type: task.relatedRecordType || '',
            due_date: task.dueDate || '',
            created_by: task.createdBy || 'system',
            tags: JSON.stringify(task.tags || []),
            metadata: JSON.stringify(task.metadata || {}),
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const taskId = record[0].id;
      console.log(`Task created: ${task.title}`);

      return { success: true, taskId };

    } catch (error) {
      console.error('Error creating task:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create task'
      };
    }
  }

  /**
   * Get task by ID
   */
  async getTask(taskId: string): Promise<Task | null> {
    const cached = this.tasksCache.get(taskId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Tasks').find(taskId);

      const task: Task = {
        taskId: record.id,
        title: record.get('title') as string,
        description: record.get('description') as string,
        taskType: record.get('task_type') as Task['taskType'],
        status: record.get('status') as Task['status'],
        priority: record.get('priority') as Task['priority'],
        assignedTo: record.get('assigned_to') as string,
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        dueDate: record.get('due_date') as string,
        completedAt: record.get('completed_at') as string,
        createdBy: record.get('created_by') as string,
        tags: record.get('tags') ? JSON.parse(record.get('tags') as string) : [],
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      this.tasksCache.set(taskId, { data: task, timestamp: Date.now() });
      return task;

    } catch (error) {
      console.error('Error fetching task:', error);
      return null;
    }
  }

  /**
   * List tasks with filters
   */
  async listTasks(filters: {
    status?: string;
    priority?: string;
    taskType?: string;
    assignedTo?: string;
    dueBefore?: string;
    dueAfter?: string;
    tags?: string[];
    limit?: number;
  } = {}): Promise<Task[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      if (filters.priority) {
        filterFormulas.push(`{priority} = '${filters.priority}'`);
      }

      if (filters.taskType) {
        filterFormulas.push(`{task_type} = '${filters.taskType}'`);
      }

      if (filters.assignedTo) {
        filterFormulas.push(`{assigned_to} = '${filters.assignedTo}'`);
      }

      if (filters.dueBefore) {
        filterFormulas.push(`IS_BEFORE({due_date}, '${filters.dueBefore}')`);
      }

      if (filters.dueAfter) {
        filterFormulas.push(`IS_AFTER({due_date}, '${filters.dueAfter}')`);
      }

      const records = await base('Tasks')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'due_date', direction: 'asc' }, { field: 'priority', direction: 'desc' }]
        })
        .all();

      let tasks = records.map(record => ({
        taskId: record.id,
        title: record.get('title') as string,
        description: record.get('description') as string,
        taskType: record.get('task_type') as Task['taskType'],
        status: record.get('status') as Task['status'],
        priority: record.get('priority') as Task['priority'],
        assignedTo: record.get('assigned_to') as string,
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        dueDate: record.get('due_date') as string,
        completedAt: record.get('completed_at') as string,
        createdBy: record.get('created_by') as string,
        tags: record.get('tags') ? JSON.parse(record.get('tags') as string) : [],
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

      // Filter by tags if provided
      if (filters.tags && filters.tags.length > 0) {
        tasks = tasks.filter(task =>
          filters.tags!.some(tag => task.tags?.includes(tag))
        );
      }

      return tasks;

    } catch (error) {
      console.error('Error listing tasks:', error);
      return [];
    }
  }

  /**
   * Update task
   */
  async updateTask(taskId: string, updates: Partial<Task>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.title) fields.title = updates.title;
      if (updates.description !== undefined) fields.description = updates.description;
      if (updates.taskType) fields.task_type = updates.taskType;
      if (updates.status) {
        fields.status = updates.status;
        if (updates.status === 'completed' && !updates.completedAt) {
          fields.completed_at = new Date().toISOString();
        }
      }
      if (updates.priority) fields.priority = updates.priority;
      if (updates.assignedTo !== undefined) fields.assigned_to = updates.assignedTo;
      if (updates.relatedRecordId !== undefined) fields.related_record_id = updates.relatedRecordId;
      if (updates.relatedRecordType !== undefined) fields.related_record_type = updates.relatedRecordType;
      if (updates.dueDate !== undefined) fields.due_date = updates.dueDate;
      if (updates.completedAt !== undefined) fields.completed_at = updates.completedAt;
      if (updates.tags !== undefined) fields.tags = JSON.stringify(updates.tags);
      if (updates.metadata !== undefined) fields.metadata = JSON.stringify(updates.metadata);

      await base('Tasks').update([{ id: taskId, fields }]);

      // Clear cache
      this.tasksCache.delete(taskId);

      console.log(`Task updated: ${taskId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating task:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update task'
      };
    }
  }

  /**
   * Delete task
   */
  async deleteTask(taskId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Tasks').destroy([taskId]);
      this.tasksCache.delete(taskId);

      console.log(`Task deleted: ${taskId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting task:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete task'
      };
    }
  }

  /**
   * Bulk create tasks
   */
  async bulkCreateTasks(tasks: Task[]): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const now = new Date().toISOString();

      const records = tasks.map(task => ({
        fields: {
          title: task.title,
          description: task.description || '',
          task_type: task.taskType,
          status: task.status || 'todo',
          priority: task.priority || 'medium',
          assigned_to: task.assignedTo || '',
          related_record_id: task.relatedRecordId || '',
          related_record_type: task.relatedRecordType || '',
          due_date: task.dueDate || '',
          created_by: task.createdBy || 'system',
          tags: JSON.stringify(task.tags || []),
          metadata: JSON.stringify(task.metadata || {}),
          created_at: now,
          updated_at: now
        }
      }));

      // Airtable batch limit is 10
      const batches = [];
      for (let i = 0; i < records.length; i += 10) {
        batches.push(records.slice(i, i + 10));
      }

      let totalCreated = 0;
      for (const batch of batches) {
        const result = await base('Tasks').create(batch);
        totalCreated += result.length;
        if (batches.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      console.log(`Bulk created ${totalCreated} tasks`);
      return { success: true, count: totalCreated };

    } catch (error) {
      console.error('Error bulk creating tasks:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to bulk create tasks'
      };
    }
  }

  /**
   * Get task statistics
   */
  async getStatistics(filters?: { assignedTo?: string; startDate?: string; endDate?: string }): Promise<TaskStatistics> {
    try {
      const tasks = await this.listTasks({ limit: 1000, ...filters });

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const soonThreshold = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();

      const byStatus: Record<string, number> = {};
      const byPriority: Record<string, number> = {};
      const byType: Record<string, number> = {};

      let overdue = 0;
      let dueSoon = 0;
      let completedToday = 0;
      let completedThisWeek = 0;

      for (const task of tasks) {
        byStatus[task.status] = (byStatus[task.status] || 0) + 1;
        byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;
        byType[task.taskType] = (byType[task.taskType] || 0) + 1;

        if (task.dueDate && task.status !== 'completed' && task.status !== 'cancelled') {
          if (task.dueDate < now.toISOString()) {
            overdue++;
          } else if (task.dueDate < soonThreshold) {
            dueSoon++;
          }
        }

        if (task.completedAt) {
          if (task.completedAt >= todayStart) {
            completedToday++;
          }
          if (task.completedAt >= weekStart) {
            completedThisWeek++;
          }
        }
      }

      return {
        total: tasks.length,
        byStatus,
        byPriority,
        byType,
        overdue,
        dueSoon,
        completedToday,
        completedThisWeek
      };

    } catch (error) {
      console.error('Error fetching task statistics:', error);
      return {
        total: 0,
        byStatus: {},
        byPriority: {},
        byType: {},
        overdue: 0,
        dueSoon: 0,
        completedToday: 0,
        completedThisWeek: 0
      };
    }
  }

  /**
   * Add comment to task
   */
  async addComment(taskId: string, userId: string, comment: string): Promise<{ success: boolean; commentId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Task_Comments').create([
        {
          fields: {
            task_id: taskId,
            user_id: userId,
            comment,
            created_at: now
          }
        }
      ]);

      const commentId = record[0].id;
      console.log(`Comment added to task ${taskId}`);

      return { success: true, commentId };

    } catch (error) {
      console.error('Error adding comment:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add comment'
      };
    }
  }

  /**
   * Get task comments
   */
  async getComments(taskId: string): Promise<TaskComment[]> {
    try {
      const records = await base('Task_Comments')
        .select({
          filterByFormula: `{task_id} = '${taskId}'`,
          sort: [{ field: 'created_at', direction: 'asc' }]
        })
        .all();

      return records.map(record => ({
        commentId: record.id,
        taskId: record.get('task_id') as string,
        userId: record.get('user_id') as string,
        comment: record.get('comment') as string,
        createdAt: record.get('created_at') as string
      }));

    } catch (error) {
      console.error('Error fetching comments:', error);
      return [];
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.tasksCache.clear();
    console.log('Tasks cache cleared');
  }
}

export default new TaskService();
