/**
 * LegalBot AI Document Analysis Service
 * YoBot Command Center - Legal Practice Management
 *
 * AI-powered document analysis using OpenAI GPT-4o
 * Extracts key information, clauses, risks, and generates summaries
 */

import OpenAI from 'openai';
import {
  fetchRecord,
  updateRecord,
  LEGAL_TABLES
} from './legalAirtable';

import {
  LegalDocumentFields,
  ServiceResponse,
  AirtableRecord
} from './types';

// ============================================================================
// OPENAI CONFIGURATION
// ============================================================================

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || ''
});

const MODEL = 'gpt-4o';
const MAX_TOKENS = 4000;

// ============================================================================
// TYPES
// ============================================================================

export interface DocumentAnalysis {
  documentId: string;
  documentType: string;
  summary: string;
  keyPoints: string[];
  parties: {
    role: string;
    name: string;
  }[];
  dates: {
    type: string;
    date: string;
  }[];
  financialTerms: {
    type: string;
    amount: string;
  }[];
  risks: {
    severity: 'HIGH' | 'MEDIUM' | 'LOW';
    description: string;
  }[];
  recommendations: string[];
  confidence: number; // 0-100
}

export interface ContractClause {
  type: string;
  text: string;
  location: string; // e.g., "Section 3.2"
  risk: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  interpretation: string;
}

export interface DocumentComparison {
  document1Id: string;
  document2Id: string;
  similarityScore: number; // 0-100
  keyDifferences: string[];
  addedClauses: string[];
  removedClauses: string[];
  modifiedClauses: string[];
  recommendation: string;
}

// ============================================================================
// DOCUMENT ANALYSIS
// ============================================================================

/**
 * Analyze a legal document using AI
 * Extracts parties, dates, financial terms, risks, and generates summary
 */
