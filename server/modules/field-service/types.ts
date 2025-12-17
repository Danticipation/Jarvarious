// Field Service Module - TypeScript Type Definitions

import type {
  JobStatusType,
  JobTypeType,
  JobPriorityType,
  TradeType,
  TechnicianStatusType,
  SkillLevelType,
  EmploymentTypeType,
  EstimateStatusType,
  EstimateTypeType,
  PaymentStatusType,
  PaymentMethodType,
  TransactionTypeType,
  LocationTypeType,
  ServiceAgreementStatusType,
  PlanTypeType,
  CustomerTypeType,
  CustomerTierType,
  SourceType,
  CommunicationTypeType,
  CallDispositionType,
  SentimentType,
  EquipmentTypeType,
  EquipmentConditionType,
} from './constants';

// ============================================================================
// CUSTOMER TYPES
// ============================================================================

export interface Customer {
  id: string;
  'Customer ID'?: number;
  'Customer Number'?: string;
  'Customer Type': CustomerTypeType;
  'First Name': string;
  'Last Name': string;
  'Business Name'?: string;
  'Primary Phone': string;
  'Secondary Phone'?: string;
  'Email': string;
  'Source': SourceType;
  'Source Campaign'?: string[];
  'Referred By Customer'?: string[];
  'Lifetime Value'?: number;
  'Total Jobs'?: number;
  'Average Job Value'?: number;
  'Last Service Date'?: string;
  'Customer Since'?: string;
  'Tier': CustomerTierType;
  'Do Not Service'?: boolean;
  'Tax Exempt'?: boolean;
  'Tax Exempt ID'?: string;
  'Notes'?: string;
  'Tags'?: string[];
  'Created At'?: string;
  'Updated At'?: string;
}

export interface ServiceLocation {
  id: string;
  'Location ID'?: number;
  'Customer': string[];
  'Location Type': 'primary' | 'secondary' | 'rental' | 'commercial';
  'Address Line 1': string;
  'Address Line 2'?: string;
  'City': string;
  'State': string;
  'ZIP Code': string;
  'Country': string;
  'Latitude'?: number;
  'Longitude'?: number;
  'Geocoded Address'?: string;
  'Property Type'?: 'single_family' | 'multi_family' | 'condo' | 'townhouse' | 'apartment' | 'commercial' | 'industrial';
  'Square Footage'?: number;
  'Year Built'?: number;
  'Bedrooms'?: number;
  'Bathrooms'?: number;
  'Stories'?: number;
  'Gate Code'?: string;
  'Parking Instructions'?: string;
  'Access Notes'?: string;
  'Dogs On Property'?: boolean;
  'Tax Zone'?: string;
  'Is Active'?: boolean;
  'Created At'?: string;
}

export interface Equipment {
  id: string;
  'Equipment ID'?: number;
  'Customer': string[];
  'Location'?: string[];
  'Equipment Type': EquipmentTypeType;
  'Trade': TradeType;
  'Manufacturer'?: string;
  'Model Number'?: string;
  'Serial Number'?: string;
  'Install Date'?: string;
  'Warranty Expiration'?: string;
  'Warranty Type'?: 'manufacturer' | 'extended' | 'labor_only' | 'parts_only' | 'full';
  'Age Years'?: number;
  'Condition'?: EquipmentConditionType;
  'Last Service Date'?: string;
  'Next Maintenance Due'?: string;
  'Maintenance Interval Months'?: number;
  'Location In Property'?: string;
  'Tonnage'?: number;
  'BTU Rating'?: number;
  'SEER Rating'?: number;
  'Fuel Type'?: 'electric' | 'gas' | 'propane' | 'oil';
  'QR Code'?: string;
  'Photo'?: any[];
  'Notes'?: string;
  'Is Active'?: boolean;
  'Created At'?: string;
}

// ============================================================================
// TECHNICIAN TYPES
// ============================================================================

export interface Technician {
  id: string;
  'Technician ID'?: number;
  'Tech Number'?: string;
  'First Name': string;
  'Last Name': string;
  'Email': string;
  'Phone': string;
  'Employment Type': EmploymentTypeType;
  'Hire Date'?: string;
  'Trades'?: TradeType[];
  'Certifications'?: string; // JSON array
  'Skill Level': SkillLevelType;
  'Status': TechnicianStatusType;
  'Current Latitude'?: number;
  'Current Longitude'?: number;
  'Location Updated At'?: string;
  'Current Job'?: string[];
  'Default Start Time'?: string;
  'Default End Time'?: string;
  'Hourly Rate'?: number;
  'Overtime Rate'?: number;
  'Commission Percent'?: number;
  'Vehicle Type'?: string;
  'Vehicle ID'?: string;
  'License Plate'?: string;
  'Service Radius Miles'?: number;
  'Avg Rating'?: number;
  'Total Jobs Completed'?: number;
  'Total Revenue'?: number;
  'Avg Ticket Size'?: number;
  'Callback Rate Percent'?: number;
  'Conversion Rate Percent'?: number;
  'Profile Photo'?: any[];
  'Is Active'?: boolean;
  'Created At'?: string;
}

