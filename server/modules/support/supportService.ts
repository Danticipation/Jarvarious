import Airtable from 'airtable';

// Initialize Airtable
const apiKey = process.env.AIRTABLE_API_KEY || '';
const baseId = process.env.AIRTABLE_BASE_ID || '';
const base = new Airtable({ apiKey }).base(baseId);

// Types
export type TicketStatus = 'new' | 'open' | 'pending' | 'on-hold' | 'resolved' | 'closed' | 'reopened';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent' | 'critical';
export type TicketCategory =
  | 'technical'
  | 'billing'
  | 'account'
  | 'feature-request'
  | 'bug'
  | 'question'
  | 'complaint'
  | 'other';
export type TicketChannel = 'email' | 'phone' | 'chat' | 'web' | 'social' | 'api';
export type SLASeverity = 'low' | 'medium' | 'high' | 'critical';
export type SLAStatus = 'met' | 'at-risk' | 'breached';

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  channel: TicketChannel;
  customerId?: string;
  customerEmail: string;
  customerName?: string;
  assignedTo?: string;
  assignedTeam?: string;
  tags: string[];
  slaId?: string;
  slaDueDate?: string;
  slaStatus?: SLAStatus;
  firstResponseAt?: string;
  firstResponseDuration?: number; // minutes
  resolutionAt?: string;
  resolutionDuration?: number; // minutes
  lastActivityAt: string;
  responseCount: number;
  reopenCount: number;
  satisfactionScore?: number; // 1-5
  relatedTickets: string[];
  customFields: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface TicketResponse {
  id: string;
  ticketId: string;
  message: string;
  isInternal: boolean;
  isAutomated: boolean;
  agentId?: string;
  agentName?: string;
  attachments: string[];
  createdAt: string;
}

export interface SLA {
  id: string;
  name: string;
  description?: string;
  severity: SLASeverity;
  firstResponseTime: number; // minutes
  resolutionTime: number; // minutes
  businessHoursOnly: boolean;
  conditions: {
    priority?: TicketPriority[];
    category?: TicketCategory[];
    tags?: string[];
  };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AutoAssignmentRule {
  id: string;
  name: string;
  priority: number;
  isActive: boolean;
  conditions: {
    category?: TicketCategory[];
    priority?: TicketPriority[];
    channel?: TicketChannel[];
    tags?: string[];
    keywords?: string[];
  };
  action: {
    assignToAgent?: string;
    assignToTeam?: string;
    addTags?: string[];
    setPriority?: TicketPriority;
  };
  createdAt: string;
  updatedAt: string;
}

export interface EscalationRule {
  id: string;
  name: string;
  isActive: boolean;
  conditions: {
    status?: TicketStatus[];
    priority?: TicketPriority[];
    noResponseMinutes?: number;
    slaBreached?: boolean;
    reopenCount?: number;
  };
  action: {
    escalateToAgent?: string;
    escalateToTeam?: string;
    setPriority?: TicketPriority;
    addTags?: string[];
    notifyEmails?: string[];
  };
  createdAt: string;
  updatedAt: string;
}

export interface TicketTemplate {
  id: string;
  name: string;
  category: TicketCategory;
  subject: string;
  description: string;
  priority: TicketPriority;
  tags: string[];
  assignToTeam?: string;
  isPublic: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SatisfactionSurvey {
  id: string;
  ticketId: string;
  customerId: string;
  score: number; // 1-5
  comment?: string;
  helpful: boolean;
  wouldRecommend: boolean;
  createdAt: string;
}

export interface TicketStats {
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  avgFirstResponseTime: number; // minutes
  avgResolutionTime: number; // minutes
  slaComplianceRate: number; // 0-100%
  avgSatisfactionScore: number; // 1-5
  ticketsByPriority: Record<TicketPriority, number>;
  ticketsByCategory: Record<TicketCategory, number>;
  ticketsByStatus: Record<TicketStatus, number>;
}

class SupportService {
  private base = base;

