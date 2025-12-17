/**
 * LegalBot Conflict Checking Service
 * YoBot Command Center - Legal Practice Management
 *
 * Comprehensive conflict of interest checking with fuzzy name matching
 * Uses Levenshtein distance algorithm for similarity detection
 */

import { EventEmitter } from 'events';
import {
  fetchRecords,
  fetchRecord,
  createRecord,
  updateRecord,
  LEGAL_TABLES
} from './legalAirtable';

import {
  LegalClientFields,
  LegalMatterFields,
  LegalConflictCheckFields,
  ServiceResponse,
  AirtableRecord,
  ConflictStatus
} from './types';

// ============================================================================
// TYPES
// ============================================================================

export interface ConflictCheckRequest {
  proposedClientName: string;
  proposedClientEmail?: string;
  proposedClientCompany?: string;
  opposingPartyNames?: string[]; // Opposing parties in the matter
  matterDescription?: string;
  initiatedById: string; // Attorney/staff who ran the check
}

export interface ConflictMatch {
  recordId: string;
  recordType: 'client' | 'opposing_party' | 'matter_party';
  matchedName: string;
  similarity: number; // 0-100
  clientId?: string;
  clientName?: string;
  matterId?: string;
  matterName?: string;
  additionalInfo?: string;
}

export interface ConflictCheckResult {
  hasConflicts: boolean;
  matches: ConflictMatch[];
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  recommendations: string[];
}

export interface ConflictWaiverRequest {
  conflictCheckId: string;
  clientId: string;
  waiverReason: string;
  approvedById: string;
  waiverDocumentId?: string;
}

// ============================================================================
// EVENT EMITTER
// ============================================================================

export const conflictEvents = new EventEmitter();

// Event types:
// - 'conflict:detected' - High-risk conflict found
// - 'conflict:waived' - Conflict waived with client consent
// - 'conflict:cleared' - Conflict status cleared

// ============================================================================
// FUZZY MATCHING - LEVENSHTEIN DISTANCE
// ============================================================================

/**
 * Calculate Levenshtein distance between two strings
 * (minimum number of single-character edits to transform one into the other)
 */
function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;

  // Create a 2D array for dynamic programming
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  // Initialize base cases
  for (let i = 0; i <= m; i++) {
    dp[i][0] = i;
  }
  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
  }

  // Fill the DP table
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]; // No operation needed
      } else {
        dp[i][j] = 1 + Math.min(
          dp[i - 1][j],     // Deletion
          dp[i][j - 1],     // Insertion
          dp[i - 1][j - 1]  // Substitution
        );
      }
    }
  }

  return dp[m][n];
}

/**
 * Calculate similarity percentage between two strings
 * Returns 0-100, where 100 is identical
 */
function calculateSimilarity(str1: string, str2: string): number {
  // Normalize strings
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  // Exact match
  if (s1 === s2) return 100;

  // Substring match (high priority)
  if (s1.includes(s2) || s2.includes(s1)) {
    return 90;
  }

  // Calculate Levenshtein-based similarity
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 100; // Both empty strings

  const distance = levenshteinDistance(s1, s2);
  const similarity = ((1 - distance / maxLen) * 100);

  return Math.round(similarity);
}

/**
 * Normalize name for comparison
 * Removes common prefixes, suffixes, punctuation
 */
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\b(mr\.|mrs\.|ms\.|dr\.|prof\.|inc\.|llc|corp\.|ltd\.)\b/gi, '')
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ============================================================================
// CONFLICT CHECKING
// ============================================================================

/**
 * Run comprehensive conflict check
 * Searches: existing clients, opposing parties in matters, matter parties
 */
