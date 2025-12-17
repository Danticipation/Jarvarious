import Airtable from 'airtable';
import type { FieldSet, Records } from 'airtable';

const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID!);

// Types and Interfaces
export type Framework = 'gdpr' | 'hipaa' | 'soc2' | 'iso27001' | 'pci-dss' | 'ccpa' | 'nist' | 'fedramp' | 'other';
export type ComplianceStatus = 'compliant' | 'partially-compliant' | 'non-compliant' | 'in-progress' | 'not-applicable';
export type ControlStatus = 'implemented' | 'partial' | 'planned' | 'not-implemented' | 'not-applicable';
export type AuditStatus = 'scheduled' | 'in-progress' | 'completed' | 'failed' | 'cancelled';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type RemediationStatus = 'open' | 'in-progress' | 'resolved' | 'accepted' | 'deferred';
export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'reported' | 'investigating' | 'contained' | 'resolved' | 'closed';

export interface ComplianceFramework {
  id: string;
  name: string;
  framework: Framework;
  version?: string;
  description?: string;
  status: ComplianceStatus;
  applicableRegions?: string[];
  ownerId?: string;
  ownerName?: string;
  lastAssessmentDate?: string;
  nextAssessmentDate?: string;
  complianceScore?: number; // 0-100
  controlCount?: number;
  implementedControls?: number;
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceControl {
  id: string;
  controlId: string; // e.g., "ISO-A.8.2.1"
  frameworkId: string;
  framework: Framework;
  title: string;
  description?: string;
  category?: string;
  domain?: string;
  status: ControlStatus;
  priority: RiskLevel;
  ownerId?: string;
  ownerName?: string;
  implementationDate?: string;
  lastReviewDate?: string;
  nextReviewDate?: string;
  evidenceLinks?: string[];
  testingFrequency?: string; // e.g., "quarterly", "annual"
  lastTestDate?: string;
  nextTestDate?: string;
  testResult?: 'passed' | 'failed' | 'not-tested';
  automatedTesting?: boolean;
  relatedControls?: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceAudit {
  id: string;
  auditNumber: string;
  title: string;
  description?: string;
  frameworkId?: string;
  framework?: Framework;
  auditType: 'internal' | 'external' | 'certification' | 'vendor' | 'regulatory';
  status: AuditStatus;
  auditorName?: string;
  auditorOrganization?: string;
  scope?: string[];
  startDate?: string;
  endDate?: string;
  scheduledDate?: string;
  completedDate?: string;
  findings?: AuditFinding[];
  overallScore?: number; // 0-100
  passed?: boolean;
  reportUrl?: string;
  certificateUrl?: string;
  nextAuditDate?: string;
  assignedTo?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditFinding {
  id: string;
  title: string;
  description: string;
  severity: RiskLevel;
  controlId?: string;
  recommendation?: string;
  status: RemediationStatus;
}

export interface RiskAssessment {
  id: string;
  assessmentNumber: string;
  title: string;
  description?: string;
  frameworkId?: string;
  assessmentType: 'initial' | 'periodic' | 'ad-hoc' | 'incident-based';
  scope?: string;
  assessmentDate: string;
  assessorId?: string;
  assessorName?: string;
  risks: Risk[];
  overallRiskLevel?: RiskLevel;
  status: 'draft' | 'in-review' | 'approved' | 'archived';
  approvedBy?: string;
  approvedAt?: string;
  nextReviewDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Risk {
  id: string;
  title: string;
  description: string;
  category?: string;
  likelihood: number; // 1-5
  impact: number; // 1-5
  inherentRisk: number; // likelihood * impact
  mitigationMeasures?: string;
  residualRisk?: number;
  riskLevel: RiskLevel;
  ownerId?: string;
  status: 'identified' | 'assessing' | 'mitigating' | 'accepted' | 'resolved';
}

export interface ComplianceIncident {
  id: string;
  incidentNumber: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  frameworkId?: string;
  affectedSystems?: string[];
  affectedData?: string;
  detectedDate: string;
  reportedDate: string;
  reportedBy: string;
  assignedTo?: string;
  containedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  rootCause?: string;
  impactAssessment?: string;
  remediationSteps?: string[];
  lessonsLearned?: string;
  notificationRequired?: boolean;
  notificationsSent?: {
    authority?: string;
    dateSent?: string;
    recipientCount?: number;
  }[];
  relatedIncidents?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyDocument {
  id: string;
  policyNumber: string;
  title: string;
  description?: string;
  category: string;
  frameworkId?: string;
  version: string;
  status: 'draft' | 'in-review' | 'approved' | 'active' | 'archived';
  ownerId?: string;
  ownerName?: string;
  approvedBy?: string;
  approvedAt?: string;
  effectiveDate?: string;
  reviewDate?: string;
  nextReviewDate?: string;
  documentUrl?: string;
  relatedPolicies?: string[];
  applicableTo?: string[]; // departments, roles, etc.
  acknowledgmentRequired?: boolean;
  acknowledgmentCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceEvidence {
  id: string;
  evidenceNumber: string;
  title: string;
  description?: string;
  controlIds?: string[];
  auditId?: string;
  evidenceType: 'document' | 'screenshot' | 'log' | 'certificate' | 'report' | 'other';
  fileUrl?: string;
  collectedDate: string;
  collectedBy: string;
  validFrom?: string;
  validTo?: string;
  isExpired?: boolean;
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Remediation {
  id: string;
  remediationNumber: string;
  title: string;
  description: string;
  relatedTo: 'finding' | 'incident' | 'risk' | 'control';
  relatedId: string;
  priority: RiskLevel;
  status: RemediationStatus;
  assignedTo?: string;
  assignedToName?: string;
  dueDate?: string;
  startedAt?: string;
  completedAt?: string;
  steps?: string[];
  progress?: number; // 0-100
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

class ComplianceService {
  private base: Airtable.Base;

  constructor() {
    this.base = base;
  }

  // Generate unique numbers
  private generateFrameworkNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `FWK-${timestamp}-${random}`;
  }

  private generateAuditNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `AUD-${timestamp}-${random}`;
  }

  private generateIncidentNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `INC-${timestamp}-${random}`;
  }

  private generatePolicyNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `POL-${timestamp}-${random}`;
  }

  private generateRemediationNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `REM-${timestamp}-${random}`;
  }

  // Format records
  private formatFrameworkRecord(record: any): ComplianceFramework {
    const fields = record.fields;
    return {
      id: record.id,
      name: fields['Name'] || '',
      framework: fields['Framework'] || 'other',
      version: fields['Version'],
      description: fields['Description'],
      status: fields['Status'] || 'in-progress',
      applicableRegions: fields['Applicable Regions'] ? JSON.parse(fields['Applicable Regions']) : undefined,
      ownerId: fields['Owner ID'],
      ownerName: fields['Owner Name'],
      lastAssessmentDate: fields['Last Assessment Date'],
      nextAssessmentDate: fields['Next Assessment Date'],
      complianceScore: fields['Compliance Score'],
      controlCount: fields['Control Count'],
      implementedControls: fields['Implemented Controls'],
      isActive: fields['Is Active'] !== false,
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined,
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString()
    };
  }

  private formatControlRecord(record: any): ComplianceControl {
    const fields = record.fields;
    return {
      id: record.id,
      controlId: fields['Control ID'] || '',
      frameworkId: fields['Framework ID'] || '',
      framework: fields['Framework'] || 'other',
      title: fields['Title'] || '',
      description: fields['Description'],
      category: fields['Category'],
      domain: fields['Domain'],
      status: fields['Status'] || 'planned',
      priority: fields['Priority'] || 'medium',
      ownerId: fields['Owner ID'],
      ownerName: fields['Owner Name'],
      implementationDate: fields['Implementation Date'],
      lastReviewDate: fields['Last Review Date'],
      nextReviewDate: fields['Next Review Date'],
      evidenceLinks: fields['Evidence Links'] ? JSON.parse(fields['Evidence Links']) : undefined,
      testingFrequency: fields['Testing Frequency'],
      lastTestDate: fields['Last Test Date'],
      nextTestDate: fields['Next Test Date'],
      testResult: fields['Test Result'],
      automatedTesting: fields['Automated Testing'],
      relatedControls: fields['Related Controls'] ? JSON.parse(fields['Related Controls']) : undefined,
      notes: fields['Notes'],
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString()
    };
  }

  // Create compliance framework
  async createFramework(params: {
    name: string;
    framework: Framework;
    version?: string;
    description?: string;
    applicableRegions?: string[];
    ownerId?: string;
    ownerName?: string;
    metadata?: Record<string, any>;
  }): Promise<ComplianceFramework> {
    const now = new Date().toISOString();

    const record = await this.base('Compliance Frameworks').create({
      'Name': params.name,
      'Framework': params.framework,
      'Version': params.version,
      'Description': params.description,
      'Status': 'in-progress',
      'Applicable Regions': params.applicableRegions ? JSON.stringify(params.applicableRegions) : undefined,
      'Owner ID': params.ownerId,
      'Owner Name': params.ownerName,
      'Control Count': 0,
      'Implemented Controls': 0,
      'Is Active': true,
      'Metadata': params.metadata ? JSON.stringify(params.metadata) : undefined,
      'Created At': now,
      'Updated At': now
    });

    return this.formatFrameworkRecord(record);
  }

  // List frameworks
  async listFrameworks(filters?: {
    framework?: Framework;
    status?: ComplianceStatus;
    ownerId?: string;
    isActive?: boolean;
  }): Promise<ComplianceFramework[]> {
    const conditions: string[] = [];

    if (filters?.framework) {
      conditions.push(`{Framework} = '${filters.framework}'`);
    }
    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }
    if (filters?.ownerId) {
      conditions.push(`{Owner ID} = '${filters.ownerId}'`);
    }
    if (filters?.isActive !== undefined) {
      conditions.push(`{Is Active} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Compliance Frameworks')
      .select({ filterByFormula })
      .all();

    return records.map(record => this.formatFrameworkRecord(record));
  }

  // Get framework
  async getFramework(frameworkId: string): Promise<ComplianceFramework | null> {
    try {
      const record = await this.base('Compliance Frameworks').find(frameworkId);
      return this.formatFrameworkRecord(record);
    } catch (error) {
      return null;
    }
  }

  // Update framework
  async updateFramework(frameworkId: string, updates: Partial<ComplianceFramework>): Promise<ComplianceFramework> {
    const updateFields: any = {
      'Updated At': new Date().toISOString()
    };

    if (updates.name !== undefined) updateFields['Name'] = updates.name;
    if (updates.status !== undefined) updateFields['Status'] = updates.status;
    if (updates.version !== undefined) updateFields['Version'] = updates.version;
    if (updates.description !== undefined) updateFields['Description'] = updates.description;
    if (updates.applicableRegions !== undefined) updateFields['Applicable Regions'] = JSON.stringify(updates.applicableRegions);
    if (updates.complianceScore !== undefined) updateFields['Compliance Score'] = updates.complianceScore;
    if (updates.lastAssessmentDate !== undefined) updateFields['Last Assessment Date'] = updates.lastAssessmentDate;
    if (updates.nextAssessmentDate !== undefined) updateFields['Next Assessment Date'] = updates.nextAssessmentDate;

    const record = await this.base('Compliance Frameworks').update(frameworkId, updateFields);
    return this.formatFrameworkRecord(record);
  }

  // Create control
  async createControl(params: {
    controlId: string;
    frameworkId: string;
    framework: Framework;
    title: string;
    description?: string;
    category?: string;
    domain?: string;
    priority?: RiskLevel;
    ownerId?: string;
    ownerName?: string;
    testingFrequency?: string;
  }): Promise<ComplianceControl> {
    const now = new Date().toISOString();

    const record = await this.base('Compliance Controls').create({
      'Control ID': params.controlId,
      'Framework ID': params.frameworkId,
      'Framework': params.framework,
      'Title': params.title,
      'Description': params.description,
      'Category': params.category,
      'Domain': params.domain,
      'Status': 'planned',
      'Priority': params.priority || 'medium',
      'Owner ID': params.ownerId,
      'Owner Name': params.ownerName,
      'Testing Frequency': params.testingFrequency,
      'Test Result': 'not-tested',
      'Automated Testing': false,
      'Created At': now,
      'Updated At': now
    });

    // Update framework control count
    const framework = await this.getFramework(params.frameworkId);
    if (framework) {
      await this.base('Compliance Frameworks').update(params.frameworkId, {
        'Control Count': (framework.controlCount || 0) + 1,
        'Updated At': now
      });
    }

    return this.formatControlRecord(record);
  }

  // List controls
  async listControls(filters?: {
    frameworkId?: string;
    framework?: Framework;
    status?: ControlStatus;
    priority?: RiskLevel;
    ownerId?: string;
  }): Promise<ComplianceControl[]> {
    const conditions: string[] = [];

    if (filters?.frameworkId) {
      conditions.push(`{Framework ID} = '${filters.frameworkId}'`);
    }
    if (filters?.framework) {
      conditions.push(`{Framework} = '${filters.framework}'`);
    }
    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }
    if (filters?.priority) {
      conditions.push(`{Priority} = '${filters.priority}'`);
    }
    if (filters?.ownerId) {
      conditions.push(`{Owner ID} = '${filters.ownerId}'`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Compliance Controls')
      .select({ filterByFormula })
      .all();

    return records.map(record => this.formatControlRecord(record));
  }

  // Update control
  async updateControl(controlId: string, updates: Partial<ComplianceControl>): Promise<ComplianceControl> {
    const updateFields: any = {
      'Updated At': new Date().toISOString()
    };

    if (updates.status !== undefined) updateFields['Status'] = updates.status;
    if (updates.title !== undefined) updateFields['Title'] = updates.title;
    if (updates.description !== undefined) updateFields['Description'] = updates.description;
    if (updates.implementationDate !== undefined) updateFields['Implementation Date'] = updates.implementationDate;
    if (updates.lastReviewDate !== undefined) updateFields['Last Review Date'] = updates.lastReviewDate;
    if (updates.nextReviewDate !== undefined) updateFields['Next Review Date'] = updates.nextReviewDate;
    if (updates.testResult !== undefined) updateFields['Test Result'] = updates.testResult;
    if (updates.lastTestDate !== undefined) updateFields['Last Test Date'] = updates.lastTestDate;
    if (updates.nextTestDate !== undefined) updateFields['Next Test Date'] = updates.nextTestDate;
    if (updates.notes !== undefined) updateFields['Notes'] = updates.notes;

    const record = await this.base('Compliance Controls').update(controlId, updateFields);
    return this.formatControlRecord(record);
  }

  // Create audit
  async createAudit(params: {
    title: string;
    description?: string;
    frameworkId?: string;
    framework?: Framework;
    auditType: 'internal' | 'external' | 'certification' | 'vendor' | 'regulatory';
    auditorName?: string;
    auditorOrganization?: string;
    scope?: string[];
    scheduledDate?: string;
    assignedTo?: string;
  }): Promise<ComplianceAudit> {
    const now = new Date().toISOString();
    const auditNumber = this.generateAuditNumber();

    const record = await this.base('Compliance Audits').create({
      'Audit Number': auditNumber,
      'Title': params.title,
      'Description': params.description,
      'Framework ID': params.frameworkId,
      'Framework': params.framework,
      'Audit Type': params.auditType,
      'Status': 'scheduled',
      'Auditor Name': params.auditorName,
      'Auditor Organization': params.auditorOrganization,
      'Scope': params.scope ? JSON.stringify(params.scope) : undefined,
      'Scheduled Date': params.scheduledDate,
      'Assigned To': params.assignedTo,
      'Findings': JSON.stringify([]),
      'Created At': now,
      'Updated At': now
    });

    const fields = record.fields;
    return {
      id: record.id,
      auditNumber: fields['Audit Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'],
      frameworkId: fields['Framework ID'],
      framework: fields['Framework'],
      auditType: fields['Audit Type'] || 'internal',
      status: fields['Status'] || 'scheduled',
      auditorName: fields['Auditor Name'],
      auditorOrganization: fields['Auditor Organization'],
      scope: fields['Scope'] ? JSON.parse(fields['Scope']) : undefined,
      scheduledDate: fields['Scheduled Date'],
      startDate: fields['Start Date'],
      endDate: fields['End Date'],
      completedDate: fields['Completed Date'],
      findings: fields['Findings'] ? JSON.parse(fields['Findings']) : [],
      overallScore: fields['Overall Score'],
      passed: fields['Passed'],
      reportUrl: fields['Report URL'],
      certificateUrl: fields['Certificate URL'],
      nextAuditDate: fields['Next Audit Date'],
      assignedTo: fields['Assigned To'],
      notes: fields['Notes'],
      createdAt: fields['Created At'] || now,
      updatedAt: fields['Updated At'] || now
    };
  }

  // Complete audit
  async completeAudit(auditId: string, params: {
    findings?: AuditFinding[];
    overallScore?: number;
    passed?: boolean;
    reportUrl?: string;
    certificateUrl?: string;
    nextAuditDate?: string;
  }): Promise<ComplianceAudit> {
    const now = new Date().toISOString();

    const updateFields: any = {
      'Status': 'completed',
      'Completed Date': now,
      'Updated At': now
    };

    if (params.findings) updateFields['Findings'] = JSON.stringify(params.findings);
    if (params.overallScore !== undefined) updateFields['Overall Score'] = params.overallScore;
    if (params.passed !== undefined) updateFields['Passed'] = params.passed;
    if (params.reportUrl) updateFields['Report URL'] = params.reportUrl;
    if (params.certificateUrl) updateFields['Certificate URL'] = params.certificateUrl;
    if (params.nextAuditDate) updateFields['Next Audit Date'] = params.nextAuditDate;

    const record = await this.base('Compliance Audits').update(auditId, updateFields);
    const fields = record.fields;

    return {
      id: record.id,
      auditNumber: fields['Audit Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'],
      frameworkId: fields['Framework ID'],
      framework: fields['Framework'],
      auditType: fields['Audit Type'] || 'internal',
      status: fields['Status'] || 'completed',
      auditorName: fields['Auditor Name'],
      auditorOrganization: fields['Auditor Organization'],
      scope: fields['Scope'] ? JSON.parse(fields['Scope']) : undefined,
      scheduledDate: fields['Scheduled Date'],
      startDate: fields['Start Date'],
      endDate: fields['End Date'],
      completedDate: fields['Completed Date'],
      findings: fields['Findings'] ? JSON.parse(fields['Findings']) : [],
      overallScore: fields['Overall Score'],
      passed: fields['Passed'],
      reportUrl: fields['Report URL'],
      certificateUrl: fields['Certificate URL'],
      nextAuditDate: fields['Next Audit Date'],
      assignedTo: fields['Assigned To'],
      notes: fields['Notes'],
      createdAt: fields['Created At'] || now,
      updatedAt: fields['Updated At'] || now
    };
  }

  // List audits
  async listAudits(filters?: {
    frameworkId?: string;
    auditType?: string;
    status?: AuditStatus;
  }): Promise<ComplianceAudit[]> {
    const conditions: string[] = [];

    if (filters?.frameworkId) {
      conditions.push(`{Framework ID} = '${filters.frameworkId}'`);
    }
    if (filters?.auditType) {
      conditions.push(`{Audit Type} = '${filters.auditType}'`);
    }
    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Compliance Audits')
      .select({ filterByFormula, sort: [{ field: 'Scheduled Date', direction: 'desc' }] })
      .all();

    return records.map(record => {
      const fields = record.fields;
      return {
        id: record.id,
        auditNumber: fields['Audit Number'] || '',
        title: fields['Title'] || '',
        description: fields['Description'],
        frameworkId: fields['Framework ID'],
        framework: fields['Framework'],
        auditType: fields['Audit Type'] || 'internal',
        status: fields['Status'] || 'scheduled',
        auditorName: fields['Auditor Name'],
        auditorOrganization: fields['Auditor Organization'],
        scope: fields['Scope'] ? JSON.parse(fields['Scope']) : undefined,
        scheduledDate: fields['Scheduled Date'],
        startDate: fields['Start Date'],
        endDate: fields['End Date'],
        completedDate: fields['Completed Date'],
        findings: fields['Findings'] ? JSON.parse(fields['Findings']) : [],
        overallScore: fields['Overall Score'],
        passed: fields['Passed'],
        reportUrl: fields['Report URL'],
        certificateUrl: fields['Certificate URL'],
        nextAuditDate: fields['Next Audit Date'],
        assignedTo: fields['Assigned To'],
        notes: fields['Notes'],
        createdAt: fields['Created At'] || new Date().toISOString(),
        updatedAt: fields['Updated At'] || new Date().toISOString()
      };
    });
  }

  // Create incident
  async createIncident(params: {
    title: string;
    description: string;
    severity: IncidentSeverity;
    frameworkId?: string;
    affectedSystems?: string[];
    affectedData?: string;
    detectedDate: string;
    reportedBy: string;
    assignedTo?: string;
    metadata?: Record<string, any>;
  }): Promise<ComplianceIncident> {
    const now = new Date().toISOString();
    const incidentNumber = this.generateIncidentNumber();

    const record = await this.base('Compliance Incidents').create({
      'Incident Number': incidentNumber,
      'Title': params.title,
      'Description': params.description,
      'Severity': params.severity,
      'Status': 'reported',
      'Framework ID': params.frameworkId,
      'Affected Systems': params.affectedSystems ? JSON.stringify(params.affectedSystems) : undefined,
      'Affected Data': params.affectedData,
      'Detected Date': params.detectedDate,
      'Reported Date': now,
      'Reported By': params.reportedBy,
      'Assigned To': params.assignedTo,
      'Metadata': params.metadata ? JSON.stringify(params.metadata) : undefined,
      'Created At': now,
      'Updated At': now
    });

    const fields = record.fields;
    return {
      id: record.id,
      incidentNumber: fields['Incident Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'] || '',
      severity: fields['Severity'] || 'medium',
      status: fields['Status'] || 'reported',
      frameworkId: fields['Framework ID'],
      affectedSystems: fields['Affected Systems'] ? JSON.parse(fields['Affected Systems']) : undefined,
      affectedData: fields['Affected Data'],
      detectedDate: fields['Detected Date'] || '',
      reportedDate: fields['Reported Date'] || '',
      reportedBy: fields['Reported By'] || '',
      assignedTo: fields['Assigned To'],
      containedAt: fields['Contained At'],
      resolvedAt: fields['Resolved At'],
      closedAt: fields['Closed At'],
      rootCause: fields['Root Cause'],
      impactAssessment: fields['Impact Assessment'],
      remediationSteps: fields['Remediation Steps'] ? JSON.parse(fields['Remediation Steps']) : undefined,
      lessonsLearned: fields['Lessons Learned'],
      notificationRequired: fields['Notification Required'],
      notificationsSent: fields['Notifications Sent'] ? JSON.parse(fields['Notifications Sent']) : undefined,
      relatedIncidents: fields['Related Incidents'] ? JSON.parse(fields['Related Incidents']) : undefined,
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined,
      createdAt: fields['Created At'] || now,
      updatedAt: fields['Updated At'] || now
    };
  }

  // Update incident
  async updateIncident(incidentId: string, updates: Partial<ComplianceIncident>): Promise<ComplianceIncident> {
    const updateFields: any = {
      'Updated At': new Date().toISOString()
    };

    if (updates.status !== undefined) updateFields['Status'] = updates.status;
    if (updates.assignedTo !== undefined) updateFields['Assigned To'] = updates.assignedTo;
    if (updates.rootCause !== undefined) updateFields['Root Cause'] = updates.rootCause;
    if (updates.impactAssessment !== undefined) updateFields['Impact Assessment'] = updates.impactAssessment;
    if (updates.lessonsLearned !== undefined) updateFields['Lessons Learned'] = updates.lessonsLearned;
    if (updates.remediationSteps !== undefined) updateFields['Remediation Steps'] = JSON.stringify(updates.remediationSteps);

    if (updates.status === 'contained' && !updates.containedAt) {
      updateFields['Contained At'] = new Date().toISOString();
    }
    if (updates.status === 'resolved' && !updates.resolvedAt) {
      updateFields['Resolved At'] = new Date().toISOString();
    }
    if (updates.status === 'closed' && !updates.closedAt) {
      updateFields['Closed At'] = new Date().toISOString();
    }

    const record = await this.base('Compliance Incidents').update(incidentId, updateFields);
    const fields = record.fields;

    return {
      id: record.id,
      incidentNumber: fields['Incident Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'] || '',
      severity: fields['Severity'] || 'medium',
      status: fields['Status'] || 'reported',
      frameworkId: fields['Framework ID'],
      affectedSystems: fields['Affected Systems'] ? JSON.parse(fields['Affected Systems']) : undefined,
      affectedData: fields['Affected Data'],
      detectedDate: fields['Detected Date'] || '',
      reportedDate: fields['Reported Date'] || '',
      reportedBy: fields['Reported By'] || '',
      assignedTo: fields['Assigned To'],
      containedAt: fields['Contained At'],
      resolvedAt: fields['Resolved At'],
      closedAt: fields['Closed At'],
      rootCause: fields['Root Cause'],
      impactAssessment: fields['Impact Assessment'],
      remediationSteps: fields['Remediation Steps'] ? JSON.parse(fields['Remediation Steps']) : undefined,
      lessonsLearned: fields['Lessons Learned'],
      notificationRequired: fields['Notification Required'],
      notificationsSent: fields['Notifications Sent'] ? JSON.parse(fields['Notifications Sent']) : undefined,
      relatedIncidents: fields['Related Incidents'] ? JSON.parse(fields['Related Incidents']) : undefined,
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined,
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString()
    };
  }

  // List incidents
  async listIncidents(filters?: {
    frameworkId?: string;
    severity?: IncidentSeverity;
    status?: IncidentStatus;
    assignedTo?: string;
  }): Promise<ComplianceIncident[]> {
    const conditions: string[] = [];

    if (filters?.frameworkId) {
      conditions.push(`{Framework ID} = '${filters.frameworkId}'`);
    }
    if (filters?.severity) {
      conditions.push(`{Severity} = '${filters.severity}'`);
    }
    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }
    if (filters?.assignedTo) {
      conditions.push(`{Assigned To} = '${filters.assignedTo}'`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Compliance Incidents')
      .select({ filterByFormula, sort: [{ field: 'Detected Date', direction: 'desc' }] })
      .all();

    return records.map(record => {
      const fields = record.fields;
      return {
        id: record.id,
        incidentNumber: fields['Incident Number'] || '',
        title: fields['Title'] || '',
        description: fields['Description'] || '',
        severity: fields['Severity'] || 'medium',
        status: fields['Status'] || 'reported',
        frameworkId: fields['Framework ID'],
        affectedSystems: fields['Affected Systems'] ? JSON.parse(fields['Affected Systems']) : undefined,
        affectedData: fields['Affected Data'],
        detectedDate: fields['Detected Date'] || '',
        reportedDate: fields['Reported Date'] || '',
        reportedBy: fields['Reported By'] || '',
        assignedTo: fields['Assigned To'],
        containedAt: fields['Contained At'],
        resolvedAt: fields['Resolved At'],
        closedAt: fields['Closed At'],
        rootCause: fields['Root Cause'],
        impactAssessment: fields['Impact Assessment'],
        remediationSteps: fields['Remediation Steps'] ? JSON.parse(fields['Remediation Steps']) : undefined,
        lessonsLearned: fields['Lessons Learned'],
        notificationRequired: fields['Notification Required'],
        notificationsSent: fields['Notifications Sent'] ? JSON.parse(fields['Notifications Sent']) : undefined,
        relatedIncidents: fields['Related Incidents'] ? JSON.parse(fields['Related Incidents']) : undefined,
        metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined,
        createdAt: fields['Created At'] || new Date().toISOString(),
        updatedAt: fields['Updated At'] || new Date().toISOString()
      };
    });
  }

  // Create remediation
  async createRemediation(params: {
    title: string;
    description: string;
    relatedTo: 'finding' | 'incident' | 'risk' | 'control';
    relatedId: string;
    priority: RiskLevel;
    assignedTo?: string;
    assignedToName?: string;
    dueDate?: string;
    steps?: string[];
  }): Promise<Remediation> {
    const now = new Date().toISOString();
    const remediationNumber = this.generateRemediationNumber();

    const record = await this.base('Remediations').create({
      'Remediation Number': remediationNumber,
      'Title': params.title,
      'Description': params.description,
      'Related To': params.relatedTo,
      'Related ID': params.relatedId,
      'Priority': params.priority,
      'Status': 'open',
      'Assigned To': params.assignedTo,
      'Assigned To Name': params.assignedToName,
      'Due Date': params.dueDate,
      'Steps': params.steps ? JSON.stringify(params.steps) : undefined,
      'Progress': 0,
      'Created At': now,
      'Updated At': now
    });

    const fields = record.fields;
    return {
      id: record.id,
      remediationNumber: fields['Remediation Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'] || '',
      relatedTo: fields['Related To'] || 'finding',
      relatedId: fields['Related ID'] || '',
      priority: fields['Priority'] || 'medium',
      status: fields['Status'] || 'open',
      assignedTo: fields['Assigned To'],
      assignedToName: fields['Assigned To Name'],
      dueDate: fields['Due Date'],
      startedAt: fields['Started At'],
      completedAt: fields['Completed At'],
      steps: fields['Steps'] ? JSON.parse(fields['Steps']) : undefined,
      progress: fields['Progress'] || 0,
      verifiedBy: fields['Verified By'],
      verifiedAt: fields['Verified At'],
      notes: fields['Notes'],
      createdAt: fields['Created At'] || now,
      updatedAt: fields['Updated At'] || now
    };
  }

  // Update remediation
  async updateRemediation(remediationId: string, updates: Partial<Remediation>): Promise<Remediation> {
    const updateFields: any = {
      'Updated At': new Date().toISOString()
    };

    if (updates.status !== undefined) updateFields['Status'] = updates.status;
    if (updates.progress !== undefined) updateFields['Progress'] = updates.progress;
    if (updates.notes !== undefined) updateFields['Notes'] = updates.notes;
    if (updates.verifiedBy !== undefined) updateFields['Verified By'] = updates.verifiedBy;
    if (updates.verifiedAt !== undefined) updateFields['Verified At'] = updates.verifiedAt;

    if (updates.status === 'in-progress' && !updates.startedAt) {
      updateFields['Started At'] = new Date().toISOString();
    }
    if (updates.status === 'resolved' && !updates.completedAt) {
      updateFields['Completed At'] = new Date().toISOString();
      if (updates.progress === undefined) {
        updateFields['Progress'] = 100;
      }
    }

    const record = await this.base('Remediations').update(remediationId, updateFields);
    const fields = record.fields;

    return {
      id: record.id,
      remediationNumber: fields['Remediation Number'] || '',
      title: fields['Title'] || '',
      description: fields['Description'] || '',
      relatedTo: fields['Related To'] || 'finding',
      relatedId: fields['Related ID'] || '',
      priority: fields['Priority'] || 'medium',
      status: fields['Status'] || 'open',
      assignedTo: fields['Assigned To'],
      assignedToName: fields['Assigned To Name'],
      dueDate: fields['Due Date'],
      startedAt: fields['Started At'],
      completedAt: fields['Completed At'],
      steps: fields['Steps'] ? JSON.parse(fields['Steps']) : undefined,
      progress: fields['Progress'] || 0,
      verifiedBy: fields['Verified By'],
      verifiedAt: fields['Verified At'],
      notes: fields['Notes'],
      createdAt: fields['Created At'] || new Date().toISOString(),
      updatedAt: fields['Updated At'] || new Date().toISOString()
    };
  }

  // List remediations
  async listRemediations(filters?: {
    relatedTo?: string;
    relatedId?: string;
    status?: RemediationStatus;
    priority?: RiskLevel;
    assignedTo?: string;
  }): Promise<Remediation[]> {
    const conditions: string[] = [];

    if (filters?.relatedTo) {
      conditions.push(`{Related To} = '${filters.relatedTo}'`);
    }
    if (filters?.relatedId) {
      conditions.push(`{Related ID} = '${filters.relatedId}'`);
    }
    if (filters?.status) {
      conditions.push(`{Status} = '${filters.status}'`);
    }
    if (filters?.priority) {
      conditions.push(`{Priority} = '${filters.priority}'`);
    }
    if (filters?.assignedTo) {
      conditions.push(`{Assigned To} = '${filters.assignedTo}'`);
    }

    const filterFormula = conditions.length > 0 ? `AND(${conditions.join(', ')})` : undefined;

    const records = await this.base('Remediations')
      .select({ filterByFormula, sort: [{ field: 'Due Date', direction: 'asc' }] })
      .all();

    return records.map(record => {
      const fields = record.fields;
      return {
        id: record.id,
        remediationNumber: fields['Remediation Number'] || '',
        title: fields['Title'] || '',
        description: fields['Description'] || '',
        relatedTo: fields['Related To'] || 'finding',
        relatedId: fields['Related ID'] || '',
        priority: fields['Priority'] || 'medium',
        status: fields['Status'] || 'open',
        assignedTo: fields['Assigned To'],
        assignedToName: fields['Assigned To Name'],
        dueDate: fields['Due Date'],
        startedAt: fields['Started At'],
        completedAt: fields['Completed At'],
        steps: fields['Steps'] ? JSON.parse(fields['Steps']) : undefined,
        progress: fields['Progress'] || 0,
        verifiedBy: fields['Verified By'],
        verifiedAt: fields['Verified At'],
        notes: fields['Notes'],
        createdAt: fields['Created At'] || new Date().toISOString(),
        updatedAt: fields['Updated At'] || new Date().toISOString()
      };
    });
  }
}

export const complianceService = new ComplianceService();
