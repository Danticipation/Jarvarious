import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface Customer {
  customerId?: string;
  companyName?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  customerType: 'prospect' | 'lead' | 'active' | 'inactive' | 'churned';
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost';
  industry?: string;
  companySize?: string;
  website?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  assignedTo?: string;
  source?: string;
  lifetimeValue?: number;
  monthlyRevenue?: number;
  tags?: string[];
  customFields?: Record<string, any>;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  lastContactDate?: string;
}

export interface Contact {
  contactId?: string;
  customerId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  title?: string;
  role?: string;
  isPrimary?: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerInteraction {
  interactionId?: string;
  customerId: string;
  interactionType: 'call' | 'email' | 'meeting' | 'note' | 'task' | 'quote' | 'invoice' | 'support';
  subject?: string;
  description?: string;
  relatedRecordId?: string;
  relatedRecordType?: string;
  userId?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface CustomerStatistics {
  total: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  byIndustry: Record<string, number>;
  totalLifetimeValue: number;
  totalMonthlyRevenue: number;
  activeCustomers: number;
  churnedThisMonth: number;
  newThisMonth: number;
  avgLifetimeValue: number;
}

// ============================================================================
// CUSTOMER SERVICE
// ============================================================================

class CustomerService {
  private customersCache: Map<string, { data: Customer; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create customer
   */
  async createCustomer(customer: Customer): Promise<{ success: boolean; customerId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Customers').create([
        {
          fields: {
            company_name: customer.companyName || '',
            first_name: customer.firstName,
            last_name: customer.lastName,
            email: customer.email,
            phone: customer.phone || '',
            customer_type: customer.customerType,
            status: customer.status || 'new',
            industry: customer.industry || '',
            company_size: customer.companySize || '',
            website: customer.website || '',
            address: JSON.stringify(customer.address || {}),
            assigned_to: customer.assignedTo || '',
            source: customer.source || '',
            lifetime_value: customer.lifetimeValue || 0,
            monthly_revenue: customer.monthlyRevenue || 0,
            tags: JSON.stringify(customer.tags || []),
            custom_fields: JSON.stringify(customer.customFields || {}),
            notes: customer.notes || '',
            created_by: customer.createdBy || 'system',
            created_at: now,
            updated_at: now,
            last_contact_date: customer.lastContactDate || ''
          }
        }
      ]);

      const customerId = record[0].id;
      console.log(`Customer created: ${customer.firstName} ${customer.lastName}`);

      return { success: true, customerId };

    } catch (error) {
      console.error('Error creating customer:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create customer'
      };
    }
  }

  /**
   * Get customer by ID
   */
  async getCustomer(customerId: string): Promise<Customer | null> {
    const cached = this.customersCache.get(customerId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Customers').find(customerId);

      const customer: Customer = {
        customerId: record.id,
        companyName: record.get('company_name') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        email: record.get('email') as string,
        phone: record.get('phone') as string,
        customerType: record.get('customer_type') as Customer['customerType'],
        status: record.get('status') as Customer['status'],
        industry: record.get('industry') as string,
        companySize: record.get('company_size') as string,
        website: record.get('website') as string,
        address: record.get('address') ? JSON.parse(record.get('address') as string) : {},
        assignedTo: record.get('assigned_to') as string,
        source: record.get('source') as string,
        lifetimeValue: record.get('lifetime_value') as number,
        monthlyRevenue: record.get('monthly_revenue') as number,
        tags: record.get('tags') ? JSON.parse(record.get('tags') as string) : [],
        customFields: record.get('custom_fields') ? JSON.parse(record.get('custom_fields') as string) : {},
        notes: record.get('notes') as string,
        createdBy: record.get('created_by') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        lastContactDate: record.get('last_contact_date') as string
      };

      this.customersCache.set(customerId, { data: customer, timestamp: Date.now() });
      return customer;

    } catch (error) {
      console.error('Error fetching customer:', error);
      return null;
    }
  }

