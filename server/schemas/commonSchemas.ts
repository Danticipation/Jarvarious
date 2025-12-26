import { z } from 'zod';

/**
 * Common validation schemas used across multiple endpoints
 */

// Pagination and filtering
export const paginationSchema = z.object({
  limit: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().max(1000)).default(100),
  offset: z.string().regex(/^\d+$/).transform(Number).default(0),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// ID validation
export const numericIdSchema = z
  .string()
  .regex(/^\d+$/, 'ID must be a numeric string')
  .transform(Number);

export const uuidSchema = z.string().uuid('Invalid UUID format');

// Status and mode validation
export const systemModeSchema = z.object({
  mode: z.enum(['live', 'test'], {
    required_error: 'Mode is required',
    invalid_type_error: 'Mode must be either "live" or "test"',
  }),
});

export const statusSchema = z.enum([
  'active',
  'inactive',
  'pending',
  'completed',
  'failed',
  'cancelled',
]);

// Call-related schemas
export const callStatusSchema = z.enum([
  'active',
  'completed',
  'failed',
  'cancelled',
  'pending',
]);

export const sentimentSchema = z.enum([
  'positive',
  'neutral',
  'negative',
  'mixed',
]);

// Content creation schema
export const contentCreationSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().min(1).optional(),
  type: z.enum(['email', 'blog', 'social', 'document']).optional(),
  tags: z.array(z.string()).optional(),
});

// Pipeline schema
export const pipelineStartSchema = z.object({
  filters: z.object({
    status: z.string().optional(),
    date: z.string().optional(),
    limit: z.number().int().positive().max(1000).optional(),
  }).optional(),
});

// System event logging schema
export const systemEventSchema = z.object({
  module: z.string().min(1, 'Module name is required').max(100),
  trigger: z.string().min(1, 'Trigger name is required').max(100),
  data: z.record(z.any()).optional(),
  timestamp: z.string().datetime().optional(),
});

// Query filters schema for analytics
export const analyticsFilterSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  status: callStatusSchema.optional(),
  sentiment: sentimentSchema.optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().max(1000)).default(100),
});

// Validation for common error codes
export const errorCodeSchema = z.enum([
  'TOKEN_EXPIRED',
  'INVALID_TOKEN',
  'USER_NOT_FOUND',
  'ACCOUNT_INACTIVE',
  'VALIDATION_ERROR',
  'DATABASE_ERROR',
  'NOT_FOUND',
  'FORBIDDEN',
  'UNAUTHORIZED',
]);