/**
 * Request Logging Middleware
 * Logs all HTTP requests with timing and metadata
 */

import { Request, Response, NextFunction } from 'express';
import { logRequest } from '../utils/winstonLogger.js';
import crypto from 'crypto';

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();

  // Generate request ID
  const requestId = crypto.randomBytes(8).toString('hex');
  (req as any).requestId = requestId;

  // Log when response finishes
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logRequest(req.method, req.path, res.statusCode, duration, {
      requestId,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      userId: (req as any).user?.id,
    });
  });

  next();
}

export default requestLogger;