  /**
   * List customers with filters
   */
  async listCustomers(filters: {
    customerType?: string;
    status?: string;
    industry?: string;
    assignedTo?: string;
    tags?: string[];
    source?: string;
    limit?: number;
  } = {}): Promise<Customer[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.customerType) {
        filterFormulas.push(`{customer_type} = '${filters.customerType}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      if (filters.industry) {
        filterFormulas.push(`{industry} = '${filters.industry}'`);
      }

      if (filters.assignedTo) {
        filterFormulas.push(`{assigned_to} = '${filters.assignedTo}'`);
      }

      if (filters.source) {
        filterFormulas.push(`{source} = '${filters.source}'`);
      }

      const records = await base('Customers')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'created_at', direction: 'desc' }]
        })
        .all();

      let customers = records.map(record => ({
        customerId: record.id,
        companyName: record.get('company_name') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        email: record.get('email') as string,
        phone: record.get('phone') as string,
        customerType: record.get('customer_type') as Customer['customerType'],
        status: record.get('status') as Customer['status'],
        industry: record.get('industry') as string,
        companySize: record.get('company_size') as string,
        website: record.get('website') as string,
        address: record.get('address') ? JSON.parse(record.get('address') as string) : {},
        assignedTo: record.get('assigned_to') as string,
        source: record.get('source') as string,
        lifetimeValue: record.get('lifetime_value') as number,
        monthlyRevenue: record.get('monthly_revenue') as number,
        tags: record.get('tags') ? JSON.parse(record.get('tags') as string) : [],
        customFields: record.get('custom_fields') ? JSON.parse(record.get('custom_fields') as string) : {},
        notes: record.get('notes') as string,
        createdBy: record.get('created_by') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        lastContactDate: record.get('last_contact_date') as string
      }));

      // Filter by tags if provided
      if (filters.tags && filters.tags.length > 0) {
        customers = customers.filter(customer =>
          filters.tags!.some(tag => customer.tags?.includes(tag))
        );
      }

      return customers;

    } catch (error) {
      console.error('Error listing customers:', error);
      return [];
    }
  }

  /**
   * Update customer
   */
  async updateCustomer(customerId: string, updates: Partial<Customer>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.companyName !== undefined) fields.company_name = updates.companyName;
      if (updates.firstName) fields.first_name = updates.firstName;
      if (updates.lastName) fields.last_name = updates.lastName;
      if (updates.email) fields.email = updates.email;
      if (updates.phone !== undefined) fields.phone = updates.phone;
      if (updates.customerType) fields.customer_type = updates.customerType;
      if (updates.status) fields.status = updates.status;
      if (updates.industry !== undefined) fields.industry = updates.industry;
      if (updates.companySize !== undefined) fields.company_size = updates.companySize;
      if (updates.website !== undefined) fields.website = updates.website;
      if (updates.address !== undefined) fields.address = JSON.stringify(updates.address);
      if (updates.assignedTo !== undefined) fields.assigned_to = updates.assignedTo;
      if (updates.source !== undefined) fields.source = updates.source;
      if (updates.lifetimeValue !== undefined) fields.lifetime_value = updates.lifetimeValue;
      if (updates.monthlyRevenue !== undefined) fields.monthly_revenue = updates.monthlyRevenue;
      if (updates.tags !== undefined) fields.tags = JSON.stringify(updates.tags);
      if (updates.customFields !== undefined) fields.custom_fields = JSON.stringify(updates.customFields);
      if (updates.notes !== undefined) fields.notes = updates.notes;
      if (updates.lastContactDate !== undefined) fields.last_contact_date = updates.lastContactDate;

      await base('Customers').update([{ id: customerId, fields }]);

      // Clear cache
      this.customersCache.delete(customerId);

      console.log(`Customer updated: ${customerId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating customer:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update customer'
      };
    }
  }

