// Field Service Module - Technician Service
// Handles technician management, GPS tracking, and scheduling

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  buildMultiValueFilter,
  combineFilters,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import type {
  Technician,
  GPSLocation,
  Job,
  TechnicianFilters,
  GPSCoordinates,
  ServiceResponse,
} from '../types';
import { TechnicianStatus, DEFAULTS } from '../constants';

// ============================================================================
// TECHNICIAN SERVICE CLASS
// ============================================================================

class TechnicianService {
  /**
   * Create a new technician
   */
  async createTechnician(data: Partial<Technician>): Promise<ServiceResponse<Technician>> {
    try {
      // Validate required fields
      if (
        !data['First Name'] ||
        !data['Last Name'] ||
        !data['Email'] ||
        !data['Phone']
      ) {
        return {
          success: false,
          error: 'First Name, Last Name, Email, and Phone are required',
        };
      }

      // Check for duplicate email
      const existingTechs = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula: `{Email} = '${data['Email']}'`,
        maxRecords: 1,
      });

      if (existingTechs.length > 0) {
        return {
          success: false,
          error: 'Technician with this email already exists',
        };
      }

      const techFields: Record<string, any> = {
        'First Name': data['First Name'],
        'Last Name': data['Last Name'],
        'Email': data['Email'],
        'Phone': data['Phone'],
        'Employment Type': data['Employment Type'] || 'employee',
        'Hire Date': data['Hire Date'],
        'Trades': data['Trades'] || [],
        'Certifications': data['Certifications']
          ? JSON.stringify(data['Certifications'])
          : null,
        'Skill Level': data['Skill Level'] || 'journeyman',
        'Status': data['Status'] || 'available',
        'Default Start Time': data['Default Start Time'] || DEFAULTS.DEFAULT_START_TIME,
        'Default End Time': data['Default End Time'] || DEFAULTS.DEFAULT_END_TIME,
        'Hourly Rate': data['Hourly Rate'],
        'Overtime Rate': data['Overtime Rate'],
        'Commission Percent': data['Commission Percent'],
        'Vehicle Type': data['Vehicle Type'],
        'Vehicle ID': data['Vehicle ID'],
        'License Plate': data['License Plate'],
        'Service Radius Miles': data['Service Radius Miles'] || DEFAULTS.SERVICE_RADIUS_MILES,
        'Profile Photo': data['Profile Photo'],
        'Is Active': data['Is Active'] !== false,
      };

      const technician = await createRecord<Technician>(Tables.TECHNICIANS, techFields);

