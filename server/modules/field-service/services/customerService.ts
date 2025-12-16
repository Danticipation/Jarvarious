// Field Service Module - Customer Service
// Handles customer, service location, and equipment management

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  buildSearchFilter,
  combineFilters,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import type {
  Customer,
  ServiceLocation,
  Equipment,
  ServiceResponse,
} from '../types';

// ============================================================================
// CUSTOMER SERVICE CLASS
// ============================================================================

class CustomerService {
  /**
   * Create a new customer
   */
  async createCustomer(data: Partial<Customer>): Promise<ServiceResponse<Customer>> {
    try {
      // Validate required fields
      if (!data['First Name'] || !data['Last Name'] || !data['Email']) {
        return {
          success: false,
          error: 'First Name, Last Name, and Email are required',
        };
      }

      // Check for duplicate email
      const existingCustomers = await fetchAllRecords<Customer>(Tables.CUSTOMERS, {
        filterFormula: `{Email} = '${data['Email']}'`,
        maxRecords: 1,
      });

      if (existingCustomers.length > 0) {
        return {
          success: false,
          error: 'Customer with this email already exists',
        };
      }

      const customerFields: Record<string, any> = {
        'First Name': data['First Name'],
        'Last Name': data['Last Name'],
        'Email': data['Email'],
        'Customer Type': data['Customer Type'] || 'residential',
        'Tier': data['Tier'] || 'standard',
        'Primary Phone': data['Primary Phone'],
        'Secondary Phone': data['Secondary Phone'],
        'Business Name': data['Business Name'],
        'Source': data['Source'] || 'phone',
        'Tax Exempt': data['Tax Exempt'] || false,
        'Tax Exempt ID': data['Tax Exempt ID'],
        'Notes': data['Notes'],
        'Tags': data['Tags'],
      };

      if (data['Source Campaign']) {
        customerFields['Source Campaign'] = data['Source Campaign'];
      }

      if (data['Referred By Customer']) {
        customerFields['Referred By Customer'] = data['Referred By Customer'];
      }

      const customer = await createRecord<Customer>(Tables.CUSTOMERS, customerFields);

      return { success: true, data: customer };
    } catch (error: any) {
      console.error('Error creating customer:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get customer by ID
   */
  async getCustomerById(customerId: string): Promise<ServiceResponse<Customer>> {
    try {
      const customer = await findRecordById<Customer>(Tables.CUSTOMERS, customerId);
      if (!customer) {
        return { success: false, error: 'Customer not found' };
      }

      return { success: true, data: customer };
    } catch (error: any) {
      console.error('Error fetching customer:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get customers with filters
   */
  async getCustomers(filters?: {
    customerType?: string;
    tier?: string;
    source?: string;
    searchTerm?: string;
    tags?: string[];
    limit?: number;
  }): Promise<ServiceResponse<Customer[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.customerType) {
        filterParts.push(`{Customer Type} = '${filters.customerType}'`);
      }

      if (filters?.tier) {
        filterParts.push(`{Tier} = '${filters.tier}'`);
      }

      if (filters?.source) {
        filterParts.push(`{Source} = '${filters.source}'`);
      }

      if (filters?.searchTerm) {
        filterParts.push(
          buildSearchFilter(
            ['First Name', 'Last Name', 'Business Name', 'Email', 'Primary Phone'],
            filters.searchTerm
          )
        );
      }

      if (filters?.tags && filters.tags.length > 0) {
        const tagConditions = filters.tags.map(
          (tag) => `FIND('${tag}', ARRAYJOIN({Tags}))`
        );
        filterParts.push(`OR(${tagConditions.join(', ')})`);
      }

      const filterFormula = combineFilters(filterParts);

      const customers = await fetchAllRecords<Customer>(Tables.CUSTOMERS, {
        filterFormula,
        sort: [{ field: 'Created At', direction: 'desc' }],
        maxRecords: filters?.limit || 100,
      });

      return { success: true, data: customers };
    } catch (error: any) {
      console.error('Error fetching customers:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update customer
   */
  async updateCustomer(
    customerId: string,
    updates: Partial<Customer>
  ): Promise<ServiceResponse<Customer>> {
    try {
      const customer = await findRecordById<Customer>(Tables.CUSTOMERS, customerId);
      if (!customer) {
        return { success: false, error: 'Customer not found' };
      }

      const updateFields: Record<string, any> = {};

      // Only include fields that are provided in updates
      const allowedFields = [
        'First Name',
        'Last Name',
        'Business Name',
        'Primary Phone',
        'Secondary Phone',
        'Email',
        'Customer Type',
        'Tier',
        'Source',
        'Tax Exempt',
        'Tax Exempt ID',
        'Do Not Service',
        'Notes',
        'Tags',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof Customer] !== undefined) {
          updateFields[field] = updates[field as keyof Customer];
        }
      }

      const updatedCustomer = await updateRecord<Customer>(
        Tables.CUSTOMERS,
        customerId,
        updateFields
      );

      clearCache(`${Tables.CUSTOMERS}:${customerId}`);
      clearTableCache(Tables.CUSTOMERS);

      return { success: true, data: updatedCustomer };
    } catch (error: any) {
      console.error('Error updating customer:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete customer
   */
  async deleteCustomer(customerId: string): Promise<ServiceResponse<boolean>> {
    try {
      const customer = await findRecordById<Customer>(Tables.CUSTOMERS, customerId);
      if (!customer) {
        return { success: false, error: 'Customer not found' };
      }

      // Check if customer has active jobs
      const jobs = await fetchAllRecords(Tables.JOBS, {
        filterFormula: `FIND('${customerId}', ARRAYJOIN({Customer}))`,
        maxRecords: 1,
      });

      if (jobs.length > 0) {
        return {
          success: false,
          error: 'Cannot delete customer with existing jobs',
        };
      }

      await deleteRecord(Tables.CUSTOMERS, customerId);

      clearCache(`${Tables.CUSTOMERS}:${customerId}`);
      clearTableCache(Tables.CUSTOMERS);

      return { success: true, data: true };
    } catch (error: any) {
      console.error('Error deleting customer:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================================================
  // SERVICE LOCATION OPERATIONS
  // ============================================================================

  /**
   * Create service location
   */
  async createServiceLocation(
    data: Partial<ServiceLocation>
  ): Promise<ServiceResponse<ServiceLocation>> {
    try {
      if (!data['Customer'] || data['Customer'].length === 0) {
        return { success: false, error: 'Customer is required' };
      }

      if (!data['Address Line 1'] || !data['City'] || !data['State'] || !data['ZIP Code']) {
        return {
          success: false,
          error: 'Address Line 1, City, State, and ZIP Code are required',
        };
      }

      const locationFields: Record<string, any> = {
        'Customer': data['Customer'],
        'Location Type': data['Location Type'] || 'primary',
        'Address Line 1': data['Address Line 1'],
        'Address Line 2': data['Address Line 2'],
        'City': data['City'],
        'State': data['State'],
        'ZIP Code': data['ZIP Code'],
        'Country': data['Country'] || 'USA',
        'Property Type': data['Property Type'],
        'Square Footage': data['Square Footage'],
        'Year Built': data['Year Built'],
        'Bedrooms': data['Bedrooms'],
        'Bathrooms': data['Bathrooms'],
        'Stories': data['Stories'],
        'Gate Code': data['Gate Code'],
        'Parking Instructions': data['Parking Instructions'],
        'Access Notes': data['Access Notes'],
        'Dogs On Property': data['Dogs On Property'] || false,
        'Tax Zone': data['Tax Zone'],
        'Is Active': data['Is Active'] !== false,
      };

      // TODO: Add geocoding when GPS service is implemented
      if (data['Latitude'] !== undefined) {
        locationFields['Latitude'] = data['Latitude'];
      }

      if (data['Longitude'] !== undefined) {
        locationFields['Longitude'] = data['Longitude'];
      }

      const location = await createRecord<ServiceLocation>(
        Tables.SERVICE_LOCATIONS,
        locationFields
      );

      return { success: true, data: location };
    } catch (error: any) {
      console.error('Error creating service location:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get service locations for a customer
   */
  async getServiceLocations(customerId: string): Promise<ServiceResponse<ServiceLocation[]>> {
    try {
      const locations = await fetchAllRecords<ServiceLocation>(Tables.SERVICE_LOCATIONS, {
        filterFormula: `FIND('${customerId}', ARRAYJOIN({Customer}))`,
        sort: [{ field: 'Created At', direction: 'desc' }],
      });

      return { success: true, data: locations };
    } catch (error: any) {
      console.error('Error fetching service locations:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update service location
   */
  async updateServiceLocation(
    locationId: string,
    updates: Partial<ServiceLocation>
  ): Promise<ServiceResponse<ServiceLocation>> {
    try {
      const location = await findRecordById<ServiceLocation>(
        Tables.SERVICE_LOCATIONS,
        locationId
      );
      if (!location) {
        return { success: false, error: 'Service location not found' };
      }

      const updateFields: Record<string, any> = {};

      const allowedFields = [
        'Location Type',
        'Address Line 1',
        'Address Line 2',
        'City',
        'State',
        'ZIP Code',
        'Country',
        'Latitude',
        'Longitude',
        'Property Type',
        'Square Footage',
        'Year Built',
        'Bedrooms',
        'Bathrooms',
        'Stories',
        'Gate Code',
        'Parking Instructions',
        'Access Notes',
        'Dogs On Property',
        'Tax Zone',
        'Is Active',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof ServiceLocation] !== undefined) {
          updateFields[field] = updates[field as keyof ServiceLocation];
        }
      }

      const updatedLocation = await updateRecord<ServiceLocation>(
        Tables.SERVICE_LOCATIONS,
        locationId,
        updateFields
      );

      clearCache(`${Tables.SERVICE_LOCATIONS}:${locationId}`);
      clearTableCache(Tables.SERVICE_LOCATIONS);

      return { success: true, data: updatedLocation };
    } catch (error: any) {
      console.error('Error updating service location:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================================================
  // EQUIPMENT OPERATIONS
  // ============================================================================

  /**
   * Create equipment
   */
  async createEquipment(data: Partial<Equipment>): Promise<ServiceResponse<Equipment>> {
    try {
      if (!data['Customer'] || data['Customer'].length === 0) {
        return { success: false, error: 'Customer is required' };
      }

      if (!data['Equipment Type'] || !data['Trade']) {
        return { success: false, error: 'Equipment Type and Trade are required' };
      }

      const equipmentFields: Record<string, any> = {
        'Customer': data['Customer'],
        'Location': data['Location'],
        'Equipment Type': data['Equipment Type'],
        'Trade': data['Trade'],
        'Manufacturer': data['Manufacturer'],
        'Model Number': data['Model Number'],
        'Serial Number': data['Serial Number'],
        'Install Date': data['Install Date'],
        'Warranty Expiration': data['Warranty Expiration'],
        'Warranty Type': data['Warranty Type'],
        'Condition': data['Condition'] || 'good',
        'Location In Property': data['Location In Property'],
        'Tonnage': data['Tonnage'],
        'BTU Rating': data['BTU Rating'],
        'SEER Rating': data['SEER Rating'],
        'Fuel Type': data['Fuel Type'],
        'Photo': data['Photo'],
        'Notes': data['Notes'],
        'Is Active': data['Is Active'] !== false,
        'Maintenance Interval Months': data['Maintenance Interval Months'] || 12,
      };

      const equipment = await createRecord<Equipment>(Tables.EQUIPMENT, equipmentFields);

      return { success: true, data: equipment };
    } catch (error: any) {
      console.error('Error creating equipment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get equipment for a customer
   */
  async getEquipment(customerId: string): Promise<ServiceResponse<Equipment[]>> {
    try {
      const equipment = await fetchAllRecords<Equipment>(Tables.EQUIPMENT, {
        filterFormula: `FIND('${customerId}', ARRAYJOIN({Customer}))`,
        sort: [{ field: 'Created At', direction: 'desc' }],
      });

      return { success: true, data: equipment };
    } catch (error: any) {
      console.error('Error fetching equipment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update equipment
   */
  async updateEquipment(
    equipmentId: string,
    updates: Partial<Equipment>
  ): Promise<ServiceResponse<Equipment>> {
    try {
      const equipment = await findRecordById<Equipment>(Tables.EQUIPMENT, equipmentId);
      if (!equipment) {
        return { success: false, error: 'Equipment not found' };
      }

      const updateFields: Record<string, any> = {};

      const allowedFields = [
        'Location',
        'Equipment Type',
        'Trade',
        'Manufacturer',
        'Model Number',
        'Serial Number',
        'Install Date',
        'Warranty Expiration',
        'Warranty Type',
        'Condition',
        'Last Service Date',
        'Next Maintenance Due',
        'Maintenance Interval Months',
        'Location In Property',
        'Tonnage',
        'BTU Rating',
        'SEER Rating',
        'Fuel Type',
        'Photo',
        'Notes',
        'Is Active',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof Equipment] !== undefined) {
          updateFields[field] = updates[field as keyof Equipment];
        }
      }

      const updatedEquipment = await updateRecord<Equipment>(
        Tables.EQUIPMENT,
        equipmentId,
        updateFields
      );

      clearCache(`${Tables.EQUIPMENT}:${equipmentId}`);
      clearTableCache(Tables.EQUIPMENT);

      return { success: true, data: updatedEquipment };
    } catch (error: any) {
      console.error('Error updating equipment:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get customer with full details (locations and equipment)
   */
  async getCustomerWithDetails(
    customerId: string
  ): Promise<ServiceResponse<{
    customer: Customer;
    locations: ServiceLocation[];
    equipment: Equipment[];
  }>> {
    try {
      const [customerResult, locationsResult, equipmentResult] = await Promise.all([
        this.getCustomerById(customerId),
        this.getServiceLocations(customerId),
        this.getEquipment(customerId),
      ]);

      if (!customerResult.success || !customerResult.data) {
        return { success: false, error: 'Customer not found' };
      }

      return {
        success: true,
        data: {
          customer: customerResult.data,
          locations: locationsResult.data || [],
          equipment: equipmentResult.data || [],
        },
      };
    } catch (error: any) {
      console.error('Error fetching customer with details:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const customerService = new CustomerService();
export default customerService;