  /**
   * Delete customer
   */
  async deleteCustomer(customerId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Customers').destroy([customerId]);
      this.customersCache.delete(customerId);

      console.log(`Customer deleted: ${customerId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting customer:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete customer'
      };
    }
  }

  /**
   * Search customers
   */
  async searchCustomers(query: string, options: { limit?: number } = {}): Promise<Customer[]> {
    try {
      const allCustomers = await this.listCustomers({ limit: options.limit || 100 });

      const lowerQuery = query.toLowerCase();

      return allCustomers.filter(customer => {
        const searchableFields = [
          customer.companyName,
          customer.firstName,
          customer.lastName,
          customer.email,
          customer.phone,
          customer.industry,
          customer.website
        ];

        return searchableFields.some(field =>
          field?.toLowerCase().includes(lowerQuery)
        );
      });

    } catch (error) {
      console.error('Error searching customers:', error);
      return [];
    }
  }

  /**
   * Get customer statistics
   */
  async getStatistics(filters?: { assignedTo?: string; startDate?: string; endDate?: string }): Promise<CustomerStatistics> {
    try {
      const customers = await this.listCustomers({ limit: 1000, ...filters });

      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const byType: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      const byIndustry: Record<string, number> = {};

      let totalLifetimeValue = 0;
      let totalMonthlyRevenue = 0;
      let activeCustomers = 0;
      let churnedThisMonth = 0;
      let newThisMonth = 0;

      for (const customer of customers) {
        byType[customer.customerType] = (byType[customer.customerType] || 0) + 1;
        byStatus[customer.status] = (byStatus[customer.status] || 0) + 1;
        if (customer.industry) {
          byIndustry[customer.industry] = (byIndustry[customer.industry] || 0) + 1;
        }

        totalLifetimeValue += customer.lifetimeValue || 0;
        totalMonthlyRevenue += customer.monthlyRevenue || 0;

        if (customer.customerType === 'active') {
          activeCustomers++;
        }

        if (customer.customerType === 'churned' && customer.updatedAt && customer.updatedAt >= monthStart) {
          churnedThisMonth++;
        }

        if (customer.createdAt && customer.createdAt >= monthStart) {
          newThisMonth++;
        }
      }

      return {
        total: customers.length,
        byType,
        byStatus,
        byIndustry,
        totalLifetimeValue,
        totalMonthlyRevenue,
        activeCustomers,
        churnedThisMonth,
        newThisMonth,
        avgLifetimeValue: customers.length > 0 ? totalLifetimeValue / customers.length : 0
      };

    } catch (error) {
      console.error('Error fetching customer statistics:', error);
      return {
        total: 0,
        byType: {},
        byStatus: {},
        byIndustry: {},
        totalLifetimeValue: 0,
        totalMonthlyRevenue: 0,
        activeCustomers: 0,
        churnedThisMonth: 0,
        newThisMonth: 0,
        avgLifetimeValue: 0
      };
    }
  }

  /**
   * Add contact
   */
  async addContact(contact: Contact): Promise<{ success: boolean; contactId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Customer_Contacts').create([
        {
          fields: {
            customer_id: contact.customerId,
            first_name: contact.firstName,
            last_name: contact.lastName,
            email: contact.email,
            phone: contact.phone || '',
            title: contact.title || '',
            role: contact.role || '',
            is_primary: contact.isPrimary || false,
            notes: contact.notes || '',
            created_at: now,
            updated_at: now
          }
        }
      ]);

      const contactId = record[0].id;
      console.log(`Contact added to customer ${contact.customerId}`);

      return { success: true, contactId };

    } catch (error) {
      console.error('Error adding contact:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add contact'
      };
    }
  }

  /**
   * Get customer contacts
   */
  async getContacts(customerId: string): Promise<Contact[]> {
    try {
      const records = await base('Customer_Contacts')
        .select({
          filterByFormula: `{customer_id} = '${customerId}'`,
          sort: [{ field: 'created_at', direction: 'asc' }]
        })
        .all();

      return records.map(record => ({
        contactId: record.id,
        customerId: record.get('customer_id') as string,
        firstName: record.get('first_name') as string,
        lastName: record.get('last_name') as string,
        email: record.get('email') as string,
        phone: record.get('phone') as string,
        title: record.get('title') as string,
        role: record.get('role') as string,
        isPrimary: record.get('is_primary') as boolean,
        notes: record.get('notes') as string,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string
      }));

    } catch (error) {
      console.error('Error fetching contacts:', error);
      return [];
    }
  }

  /**
   * Log customer interaction
   */
  async logInteraction(interaction: CustomerInteraction): Promise<{ success: boolean; interactionId?: string; error?: string }> {
    try {
      const record = await base('Customer_Interactions').create([
        {
          fields: {
            customer_id: interaction.customerId,
            interaction_type: interaction.interactionType,
            subject: interaction.subject || '',
            description: interaction.description || '',
            related_record_id: interaction.relatedRecordId || '',
            related_record_type: interaction.relatedRecordType || '',
            user_id: interaction.userId || 'system',
            timestamp: interaction.timestamp,
            metadata: JSON.stringify(interaction.metadata || {})
          }
        }
      ]);

      const interactionId = record[0].id;

      // Update last contact date on customer
      await this.updateCustomer(interaction.customerId, {
        lastContactDate: interaction.timestamp
      });

      console.log(`Interaction logged for customer ${interaction.customerId}`);
      return { success: true, interactionId };

    } catch (error) {
      console.error('Error logging interaction:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to log interaction'
      };
    }
  }

  /**
   * Get customer interactions
   */
  async getInteractions(customerId: string, options: { limit?: number; type?: string } = {}): Promise<CustomerInteraction[]> {
    try {
      const filterFormulas: string[] = [`{customer_id} = '${customerId}'`];

      if (options.type) {
        filterFormulas.push(`{interaction_type} = '${options.type}'`);
      }

      const records = await base('Customer_Interactions')
        .select({
          maxRecords: options.limit || 100,
          filterByFormula: `AND(${filterFormulas.join(', ')})`,
          sort: [{ field: 'timestamp', direction: 'desc' }]
        })
        .all();

      return records.map(record => ({
        interactionId: record.id,
        customerId: record.get('customer_id') as string,
        interactionType: record.get('interaction_type') as CustomerInteraction['interactionType'],
        subject: record.get('subject') as string,
        description: record.get('description') as string,
        relatedRecordId: record.get('related_record_id') as string,
        relatedRecordType: record.get('related_record_type') as string,
        userId: record.get('user_id') as string,
        timestamp: record.get('timestamp') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {}
      }));

    } catch (error) {
      console.error('Error fetching interactions:', error);
      return [];
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.customersCache.clear();
    console.log('Customers cache cleared');
  }
}

export default new CustomerService();