  // Ticket Management
  async createTicket(params: {
    subject: string;
    description: string;
    customerEmail: string;
    customerName?: string;
    customerId?: string;
    priority?: TicketPriority;
    category?: TicketCategory;
    channel?: TicketChannel;
    tags?: string[];
    assignedTo?: string;
    assignedTeam?: string;
    customFields?: Record<string, any>;
    createdBy: string;
  }): Promise<Ticket> {
    const ticketNumber = this.generateTicketNumber();
    const now = new Date().toISOString();

    // Determine SLA based on priority and category
    const sla = await this.findMatchingSLA(params.priority || 'normal', params.category || 'question');

    const record = await this.base('SupportTickets').create({
      ticketNumber,
      subject: params.subject,
      description: params.description,
      status: 'new',
      priority: params.priority || 'normal',
      category: params.category || 'question',
      channel: params.channel || 'web',
      customerEmail: params.customerEmail,
      customerName: params.customerName,
      customerId: params.customerId,
      assignedTo: params.assignedTo,
      assignedTeam: params.assignedTeam,
      tags: params.tags || [],
      slaId: sla?.id,
      slaDueDate: sla ? this.calculateSLADueDate(sla.resolutionTime) : undefined,
      slaStatus: sla ? 'met' : undefined,
      lastActivityAt: now,
      responseCount: 0,
      reopenCount: 0,
      relatedTickets: [],
      customFields: params.customFields || {},
      createdAt: now,
      updatedAt: now,
      createdBy: params.createdBy,
    });

    return this.formatTicketRecord(record);
  }

  async getTicket(ticketId: string): Promise<Ticket | null> {
    try {
      const record = await this.base('SupportTickets').find(ticketId);
      return this.formatTicketRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listTickets(filters: {
    status?: TicketStatus;
    priority?: TicketPriority;
    category?: TicketCategory;
    assignedTo?: string;
    assignedTeam?: string;
    customerId?: string;
    slaStatus?: SLAStatus;
    createdAfter?: string;
    limit?: number;
  }): Promise<Ticket[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.priority) conditions.push(`{priority} = '${filters.priority}'`);
    if (filters.category) conditions.push(`{category} = '${filters.category}'`);
    if (filters.assignedTo) conditions.push(`{assignedTo} = '${filters.assignedTo}'`);
    if (filters.assignedTeam) conditions.push(`{assignedTeam} = '${filters.assignedTeam}'`);
    if (filters.customerId) conditions.push(`{customerId} = '${filters.customerId}'`);
    if (filters.slaStatus) conditions.push(`{slaStatus} = '${filters.slaStatus}'`);
    if (filters.createdAfter) conditions.push(`IS_AFTER({createdAt}, '${filters.createdAfter}')`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('SupportTickets')
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatTicketRecord(record));
  }

  async updateTicket(
    ticketId: string,
    updates: Partial<{
      subject: string;
      description: string;
      status: TicketStatus;
      priority: TicketPriority;
      category: TicketCategory;
      assignedTo: string;
      assignedTeam: string;
      tags: string[];
      customFields: Record<string, any>;
    }>
  ): Promise<Ticket> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };

    const record = await this.base('SupportTickets').update(ticketId, updateData);
    return this.formatTicketRecord(record);
  }

  async updateTicketStatus(ticketId: string, status: TicketStatus): Promise<Ticket> {
    const now = new Date().toISOString();
    const ticket = await this.getTicket(ticketId);
    if (!ticket) throw new Error('Ticket not found');

    const updateData: any = {
      status,
      updatedAt: now,
      lastActivityAt: now,
    };

    // Track resolution
    if (status === 'resolved' && !ticket.resolutionAt) {
      updateData.resolutionAt = now;
      updateData.resolutionDuration = this.calculateDuration(ticket.createdAt, now);
      updateData.slaStatus = this.checkSLAStatus(ticket, now, 'resolution');
    }

    // Track reopen
    if (status === 'reopened') {
      updateData.reopenCount = ticket.reopenCount + 1;
    }

    const record = await this.base('SupportTickets').update(ticketId, updateData);
    return this.formatTicketRecord(record);
  }

  async assignTicket(
    ticketId: string,
    params: {
      assignedTo?: string;
      assignedTeam?: string;
    }
  ): Promise<Ticket> {
    const updateData: any = {
      assignedTo: params.assignedTo,
      assignedTeam: params.assignedTeam,
      updatedAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
    };

    const record = await this.base('SupportTickets').update(ticketId, updateData);
    return this.formatTicketRecord(record);
  }

