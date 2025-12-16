// Field Service Module - TypeScript Type Definitions
// Complete type system for all 18 Airtable tables and service interfaces

import type {
  JobStatusType,
  JobTypeType,
  PriorityType,
  TradeType,
  CustomerTypeType,
  CustomerTierType,
  SkillLevelType,
  TechnicianStatusType,
  EstimateStatusType,
  EstimateTypeType,
  PaymentStatusType,
  PaymentMethodType,
  ItemTypeType,
  LocationTypeType,
  PropertyTypeType,
  EquipmentConditionType,
  CommunicationTypeType,
  CampaignTypeType,
  InventoryTransactionTypeType,
  ServiceAgreementStatusType,
} from './constants';

// ============================================================================
// CORE AIRTABLE RECORD TYPE
// ============================================================================

export interface AirtableRecord {
  id: string;
  createdTime?: string;
  [key: string]: any;
}

// ============================================================================
// CUSTOMER TYPES
// ============================================================================

export interface Customer extends AirtableRecord {
  'First Name': string;
  'Last Name': string;
  'Business Name'?: string;
  'Email': string;
  'Primary Phone'?: string;
  'Secondary Phone'?: string;
  'Customer Type': CustomerTypeType;
  'Tier': CustomerTierType;
  'Source': string; // phone, web, referral, marketing, etc.
  'Source Campaign'?: string;
  'Referred By Customer'?: string[];
  'Tax Exempt': boolean;
  'Tax Exempt ID'?: string;
  'Do Not Service': boolean;
  'Lifetime Value'?: number;
  'Total Jobs'?: number;
  'Total Spent'?: number;
  'Avg Rating'?: number;
  'Last Job Date'?: string;
  'Tags'?: string[];
  'Notes'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields (not from Airtable)
  locations?: ServiceLocation[];
  equipment?: Equipment[];
  jobs?: Job[];
}

export interface ServiceLocation extends AirtableRecord {
  'Customer': string[];
  'Location Type': LocationTypeType;
  'Address Line 1': string;
  'Address Line 2'?: string;
  'City': string;
  'State': string;
  'ZIP Code': string;
  'Country': string;
  'Latitude'?: number;
  'Longitude'?: number;
  'Property Type'?: PropertyTypeType;
  'Square Footage'?: number;
  'Year Built'?: number;
  'Bedrooms'?: number;
  'Bathrooms'?: number;
  'Stories'?: number;
  'Gate Code'?: string;
  'Parking Instructions'?: string;
  'Access Notes'?: string;
  'Dogs On Property': boolean;
  'Tax Zone'?: string;
  'Is Active': boolean;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
}

export interface Equipment extends AirtableRecord {
  'Customer': string[];
  'Location'?: string[];
  'Equipment Type': string; // AC Unit, Furnace, Water Heater, etc.
  'Trade': TradeType;
  'Manufacturer'?: string;
  'Model Number'?: string;
  'Serial Number'?: string;
  'Install Date'?: string;
  'Warranty Expiration'?: string;
  'Warranty Type'?: string;
  'Condition': EquipmentConditionType;
  'Last Service Date'?: string;
  'Next Maintenance Due'?: string;
  'Maintenance Interval Months': number;
  'Location In Property'?: string; // "Attic", "Basement", "Garage", etc.
  'Tonnage'?: number;
  'BTU Rating'?: number;
  'SEER Rating'?: number;
  'Fuel Type'?: string;
  'Photo'?: any[];
  'Notes'?: string;
  'Is Active': boolean;
  'Age Years'?: number;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
  location?: ServiceLocation;
}

// ============================================================================
// TECHNICIAN TYPES
// ============================================================================

