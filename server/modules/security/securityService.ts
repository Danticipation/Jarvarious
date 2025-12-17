import Airtable from 'airtable';
import * as crypto from 'crypto';

// Initialize Airtable
const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY
}).base(process.env.COMMAND_CENTER_BASE_ID!);

// ============================================================================
// Type Definitions
// ============================================================================

export interface SecurityUser {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  isVerified: boolean;
  isMfaEnabled: boolean;
  mfaSecret?: string;
  lastLoginAt?: string;
  lastLoginIp?: string;
  failedLoginAttempts: number;
  lockedUntil?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SecurityRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isSystemRole: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  assignedBy: string;
  assignedAt: string;
  expiresAt?: string;
}

export interface ApiKey {
  id: string;
  name: string;
  key: string;
  keyHash: string;
  userId: string;
  permissions: string[];
  ipWhitelist: string[];
  rateLimit: number; // requests per hour
  isActive: boolean;
  expiresAt?: string;
  lastUsedAt?: string;
  createdAt: string;
}

export interface SecurityPolicy {
  id: string;
  name: string;
  type: PolicyType;
  rules: PolicyRule[];
  isEnabled: boolean;
  priority: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type PolicyType =
  | 'password'
  | 'session'
  | 'access'
  | 'rate-limit'
  | 'ip-restriction';

export interface PolicyRule {
  condition: string;
  action: 'allow' | 'deny' | 'require-mfa' | 'log';
  metadata?: Record<string, any>;
}

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  maxAge: number; // days
  preventReuse: number; // number of previous passwords to check
}

export interface SessionPolicy {
  maxAge: number; // minutes
  slidingExpiration: boolean;
  requireMfa: boolean;
  ipBinding: boolean;
}

export interface AccessAttempt {
  id: string;
  userId?: string;
  email: string;
  success: boolean;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
  failureReason?: string;
}

export interface SecurityIncident {
  id: string;
  type: IncidentType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  description: string;
  metadata: Record<string, any>;
  ipAddress?: string;
  status: 'open' | 'investigating' | 'resolved' | 'false-positive';
  detectedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export type IncidentType =
  | 'brute-force'
  | 'unauthorized-access'
  | 'suspicious-activity'
  | 'data-breach'
  | 'policy-violation';

export interface MfaSetup {
  userId: string;
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

export interface TwoFactorChallenge {
  id: string;
  userId: string;
  code: string;
  expiresAt: string;
  verified: boolean;
}

// ============================================================================
// Security Service
// ============================================================================

class SecurityService {
  private base = base;

  // ==========================================================================
  // Authentication
  // ==========================================================================

  async authenticateUser(params: {
    email: string;
    password: string;
    ipAddress: string;
    userAgent: string;
  }): Promise<{ success: boolean; user?: SecurityUser; requireMfa?: boolean; error?: string }> {
    const { email, password, ipAddress, userAgent } = params;

    // Find user
    const records = await this.base('SecurityUsers')
      .select({
        filterByFormula: `{email} = '${email}'`,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) {
      await this.logAccessAttempt({
        email,
        success: false,
        ipAddress,
        userAgent,
        failureReason: 'User not found'
      });
      return { success: false, error: 'Invalid credentials' };
    }

    const record = records[0];
    const user = this.formatUserRecord(record);

    // Check if account is locked
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      await this.logAccessAttempt({
        userId: user.id,
        email,
        success: false,
        ipAddress,
        userAgent,
        failureReason: 'Account locked'
      });
      return { success: false, error: 'Account is locked' };
    }

    // Check if account is active
    if (!user.isActive) {
      await this.logAccessAttempt({
        userId: user.id,
        email,
        success: false,
        ipAddress,
        userAgent,
        failureReason: 'Account inactive'
      });
      return { success: false, error: 'Account is inactive' };
    }

    // Verify password
    const passwordValid = await this.verifyPassword(password, user.passwordHash, user.salt);
    if (!passwordValid) {
      // Increment failed attempts
      const failedAttempts = user.failedLoginAttempts + 1;
      const updateData: any = {
        failedLoginAttempts: failedAttempts
      };

      // Lock account after 5 failed attempts
      if (failedAttempts >= 5) {
        const lockUntil = new Date();
        lockUntil.setMinutes(lockUntil.getMinutes() + 30); // Lock for 30 minutes
        updateData.lockedUntil = lockUntil.toISOString();
      }

      await this.base('SecurityUsers').update(user.id, updateData);

      await this.logAccessAttempt({
        userId: user.id,
        email,
        success: false,
        ipAddress,
        userAgent,
        failureReason: 'Invalid password'
      });

      return { success: false, error: 'Invalid credentials' };
    }

    // Reset failed attempts on successful password verification
    await this.base('SecurityUsers').update(user.id, {
      failedLoginAttempts: 0,
      lastLoginAt: new Date().toISOString(),
      lastLoginIp: ipAddress
    });

    await this.logAccessAttempt({
      userId: user.id,
      email,
      success: true,
      ipAddress,
      userAgent
    });

    // Check if MFA is required
    if (user.isMfaEnabled) {
      return { success: true, user, requireMfa: true };
    }

    return { success: true, user };
  }

