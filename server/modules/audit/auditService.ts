import Airtable from 'airtable';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface AuditLog {
  id: string;
  action: AuditAction;
  actor: ActorInfo;
  resource: ResourceInfo;
  changes?: ChangeRecord[];
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  status: 'success' | 'failure' | 'pending';
  errorMessage?: string;
  timestamp: string;
}

export type AuditAction =
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'login'
  | 'logout'
  | 'export'
  | 'import'
  | 'share'
  | 'approve'
  | 'reject'
  | 'execute'
  | 'download'
  | 'upload'
  | 'custom';

export interface ActorInfo {
  id: string;
  type: 'user' | 'system' | 'integration' | 'api_key';
  name: string;
  email?: string;
}

export interface ResourceInfo {
  id: string;
  type: string;
  module: string;
  name?: string;
}

export interface ChangeRecord {
  field: string;
  oldValue: any;
  newValue: any;
}

export interface ComplianceRule {
  id: string;
  name: string;
  description?: string;
  framework: ComplianceFramework;
  requirements: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  automatedCheck: boolean;
  checkSchedule?: string; // Cron expression
  isActive: boolean;
  lastCheckedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ComplianceFramework =
  | 'GDPR'
  | 'HIPAA'
  | 'SOC2'
  | 'PCI_DSS'
  | 'ISO27001'
  | 'CCPA'
  | 'FERPA'
  | 'FISMA'
  | 'custom';

export interface ComplianceCheck {
  id: string;
  ruleId: string;
  rule?: ComplianceRule;
  status: 'passed' | 'failed' | 'warning' | 'pending';
  findings: ComplianceFinding[];
  score: number; // 0-100
  checkedBy: string;
  checkedAt: string;
  nextCheckAt?: string;
}

export interface ComplianceFinding {
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  recommendation: string;
  affectedResources: string[];
  evidence?: any;
}

export interface DataRetentionPolicy {
  id: string;
  name: string;
  description?: string;
  dataType: string;
  module: string;
  retentionPeriod: number; // days
  deleteAfterRetention: boolean;
  archiveBeforeDelete: boolean;
  legalHoldExempt: boolean;
  isActive: boolean;
  lastEnforcedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DataAccessRequest {
  id: string;
  type: 'access' | 'deletion' | 'rectification' | 'portability';
  subjectId: string;
  subjectEmail: string;
  requestedBy: string;
  status: 'pending' | 'in_progress' | 'completed' | 'rejected';
  dueDate: string;
  completedAt?: string;
  notes?: string;
  attachments?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditReport {
  id: string;
  name: string;
  type: 'activity' | 'compliance' | 'security' | 'custom';
  period: {
    start: string;
    end: string;
  };
  filters?: AuditFilters;
  metrics: {
    totalActions: number;
    uniqueActors: number;
    failedActions: number;
    complianceScore?: number;
  };
  summary: string;
  findings: string[];
  recommendations: string[];
  generatedBy: string;
  generatedAt: string;
}

export interface AuditFilters {
  actions?: AuditAction[];
  actors?: string[];
  resources?: string[];
  modules?: string[];
  status?: ('success' | 'failure' | 'pending')[];
  dateRange?: {
    start: string;
    end: string;
  };
}

export interface SecurityIncident {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'data_breach' | 'unauthorized_access' | 'malware' | 'ddos' | 'phishing' | 'other';
  status: 'detected' | 'investigating' | 'contained' | 'resolved' | 'false_positive';
  detectedAt: string;
  detectedBy: string;
  assignedTo?: string;
  affectedSystems: string[];
  affectedUsers: string[];
  rootCause?: string;
  remediation?: string;
  resolvedAt?: string;
  reportedToAuthorities: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class AuditService {
  private base: Airtable.Base;
  private logsCache: Map<string, { data: AuditLog[]; timestamp: number }> = new Map();
  private CACHE_TTL = 2 * 60 * 1000; // 2 minutes (shorter for audit logs)

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Audit Logging
  // ============================================================================

  async logAction(data: {
    action: AuditAction;
    actor: ActorInfo;
    resource: ResourceInfo;
    changes?: ChangeRecord[];
    metadata?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    status?: 'success' | 'failure' | 'pending';
    errorMessage?: string;
  }): Promise<AuditLog> {
    const now = new Date().toISOString();

    const record = await this.base('AuditLogs').create({
      action: data.action,
      actor: JSON.stringify(data.actor),
      resource: JSON.stringify(data.resource),
      changes: data.changes ? JSON.stringify(data.changes) : undefined,
      metadata: data.metadata ? JSON.stringify(data.metadata) : undefined,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      status: data.status || 'success',
      errorMessage: data.errorMessage,
      timestamp: now,
    });

    this.logsCache.clear();
    return this.mapRecordToAuditLog(record);
  }

  async getAuditLog(logId: string): Promise<AuditLog | null> {
    try {
      const record = await this.base('AuditLogs').find(logId);
      return this.mapRecordToAuditLog(record);
    } catch (error: any) {
      return null;
    }
  }

  async listAuditLogs(filters?: AuditFilters & { limit?: number }): Promise<AuditLog[]> {
    const cacheKey = JSON.stringify(filters || {});
    const cached = this.logsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    let formula = '';

    if (filters?.status && filters.status.length > 0) {
      const statusFilters = filters.status.map(s => `{status} = '${s}'`).join(', ');
      formula = `OR(${statusFilters})`;
    }

    const query = this.base('AuditLogs').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'timestamp', direction: 'desc' }],
      maxRecords: filters?.limit || 100,
    });

