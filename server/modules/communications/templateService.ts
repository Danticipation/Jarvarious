import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';

export interface MessageTemplate {
  templateId?: string;
  name: string;
  type: TemplateType;
  subject?: string; // For email templates
  body: string;
  variables?: string[]; // List of variable names like ['firstName', 'companyName']
  category?: string;
  tags?: string[];
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  metadata?: Record<string, any>;
}

export type TemplateType = 'email' | 'sms' | 'voice' | 'notification';

export interface RenderedTemplate {
  subject?: string;
  body: string;
  missingVariables?: string[];
}

class TemplateService {
  private readonly TEMPLATES_TABLE = 'tblMessageTemplates';
  private templateCache: Map<string, MessageTemplate> = new Map();
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheUpdate: number = 0;

  /**
   * Create a new template
   */
  async createTemplate(template: MessageTemplate): Promise<{ success: boolean; templateId?: string; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      // Validate required fields
      if (!template.name || !template.type || !template.body) {
        return { success: false, error: 'Missing required fields: name, type, body' };
      }

      // Extract variables from template body
      const extractedVariables = this.extractVariables(template.body);
      if (template.subject) {
        const subjectVars = this.extractVariables(template.subject);
        extractedVariables.push(...subjectVars);
      }
      const uniqueVariables = [...new Set(extractedVariables)];

      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.TEMPLATES_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Template Name': template.name,
              'Template Type': template.type,
              'Subject': template.subject || '',
              'Body': template.body,
              'Variables': uniqueVariables.join(', '),
              'Category': template.category || '',
              'Tags': template.tags?.join(', ') || '',
              'Is Active': template.isActive !== false,
              'Metadata': template.metadata ? JSON.stringify(template.metadata) : '',
              'Created Date': new Date().toISOString()
            }
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: `Failed to create template: ${errorText}` };
      }

      const result = await response.json();
      const templateId = result.records[0].id;

      // Clear cache to force reload
      this.clearCache();

      console.log(`Template created successfully: ${templateId}`);
      return { success: true, templateId };

    } catch (error) {
      console.error('Error creating template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create template'
      };
    }
  }

  /**
   * Get template by ID
   */
  async getTemplate(templateId: string): Promise<MessageTemplate | null> {
    // Check cache first
    const cached = this.templateCache.get(templateId);
    if (cached && Date.now() - this.lastCacheUpdate < this.cacheExpiry) {
      return cached;
    }

    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return null;
    }

    try {
      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.TEMPLATES_TABLE)}/${templateId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch template:', response.status);
        return null;
      }

      const result = await response.json();
      const template = this.transformAirtableToTemplate(result);

      // Update cache
      this.templateCache.set(templateId, template);
      this.lastCacheUpdate = Date.now();

      return template;

    } catch (error) {
      console.error('Error fetching template:', error);
      return null;
    }
  }

  /**
   * Get template by name
   */
  async getTemplateByName(name: string): Promise<MessageTemplate | null> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return null;
    }

    try {
      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.TEMPLATES_TABLE));
      url.searchParams.append('filterByFormula', `{Template Name} = '${name}'`);
      url.searchParams.append('maxRecords', '1');

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch template by name:', response.status);
        return null;
      }

      const result = await response.json();
      if (!result.records || result.records.length === 0) {
        return null;
      }

      const template = this.transformAirtableToTemplate(result.records[0]);

      // Update cache
      this.templateCache.set(template.templateId!, template);
      this.lastCacheUpdate = Date.now();

      return template;

    } catch (error) {
      console.error('Error fetching template by name:', error);
      return null;
    }
  }

  /**
   * List templates
   */
  async listTemplates(filters?: {
    type?: TemplateType;
    category?: string;
    isActive?: boolean;
    limit?: number
  }): Promise<MessageTemplate[]> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return [];
    }

    try {
      let filterFormula = '';
      const conditions: string[] = [];

      if (filters?.type) {
        conditions.push(`{Template Type} = '${filters.type}'`);
      }
      if (filters?.category) {
        conditions.push(`{Category} = '${filters.category}'`);
      }
      if (filters?.isActive !== undefined) {
        conditions.push(`{Is Active} = ${filters.isActive ? '1' : '0'}`);
      }

      if (conditions.length > 0) {
        filterFormula = conditions.length === 1 ? conditions[0] : `AND(${conditions.join(', ')})`;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.TEMPLATES_TABLE));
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
        console.error('Failed to fetch templates:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToTemplate(record));

    } catch (error) {
      console.error('Error fetching templates:', error);
      return [];
    }
  }

  /**
   * Update template
   */
  async updateTemplate(
    templateId: string,
    updates: Partial<MessageTemplate>
  ): Promise<{ success: boolean; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      const updateFields: any = {};

      if (updates.name) updateFields['Template Name'] = updates.name;
      if (updates.type) updateFields['Template Type'] = updates.type;
      if (updates.subject !== undefined) updateFields['Subject'] = updates.subject;
      if (updates.body) {
        updateFields['Body'] = updates.body;
        // Re-extract variables if body changes
        const extractedVariables = this.extractVariables(updates.body);
        if (updates.subject) {
          const subjectVars = this.extractVariables(updates.subject);
          extractedVariables.push(...subjectVars);
        }
        const uniqueVariables = [...new Set(extractedVariables)];
        updateFields['Variables'] = uniqueVariables.join(', ');
      }
      if (updates.category !== undefined) updateFields['Category'] = updates.category;
      if (updates.tags) updateFields['Tags'] = updates.tags.join(', ');
      if (updates.isActive !== undefined) updateFields['Is Active'] = updates.isActive;
      if (updates.metadata) updateFields['Metadata'] = JSON.stringify(updates.metadata);

      updateFields['Updated Date'] = new Date().toISOString();

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.TEMPLATES_TABLE)}/${templateId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: updateFields
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: `Failed to update template: ${errorText}` };
      }

      // Clear cache
      this.templateCache.delete(templateId);

      console.log(`Template updated successfully: ${templateId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update template'
      };
    }
  }

  /**
   * Delete template
   */
  async deleteTemplate(templateId: string): Promise<{ success: boolean; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.TEMPLATES_TABLE)}/${templateId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        return { success: false, error: 'Failed to delete template' };
      }

      // Clear from cache
      this.templateCache.delete(templateId);

      console.log(`Template deleted successfully: ${templateId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete template'
      };
    }
  }

  /**
   * Render template with variables
   */
  async renderTemplate(
    templateId: string,
    variables: Record<string, any>
  ): Promise<{ success: boolean; rendered?: RenderedTemplate; error?: string }> {
    try {
      const template = await this.getTemplate(templateId);
      if (!template) {
        return { success: false, error: 'Template not found' };
      }

      const rendered = this.renderTemplateString(template, variables);
      return { success: true, rendered };

    } catch (error) {
      console.error('Error rendering template:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to render template'
      };
    }
  }

  /**
   * Render template by name
   */
  async renderTemplateByName(
    name: string,
    variables: Record<string, any>
  ): Promise<{ success: boolean; rendered?: RenderedTemplate; error?: string }> {
    try {
      const template = await this.getTemplateByName(name);
      if (!template) {
        return { success: false, error: 'Template not found' };
      }

      const rendered = this.renderTemplateString(template, variables);
      return { success: true, rendered };

    } catch (error) {
      console.error('Error rendering template by name:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to render template'
      };
    }
  }

  /**
   * Render template string (helper)
   */
  private renderTemplateString(template: MessageTemplate, variables: Record<string, any>): RenderedTemplate {
    let body = template.body;
    let subject = template.subject || '';
    const missingVariables: string[] = [];

    // Extract all variables from template
    const requiredVariables = template.variables || [];

    // Check for missing variables
    for (const varName of requiredVariables) {
      if (variables[varName] === undefined) {
        missingVariables.push(varName);
      }
    }

    // Replace variables in body
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}|{${key}}`, 'g');
      body = body.replace(regex, String(value));
      if (subject) {
        subject = subject.replace(regex, String(value));
      }
    }

    return {
      subject: subject || undefined,
      body,
      missingVariables: missingVariables.length > 0 ? missingVariables : undefined
    };
  }

  /**
   * Extract variables from template string
   */
  private extractVariables(text: string): string[] {
    const regex = /{{(\w+)}}|{(\w+)}/g;
    const variables: string[] = [];
    let match;

    while ((match = regex.exec(text)) !== null) {
      const varName = match[1] || match[2];
      if (varName) {
        variables.push(varName);
      }
    }

    return variables;
  }

  /**
   * Clear template cache
   */
  clearCache(): void {
    this.templateCache.clear();
    this.lastCacheUpdate = 0;
  }

  /**
   * Transform Airtable record to MessageTemplate
   */
  private transformAirtableToTemplate(record: any): MessageTemplate {
    const fields = record.fields;
    return {
      templateId: record.id,
      name: fields['Template Name'],
      type: fields['Template Type'] as TemplateType,
      subject: fields['Subject'] || undefined,
      body: fields['Body'],
      variables: fields['Variables'] ? fields['Variables'].split(', ').map((v: string) => v.trim()) : [],
      category: fields['Category'] || undefined,
      tags: fields['Tags'] ? fields['Tags'].split(', ').map((t: string) => t.trim()) : [],
      isActive: fields['Is Active'] !== false,
      createdAt: fields['Created Date'],
      updatedAt: fields['Updated Date'],
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined
    };
  }

  /**
   * Get default templates (fallback when Airtable unavailable)
   */
  getDefaultTemplates(): MessageTemplate[] {
    return [
      {
        templateId: 'tpl-welcome-email',
        name: 'Welcome Email',
        type: 'email',
        subject: 'Welcome to YoBot, {{firstName}}!',
        body: `Hi {{firstName}},