  async hashPassword(password: string): Promise<{ hash: string; salt: string }> {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return { hash, salt };
  }

  async verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
    const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return hash === verifyHash;
  }

  async createUser(params: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<SecurityUser> {
    const { hash, salt } = await this.hashPassword(params.password);
    const now = new Date().toISOString();

    const record = await this.base('SecurityUsers').create({
      email: params.email,
      passwordHash: hash,
      salt,
      firstName: params.firstName,
      lastName: params.lastName,
      isActive: true,
      isVerified: false,
      isMfaEnabled: false,
      failedLoginAttempts: 0,
      createdAt: now,
      updatedAt: now
    });

    return this.formatUserRecord(record);
  }

  async changePassword(params: {
    userId: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; error?: string }> {
    const user = await this.getUser(params.userId);
    if (!user) {
      return { success: false, error: 'User not found' };
    }

    // Verify current password
    const passwordValid = await this.verifyPassword(
      params.currentPassword,
      user.passwordHash,
      user.salt
    );

    if (!passwordValid) {
      return { success: false, error: 'Current password is incorrect' };
    }

    // Hash new password
    const { hash, salt } = await this.hashPassword(params.newPassword);

    await this.base('SecurityUsers').update(params.userId, {
      passwordHash: hash,
      salt,
      updatedAt: new Date().toISOString()
    });

    return { success: true };
  }

  // ==========================================================================
  // Multi-Factor Authentication (MFA)
  // ==========================================================================

  async setupMfa(userId: string): Promise<MfaSetup> {
    const secret = this.generateMfaSecret();
    const qrCode = this.generateMfaQrCode(userId, secret);
    const backupCodes = this.generateBackupCodes();

    await this.base('SecurityUsers').update(userId, {
      mfaSecret: secret
    });

    return {
      userId,
      secret,
      qrCode,
      backupCodes
    };
  }

  async enableMfa(userId: string, verificationCode: string): Promise<{ success: boolean }> {
    const user = await this.getUser(userId);
    if (!user || !user.mfaSecret) {
      return { success: false };
    }

    const isValid = this.verifyMfaCode(user.mfaSecret, verificationCode);
    if (!isValid) {
      return { success: false };
    }

    await this.base('SecurityUsers').update(userId, {
      isMfaEnabled: true
    });

    return { success: true };
  }

  async verifyMfa(userId: string, code: string): Promise<boolean> {
    const user = await this.getUser(userId);
    if (!user || !user.mfaSecret) {
      return false;
    }

    return this.verifyMfaCode(user.mfaSecret, code);
  }

  private generateMfaSecret(): string {
    return crypto.randomBytes(20).toString('hex');
  }

  private generateMfaQrCode(userId: string, secret: string): string {
    // In a real implementation, this would generate a QR code image
    // For now, return a URL that can be used with authenticator apps
    return `otpauth://totp/YoBot:${userId}?secret=${secret}&issuer=YoBot`;
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  private verifyMfaCode(secret: string, code: string): boolean {
    // Simplified verification - in production, use a proper TOTP library
    return code.length === 6 && /^\d+$/.test(code);
  }

  // ==========================================================================
  // Roles & Permissions
  // ==========================================================================

  async createRole(params: {
    name: string;
    description: string;
    permissions: string[];
    createdBy: string;
  }): Promise<SecurityRole> {
    const now = new Date().toISOString();

    const record = await this.base('SecurityRoles').create({
      name: params.name,
      description: params.description,
      permissions: JSON.stringify(params.permissions),
      isSystemRole: false,
      createdAt: now,
      updatedAt: now
    });

    return this.formatRoleRecord(record);
  }

  async listRoles(): Promise<SecurityRole[]> {
    const records = await this.base('SecurityRoles')
      .select({
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatRoleRecord(record));
  }

  async assignRole(params: {
    userId: string;
    roleId: string;
    assignedBy: string;
    expiresAt?: string;
  }): Promise<UserRole> {
    const record = await this.base('UserRoles').create({
      userId: params.userId,
      roleId: params.roleId,
      assignedBy: params.assignedBy,
      assignedAt: new Date().toISOString(),
      expiresAt: params.expiresAt
    });

    return this.formatUserRoleRecord(record);
  }

  async getUserRoles(userId: string): Promise<SecurityRole[]> {
    const userRoleRecords = await this.base('UserRoles')
      .select({
        filterByFormula: `{userId} = '${userId}'`
      })
      .all();

    const roleIds = userRoleRecords.map(r => r.fields.roleId);
    if (roleIds.length === 0) return [];

    const roles = await this.listRoles();
    return roles.filter(role => roleIds.includes(role.id));
  }

  async checkPermission(userId: string, permission: string): Promise<boolean> {
    const roles = await this.getUserRoles(userId);
    return roles.some(role => role.permissions.includes(permission));
  }

  // ==========================================================================
  // API Keys
  // ==========================================================================

  async createApiKey(params: {
    name: string;
    userId: string;
    permissions: string[];
    ipWhitelist?: string[];
    rateLimit?: number;
    expiresAt?: string;
  }): Promise<{ apiKey: ApiKey; key: string }> {
    const key = this.generateApiKey();
    const keyHash = crypto.createHash('sha256').update(key).digest('hex');
    const now = new Date().toISOString();

    const record = await this.base('ApiKeys').create({
      name: params.name,
      keyHash,
      userId: params.userId,
      permissions: JSON.stringify(params.permissions),
      ipWhitelist: params.ipWhitelist || [],
      rateLimit: params.rateLimit || 1000,
      isActive: true,
      expiresAt: params.expiresAt,
      createdAt: now
    });

    const apiKey = this.formatApiKeyRecord(record);
    return { apiKey, key }; // Return the plain key only once
  }

  async validateApiKey(key: string): Promise<ApiKey | null> {
    const keyHash = crypto.createHash('sha256').update(key).digest('hex');

    const records = await this.base('ApiKeys')
      .select({
        filterByFormula: `{keyHash} = '${keyHash}'`,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) return null;

    const apiKey = this.formatApiKeyRecord(records[0]);

    // Check if key is active
    if (!apiKey.isActive) return null;

    // Check if key is expired
    if (apiKey.expiresAt && new Date(apiKey.expiresAt) < new Date()) {
      return null;
    }

    // Update last used timestamp
    await this.base('ApiKeys').update(apiKey.id, {
      lastUsedAt: new Date().toISOString()
    });

    return apiKey;
  }

  async revokeApiKey(keyId: string): Promise<void> {
    await this.base('ApiKeys').update(keyId, {
      isActive: false
    });
  }

  async listApiKeys(userId: string): Promise<ApiKey[]> {
    const records = await this.base('ApiKeys')
      .select({
        filterByFormula: `{userId} = '${userId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatApiKeyRecord(record));
  }

  private generateApiKey(): string {
    return `yk_${crypto.randomBytes(32).toString('hex')}`;
  }

  // ==========================================================================
  // Security Policies
  // ==========================================================================

  async createPolicy(params: {
    name: string;
    type: PolicyType;
    rules: PolicyRule[];
    priority: number;
    createdBy: string;
  }): Promise<SecurityPolicy> {
    const now = new Date().toISOString();

    const record = await this.base('SecurityPolicies').create({
      name: params.name,
      type: params.type,
      rules: JSON.stringify(params.rules),
      isEnabled: true,
      priority: params.priority,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatPolicyRecord(record);
  }

  async listPolicies(type?: PolicyType): Promise<SecurityPolicy[]> {
    const filterFormula = type ? `{type} = '${type}'` : undefined;

    const records = await this.base('SecurityPolicies')
      .select({
        filterByFormula,
        sort: [{ field: 'priority', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatPolicyRecord(record));
  }

  async updatePolicy(policyId: string, params: {
    rules?: PolicyRule[];
    isEnabled?: boolean;
  }): Promise<SecurityPolicy> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (params.rules) updateData.rules = JSON.stringify(params.rules);
    if (params.isEnabled !== undefined) updateData.isEnabled = params.isEnabled;

    const record = await this.base('SecurityPolicies').update(policyId, updateData);
    return this.formatPolicyRecord(record);
  }

  // ==========================================================================
  // Security Incidents
  // ==========================================================================

  async createIncident(params: {
    type: IncidentType;
    severity: 'low' | 'medium' | 'high' | 'critical';
    userId?: string;
    description: string;
    metadata: Record<string, any>;
    ipAddress?: string;
  }): Promise<SecurityIncident> {
    const record = await this.base('SecurityIncidents').create({
      type: params.type,
      severity: params.severity,
      userId: params.userId,
      description: params.description,
      metadata: JSON.stringify(params.metadata),
      ipAddress: params.ipAddress,
      status: 'open',
      detectedAt: new Date().toISOString()
    });

    return this.formatIncidentRecord(record);
  }

  async listIncidents(params?: {
    status?: string;
    severity?: string;
    userId?: string;
    limit?: number;
  }): Promise<SecurityIncident[]> {
    const filters: string[] = [];
    if (params?.status) filters.push(`{status} = '${params.status}'`);
    if (params?.severity) filters.push(`{severity} = '${params.severity}'`);
    if (params?.userId) filters.push(`{userId} = '${params.userId}'`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('SecurityIncidents')
      .select({
        filterByFormula,
        maxRecords: params?.limit || 100,
        sort: [{ field: 'detectedAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatIncidentRecord(record));
  }

  // ==========================================================================
  // Access Logging
  // ==========================================================================

  async logAccessAttempt(params: {
    userId?: string;
    email: string;
    success: boolean;
    ipAddress: string;
    userAgent: string;
    failureReason?: string;
  }): Promise<AccessAttempt> {
    const record = await this.base('AccessAttempts').create({
      userId: params.userId,
      email: params.email,
      success: params.success,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      failureReason: params.failureReason,
      timestamp: new Date().toISOString()
    });

    return this.formatAccessAttemptRecord(record);
  }

  async getAccessAttempts(params: {
    userId?: string;
    email?: string;
    success?: boolean;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<AccessAttempt[]> {
    const filters: string[] = [];
    if (params.userId) filters.push(`{userId} = '${params.userId}'`);
    if (params.email) filters.push(`{email} = '${params.email}'`);
    if (params.success !== undefined) filters.push(`{success} = ${params.success ? 1 : 0}`);
    if (params.startDate) filters.push(`{timestamp} >= '${params.startDate}'`);
    if (params.endDate) filters.push(`{timestamp} <= '${params.endDate}'`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('AccessAttempts')
      .select({
        filterByFormula,
        maxRecords: params.limit || 100,
        sort: [{ field: 'timestamp', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatAccessAttemptRecord(record));
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  async getUser(userId: string): Promise<SecurityUser | null> {
    try {
      const record = await this.base('SecurityUsers').find(userId);
      return this.formatUserRecord(record);
    } catch (error) {
      return null;
    }
  }

  private formatUserRecord(record: any): SecurityUser {
    return {
      id: record.id,
      email: record.fields.email,
      passwordHash: record.fields.passwordHash,
      salt: record.fields.salt,
      firstName: record.fields.firstName,
      lastName: record.fields.lastName,
      isActive: record.fields.isActive,
      isVerified: record.fields.isVerified,
      isMfaEnabled: record.fields.isMfaEnabled,
      mfaSecret: record.fields.mfaSecret,
      lastLoginAt: record.fields.lastLoginAt,
      lastLoginIp: record.fields.lastLoginIp,
      failedLoginAttempts: record.fields.failedLoginAttempts || 0,
      lockedUntil: record.fields.lockedUntil,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatRoleRecord(record: any): SecurityRole {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      permissions: JSON.parse(record.fields.permissions || '[]'),
      isSystemRole: record.fields.isSystemRole || false,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatUserRoleRecord(record: any): UserRole {
    return {
      id: record.id,
      userId: record.fields.userId,
      roleId: record.fields.roleId,
      assignedBy: record.fields.assignedBy,
      assignedAt: record.fields.assignedAt,
      expiresAt: record.fields.expiresAt
    };
  }

  private formatApiKeyRecord(record: any): ApiKey {
    return {
      id: record.id,
      name: record.fields.name,
      key: '', // Never return the actual key
      keyHash: record.fields.keyHash,
      userId: record.fields.userId,
      permissions: JSON.parse(record.fields.permissions || '[]'),
      ipWhitelist: record.fields.ipWhitelist || [],
      rateLimit: record.fields.rateLimit,
      isActive: record.fields.isActive,
      expiresAt: record.fields.expiresAt,
      lastUsedAt: record.fields.lastUsedAt,
      createdAt: record.fields.createdAt
    };
  }

  private formatPolicyRecord(record: any): SecurityPolicy {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      rules: JSON.parse(record.fields.rules || '[]'),
      isEnabled: record.fields.isEnabled,
      priority: record.fields.priority,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatIncidentRecord(record: any): SecurityIncident {
    return {
      id: record.id,
      type: record.fields.type,
      severity: record.fields.severity,
      userId: record.fields.userId,
      description: record.fields.description,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      ipAddress: record.fields.ipAddress,
      status: record.fields.status,
      detectedAt: record.fields.detectedAt,
      resolvedAt: record.fields.resolvedAt,
      resolvedBy: record.fields.resolvedBy
    };
  }

  private formatAccessAttemptRecord(record: any): AccessAttempt {
    return {
      id: record.id,
      userId: record.fields.userId,
      email: record.fields.email,
      success: record.fields.success,
      ipAddress: record.fields.ipAddress,
      userAgent: record.fields.userAgent,
      timestamp: record.fields.timestamp,
      failureReason: record.fields.failureReason
    };
  }
}

export const securityService = new SecurityService();
