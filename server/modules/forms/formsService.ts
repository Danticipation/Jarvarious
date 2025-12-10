import Airtable from 'airtable';

// ============================================================================
// Types and Interfaces
// ============================================================================

export type FormStatus = 'draft' | 'published' | 'closed' | 'archived';
export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'multiple_choice'
  | 'checkboxes'
  | 'rating'
  | 'scale'
  | 'date'
  | 'time'
  | 'file_upload'
  | 'matrix'
  | 'ranking';

export type ValidationRule =
  | 'required'
  | 'email'
  | 'phone'
  | 'url'
  | 'number'
  | 'min_length'
  | 'max_length'
  | 'min_value'
  | 'max_value'
  | 'regex';

export type LogicAction = 'show' | 'hide' | 'skip_to' | 'end_form';
export type ResponseStatus = 'in_progress' | 'completed' | 'abandoned';

export interface Form {
  id: string;
  title: string;
  description?: string;
  status: FormStatus;
  questions: Question[];
  settings: FormSettings;
  design: FormDesign;
  logic: LogicRule[];
  notifications: NotificationSettings;
  integrations: IntegrationSettings;
  stats: FormStats;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  closedAt?: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  description?: string;
  required: boolean;
  options?: QuestionOption[];
  validation: ValidationRule[];
  properties?: QuestionProperties;
  order: number;
}

export interface QuestionOption {
  id: string;
  label: string;
  value: string;
  order: number;
  allowOther?: boolean;
}

export interface QuestionProperties {
  placeholder?: string;
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  step?: number;
  scaleMin?: number;
  scaleMax?: number;
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  fileTypes?: string[];
  maxFileSize?: number; // bytes
  allowMultiple?: boolean;
  matrixRows?: string[];
  matrixColumns?: string[];
  dateFormat?: string;
  timeFormat?: string;
}

export interface FormSettings {
  isPublic: boolean;
  requireAuth: boolean;
  allowAnonymous: boolean;
  allowMultipleResponses: boolean;
  showProgressBar: boolean;
  randomizeQuestions: boolean;
  limitResponses: boolean;
  maxResponses?: number;
  closeAt?: string;
  redirectUrl?: string;
  confirmationMessage?: string;
}

export interface FormDesign {
  theme: 'light' | 'dark' | 'custom';
  primaryColor?: string;
  backgroundColor?: string;
  fontFamily?: string;
  logo?: string;
  coverImage?: string;
  buttonStyle?: 'rounded' | 'square';
}

export interface LogicRule {
  id: string;
  questionId: string;
  condition: LogicCondition;
  action: LogicAction;
  targetQuestionId?: string;
}

export interface LogicCondition {
  operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty';
  value?: any;
}

export interface NotificationSettings {
  emailOnResponse: boolean;
  emailRecipients: string[];
  emailSubject?: string;
  emailTemplate?: string;
  webhookUrl?: string;
  webhookEvents: ('response_submitted' | 'form_closed' | 'limit_reached')[];
}

export interface IntegrationSettings {
  googleSheets?: {
    enabled: boolean;
    spreadsheetId?: string;
    sheetName?: string;
  };
  mailchimp?: {
    enabled: boolean;
    listId?: string;
    tags?: string[];
  };
  zapier?: {
    enabled: boolean;
    webhookUrl?: string;
  };
}

export interface FormStats {
  totalViews: number;
  totalStarted: number;
  totalCompleted: number;
  completionRate: number;
  averageTimeToComplete: number; // seconds
  lastResponseAt?: string;
}

export interface FormResponse {
  id: string;
  formId: string;
  status: ResponseStatus;
  answers: Answer[];
  respondent: RespondentInfo;
  metadata: ResponseMetadata;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Answer {
  questionId: string;
  questionType: QuestionType;
  value: any; // Type depends on question type
  timeToAnswer: number; // seconds
}

export interface RespondentInfo {
  id?: string;
  email?: string;
  name?: string;
  isAnonymous: boolean;
  ipAddress?: string;
  userAgent?: string;
  location?: {
    country?: string;
    city?: string;
  };
}

export interface ResponseMetadata {
  source: 'web' | 'mobile' | 'embed' | 'api';
  referrer?: string;
  utmParams?: {
    source?: string;
    medium?: string;
    campaign?: string;
  };
  device: {
    type: 'desktop' | 'mobile' | 'tablet';
    os?: string;
    browser?: string;
  };
  duration: number; // total time in seconds
}

export interface FormTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  preview: string;
  questions: Question[];
  settings: FormSettings;
  design: FormDesign;
  isPublic: boolean;
  usageCount: number;
  createdBy: string;
  createdAt: string;
}

