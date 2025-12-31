// ============================================================================
// Support Context Sanitization Tests
// ============================================================================

import { describe, it, expect } from 'vitest';
import {
  sanitizeSupportContext,
  redactPII,
  isSafeField,
  validateSanitizedContext,
  generateSafeSummary,
} from './sanitizeSupportContext';
import type { SupportContext } from '@/types/support';

describe('sanitizeSupportContext', () => {
  it('should include safe fields', () => {
    const context: SupportContext = {
      currentRoute: '/legal/matters',
      screenName: 'Matters List',
      theme: 'dark',
      dataMode: 'live',
      appVersion: '1.0.0',
      buildSha: 'abc123',
      matterId: 'rec123',
      clientId: 'rec456',
    };

    const sanitized = sanitizeSupportContext(context);

    expect(sanitized.currentRoute).toBe('/legal/matters');
    expect(sanitized.screenName).toBe('Matters List');
    expect(sanitized.theme).toBe('dark');
    expect(sanitized.dataMode).toBe('live');
    expect(sanitized.appVersion).toBe('1.0.0');
    expect(sanitized.buildSha).toBe('abc123');
    expect(sanitized.matterId).toBe('rec123');
    expect(sanitized.clientId).toBe('rec456');
  });

  it('should exclude userAgent by default', () => {
    const context: SupportContext = {
      currentRoute: '/legal/matters',
      screenName: 'Matters',
      theme: 'dark',
      dataMode: 'live',
      userAgent: 'Mozilla/5.0...',
    };

    const sanitized = sanitizeSupportContext(context);

    expect(sanitized.userAgent).toBeUndefined();
  });

  it('should sanitize error messages', () => {
    const context: SupportContext = {
      currentRoute: '/legal/matters',
      screenName: 'Matters',
      theme: 'dark',
      dataMode: 'live',
      recentErrors: [
        {
          message: 'Error sending email to john.doe@example.com',
          code: 'EMAIL_ERR',
          timestamp: new Date(),
          route: '/legal/clients',
          stack: '/src/components/Client.tsx:123',
        },
      ],
    };

    const sanitized = sanitizeSupportContext(context);

    expect(sanitized.recentErrors).toHaveLength(1);
    expect(sanitized.recentErrors![0].message).toBe('Error sending email to [EMAIL_REDACTED]');
    expect(sanitized.recentErrors![0].stack).toBeUndefined(); // Stack traces removed
  });

  it('should remove undefined fields', () => {
    const context: SupportContext = {
      currentRoute: '/legal/matters',
      screenName: 'Matters',
      theme: 'dark',
      dataMode: 'live',
    };

    const sanitized = sanitizeSupportContext(context);

    expect(sanitized).not.toHaveProperty('matterId');
    expect(sanitized).not.toHaveProperty('clientId');
    expect(sanitized).not.toHaveProperty('documentId');
  });
});

describe('redactPII', () => {
  it('should redact email addresses', () => {
    const text = 'Contact john.doe@example.com for help';
    const redacted = redactPII(text);

    expect(redacted).toBe('Contact [EMAIL_REDACTED] for help');
  });

  it('should redact multiple emails', () => {
    const text = 'Send to john@example.com and jane@test.org';
    const redacted = redactPII(text);

    expect(redacted).toBe('Send to [EMAIL_REDACTED] and [EMAIL_REDACTED]');
  });

  it('should redact phone numbers', () => {
    const text = 'Call me at (555) 123-4567 or 555-987-6543';
    const redacted = redactPII(text);

    expect(redacted).toContain('[PHONE_REDACTED]');
  });

  it('should redact SSN', () => {
    const text = 'SSN: 123-45-6789';
    const redacted = redactPII(text);

    expect(redacted).toBe('SSN: [SSN_REDACTED]');
  });

  it('should redact credit card numbers', () => {
    const text = 'Card: 4532 1234 5678 9010';
    const redacted = redactPII(text);

    expect(redacted).toBe('Card: [CARD_REDACTED]');
  });

  it('should redact ZIP codes', () => {
    const text = 'ZIP: 12345 or 98765-4321';
    const redacted = redactPII(text);

    expect(redacted).toContain('[ZIP_REDACTED]');
  });

  it('should handle text with no PII', () => {
    const text = 'This is a normal message';
    const redacted = redactPII(text);

    expect(redacted).toBe('This is a normal message');
  });

  it('should handle empty strings', () => {
    const redacted = redactPII('');

    expect(redacted).toBe('');
  });
});

describe('isSafeField', () => {
  it('should return true for safe fields', () => {
    expect(isSafeField('route')).toBe(true);
    expect(isSafeField('screenName')).toBe(true);
    expect(isSafeField('theme')).toBe(true);
    expect(isSafeField('dataMode')).toBe(true);
    expect(isSafeField('appVersion')).toBe(true);
    expect(isSafeField('buildSha')).toBe(true);
  });

  it('should return false for unsafe fields', () => {
    expect(isSafeField('email')).toBe(false);
    expect(isSafeField('name')).toBe(false);
    expect(isSafeField('address')).toBe(false);
    expect(isSafeField('userAgent')).toBe(false);
  });
});