export interface Technician extends AirtableRecord {
  'Employee ID': string;
  'First Name': string;
  'Last Name': string;
  'Email': string;
  'Phone': string;
  'Trades': TradeType[];
  'Skill Level': SkillLevelType;
  'Certifications'?: string[];
  'Licenses'?: string[];
  'Status': TechnicianStatusType;
  'Hourly Rate'?: number;
  'Commission Rate Percent'?: number;
  'Hire Date'?: string;
  'Is Active': boolean;
  'Current Latitude'?: number;
  'Current Longitude'?: number;
  'Last Location Update'?: string;
  'Home Address'?: string;
  'Home Latitude'?: number;
  'Home Longitude'?: number;
  'Truck ID'?: string;
  'Avg Rating'?: number;
  'Total Jobs Completed'?: number;
  'Total Revenue Generated'?: number;
  'Callback Rate Percent'?: number;
  'On Time Percent'?: number;
  'Photo'?: any[];
  'Notes'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  currentJob?: Job;
  todayJobs?: Job[];
}

export interface GPSLocation extends AirtableRecord {
  'Technician': string[];
  'Job'?: string[];
  'Latitude': number;
  'Longitude': number;
  'Accuracy Meters'?: number;
  'Altitude Meters'?: number;
  'Speed KPH'?: number;
  'Heading Degrees'?: number;
  'Battery Level Percent'?: number;
  'Is Moving': boolean;
  'Recorded At': string;
  'Created At'?: string;
}

// ============================================================================
// JOB TYPES
// ============================================================================

export interface Job extends AirtableRecord {
  'Job Number'?: string;
  'Customer': string[];
  'Location': string[];
  'Technician'?: string[];
  'Job Type': JobTypeType;
  'Trade': TradeType;
  'Priority': PriorityType;
  'Status': JobStatusType;
  'Customer Reported Issue'?: string;
  'Diagnosis'?: string;
  'Work Performed'?: string;
  'Scheduled Date'?: string;
  'Scheduled Start Time'?: string;
  'Scheduled End Time'?: string;
  'Duration Minutes'?: number;
  'Actual Start Time'?: string;
  'Actual End Time'?: string;
  'Actual Duration Minutes'?: number;
  'Created At'?: string;
  'Dispatched At'?: string;
  'En Route At'?: string;
  'On Site At'?: string;
  'Started At'?: string;
  'Completed At'?: string;
  'Invoiced At'?: string;
  'Paid At'?: string;
  'Cancelled At'?: string;
  'Cancellation Reason'?: string;
  'Subtotal'?: number;
  'Tax Amount'?: number;
  'Total Amount'?: number;
  'Customer Signature'?: any[];
  'Signed At'?: string;
  'Customer Rating'?: number;
  'Customer Feedback'?: string;
  'Is Callback': boolean;
  'Callback For Job'?: string[];
  'Photos Before'?: any[];
  'Photos After'?: any[];
  'Technician Notes'?: string;
  'Internal Notes'?: string;
  'Created By'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
  location?: ServiceLocation;
  technician?: Technician;
  lineItems?: JobLineItem[];
  equipment?: Equipment[];
}

export interface JobLineItem extends AirtableRecord {
  'Job': string[];
  'Pricebook Item'?: string[];
  'Inventory Item'?: string[];
  'Item Type': ItemTypeType;
  'Name': string;
  'Description'?: string;
  'Quantity': number;
  'Unit Price': number;
  'Discount Percent'?: number;
  'Discount Amount'?: number;
  'Line Total'?: number;
  'Is Taxable': boolean;
  'Serial Number'?: string;
  'Warranty Months'?: number;
  'Sort Order': number;
  'Created At'?: string;
  'Updated At'?: string;
}

// ============================================================================
// ESTIMATE TYPES
// ============================================================================

export interface Estimate extends AirtableRecord {
  'Estimate Number'?: string;
  'Customer': string[];
  'Location'?: string[];
  'Job'?: string[];
  'Technician'?: string[];
  'Estimate Type': EstimateTypeType;
  'Status': EstimateStatusType;
  'Title'?: string;
  'Description'?: string;
  'Subtotal'?: number;
  'Tax Amount'?: number;
  'Total Amount'?: number;
  'Deposit Required': boolean;
  'Deposit Amount'?: number;
  'Financing Available': boolean;
  'Financing Terms JSON'?: string;
  'Options JSON'?: string; // For good-better-best
  'Valid Until'?: string;
  'Created At'?: string;
  'Sent At'?: string;
  'Viewed At'?: string;
  'Approved At'?: string;
  'Declined At'?: string;
  'Decline Reason'?: string;
  'Converted To Job'?: string[];
  'Customer Signature'?: any[];
  'Signed By Name'?: string;
  'Signed At'?: string;
  'PDF URL'?: string;
  'Notes'?: string;
  'Created By'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
  location?: ServiceLocation;
  job?: Job;
  technician?: Technician;
  lineItems?: EstimateLineItem[];
}