export interface FormAnalytics {
  formId: string;
  period: {
    startDate: string;
    endDate: string;
  };
  overview: {
    totalViews: number;
    totalStarted: number;
    totalCompleted: number;
    completionRate: number;
    abandonmentRate: number;
    averageTimeToComplete: number;
  };
  questionAnalytics: QuestionAnalytics[];
  trends: TrendData[];
  dropoffPoints: DropoffPoint[];
}

export interface QuestionAnalytics {
  questionId: string;
  questionTitle: string;
  questionType: QuestionType;
  totalResponses: number;
  skipRate: number;
  averageTimeToAnswer: number;
  answerDistribution?: AnswerDistribution[];
  textResponses?: string[];
  sentiment?: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export interface AnswerDistribution {
  value: string;
  count: number;
  percentage: number;
}

export interface TrendData {
  date: string;
  views: number;
  started: number;
  completed: number;
}

export interface DropoffPoint {
  questionId: string;
  questionTitle: string;
  dropoffRate: number;
  dropoffCount: number;
}

// ============================================================================
// Forms Service
// ============================================================================

export class FormsService {
  private base: Airtable.Base;

  constructor() {
    const apiKey = process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;

    if (!apiKey || !baseId) {
      throw new Error('Missing Airtable configuration');
    }

    this.base = new Airtable({ apiKey }).base(baseId);
  }

  // ==========================================================================
  // Form Management
  // ==========================================================================

