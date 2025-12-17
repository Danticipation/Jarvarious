import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';
import twilio from 'twilio';
import type { Twilio } from 'twilio';

export interface SMSMessage {
  messageId?: string;
  to: string | string[];
  from?: string;
  body: string;
  mediaUrl?: string[];
  scheduledAt?: string;
  metadata?: Record<string, any>;
}

export interface SMSLog {
  logId?: string;
  messageId?: string;
  to: string;
  from: string;
  body: string;
  status: SMSStatus;
  provider: string;
  sentAt?: string;
  deliveredAt?: string;
  failedAt?: string;
  errorMessage?: string;
  segments?: number;
  price?: number;
  priceUnit?: string;
  metadata?: Record<string, any>;
}

export type SMSStatus = 'queued' | 'sent' | 'delivered' | 'failed' | 'undelivered';

class SMSService {
  private twilioClient: Twilio | null = null;
  private readonly SMS_LOGS_TABLE = 'tblSMSLogs';
  private defaultFrom: string;

  constructor() {
    this.defaultFrom = process.env.TWILIO_PHONE_NUMBER || '';
    this.initializeTwilio();
  }

  /**
   * Initialize Twilio client
   */
  private initializeTwilio(): void {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;

    if (!accountSid || !authToken) {
      console.warn('Twilio credentials not configured. SMS service will be unavailable.');
      return;
    }

    try {
      this.twilioClient = twilio(accountSid, authToken);
      console.log('Twilio SMS client initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Twilio client:', error);
      this.twilioClient = null;
    }
  }