      return { success: true, data: technician };
    } catch (error: any) {
      console.error('Error creating technician:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get technician by ID
   */
  async getTechnicianById(technicianId: string): Promise<ServiceResponse<Technician>> {
    try {
      const technician = await findRecordById<Technician>(Tables.TECHNICIANS, technicianId);
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      return { success: true, data: technician };
    } catch (error: any) {
      console.error('Error fetching technician:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get technicians with filters
   */
  async getTechnicians(filters?: TechnicianFilters): Promise<ServiceResponse<Technician[]>> {
    try {
      const filterParts: string[] = [];

      // Status filter
      if (filters?.status) {
        const statuses = Array.isArray(filters.status) ? filters.status : [filters.status];
        filterParts.push(buildMultiValueFilter('Status', statuses));
      }

      // Trade filter
      if (filters?.trade) {
        const trades = Array.isArray(filters.trade) ? filters.trade : [filters.trade];
        const tradeConditions = trades.map((trade) => `FIND('${trade}', ARRAYJOIN({Trades}))`);
        filterParts.push(`OR(${tradeConditions.join(', ')})`);
      }

      // Skill level filter
      if (filters?.skillLevel) {
        filterParts.push(`{Skill Level} = '${filters.skillLevel}'`);
      }

      // Active filter
      if (filters?.isActive !== undefined) {
        filterParts.push(`{Is Active} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`);
      }

      const filterFormula = combineFilters(filterParts);

      const technicians = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula,
        sort: [{ field: 'First Name', direction: 'asc' }],
      });

      return { success: true, data: technicians };
    } catch (error: any) {
      console.error('Error fetching technicians:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update technician
   */
  async updateTechnician(
    technicianId: string,
    updates: Partial<Technician>
  ): Promise<ServiceResponse<Technician>> {
    try {
      const technician = await findRecordById<Technician>(Tables.TECHNICIANS, technicianId);
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      const updateFields: Record<string, any> = {};

      const allowedFields = [
        'First Name',
        'Last Name',
        'Email',
        'Phone',
        'Employment Type',
        'Hire Date',
        'Trades',
        'Certifications',
        'Skill Level',
        'Status',
        'Default Start Time',
        'Default End Time',
        'Hourly Rate',
        'Overtime Rate',
        'Commission Percent',
        'Vehicle Type',
        'Vehicle ID',
        'License Plate',
        'Service Radius Miles',
        'Profile Photo',
        'Is Active',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof Technician] !== undefined) {
          let value = updates[field as keyof Technician];
          // Special handling for Certifications (should be JSON string)
          if (field === 'Certifications' && typeof value === 'object') {
            value = JSON.stringify(value) as any;
          }
          updateFields[field] = value;
        }
      }

      const updatedTechnician = await updateRecord<Technician>(
        Tables.TECHNICIANS,
        technicianId,
        updateFields
      );

      clearCache(`${Tables.TECHNICIANS}:${technicianId}`);
      clearTableCache(Tables.TECHNICIANS);

      return { success: true, data: updatedTechnician };
    } catch (error: any) {
      console.error('Error updating technician:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete technician
   */
  async deleteTechnician(technicianId: string): Promise<ServiceResponse<boolean>> {
    try {
      const technician = await findRecordById<Technician>(Tables.TECHNICIANS, technicianId);
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      // Check if technician has active jobs
      const jobs = await fetchAllRecords(Tables.JOBS, {
        filterFormula: `AND(FIND('${technicianId}', ARRAYJOIN({Technician})), {Status} != 'completed', {Status} != 'cancelled')`,
        maxRecords: 1,
      });

      if (jobs.length > 0) {
        return {
          success: false,
          error: 'Cannot delete technician with active jobs. Set to inactive instead.',
        };
      }

      await deleteRecord(Tables.TECHNICIANS, technicianId);

      clearCache(`${Tables.TECHNICIANS}:${technicianId}`);
      clearTableCache(Tables.TECHNICIANS);

      return { success: true, data: true };
    } catch (error: any) {
      console.error('Error deleting technician:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================================================
  // GPS TRACKING
  // ============================================================================

  /**
   * Update technician location
   */
  async updateLocation(
    technicianId: string,
    location: GPSCoordinates & {
      jobId?: string;
      status?: 'available' | 'en_route' | 'on_site' | 'returning';
      batteryLevel?: number;
    }
  ): Promise<ServiceResponse<GPSLocation>> {
    try {
      const technician = await findRecordById<Technician>(Tables.TECHNICIANS, technicianId);
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      const now = new Date().toISOString();

      // Create GPS location record
      const gpsFields: Record<string, any> = {
        'Technician': [technicianId],
        'Latitude': location.latitude,
        'Longitude': location.longitude,
        'Accuracy Meters': location.accuracy,
        'Altitude Meters': location.altitude,
        'Heading': location.heading,
        'Speed MPH': location.speed,
        'Status': location.status || 'available',
        'Battery Level Percent': location.batteryLevel,
        'Recorded At': now,
      };

      if (location.jobId) {
        gpsFields['Job'] = [location.jobId];
      }

      const gpsLocation = await createRecord<GPSLocation>(Tables.GPS_LOCATIONS, gpsFields);

      // Update technician's current location
      await updateRecord(Tables.TECHNICIANS, technicianId, {
        'Current Latitude': location.latitude,
        'Current Longitude': location.longitude,
        'Location Updated At': now,
      });

      clearCache(`${Tables.TECHNICIANS}:${technicianId}`);

      return { success: true, data: gpsLocation };
    } catch (error: any) {
      console.error('Error updating technician location:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get technician location history
   */
  async getLocationHistory(
    technicianId: string,
    options?: {
      startDate?: string;
      endDate?: string;
      limit?: number;
    }
  ): Promise<ServiceResponse<GPSLocation[]>> {
    try {
      let filterFormula = `FIND('${technicianId}', ARRAYJOIN({Technician}))`;

      if (options?.startDate) {
        filterFormula = `AND(${filterFormula}, IS_AFTER({Recorded At}, '${options.startDate}'))`;
      }

      if (options?.endDate) {
        filterFormula = `AND(${filterFormula}, IS_BEFORE({Recorded At}, '${options.endDate}'))`;
      }

      const locations = await fetchAllRecords<GPSLocation>(Tables.GPS_LOCATIONS, {
        filterFormula,
        sort: [{ field: 'Recorded At', direction: 'desc' }],
        maxRecords: options?.limit || 100,
      });

      return { success: true, data: locations };
    } catch (error: any) {
      console.error('Error fetching location history:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get current location for technician
   */
  async getCurrentLocation(
    technicianId: string
  ): Promise<ServiceResponse<{ latitude: number; longitude: number; updatedAt: string } | null>> {
    try {
      const technician = await findRecordById<Technician>(Tables.TECHNICIANS, technicianId);
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      if (
        !technician['Current Latitude'] ||
        !technician['Current Longitude']
      ) {
        return { success: true, data: null };
      }

      return {
        success: true,
        data: {
          latitude: technician['Current Latitude'],
          longitude: technician['Current Longitude'],
          updatedAt: technician['Location Updated At'] || '',
        },
      };
    } catch (error: any) {
      console.error('Error fetching current location:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================================================
  // SCHEDULING
  // ============================================================================

  /**
   * Get today's jobs for a technician
   */
  async getTodayJobs(technicianId: string): Promise<ServiceResponse<Job[]>> {
    try {
      const today = new Date().toISOString().split('T')[0];

      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: `AND(FIND('${technicianId}', ARRAYJOIN({Technician})), {Scheduled Date} = '${today}')`,
        sort: [{ field: 'Scheduled Start Time', direction: 'asc' }],
      });

      return { success: true, data: jobs };
    } catch (error: any) {
      console.error('Error fetching today jobs:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get technician schedule for date range
   */
  async getSchedule(
    technicianId: string,
    startDate: string,
    endDate: string
  ): Promise<ServiceResponse<Job[]>> {
    try {
      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula: `AND(
          FIND('${technicianId}', ARRAYJOIN({Technician})),
          IS_AFTER({Scheduled Date}, '${startDate}'),
          IS_BEFORE({Scheduled Date}, '${endDate}')
        )`,
        sort: [
          { field: 'Scheduled Date', direction: 'asc' },
          { field: 'Scheduled Start Time', direction: 'asc' },
        ],
      });

      return { success: true, data: jobs };
    } catch (error: any) {
      console.error('Error fetching technician schedule:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update technician status
   */
  async updateStatus(
    technicianId: string,
    status: typeof TechnicianStatus[keyof typeof TechnicianStatus]
  ): Promise<ServiceResponse<Technician>> {
    try {
      const technician = await findRecordById<Technician>(Tables.TECHNICIANS, technicianId);
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      const updatedTechnician = await updateRecord<Technician>(
        Tables.TECHNICIANS,
        technicianId,
        { 'Status': status }
      );

      clearCache(`${Tables.TECHNICIANS}:${technicianId}`);
      clearTableCache(Tables.TECHNICIANS);

      return { success: true, data: updatedTechnician };
    } catch (error: any) {
      console.error('Error updating technician status:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get available technicians for a specific time slot
   */
  async getAvailableTechnicians(
    date: string,
    startTime: string,
    endTime: string,
    trade?: string
  ): Promise<ServiceResponse<Technician[]>> {
    try {
      // Get all active technicians
      let filterFormula = '{Is Active} = TRUE()';
      if (trade) {
        filterFormula = `AND(${filterFormula}, FIND('${trade}', ARRAYJOIN({Trades})))`;
      }

      const technicians = await fetchAllRecords<Technician>(Tables.TECHNICIANS, {
        filterFormula,
      });

      // TODO: Filter out technicians with conflicts at this time
      // For now, return all matching technicians

      return { success: true, data: technicians };
    } catch (error: any) {
      console.error('Error fetching available technicians:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get technician performance metrics
   */
  async getPerformanceMetrics(
    technicianId: string,
    startDate?: string,
    endDate?: string
  ): Promise<ServiceResponse<{
    totalJobs: number;
    completedJobs: number;
    totalRevenue: number;
    avgTicket: number;
    avgRating: number;
    callbackRate: number;
  }>> {
    try {
      let filterFormula = `FIND('${technicianId}', ARRAYJOIN({Technician}))`;

      if (startDate) {
        filterFormula = `AND(${filterFormula}, IS_AFTER({Scheduled Date}, '${startDate}'))`;
      }

      if (endDate) {
        filterFormula = `AND(${filterFormula}, IS_BEFORE({Scheduled Date}, '${endDate}'))`;
      }

      const jobs = await fetchAllRecords<Job>(Tables.JOBS, {
        filterFormula,
      });

      const completedJobs = jobs.filter((job) => job['Status'] === 'completed');
      const totalRevenue = completedJobs.reduce((sum, job) => sum + (job['Total'] || 0), 0);
      const avgTicket = completedJobs.length > 0 ? totalRevenue / completedJobs.length : 0;

      // Calculate average rating from completed jobs
      const ratedJobs = completedJobs.filter((job) => job['Customer Feedback Rating']);
      const avgRating =
        ratedJobs.length > 0
          ? ratedJobs.reduce((sum, job) => sum + (job['Customer Feedback Rating'] || 0), 0) /
            ratedJobs.length
          : 0;

      // Calculate callback rate
      const callbackJobs = jobs.filter((job) => job['Is Callback']);
      const callbackRate = jobs.length > 0 ? (callbackJobs.length / jobs.length) * 100 : 0;

      return {
        success: true,
        data: {
          totalJobs: jobs.length,
          completedJobs: completedJobs.length,
          totalRevenue,
          avgTicket,
          avgRating,
          callbackRate,
        },
      };
    } catch (error: any) {
      console.error('Error fetching performance metrics:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const technicianService = new TechnicianService();
export default technicianService;
