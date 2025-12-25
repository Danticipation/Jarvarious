/**
 * LegalFlow - Form Validation Schemas
 * Zod schemas for all legal forms
 */

import { z } from 'zod';

// ============================================================================
// CLIENT VALIDATION
// ============================================================================

export const clientSchema = z.object({
  // Individual Client Fields
  firstName: z.string().optional(),
  lastName: z.string().optional(),

  // Company Client Fields
  companyName: z.string().optional(),
  isCompany: z.boolean().default(false),

  // Contact Information
  email: z
    .string()
    .email('Invalid email address')
    .min(1, 'Email is required'),

  phone: z
    .string()
    .regex(/^\(\d{3}\) \d{3}-\d{4}$/, 'Phone must be in format (555) 123-4567')
    .optional()
    .or(z.literal('')),

  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().length(2, 'State must be 2 characters').optional().or(z.literal('')),
    zip: z.string().regex(/^\d{5}(-\d{4})?$/, 'Invalid ZIP code').optional().or(z.literal('')),
  }).optional(),

  // Notes
  notes: z.string().optional(),
}).refine(
  (data) => {
    // Either company name OR (first name AND last name) is required
    if (data.isCompany) {
      return !!data.companyName;
    }
    return !!data.firstName && !!data.lastName;
  },
  {
    message: 'Company name is required for companies, or first and last name for individuals',
    path: ['firstName'], // Error will show on firstName field
  }
);

export type ClientFormData = z.infer<typeof clientSchema>;

// ============================================================================
// MATTER VALIDATION
// ============================================================================

export const matterSchema = z.object({
  // Basic Information
  clientId: z.string().min(1, 'Client is required'),
  title: z
    .string()
    .min(3, 'Matter title must be at least 3 characters')
    .max(200, 'Matter title must be less than 200 characters'),

  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must be less than 2000 characters'),

  practiceArea: z.enum([
    'litigation',
    'corporate',
    'real-estate',
    'family-law',
    'criminal',
    'estate-planning',
  ], {
    errorMap: () => ({ message: 'Please select a practice area' }),
  }),

  // Attorneys
  responsibleAttorney: z.string().min(1, 'Responsible attorney is required'),
  originatingAttorney: z.string().min(1, 'Originating attorney is required'),

  // Billing Configuration
  billingType: z.enum(['hourly', 'flat-fee', 'contingency'], {
    errorMap: () => ({ message: 'Please select a billing type' }),
  }),

  billingRate: z
    .number()
    .min(0, 'Billing rate must be positive')
    .optional(),

  flatFeeAmount: z
    .number()
    .min(0, 'Flat fee amount must be positive')
    .optional(),

  contingencyPercentage: z
    .number()
    .min(1, 'Contingency percentage must be at least 1%')
    .max(100, 'Contingency percentage cannot exceed 100%')
    .optional(),

  // Court Information (optional)
  courtInfo: z.object({
    courtName: z.string().optional(),
    caseNumber: z.string().optional(),
    judge: z.string().optional(),
  }).optional(),
}).refine(
  (data) => {
    // Validate billing-specific fields
    if (data.billingType === 'hourly') {
      return data.billingRate && data.billingRate > 0;
    }
    if (data.billingType === 'flat-fee') {
      return data.flatFeeAmount && data.flatFeeAmount > 0;
    }
    if (data.billingType === 'contingency') {
      return data.contingencyPercentage && data.contingencyPercentage > 0;
    }
    return true;
  },
  {
    message: 'Billing details are required for the selected billing type',
    path: ['billingRate'], // Show error on billing rate field
  }
);

export type MatterFormData = z.infer<typeof matterSchema>;

// ============================================================================
// TIME ENTRY VALIDATION
// ============================================================================