export interface GPSLocation {
  id: string;
  'Location ID'?: number;
  'Technician': string[];
  'Latitude': number;
  'Longitude': number;
  'Accuracy Meters'?: number;
  'Altitude Meters'?: number;
  'Heading'?: number;
  'Speed MPH'?: number;
  'Address'?: string;
  'Job'?: string[];
  'Status'?: 'available' | 'en_route' | 'on_site' | 'returning';
  'Battery Level Percent'?: number;
  'Recorded At': string;
  'Created At'?: string;
}

// ============================================================================
// JOB TYPES
// ============================================================================

export interface Job {
  id: string;
  'Job ID'?: number;
  'Job Number'?: string;
  'Customer': string[];
  'Location': string[];
  'Technician'?: string[];
  'Job Type': JobTypeType;
  'Trade': TradeType;
  'Priority': JobPriorityType;
  'Status': JobStatusType;
  'Customer Reported Issue'?: string;
  'Scheduled Date'?: string;
  'Scheduled Start Time'?: string;
  'Scheduled End Time'?: string;
  'Arrival Window Start'?: string;
  'Arrival Window End'?: string;
  'Estimated Duration Minutes'?: number;
  'Dispatched At'?: string;
  'En Route At'?: string;
  'Arrived At'?: string;
  'Started At'?: string;
  'Completed At'?: string;
  'Actual Duration Minutes'?: number;
  'Work Performed'?: string;
  'Diagnosis'?: string;
  'Technician Notes'?: string;
  'Parts Total'?: number;
  'Labor Total'?: number;
  'Subtotal'?: number;
  'Discount Amount'?: number;
  'Discount Percent'?: number;
  'Tax Rate'?: number;
  'Tax Amount'?: number;
  'Total'?: number;
  'Payment Status'?: 'pending' | 'partial' | 'paid' | 'refunded' | 'void';
  'Amount Paid'?: number;
  'Balance Due'?: number;
  'Customer Signature'?: any[];
  'Signed By Name'?: string;
  'Signed At'?: string;
  'Before Photos'?: any[];
  'After Photos'?: any[];
  'Equipment Photos'?: any[];
  'Customer Feedback Rating'?: number;
  'Customer Feedback Text'?: string;
  'Is Callback'?: boolean;
  'Original Job'?: string[];
  'Callback Reason'?: string;
  'AI Recommendations'?: string; // JSON
  'AI Upsell Suggestions'?: string; // JSON
  'Source'?: SourceType;
  'Campaign'?: string[];
  'Estimate'?: string[];
  'Service Agreement'?: string[];
  'Invoice Number'?: string;
  'Created By'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields (not from Airtable)
  customer?: Customer;
  location?: ServiceLocation;
  technician?: Technician;
  lineItems?: JobLineItem[];
}

export interface JobLineItem {
  id: string;
  'Line Item ID'?: number;
  'Job': string[];
  'Pricebook Item'?: string[];
  'Item Type': 'part' | 'labor' | 'service' | 'fee' | 'discount' | 'warranty';
  'Name': string;
  'Description'?: string;
  'SKU'?: string;
  'Quantity': number;
  'Unit Price': number;
  'Extended Price'?: number;
  'Cost'?: number;
  'Margin'?: number;
  'Is Taxable'?: boolean;
  'Tax Amount'?: number;
  'Warranty'?: string;
  'Warranty Months'?: number;
  'Labor Hours'?: number;
  'Added By Tech'?: string[];
  'Inventory Item'?: string[];
  'Sort Order'?: number;
  'Created At'?: string;
}

// ============================================================================
// ESTIMATE TYPES
// ============================================================================

