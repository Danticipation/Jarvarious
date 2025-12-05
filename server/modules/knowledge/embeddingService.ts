import Airtable from 'airtable';
import knowledgeService, { type KnowledgeDocument, type KnowledgeSearchResult } from './knowledgeService.js';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';
const openaiApiKey = process.env.OPENAI_API_KEY || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface Embedding {
  embeddingId?: string;
  documentId: string;
  vector: number[];
  model: string;
  textChunk: string;
  chunkIndex: number;
  metadata?: Record<string, any>;
  createdAt?: string;
}

export interface SemanticSearchOptions {
  query: string;
  limit?: number;
  threshold?: number;
  category?: string;
  documentType?: string;
  includeContent?: boolean;
}

// ============================================================================
// EMBEDDING SERVICE
// ============================================================================

class EmbeddingService {
  private embeddingsCache: Map<string, { data: Embedding[]; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 10 * 60 * 1000; // 10 minutes
  private readonly CHUNK_SIZE = 500; // characters per chunk
  private readonly CHUNK_OVERLAP = 50; // overlap between chunks

  /**
   * Generate embedding for text using OpenAI
   */
  async generateEmbedding(text: string, model: string = 'text-embedding-ada-002'): Promise<number[] | null> {
    if (!openaiApiKey) {
      console.warn('OpenAI API key not configured, skipping embedding generation');
      return null;
    }

    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiApiKey}`
        },
        body: JSON.stringify({
          input: text,
          model
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.data[0].embedding;

    } catch (error) {
      console.error('Error generating embedding:', error);
      return null;
    }
  }

  /**
   * Chunk document text for embedding
   */
  private chunkText(text: string): string[] {
    const chunks: string[] = [];
    let startIndex = 0;

    while (startIndex < text.length) {
      const endIndex = Math.min(startIndex + this.CHUNK_SIZE, text.length);
      const chunk = text.substring(startIndex, endIndex);
      chunks.push(chunk);

      // Move start index with overlap
      startIndex = endIndex - this.CHUNK_OVERLAP;
      if (startIndex >= text.length - this.CHUNK_OVERLAP) {
        break;
      }
    }

    return chunks;
  }

  /**
   * Create embeddings for a document
   */
  async createDocumentEmbeddings(documentId: string): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const document = await knowledgeService.getDocument(documentId);
      if (!document) {
        return { success: false, error: 'Document not found' };
      }

      // Combine title and content for embedding
      const fullText = `${document.title}\n\n${document.content}`;
      const chunks = this.chunkText(fullText);

      let createdCount = 0;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const vector = await this.generateEmbedding(chunk);

        if (!vector) {
          console.warn(`Failed to generate embedding for chunk ${i} of document ${documentId}`);
          continue;
        }

        await base('Knowledge_Embeddings').create([
          {
            fields: {
              document_id: documentId,
              vector: JSON.stringify(vector),
              model: 'text-embedding-ada-002',
              text_chunk: chunk,
              chunk_index: i,
              metadata: JSON.stringify({
                documentType: document.documentType,
                category: document.category,
                tags: document.tags
              }),
              created_at: new Date().toISOString()
            }
          }
        ]);

        createdCount++;

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      console.log(`Created ${createdCount} embeddings for document ${documentId}`);
      return { success: true, count: createdCount };

    } catch (error) {
      console.error('Error creating document embeddings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create embeddings'
      };
    }
  }

  /**
   * Get embeddings for a document
   */
  async getDocumentEmbeddings(documentId: string): Promise<Embedding[]> {
    const cached = this.embeddingsCache.get(documentId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const records = await base('Knowledge_Embeddings')
        .select({
          filterByFormula: `{document_id} = '${documentId}'`,
          sort: [{ field: 'chunk_index', direction: 'asc' }]
        })
        .all();

      const embeddings = records.map(record => ({
        embeddingId: record.id,
        documentId: record.get('document_id') as string,
        vector: JSON.parse(record.get('vector') as string),
        model: record.get('model') as string,
        textChunk: record.get('text_chunk') as string,
        chunkIndex: record.get('chunk_index') as number,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string
      }));

      this.embeddingsCache.set(documentId, { data: embeddings, timestamp: Date.now() });
      return embeddings;

    } catch (error) {
      console.error('Error fetching document embeddings:', error);
      return [];
    }
  }

  /**
   * Delete embeddings for a document
   */
  async deleteDocumentEmbeddings(documentId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const embeddings = await this.getDocumentEmbeddings(documentId);
      const embeddingIds = embeddings.map(e => e.embeddingId!);

      if (embeddingIds.length === 0) {
        return { success: true };
      }

      // Delete in batches of 10 (Airtable limit)
      for (let i = 0; i < embeddingIds.length; i += 10) {
        const batch = embeddingIds.slice(i, i + 10);
        await base('Knowledge_Embeddings').destroy(batch);
      }

      this.embeddingsCache.delete(documentId);

      console.log(`Deleted ${embeddingIds.length} embeddings for document ${documentId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting document embeddings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete embeddings'
      };
    }
  }

  /**
   * Semantic search using embeddings
   */
  async semanticSearch(options: SemanticSearchOptions): Promise<KnowledgeSearchResult[]> {
    try {
      // Generate embedding for query
      const queryVector = await this.generateEmbedding(options.query);
      if (!queryVector) {
        console.warn('Failed to generate query embedding, falling back to keyword search');
        return await knowledgeService.searchDocuments({
          query: options.query,
          limit: options.limit || 10,
          category: options.category,
          documentType: options.documentType,
          includeContent: options.includeContent
        });
      }

      // Get all embeddings (in production, this would use a vector database)
      const allEmbeddings = await this.getAllEmbeddings(options.category, options.documentType);

      // Calculate similarity scores
      const similarities: Array<{ documentId: string; textChunk: string; score: number; metadata: any }> = [];

      for (const embedding of allEmbeddings) {
        const similarity = this.cosineSimilarity(queryVector, embedding.vector);

        if (similarity >= (options.threshold || 0.7)) {
          similarities.push({
            documentId: embedding.documentId,
            textChunk: embedding.textChunk,
            score: similarity,
            metadata: embedding.metadata
          });
        }
      }

      // Sort by similarity score
      similarities.sort((a, b) => b.score - a.score);

      // Group by document and get top results
      const documentScores = new Map<string, { score: number; chunks: string[] }>();

      for (const sim of similarities) {
        const existing = documentScores.get(sim.documentId);
        if (existing) {
          existing.score = Math.max(existing.score, sim.score);
          existing.chunks.push(sim.textChunk);
        } else {
          documentScores.set(sim.documentId, {
            score: sim.score,
            chunks: [sim.textChunk]
          });
        }
      }

      // Get full documents and format results
      const results: KnowledgeSearchResult[] = [];
      const sortedDocs = Array.from(documentScores.entries())
        .sort((a, b) => b[1].score - a[1].score)
        .slice(0, options.limit || 10);

      for (const [documentId, { score, chunks }] of sortedDocs) {
        const document = await knowledgeService.getDocument(documentId);
        if (document) {
          results.push({
            documentId: document.documentId!,
            title: document.title,
            content: options.includeContent !== false ? document.content : '',
            category: document.category,
            tags: document.tags,
            documentType: document.documentType,
            score: Math.round(score * 100),
            highlights: chunks.slice(0, 3),
            metadata: document.metadata
          });
        }
      }

      return results;

    } catch (error) {
      console.error('Error performing semantic search:', error);
      // Fallback to keyword search
      return await knowledgeService.searchDocuments({
        query: options.query,
        limit: options.limit || 10,
        category: options.category,
        documentType: options.documentType,
        includeContent: options.includeContent
      });
    }
  }

  /**
   * Get similar documents based on a document
   */
  async findSimilarDocuments(documentId: string, limit: number = 5): Promise<KnowledgeSearchResult[]> {
    try {
      const document = await knowledgeService.getDocument(documentId);
      if (!document) {
        return [];
      }

      // Use document content as query
      const query = `${document.title} ${document.content}`.substring(0, 500);

      const results = await this.semanticSearch({
        query,
        limit: limit + 1, // +1 to account for the source document
        threshold: 0.6
      });

      // Filter out the source document
      return results.filter(r => r.documentId !== documentId).slice(0, limit);

    } catch (error) {
      console.error('Error finding similar documents:', error);
      return [];
    }
  }

  /**
   * Rebuild embeddings for all documents
   */
  async rebuildAllEmbeddings(): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const documents = await knowledgeService.listDocuments({ status: 'published', limit: 1000 });

      let totalCreated = 0;

      for (const document of documents) {
        if (!document.documentId) continue;

        // Delete existing embeddings
        await this.deleteDocumentEmbeddings(document.documentId);

        // Create new embeddings
        const result = await this.createDocumentEmbeddings(document.documentId);
        if (result.success && result.count) {
          totalCreated += result.count;
        }

        // Delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log(`Rebuilt ${totalCreated} embeddings for ${documents.length} documents`);
      return { success: true, count: totalCreated };

    } catch (error) {
      console.error('Error rebuilding embeddings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to rebuild embeddings'
      };
    }
  }

  /**
   * Clear embeddings cache
   */
  clearCache(): void {
    this.embeddingsCache.clear();
    console.log('Embeddings cache cleared');
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Get all embeddings with optional filters
   */
  private async getAllEmbeddings(category?: string, documentType?: string): Promise<Embedding[]> {
    try {
      let filterFormula = '';

      if (category || documentType) {
        const conditions: string[] = [];

        if (category) {
          conditions.push(`FIND('${category}', {metadata})`);
        }

        if (documentType) {
          conditions.push(`FIND('${documentType}', {metadata})`);
        }

        if (conditions.length > 0) {
          filterFormula = conditions.length === 1 ? conditions[0] : `AND(${conditions.join(', ')})`;
        }
      }

      const records = await base('Knowledge_Embeddings')
        .select({
          maxRecords: 1000,
          filterByFormula: filterFormula || undefined
        })
        .all();

      return records.map(record => ({
        embeddingId: record.id,
        documentId: record.get('document_id') as string,
        vector: JSON.parse(record.get('vector') as string),
        model: record.get('model') as string,
        textChunk: record.get('text_chunk') as string,
        chunkIndex: record.get('chunk_index') as number,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string
      }));

    } catch (error) {
      console.error('Error fetching all embeddings:', error);
      return [];
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      magnitudeA += vecA[i] * vecA[i];
      magnitudeB += vecB[i] * vecB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }
}

export default new EmbeddingService();