export const timeEntrySchema = z.object({
  matterId: z.string().min(1, 'Matter is required'),

  attorney: z.string().min(1, 'Attorney is required'),

  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),

  hours: z
    .number()
    .min(0.1, 'Hours must be at least 0.1 (6 minutes)')
    .max(24, 'Hours cannot exceed 24 in a single entry'),

  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(500, 'Description must be less than 500 characters'),

  billableRate: z
    .number()
    .min(0, 'Billing rate must be positive')
    .optional(),

  isBillable: z.boolean().default(true),

  activityType: z.enum([
    'research',
    'drafting',
    'client-communication',
    'court-appearance',
    'discovery',
    'negotiation',
    'administrative',
    'other',
  ]).optional(),
});

export type TimeEntryFormData = z.infer<typeof timeEntrySchema>;

// ============================================================================
// DEADLINE VALIDATION
// ============================================================================

export const deadlineSchema = z.object({
  matterId: z.string().min(1, 'Matter is required'),

  title: z
    .string()
    .min(3, 'Deadline title must be at least 3 characters')
    .max(200, 'Deadline title must be less than 200 characters'),

  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),

  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),

  dueTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format').optional(),

  type: z.enum([
    'court-filing',
    'discovery',
    'statute-of-limitations',
    'client-deliverable',
    'internal',
    'other',
  ], {
    errorMap: () => ({ message: 'Please select a deadline type' }),
  }),

  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),

  assignedTo: z.string().optional(),

  reminderDays: z
    .number()
    .min(0, 'Reminder days must be positive')
    .max(365, 'Reminder days cannot exceed 365')
    .optional(),
}).refine(
  (data) => {
    // Ensure due date is in the future
    const dueDate = new Date(data.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dueDate >= today;
  },
  {
    message: 'Due date cannot be in the past',
    path: ['dueDate'],
  }
);

export type DeadlineFormData = z.infer<typeof deadlineSchema>;

// ============================================================================
// DOCUMENT VALIDATION
// ============================================================================

export const documentUploadSchema = z.object({
  matterId: z.string().min(1, 'Matter is required'),

  title: z
    .string()
    .min(3, 'Document title must be at least 3 characters')
    .max(200, 'Document title must be less than 200 characters'),

  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),

  category: z.enum([
    'pleading',
    'motion',
    'correspondence',
    'contract',
    'evidence',
    'research',
    'internal',
    'other',
  ], {
    errorMap: () => ({ message: 'Please select a document category' }),
  }),

  tags: z.array(z.string()).optional(),

  isConfidential: z.boolean().default(false),

  file: z
    .instanceof(File)
    .refine((file) => file.size <= 50 * 1024 * 1024, 'File size must be less than 50MB')
    .refine(
      (file) => {
        const allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
          'image/png',
          'image/jpeg',
        ];
        return allowedTypes.includes(file.type);
      },
      'File must be PDF, DOC, DOCX, TXT, PNG, or JPEG'
    ),
});

export type DocumentUploadFormData = z.infer<typeof documentUploadSchema>;

// ============================================================================
// TRUST TRANSACTION VALIDATION
// ============================================================================

export const trustTransactionSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),

  matterId: z.string().optional(),

  type: z.enum(['deposit', 'withdrawal'], {
    errorMap: () => ({ message: 'Please select transaction type' }),
  }),

  amount: z
    .number()
    .min(0.01, 'Amount must be at least $0.01')
    .max(10000000, 'Amount cannot exceed $10,000,000'),

  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(500, 'Description must be less than 500 characters'),

  checkNumber: z.string().optional(),

  authorizedById: z.string().min(1, 'Authorized by is required'),
});

export type TrustTransactionFormData = z.infer<typeof trustTransactionSchema>;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Format Zod errors for display
 */
export const formatZodError = (error: z.ZodError): Record<string, string> => {
  const formatted: Record<string, string> = {};

  error.errors.forEach((err) => {
    const path = err.path.join('.');
    formatted[path] = err.message;
  });

  return formatted;
};

/**
 * Phone number formatter for input fields
 */
export const formatPhoneNumber = (value: string): string => {
  const cleaned = value.replace(/\D/g, '');

  if (cleaned.length <= 3) {
    return cleaned;
  }

  if (cleaned.length <= 6) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
  }

  return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
};

/**
 * Validate email format without Zod
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};