  async createForm(params: {
    title: string;
    description?: string;
    questions?: Question[];
    settings?: Partial<FormSettings>;
    design?: Partial<FormDesign>;
    createdBy: string;
  }): Promise<Form> {
    const now = new Date().toISOString();

    const defaultSettings: FormSettings = {
      isPublic: true,
      requireAuth: false,
      allowAnonymous: true,
      allowMultipleResponses: false,
      showProgressBar: true,
      randomizeQuestions: false,
      limitResponses: false,
      ...params.settings
    };

    const defaultDesign: FormDesign = {
      theme: 'light',
      buttonStyle: 'rounded',
      ...params.design
    };

    const emptyStats: FormStats = {
      totalViews: 0,
      totalStarted: 0,
      totalCompleted: 0,
      completionRate: 0,
      averageTimeToComplete: 0
    };

    const record = await this.base('Forms').create({
      title: params.title,
      description: params.description,
      status: 'draft',
      questions: JSON.stringify(params.questions || []),
      settings: JSON.stringify(defaultSettings),
      design: JSON.stringify(defaultDesign),
      logic: JSON.stringify([]),
      notifications: JSON.stringify({
        emailOnResponse: false,
        emailRecipients: [],
        webhookEvents: []
      }),
      integrations: JSON.stringify({}),
      stats: JSON.stringify(emptyStats),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatFormRecord(record);
  }

  async listForms(params?: {
    status?: FormStatus;
    createdBy?: string;
    search?: string;
    limit?: number;
  }): Promise<Form[]> {
    const filterFormulas: string[] = [];

    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }
    if (params?.createdBy) {
      filterFormulas.push(`{createdBy} = '${params.createdBy}'`);
    }
    if (params?.search) {
      filterFormulas.push(`OR(FIND('${params.search}', {title}) > 0, FIND('${params.search}', {description}) > 0)`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('Forms')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params?.limit || 100
      })
      .all();

    return records.map(record => this.formatFormRecord(record));
  }

  async getForm(formId: string): Promise<Form | null> {
    try {
      const record = await this.base('Forms').find(formId);
      return this.formatFormRecord(record);
    } catch (error) {
      return null;
    }
  }

  async updateForm(formId: string, params: {
    title?: string;
    description?: string;
    questions?: Question[];
    settings?: Partial<FormSettings>;
    design?: Partial<FormDesign>;
    logic?: LogicRule[];
    notifications?: Partial<NotificationSettings>;
    integrations?: Partial<IntegrationSettings>;
  }): Promise<Form> {
    const form = await this.getForm(formId);
    if (!form) {
      throw new Error('Form not found');
    }

    const updates: any = {
      updatedAt: new Date().toISOString()
    };

    if (params.title !== undefined) updates.title = params.title;
    if (params.description !== undefined) updates.description = params.description;
    if (params.questions !== undefined) updates.questions = JSON.stringify(params.questions);
    if (params.settings !== undefined) {
      updates.settings = JSON.stringify({ ...form.settings, ...params.settings });
    }
    if (params.design !== undefined) {
      updates.design = JSON.stringify({ ...form.design, ...params.design });
    }
    if (params.logic !== undefined) updates.logic = JSON.stringify(params.logic);
    if (params.notifications !== undefined) {
      updates.notifications = JSON.stringify({ ...form.notifications, ...params.notifications });
    }
    if (params.integrations !== undefined) {
      updates.integrations = JSON.stringify({ ...form.integrations, ...params.integrations });
    }

    const record = await this.base('Forms').update(formId, updates);
    return this.formatFormRecord(record);
  }

  async deleteForm(formId: string): Promise<void> {
    await this.base('Forms').destroy(formId);
  }

  async duplicateForm(formId: string, createdBy: string): Promise<Form> {
    const original = await this.getForm(formId);
    if (!original) {
      throw new Error('Form not found');
    }

    return this.createForm({
      title: `${original.title} (Copy)`,
      description: original.description,
      questions: original.questions,
      settings: original.settings,
      design: original.design,
      createdBy
    });
  }

  async publishForm(formId: string): Promise<Form> {
    const now = new Date().toISOString();

    const record = await this.base('Forms').update(formId, {
      status: 'published',
      publishedAt: now,
      updatedAt: now
    });

    return this.formatFormRecord(record);
  }

  async closeForm(formId: string): Promise<Form> {
    const now = new Date().toISOString();

    const record = await this.base('Forms').update(formId, {
      status: 'closed',
      closedAt: now,
      updatedAt: now
    });

    return this.formatFormRecord(record);
  }

  async updateFormStats(formId: string, stats: Partial<FormStats>): Promise<Form> {
    const form = await this.getForm(formId);
    if (!form) {
      throw new Error('Form not found');
    }

    const updatedStats = { ...form.stats, ...stats };

    // Calculate completion rate
    if (updatedStats.totalStarted > 0) {
      updatedStats.completionRate =
        (updatedStats.totalCompleted / updatedStats.totalStarted) * 100;
    }

    const record = await this.base('Forms').update(formId, {
      stats: JSON.stringify(updatedStats),
      updatedAt: new Date().toISOString()
    });

    return this.formatFormRecord(record);
  }

  // ==========================================================================
  // Response Management
  // ==========================================================================

  async submitResponse(params: {
    formId: string;
    answers: Answer[];
    respondent: RespondentInfo;
    metadata: ResponseMetadata;
  }): Promise<FormResponse> {
    const now = new Date().toISOString();

    const record = await this.base('FormResponses').create({
      formId: params.formId,
      status: 'completed',
      answers: JSON.stringify(params.answers),
      respondent: JSON.stringify(params.respondent),
      metadata: JSON.stringify(params.metadata),
      submittedAt: now,
      createdAt: now,
      updatedAt: now
    });

    // Update form stats
    const form = await this.getForm(params.formId);
    if (form) {
      await this.updateFormStats(params.formId, {
        totalCompleted: form.stats.totalCompleted + 1,
        lastResponseAt: now,
        averageTimeToComplete: form.stats.totalCompleted > 0
          ? (form.stats.averageTimeToComplete * form.stats.totalCompleted + params.metadata.duration) / (form.stats.totalCompleted + 1)
          : params.metadata.duration
      });
    }

    return this.formatResponseRecord(record);
  }

  async savePartialResponse(params: {
    formId: string;
    answers: Answer[];
    respondent: RespondentInfo;
    metadata: ResponseMetadata;
  }): Promise<FormResponse> {
    const now = new Date().toISOString();

    const record = await this.base('FormResponses').create({
      formId: params.formId,
      status: 'in_progress',
      answers: JSON.stringify(params.answers),
      respondent: JSON.stringify(params.respondent),
      metadata: JSON.stringify(params.metadata),
      createdAt: now,
      updatedAt: now
    });

    return this.formatResponseRecord(record);
  }

  async listResponses(params: {
    formId?: string;
    status?: ResponseStatus;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<FormResponse[]> {
    const filterFormulas: string[] = [];

    if (params.formId) {
      filterFormulas.push(`{formId} = '${params.formId}'`);
    }
    if (params.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }
    if (params.startDate) {
      filterFormulas.push(`{createdAt} >= '${params.startDate}'`);
    }
    if (params.endDate) {
      filterFormulas.push(`{createdAt} <= '${params.endDate}'`);
    }

    const filterByFormula = filterFormulas.length > 0
      ? `AND(${filterFormulas.join(', ')})`
      : '';

    const records = await this.base('FormResponses')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: params.limit || 1000
      })
      .all();

    return records.map(record => this.formatResponseRecord(record));
  }

  async getResponse(responseId: string): Promise<FormResponse | null> {
    try {
      const record = await this.base('FormResponses').find(responseId);
      return this.formatResponseRecord(record);
    } catch (error) {
      return null;
    }
  }

  async deleteResponse(responseId: string): Promise<void> {
    await this.base('FormResponses').destroy(responseId);
  }

  async exportResponses(formId: string, format: 'csv' | 'json' | 'xlsx'): Promise<any> {
    const responses = await this.listResponses({ formId });
    const form = await this.getForm(formId);

    if (!form) {
      throw new Error('Form not found');
    }

    // Transform responses for export
    const exportData = responses.map(response => {
      const row: any = {
        'Response ID': response.id,
        'Status': response.status,
        'Submitted At': response.submittedAt || 'Not submitted',
        'Duration (seconds)': response.metadata.duration,
        'Email': response.respondent.email || 'Anonymous',
        'Name': response.respondent.name || 'Anonymous',
        'IP Address': response.respondent.ipAddress,
        'Device': response.metadata.device.type,
        'Source': response.metadata.source
      };

      // Add answer columns
      response.answers.forEach(answer => {
        const question = form.questions.find(q => q.id === answer.questionId);
        if (question) {
          row[question.title] = answer.value;
        }
      });

      return row;
    });

    return {
      format,
      data: exportData,
      fileName: `${form.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_responses_${new Date().toISOString().split('T')[0]}.${format}`
    };
  }

  // ==========================================================================
  // Template Management
  // ==========================================================================

  async createTemplate(params: {
    name: string;
    description: string;
    category: string;
    questions: Question[];
    settings: FormSettings;
    design: FormDesign;
    isPublic: boolean;
    createdBy: string;
  }): Promise<FormTemplate> {
    const now = new Date().toISOString();

    const record = await this.base('FormTemplates').create({
      name: params.name,
      description: params.description,
      category: params.category,
      preview: '', // Would be generated from first few questions
      questions: JSON.stringify(params.questions),
      settings: JSON.stringify(params.settings),
      design: JSON.stringify(params.design),
      isPublic: params.isPublic,
      usageCount: 0,
      createdBy: params.createdBy,
      createdAt: now
    });

    return this.formatTemplateRecord(record);
  }

  async listTemplates(category?: string): Promise<FormTemplate[]> {
    const filterByFormula = category
      ? `{category} = '${category}'`
      : '';

    const records = await this.base('FormTemplates')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'usageCount', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTemplateRecord(record));
  }

