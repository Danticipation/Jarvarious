import Airtable from 'airtable';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';
const jwtSecret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface User {
  userId?: string;
  email: string;
  password?: string; // Only used for creation/update, never returned
  firstName: string;
  lastName: string;
  role: 'admin' | 'manager' | 'agent' | 'viewer';
  status: 'active' | 'inactive' | 'suspended';
  phoneNumber?: string;
  avatar?: string;
  teamIds?: string[];
  permissions?: string[];
  settings?: UserSettings;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface UserSettings {
  notifications?: {
    email?: boolean;
    sms?: boolean;
    slack?: boolean;
    inApp?: boolean;
  };
  preferences?: {
    theme?: 'light' | 'dark' | 'auto';
    language?: string;
    timezone?: string;
    dateFormat?: string;
    timeFormat?: '12h' | '24h';
  };
  privacy?: {
    showOnlineStatus?: boolean;
    showEmail?: boolean;
    showPhone?: boolean;
  };
}

export interface UserSession {
  sessionId?: string;
  userId: string;
  token: string;
  refreshToken?: string;
  expiresAt: string;
  createdAt: string;
  lastActivityAt?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthResult {
  success: boolean;
  user?: Omit<User, 'password'>;
  token?: string;
  refreshToken?: string;
  error?: string;
}

export interface UserStatistics {
  total: number;
  byRole: Record<string, number>;
  byStatus: Record<string, number>;
  activeToday: number;
  activeThisWeek: number;
  newThisMonth: number;
  avgSessionDuration: number;
}

// ============================================================================
// USER SERVICE
// ============================================================================

class UserService {
  private usersCache: Map<string, { data: Omit<User, 'password'>; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  private readonly SALT_ROUNDS = 10;

  /**
   * Hash password using bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Compare password with hash
   */
  private async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generate JWT token
   */
  private generateToken(userId: string, email: string, role: string): string {
    return jwt.sign(
      { userId, email, role },
      jwtSecret,
      { expiresIn: '24h' }
    );
  }

  /**
   * Generate refresh token
   */
  private generateRefreshToken(userId: string): string {
    return jwt.sign(
      { userId, type: 'refresh' },
      jwtSecret,
      { expiresIn: '30d' }
    );
  }

  /**
   * Verify JWT token
   */
  verifyToken(token: string): { userId: string; email: string; role: string } | null {
    try {
      const decoded = jwt.verify(token, jwtSecret) as any;
      return { userId: decoded.userId, email: decoded.email, role: decoded.role };
    } catch (error) {
      return null;
    }
  }

  /**
   * Remove password from user object
   */
  private sanitizeUser(user: User): Omit<User, 'password'> {
    const { password, ...sanitized } = user;
    return sanitized;
  }

  /**
   * Create user
   */
  async createUser(user: User): Promise<{ success: boolean; userId?: string; error?: string }> {
    try {
      // Check if email already exists
      const existingUsers = await base('Users')
        .select({
          filterByFormula: `{email} = '${user.email}'`,
          maxRecords: 1
        })
        .all();

      if (existingUsers.length > 0) {
        return { success: false, error: 'Email already exists' };
      }

      // Hash password
      const hashedPassword = await this.hashPassword(user.password || '');

      const now = new Date().toISOString();

      const record = await base('Users').create([
        {
          fields: {
            email: user.email,
            password: hashedPassword,
            first_name: user.firstName,
            last_name: user.lastName,
            role: user.role || 'agent',
            status: user.status || 'active',
            phone_number: user.phoneNumber || '',
            avatar: user.avatar || '',
            team_ids: JSON.stringify(user.teamIds || []),
            permissions: JSON.stringify(user.permissions || []),
            settings: JSON.stringify(user.settings || {}),
            created_by: user.createdBy || 'system',
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const userId = record[0].id;
      console.log(`User created: ${user.email}`);

      return { success: true, userId };

    } catch (error) {
      console.error('Error creating user:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create user'
      };
    }
  }

  /**
   * Authenticate user
   */
  async authenticate(email: string, password: string): Promise<AuthResult> {
    try {
      const records = await base('Users')
        .select({
          filterByFormula: `AND({email} = '${email}', {status} = 'active')`,
          maxRecords: 1
        })
        .all();

      if (records.length === 0) {
        return { success: false, error: 'Invalid email or password' };
      }

      const record = records[0];
      const storedPassword = record.get('password') as string;

      // Verify password
      const isValid = await this.comparePassword(password, storedPassword);
      if (!isValid) {
        return { success: false, error: 'Invalid email or password' };
      }

      // Update last login
      await base('Users').update([
        {
          id: record.id,
          fields: {
            last_login_at: new Date().toISOString()
          }
        }
      ]);

      // Generate tokens
      const userId = record.id;
      const role = record.get('role') as string;
      const token = this.generateToken(userId, email, role);
      const refreshToken = this.generateRefreshToken(userId);

      // Build user object
      const user: Omit<User, 'password'> = {
        userId: record.id,
        email: record.get('email') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        role: role as User['role'],
        status: record.get('status') as User['status'],
        phoneNumber: record.get('phone_number') as string,
        avatar: record.get('avatar') as string,
        teamIds: record.get('team_ids') ? JSON.parse(record.get('team_ids') as string) : [],
        permissions: record.get('permissions') ? JSON.parse(record.get('permissions') as string) : [],
        settings: record.get('settings') ? JSON.parse(record.get('settings') as string) : {},
        lastLoginAt: record.get('last_login_at') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      return { success: true, user, token, refreshToken };

    } catch (error) {
      console.error('Error authenticating user:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Authentication failed'
      };
    }
  }

  /**
   * Get user by ID
   */
  async getUser(userId: string): Promise<Omit<User, 'password'> | null> {
    const cached = this.usersCache.get(userId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Users').find(userId);

      const user: Omit<User, 'password'> = {
        userId: record.id,
        email: record.get('email') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        role: record.get('role') as User['role'],
        status: record.get('status') as User['status'],
        phoneNumber: record.get('phone_number') as string,
        avatar: record.get('avatar') as string,
        teamIds: record.get('team_ids') ? JSON.parse(record.get('team_ids') as string) : [],
        permissions: record.get('permissions') ? JSON.parse(record.get('permissions') as string) : [],
        settings: record.get('settings') ? JSON.parse(record.get('settings') as string) : {},
        lastLoginAt: record.get('last_login_at') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      this.usersCache.set(userId, { data: user, timestamp: Date.now() });
      return user;

    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<Omit<User, 'password'> | null> {
    try {
      const records = await base('Users')
        .select({
          filterByFormula: `{email} = '${email}'`,
          maxRecords: 1
        })
        .all();

      if (records.length === 0) {
        return null;
      }

      const record = records[0];
      const user: Omit<User, 'password'> = {
        userId: record.id,
        email: record.get('email') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        role: record.get('role') as User['role'],
        status: record.get('status') as User['status'],
        phoneNumber: record.get('phone_number') as string,
        avatar: record.get('avatar') as string,
        teamIds: record.get('team_ids') ? JSON.parse(record.get('team_ids') as string) : [],
        permissions: record.get('permissions') ? JSON.parse(record.get('permissions') as string) : [],
        settings: record.get('settings') ? JSON.parse(record.get('settings') as string) : {},
        lastLoginAt: record.get('last_login_at') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      return user;

    } catch (error) {
      console.error('Error fetching user by email:', error);
      return null;
    }
  }

  /**
   * List users with filters
   */
  async listUsers(filters: {
    role?: string;
    status?: string;
    teamId?: string;
    limit?: number;
  } = {}): Promise<Omit<User, 'password'>[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.role) {
        filterFormulas.push(`{role} = '${filters.role}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      const records = await base('Users')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'created_at', direction: 'desc' }]
        })
        .all();

      let users = records.map(record => ({
        userId: record.id,
        email: record.get('email') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        role: record.get('role') as User['role'],
        status: record.get('status') as User['status'],
        phoneNumber: record.get('phone_number') as string,
        avatar: record.get('avatar') as string,
        teamIds: record.get('team_ids') ? JSON.parse(record.get('team_ids') as string) : [],
        permissions: record.get('permissions') ? JSON.parse(record.get('permissions') as string) : [],
        settings: record.get('settings') ? JSON.parse(record.get('settings') as string) : {},
        lastLoginAt: record.get('last_login_at') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

      // Filter by team if provided
      if (filters.teamId) {
        users = users.filter(user => user.teamIds?.includes(filters.teamId!));
      }

      return users;

    } catch (error) {
      console.error('Error listing users:', error);
      return [];
    }
  }

  /**
   * Update user
   */
  async updateUser(userId: string, updates: Partial<User>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.email) fields.email = updates.email;
      if (updates.firstName) fields.first_name = updates.firstName;
      if (updates.lastName) fields.last_name = updates.lastName;
      if (updates.role) fields.role = updates.role;
      if (updates.status) fields.status = updates.status;
      if (updates.phoneNumber !== undefined) fields.phone_number = updates.phoneNumber;
      if (updates.avatar !== undefined) fields.avatar = updates.avatar;
      if (updates.teamIds !== undefined) fields.team_ids = JSON.stringify(updates.teamIds);
      if (updates.permissions !== undefined) fields.permissions = JSON.stringify(updates.permissions);
      if (updates.settings !== undefined) fields.settings = JSON.stringify(updates.settings);

      // Hash password if updated
      if (updates.password) {
        fields.password = await this.hashPassword(updates.password);
      }

      await base('Users').update([{ id: userId, fields }]);

      // Clear cache
      this.usersCache.delete(userId);

      console.log(`User updated: ${userId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating user:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update user'
      };
    }
  }

  /**
   * Delete user
   */
  async deleteUser(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Users').destroy([userId]);
      this.usersCache.delete(userId);

      console.log(`User deleted: ${userId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting user:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete user'
      };
    }
  }

  /**
   * Change password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const record = await base('Users').find(userId);
      const storedPassword = record.get('password') as string;

      // Verify current password
      const isValid = await this.comparePassword(currentPassword, storedPassword);
      if (!isValid) {
        return { success: false, error: 'Current password is incorrect' };
      }

      // Hash and update new password
      const hashedPassword = await this.hashPassword(newPassword);
      await base('Users').update([
        {
          id: userId,
          fields: {
            password: hashedPassword,
            updated_at: new Date().toISOString()
          }
        }
      ]);

      console.log(`Password changed for user: ${userId}`);
      return { success: true };

    } catch (error) {
      console.error('Error changing password:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to change password'
      };
    }
  }

  /**
   * Reset password (admin function)
   */
  async resetPassword(userId: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const hashedPassword = await this.hashPassword(newPassword);
      await base('Users').update([
        {
          id: userId,
          fields: {
            password: hashedPassword,
            updated_at: new Date().toISOString()
          }
        }
      ]);

      console.log(`Password reset for user: ${userId}`);
      return { success: true };

    } catch (error) {
      console.error('Error resetting password:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to reset password'
      };
    }
  }

  /**
   * Get user statistics
   */
  async getStatistics(filters?: { startDate?: string; endDate?: string }): Promise<UserStatistics> {
    try {
      const users = await this.listUsers({ limit: 1000 });

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const byRole: Record<string, number> = {};
      const byStatus: Record<string, number> = {};

      let activeToday = 0;
      let activeThisWeek = 0;
      let newThisMonth = 0;

      for (const user of users) {
        byRole[user.role] = (byRole[user.role] || 0) + 1;
        byStatus[user.status] = (byStatus[user.status] || 0) + 1;

        if (user.lastLoginAt && user.lastLoginAt >= todayStart) {
          activeToday++;
        }

        if (user.lastLoginAt && user.lastLoginAt >= weekStart) {
          activeThisWeek++;
        }

        if (user.createdAt && user.createdAt >= monthStart) {
          newThisMonth++;
        }
      }

      return {
        total: users.length,
        byRole,
        byStatus,
        activeToday,
        activeThisWeek,
        newThisMonth,
        avgSessionDuration: 0 // Would need session tracking to calculate
      };

    } catch (error) {
      console.error('Error fetching user statistics:', error);
      return {
        total: 0,
        byRole: {},
        byStatus: {},
        activeToday: 0,
        activeThisWeek: 0,
        newThisMonth: 0,
        avgSessionDuration: 0
      };
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.usersCache.clear();
    console.log('Users cache cleared');
  }
}

export default new UserService();