  async deleteTicket(ticketId: string): Promise<void> {
    await this.base('SupportTickets').destroy(ticketId);
  }

  // Response Management
  async addResponse(params: {
    ticketId: string;
    message: string;
    isInternal?: boolean;
    agentId?: string;
    agentName?: string;
    attachments?: string[];
  }): Promise<TicketResponse> {
    const now = new Date().toISOString();
    const ticket = await this.getTicket(params.ticketId);
    if (!ticket) throw new Error('Ticket not found');

    const record = await this.base('TicketResponses').create({
      ticketId: params.ticketId,
      message: params.message,
      isInternal: params.isInternal || false,
      isAutomated: false,
      agentId: params.agentId,
      agentName: params.agentName,
      attachments: params.attachments || [],
      createdAt: now,
    });

    // Update ticket
    const updateData: any = {
      responseCount: ticket.responseCount + 1,
      lastActivityAt: now,
      updatedAt: now,
    };

    // Track first response
    if (!ticket.firstResponseAt && !params.isInternal) {
      updateData.firstResponseAt = now;
      updateData.firstResponseDuration = this.calculateDuration(ticket.createdAt, now);
      updateData.slaStatus = this.checkSLAStatus(ticket, now, 'firstResponse');
    }

    // Update status if new
    if (ticket.status === 'new') {
      updateData.status = 'open';
    }

    await this.base('SupportTickets').update(params.ticketId, updateData);

    return this.formatResponseRecord(record);
  }

