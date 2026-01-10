// ============================================================================
// Sanitize Support Context - Remove PII and sensitive data
// ============================================================================

import type { SupportContext } from '@/types/support';

// ============================================================================
// PII Patterns (for detection and redaction)
// ============================================================================

const PII_PATTERNS = {
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  phone: /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g,
  ssn: /\b\d{3}[-]?\d{2}[-]?\d{4}\b/g,
  creditCard: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
  zipCode: /\b\d{5}(-\d{4})?\b/g,
};

// ============================================================================
// Allowlist Fields - Safe to send
// ============================================================================

const SAFE_FIELDS = {
  route: true,
  screenName: true,
  theme: true,
  dataMode: true,
  appVersion: true,
  buildSha: true,
} as const;

// ============================================================================
// Safe Entity Metadata - Can include IDs and status, but not content
// ============================================================================

interface SafeEntitySummary {
  type: 'matter' | 'client' | 'document';
  id: string;
  status?: string;
  hasDeadlines?: boolean;
  // Never include: names, emails, addresses, phone numbers, document content
}

// ============================================================================
// Main Sanitization Function
// ============================================================================

/**
 * Sanitizes support context to remove PII and sensitive data
 * Uses allowlist approach - only explicitly safe fields are included
 */
export function sanitizeSupportContext(context: SupportContext): Partial<SupportContext> {
  const sanitized: Partial<SupportContext> = {
    // Core navigation context (always safe)
    currentRoute: context.currentRoute,
    screenName: context.screenName,

    // UI state (always safe)
    theme: context.theme,
    dataMode: context.dataMode,

    // App metadata (always safe)
    appVersion: context.appVersion,
    buildSha: context.buildSha,

    // Entity IDs only (no names or content)
    matterId: context.matterId,
    clientId: context.clientId,
    documentId: context.documentId,

    // Sanitized errors (remove stack traces with file paths)
    recentErrors: context.recentErrors?.map(sanitizeError),
  };

  // Remove undefined fields
  Object.keys(sanitized).forEach((key) => {
    if (sanitized[key as keyof typeof sanitized] === undefined) {
      delete sanitized[key as keyof typeof sanitized];
    }
  });

  return sanitized;
}

// ============================================================================
// Error Sanitization
// ============================================================================

/**
 * Sanitize error context - remove stack traces and file paths
 */
function sanitizeError(error: any) {
  return {
    message: redactPII(error.message || 'Unknown error'),
    code: error.code,
    timestamp: error.timestamp,
    route: error.route,
    // Omit stack trace - may contain file paths and sensitive data
  };
}

// ============================================================================
// PII Redaction
// ============================================================================

/**
 * Redact PII from a string using patterns
 * Order matters: More specific patterns first to avoid false matches
 */
export function redactPII(text: string): string {
  if (!text || typeof text !== 'string') return text;

  let redacted = text;

  // Redact emails (very specific pattern)
  redacted = redacted.replace(PII_PATTERNS.email, '[EMAIL_REDACTED]');

  // Redact credit cards (specific 16-digit pattern - must be before phone)
  redacted = redacted.replace(PII_PATTERNS.creditCard, '[CARD_REDACTED]');

  // Redact SSNs (specific 9-digit pattern - must be before phone)
  redacted = redacted.replace(PII_PATTERNS.ssn, '[SSN_REDACTED]');

  // Redact phone numbers (less specific - can match parts of other patterns)
  redacted = redacted.replace(PII_PATTERNS.phone, '[PHONE_REDACTED]');

  // Redact ZIP codes (least specific - just 5 digits)
  redacted = redacted.replace(PII_PATTERNS.zipCode, '[ZIP_REDACTED]');

  return redacted;
}

// ============================================================================
// Field Validation
// ============================================================================

/**
 * Check if a field is safe to include in context
 */
export function isSafeField(fieldName: string): boolean {
  return fieldName in SAFE_FIELDS;
}

// ============================================================================
// Summary Generation (Safe Metadata Only)
// ============================================================================

/**
 * Generate safe summary for entity metadata
 * Includes status, counts, dates - but NO personal data
 */
export function generateSafeSummary(entityType: string, data: any): string {
  switch (entityType) {
    case 'matter':
      return `Matter ID: ${data.id || 'unknown'}, Status: ${data.status || 'unknown'}`;

    case 'client':
      return `Client ID: ${data.id || 'unknown'}, Active: ${data.isActive ? 'yes' : 'no'}`;

    case 'document':
      return `Document ID: ${data.id || 'unknown'}, Type: ${data.type || 'unknown'}`;

    default:
      return `Entity type: ${entityType}, ID: ${data.id || 'unknown'}`;
  }
}

// ============================================================================
// Validation Function
// ============================================================================

/**
 * Validate that sanitized context contains no PII
 * Returns true if safe, false if PII detected
 */
export function validateSanitizedContext(context: any): {
  isValid: boolean;
  violations: string[];
} {
  const violations: string[] = [];
  const contextStr = JSON.stringify(context);

  // Check for PII patterns
  if (PII_PATTERNS.email.test(contextStr)) {
    violations.push('Email address detected');
  }

  if (PII_PATTERNS.phone.test(contextStr)) {
    violations.push('Phone number detected');
  }

  if (PII_PATTERNS.ssn.test(contextStr)) {
    violations.push('SSN detected');
  }

  if (PII_PATTERNS.creditCard.test(contextStr)) {
    violations.push('Credit card detected');
  }

  return {
    isValid: violations.length === 0,
    violations,
  };
}

// ============================================================================
// Export Default
// ============================================================================

export default sanitizeSupportContext;