export interface Estimate {
  id: string;
  'Estimate ID'?: number;
  'Estimate Number'?: string;
  'Customer': string[];
  'Location'?: string[];
  'Job'?: string[];
  'Technician'?: string[];
  'Estimate Type': EstimateTypeType;
  'Status': EstimateStatusType;
  'Title'?: string;
  'Description'?: string;
  'Options JSON'?: string; // JSON for good-better-best
  'Selected Option'?: string;
  'Subtotal'?: number;
  'Discount Amount'?: number;
  'Tax Amount'?: number;
  'Total'?: number;
  'Valid Until'?: string;
  'Deposit Required'?: boolean;
  'Deposit Amount'?: number;
  'Deposit Paid'?: boolean;
  'Financing Available'?: boolean;
  'Financing Terms JSON'?: string;
  'Customer Signature'?: any[];
  'Signed By Name'?: string;
  'Signed At'?: string;
  'PDF URL'?: string;
  'Sent At'?: string;
  'Viewed At'?: string;
  'Approved At'?: string;
  'Declined At'?: string;
  'Decline Reason'?: string;
  'Follow Up Date'?: string;
  'Follow Up Count'?: number;
  'AI Generated'?: boolean;
  'AI Prompt Used'?: string;
  'Converted To Job'?: string[];
  'Notes'?: string;
  'Created By'?: string;
  'Created At'?: string;
  'Updated At'?: string;

  // Populated fields
  customer?: Customer;
  location?: ServiceLocation;
  lineItems?: EstimateLineItem[];
}

export interface EstimateLineItem {
  id: string;
  'Line Item ID'?: number;
  'Estimate': string[];
  'Option Name'?: string;
  'Pricebook Item'?: string[];
  'Item Type': 'part' | 'labor' | 'service' | 'equipment';
  'Name': string;
  'Description'?: string;
  'Quantity': number;
  'Unit Price'?: number;
  'Extended Price'?: number;
  'Is Taxable'?: boolean;
  'Sort Order'?: number;
  'Created At'?: string;
}

// ============================================================================
// PRICEBOOK & INVENTORY TYPES
// ============================================================================

export interface PricebookItem {
  id: string;
  'Pricebook ID'?: number;
  'SKU': string;
  'Name': string;
  'Description'?: string;
  'Category': 'parts' | 'labor' | 'services' | 'equipment' | 'fees';
  'Subcategory'?: string;
  'Trade'?: TradeType;
  'Item Type': 'part' | 'labor' | 'flat_rate_service' | 'equipment' | 'diagnostic' | 'permit' | 'disposal';
  'Cost'?: number;
  'Price': number;
  'Member Price'?: number;
  'Markup Percent'?: number;
  'Margin Percent'?: number;
  'Is Taxable'?: boolean;
  'Labor Hours'?: number;
  'Warranty Description'?: string;
  'Warranty Months'?: number;
  'Manufacturer'?: string;
  'Vendor'?: string;
  'Track Inventory'?: boolean;
  'Reorder Point'?: number;
  'Is Active'?: boolean;
  'Created At'?: string;
  'Updated At'?: string;
}

export interface InventoryItem {
  id: string;
  'Inventory ID'?: number;
  'Pricebook Item': string[];
  'Location Type': LocationTypeType;
  'Warehouse Name'?: string;
  'Bin Location'?: string;
  'Technician'?: string[];
  'Vehicle ID'?: string;
  'Quantity On Hand': number;
  'Quantity Reserved'?: number;
  'Quantity Available'?: number;
  'Reorder Point'?: number;
  'Reorder Quantity'?: number;
  'Unit Cost'?: number;
  'Average Cost'?: number;
  'Last Cost'?: number;
  'Last Count Date'?: string;
  'Last Count Quantity'?: number;
  'Vendor'?: string;
  'Vendor Part Number'?: string;
  'Notes'?: string;
  'Is Active'?: boolean;
  'Created At'?: string;
  'Updated At'?: string;
}

export interface InventoryTransaction {
  id: string;
  'Transaction ID'?: number;
  'Inventory Item': string[];
  'Transaction Type': TransactionTypeType;
  'Quantity': number;
  'Unit Cost'?: number;
  'Total Cost'?: number;
  'Running Balance'?: number;
  'Reference Type'?: 'job' | 'purchase_order' | 'transfer' | 'count' | 'adjustment';
  'Job'?: string[];
  'Purchase Order Number'?: string;
  'Transfer From'?: string;
  'Transfer To'?: string;
  'Notes'?: string;
  'Performed By'?: string;
  'Transaction Date'?: string;
  'Created At'?: string;
}

// ============================================================================
// PAYMENT TYPES
// ============================================================================