  async createFormFromTemplate(templateId: string, params: {
    title: string;
    createdBy: string;
  }): Promise<Form> {
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    // Increment usage count
    await this.base('FormTemplates').update(templateId, {
      usageCount: template.usageCount + 1
    });

    return this.createForm({
      title: params.title,
      description: template.description,
      questions: template.questions,
      settings: template.settings,
      design: template.design,
      createdBy: params.createdBy
    });
  }

  async getTemplate(templateId: string): Promise<FormTemplate | null> {
    try {
      const record = await this.base('FormTemplates').find(templateId);
      return this.formatTemplateRecord(record);
    } catch (error) {
      return null;
    }
  }

  // ==========================================================================
  // Analytics
  // ==========================================================================

  async getFormAnalytics(formId: string, params: {
    startDate: string;
    endDate: string;
  }): Promise<FormAnalytics> {
    const form = await this.getForm(formId);
    if (!form) {
      throw new Error('Form not found');
    }

    const responses = await this.listResponses({
      formId,
      startDate: params.startDate,
      endDate: params.endDate
    });

    const completedResponses = responses.filter(r => r.status === 'completed');
    const abandonedResponses = responses.filter(r => r.status === 'abandoned');

    // Calculate overview metrics
    const overview = {
      totalViews: form.stats.totalViews,
      totalStarted: form.stats.totalStarted,
      totalCompleted: completedResponses.length,
      completionRate: form.stats.totalStarted > 0
        ? (completedResponses.length / form.stats.totalStarted) * 100
        : 0,
      abandonmentRate: form.stats.totalStarted > 0
        ? (abandonedResponses.length / form.stats.totalStarted) * 100
        : 0,
      averageTimeToComplete: form.stats.averageTimeToComplete
    };

    // Calculate question analytics
    const questionAnalytics: QuestionAnalytics[] = form.questions.map(question => {
      const questionResponses = completedResponses
        .map(r => r.answers.find(a => a.questionId === question.id))
        .filter(a => a !== undefined);

      const totalResponses = questionResponses.length;
      const skipRate = completedResponses.length > 0
        ? ((completedResponses.length - totalResponses) / completedResponses.length) * 100
        : 0;

      const averageTimeToAnswer = totalResponses > 0
        ? questionResponses.reduce((sum, a) => sum + (a?.timeToAnswer || 0), 0) / totalResponses
        : 0;

      // Calculate answer distribution for choice questions
      let answerDistribution: AnswerDistribution[] | undefined;
      if (['dropdown', 'multiple_choice', 'checkboxes'].includes(question.type)) {
        const answerCounts: Record<string, number> = {};
        questionResponses.forEach(answer => {
          const value = String(answer?.value || '');
          answerCounts[value] = (answerCounts[value] || 0) + 1;
        });

        answerDistribution = Object.entries(answerCounts).map(([value, count]) => ({
          value,
          count,
          percentage: (count / totalResponses) * 100
        }));
      }

      return {
        questionId: question.id,
        questionTitle: question.title,
        questionType: question.type,
        totalResponses,
        skipRate,
        averageTimeToAnswer,
        answerDistribution
      };
    });

    // Calculate trends (mock data for now)
    const trends: TrendData[] = [];
    const daysDiff = Math.ceil(
      (new Date(params.endDate).getTime() - new Date(params.startDate).getTime()) / (1000 * 60 * 60 * 24)
    );

    for (let i = 0; i <= Math.min(daysDiff, 30); i++) {
      const date = new Date(params.startDate);
      date.setDate(date.getDate() + i);
      trends.push({
        date: date.toISOString().split('T')[0],
        views: Math.floor(Math.random() * 100),
        started: Math.floor(Math.random() * 80),
        completed: Math.floor(Math.random() * 60)
      });
    }

    // Calculate dropoff points
    const dropoffPoints: DropoffPoint[] = [];
    let previousCount = completedResponses.length;

    form.questions.forEach((question, index) => {
      const answeredCount = completedResponses.filter(r =>
        r.answers.some(a => a.questionId === question.id)
      ).length;

      const dropoffCount = previousCount - answeredCount;
      if (dropoffCount > 0) {
        dropoffPoints.push({
          questionId: question.id,
          questionTitle: question.title,
          dropoffRate: (dropoffCount / previousCount) * 100,
          dropoffCount
        });
      }

      previousCount = answeredCount;
    });

    return {
      formId,
      period: {
        startDate: params.startDate,
        endDate: params.endDate
      },
      overview,
      questionAnalytics,
      trends,
      dropoffPoints
    };
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private formatFormRecord(record: any): Form {
    return {
      id: record.id,
      title: record.fields.title,
      description: record.fields.description,
      status: record.fields.status,
      questions: JSON.parse(record.fields.questions || '[]'),
      settings: JSON.parse(record.fields.settings || '{}'),
      design: JSON.parse(record.fields.design || '{}'),
      logic: JSON.parse(record.fields.logic || '[]'),
      notifications: JSON.parse(record.fields.notifications || '{}'),
      integrations: JSON.parse(record.fields.integrations || '{}'),
      stats: JSON.parse(record.fields.stats || '{}'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      publishedAt: record.fields.publishedAt,
      closedAt: record.fields.closedAt
    };
  }

  private formatResponseRecord(record: any): FormResponse {
    return {
      id: record.id,
      formId: record.fields.formId,
      status: record.fields.status,
      answers: JSON.parse(record.fields.answers || '[]'),
      respondent: JSON.parse(record.fields.respondent || '{}'),
      metadata: JSON.parse(record.fields.metadata || '{}'),
      submittedAt: record.fields.submittedAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatTemplateRecord(record: any): FormTemplate {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      category: record.fields.category,
      preview: record.fields.preview,
      questions: JSON.parse(record.fields.questions || '[]'),
      settings: JSON.parse(record.fields.settings || '{}'),
      design: JSON.parse(record.fields.design || '{}'),
      isPublic: record.fields.isPublic,
      usageCount: record.fields.usageCount,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt
    };
  }
}

export const formsService = new FormsService();