export interface EstimateLineItem extends AirtableRecord {
  'Estimate': string[];
  'Option Name'?: string; // "Good", "Better", "Best" for good-better-best estimates
  'Pricebook Item'?: string[];
  'Item Type': ItemTypeType;
  'Name': string;
  'Description'?: string;
  'Quantity': number;
  'Unit Price': number;
  'Line Total'?: number;
  'Is Taxable': boolean;
  'Warranty Months'?: number;
  'Sort Order': number;
  'Created At'?: string;
  'Updated At'?: string;
}

// ============================================================================
// PRICEBOOK TYPES
// ============================================================================

export interface PricebookItem extends AirtableRecord {
  'Item Code': string;
  'Name': string;
  'Description'?: string;
  'Category': string;
  'Trade': TradeType;
  'Item Type': ItemTypeType;
  'Unit Price': number;
  'Member Price'?: number;
  'Cost'?: number;
  'Margin Percent'?: number;
  'Is Taxable': boolean;
  'Is Active': boolean;
  'SKU'?: string;
  'UPC'?: string;
  'Manufacturer'?: string;
  'Model Number'?: string;
  'Warranty Months'?: number;
  'Labor Minutes'?: number;
  'Photo'?: any[];
  'Created At'?: string;
  'Updated At'?: string;
}

// ============================================================================
// INVENTORY TYPES
// ============================================================================

export interface InventoryItem extends AirtableRecord {
  'Item Code': string;
  'Pricebook Item'?: string[];
  'Name': string;
  'Description'?: string;
  'Category': string;
  'Trade': TradeType;
  'SKU'?: string;
  'UPC'?: string;
  'Manufacturer'?: string;
  'Model Number'?: string;
  'Warehouse Quantity': number;
  'Truck Quantities JSON'?: string; // { "TRK-001": 5, "TRK-002": 3 }
  'Total On Hand'?: number;
  'Reorder Level': number;
  'Reorder Quantity': number;
  'Unit Cost'?: number;
  'Last Restock Date'?: string;
  'Is Active': boolean;
  'Photo'?: any[];
  'Created At'?: string;
  'Updated At'?: string;
}

export interface InventoryTransaction extends AirtableRecord {
  'Inventory Item': string[];
  'Transaction Type': InventoryTransactionTypeType;
  'Job'?: string[];
  'Technician'?: string[];
  'From Location'?: string; // "Warehouse" or "TRK-001"
  'To Location'?: string; // "Warehouse" or "TRK-001"
  'Quantity': number;
  'Unit Cost'?: number;
  'Total Cost'?: number;
  'Reference Number'?: string;
  'Notes'?: string;
  'Transaction Date': string;
  'Created By'?: string;
  'Created At'?: string;
}

// ============================================================================
// SERVICE AGREEMENT TYPES
// ============================================================================

export interface ServiceAgreement extends AirtableRecord {
  'Agreement Number'?: string;
  'Customer': string[];
  'Location': string[];
  'Status': ServiceAgreementStatusType;
  'Plan Name': string;
  'Description'?: string;
  'Monthly Price': number;
  'Annual Price'?: number;
  'Start Date': string;
  'End Date'?: string;
  'Auto Renew': boolean;
  'Visits Per Year': number;
  'Visits Used': number;
  'Discount Percent'?: number;
  'Priority Service': boolean;
  'Extended Hours': boolean;
  'Benefits JSON'?: string;
  'Stripe Subscription ID'?: string;
  'Next Billing Date'?: string;
  'Last Payment Date'?: string;
  'Cancellation Date'?: string;
  'Cancellation Reason'?: string;
  'Notes'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
  location?: ServiceLocation;
}

// ============================================================================
// PAYMENT TYPES
// ============================================================================