export interface Payment {
  id: string;
  'Payment ID'?: number;
  'Payment Number'?: string;
  'Customer': string[];
  'Job'?: string[];
  'Estimate'?: string[];
  'Invoice Number'?: string;
  'Service Agreement'?: string[];
  'Amount': number;
  'Payment Method': PaymentMethodType;
  'Status': PaymentStatusType;
  'Payment Date'?: string;
  'Processed Date'?: string;
  'Card Last 4'?: string;
  'Card Brand'?: string;
  'Check Number'?: string;
  'Check Bank Name'?: string;
  'Financing Provider'?: string;
  'Financing Loan ID'?: string;
  'Stripe Payment Intent ID'?: string;
  'Stripe Charge ID'?: string;
  'Processor Response Code'?: string;
  'Processor Response Message'?: string;
  'Refund Amount'?: number;
  'Refund Date'?: string;
  'Refund Reason'?: string;
  'Refund Transaction ID'?: string;
  'Collected By Tech'?: string[];
  'Notes'?: string;
  'Receipt Sent'?: boolean;
  'Receipt Sent At'?: string;
  'Created At'?: string;
}

// ============================================================================
// SERVICE AGREEMENT TYPES
// ============================================================================

export interface ServiceAgreement {
  id: string;
  'Agreement ID'?: number;
  'Agreement Number'?: string;
  'Customer': string[];
  'Location'?: string[];
  'Plan Name': string;
  'Plan Type': PlanTypeType;
  'Trade'?: TradeType;
  'Status': ServiceAgreementStatusType;
  'Start Date': string;
  'End Date': string;
  'Auto Renew'?: boolean;
  'Annual Price': number;
  'Monthly Price'?: number;
  'Billing Frequency': 'annual' | 'semi_annual' | 'quarterly' | 'monthly';
  'Benefits JSON'?: string;
  'Labor Discount Percent'?: number;
  'Parts Discount Percent'?: number;
  'Priority Service'?: boolean;
  'Waived Diagnostic'?: boolean;
  'Included Visits'?: number;
  'Visits Used'?: number;
  'Visits Remaining'?: number;
  'Covered Equipment'?: string[];
  'Terms Document'?: any[];
  'Customer Signature'?: any[];
  'Signed At'?: string;
  'Stripe Subscription ID'?: string;
  'Payment Status'?: 'pending' | 'active' | 'past_due' | 'cancelled';
  'Next Billing Date'?: string;
  'Cancellation Date'?: string;
  'Cancellation Reason'?: string;
  'Notes'?: string;
  'Created By'?: string;
  'Created At'?: string;
  'Updated At'?: string;
}

// ============================================================================
// SCHEDULE TYPES
// ============================================================================

export interface ScheduleEvent {
  id: string;
  'Event ID'?: number;
  'Technician': string[];
  'Event Type': 'job' | 'break' | 'meeting' | 'training' | 'time_off' | 'travel' | 'personal';
  'Job'?: string[];
  'Title': string;
  'Description'?: string;
  'Date': string;
  'Start Time': string;
  'End Time': string;
  'All Day'?: boolean;
  'Travel Time Minutes'?: number;
  'Location'?: string;
  'Latitude'?: number;
  'Longitude'?: number;
  'Color'?: string;
  'Recurrence Rule'?: string;
  'Recurring Event ID'?: string[];
  'Is Cancelled'?: boolean;
  'Cancelled At'?: string;
  'Cancelled Reason'?: string;
  'Created By'?: string;
  'Created At'?: string;
  'Updated At'?: string;
}

// ============================================================================
// COMMUNICATION TYPES
// ============================================================================

export interface Communication {
  id: string;
  'Communication ID'?: number;
  'Customer'?: string[];
  'Job'?: string[];
  'Technician'?: string[];
  'Type': CommunicationTypeType;
  'Direction': 'inbound' | 'outbound';
  'From Number'?: string;
  'To Number'?: string;
  'From Email'?: string;
  'To Email'?: string;
  'Subject'?: string;
  'Content'?: string;
  'Duration Seconds'?: number;
  'Recording URL'?: string;
  'Call Disposition'?: CallDispositionType;
  'AI Handled'?: boolean;
  'AI Generated'?: boolean;
  'AI Transcript'?: string;
  'AI Summary'?: string;
  'AI Sentiment'?: SentimentType;
  'Twilio SID'?: string;
  'SendGrid ID'?: string;
  'Status'?: 'pending' | 'sent' | 'delivered' | 'failed' | 'read';
  'Sent At'?: string;
  'Delivered At'?: string;
  'Read At'?: string;
  'Created At'?: string;
}