Welcome to YoBot! We're excited to have you on board.

Your account has been set up and you can start using your AI assistant right away.

If you have any questions, feel free to reach out to our support team.

Best regards,
The YoBot Team`,
        variables: ['firstName'],
        category: 'onboarding',
        isActive: true
      },
      {
        templateId: 'tpl-quote-sent',
        name: 'Quote Sent',
        type: 'email',
        subject: 'Your YoBot Quote #{{quoteNumber}}',
        body: `Hi {{contactName}},

Thank you for your interest in YoBot! We've prepared a customized quote for {{companyName}}.

Quote Number: {{quoteNumber}}
Total Amount: ${{totalAmount}}

You can view and accept your quote here: {{quoteUrl}}

This quote is valid until {{validUntil}}.

Best regards,
The YoBot Team`,
        variables: ['contactName', 'companyName', 'quoteNumber', 'totalAmount', 'quoteUrl', 'validUntil'],
        category: 'billing',
        isActive: true
      },
      {
        templateId: 'tpl-invoice-sent',
        name: 'Invoice Sent',
        type: 'email',
        subject: 'Invoice #{{invoiceNumber}} from YoBot',
        body: `Hi {{contactName}},

Your invoice is ready for payment.

Invoice Number: {{invoiceNumber}}
Amount Due: ${{amountDue}}
Due Date: {{dueDate}}

Pay online: {{paymentUrl}}

Thank you for your business!

Best regards,
The YoBot Team`,
        variables: ['contactName', 'invoiceNumber', 'amountDue', 'dueDate', 'paymentUrl'],
        category: 'billing',
        isActive: true
      },
      {
        templateId: 'tpl-appointment-reminder',
        name: 'Appointment Reminder',
        type: 'sms',
        body: 'Hi {{firstName}}! Reminder: You have an appointment with {{companyName}} on {{appointmentDate}} at {{appointmentTime}}. Reply CONFIRM to confirm or CANCEL to cancel.',
        variables: ['firstName', 'companyName', 'appointmentDate', 'appointmentTime'],
        category: 'reminders',
        isActive: true
      }
    ];
  }
}

export default new TemplateService();
