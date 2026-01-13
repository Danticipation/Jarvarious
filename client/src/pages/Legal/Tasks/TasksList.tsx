/**
 * LegalFlow - Tasks Management Page
 * Enterprise task management with Kanban board and workflow automation
 *
 * Features:
 * - Kanban board with drag-and-drop
 * - List view with advanced filtering
 * - Task templates for common workflows
 * - AI-powered task generation
 * - Deadline tracking and notifications
 * - Calendar sync
 * - Bulk operations
 * - Subtasks and dependencies
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Download,
  RefreshCw,
  CheckSquare,
  Square,
  Calendar,
  User,
  Tag,
  Clock,
  AlertCircle,
  Sparkles,
  LayoutList,
  LayoutGrid,
  X,
  SlidersHorizontal,
  ChevronDown,
  Copy,
  Trash2,
  Edit,
  Link as LinkIcon,
  GripVertical,
  Flag,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalCheckbox } from '@/components/legal/ui/LegalCheckbox';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { formatDate, formatDateTime } from '@/lib/legalTheme';
import { exportToCSV, exportToPDF } from '@/utils/exportUtils';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

// ============================================================================
// TYPES
// ============================================================================

type TaskStatus = 'backlog' | 'todo' | 'in-progress' | 'review' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
type ViewMode = 'kanban' | 'list';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  matterId?: string;
  matterName?: string;
  clientId?: string;
  clientName?: string;
  assignedToId?: string;
  assignedToName?: string;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  tags?: string[];
  parentTaskId?: string;
  dependsOnIds?: string[];
  checklistItems?: Array<{ id: string; text: string; completed: boolean }>;
  attachmentCount?: number;
  commentCount?: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

interface TaskStats {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueTodayTasks: number;
  completionRate: number;
}

interface TaskTemplate {
  id: string;
  name: string;
  description: string;
  tasks: Array<{
    title: string;
    description: string;
    priority: TaskPriority;
    estimatedHours?: number;
    dependencies?: number[]; // indexes
  }>;
}

interface NewTaskFormData {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  matterId?: string;
  assignedToId?: string;
  dueDate?: string;
  estimatedHours?: number;
  tags: string[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; icon: any }> = {
  'backlog': { label: 'Backlog', color: 'default', icon: Square },
  'todo': { label: 'To Do', color: 'primary', icon: Square },
  'in-progress': { label: 'In Progress', color: 'warning', icon: Clock },
  'review': { label: 'Review', color: 'premium', icon: AlertCircle },
  'completed': { label: 'Completed', color: 'success', icon: CheckSquare },
  'cancelled': { label: 'Cancelled', color: 'danger', icon: X },
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string }> = {
  'low': { label: 'Low', color: 'default' },
  'medium': { label: 'Medium', color: 'primary' },
  'high': { label: 'High', color: 'warning' },
  'urgent': { label: 'Urgent', color: 'danger' },
};

const KANBAN_COLUMNS: TaskStatus[] = ['backlog', 'todo', 'in-progress', 'review', 'completed'];

// ============================================================================
// COMPONENT
// ============================================================================

export const TasksList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Performance monitoring
  usePerformanceMonitor('TasksList', {
    trackRerenders: false,
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // Data state
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [matterFilter, setMatterFilter] = useState('');
  const [tagsFilter, setTagsFilter] = useState<string[]>([]);
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Modal state
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  // Form state
  const [formData, setFormData] = useState<NewTaskFormData>({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    tags: [],
  });

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Create new task
    'cmd+n': () => setShowNewTaskModal(true),

    // Focus search
    '/': () => searchInputRef.current?.focus(),

    // Toggle view mode
    'cmd+\\': () => setViewMode(prev => prev === 'kanban' ? 'list' : 'kanban'),

    // Refresh data
    'cmd+r': () => handleRefresh(),

    // Clear filters
    'escape': () => {
      if (searchQuery || statusFilter.length > 0 || priorityFilter.length > 0 || showAdvancedFilters) {
        setSearchQuery('');
        setStatusFilter([]);
        setPriorityFilter([]);
        setAssigneeFilter('');
        setMatterFilter('');
        setTagsFilter([]);
        setShowOverdueOnly(false);
        setShowAdvancedFilters(false);
        setShowExportMenu(false);
      }
    },
  }, {
    enabled: true,
    disableInInputs: true,
  });

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchTasks = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const params: Record<string, any> = {};
      if (searchQuery) params.query = searchQuery;
      if (statusFilter.length > 0) params.status = statusFilter.join(',');
      if (priorityFilter.length > 0) params.priority = priorityFilter.join(',');
      if (assigneeFilter) params.assignedToId = assigneeFilter;
      if (matterFilter) params.matterId = matterFilter;
      if (tagsFilter.length > 0) params.tags = tagsFilter.join(',');
      if (showOverdueOnly) params.overdue = 'true';
      if (sortBy) params.sortBy = sortBy;
      if (sortDirection) params.sortDirection = sortDirection;

      const response = await measureApi(
        'fetch-tasks',
        () => apiClient.get<Task[]>('/api/legal/tasks', {
          params,
          cache: { enabled: true, ttl: 30000 },
        }),
        { endpoint: '/api/legal/tasks', searchQuery, statusFilter: statusFilter.join(',') }
      );

      if (response.success && response.data) {
        setTasks(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load tasks');
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);
      if (!showLoading) {
        toast.error('Failed to refresh tasks');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchQuery, statusFilter, priorityFilter, assigneeFilter, matterFilter, tagsFilter, showOverdueOnly, sortBy, sortDirection, measureApi]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await apiClient.get<TaskStats>('/api/legal/tasks/stats', {
        cache: { enabled: true, ttl: 60000 },
      });

      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching task stats:', error);
    }
  }, []);

  const fetchTemplates = useCallback(async () => {
    try {
      const response = await apiClient.get<TaskTemplate[]>('/api/legal/tasks/templates', {
        cache: { enabled: true, ttl: 300000 },
      });

      if (response.success && response.data) {
        setTemplates(response.data);
      }
    } catch (error) {
      console.error('Error fetching task templates:', error);
    }
  }, []);

  const createTask = async () => {
    try {
      const response = await apiClient.post('/api/legal/tasks', formData);

      if (response.success) {
        toast.success('Task created successfully');
        setShowNewTaskModal(false);
        resetForm();
        fetchTasks();
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to create task');
      }
    } catch (error) {
      console.error('Error creating task:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    try {
      const response = await apiClient.patch(`/api/legal/tasks/${taskId}`, {
        status: newStatus,
      });

      if (response.success) {
        toast.success('Task status updated');
        fetchTasks(false);
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to update task');
      }
    } catch (error) {
      console.error('Error updating task status:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      const response = await apiClient.delete(`/api/legal/tasks/${taskId}`);

      if (response.success) {
        toast.success('Task deleted');
        fetchTasks();
        fetchStats();
        setShowDetailModal(false);
      } else {
        throw new Error(response.error?.message || 'Failed to delete task');
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const duplicateTask = async (task: Task) => {
    try {
      const response = await apiClient.post('/api/legal/tasks', {
        ...task,
        id: undefined,
        title: `${task.title} (Copy)`,
        status: 'todo',
        completedAt: undefined,
      });

      if (response.success) {
        toast.success('Task duplicated');
        fetchTasks();
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to duplicate task');
      }
    } catch (error) {
      console.error('Error duplicating task:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const generateAITasks = async (matterId: string) => {
    try {
      const response = await apiClient.post(`/api/legal/tasks/generate/matter/${matterId}`);

      if (response.success) {
        toast.success('AI tasks generated successfully');
        fetchTasks();
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to generate AI tasks');
      }
    } catch (error) {
      console.error('Error generating AI tasks:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const applyTemplate = async (templateId: string, matterId?: string) => {
    try {
      const response = await apiClient.post(`/api/legal/tasks/from-template/${templateId}`, {
        matterId,
      });

      if (response.success) {
        toast.success('Tasks created from template');
        setShowTemplateModal(false);
        fetchTasks();
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to apply template');
      }
    } catch (error) {
      console.error('Error applying template:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      status: 'todo',
      priority: 'medium',
      tags: [],
    });
  };

  const handleRefresh = useCallback(async () => {
    await Promise.all([fetchTasks(false), fetchStats()]);
    toast.success('Tasks refreshed');
  }, [fetchTasks, fetchStats]);

  const handleExportCSV = () => {
    exportToCSV(
      tasks.map(t => ({
        ID: t.id,
        Title: t.title,
        Status: STATUS_CONFIG[t.status].label,
        Priority: PRIORITY_CONFIG[t.priority].label,
        Assignee: t.assignedToName || 'Unassigned',
        Matter: t.matterName || 'N/A',
        'Due Date': t.dueDate ? formatDate(t.dueDate) : 'N/A',
        'Est Hours': t.estimatedHours || 0,
        'Actual Hours': t.actualHours || 0,
        Created: formatDate(t.createdAt),
      })),
      `tasks_${new Date().toISOString().slice(0, 10)}.csv`
    );
    toast.success('Tasks exported to CSV');
  };

  const handleExportPDF = () => {
    exportToPDF(
      tasks.map(t => ({
        Title: t.title,
        Status: STATUS_CONFIG[t.status].label,
        Priority: PRIORITY_CONFIG[t.priority].label,
        Assignee: t.assignedToName || 'Unassigned',
        'Due Date': t.dueDate ? formatDate(t.dueDate) : 'N/A',
      })),
      `tasks_${new Date().toISOString().slice(0, 10)}.pdf`,
      'Task List'
    );
    toast.success('Tasks exported to PDF');
  };

  const getTasksByStatus = (status: TaskStatus): Task[] => {
    return tasks.filter(t => t.status === status);
  };

  const isTaskOverdue = (task: Task): boolean => {
    if (!task.dueDate || task.status === 'completed' || task.status === 'cancelled') {
      return false;
    }
    return new Date(task.dueDate) < new Date();
  };

  const getPriorityIcon = (priority: TaskPriority) => {
    return <Flag className="w-4 h-4" />;
  };

  // ============================================================================
  // DRAG AND DROP HANDLERS
  // ============================================================================

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (newStatus: TaskStatus) => {
    if (!draggedTask) return;

    if (draggedTask.status !== newStatus) {
      await updateTaskStatus(draggedTask.id, newStatus);
    }
    setDraggedTask(null);
  };

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    fetchTasks();
    fetchStats();
    fetchTemplates();
  }, [fetchTasks, fetchStats, fetchTemplates]);

  // Handle URL params
  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'new') {
      setShowNewTaskModal(true);
    }
  }, [searchParams]);

  // ============================================================================
  // TABLE CONFIGURATION
  // ============================================================================

  const columns: LegalTableColumn<Task>[] = useMemo(() => [
    {
      key: 'title',
      header: 'Task',
      render: (task) => (
        <div>
          <div className="flex items-center gap-2">
            {task.checklistItems && task.checklistItems.length > 0 && (
              <div className="text-xs text-[var(--lf-text-muted)]">
                {task.checklistItems.filter(i => i.completed).length}/{task.checklistItems.length}
              </div>
            )}
            <p className="font-medium text-[var(--lf-text-primary)]">{task.title}</p>
          </div>
          {task.description && (
            <p className="text-xs text-[var(--lf-text-muted)] mt-1 line-clamp-2">{task.description}</p>
          )}
          {task.tags && task.tags.length > 0 && (
            <div className="flex gap-1 mt-2">
              {task.tags.slice(0, 3).map(tag => (
                <LegalBadge key={tag} variant="default" size="sm">
                  {tag}
                </LegalBadge>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (task) => {
        const config = STATUS_CONFIG[task.status];
        return (
          <LegalBadge variant={config.color as any} leftIcon={React.createElement(config.icon, { className: 'w-3 h-3' })}>
            {config.label}
          </LegalBadge>
        );
      },
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (task) => {
        const config = PRIORITY_CONFIG[task.priority];
        return (
          <LegalBadge variant={config.color as any} leftIcon={getPriorityIcon(task.priority)}>
            {config.label}
          </LegalBadge>
        );
      },
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (task) => (
        <div className="flex items-center gap-2">
          {task.assignedToName ? (
            <>
              <div className="w-8 h-8 rounded-full bg-[var(--lf-primary)] flex items-center justify-center text-white text-xs font-medium">
                {task.assignedToName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
              </div>
              <span className="text-sm text-[var(--lf-text-secondary)]">{task.assignedToName}</span>
            </>
          ) : (
            <span className="text-sm text-[var(--lf-text-muted)]">Unassigned</span>
          )}
        </div>
      ),
    },
    {
      key: 'matter',
      header: 'Matter',
      render: (task) => (
        task.matterName ? (
          <div
            className="text-sm text-[var(--lf-primary)] hover:underline cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/legal/matters/${task.matterId}`);
            }}
          >
            {task.matterName}
          </div>
        ) : (
          <span className="text-sm text-[var(--lf-text-muted)]">-</span>
        )
      ),
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (task) => {
        if (!task.dueDate) {
          return <span className="text-sm text-[var(--lf-text-muted)]">-</span>;
        }
        const overdue = isTaskOverdue(task);
        return (
          <div className={`text-sm ${overdue ? 'text-[var(--lf-danger)]' : 'text-[var(--lf-text-secondary)]'}`}>
            {formatDate(task.dueDate)}
            {overdue && <AlertCircle className="w-3 h-3 inline ml-1" />}
          </div>
        );
      },
    },
  ], [navigate]);

  // ============================================================================
  // RENDER
  // ============================================================================

  if (error && !tasks.length) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-display font-bold text-[var(--lf-text-primary)]">Tasks</h1>
        </div>
        <LegalCard>
          <LegalErrorState
            title="Failed to Load Tasks"
            description={error}
            action={
              <LegalButton onClick={() => fetchTasks()} leftIcon={<RefreshCw className="w-4 h-4" />}>
                Try Again
              </LegalButton>
            }
          />
        </LegalCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Tasks
          </h1>
          <p className="text-sm text-[var(--lf-text-secondary)] mt-1">
            Manage tasks and workflows across all matters
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <span className="hidden sm:inline">Refresh</span>
          </LegalButton>
          <LegalButton
            variant="secondary"
            leftIcon={<Copy className="w-4 h-4" />}
            onClick={() => setShowTemplateModal(true)}
          >
            Templates
          </LegalButton>
          <LegalButton
            variant="premium"
            leftIcon={<Sparkles className="w-4 h-4" />}
            onClick={() => {
              // TODO: Implement AI task generation modal
              toast.info('Select a matter to generate AI tasks');
            }}
          >
            AI Generate
          </LegalButton>
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setShowNewTaskModal(true)}
          >
            New Task
          </LegalButton>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <LegalMetricsCard
            title="Total Tasks"
            value={stats.totalTasks.toString()}
            icon={CheckSquare}
            variant="default"
          />
          <LegalMetricsCard
            title="Completed"
            value={stats.completedTasks.toString()}
            icon={CheckSquare}
            variant="success"
            subtitle={`${stats.completionRate.toFixed(0)}% completion rate`}
          />
          <LegalMetricsCard
            title="Overdue"
            value={stats.overdueTasks.toString()}
            icon={AlertCircle}
            variant="danger"
          />
          <LegalMetricsCard
            title="Due Today"
            value={stats.dueTodayTasks.toString()}
            icon={Clock}
            variant="warning"
          />
        </div>
      )}

      {/* View Toggle and Search */}
      <LegalCard padding="md">
        <div className="space-y-4">
          <div className="flex gap-3 flex-wrap">
            <div className="flex gap-2">
              <LegalButton
                variant={viewMode === 'kanban' ? 'primary' : 'ghost'}
                size="sm"
                leftIcon={<LayoutGrid className="w-4 h-4" />}
                onClick={() => setViewMode('kanban')}
              >
                Kanban
              </LegalButton>
              <LegalButton
                variant={viewMode === 'list' ? 'primary' : 'ghost'}
                size="sm"
                leftIcon={<LayoutList className="w-4 h-4" />}
                onClick={() => setViewMode('list')}
              >
                List
              </LegalButton>
            </div>

            <div className="flex-1 min-w-[200px]">
              <LegalInput
                ref={searchInputRef}
                type="search"
                placeholder="Search tasks... (press / to focus)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
                rightIcon={
                  searchQuery ? (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="hover:text-[var(--lf-text-primary)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : undefined
                }
              />
            </div>

            <LegalButton
              variant="ghost"
              leftIcon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            >
              Filters
              {(statusFilter.length > 0 || priorityFilter.length > 0 || showOverdueOnly) && (
                <LegalBadge variant="primary" size="sm" className="ml-2">
                  {statusFilter.length + priorityFilter.length + (showOverdueOnly ? 1 : 0)}
                </LegalBadge>
              )}
            </LegalButton>

            <div className="relative">
              <LegalButton
                variant="ghost"
                leftIcon={<Download className="w-4 h-4" />}
                rightIcon={<ChevronDown className="w-4 h-4" />}
                onClick={() => setShowExportMenu(!showExportMenu)}
              >
                Export
              </LegalButton>
              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-lg py-2 z-10">
                  <button
                    onClick={handleExportCSV}
                    className="w-full px-4 py-2 text-left hover:bg-[var(--lf-surface-hover)] text-sm"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="w-full px-4 py-2 text-left hover:bg-[var(--lf-surface-hover)] text-sm"
                  >
                    Export as PDF
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[var(--lf-border)]">
              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Status
                </label>
                <div className="space-y-2">
                  {(Object.keys(STATUS_CONFIG) as TaskStatus[]).map(status => (
                    <LegalCheckbox
                      key={status}
                      label={STATUS_CONFIG[status].label}
                      checked={statusFilter.includes(status)}
                      onChange={(checked) => {
                        if (checked) {
                          setStatusFilter([...statusFilter, status]);
                        } else {
                          setStatusFilter(statusFilter.filter(s => s !== status));
                        }
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Priority
                </label>
                <div className="space-y-2">
                  {(Object.keys(PRIORITY_CONFIG) as TaskPriority[]).map(priority => (
                    <LegalCheckbox
                      key={priority}
                      label={PRIORITY_CONFIG[priority].label}
                      checked={priorityFilter.includes(priority)}
                      onChange={(checked) => {
                        if (checked) {
                          setPriorityFilter([...priorityFilter, priority]);
                        } else {
                          setPriorityFilter(priorityFilter.filter(p => p !== priority));
                        }
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Options
                </label>
                <LegalCheckbox
                  label="Show overdue only"
                  checked={showOverdueOnly}
                  onChange={setShowOverdueOnly}
                />
              </div>
            </div>
          )}
        </div>
      </LegalCard>

      {/* Kanban Board View */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {KANBAN_COLUMNS.map(status => {
            const statusTasks = getTasksByStatus(status);
            const config = STATUS_CONFIG[status];

            return (
              <div
                key={status}
                className="bg-[var(--lf-surface-sidebar)] rounded-lg p-4"
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(status)}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {React.createElement(config.icon, {
                      className: 'w-4 h-4 text-[var(--lf-text-secondary)]'
                    })}
                    <h3 className="font-medium text-[var(--lf-text-primary)]">{config.label}</h3>
                  </div>
                  <LegalBadge variant="default" size="sm">
                    {statusTasks.length}
                  </LegalBadge>
                </div>

                <div className="space-y-3">
                  {statusTasks.map(task => {
                    const overdue = isTaskOverdue(task);
                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => handleDragStart(task)}
                        onClick={() => {
                          setSelectedTask(task);
                          setShowDetailModal(true);
                        }}
                        className="bg-[var(--lf-bg-base)] border border-[var(--lf-border)] rounded-lg p-3 cursor-pointer hover:border-[var(--lf-primary)] transition-all"
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <p className="text-sm font-medium text-[var(--lf-text-primary)] flex-1">
                            {task.title}
                          </p>
                          <LegalBadge
                            variant={PRIORITY_CONFIG[task.priority].color as any}
                            size="sm"
                          >
                            {task.priority.charAt(0).toUpperCase()}
                          </LegalBadge>
                        </div>

                        {task.description && (
                          <p className="text-xs text-[var(--lf-text-muted)] mb-2 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        {task.matterName && (
                          <p className="text-xs text-[var(--lf-primary)] mb-2">
                            {task.matterName}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-xs text-[var(--lf-text-muted)]">
                          {task.dueDate && (
                            <div className={`flex items-center gap-1 ${overdue ? 'text-[var(--lf-danger)]' : ''}`}>
                              <Calendar className="w-3 h-3" />
                              {formatDate(task.dueDate)}
                            </div>
                          )}
                          {task.assignedToName && (
                            <div className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {task.assignedToName.split(' ')[0]}
                            </div>
                          )}
                        </div>

                        {task.tags && task.tags.length > 0 && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {task.tags.slice(0, 2).map(tag => (
                              <LegalBadge key={tag} variant="default" size="sm">
                                {tag}
                              </LegalBadge>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {statusTasks.length === 0 && (
                    <div className="text-center py-8 text-sm text-[var(--lf-text-muted)]">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <LegalCard padding="none">
          {loading ? (
            <div className="p-6 space-y-4">
              <LegalSkeleton height={60} />
              <LegalSkeleton height={60} />
              <LegalSkeleton height={60} />
            </div>
          ) : tasks.length === 0 ? (
            <LegalEmptyState
              icon={CheckSquare}
              title="No Tasks"
              description="Create your first task to get started"
              action={
                <LegalButton
                  variant="primary"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => setShowNewTaskModal(true)}
                >
                  Create First Task
                </LegalButton>
              }
            />
          ) : (
            <LegalTable
              columns={columns}
              data={tasks}
              onRowClick={(task) => {
                setSelectedTask(task);
                setShowDetailModal(true);
              }}
              sortable
              hoverable
              striped
            />
          )}
        </LegalCard>
      )}

      {/* New Task Modal */}
      <LegalModal
        isOpen={showNewTaskModal}
        onClose={() => {
          setShowNewTaskModal(false);
          resetForm();
        }}
        title="Create New Task"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Title *
            </label>
            <LegalInput
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter task title..."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Description
            </label>
            <LegalTextarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Task details..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                Status
              </label>
              <LegalSelect
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
              >
                {(Object.keys(STATUS_CONFIG) as TaskStatus[]).map(status => (
                  <option key={status} value={status}>
                    {STATUS_CONFIG[status].label}
                  </option>
                ))}
              </LegalSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                Priority
              </label>
              <LegalSelect
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
              >
                {(Object.keys(PRIORITY_CONFIG) as TaskPriority[]).map(priority => (
                  <option key={priority} value={priority}>
                    {PRIORITY_CONFIG[priority].label}
                  </option>
                ))}
              </LegalSelect>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Due Date
            </label>
            <LegalInput
              type="datetime-local"
              value={formData.dueDate || ''}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Estimated Hours
            </label>
            <LegalInput
              type="number"
              value={formData.estimatedHours || ''}
              onChange={(e) => setFormData({ ...formData, estimatedHours: parseFloat(e.target.value) || undefined })}
              placeholder="0"
              step="0.5"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setShowNewTaskModal(false);
                resetForm();
              }}
              className="flex-1"
            >
              Cancel
            </LegalButton>
            <LegalButton
              variant="primary"
              onClick={createTask}
              className="flex-1"
              disabled={!formData.title.trim()}
            >
              Create Task
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Task Detail Modal */}
      {selectedTask && (
        <LegalModal
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedTask(null);
          }}
          title="Task Details"
          size="lg"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-2">
                  {selectedTask.title}
                </h3>
                <p className="text-sm text-[var(--lf-text-secondary)]">
                  {selectedTask.description || 'No description'}
                </p>
              </div>
              <div className="flex gap-2">
                <LegalBadge variant={PRIORITY_CONFIG[selectedTask.priority].color as any}>
                  {PRIORITY_CONFIG[selectedTask.priority].label}
                </LegalBadge>
                <LegalBadge variant={STATUS_CONFIG[selectedTask.status].color as any}>
                  {STATUS_CONFIG[selectedTask.status].label}
                </LegalBadge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[var(--lf-border)]">
              {selectedTask.assignedToName && (
                <div>
                  <p className="text-xs text-[var(--lf-text-muted)] mb-1">Assignee</p>
                  <p className="text-sm font-medium text-[var(--lf-text-primary)]">
                    {selectedTask.assignedToName}
                  </p>
                </div>
              )}
              {selectedTask.dueDate && (
                <div>
                  <p className="text-xs text-[var(--lf-text-muted)] mb-1">Due Date</p>
                  <p className="text-sm font-medium text-[var(--lf-text-primary)]">
                    {formatDate(selectedTask.dueDate)}
                  </p>
                </div>
              )}
              {selectedTask.matterName && (
                <div>
                  <p className="text-xs text-[var(--lf-text-muted)] mb-1">Matter</p>
                  <p className="text-sm font-medium text-[var(--lf-primary)] hover:underline cursor-pointer"
                     onClick={() => navigate(`/legal/matters/${selectedTask.matterId}`)}>
                    {selectedTask.matterName}
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t border-[var(--lf-border)]">
              <LegalButton
                variant="ghost"
                leftIcon={<Copy className="w-4 h-4" />}
                onClick={() => duplicateTask(selectedTask)}
              >
                Duplicate
              </LegalButton>
              <LegalButton
                variant="danger"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => deleteTask(selectedTask.id)}
              >
                Delete
              </LegalButton>
            </div>
          </div>
        </LegalModal>
      )}

      {/* Template Modal */}
      <LegalModal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        title="Task Templates"
        size="lg"
      >
        <div className="space-y-4">
          {templates.length === 0 ? (
            <LegalEmptyState
              icon={Copy}
              title="No Templates"
              description="Task templates will appear here"
            />
          ) : (
            templates.map(template => (
              <LegalCard key={template.id} padding="md" className="cursor-pointer hover:border-[var(--lf-primary)]">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium text-[var(--lf-text-primary)] mb-1">{template.name}</h4>
                    <p className="text-sm text-[var(--lf-text-secondary)]">{template.description}</p>
                    <p className="text-xs text-[var(--lf-text-muted)] mt-2">{template.tasks.length} tasks</p>
                  </div>
                  <LegalButton
                    variant="primary"
                    size="sm"
                    onClick={() => applyTemplate(template.id)}
                  >
                    Apply
                  </LegalButton>
                </div>
              </LegalCard>
            ))
          )}
        </div>
      </LegalModal>
    </div>
  );
};

export default TasksList;
