import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface Notification {
  notificationId?: string;
  userId: string;
  notificationType: 'info' | 'success' | 'warning' | 'error';
  category: 'system' | 'task' | 'message' | 'alert' | 'reminder' | 'update' | 'other';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  isRead?: boolean;
  readAt?: string;
  channels?: NotificationChannel[];
  actionUrl?: string;
  actionLabel?: string;
  relatedRecordId?: string;
  relatedRecordType?: string;
  metadata?: Record<string, any>;
  expiresAt?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationChannel {
  channel: 'in_app' | 'email' | 'sms' | 'webhook' | 'slack';
  status: 'pending' | 'sent' | 'failed';
  sentAt?: string;
  error?: string;
}

export interface NotificationPreference {
  preferenceId?: string;
  userId: string;
  category: string;
  channels: {
    in_app?: boolean;
    email?: boolean;
    sms?: boolean;
    slack?: boolean;
  };
  enabled?: boolean;
  quietHours?: {
    enabled?: boolean;
    startTime?: string;
    endTime?: string;
    timezone?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationTemplate {
  templateId?: string;
  name: string;
  category: string;
  title: string;
  messageTemplate: string;
  defaultChannels?: string[];
  defaultPriority?: Notification['priority'];
  variables?: string[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationStatistics {
  total: number;
  byType: Record<string, number>;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  unreadCount: number;
  readCount: number;
  sentToday: number;
  sentThisWeek: number;
}

// ============================================================================
// NOTIFICATION SERVICE
// ============================================================================

class NotificationService {
  private notificationsCache: Map<string, { data: Notification; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 2 * 60 * 1000; // 2 minutes

  /**
   * Create notification
   */
  async createNotification(notification: Notification): Promise<{ success: boolean; notificationId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Notifications').create([
        {
          fields: {
            user_id: notification.userId,
            notification_type: notification.notificationType || 'info',
            category: notification.category || 'other',
            title: notification.title,
            message: notification.message,
            priority: notification.priority || 'medium',
            is_read: notification.isRead || false,
            channels: JSON.stringify(notification.channels || []),
            action_url: notification.actionUrl || '',
            action_label: notification.actionLabel || '',
            related_record_id: notification.relatedRecordId || '',
            related_record_type: notification.relatedRecordType || '',
            metadata: JSON.stringify(notification.metadata || {}),
            expires_at: notification.expiresAt || '',
            created_by: notification.createdBy || 'system',
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const notificationId = record[0].id;
      console.log(`Notification created for user ${notification.userId}: ${notification.title}`);

      // Send to channels asynchronously (don't await)
      this.sendToChannels(notificationId, notification).catch(err =>
        console.error('Error sending notification to channels:', err)
      );

      return { success: true, notificationId };

    } catch (error) {
      console.error('Error creating notification:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create notification'
      };
    }
  }

  /**
   * Send notification to channels
   */
  private async sendToChannels(notificationId: string, notification: Notification): Promise<void> {
    const channels = notification.channels || [];

    for (const channelConfig of channels) {
      try {
        if (channelConfig.channel === 'in_app') {
          // In-app notifications are already stored in Airtable
          channelConfig.status = 'sent';
          channelConfig.sentAt = new Date().toISOString();
        } else if (channelConfig.channel === 'email') {
          // Would integrate with communications module email service
          channelConfig.status = 'sent';
          channelConfig.sentAt = new Date().toISOString();
        } else if (channelConfig.channel === 'sms') {
          // Would integrate with communications module SMS service
          channelConfig.status = 'sent';
          channelConfig.sentAt = new Date().toISOString();
        } else if (channelConfig.channel === 'slack') {
          // Would integrate with Slack API
          channelConfig.status = 'sent';
          channelConfig.sentAt = new Date().toISOString();
        } else if (channelConfig.channel === 'webhook') {
          // Would integrate with automation module webhook service
          channelConfig.status = 'sent';
          channelConfig.sentAt = new Date().toISOString();
        }
      } catch (error) {
        channelConfig.status = 'failed';
        channelConfig.error = error instanceof Error ? error.message : 'Failed to send';
      }
    }

    // Update notification with channel statuses
    await base('Notifications').update([
      {
        id: notificationId,
        fields: {
          channels: JSON.stringify(channels),
          updated_at: new Date().toISOString()
        }
      }
    ]);
  }

  /**
   * Get notification by ID
   */
  async getNotification(notificationId: string): Promise<Notification | null> {
    const cached = this.notificationsCache.get(notificationId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Notifications').find(notificationId);

      const notification: Notification = {
        notificationId: record.id,
        userId: record.get('user_id') as string,
        notificationType: record.get('notification_type') as Notification['notificationType'],
        category: record.get('category') as Notification['category'],
        title: record.get('title') as string,
        message: record.get('message') as string,
        priority: record.get('priority') as Notification['priority'],
        isRead: record.get('is_read') as boolean,
        readAt: record.get('read_at') as string,
        channels: record.get('channels') ? JSON.parse(record.get('channels') as string) : [],
        actionUrl: record.get('action_url') as string,
        actionLabel: record.get('action_label') as string,
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        expiresAt: record.get('expires_at') as string,
        createdBy: record.get('created_by') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      };

      this.notificationsCache.set(notificationId, { data: notification, timestamp: Date.now() });
      return notification;

    } catch (error) {
      console.error('Error fetching notification:', error);
      return null;
    }
  }

  /**
   * List notifications with filters
   */
  async listNotifications(filters: {
    userId?: string;
    isRead?: boolean;
    notificationType?: string;
    category?: string;
    priority?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  } = {}): Promise<Notification[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.userId) {
        filterFormulas.push(`{user_id} = '${filters.userId}'`);
      }

      if (filters.isRead !== undefined) {
        filterFormulas.push(`{is_read} = ${filters.isRead ? '1' : '0'}`);
      }

      if (filters.notificationType) {
        filterFormulas.push(`{notification_type} = '${filters.notificationType}'`);
      }

      if (filters.category) {
        filterFormulas.push(`{category} = '${filters.category}'`);
      }

      if (filters.priority) {
        filterFormulas.push(`{priority} = '${filters.priority}'`);
      }

      if (filters.startDate) {
        filterFormulas.push(`IS_AFTER({created_at}, '${filters.startDate}')`);
      }

      if (filters.endDate) {
        filterFormulas.push(`IS_BEFORE({created_at}, '${filters.endDate}')`);
      }

      const records = await base('Notifications')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'created_at', direction: 'desc' }]
        })
        .all();

      return records.map(record => ({
        notificationId: record.id,
        userId: record.get('user_id') as string,
        notificationType: record.get('notification_type') as Notification['notificationType'],
        category: record.get('category') as Notification['category'],
        title: record.get('title') as string,
        message: record.get('message') as string,
        priority: record.get('priority') as Notification['priority'],
        isRead: record.get('is_read') as boolean,
        readAt: record.get('read_at') as string,
        channels: record.get('channels') ? JSON.parse(record.get('channels') as string) : [],
        actionUrl: record.get('action_url') as string,
        actionLabel: record.get('action_label') as string,
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        expiresAt: record.get('expires_at') as string,
        createdBy: record.get('created_by') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

    } catch (error) {
      console.error('Error listing notifications:', error);
      return [];
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Notifications').update([
        {
          id: notificationId,
          fields: {
            is_read: true,
            read_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        }
      ]);

      // Clear cache
      this.notificationsCache.delete(notificationId);

      console.log(`Notification marked as read: ${notificationId}`);
      return { success: true };

    } catch (error) {
      console.error('Error marking notification as read:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mark notification as read'
      };
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const unreadNotifications = await this.listNotifications({ userId, isRead: false, limit: 1000 });

      const updates = unreadNotifications.map(notification => ({
        id: notification.notificationId!,
        fields: {
          is_read: true,
          read_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      }));

      // Airtable batch limit is 10
      const batches = [];
      for (let i = 0; i < updates.length; i += 10) {
        batches.push(updates.slice(i, i + 10));
      }

      let totalUpdated = 0;
      for (const batch of batches) {
        const result = await base('Notifications').update(batch);
        totalUpdated += result.length;
        if (batches.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      console.log(`Marked ${totalUpdated} notifications as read for user ${userId}`);
      return { success: true, count: totalUpdated };

    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to mark all notifications as read'
      };
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Notifications').destroy([notificationId]);
      this.notificationsCache.delete(notificationId);

      console.log(`Notification deleted: ${notificationId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting notification:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete notification'
      };
    }
  }

  /**
   * Get unread count for user
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const unreadNotifications = await this.listNotifications({ userId, isRead: false, limit: 1000 });
      return unreadNotifications.length;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }

  /**
   * Get notification statistics
   */
  async getStatistics(filters?: { userId?: string; startDate?: string; endDate?: string }): Promise<NotificationStatistics> {
    try {
      const notifications = await this.listNotifications({ ...filters, limit: 1000 });

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const byType: Record<string, number> = {};
      const byCategory: Record<string, number> = {};
      const byPriority: Record<string, number> = {};

      let unreadCount = 0;
      let readCount = 0;
      let sentToday = 0;
      let sentThisWeek = 0;

      for (const notification of notifications) {
        byType[notification.notificationType] = (byType[notification.notificationType] || 0) + 1;
        byCategory[notification.category] = (byCategory[notification.category] || 0) + 1;
        byPriority[notification.priority] = (byPriority[notification.priority] || 0) + 1;

        if (notification.isRead) {
          readCount++;
        } else {
          unreadCount++;
        }

        if (notification.createdAt && notification.createdAt >= todayStart) {
          sentToday++;
        }

        if (notification.createdAt && notification.createdAt >= weekStart) {
          sentThisWeek++;
        }
      }

      return {
        total: notifications.length,
        byType,
        byCategory,
        byPriority,
        unreadCount,
        readCount,
        sentToday,
        sentThisWeek
      };

    } catch (error) {
      console.error('Error fetching notification statistics:', error);
      return {
        total: 0,
        byType: {},
        byCategory: {},
        byPriority: {},
        unreadCount: 0,
        readCount: 0,
        sentToday: 0,
        sentThisWeek: 0
      };
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.notificationsCache.clear();
    console.log('Notifications cache cleared');
  }
}

export default new NotificationService();