export async function analyzeDocument(
  documentId: string,
  documentContent: string
): Promise<ServiceResponse<DocumentAnalysis>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured. Set OPENAI_API_KEY environment variable.'
      };
    }

    // Get document metadata
    const document = await fetchRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId
    );

    const documentType = document.fields['📁 Document Type'] || 'Unknown';
    const documentName = document.fields['📋 Document Name'];

    // Build AI prompt
    const systemPrompt = `You are an expert legal document analyzer. Analyze the provided legal document and extract key information in a structured format. Focus on:
1. Document summary (2-3 sentences)
2. Key points and provisions
3. Parties involved (with roles)
4. Important dates (deadlines, effective dates, expiration dates)
5. Financial terms (amounts, payment terms, penalties)
6. Legal risks (categorized by severity: HIGH, MEDIUM, LOW)
7. Recommendations for the attorney

Return your analysis as valid JSON with this exact structure:
{
  "summary": "Brief 2-3 sentence summary",
  "keyPoints": ["point1", "point2", ...],
  "parties": [{"role": "Party Type", "name": "Party Name"}, ...],
  "dates": [{"type": "Date Type", "date": "YYYY-MM-DD"}, ...],
  "financialTerms": [{"type": "Term Type", "amount": "Amount"}, ...],
  "risks": [{"severity": "HIGH|MEDIUM|LOW", "description": "Risk description"}, ...],
  "recommendations": ["recommendation1", "recommendation2", ...],
  "confidence": 85
}`;

    const userPrompt = `Analyze this ${documentType} document titled "${documentName}":

${documentContent.substring(0, 50000)}

Provide a comprehensive legal analysis in JSON format.`;

    // Call OpenAI API
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: MAX_TOKENS,
      temperature: 0.3,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        success: false,
        error: 'No response from AI model'
      };
    }

    // Parse AI response
    const aiAnalysis = JSON.parse(content);

    const analysis: DocumentAnalysis = {
      documentId,
      documentType,
      summary: aiAnalysis.summary || '',
      keyPoints: aiAnalysis.keyPoints || [],
      parties: aiAnalysis.parties || [],
      dates: aiAnalysis.dates || [],
      financialTerms: aiAnalysis.financialTerms || [],
      risks: aiAnalysis.risks || [],
      recommendations: aiAnalysis.recommendations || [],
      confidence: aiAnalysis.confidence || 70
    };

    // Store analysis in document record
    await updateRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId,
      {
        '📝 AI Summary': analysis.summary,
        '⚠️ AI Risks': analysis.risks.map(r => `[${r.severity}] ${r.description}`).join('\n'),
        '📊 AI Confidence': analysis.confidence
      }
    );

    console.log(`✅ AI document analysis completed: ${documentName} (Confidence: ${analysis.confidence}%)`);

    return {
      success: true,
      data: analysis
    };
  } catch (error: any) {
    console.error('❌ Failed to analyze document:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// CONTRACT CLAUSE EXTRACTION
// ============================================================================

/**
 * Extract and analyze specific clauses from a contract
 * Identifies: indemnification, liability, termination, confidentiality, etc.
 */
export async function extractContractClauses(
  documentId: string,
  documentContent: string
): Promise<ServiceResponse<ContractClause[]>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured'
      };
    }

    const systemPrompt = `You are a legal contract analyst. Extract and analyze ALL significant clauses from the contract, including:
- Indemnification clauses
- Limitation of liability
- Termination provisions
- Confidentiality/NDA provisions
- Payment terms
- Warranty clauses
- Dispute resolution/arbitration
- Force majeure
- Assignment clauses
- Governing law

For each clause, provide:
1. Type (e.g., "Indemnification")
2. Full text excerpt (relevant portion)
3. Location (section number)
4. Risk assessment (HIGH, MEDIUM, LOW, NONE)
5. Legal interpretation

Return valid JSON array:
[
  {
    "type": "Clause Type",
    "text": "Full clause text",
    "location": "Section X.Y",
    "risk": "HIGH|MEDIUM|LOW|NONE",
    "interpretation": "What this means for the client"
  },
  ...
]`;

    const userPrompt = `Extract and analyze all significant clauses from this contract:

${documentContent.substring(0, 50000)}

Provide structured clause analysis in JSON format.`;

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: MAX_TOKENS,
      temperature: 0.3,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        success: false,
        error: 'No response from AI model'
      };
    }

    // Parse response - handle both array and object with clauses property
    let clauses: ContractClause[] = [];
    try {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        clauses = parsed;
      } else if (parsed.clauses && Array.isArray(parsed.clauses)) {
        clauses = parsed.clauses;
      } else {
        return {
          success: false,
          error: 'Unexpected AI response format'
        };
      }
    } catch (parseError) {
      return {
        success: false,
        error: 'Failed to parse AI response'
      };
    }

    console.log(`✅ Extracted ${clauses.length} contract clauses from document ${documentId}`);

    return {
      success: true,
      data: clauses
    };
  } catch (error: any) {
    console.error('❌ Failed to extract contract clauses:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// DOCUMENT COMPARISON
// ============================================================================

/**
 * Compare two versions of a document or two different documents
 * Identifies changes, additions, deletions
 */
export async function compareDocuments(
  document1Id: string,
  document1Content: string,
  document2Id: string,
  document2Content: string
): Promise<ServiceResponse<DocumentComparison>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured'
      };
    }

    const systemPrompt = `You are a legal document comparison expert. Compare two versions of a document and identify:
1. Overall similarity score (0-100)
2. Key differences between the documents
3. Clauses/provisions added in Document 2
4. Clauses/provisions removed from Document 1
5. Clauses/provisions that were modified
6. Legal recommendation on whether the changes are favorable or concerning

Return valid JSON:
{
  "similarityScore": 85,
  "keyDifferences": ["difference1", "difference2", ...],
  "addedClauses": ["new clause1", "new clause2", ...],
  "removedClauses": ["removed clause1", ...],
  "modifiedClauses": ["modified clause1", ...],
  "recommendation": "Overall assessment and recommendation"
}`;

    const userPrompt = `Compare these two documents:

DOCUMENT 1:
${document1Content.substring(0, 25000)}

DOCUMENT 2:
${document2Content.substring(0, 25000)}

Provide a detailed comparison in JSON format.`;

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: MAX_TOKENS,
      temperature: 0.3,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return {
        success: false,
        error: 'No response from AI model'
      };
    }

    const aiComparison = JSON.parse(content);

    const comparison: DocumentComparison = {
      document1Id,
      document2Id,
      similarityScore: aiComparison.similarityScore || 0,
      keyDifferences: aiComparison.keyDifferences || [],
      addedClauses: aiComparison.addedClauses || [],
      removedClauses: aiComparison.removedClauses || [],
      modifiedClauses: aiComparison.modifiedClauses || [],
      recommendation: aiComparison.recommendation || ''
    };

    console.log(`✅ Document comparison completed: ${comparison.similarityScore}% similar`);

    return {
      success: true,
      data: comparison
    };
  } catch (error: any) {
    console.error('❌ Failed to compare documents:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// CLIENT-FRIENDLY SUMMARY
// ============================================================================

/**
 * Generate a client-friendly plain English summary of a legal document
 * Removes legalese and explains in simple terms
 */
export async function generateClientSummary(
  documentId: string,
  documentContent: string
): Promise<ServiceResponse<string>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured'
      };
    }

    const document = await fetchRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId
    );

    const documentType = document.fields['📁 Document Type'] || 'document';

    const systemPrompt = `You are a legal expert who excels at explaining complex legal documents in plain English. Your goal is to help non-lawyers understand what a legal document means for them.

Generate a client-friendly summary that:
1. Explains the PURPOSE of the document
2. Identifies WHO is involved (parties)
3. Explains WHAT each party is agreeing to do
4. Highlights important DEADLINES and DATES
5. Explains FINANCIAL obligations (payments, costs, penalties)
6. Points out RISKS and what could go wrong
7. Explains what happens if someone wants to END the agreement
8. Uses SIMPLE language (avoid legal jargon)
9. Uses analogies or examples when helpful
10. Highlights ACTION ITEMS for the client

Format as readable paragraphs, NOT bullet points. Make it conversational and easy to understand.`;

    const userPrompt = `Generate a plain English summary of this ${documentType} that a non-lawyer can understand:

${documentContent.substring(0, 50000)}`;

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 2000,
      temperature: 0.5
    });

    const summary = response.choices[0]?.message?.content || '';

    if (!summary) {
      return {
        success: false,
        error: 'No response from AI model'
      };
    }

    // Store client summary in document
    await updateRecord<LegalDocumentFields>(
      LEGAL_TABLES.DOCUMENTS,
      documentId,
      {
        '📝 Client Summary': summary
      }
    );

    console.log(`✅ Generated client-friendly summary for document ${documentId}`);

    return {
      success: true,
      data: summary
    };
  } catch (error: any) {
    console.error('❌ Failed to generate client summary:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// BATCH ANALYSIS
// ============================================================================

/**
 * Analyze multiple documents in batch
 * Useful for matter intake or due diligence
 */
export async function batchAnalyzeDocuments(
  documentIds: string[],
  documentContents: { [documentId: string]: string }
): Promise<ServiceResponse<{
  analyses: DocumentAnalysis[];
  summary: string;
}>> {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return {
        success: false,
        error: 'OpenAI API key not configured'
      };
    }

    const analyses: DocumentAnalysis[] = [];

    // Analyze each document
    for (const documentId of documentIds) {
      const content = documentContents[documentId];
      if (!content) {
        console.warn(`⚠️ No content provided for document ${documentId}, skipping`);
        continue;
      }

      const result = await analyzeDocument(documentId, content);
      if (result.success && result.data) {
        analyses.push(result.data);
      } else {
        console.warn(`⚠️ Failed to analyze document ${documentId}: ${result.error}`);
      }
    }

    // Generate overall summary
    const systemPrompt = `You are a legal analyst. You've analyzed ${analyses.length} documents. Provide an executive summary that:
1. Identifies common themes or issues across documents
2. Highlights the most critical risks
3. Provides overall recommendations
4. Flags any inconsistencies between documents

Keep it concise (3-5 paragraphs).`;

    const userPrompt = `Here are summaries of ${analyses.length} documents I analyzed:

${analyses.map((a, i) => `Document ${i + 1} (${a.documentType}): ${a.summary}`).join('\n\n')}

Provide an executive summary of these documents.`;

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 1500,
      temperature: 0.4
    });

    const summary = response.choices[0]?.message?.content || 'Batch analysis completed.';

    console.log(`✅ Batch analyzed ${analyses.length} documents`);

    return {
      success: true,
      data: {
        analyses,
        summary
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to batch analyze documents:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
