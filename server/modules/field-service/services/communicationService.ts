// Field Service Module - Communication Service
// Call/SMS/email logging, integration with voice module, and communication history

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  combineFilters,
  buildLinkedRecordFilter,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import type {
  Communication,
  Customer,
  Job,
  Technician,
  ServiceResponse,
} from '../types';
import { CommunicationType } from '../constants';
import type { CommunicationTypeType } from '../constants';

// ============================================================================
// COMMUNICATION SERVICE CLASS
// ============================================================================

class CommunicationService {
  /**
   * Log a communication (call, SMS, email, voicemail)
   */
  async logCommunication(
    data: Partial<Communication>,
    userId?: string
  ): Promise<ServiceResponse<Communication>> {
    try {
      // Validate required fields
      if (!data['Customer'] || data['Customer'].length === 0) {
        return { success: false, error: 'Customer is required' };
      }

      if (!data['Communication Type']) {
        return { success: false, error: 'Communication Type is required' };
      }

      if (!data['Direction']) {
        return { success: false, error: 'Direction is required' };
      }

      // Validate customer exists
      const customer = await findRecordById<Customer>(
        Tables.CUSTOMERS,
        data['Customer'][0]
      );
      if (!customer) {
        return { success: false, error: 'Customer not found' };
      }

      const commFields: Record<string, any> = {
        'Customer': data['Customer'],
        'Communication Type': data['Communication Type'],
        'Direction': data['Direction'],
        'From Number': data['From Number'],
        'To Number': data['To Number'],
        'From Email': data['From Email'],
        'To Email': data['To Email'],
        'Subject': data['Subject'],
        'Body': data['Body'],
        'Transcript': data['Transcript'],
        'Duration Seconds': data['Duration Seconds'],
        'Recording URL': data['Recording URL'],
        'Status': data['Status'] || 'completed',
        'Twilio SID': data['Twilio SID'],
        'Sentiment': data['Sentiment'],
        'AI Summary': data['AI Summary'],
        'Occurred At': data['Occurred At'] || new Date().toISOString(),
      };

      if (data['Job']) {
        commFields['Job'] = data['Job'];
      }

      if (data['Technician']) {
        commFields['Technician'] = data['Technician'];
      }

      const communication = await createRecord<Communication>(
        Tables.COMMUNICATIONS,
        commFields
      );

      return { success: true, data: communication };
    } catch (error: any) {
      console.error('Error logging communication:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get communication by ID
   */
  async getCommunicationById(
    communicationId: string
  ): Promise<ServiceResponse<Communication>> {
    try {
      const communication = await findRecordById<Communication>(
        Tables.COMMUNICATIONS,
        communicationId
      );
      if (!communication) {
        return { success: false, error: 'Communication not found' };
      }

      // Fetch related data
      const [customer, job] = await Promise.all([
        communication['Customer']?.[0]
          ? findRecordById<Customer>(Tables.CUSTOMERS, communication['Customer'][0])
          : Promise.resolve(null),
        communication['Job']?.[0]
          ? findRecordById<Job>(Tables.JOBS, communication['Job'][0])
          : Promise.resolve(null),
      ]);

      const enrichedCommunication: Communication = {
        ...communication,
        customer: customer || undefined,
        job: job || undefined,
      };

      return { success: true, data: enrichedCommunication };
    } catch (error: any) {
      console.error('Error fetching communication:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get communications with filters
   */
  async getCommunications(filters?: {
    customerId?: string;
    jobId?: string;
    technicianId?: string;
    communicationType?: CommunicationTypeType;
    direction?: 'inbound' | 'outbound';
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<ServiceResponse<Communication[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.customerId) {
        filterParts.push(buildLinkedRecordFilter('Customer', filters.customerId));
      }

      if (filters?.jobId) {
        filterParts.push(buildLinkedRecordFilter('Job', filters.jobId));
      }

      if (filters?.technicianId) {
        filterParts.push(buildLinkedRecordFilter('Technician', filters.technicianId));
      }

      if (filters?.communicationType) {
        filterParts.push(`{Communication Type} = '${filters.communicationType}'`);
      }

      if (filters?.direction) {
        filterParts.push(`{Direction} = '${filters.direction}'`);
      }

      if (filters?.startDate) {
        filterParts.push(`IS_AFTER({Occurred At}, '${filters.startDate}')`);
      }

      if (filters?.endDate) {
        filterParts.push(`IS_BEFORE({Occurred At}, '${filters.endDate}')`);
      }

      const filterFormula = combineFilters(filterParts);

      const communications = await fetchAllRecords<Communication>(
        Tables.COMMUNICATIONS,
        {
          filterFormula,
          sort: [{ field: 'Occurred At', direction: 'desc' }],
          maxRecords: filters?.limit || 100,
        }
      );

      return { success: true, data: communications };
    } catch (error: any) {
      console.error('Error fetching communications:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get communication history for a customer
   */
  async getCustomerHistory(
    customerId: string,
    limit?: number
  ): Promise<ServiceResponse<Communication[]>> {
    return this.getCommunications({
      customerId,
      limit: limit || 50,
    });
  }

  /**
   * Get recent calls for a customer
   */
  async getRecentCalls(
    customerId: string,
    limit?: number
  ): Promise<ServiceResponse<Communication[]>> {
    return this.getCommunications({
      customerId,
      communicationType: CommunicationType.CALL,
      limit: limit || 10,
    });
  }

  /**
   * Update communication with AI analysis (sentiment, summary)
   */
  async updateCommunicationAnalysis(
    communicationId: string,
    analysis: {
      sentiment?: 'positive' | 'neutral' | 'negative';
      aiSummary?: string;
    }
  ): Promise<ServiceResponse<Communication>> {
    try {
      const communication = await findRecordById<Communication>(
        Tables.COMMUNICATIONS,
        communicationId
      );
      if (!communication) {
        return { success: false, error: 'Communication not found' };
      }

      const updateFields: Record<string, any> = {};

      if (analysis.sentiment) {
        updateFields['Sentiment'] = analysis.sentiment;
      }

      if (analysis.aiSummary) {
        updateFields['AI Summary'] = analysis.aiSummary;
      }

      const updatedCommunication = await updateRecord<Communication>(
        Tables.COMMUNICATIONS,
        communicationId,
        updateFields
      );

      clearCache(`${Tables.COMMUNICATIONS}:${communicationId}`);
      clearTableCache(Tables.COMMUNICATIONS);

      return { success: true, data: updatedCommunication };
    } catch (error: any) {
      console.error('Error updating communication analysis:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get communication statistics for a customer
   */
  async getCustomerCommunicationStats(customerId: string): Promise<ServiceResponse<{
    totalCalls: number;
    totalSMS: number;
    totalEmails: number;
    totalVoicemails: number;
    averageCallDuration: number;
    lastContactDate?: string;
    sentimentBreakdown: {
      positive: number;
      neutral: number;
      negative: number;
    };
  }>> {
    try {
      const communications = await fetchAllRecords<Communication>(
        Tables.COMMUNICATIONS,
        {
          filterFormula: buildLinkedRecordFilter('Customer', customerId),
        }
      );

      const totalCalls = communications.filter(
        (c) => c['Communication Type'] === CommunicationType.CALL
      ).length;

      const totalSMS = communications.filter(
        (c) => c['Communication Type'] === CommunicationType.SMS
      ).length;

      const totalEmails = communications.filter(
        (c) => c['Communication Type'] === CommunicationType.EMAIL
      ).length;

      const totalVoicemails = communications.filter(
        (c) => c['Communication Type'] === CommunicationType.VOICEMAIL
      ).length;

      const calls = communications.filter(
        (c) =>
          c['Communication Type'] === CommunicationType.CALL &&
          c['Duration Seconds'] !== undefined
      );
      const averageCallDuration =
        calls.length > 0
          ? calls.reduce((sum, c) => sum + (c['Duration Seconds'] || 0), 0) / calls.length
          : 0;

      const sortedByDate = communications
        .filter((c) => c['Occurred At'])
        .sort((a, b) => {
          const dateA = a['Occurred At'] || '';
          const dateB = b['Occurred At'] || '';
          return dateB.localeCompare(dateA);
        });

      const lastContactDate = sortedByDate[0]?.['Occurred At'];

      const sentimentBreakdown = {
        positive: communications.filter((c) => c['Sentiment'] === 'positive').length,
        neutral: communications.filter((c) => c['Sentiment'] === 'neutral').length,
        negative: communications.filter((c) => c['Sentiment'] === 'negative').length,
      };

      return {
        success: true,
        data: {
          totalCalls,
          totalSMS,
          totalEmails,
          totalVoicemails,
          averageCallDuration,
          lastContactDate,
          sentimentBreakdown,
        },
      };
    } catch (error: any) {
      console.error('Error getting communication stats:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send SMS (placeholder for Twilio integration)
   */
  async sendSMS(
    to: string,
    message: string,
    customerId?: string,
    jobId?: string
  ): Promise<ServiceResponse<Communication>> {
    try {
      // TODO: Integrate with Twilio for actual SMS sending
      // For now, just log the communication

      const commData: Partial<Communication> = {
        'Communication Type': CommunicationType.SMS,
        'Direction': 'outbound',
        'To Number': to,
        'Body': message,
        'Status': 'sent',
        'Occurred At': new Date().toISOString(),
      };

      if (customerId) {
        commData['Customer'] = [customerId];
      }

      if (jobId) {
        commData['Job'] = [jobId];
      }

      return this.logCommunication(commData);
    } catch (error: any) {
      console.error('Error sending SMS:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send email (placeholder for email service integration)
   */
  async sendEmail(
    to: string,
    subject: string,
    body: string,
    customerId?: string,
    jobId?: string
  ): Promise<ServiceResponse<Communication>> {
    try {
      // TODO: Integrate with email service (SendGrid, AWS SES, etc.)
      // For now, just log the communication

      const commData: Partial<Communication> = {
        'Communication Type': CommunicationType.EMAIL,
        'Direction': 'outbound',
        'To Email': to,
        'Subject': subject,
        'Body': body,
        'Status': 'sent',
        'Occurred At': new Date().toISOString(),
      };

      if (customerId) {
        commData['Customer'] = [customerId];
      }

      if (jobId) {
        commData['Job'] = [jobId];
      }

      return this.logCommunication(commData);
    } catch (error: any) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get unread communications count
   */
  async getUnreadCount(
    filters?: {
      customerId?: string;
      technicianId?: string;
    }
  ): Promise<ServiceResponse<number>> {
    try {
      const filterParts: string[] = [
        `{Direction} = 'inbound'`,
        // Add a field to track read/unread status if needed
      ];

      if (filters?.customerId) {
        filterParts.push(buildLinkedRecordFilter('Customer', filters.customerId));
      }

      if (filters?.technicianId) {
        filterParts.push(buildLinkedRecordFilter('Technician', filters.technicianId));
      }

      const filterFormula = combineFilters(filterParts);

      const communications = await fetchAllRecords<Communication>(
        Tables.COMMUNICATIONS,
        {
          filterFormula,
        }
      );

      return { success: true, data: communications.length };
    } catch (error: any) {
      console.error('Error getting unread count:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const communicationService = new CommunicationService();
export default communicationService;
