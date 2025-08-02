import { Response } from "express";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";

// Local file storage for documents
const STORAGE_DIR = process.env.STORAGE_DIR || "./storage/documents";

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class ObjectStorageService {
  constructor() {}

  // Gets the upload URL for document files
  async getDocumentUploadURL(): Promise<string> {
    const objectId = randomUUID();
    return `/api/upload/${objectId}`;
  }

  // Gets the document file path
  getDocumentPath(documentId: string): string {
    return path.join(STORAGE_DIR, documentId);
  }

  // Check if document exists
  documentExists(documentId: string): boolean {
    const filePath = this.getDocumentPath(documentId);
    return fs.existsSync(filePath);
  }

  // Save document content
  async saveDocument(documentId: string, content: Buffer): Promise<void> {
    const filePath = this.getDocumentPath(documentId);
    fs.writeFileSync(filePath, content);
  }

  // Get document content
  async getDocument(documentId: string): Promise<Buffer> {
    if (!this.documentExists(documentId)) {
      throw new ObjectNotFoundError();
    }
    const filePath = this.getDocumentPath(documentId);
    return fs.readFileSync(filePath);
  }

  // Download document to response
  async downloadDocument(documentId: string, res: Response, cacheTtlSec: number = 3600) {
    try {
      if (!this.documentExists(documentId)) {
        throw new ObjectNotFoundError();
      }

      const filePath = this.getDocumentPath(documentId);
      const stats = fs.statSync(filePath);
      
      res.set({
        "Content-Type": "application/octet-stream",
        "Content-Length": stats.size.toString(),
        "Cache-Control": `private, max-age=${cacheTtlSec}`,
      });

      const stream = fs.createReadStream(filePath);
      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading file:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Error downloading file" });
      }
    }
  }
}

