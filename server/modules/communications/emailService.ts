import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface EmailMessage {
  messageId?: string;
  to: string | string[];
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  html?: string;
  text?: string;
  attachments?: EmailAttachment[];
  templateId?: string;
  templateData?: Record<string, any>;
  replyTo?: string;
  priority?: 'high' | 'normal' | 'low';
}

export interface EmailAttachment {
  filename: string;
  content?: string | Buffer;
  path?: string;
  contentType?: string;
}

export interface EmailLog {
  logId?: string;
  messageId?: string;
  to: string[];
  from: string;
  subject: string;
  status: EmailStatus;
  provider: string;
  sentAt?: string;
  deliveredAt?: string;
  openedAt?: string;
  clickedAt?: string;
  failedAt?: string;
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export type EmailStatus = 'queued' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'failed' | 'bounced';

class EmailService {
  private transporter: Transporter | null = null;
  private readonly EMAIL_LOGS_TABLE = 'tblEmailLogs';
  private defaultFrom: string;

  constructor() {
    this.defaultFrom = process.env.EMAIL_FROM || 'YoBot <noreply@yobot.bot>';
    this.initializeTransporter();
  }

  /**
   * Initialize email transporter based on environment configuration
   */
  private initializeTransporter(): void {
    const provider = process.env.EMAIL_PROVIDER || 'smtp';

    if (provider === 'sendgrid') {
      // SendGrid SMTP configuration
      this.transporter = nodemailer.createTransport({
        host: 'smtp.sendgrid.net',
        port: 587,
        secure: false,
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY
        }
      });
    } else if (provider === 'ses') {
      // AWS SES configuration
      this.transporter = nodemailer.createTransporter({
        host: process.env.SES_HOST || 'email-smtp.us-east-1.amazonaws.com',
        port: 587,
        secure: false,
        auth: {
          user: process.env.SES_ACCESS_KEY,
          pass: process.env.SES_SECRET_KEY
        }
      });
    } else {
      // Generic SMTP configuration
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'localhost',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD
        } : undefined
      });
    }
  }

  /**
   * Send email
   */
  async sendEmail(message: EmailMessage): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      if (!this.transporter) {
        return { success: false, error: 'Email transporter not initialized' };
      }

      // Validate required fields
      if (!message.to || !message.subject) {
        return { success: false, error: 'Missing required fields: to, subject' };
      }

      if (!message.html && !message.text) {
        return { success: false, error: 'Email must have either html or text content' };
      }

      // Prepare email options
      const mailOptions = {
        from: message.from || this.defaultFrom,
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        cc: message.cc ? (Array.isArray(message.cc) ? message.cc.join(', ') : message.cc) : undefined,
        bcc: message.bcc ? (Array.isArray(message.bcc) ? message.bcc.join(', ') : message.bcc) : undefined,
        subject: message.subject,
        html: message.html,
        text: message.text,
        attachments: message.attachments,
        replyTo: message.replyTo,
        priority: message.priority || 'normal'
      };

      // Send email
      const info = await this.transporter.sendMail(mailOptions);
      const messageId = info.messageId;

      // Log to Airtable
      await this.logEmail({
        messageId,
        to: Array.isArray(message.to) ? message.to : [message.to],
        from: mailOptions.from,
        subject: message.subject,
        status: 'sent',
        provider: process.env.EMAIL_PROVIDER || 'smtp',
        sentAt: new Date().toISOString(),
        metadata: {
          templateId: message.templateId,
          priority: message.priority
        }
      });

      console.log(`Email sent successfully: ${messageId}`);
      return { success: true, messageId };

    } catch (error) {
      console.error('Email send error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      // Log failure
      await this.logEmail({
        to: Array.isArray(message.to) ? message.to : [message.to],
        from: message.from || this.defaultFrom,
        subject: message.subject,
        status: 'failed',
        provider: process.env.EMAIL_PROVIDER || 'smtp',
        failedAt: new Date().toISOString(),
        errorMessage
      });

      return { success: false, error: errorMessage };
    }
  }

  /**
   * Send bulk emails (with rate limiting)
   */
  async sendBulkEmails(messages: EmailMessage[], delayMs = 100): Promise<{
    success: boolean;
    sent: number;
    failed: number;
    results: { messageId?: string; error?: string }[]
  }> {
    const results: { messageId?: string; error?: string }[] = [];
    let sent = 0;
    let failed = 0;

    for (const message of messages) {
      const result = await this.sendEmail(message);
      results.push(result);

      if (result.success) {
        sent++;
      } else {
        failed++;
      }

      // Rate limiting delay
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
   * Send template-based email
   */
  async sendTemplateEmail(to: string | string[], templateId: string, templateData: Record<string, any>): Promise<{
    success: boolean;
    messageId?: string;
    error?: string
  }> {
    // This is a placeholder - you would integrate with your template service
    // For now, we'll just send a basic email
    return this.sendEmail({
      to,
      subject: `Template Email: ${templateId}`,
      html: `<p>Template data: ${JSON.stringify(templateData)}</p>`,
      templateId,
      templateData
    });
  }

  /**
   * Verify email transporter connection
   */
  async verifyConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      if (!this.transporter) {
        return { success: false, error: 'Email transporter not initialized' };
      }

      await this.transporter.verify();
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection verification failed'
      };
    }
  }

  /**
   * Get email logs
   */
  async getEmailLogs(filters?: {
    status?: EmailStatus;
    to?: string;
    limit?: number
  }): Promise<EmailLog[]> {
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
        const toFilter = `FIND('${filters.to}', {To Addresses})`;
        filterFormula = filterFormula ? `AND(${filterFormula}, ${toFilter})` : toFilter;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.EMAIL_LOGS_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }
      if (filters?.limit) {
        url.searchParams.append('maxRecords', filters.limit.toString());
      }

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch email logs:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToEmailLog(record));

    } catch (error) {
      console.error('Error fetching email logs:', error);
      return [];
    }
  }

  /**
   * Log email to Airtable
   */
  private async logEmail(log: EmailLog): Promise<boolean> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured for email logging');
      return false;
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.EMAIL_LOGS_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Message ID': log.messageId || '',
              'To Addresses': log.to.join(', '),
              'From Address': log.from,
              'Subject': log.subject,
              'Status': log.status,
              'Provider': log.provider,
              'Sent At': log.sentAt || '',
              'Delivered At': log.deliveredAt || '',
              'Opened At': log.openedAt || '',
              'Clicked At': log.clickedAt || '',
              'Failed At': log.failedAt || '',
              'Error Message': log.errorMessage || '',
              'Metadata': log.metadata ? JSON.stringify(log.metadata) : '',
              'Created Date': new Date().toISOString()
            }
          }]
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error logging email to Airtable:', error);
      return false;
    }
  }

  /**
   * Transform Airtable record to EmailLog
   */
  private transformAirtableToEmailLog(record: any): EmailLog {
    const fields = record.fields;
    return {
      logId: record.id,
      messageId: fields['Message ID'],
      to: fields['To Addresses'] ? fields['To Addresses'].split(', ') : [],
      from: fields['From Address'],
      subject: fields['Subject'],
      status: fields['Status'] as EmailStatus,
      provider: fields['Provider'],
      sentAt: fields['Sent At'],
      deliveredAt: fields['Delivered At'],
      openedAt: fields['Opened At'],
      clickedAt: fields['Clicked At'],
      failedAt: fields['Failed At'],
      errorMessage: fields['Error Message'],
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined
    };
  }
}

export default new EmailService();