export async function runConflictCheck(
  request: ConflictCheckRequest
): Promise<ServiceResponse<{
  conflictCheckId: string;
  result: ConflictCheckResult;
}>> {
  try {
    const matches: ConflictMatch[] = [];

    // SIMILARITY THRESHOLD
    const HIGH_RISK_THRESHOLD = 85; // 85%+ similarity = high risk
    const MEDIUM_RISK_THRESHOLD = 70; // 70%+ similarity = medium risk
    const LOW_RISK_THRESHOLD = 60; // 60%+ similarity = potential conflict

    // Normalize proposed client name
    const normalizedProposedName = normalizeName(request.proposedClientName);

    // ========================================================================
    // STEP 1: Check against existing clients
    // ========================================================================

    const allClients = await fetchRecords<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      {}
    );

    for (const client of allClients.records) {
      const clientName = client.fields['👤 Client Name'];
      const clientCompany = client.fields['🏢 Company'];
      const clientEmail = client.fields['📧 Email'];

      // Check name similarity
      const nameSimilarity = calculateSimilarity(
        normalizedProposedName,
        normalizeName(clientName)
      );

      if (nameSimilarity >= LOW_RISK_THRESHOLD) {
        matches.push({
          recordId: client.id,
          recordType: 'client',
          matchedName: clientName,
          similarity: nameSimilarity,
          clientId: client.id,
          clientName: clientName,
          additionalInfo: `Existing client`
        });
      }

      // Check company name if provided
      if (request.proposedClientCompany && clientCompany) {
        const companySimilarity = calculateSimilarity(
          normalizeName(request.proposedClientCompany),
          normalizeName(clientCompany)
        );

        if (companySimilarity >= LOW_RISK_THRESHOLD) {
          matches.push({
            recordId: client.id,
            recordType: 'client',
            matchedName: clientCompany,
            similarity: companySimilarity,
            clientId: client.id,
            clientName: clientName,
            additionalInfo: `Existing client company match`
          });
        }
      }

      // Check email if provided
      if (request.proposedClientEmail && clientEmail) {
        if (request.proposedClientEmail.toLowerCase() === clientEmail.toLowerCase()) {
          matches.push({
            recordId: client.id,
            recordType: 'client',
            matchedName: clientEmail,
            similarity: 100,
            clientId: client.id,
            clientName: clientName,
            additionalInfo: `Exact email match`
          });
        }
      }
    }

    // ========================================================================
    // STEP 2: Check proposed client against opposing parties
    // (If we previously represented someone AGAINST this proposed client)
    // ========================================================================

    const allMatters = await fetchRecords<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      {}
    );

    for (const matter of allMatters.records) {
      const opposingParties = matter.fields['⚖️ Opposing Party Names']?.split(',') || [];

      for (const opposingParty of opposingParties) {
        const partySimilarity = calculateSimilarity(
          normalizedProposedName,
          normalizeName(opposingParty.trim())
        );

        if (partySimilarity >= LOW_RISK_THRESHOLD) {
          // Get client name for this matter
          const matterClientIds = matter.fields['🔗 Client'] || [];
          let matterClientName = 'Unknown Client';
          if (matterClientIds.length > 0) {
            const matterClient = await fetchRecord<LegalClientFields>(
              LEGAL_TABLES.CLIENTS,
              matterClientIds[0]
            ).catch(() => null);
            if (matterClient) {
              matterClientName = matterClient.fields['👤 Client Name'];
            }
          }

          matches.push({
            recordId: matter.id,
            recordType: 'opposing_party',
            matchedName: opposingParty.trim(),
            similarity: partySimilarity,
            clientId: matterClientIds[0],
            clientName: matterClientName,
            matterId: matter.id,
            matterName: matter.fields['📋 Matter Name'],
            additionalInfo: `Previously represented ${matterClientName} AGAINST this party`
          });
        }
      }
    }

    // ========================================================================
    // STEP 3: Check opposing parties against existing clients
    // (Cross-conflict: Can't represent A against B if we also represent B)
    // ========================================================================

    if (request.opposingPartyNames && request.opposingPartyNames.length > 0) {
      for (const opposingPartyName of request.opposingPartyNames) {
        const normalizedOpposingName = normalizeName(opposingPartyName);

        for (const client of allClients.records) {
          const clientName = client.fields['👤 Client Name'];
          const similarity = calculateSimilarity(
            normalizedOpposingName,
            normalizeName(clientName)
          );

          if (similarity >= LOW_RISK_THRESHOLD) {
            matches.push({
              recordId: client.id,
              recordType: 'client',
              matchedName: clientName,
              similarity: similarity,
              clientId: client.id,
              clientName: clientName,
              additionalInfo: `CROSS-CONFLICT: Opposing party "${opposingPartyName}" matches existing client`
            });
          }
        }
      }
    }

    // ========================================================================
    // STEP 4: Determine risk level
    // ========================================================================

    const highRiskMatches = matches.filter(m => m.similarity >= HIGH_RISK_THRESHOLD);
    const mediumRiskMatches = matches.filter(m => m.similarity >= MEDIUM_RISK_THRESHOLD && m.similarity < HIGH_RISK_THRESHOLD);
    const lowRiskMatches = matches.filter(m => m.similarity >= LOW_RISK_THRESHOLD && m.similarity < MEDIUM_RISK_THRESHOLD);

    let riskLevel: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE' = 'NONE';
    if (highRiskMatches.length > 0) riskLevel = 'HIGH';
    else if (mediumRiskMatches.length > 0) riskLevel = 'MEDIUM';
    else if (lowRiskMatches.length > 0) riskLevel = 'LOW';

    // ========================================================================
    // STEP 5: Generate recommendations
    // ========================================================================

    const recommendations: string[] = [];

    if (riskLevel === 'HIGH') {
      recommendations.push('⚠️ HIGH RISK: Do NOT proceed without thorough conflict review');
      recommendations.push('Obtain conflict waiver from all affected clients');
      recommendations.push('Consult with managing partner or ethics committee');
    } else if (riskLevel === 'MEDIUM') {
      recommendations.push('⚠️ MEDIUM RISK: Manual review recommended');
      recommendations.push('Consider obtaining conflict waiver');
    } else if (riskLevel === 'LOW') {
      recommendations.push('⚠️ LOW RISK: Review flagged matches to rule out conflicts');
    } else {
      recommendations.push('✅ No conflicts detected');
    }

    // Add specific recommendations based on match types
    const crossConflicts = matches.filter(m => m.additionalInfo?.includes('CROSS-CONFLICT'));
    if (crossConflicts.length > 0) {
      recommendations.push(`🚨 CRITICAL: Found ${crossConflicts.length} cross-conflict(s) - cannot represent client against existing client`);
    }

    const opposingPartyMatches = matches.filter(m => m.recordType === 'opposing_party');
    if (opposingPartyMatches.length > 0) {
      recommendations.push(`⚠️ Proposed client was previously an opposing party in ${opposingPartyMatches.length} matter(s)`);
    }

    // ========================================================================
    // STEP 6: Store conflict check in Airtable
    // ========================================================================

    const conflictCheckFields: Partial<LegalConflictCheckFields> = {
      '👤 Proposed Client Name': request.proposedClientName,
      '📧 Proposed Client Email': request.proposedClientEmail,
      '🏢 Proposed Client Company': request.proposedClientCompany,
      '⚖️ Opposing Parties': request.opposingPartyNames?.join(', '),
      '📋 Matter Description': request.matterDescription,
      '📅 Check Date': new Date().toISOString().split('T')[0],
      '👤 Initiated By': [request.initiatedById],
      '📊 Risk Level': riskLevel,
      '🔢 Matches Found': matches.length,
      '✅ Has Conflicts': matches.length > 0,
      '📋 Recommendations': recommendations.join('\n'),
      '📊 Status': matches.length > 0 ? ConflictStatus.PENDING : ConflictStatus.CLEARED,
      '🔍 Match Details': JSON.stringify(matches, null, 2)
    };

    const conflictCheckRecord = await createRecord<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      conflictCheckFields
    );

    // Emit event for high-risk conflicts
    if (riskLevel === 'HIGH') {
      conflictEvents.emit('conflict:detected', {
        conflictCheckId: conflictCheckRecord.id,
        proposedClientName: request.proposedClientName,
        riskLevel,
        matchCount: matches.length
      });
    }

    console.log(`✅ Conflict check completed: ${request.proposedClientName} - Risk: ${riskLevel}, Matches: ${matches.length}`);

    return {
      success: true,
      data: {
        conflictCheckId: conflictCheckRecord.id,
        result: {
          hasConflicts: matches.length > 0,
          matches,
          riskLevel,
          recommendations
        }
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to run conflict check:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// LINK CONFLICT CHECK TO CLIENT
// ============================================================================

/**
 * Link a conflict check to a newly created client
 * Updates the conflict check record with the client ID
 */
export async function linkConflictCheckToClient(
  conflictCheckId: string,
  clientId: string
): Promise<ServiceResponse<AirtableRecord<LegalConflictCheckFields>>> {
  try {
    const fields: Partial<LegalConflictCheckFields> = {
      '🔗 Client': [clientId]
    };

    const record = await updateRecord<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      conflictCheckId,
      fields
    );

    console.log(`✅ Linked conflict check ${conflictCheckId} to client ${clientId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to link conflict check to client:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// CONFLICT WAIVER
// ============================================================================

/**
 * Record a conflict waiver
 * Requires client consent and managing partner approval
 */
export async function recordConflictWaiver(
  request: ConflictWaiverRequest
): Promise<ServiceResponse<AirtableRecord<LegalConflictCheckFields>>> {
  try {
    // Validate conflict check exists
    const conflictCheck = await fetchRecord<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      request.conflictCheckId
    );

    if (conflictCheck.fields['📊 Status'] === ConflictStatus.CLEARED) {
      return {
        success: false,
        error: 'Conflict check already cleared - waiver not needed'
      };
    }

    // Update conflict check with waiver information
    const fields: Partial<LegalConflictCheckFields> = {
      '📊 Status': ConflictStatus.WAIVED,
      '📋 Waiver Reason': request.waiverReason,
      '👤 Approved By': [request.approvedById],
      '📅 Waiver Date': new Date().toISOString().split('T')[0],
      '📄 Waiver Document': request.waiverDocumentId ? [request.waiverDocumentId] : undefined
    };

    const record = await updateRecord<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      request.conflictCheckId,
      fields
    );

    // Update client conflict status
    await updateRecord<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      request.clientId,
      {
        '⚠️ Conflict Status': ConflictStatus.WAIVED
      }
    );

    conflictEvents.emit('conflict:waived', {
      conflictCheckId: request.conflictCheckId,
      clientId: request.clientId,
      approvedById: request.approvedById
    });

    console.log(`✅ Conflict waiver recorded for conflict check ${request.conflictCheckId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to record conflict waiver:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// CLEAR CONFLICT
// ============================================================================

/**
 * Clear a conflict check (false positive or resolved)
 */
export async function clearConflict(
  conflictCheckId: string,
  clearanceReason: string,
  clearedById: string
): Promise<ServiceResponse<AirtableRecord<LegalConflictCheckFields>>> {
  try {
    const fields: Partial<LegalConflictCheckFields> = {
      '📊 Status': ConflictStatus.CLEARED,
      '📋 Clearance Reason': clearanceReason,
      '👤 Cleared By': [clearedById],
      '📅 Clearance Date': new Date().toISOString().split('T')[0]
    };

    const record = await updateRecord<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      conflictCheckId,
      fields
    );

    // Update linked client if exists
    const clientIds = record.fields['🔗 Client'];
    if (clientIds && clientIds.length > 0) {
      await updateRecord<LegalClientFields>(
        LEGAL_TABLES.CLIENTS,
        clientIds[0],
        {
          '⚠️ Conflict Status': ConflictStatus.CLEARED
        }
      );
    }

    conflictEvents.emit('conflict:cleared', {
      conflictCheckId,
      clearedById
    });

    console.log(`✅ Conflict cleared for conflict check ${conflictCheckId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to clear conflict:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// CONFLICT HISTORY
// ============================================================================

/**
 * Get conflict check history for a client
 */
export async function getClientConflictHistory(
  clientId: string
): Promise<ServiceResponse<AirtableRecord<LegalConflictCheckFields>[]>> {
  try {
    const result = await fetchRecords<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`,
        sort: [{ field: '📅 Check Date', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get conflict history for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get all pending conflict reviews (require manual review)
 */
export async function getPendingConflictReviews(): Promise<ServiceResponse<AirtableRecord<LegalConflictCheckFields>[]>> {
  try {
    const result = await fetchRecords<LegalConflictCheckFields>(
      LEGAL_TABLES.CONFLICT_CHECKS,
      {
        filterByFormula: `{📊 Status} = '${ConflictStatus.PENDING}'`,
        sort: [
          { field: '📊 Risk Level', direction: 'desc' },
          { field: '📅 Check Date', direction: 'asc' }
        ]
      }
    );

    if (result.records.length > 0) {
      console.warn(`⚠️ Found ${result.records.length} pending conflict reviews requiring attention`);
    }

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error('❌ Failed to get pending conflict reviews:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