export interface Payment extends AirtableRecord {
  'Payment Number'?: string;
  'Customer': string[];
  'Job'?: string[];
  'Estimate'?: string[];
  'Service Agreement'?: string[];
  'Payment Method': PaymentMethodType;
  'Status': PaymentStatusType;
  'Amount': number;
  'Fee Amount'?: number;
  'Net Amount'?: number;
  'Stripe Payment Intent ID'?: string;
  'Stripe Charge ID'?: string;
  'Transaction ID'?: string;
  'Check Number'?: string;
  'Card Last 4'?: string;
  'Card Brand'?: string;
  'Collected By Technician'?: string[];
  'Payment Date': string;
  'Refund Amount'?: number;
  'Refund Date'?: string;
  'Refund Reason'?: string;
  'Receipt URL'?: string;
  'Notes'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
  job?: Job;
}

// ============================================================================
// SCHEDULE TYPES
// ============================================================================

export interface ScheduleEvent extends AirtableRecord {
  'Technician': string[];
  'Job'?: string[];
  'Event Type': string; // "job", "break", "meeting", "unavailable", "time_off"
  'Title': string;
  'Description'?: string;
  'Start Time': string;
  'End Time': string;
  'Duration Minutes'?: number;
  'Is All Day': boolean;
  'Recurrence Rule'?: string; // iCal RRULE format
  'Color'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  technician?: Technician;
  job?: Job;
}

// ============================================================================
// COMMUNICATION TYPES
// ============================================================================

export interface Communication extends AirtableRecord {
  'Customer': string[];
  'Job'?: string[];
  'Technician'?: string[];
  'Communication Type': CommunicationTypeType;
  'Direction': 'inbound' | 'outbound';
  'From Number'?: string;
  'To Number'?: string;
  'From Email'?: string;
  'To Email'?: string;
  'Subject'?: string;
  'Body'?: string;
  'Transcript'?: string;
  'Duration Seconds'?: number;
  'Recording URL'?: string;
  'Status': string; // delivered, failed, read, etc.
  'Twilio SID'?: string;
  'Sentiment'?: 'positive' | 'neutral' | 'negative';
  'AI Summary'?: string;
  'Occurred At': string;
  'Created At'?: string;

  // Populated fields
  customer?: Customer;
  job?: Job;
}

export interface MarketingCampaign extends AirtableRecord {
  'Campaign Name': string;
  'Campaign Type': CampaignTypeType;
  'Description'?: string;
  'Start Date': string;
  'End Date'?: string;
  'Target Audience JSON'?: string;
  'Message Template'?: string;
  'Total Sent': number;
  'Total Delivered': number;
  'Total Opened': number;
  'Total Clicked': number;
  'Total Converted': number;
  'Budget'?: number;
  'Actual Cost'?: number;
  'ROI'?: number;
  'Is Active': boolean;
  'Created By'?: string;
  'Created At'?: string;
  'Updated At'?: string;
}

export interface ReviewRequest extends AirtableRecord {
  'Customer': string[];
  'Job': string[];
  'Technician': string[];
  'Request Sent At': string;
  'Review Submitted At'?: string;
  'Rating'?: number;
  'Review Text'?: string;
  'Review Platform'?: string; // Google, Yelp, Facebook, etc.
  'Review URL'?: string;
  'Is Published': boolean;
  'Created At'?: string;

  // Populated fields
  customer?: Customer;
  job?: Job;
  technician?: Technician;
}

// ============================================================================
// SERVICE INTERFACES
// ============================================================================

export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface GPSCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface TimeSlot {
  start: string; // ISO datetime or HH:MM
  end: string;
  durationMinutes: number;
}

// ============================================================================
// JOB SERVICE REQUEST/RESPONSE TYPES
// ============================================================================

export interface CreateJobRequest {
  customerId: string;
  locationId: string;
  jobType: JobTypeType;
  trade: TradeType;
  priority: PriorityType;
  customerReportedIssue?: string;
  technicianId?: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
  durationMinutes?: number;
  isCallback?: boolean;
  callbackForJobId?: string;
}

export interface UpdateJobStatusRequest {
  jobId: string;
  status: JobStatusType;
  technicianNotes?: string;
  location?: GPSCoordinates;
}