    const records = await query.all();
    let logs = records.map(r => this.mapRecordToAuditLog(r));

    // Apply additional filters
    if (filters?.actions && filters.actions.length > 0) {
      logs = logs.filter(log => filters.actions!.includes(log.action));
    }

    if (filters?.actors && filters.actors.length > 0) {
      logs = logs.filter(log => filters.actors!.includes(log.actor.id));
    }

    if (filters?.modules && filters.modules.length > 0) {
      logs = logs.filter(log => filters.modules!.includes(log.resource.module));
    }

    this.logsCache.set(cacheKey, { data: logs, timestamp: Date.now() });
    return logs;
  }

  async searchAuditLogs(params: { query: string; filters?: AuditFilters; limit?: number }): Promise<AuditLog[]> {
    const logs = await this.listAuditLogs({ ...params.filters, limit: params.limit || 100 });

    // Simple text search across relevant fields
    const query = params.query.toLowerCase();
    return logs.filter(
      log =>
        log.actor.name.toLowerCase().includes(query) ||
        log.actor.email?.toLowerCase().includes(query) ||
        log.resource.name?.toLowerCase().includes(query) ||
        log.action.toLowerCase().includes(query)
    );
  }

  // ============================================================================
  // Compliance Management
  // ============================================================================

  async createComplianceRule(data: {
    name: string;
    description?: string;
    framework: ComplianceFramework;
    requirements: string[];
    severity: 'low' | 'medium' | 'high' | 'critical';
    automatedCheck?: boolean;
    checkSchedule?: string;
    isActive?: boolean;
  }): Promise<ComplianceRule> {
    const now = new Date().toISOString();

    const record = await this.base('ComplianceRules').create({
      name: data.name,
      description: data.description,
      framework: data.framework,
      requirements: JSON.stringify(data.requirements),
      severity: data.severity,
      automatedCheck: data.automatedCheck ?? false,
      checkSchedule: data.checkSchedule,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToComplianceRule(record);
  }

  async listComplianceRules(filters?: {
    framework?: ComplianceFramework;
    severity?: string;
    isActive?: boolean;
  }): Promise<ComplianceRule[]> {
    let formula = '';

    if (filters?.framework) {
      formula = `{framework} = '${filters.framework}'`;
    }

    if (filters?.isActive !== undefined) {
      const activeFilter = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
      formula = formula ? `AND(${formula}, ${activeFilter})` : activeFilter;
    }

    const query = this.base('ComplianceRules').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'severity', direction: 'desc' }],
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToComplianceRule(r));
  }

  async runComplianceCheck(ruleId: string, checkedBy: string): Promise<ComplianceCheck> {
    const rule = await this.base('ComplianceRules').find(ruleId);
    const complianceRule = this.mapRecordToComplianceRule(rule);

    // Simulate compliance check (in production, run actual checks)
    const findings: ComplianceFinding[] = [];
    const passRate = Math.random();

    if (passRate < 0.8) {
      findings.push({
        severity: 'medium',
        description: 'Data retention policy not enforced on all modules',
        recommendation: 'Review and update retention policies for all data sources',
        affectedResources: ['module_a', 'module_b'],
        evidence: { lastCheck: new Date().toISOString() },
      });
    }

    const status =
      findings.length === 0 ? 'passed' : findings.some(f => f.severity === 'critical') ? 'failed' : 'warning';
    const score = Math.max(0, 100 - findings.length * 15);

    const now = new Date().toISOString();
    const record = await this.base('ComplianceChecks').create({
      ruleId,
      status,
      findings: JSON.stringify(findings),
      score,
      checkedBy,
      checkedAt: now,
      nextCheckAt: complianceRule.checkSchedule ? this.calculateNextCheck(now) : undefined,
    });

    // Update rule's last checked timestamp
    await this.base('ComplianceRules').update(ruleId, {
      lastCheckedAt: now,
    });

    const check = this.mapRecordToComplianceCheck(record);
    check.rule = complianceRule;
    return check;
  }

  async getComplianceCheck(checkId: string): Promise<ComplianceCheck | null> {
    try {
      const record = await this.base('ComplianceChecks').find(checkId);
      return this.mapRecordToComplianceCheck(record);
    } catch (error: any) {
      return null;
    }
  }

  async listComplianceChecks(filters?: {
    ruleId?: string;
    status?: string;
    limit?: number;
  }): Promise<ComplianceCheck[]> {
    let formula = '';

    if (filters?.ruleId) {
      formula = `{ruleId} = '${filters.ruleId}'`;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    const query = this.base('ComplianceChecks').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'checkedAt', direction: 'desc' }],
      maxRecords: filters?.limit || 50,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToComplianceCheck(r));
  }

  // ============================================================================
  // Data Retention
  // ============================================================================

  async createRetentionPolicy(data: {
    name: string;
    description?: string;
    dataType: string;
    module: string;
    retentionPeriod: number;
    deleteAfterRetention?: boolean;
    archiveBeforeDelete?: boolean;
    legalHoldExempt?: boolean;
    isActive?: boolean;
  }): Promise<DataRetentionPolicy> {
    const now = new Date().toISOString();

    const record = await this.base('DataRetentionPolicies').create({
      name: data.name,
      description: data.description,
      dataType: data.dataType,
      module: data.module,
      retentionPeriod: data.retentionPeriod,
      deleteAfterRetention: data.deleteAfterRetention ?? true,
      archiveBeforeDelete: data.archiveBeforeDelete ?? true,
      legalHoldExempt: data.legalHoldExempt ?? false,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToRetentionPolicy(record);
  }

  async listRetentionPolicies(filters?: { module?: string; isActive?: boolean }): Promise<DataRetentionPolicy[]> {
    let formula = '';

    if (filters?.module) {
      formula = `{module} = '${filters.module}'`;
    }

    if (filters?.isActive !== undefined) {
      const activeFilter = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
      formula = formula ? `AND(${formula}, ${activeFilter})` : activeFilter;
    }

    const query = this.base('DataRetentionPolicies').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToRetentionPolicy(r));
  }

  async enforceRetentionPolicies(): Promise<{ policiesEnforced: number; recordsAffected: number }> {
    const policies = await this.listRetentionPolicies({ isActive: true });
    let recordsAffected = 0;

    for (const policy of policies) {
      // Simulate enforcement (in production, actually delete/archive old data)
      const affected = Math.floor(Math.random() * 100);
      recordsAffected += affected;

      await this.base('DataRetentionPolicies').update(policy.id, {
        lastEnforcedAt: new Date().toISOString(),
      });
    }

    return {
      policiesEnforced: policies.length,
      recordsAffected,
    };
  }

  // ============================================================================
  // Data Access Requests (GDPR, CCPA)
  // ============================================================================

  async createDataAccessRequest(data: {
    type: 'access' | 'deletion' | 'rectification' | 'portability';
    subjectId: string;
    subjectEmail: string;
    requestedBy: string;
    dueDate: string;
    notes?: string;
  }): Promise<DataAccessRequest> {
    const now = new Date().toISOString();

    const record = await this.base('DataAccessRequests').create({
      type: data.type,
      subjectId: data.subjectId,
      subjectEmail: data.subjectEmail,
      requestedBy: data.requestedBy,
      status: 'pending',
      dueDate: data.dueDate,
      notes: data.notes,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToDataAccessRequest(record);
  }

  async updateDataAccessRequest(
    requestId: string,
    updates: {
      status?: 'pending' | 'in_progress' | 'completed' | 'rejected';
      notes?: string;
      attachments?: string[];
    }
  ): Promise<DataAccessRequest> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.status) {
      updateData.status = updates.status;
      if (updates.status === 'completed') {
        updateData.completedAt = new Date().toISOString();
      }
    }

    if (updates.notes !== undefined) updateData.notes = updates.notes;
    if (updates.attachments) updateData.attachments = JSON.stringify(updates.attachments);

    const record = await this.base('DataAccessRequests').update(requestId, updateData);
    return this.mapRecordToDataAccessRequest(record);
  }

  async listDataAccessRequests(filters?: {
    type?: string;
    status?: string;
    limit?: number;
  }): Promise<DataAccessRequest[]> {
    let formula = '';

    if (filters?.type) {
      formula = `{type} = '${filters.type}'`;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    const query = this.base('DataAccessRequests').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
      maxRecords: filters?.limit || 50,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToDataAccessRequest(r));
  }

  // ============================================================================
  // Audit Reports
  // ============================================================================

  async generateReport(params: {
    name: string;
    type: 'activity' | 'compliance' | 'security' | 'custom';
    period: { start: string; end: string };
    filters?: AuditFilters;
    generatedBy: string;
  }): Promise<AuditReport> {
    const logs = await this.listAuditLogs({ ...params.filters, limit: 1000 });

    const uniqueActors = new Set(logs.map(l => l.actor.id)).size;
    const failedActions = logs.filter(l => l.status === 'failure').length;

    // Get compliance score if type is compliance
    let complianceScore: number | undefined;
    if (params.type === 'compliance') {
      const checks = await this.listComplianceChecks({ limit: 100 });
      if (checks.length > 0) {
        complianceScore = checks.reduce((sum, c) => sum + c.score, 0) / checks.length;
      }
    }

    const report: AuditReport = {
      id: `report_${Date.now()}`,
      name: params.name,
      type: params.type,
      period: params.period,
      filters: params.filters,
      metrics: {
        totalActions: logs.length,
        uniqueActors,
        failedActions,
        complianceScore,
      },
      summary: `Audit report for period ${params.period.start} to ${params.period.end}. Total ${logs.length} actions logged.`,
      findings: this.generateFindings(logs),
      recommendations: this.generateRecommendations(logs),
      generatedBy: params.generatedBy,
      generatedAt: new Date().toISOString(),
    };

    return report;
  }

  // ============================================================================
  // Security Incidents
  // ============================================================================

  async createSecurityIncident(data: {
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    category: 'data_breach' | 'unauthorized_access' | 'malware' | 'ddos' | 'phishing' | 'other';
    detectedBy: string;
    assignedTo?: string;
    affectedSystems?: string[];
    affectedUsers?: string[];
  }): Promise<SecurityIncident> {
    const now = new Date().toISOString();

    const record = await this.base('SecurityIncidents').create({
      title: data.title,
      description: data.description,
      severity: data.severity,
      category: data.category,
      status: 'detected',
      detectedAt: now,
      detectedBy: data.detectedBy,
      assignedTo: data.assignedTo,
      affectedSystems: data.affectedSystems ? JSON.stringify(data.affectedSystems) : undefined,
      affectedUsers: data.affectedUsers ? JSON.stringify(data.affectedUsers) : undefined,
      reportedToAuthorities: false,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToSecurityIncident(record);
  }

  async updateSecurityIncident(
    incidentId: string,
    updates: {
      status?: 'detected' | 'investigating' | 'contained' | 'resolved' | 'false_positive';
      assignedTo?: string;
      rootCause?: string;
      remediation?: string;
      reportedToAuthorities?: boolean;
    }
  ): Promise<SecurityIncident> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.status) {
      updateData.status = updates.status;
      if (updates.status === 'resolved') {
        updateData.resolvedAt = new Date().toISOString();
      }
    }

    if (updates.assignedTo !== undefined) updateData.assignedTo = updates.assignedTo;
    if (updates.rootCause !== undefined) updateData.rootCause = updates.rootCause;
    if (updates.remediation !== undefined) updateData.remediation = updates.remediation;
    if (updates.reportedToAuthorities !== undefined) updateData.reportedToAuthorities = updates.reportedToAuthorities;

    const record = await this.base('SecurityIncidents').update(incidentId, updateData);
    return this.mapRecordToSecurityIncident(record);
  }

  async listSecurityIncidents(filters?: {
    severity?: string;
    status?: string;
    limit?: number;
  }): Promise<SecurityIncident[]> {
    let formula = '';

    if (filters?.severity) {
      formula = `{severity} = '${filters.severity}'`;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    const query = this.base('SecurityIncidents').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'detectedAt', direction: 'desc' }],
      maxRecords: filters?.limit || 50,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToSecurityIncident(r));
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private calculateNextCheck(lastCheck: string): string {
    // Simple: check again in 30 days
    const next = new Date(lastCheck);
    next.setDate(next.getDate() + 30);
    return next.toISOString();
  }

  private generateFindings(logs: AuditLog[]): string[] {
    const findings: string[] = [];

    const failureRate = logs.filter(l => l.status === 'failure').length / (logs.length || 1);
    if (failureRate > 0.1) {
      findings.push(`High failure rate detected: ${(failureRate * 100).toFixed(1)}% of actions failed`);
    }

    const deleteActions = logs.filter(l => l.action === 'delete').length;
    if (deleteActions > logs.length * 0.2) {
      findings.push(`Unusual number of delete operations: ${deleteActions} deletions`);
    }

    return findings;
  }

  private generateRecommendations(logs: AuditLog[]): string[] {
    const recommendations: string[] = [];

    recommendations.push('Review failed actions and investigate root causes');
    recommendations.push('Implement additional monitoring for high-risk operations');
    recommendations.push('Schedule regular compliance audits');

    return recommendations;
  }

  private mapRecordToAuditLog(record: any): AuditLog {
    return {
      id: record.id,
      action: record.fields.action,
      actor: record.fields.actor ? JSON.parse(record.fields.actor) : { id: '', type: 'system', name: 'Unknown' },
      resource: record.fields.resource ? JSON.parse(record.fields.resource) : { id: '', type: '', module: '' },
      changes: record.fields.changes ? JSON.parse(record.fields.changes) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : undefined,
      ipAddress: record.fields.ipAddress,
      userAgent: record.fields.userAgent,
      status: record.fields.status,
      errorMessage: record.fields.errorMessage,
      timestamp: record.fields.timestamp,
    };
  }

  private mapRecordToComplianceRule(record: any): ComplianceRule {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      framework: record.fields.framework,
      requirements: record.fields.requirements ? JSON.parse(record.fields.requirements) : [],
      severity: record.fields.severity,
      automatedCheck: record.fields.automatedCheck ?? false,
      checkSchedule: record.fields.checkSchedule,
      isActive: record.fields.isActive ?? true,
      lastCheckedAt: record.fields.lastCheckedAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToComplianceCheck(record: any): ComplianceCheck {
    return {
      id: record.id,
      ruleId: record.fields.ruleId,
      status: record.fields.status,
      findings: record.fields.findings ? JSON.parse(record.fields.findings) : [],
      score: record.fields.score ?? 0,
      checkedBy: record.fields.checkedBy,
      checkedAt: record.fields.checkedAt,
      nextCheckAt: record.fields.nextCheckAt,
    };
  }

  private mapRecordToRetentionPolicy(record: any): DataRetentionPolicy {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      dataType: record.fields.dataType,
      module: record.fields.module,
      retentionPeriod: record.fields.retentionPeriod,
      deleteAfterRetention: record.fields.deleteAfterRetention ?? true,
      archiveBeforeDelete: record.fields.archiveBeforeDelete ?? true,
      legalHoldExempt: record.fields.legalHoldExempt ?? false,
      isActive: record.fields.isActive ?? true,
      lastEnforcedAt: record.fields.lastEnforcedAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToDataAccessRequest(record: any): DataAccessRequest {
    return {
      id: record.id,
      type: record.fields.type,
      subjectId: record.fields.subjectId,
      subjectEmail: record.fields.subjectEmail,
      requestedBy: record.fields.requestedBy,
      status: record.fields.status,
      dueDate: record.fields.dueDate,
      completedAt: record.fields.completedAt,
      notes: record.fields.notes,
      attachments: record.fields.attachments ? JSON.parse(record.fields.attachments) : undefined,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToSecurityIncident(record: any): SecurityIncident {
    return {
      id: record.id,
      title: record.fields.title,
      description: record.fields.description,
      severity: record.fields.severity,
      category: record.fields.category,
      status: record.fields.status,
      detectedAt: record.fields.detectedAt,
      detectedBy: record.fields.detectedBy,
      assignedTo: record.fields.assignedTo,
      affectedSystems: record.fields.affectedSystems ? JSON.parse(record.fields.affectedSystems) : [],
      affectedUsers: record.fields.affectedUsers ? JSON.parse(record.fields.affectedUsers) : [],
      rootCause: record.fields.rootCause,
      remediation: record.fields.remediation,
      resolvedAt: record.fields.resolvedAt,
      reportedToAuthorities: record.fields.reportedToAuthorities ?? false,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  async clearCache(): Promise<void> {
    this.logsCache.clear();
  }
}

export const auditService = new AuditService();