  /**
   * Send SMS message
   */
  async sendSMS(message: SMSMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      if (!this.twilioClient) {
        return { success: false, error: 'Twilio client not initialized' };
      }

      // Validate required fields
      if (!message.to || !message.body) {
        return { success: false, error: 'Missing required fields: to, body' };
      }

      if (!this.defaultFrom) {
        return { success: false, error: 'Twilio phone number not configured' };
      }

      // If multiple recipients, send to first one only (use sendBulkSMS for multiple)
      const recipient = Array.isArray(message.to) ? message.to[0] : message.to;

      // Prepare message options
      const messageOptions: any = {
        from: message.from || this.defaultFrom,
        to: recipient,
        body: message.body
      };

      // Add media URL if provided
      if (message.mediaUrl && message.mediaUrl.length > 0) {
        messageOptions.mediaUrl = message.mediaUrl;
      }

      // Send SMS via Twilio
      const twilioMessage = await this.twilioClient.messages.create(messageOptions);
      const messageId = twilioMessage.sid;

      // Log to Airtable
      await this.logSMS({
        messageId,
        to: recipient,
        from: messageOptions.from,
        body: message.body,
        status: twilioMessage.status as SMSStatus,
        provider: 'twilio',
        sentAt: new Date().toISOString(),
        segments: twilioMessage.numSegments ? parseInt(twilioMessage.numSegments) : 1,
        price: twilioMessage.price ? parseFloat(twilioMessage.price) : undefined,
        priceUnit: twilioMessage.priceUnit || undefined,
        metadata: message.metadata
      });

      console.log(`SMS sent successfully: ${messageId} to ${recipient}`);
      return { success: true, messageId };

    } catch (error) {
      console.error('SMS send error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Log failure
      const recipient = Array.isArray(message.to) ? message.to[0] : message.to;
      await this.logSMS({
        to: recipient,
        from: message.from || this.defaultFrom,
        body: message.body,
        status: 'failed',
        provider: 'twilio',
        failedAt: new Date().toISOString(),
        errorMessage
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * Send bulk SMS messages (with rate limiting)
   */
  async sendBulkSMS(messages: SMSMessage[], delayMs = 250): Promise<{
    success: boolean;
    sent: number;
    failed: number;
    results: { to: string; messageId?: string; error?: string }[]
  }> {
    const results: { to: string; messageId?: string; error?: string }[] = [];
    let sent = 0;
    let failed = 0;

    for (const message of messages) {
      const recipient = Array.isArray(message.to) ? message.to[0] : message.to;
      const result = await this.sendSMS(message);

      results.push({
        to: recipient,
        messageId: result.messageId,
        error: result.error
      });

      if (result.success) {
        sent++;
      } else {
        failed++;
      }

      // Rate limiting delay (Twilio recommends 250ms between messages)
      if (delayMs > 0 && messages.indexOf(message) < messages.length - 1) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    return {
      success: failed === 0,
      sent,
      failed,
      results
    };
  }

  /**
   * Send SMS to multiple recipients (convenience method)
   */
  async sendBulkSMSToRecipients(
    recipients: string[],
    body: string,
    options?: { from?: string; mediaUrl?: string[]; metadata?: Record<string, any> }
  ): Promise<{
    success: boolean;
    sent: number;
    failed: number;
    results: { to: string; messageId?: string; error?: string }[]
  }> {
    const messages: SMSMessage[] = recipients.map(recipient => ({
      to: recipient,
      body,
      from: options?.from,
      mediaUrl: options?.mediaUrl,
      metadata: options?.metadata
    }));

    return this.sendBulkSMS(messages);
  }

  /**
   * Get SMS status from Twilio
   */
  async getSMSStatus(messageId: string): Promise<{
    success: boolean;
    status?: SMSStatus;
    segments?: number;
    price?: number;
    error?: string
  }> {
    try {
      if (!this.twilioClient) {
        return { success: false, error: 'Twilio client not initialized' };
      }

      const message = await this.twilioClient.messages(messageId).fetch();

      return {
        success: true,
        status: message.status as SMSStatus,
        segments: message.numSegments ? parseInt(message.numSegments) : undefined,
        price: message.price ? parseFloat(message.price) : undefined
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch SMS status'
      };
    }
  }

  /**
   * Update SMS status in Airtable (for webhook callbacks)
   */
  async updateSMSStatus(
    messageId: string,
    status: SMSStatus,
    options?: {
      deliveredAt?: string;
      failedAt?: string;
      errorMessage?: string;
    }
  ): Promise<boolean> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured for SMS status update');
      return false;
    }

    try {
      // Find the record by Message ID
      const findUrl = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.SMS_LOGS_TABLE));
      findUrl.searchParams.append('filterByFormula', `{Message ID} = '${messageId}'`);
      findUrl.searchParams.append('maxRecords', '1');

      const findResponse = await fetch(findUrl.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!findResponse.ok) {
        console.error('Failed to find SMS log:', findResponse.status);
        return false;
      }

      const findResult = await findResponse.json();
      if (!findResult.records || findResult.records.length === 0) {
        console.warn(`SMS log not found for message ID: ${messageId}`);
        return false;
      }

      const recordId = findResult.records[0].id;

      // Update the record
      const updateFields: any = {
        'Status': status
      };

      if (options?.deliveredAt) {
        updateFields['Delivered At'] = options.deliveredAt;
      }
      if (options?.failedAt) {
        updateFields['Failed At'] = options.failedAt;
      }
      if (options?.errorMessage) {
        updateFields['Error Message'] = options.errorMessage;
      }

      const updateResponse = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.SMS_LOGS_TABLE)}/${recordId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: updateFields
        })
      });

      return updateResponse.ok;
    } catch (error) {
      console.error('Error updating SMS status in Airtable:', error);
      return false;
    }
  }

  /**
   * Get SMS logs
   */
  async getSMSLogs(filters?: {
    status?: SMSStatus;
    to?: string;
    limit?: number
  }): Promise<SMSLog[]> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        console.warn('Airtable API key not configured');
        return [];
      }

      let filterFormula = '';
      if (filters?.status) {
        filterFormula = `{Status} = '${filters.status}'`;
      }
      if (filters?.to) {
        const toFilter = `{To Number} = '${filters.to}'`;
        filterFormula = filterFormula ? `AND(${filterFormula}, ${toFilter})` : toFilter;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.SMS_LOGS_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }
      if (filters?.limit) {
        url.searchParams.append('maxRecords', filters.limit.toString());
      }
      url.searchParams.append('sort[0][field]', 'Created Date');
      url.searchParams.append('sort[0][direction]', 'desc');

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch SMS logs:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToSMSLog(record));

    } catch (error) {
      console.error('Error fetching SMS logs:', error);
      return [];
    }
  }

  /**
   * Verify Twilio connection
   */
  async verifyConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.twilioClient) {
        return { success: false, error: 'Twilio client not initialized' };
      }

      // Try to fetch account details to verify connection
      const account = await this.twilioClient.api.accounts.list({ limit: 1 });
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection verification failed'
      };
    }
  }

  /**
   * Get available phone numbers
   */
  async getAvailablePhoneNumbers(): Promise<{ success: boolean; numbers?: string[]; error?: string }> {
    try {
      if (!this.twilioClient) {
        return { success: false, error: 'Twilio client not initialized' };
      }

      const incomingNumbers = await this.twilioClient.incomingPhoneNumbers.list({ limit: 20 });
      const numbers = incomingNumbers.map(num => num.phoneNumber);

      return { success: true, numbers };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch phone numbers'
      };
    }
  }

  /**
   * Log SMS to Airtable
   */
  private async logSMS(log: SMSLog): Promise<boolean> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured for SMS logging');
      return false;
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.SMS_LOGS_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Message ID': log.messageId || '',
              'To Number': log.to,
              'From Number': log.from,
              'Body': log.body,
              'Status': log.status,
              'Provider': log.provider,
              'Sent At': log.sentAt || '',
              'Delivered At': log.deliveredAt || '',
              'Failed At': log.failedAt || '',
              'Error Message': log.errorMessage || '',
              'Segments': log.segments || 1,
              'Price': log.price || 0,
              'Price Unit': log.priceUnit || 'USD',
              'Metadata': log.metadata ? JSON.stringify(log.metadata) : '',
              'Created Date': new Date().toISOString()
            }
          }]
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error logging SMS to Airtable:', error);
      return false;
    }
  }

  /**
   * Transform Airtable record to SMSLog
   */
  private transformAirtableToSMSLog(record: any): SMSLog {
    const fields = record.fields;
    return {
      logId: record.id,
      messageId: fields['Message ID'],
      to: fields['To Number'],
      from: fields['From Number'],
      body: fields['Body'],
      status: fields['Status'] as SMSStatus,
      provider: fields['Provider'],
      sentAt: fields['Sent At'],
      deliveredAt: fields['Delivered At'],
      failedAt: fields['Failed At'],
      errorMessage: fields['Error Message'],
      segments: fields['Segments'],
      price: fields['Price'],
      priceUnit: fields['Price Unit'],
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined
    };
  }
}

export default new SMSService();