// ============================================================================
// MARKETING TYPES
// ============================================================================

export interface MarketingCampaign {
  id: string;
  'Campaign ID'?: number;
  'Name': string;
  'Channel': 'google_ads' | 'facebook' | 'instagram' | 'yelp' | 'home_advisor' | 'angi' | 'thumbtack' | 'direct_mail' | 'email' | 'radio' | 'tv' | 'referral_program' | 'other';
  'Status': 'draft' | 'active' | 'paused' | 'completed';
  'Start Date'?: string;
  'End Date'?: string;
  'Budget'?: number;
  'Spent'?: number;
  'Leads Generated'?: number;
  'Calls Generated'?: number;
  'Bookings Generated'?: number;
  'Jobs Completed'?: number;
  'Revenue Generated'?: number;
  'Cost Per Lead'?: number;
  'Cost Per Job'?: number;
  'ROI Percent'?: number;
  'Tracking Code'?: string;
  'Landing Page URL'?: string;
  'Notes'?: string;
  'Created At'?: string;
  'Updated At'?: string;
}

export interface ReviewRequest {
  id: string;
  'Request ID'?: number;
  'Customer': string[];
  'Job': string[];
  'Technician'?: string[];
  'Platform': 'google' | 'yelp' | 'facebook' | 'bbb' | 'thumbtack' | 'angi' | 'home_advisor';
  'Status': 'pending' | 'sent' | 'clicked' | 'reviewed' | 'declined';
  'Sent At'?: string;
  'Clicked At'?: string;
  'Review Rating'?: number;
  'Review Text'?: string;
  'Review Date'?: string;
  'Review URL'?: string;
  'Short Link'?: string;
  'Reminder Count'?: number;
  'Last Reminder At'?: string;
  'Created At'?: string;
}

// ============================================================================
// REQUEST/RESPONSE TYPES
// ============================================================================

export interface CreateJobRequest {
  customerId: string;
  locationId: string;
  jobType: JobTypeType;
  trade: TradeType;
  priority?: JobPriorityType;
  customerReportedIssue?: string;
  estimatedDurationMinutes?: number;
  source?: SourceType;
  campaignId?: string;
  equipmentId?: string;
  technicianId?: string;
  scheduledDate?: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
}

export interface UpdateJobStatusRequest {
  jobId: string;
  status: JobStatusType;
  notes?: string;
}

export interface AssignTechnicianRequest {
  jobId: string;
  technicianId: string;
  scheduledDate: string;
  scheduledStartTime?: string;
  scheduledEndTime?: string;
}

export interface JobFilters {
  status?: JobStatusType | JobStatusType[];
  technicianId?: string;
  customerId?: string;
  trade?: TradeType;
  priority?: JobPriorityType;
  dateFrom?: string;
  dateTo?: string;
  source?: SourceType;
  searchTerm?: string;
  limit?: number;
  offset?: number;
}

export interface TechnicianFilters {
  status?: TechnicianStatusType | TechnicianStatusType[];
  trade?: TradeType | TradeType[];
  skillLevel?: SkillLevelType;
  isActive?: boolean;
  availableOn?: string; // Date
}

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
    totalJobs: number;
    completedJobs: number;
    revenueToday: number;
    utilizationPercent: number;
  };
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  durationMinutes: number;
  isAvailable: boolean;
}

export interface DispatchStats {
  totalJobs: number;
  scheduledJobs: number;
  unassignedJobs: number;
  inProgressJobs: number;
  completedJobs: number;
  totalRevenue: number;
  averageTicket: number;
}

export interface AIJobRecommendation {
  type: 'diagnosis' | 'parts' | 'safety' | 'upsell';
  content: string;
  priority?: number;
}

export interface AIDispatchSuggestion {
  technicianId: string;
  technicianName: string;
  score: number; // 0-100
  reasons: string[];
  estimatedArrivalTime?: string;
  travelDistanceMiles?: number;
  travelTimeMinutes?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ============================================================================
// GPS & ROUTING TYPES
// ============================================================================

export interface GPSCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  heading?: number;
  speed?: number;
}

export interface RoutePoint {
  address: string;
  coordinates: GPSCoordinates;
  jobId?: string;
  estimatedArrival?: string;
  durationMinutes?: number;
}

export interface OptimizedRoute {
  technicianId: string;
  startLocation: RoutePoint;
  stops: RoutePoint[];
  endLocation?: RoutePoint;
  totalDistanceMiles: number;
  totalDurationMinutes: number;
  optimizationScore: number;
}