  async listResponses(ticketId: string, includeInternal = false): Promise<TicketResponse[]> {
    let filterFormula = `{ticketId} = '${ticketId}'`;
    if (!includeInternal) {
      filterFormula = `AND({ticketId} = '${ticketId}', {isInternal} = FALSE())`;
    }

    const records = await this.base('TicketResponses')
      .select({
        filterByFormula,
        sort: [{ field: 'createdAt', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatResponseRecord(record));
  }

  // SLA Management
  async createSLA(params: {
    name: string;
    description?: string;
    severity: SLASeverity;
    firstResponseTime: number;
    resolutionTime: number;
    businessHoursOnly?: boolean;
    conditions?: {
      priority?: TicketPriority[];
      category?: TicketCategory[];
      tags?: string[];
    };
  }): Promise<SLA> {
    const now = new Date().toISOString();

    const record = await this.base('SLAPolicies').create({
      name: params.name,
      description: params.description,
      severity: params.severity,
      firstResponseTime: params.firstResponseTime,
      resolutionTime: params.resolutionTime,
      businessHoursOnly: params.businessHoursOnly || false,
      conditions: params.conditions || {},
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatSLARecord(record);
  }

  async listSLAs(filters: { isActive?: boolean }): Promise<SLA[]> {
    let filterFormula = '';
    if (filters.isActive !== undefined) {
      filterFormula = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
    }

    const records = await this.base('SLAPolicies')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'severity', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatSLARecord(record));
  }

  async updateSLA(slaId: string, updates: Partial<SLA>): Promise<SLA> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const record = await this.base('SLAPolicies').update(slaId, updateData);
    return this.formatSLARecord(record);
  }

  // Auto-Assignment Rules
  async createAutoAssignmentRule(params: {
    name: string;
    priority: number;
    conditions: AutoAssignmentRule['conditions'];
    action: AutoAssignmentRule['action'];
  }): Promise<AutoAssignmentRule> {
    const now = new Date().toISOString();

    const record = await this.base('AutoAssignmentRules').create({
      name: params.name,
      priority: params.priority,
      isActive: true,
      conditions: params.conditions,
      action: params.action,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatAutoAssignmentRuleRecord(record);
  }

  async listAutoAssignmentRules(): Promise<AutoAssignmentRule[]> {
    const records = await this.base('AutoAssignmentRules')
      .select({
        filterByFormula: '{isActive} = TRUE()',
        sort: [{ field: 'priority', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatAutoAssignmentRuleRecord(record));
  }

  async applyAutoAssignmentRules(ticketId: string): Promise<Ticket> {
    const ticket = await this.getTicket(ticketId);
    if (!ticket) throw new Error('Ticket not found');

    const rules = await this.listAutoAssignmentRules();

    for (const rule of rules) {
      if (this.matchesRuleConditions(ticket, rule.conditions)) {
        const updates: any = {};
        if (rule.action.assignToAgent) updates.assignedTo = rule.action.assignToAgent;
        if (rule.action.assignToTeam) updates.assignedTeam = rule.action.assignToTeam;
        if (rule.action.setPriority) updates.priority = rule.action.setPriority;
        if (rule.action.addTags) updates.tags = [...ticket.tags, ...rule.action.addTags];

        if (Object.keys(updates).length > 0) {
          return await this.updateTicket(ticketId, updates);
        }
      }
    }

    return ticket;
  }

  // Escalation Rules
  async createEscalationRule(params: {
    name: string;
    conditions: EscalationRule['conditions'];
    action: EscalationRule['action'];
  }): Promise<EscalationRule> {
    const now = new Date().toISOString();

    const record = await this.base('EscalationRules').create({
      name: params.name,
      isActive: true,
      conditions: params.conditions,
      action: params.action,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatEscalationRuleRecord(record);
  }

  async listEscalationRules(): Promise<EscalationRule[]> {
    const records = await this.base('EscalationRules')
      .select({
        filterByFormula: '{isActive} = TRUE()',
      })
      .all();

    return records.map(record => this.formatEscalationRuleRecord(record));
  }

  async checkEscalations(): Promise<number> {
    const openTickets = await this.listTickets({ status: 'open' });
    const rules = await this.listEscalationRules();
    let escalatedCount = 0;

    for (const ticket of openTickets) {
      for (const rule of rules) {
        if (this.matchesEscalationConditions(ticket, rule.conditions)) {
          await this.escalateTicket(ticket.id, rule.action);
          escalatedCount++;
          break; // Apply only first matching rule
        }
      }
    }

    return escalatedCount;
  }

  private async escalateTicket(ticketId: string, action: EscalationRule['action']): Promise<void> {
    const ticket = await this.getTicket(ticketId);
    if (!ticket) return;

    const updates: any = {};
    if (action.escalateToAgent) updates.assignedTo = action.escalateToAgent;
    if (action.escalateToTeam) updates.assignedTeam = action.escalateToTeam;
    if (action.setPriority) updates.priority = action.setPriority;
    if (action.addTags) updates.tags = [...ticket.tags, ...action.addTags];

    if (Object.keys(updates).length > 0) {
      await this.updateTicket(ticketId, updates);
    }

    // Note: Email notifications would be sent here in production
    if (action.notifyEmails && action.notifyEmails.length > 0) {
      console.log(`Escalation notification would be sent to: ${action.notifyEmails.join(', ')}`);
    }
  }

  // Templates
  async createTemplate(params: {
    name: string;
    category: TicketCategory;
    subject: string;
    description: string;
    priority?: TicketPriority;
    tags?: string[];
    assignToTeam?: string;
    isPublic?: boolean;
  }): Promise<TicketTemplate> {
    const now = new Date().toISOString();

    const record = await this.base('TicketTemplates').create({
      name: params.name,
      category: params.category,
      subject: params.subject,
      description: params.description,
      priority: params.priority || 'normal',
      tags: params.tags || [],
      assignToTeam: params.assignToTeam,
      isPublic: params.isPublic || false,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatTemplateRecord(record);
  }

  async listTemplates(filters: { category?: TicketCategory; isPublic?: boolean }): Promise<TicketTemplate[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.category) conditions.push(`{category} = '${filters.category}'`);
    if (filters.isPublic !== undefined) {
      conditions.push(`{isPublic} = ${filters.isPublic ? 'TRUE()' : 'FALSE()'}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('TicketTemplates')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'usageCount', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatTemplateRecord(record));
  }

  async applyTemplate(
    templateId: string,
    ticketData: {
      customerEmail: string;
      customerName?: string;
      customerId?: string;
      channel?: TicketChannel;
      createdBy: string;
    }
  ): Promise<Ticket> {
    const template = await this.getTemplate(templateId);
    if (!template) throw new Error('Template not found');

    // Increment usage count
    await this.base('TicketTemplates').update(templateId, {
      usageCount: template.usageCount + 1,
    });

    // Create ticket from template
    return await this.createTicket({
      subject: template.subject,
      description: template.description,
      category: template.category,
      priority: template.priority,
      tags: template.tags,
      assignedTeam: template.assignToTeam,
      customerEmail: ticketData.customerEmail,
      customerName: ticketData.customerName,
      customerId: ticketData.customerId,
      channel: ticketData.channel,
      createdBy: ticketData.createdBy,
    });
  }

  private async getTemplate(templateId: string): Promise<TicketTemplate | null> {
    try {
      const record = await this.base('TicketTemplates').find(templateId);
      return this.formatTemplateRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  // Satisfaction Surveys
  async createSatisfactionSurvey(params: {
    ticketId: string;
    customerId: string;
    score: number;
    comment?: string;
    helpful: boolean;
    wouldRecommend: boolean;
  }): Promise<SatisfactionSurvey> {
    const now = new Date().toISOString();

    const record = await this.base('SatisfactionSurveys').create({
      ticketId: params.ticketId,
      customerId: params.customerId,
      score: params.score,
      comment: params.comment,
      helpful: params.helpful,
      wouldRecommend: params.wouldRecommend,
      createdAt: now,
    });

    // Update ticket satisfaction score
    await this.base('SupportTickets').update(params.ticketId, {
      satisfactionScore: params.score,
    });

    return this.formatSatisfactionSurveyRecord(record);
  }

  async getSurveysByTicket(ticketId: string): Promise<SatisfactionSurvey[]> {
    const records = await this.base('SatisfactionSurveys')
      .select({
        filterByFormula: `{ticketId} = '${ticketId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatSatisfactionSurveyRecord(record));
  }

  // Statistics
  async getTicketStats(filters: {
    startDate?: string;
    endDate?: string;
    assignedTo?: string;
    assignedTeam?: string;
  }): Promise<TicketStats> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.startDate) conditions.push(`IS_AFTER({createdAt}, '${filters.startDate}')`);
    if (filters.endDate) conditions.push(`IS_BEFORE({createdAt}, '${filters.endDate}')`);
    if (filters.assignedTo) conditions.push(`{assignedTo} = '${filters.assignedTo}'`);
    if (filters.assignedTeam) conditions.push(`{assignedTeam} = '${filters.assignedTeam}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('SupportTickets')
      .select({
        filterByFormula: filterFormula || undefined,
      })
      .all();

    const tickets = records.map(record => this.formatTicketRecord(record));

    // Calculate stats
    const totalTickets = tickets.length;
    const openTickets = tickets.filter(t =>
      ['new', 'open', 'pending', 'on-hold', 'reopened'].includes(t.status)
    ).length;
    const resolvedTickets = tickets.filter(t => t.status === 'resolved').length;
    const closedTickets = tickets.filter(t => t.status === 'closed').length;

    const ticketsWithFirstResponse = tickets.filter(t => t.firstResponseDuration);
    const avgFirstResponseTime =
      ticketsWithFirstResponse.length > 0
        ? ticketsWithFirstResponse.reduce((sum, t) => sum + (t.firstResponseDuration || 0), 0) /
          ticketsWithFirstResponse.length
        : 0;

    const ticketsWithResolution = tickets.filter(t => t.resolutionDuration);
    const avgResolutionTime =
      ticketsWithResolution.length > 0
        ? ticketsWithResolution.reduce((sum, t) => sum + (t.resolutionDuration || 0), 0) / ticketsWithResolution.length
        : 0;

    const ticketsWithSLA = tickets.filter(t => t.slaStatus);
    const slaMetCount = ticketsWithSLA.filter(t => t.slaStatus === 'met').length;
    const slaComplianceRate = ticketsWithSLA.length > 0 ? (slaMetCount / ticketsWithSLA.length) * 100 : 0;

    const ticketsWithSatisfaction = tickets.filter(t => t.satisfactionScore);
    const avgSatisfactionScore =
      ticketsWithSatisfaction.length > 0
        ? ticketsWithSatisfaction.reduce((sum, t) => sum + (t.satisfactionScore || 0), 0) /
          ticketsWithSatisfaction.length
        : 0;

    // Count by priority
    const ticketsByPriority: Record<TicketPriority, number> = {
      low: tickets.filter(t => t.priority === 'low').length,
      normal: tickets.filter(t => t.priority === 'normal').length,
      high: tickets.filter(t => t.priority === 'high').length,
      urgent: tickets.filter(t => t.priority === 'urgent').length,
      critical: tickets.filter(t => t.priority === 'critical').length,
    };

    // Count by category
    const ticketsByCategory: Record<TicketCategory, number> = {
      technical: tickets.filter(t => t.category === 'technical').length,
      billing: tickets.filter(t => t.category === 'billing').length,
      account: tickets.filter(t => t.category === 'account').length,
      'feature-request': tickets.filter(t => t.category === 'feature-request').length,
      bug: tickets.filter(t => t.category === 'bug').length,
      question: tickets.filter(t => t.category === 'question').length,
      complaint: tickets.filter(t => t.category === 'complaint').length,
      other: tickets.filter(t => t.category === 'other').length,
    };

    // Count by status
    const ticketsByStatus: Record<TicketStatus, number> = {
      new: tickets.filter(t => t.status === 'new').length,
      open: tickets.filter(t => t.status === 'open').length,
      pending: tickets.filter(t => t.status === 'pending').length,
      'on-hold': tickets.filter(t => t.status === 'on-hold').length,
      resolved: tickets.filter(t => t.status === 'resolved').length,
      closed: tickets.filter(t => t.status === 'closed').length,
      reopened: tickets.filter(t => t.status === 'reopened').length,
    };

    return {
      totalTickets,
      openTickets,
      resolvedTickets,
      closedTickets,
      avgFirstResponseTime,
      avgResolutionTime,
      slaComplianceRate,
      avgSatisfactionScore,
      ticketsByPriority,
      ticketsByCategory,
      ticketsByStatus,
    };
  }

  // Helper methods
  private generateTicketNumber(): string {
    const prefix = 'TKT';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }

  private async findMatchingSLA(priority: TicketPriority, category: TicketCategory): Promise<SLA | null> {
    const slas = await this.listSLAs({ isActive: true });

    for (const sla of slas) {
      const conditions = sla.conditions;
      if (
        (!conditions.priority || conditions.priority.includes(priority)) &&
        (!conditions.category || conditions.category.includes(category))
      ) {
        return sla;
      }
    }

    return null;
  }

  private calculateSLADueDate(minutes: number): string {
    const dueDate = new Date();
    dueDate.setMinutes(dueDate.getMinutes() + minutes);
    return dueDate.toISOString();
  }

  private calculateDuration(startDate: string, endDate: string): number {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return Math.round((end - start) / 1000 / 60); // minutes
  }

  private checkSLAStatus(ticket: Ticket, currentTime: string, type: 'firstResponse' | 'resolution'): SLAStatus {
    if (!ticket.slaId || !ticket.slaDueDate) return 'met';

    const dueTime = new Date(ticket.slaDueDate).getTime();
    const current = new Date(currentTime).getTime();
    const timeDiff = dueTime - current;

    if (timeDiff < 0) return 'breached';
    if (timeDiff < 30 * 60 * 1000) return 'at-risk'; // 30 minutes
    return 'met';
  }

  private matchesRuleConditions(ticket: Ticket, conditions: AutoAssignmentRule['conditions']): boolean {
    if (conditions.category && !conditions.category.includes(ticket.category)) return false;
    if (conditions.priority && !conditions.priority.includes(ticket.priority)) return false;
    if (conditions.channel && !conditions.channel.includes(ticket.channel)) return false;
    if (conditions.tags && !conditions.tags.some(tag => ticket.tags.includes(tag))) return false;
    if (conditions.keywords) {
      const text = `${ticket.subject} ${ticket.description}`.toLowerCase();
      if (!conditions.keywords.some(keyword => text.includes(keyword.toLowerCase()))) return false;
    }
    return true;
  }

  private matchesEscalationConditions(ticket: Ticket, conditions: EscalationRule['conditions']): boolean {
    if (conditions.status && !conditions.status.includes(ticket.status)) return false;
    if (conditions.priority && !conditions.priority.includes(ticket.priority)) return false;
    if (conditions.slaBreached && ticket.slaStatus !== 'breached') return false;
    if (conditions.reopenCount !== undefined && ticket.reopenCount < conditions.reopenCount) return false;
    if (conditions.noResponseMinutes) {
      const lastActivity = new Date(ticket.lastActivityAt).getTime();
      const now = Date.now();
      const minutesSinceActivity = (now - lastActivity) / 1000 / 60;
      if (minutesSinceActivity < conditions.noResponseMinutes) return false;
    }
    return true;
  }

  // Format methods
  private formatTicketRecord(record: any): Ticket {
    return {
      id: record.id,
      ticketNumber: record.fields.ticketNumber,
      subject: record.fields.subject,
      description: record.fields.description,
      status: record.fields.status,
      priority: record.fields.priority,
      category: record.fields.category,
      channel: record.fields.channel,
      customerId: record.fields.customerId,
      customerEmail: record.fields.customerEmail,
      customerName: record.fields.customerName,
      assignedTo: record.fields.assignedTo,
      assignedTeam: record.fields.assignedTeam,
      tags: record.fields.tags || [],
      slaId: record.fields.slaId,
      slaDueDate: record.fields.slaDueDate,
      slaStatus: record.fields.slaStatus,
      firstResponseAt: record.fields.firstResponseAt,
      firstResponseDuration: record.fields.firstResponseDuration,
      resolutionAt: record.fields.resolutionAt,
      resolutionDuration: record.fields.resolutionDuration,
      lastActivityAt: record.fields.lastActivityAt,
      responseCount: record.fields.responseCount || 0,
      reopenCount: record.fields.reopenCount || 0,
      satisfactionScore: record.fields.satisfactionScore,
      relatedTickets: record.fields.relatedTickets || [],
      customFields: record.fields.customFields || {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      createdBy: record.fields.createdBy,
    };
  }

  private formatResponseRecord(record: any): TicketResponse {
    return {
      id: record.id,
      ticketId: record.fields.ticketId,
      message: record.fields.message,
      isInternal: record.fields.isInternal || false,
      isAutomated: record.fields.isAutomated || false,
      agentId: record.fields.agentId,
      agentName: record.fields.agentName,
      attachments: record.fields.attachments || [],
      createdAt: record.fields.createdAt,
    };
  }

  private formatSLARecord(record: any): SLA {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      severity: record.fields.severity,
      firstResponseTime: record.fields.firstResponseTime,
      resolutionTime: record.fields.resolutionTime,
      businessHoursOnly: record.fields.businessHoursOnly || false,
      conditions: record.fields.conditions || {},
      isActive: record.fields.isActive || false,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatAutoAssignmentRuleRecord(record: any): AutoAssignmentRule {
    return {
      id: record.id,
      name: record.fields.name,
      priority: record.fields.priority,
      isActive: record.fields.isActive || false,
      conditions: record.fields.conditions || {},
      action: record.fields.action || {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatEscalationRuleRecord(record: any): EscalationRule {
    return {
      id: record.id,
      name: record.fields.name,
      isActive: record.fields.isActive || false,
      conditions: record.fields.conditions || {},
      action: record.fields.action || {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatTemplateRecord(record: any): TicketTemplate {
    return {
      id: record.id,
      name: record.fields.name,
      category: record.fields.category,
      subject: record.fields.subject,
      description: record.fields.description,
      priority: record.fields.priority,
      tags: record.fields.tags || [],
      assignToTeam: record.fields.assignToTeam,
      isPublic: record.fields.isPublic || false,
      usageCount: record.fields.usageCount || 0,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatSatisfactionSurveyRecord(record: any): SatisfactionSurvey {
    return {
      id: record.id,
      ticketId: record.fields.ticketId,
      customerId: record.fields.customerId,
      score: record.fields.score,
      comment: record.fields.comment,
      helpful: record.fields.helpful || false,
      wouldRecommend: record.fields.wouldRecommend || false,
      createdAt: record.fields.createdAt,
    };
  }
}

export const supportService = new SupportService();