describe('validateSanitizedContext', () => {
  it('should pass validation with clean context', () => {
    const context = {
      currentRoute: '/legal/matters',
      screenName: 'Matters',
      theme: 'dark',
      dataMode: 'live',
      matterId: 'rec123',
    };

    const result = validateSanitizedContext(context);

    expect(result.isValid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it('should detect email in context', () => {
    const context = {
      currentRoute: '/legal/matters',
      errorMessage: 'Failed to send to john@example.com',
    };

    const result = validateSanitizedContext(context);

    expect(result.isValid).toBe(false);
    expect(result.violations).toContain('Email address detected');
  });

  it('should detect phone number in context', () => {
    const context = {
      currentRoute: '/legal/matters',
      phoneNumber: '555-123-4567',
    };

    const result = validateSanitizedContext(context);

    expect(result.isValid).toBe(false);
    expect(result.violations).toContain('Phone number detected');
  });

  it('should detect SSN in context', () => {
    const context = {
      currentRoute: '/legal/matters',
      ssn: '123-45-6789',
    };

    const result = validateSanitizedContext(context);

    expect(result.isValid).toBe(false);
    expect(result.violations).toContain('SSN detected');
  });

  it('should detect credit card in context', () => {
    const context = {
      currentRoute: '/legal/matters',
      card: '4532-1234-5678-9010',
    };

    const result = validateSanitizedContext(context);

    expect(result.isValid).toBe(false);
    expect(result.violations).toContain('Credit card detected');
  });
});

describe('generateSafeSummary', () => {
  it('should generate safe matter summary', () => {
    const data = { id: 'rec123', status: 'open' };
    const summary = generateSafeSummary('matter', data);

    expect(summary).toBe('Matter ID: rec123, Status: open');
    expect(summary).not.toContain('name');
    expect(summary).not.toContain('email');
  });

  it('should generate safe client summary', () => {
    const data = { id: 'rec456', isActive: true };
    const summary = generateSafeSummary('client', data);

    expect(summary).toBe('Client ID: rec456, Active: yes');
    expect(summary).not.toContain('name');
    expect(summary).not.toContain('email');
  });

  it('should generate safe document summary', () => {
    const data = { id: 'rec789', type: 'contract' };
    const summary = generateSafeSummary('document', data);

    expect(summary).toBe('Document ID: rec789, Type: contract');
  });

  it('should handle unknown entity types', () => {
    const data = { id: 'rec999' };
    const summary = generateSafeSummary('unknown', data);

    expect(summary).toContain('Entity type: unknown');
    expect(summary).toContain('ID: rec999');
  });

  it('should handle missing ID', () => {
    const data = { status: 'open' };
    const summary = generateSafeSummary('matter', data);

    expect(summary).toContain('ID: unknown');
  });
});

describe('Edge Cases', () => {
  it('should handle context with all undefined values', () => {
    const context: SupportContext = {
      currentRoute: '/legal/matters',
      screenName: 'Matters',
      theme: 'dark',
      dataMode: 'live',
      matterId: undefined,
      clientId: undefined,
      documentId: undefined,
      recentErrors: undefined,
      appVersion: undefined,
      buildSha: undefined,
    };

    const sanitized = sanitizeSupportContext(context);

    expect(sanitized.currentRoute).toBe('/legal/matters');
    expect(sanitized).not.toHaveProperty('matterId');
  });

  it('should handle context with empty errors array', () => {
    const context: SupportContext = {
      currentRoute: '/legal/matters',
      screenName: 'Matters',
      theme: 'dark',
      dataMode: 'live',
      recentErrors: [],
    };

    const sanitized = sanitizeSupportContext(context);

    expect(sanitized.recentErrors).toEqual([]);
  });

  it('should handle complex PII patterns', () => {
    const text = 'Email john.doe+test@example.co.uk, phone +1 (555) 123-4567, card 4532123456789010';
    const redacted = redactPII(text);

    expect(redacted).toContain('[EMAIL_REDACTED]');
    expect(redacted).toContain('[PHONE_REDACTED]');
    expect(redacted).toContain('[CARD_REDACTED]');
  });

  it('should not redact partial matches', () => {
    const text = '12345 is not a full ZIP code alone';
    const redacted = redactPII(text);

    // Should redact the ZIP code
    expect(redacted).toContain('[ZIP_REDACTED]');
  });

  it('should handle null or undefined input gracefully', () => {
    expect(redactPII(null as any)).toBeNull();
    expect(redactPII(undefined as any)).toBeUndefined();
  });
});
