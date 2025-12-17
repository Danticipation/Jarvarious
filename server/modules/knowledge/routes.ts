import { Router, Request, Response } from 'express';
import knowledgeService from './knowledgeService.js';
import embeddingService from './embeddingService.js';

const router = Router();

// ============================================================================
// KNOWLEDGE DOCUMENT ENDPOINTS
// ============================================================================

/**
 * POST /api/knowledge/documents
 * Create a new knowledge document
 */
router.post('/documents', async (req: Request, res: Response) => {
  try {
    const document = req.body;

    if (!document.title || !document.content || !document.documentType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, content, documentType'
      });
    }

    const result = await knowledgeService.createDocument(document);

    if (result.success) {
      // Create embeddings if document is published
      if (document.status === 'published' && result.documentId) {
        // Fire and forget - don't wait for embeddings
        embeddingService.createDocumentEmbeddings(result.documentId).catch(err =>
          console.error('Error creating embeddings:', err)
        );
      }

      res.status(201).json({
        success: true,
        documentId: result.documentId,
        message: 'Knowledge document created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create document'
    });
  }
});

/**
 * GET /api/knowledge/documents/:documentId
 * Get knowledge document by ID
 */
router.get('/documents/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const document = await knowledgeService.getDocument(documentId);

    if (document) {
      res.json({
        success: true,
        document
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch document'
    });
  }
});

/**
 * GET /api/knowledge/documents
 * List knowledge documents with optional filters
 */
router.get('/documents', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.category) {
      filters.category = req.query.category as string;
    }
    if (req.query.documentType) {
      filters.documentType = req.query.documentType as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.tags) {
      filters.tags = (req.query.tags as string).split(',');
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const documents = await knowledgeService.listDocuments(filters);

    res.json({
      success: true,
      count: documents.length,
      documents
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list documents'
    });
  }
});

/**
 * PATCH /api/knowledge/documents/:documentId
 * Update knowledge document
 */
router.patch('/documents/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const updates = req.body;

    const result = await knowledgeService.updateDocument(documentId, updates);

    if (result.success) {
      // Regenerate embeddings if content or status changed
      if ((updates.content || updates.status === 'published') && documentId) {
        // Fire and forget
        embeddingService.deleteDocumentEmbeddings(documentId)
          .then(() => embeddingService.createDocumentEmbeddings(documentId))
          .catch(err => console.error('Error updating embeddings:', err));
      }

      res.json({
        success: true,
        message: 'Document updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update document'
    });
  }
});

/**
 * DELETE /api/knowledge/documents/:documentId
 * Delete knowledge document
 */
router.delete('/documents/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    // Delete embeddings first
    await embeddingService.deleteDocumentEmbeddings(documentId);

    // Delete document
    const result = await knowledgeService.deleteDocument(documentId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Document deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete document'
    });
  }
});

/**
 * POST /api/knowledge/documents/bulk
 * Bulk create knowledge documents
 */
router.post('/documents/bulk', async (req: Request, res: Response) => {
  try {
    const { documents } = req.body;

    if (!Array.isArray(documents) || documents.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'documents must be a non-empty array'
      });
    }

    const result = await knowledgeService.bulkCreateDocuments(documents);

    if (result.success) {
      res.status(201).json({
        success: true,
        count: result.count,
        message: 'Documents created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to bulk create documents'
    });
  }
});

// ============================================================================
// SEARCH ENDPOINTS
// ============================================================================

/**
 * POST /api/knowledge/search
 * Search knowledge documents (keyword or semantic)
 */
router.post('/search', async (req: Request, res: Response) => {
  try {
    const { query, useSemanticSearch, ...options } = req.body;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'query is required'
      });
    }

    let results;

    if (useSemanticSearch) {
      results = await embeddingService.semanticSearch({ query, ...options });
    } else {
      results = await knowledgeService.searchDocuments({ query, ...options });
    }

    res.json({
      success: true,
      query,
      count: results.length,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to search documents'
    });
  }
});

/**
 * GET /api/knowledge/search
 * Search knowledge documents with query parameters
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'query parameter (q) is required'
      });
    }

    const options: any = { query };

    if (req.query.category) {
      options.category = req.query.category as string;
    }
    if (req.query.documentType) {
      options.documentType = req.query.documentType as string;
    }
    if (req.query.status) {
      options.status = req.query.status as string;
    }
    if (req.query.limit) {
      options.limit = parseInt(req.query.limit as string);
    }
    if (req.query.includeContent !== undefined) {
      options.includeContent = req.query.includeContent === 'true';
    }

    const results = await knowledgeService.searchDocuments(options);

    res.json({
      success: true,
      query,
      count: results.length,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to search documents'
    });
  }
});

/**
 * GET /api/knowledge/documents/:documentId/similar
 * Find similar documents
 */
router.get('/documents/:documentId/similar', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 5;

    const results = await embeddingService.findSimilarDocuments(documentId, limit);

    res.json({
      success: true,
      documentId,
      count: results.length,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to find similar documents'
    });
  }
});

// ============================================================================
// EMBEDDING ENDPOINTS
// ============================================================================

/**
 * POST /api/knowledge/embeddings/:documentId
 * Create embeddings for a document
 */
router.post('/embeddings/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    const result = await embeddingService.createDocumentEmbeddings(documentId);

    if (result.success) {
      res.status(201).json({
        success: true,
        count: result.count,
        message: 'Embeddings created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create embeddings'
    });
  }
});

/**
 * GET /api/knowledge/embeddings/:documentId
 * Get embeddings for a document
 */
router.get('/embeddings/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    const embeddings = await embeddingService.getDocumentEmbeddings(documentId);

    res.json({
      success: true,
      count: embeddings.length,
      embeddings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch embeddings'
    });
  }
});

/**
 * DELETE /api/knowledge/embeddings/:documentId
 * Delete embeddings for a document
 */
router.delete('/embeddings/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    const result = await embeddingService.deleteDocumentEmbeddings(documentId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Embeddings deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete embeddings'
    });
  }
});

/**
 * POST /api/knowledge/embeddings/rebuild
 * Rebuild all embeddings
 */
router.post('/embeddings/rebuild', async (req: Request, res: Response) => {
  try {
    const result = await embeddingService.rebuildAllEmbeddings();

    if (result.success) {
      res.json({
        success: true,
        count: result.count,
        message: 'All embeddings rebuilt successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to rebuild embeddings'
    });
  }
});

// ============================================================================
// STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/knowledge/stats
 * Get knowledge base statistics
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const stats = await knowledgeService.getStatistics();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics'
    });
  }
});

/**
 * POST /api/knowledge/clear-cache
 * Clear knowledge base cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    knowledgeService.clearCache();
    embeddingService.clearCache();
    res.json({
      success: true,
      message: 'Knowledge base cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * GET /api/knowledge/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Knowledge module operational',
    timestamp: new Date().toISOString(),
    services: {
      documents: 'available',
      embeddings: 'available',
      search: 'available'
    }
  });
});

export default router;
