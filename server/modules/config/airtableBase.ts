/**
 * Airtable Base Configuration
 * Central configuration for all Airtable base IDs used across the application
 */

// Command Center Base ID (main operational base)
export const COMMAND_CENTER_BASE_ID = 'appRt8V3tH4g5Z5if';

// Operations Base ID
export const OPS_BASE_ID = 'appjxzP2jcHmtwlZz';

// Lead Engine Base ID
export const LEAD_ENGINE_BASE_ID = 'appb2F3D77tC4DWla';

// Ops Alerts Base ID
export const OPS_ALERTS_BASE_ID = 'appCoAtCZdARb4A4F';

// Export all base IDs as a structured object
export const AIRTABLE_BASE_IDS = {
  COMMAND_CENTER: COMMAND_CENTER_BASE_ID,
  OPS: OPS_BASE_ID,
  LEAD_ENGINE: LEAD_ENGINE_BASE_ID,
  OPS_ALERTS: OPS_ALERTS_BASE_ID,
} as const;