export interface CompleteJobRequest {
  jobId: string;
  workPerformed: string;
  diagnosis?: string;
  technicianNotes?: string;
  signature?: any;
  photosBefore?: any[];
  photosAfter?: any[];
}

export interface AssignJobRequest {
  jobId: string;
  technicianId: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
}

// ============================================================================
// DISPATCH SERVICE TYPES
// ============================================================================

export interface DispatchBoardData {
  date: string;
  technicians: TechnicianSchedule[];
  unassignedJobs: Job[];
  stats: DispatchStats;
}

export interface TechnicianSchedule {
  technician: Technician;
  jobs: Job[];
  scheduleEvents: ScheduleEvent[];
  availableSlots: TimeSlot[];
  metrics: {
    totalJobsToday: number;
    completedJobs: number;
    scheduledMinutes: number;
    availableMinutes: number;
    utilizationPercent: number;
  };
}

export interface DispatchStats {
  totalJobs: number;
  assignedJobs: number;
  unassignedJobs: number;
  completedJobs: number;
  availableTechnicians: number;
  busyTechnicians: number;
  avgUtilizationPercent: number;
}

export interface WebSocketClient {
  ws: any; // WebSocket connection
  userId: string;
  technicianId?: string;
  connectedAt: Date;
  lastHeartbeat: Date;
}

// ============================================================================
// AI SERVICE TYPES
// ============================================================================

export interface AIJobRecommendation {
  type: 'diagnosis' | 'parts' | 'safety' | 'upsell';
  content: string;
  priority: number;
  confidence?: number;
}

export interface AIDispatchSuggestion {
  technicianId: string;
  technicianName: string;
  score: number;
  reasons: string[];
  estimatedTravelMinutes?: number;
  estimatedArrivalTime?: string;
}

// ============================================================================
// PAYMENT SERVICE TYPES
// ============================================================================

export interface CreatePaymentRequest {
  customerId: string;
  jobId?: string;
  estimateId?: string;
  serviceAgreementId?: string;
  amount: number;
  paymentMethod: PaymentMethodType;
  stripePaymentMethodId?: string;
  checkNumber?: string;
  technicianId?: string; // For field-collected payments
  notes?: string;
}

export interface RefundPaymentRequest {
  paymentId: string;
  amount: number;
  reason: string;
}

// ============================================================================
// INVENTORY SERVICE TYPES
// ============================================================================

export interface InventoryUsageRequest {
  jobId: string;
  technicianId: string;
  items: Array<{
    inventoryItemId: string;
    quantity: number;
  }>;
}

export interface InventoryTransferRequest {
  inventoryItemId: string;
  fromLocation: string;
  toLocation: string;
  quantity: number;
  technicianId?: string;
  notes?: string;
}

// ============================================================================
// ESTIMATE SERVICE TYPES
// ============================================================================

export interface ConvertEstimateRequest {
  estimateId: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
  technicianId?: string;
}

// ============================================================================
// GPS SERVICE TYPES
// ============================================================================

export interface GeocodeResult {
  address: string;
  latitude: number;
  longitude: number;
  formattedAddress: string;
}

export interface RouteOptimizationRequest {
  startLocation: GPSCoordinates;
  stops: Array<{
    jobId: string;
    location: GPSCoordinates;
    durationMinutes: number;
  }>;
  endLocation?: GPSCoordinates;
}

export interface OptimizedRoute {
  totalDistanceMeters: number;
  totalDurationMinutes: number;
  stops: Array<{
    jobId: string;
    arrivalTime: string;
    departureTime: string;
  }>;
}

// ============================================================================
// PERFORMANCE METRICS TYPES
// ============================================================================

export interface TechnicianPerformanceMetrics {
  technicianId: string;
  period: {
    start: string;
    end: string;
  };
  totalJobs: number;
  completedJobs: number;
  cancelledJobs: number;
  avgJobDurationMinutes: number;
  onTimePercent: number;
  callbackCount: number;
  callbackRatePercent: number;
  avgCustomerRating: number;
  totalRevenueGenerated: number;
  avgRevenuePerJob: number;
}
