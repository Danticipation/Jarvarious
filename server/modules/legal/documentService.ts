/**
 * LegalBot Document Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles document storage, versioning, and AI analysis
 */

import {
  fetchRecords,
  fetchRecord,
  createRecord,
  updateRecord,
  deleteRecord,
  LEGAL_TABLES
} from './legalAirtable';

import {
  LegalDocumentFields,
  ServiceResponse,
  AirtableRecord,
  DocumentType
} from './types';

// ============================================================================
// TYPES
// ============================================================================

export interface CreateDocumentRequest {
  matterId: string;
  name: string;
  documentType?: DocumentType;
  privileged?: boolean;
  tags?: string[];
  uploadedById?: string;
  notes?: string;
}

export interface UpdateDocumentRequest {
  name?: string;
  documentType?: DocumentType;
  privileged?: boolean;
  tags?: string[];
  notes?: string;
}

// ============================================================================
// CREATE
// ============================================================================

/**
 * Create a new document record
 */
export async function createDocument(
  request: CreateDocumentRequest
): Promise<ServiceResponse<AirtableRecord<LegalDocumentFields>>> {
  try {
    // Validate matter exists
    const matterExists = await fetchRecord(
      LEGAL_TABLES.MATTERS,
      request.matterId
    ).catch(() => null);

    if (!matterExists) {
      return {
        success: false,
        error: `Matter ${request.matterId} not found`
      };
    }

    // Build fields object with emoji prefixes
    const fields: Partial<LegalDocumentFields> = {
      '📋 Document Name': request.name,
      '🔗 Matter': [request.matterId],
      '📁 Document Type': request.documentType || DocumentType.OTHER,
      '📊 Version': 1,
      '🔒 Privileged': request.privileged || false,
      '🏷️ Tags': request.tags,
      '👤 Uploaded By': request.uploadedById ? [request.uploadedById] : undefined,
      '📅 Upload Date': new Date().toISOString().split('T')[0]
    };

    const record = await createRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      fields
    );

    console.log(`✅ Created legal document: ${request.name} (${record.id})`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create legal document:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// READ
// ============================================================================

/**
 * Get document by ID
 */
export async function getDocumentById(
  documentId: string
): Promise<ServiceResponse<AirtableRecord<LegalDocumentFields>>> {
  try {
    const record = await fetchRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get document ${documentId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get documents by matter
 */
export async function getDocumentsByMatter(
  matterId: string
): Promise<ServiceResponse<AirtableRecord<LegalDocumentFields>[]>> {
  try {
    const result = await fetchRecords<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      {
        filterByFormula: `FIND("${matterId}", ARRAYJOIN({🔗 Matter}))`,
        sort: [{ field: '📅 Upload Date', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get documents for matter ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// UPDATE
// ============================================================================

/**
 * Update a document
 */
export async function updateDocument(
  documentId: string,
  request: UpdateDocumentRequest
): Promise<ServiceResponse<AirtableRecord<LegalDocumentFields>>> {
  try {
    // Get current document
    const current = await fetchRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId
    );

    // Build fields object with only provided values
    const fields: Partial<LegalDocumentFields> = {};

    if (request.name !== undefined) {
      fields['📋 Document Name'] = request.name;
      // Increment version if name changed (indicates file update)
      if (request.name !== current.fields['📋 Document Name']) {
        fields['📊 Version'] = (current.fields['📊 Version'] || 1) + 1;
      }
    }

    if (request.documentType !== undefined) fields['📁 Document Type'] = request.documentType;
    if (request.privileged !== undefined) fields['🔒 Privileged'] = request.privileged;
    if (request.tags !== undefined) fields['🏷️ Tags'] = request.tags;

    const record = await updateRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId,
      fields
    );

    console.log(`✅ Updated legal document: ${documentId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update document ${documentId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// DELETE
// ============================================================================

/**
 * Delete a document
 */
export async function deleteDocument(
  documentId: string
): Promise<ServiceResponse<{ deleted: boolean }>> {
  try {
    const result = await deleteRecord(LEGAL_TABLES.DOCUMENTS, documentId);

    console.log(`✅ Deleted legal document: ${documentId}`);

    return {
      success: true,
      data: { deleted: result.deleted }
    };
  } catch (error: any) {
    console.error(`❌ Failed to delete document ${documentId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// VERSION HISTORY
// ============================================================================

/**
 * Get version history for a document
 * NOTE: Currently returns all documents with same name in the matter
 * For full versioning, implement a separate versions table
 */
export async function getDocumentVersionHistory(
  documentId: string
): Promise<ServiceResponse<AirtableRecord<LegalDocumentFields>[]>> {
  try {
    const current = await fetchRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId
    );

    const documentName = current.fields['📋 Document Name'];
    const matterId = current.fields['🔗 Matter']?.[0];

    if (!matterId) {
      return {
        success: true,
        data: [current]
      };
    }

    // Find all documents with the same name in the same matter
    const result = await fetchRecords<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      {
        filterByFormula: `AND(FIND("${matterId}", ARRAYJOIN({🔗 Matter})), {📋 Document Name} = '${documentName}')`,
        sort: [{ field: '📊 Version', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get version history for document ${documentId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// AI ANALYSIS
// ============================================================================

/**
 * Generate AI summary for a document
 * NOTE: This is a placeholder for OpenAI integration
 * Implement in future phase with actual document parsing and AI analysis
 */
export async function generateAISummary(
  documentId: string
): Promise<ServiceResponse<{ summary: string; keyPoints: string[] }>> {
  try {
    // TODO: Implement OpenAI integration
    // 1. Fetch document attachment URL from Airtable
    // 2. Download and parse document (PDF, DOCX, etc.)
    // 3. Send to OpenAI for analysis
    // 4. Update '🤖 AI Summary' field in Airtable
    // 5. Return summary and key points

    // For now, return a placeholder
    const summary = 'AI document analysis not yet implemented. Requires OpenAI API integration.';
    const keyPoints = [
      'Document parsing required',
      'OpenAI GPT-4 integration needed',
      'Update OPENAI_API_KEY in .env'
    ];

    // Update the document with placeholder summary
    await updateRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId,
      { '🤖 AI Summary': summary }
    );

    console.log(`⚠️ AI summary placeholder saved for document ${documentId}`);

    return {
      success: true,
      data: { summary, keyPoints }
    };
  } catch (error: any) {
    console.error(`❌ Failed to generate AI summary for document ${documentId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
