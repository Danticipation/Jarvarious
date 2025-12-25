import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';
import { fromZodError } from 'zod-validation-error';

/**
 * Validation middleware factory
 * Creates Express middleware that validates request data against a Zod schema
 *
 * @param schema - Zod schema to validate against
 * @param source - Where to find the data to validate ('body', 'query', 'params')
 * @returns Express middleware function
 *
 * @example
 * router.post('/users', validate(createUserSchema, 'body'), async (req, res) => {
 *   // req.body is now validated and typed
 * });
 */
export function validate(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = req[source];
      const validated = schema.parse(data);

      // Replace the request data with validated data
      req[source] = validated;

      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const validationError = fromZodError(error);
        res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: validationError.message,
          issues: error.errors,
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal validation error',
        });
      }
    }
  };
}

/**
 * Optional validation middleware - validates if data is present
 * Useful for optional fields or query parameters
 */
export function validateOptional(schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const data = req[source];

      // Skip validation if no data present
      if (!data || Object.keys(data).length === 0) {
        return next();
      }

      const validated = schema.parse(data);
      req[source] = validated;

      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const validationError = fromZodError(error);
        res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: validationError.message,
          issues: error.errors,
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal validation error',
        });
      }
    }
  };
}
