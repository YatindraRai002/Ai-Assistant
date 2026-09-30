import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { promises as fs } from 'fs';
import path from 'path';
import { logger } from '@/utils/logger';
import { AuthRequest } from '@/middleware/auth';
import { RAGService } from '@/services/ragService';

const prisma = new PrismaClient();

export class UploadController {
  private ragService: RAGService;

  constructor() {
    this.ragService = new RAGService();
  }

  /**
   * Upload document
   */
  async uploadDocument(req: AuthRequest, res: Response) {
    try {
      const { title, description, language, institutionId } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({
          success: false,
          error: { message: 'No file uploaded' }
        });
      }

      // Create document record
      const document = await prisma.document.create({
        data: {
          title,
          description,
          fileName: file.originalname,
          filePath: file.path,
          fileSize: file.size,
          mimeType: file.mimetype,
          language: language || 'en',
          status: 'UPLOADED',
          institutionId: institutionId || req.user?.institutionId || 'default',
          keywords: [],
          embeddings: []
        }
      });

      // Process document asynchronously
      this.processDocumentAsync(document.id);

      logger.info(`Document uploaded: ${document.id}`);

      res.status(201).json({
        success: true,
        data: { document }
      });

    } catch (error) {
      logger.error('Error uploading document:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to upload document',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Upload multiple documents
   */
  async uploadMultipleDocuments(req: AuthRequest, res: Response) {
    try {
      const files = req.files as Express.Multer.File[];
      const { institutionId, language } = req.body;

      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          error: { message: 'No files uploaded' }
        });
      }

      const documents = [];

      for (const file of files) {
        const document = await prisma.document.create({
          data: {
            title: file.originalname,
            description: `Uploaded file: ${file.originalname}`,
            fileName: file.originalname,
            filePath: file.path,
            fileSize: file.size,
            mimeType: file.mimetype,
            language: language || 'en',
            status: 'UPLOADED',
            institutionId: institutionId || req.user?.institutionId || 'default',
            keywords: [],
            embeddings: []
          }
        });

        documents.push(document);

        // Process document asynchronously
        this.processDocumentAsync(document.id);
      }

      logger.info(`${documents.length} documents uploaded`);

      res.status(201).json({
        success: true,
        data: { documents }
      });

    } catch (error) {
      logger.error('Error uploading multiple documents:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to upload documents',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Upload audio file
   */
  async uploadAudio(req: AuthRequest, res: Response) {
    try {
      const file = req.file;
      const { language } = req.body;

      if (!file) {
        return res.status(400).json({
          success: false,
          error: { message: 'No audio file uploaded' }
        });
      }

      // Validate audio file
      const validation = this.validateAudioFile(file);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: { message: validation.error }
        });
      }

      // Save audio file info
      const audioInfo = {
        id: `audio_${Date.now()}`,
        fileName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        language: language || 'en',
        uploadedAt: new Date().toISOString()
      };

      logger.info(`Audio file uploaded: ${audioInfo.id}`);

      res.status(201).json({
        success: true,
        data: { audioInfo }
      });

    } catch (error) {
      logger.error('Error uploading audio:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to upload audio file',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Upload image
   */
  async uploadImage(req: AuthRequest, res: Response) {
    try {
      const file = req.file;
      const { description } = req.body;

      if (!file) {
        return res.status(400).json({
          success: false,
          error: { message: 'No image file uploaded' }
        });
      }

      // Save image file info
      const imageInfo = {
        id: `image_${Date.now()}`,
        fileName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        description: description || '',
        uploadedAt: new Date().toISOString()
      };

      logger.info(`Image file uploaded: ${imageInfo.id}`);

      res.status(201).json({
        success: true,
        data: { imageInfo }
      });

    } catch (error) {
      logger.error('Error uploading image:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to upload image file',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get upload status
   */
  async getUploadStatus(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const document = await prisma.document.findUnique({
        where: { id }
      });

      if (!document) {
        return res.status(404).json({
          success: false,
          error: { message: 'Document not found' }
        });
      }

      res.json({
        success: true,
        data: {
          id: document.id,
          status: document.status,
          processedAt: document.processedAt,
          errorMessage: document.errorMessage
        }
      });

    } catch (error) {
      logger.error('Error getting upload status:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get upload status',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Delete upload
   */
  async deleteUpload(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const document = await prisma.document.findUnique({
        where: { id }
      });

      if (!document) {
        return res.status(404).json({
          success: false,
          error: { message: 'Document not found' }
        });
      }

      // Delete file from filesystem
      try {
        await fs.unlink(document.filePath);
      } catch (fileError) {
        logger.warn(`Could not delete file: ${document.filePath}`, fileError);
      }

      // Delete document record
      await prisma.document.delete({
        where: { id }
      });

      logger.info(`Document deleted: ${id}`);

      res.json({
        success: true,
        message: 'Document deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting upload:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to delete document',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get upload history
   */
  async getUploadHistory(req: AuthRequest, res: Response) {
    try {
      const { limit = 20, offset = 0, institutionId } = req.query;
      const userRole = req.user?.role;

      const where: any = {};

      if (institutionId) {
        where.institutionId = institutionId;
      } else if (userRole !== 'ADMIN') {
        where.institutionId = req.user?.institutionId;
      }

      const documents = await prisma.document.findMany({
        where,
        include: {
          institution: {
            select: { name: true, domain: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.document.count({ where });

      res.json({
        success: true,
        data: {
          documents,
          total,
          hasMore: documents.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting upload history:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get upload history',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Process document
   */
  async processDocument(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const document = await prisma.document.findUnique({
        where: { id }
      });

      if (!document) {
        return res.status(404).json({
          success: false,
          error: { message: 'Document not found' }
        });
      }

      // Process document asynchronously
      this.processDocumentAsync(id);

      res.json({
        success: true,
        message: 'Document processing started'
      });

    } catch (error) {
      logger.error('Error processing document:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to process document',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get file info
   */
  async getFileInfo(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const document = await prisma.document.findUnique({
        where: { id }
      });

      if (!document) {
        return res.status(404).json({
          success: false,
          error: { message: 'File not found' }
        });
      }

      // Get file stats
      const stats = await fs.stat(document.filePath);

      res.json({
        success: true,
        data: {
          id: document.id,
          title: document.title,
          fileName: document.fileName,
          fileSize: document.fileSize,
          mimeType: document.mimeType,
          language: document.language,
          status: document.status,
          createdAt: document.createdAt,
          processedAt: document.processedAt,
          fileStats: {
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime
          }
        }
      });

    } catch (error) {
      logger.error('Error getting file info:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get file info',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Download file
   */
  async downloadFile(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const document = await prisma.document.findUnique({
        where: { id }
      });

      if (!document) {
        return res.status(404).json({
          success: false,
          error: { message: 'File not found' }
        });
      }

      // Check if file exists
      try {
        await fs.access(document.filePath);
      } catch (error) {
        return res.status(404).json({
          success: false,
          error: { message: 'File not found on disk' }
        });
      }

      // Set headers for file download
      res.setHeader('Content-Type', document.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
      res.setHeader('Content-Length', document.fileSize);

      // Stream file to response
      const fileStream = require('fs').createReadStream(document.filePath);
      fileStream.pipe(res);

    } catch (error) {
      logger.error('Error downloading file:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to download file',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Process document asynchronously
   */
  private async processDocumentAsync(documentId: string): Promise<void> {
    try {
      // Update status to processing
      await prisma.document.update({
        where: { id: documentId },
        data: { status: 'PROCESSING' }
      });

      // Get document
      const document = await prisma.document.findUnique({
        where: { id: documentId }
      });

      if (!document) {
        throw new Error('Document not found');
      }

      // Extract text from document
      let extractedText = '';
      let summary = '';
      let keywords: string[] = [];

      try {
        if (document.mimeType === 'application/pdf') {
          extractedText = await this.extractTextFromPDF(document.filePath);
        } else if (document.mimeType.includes('text/')) {
          extractedText = await fs.readFile(document.filePath, 'utf-8');
        } else {
          throw new Error('Unsupported file type for text extraction');
        }

        // Generate summary and keywords (simplified)
        summary = extractedText.substring(0, 200) + '...';
        keywords = this.extractKeywords(extractedText);

        // Update document with extracted content
        await prisma.document.update({
          where: { id: documentId },
          data: {
            extractedText,
            summary,
            keywords,
            status: 'PROCESSED',
            processedAt: new Date()
          }
        });

        // Keep the local record updated, then index PDFs in the Python RAG service when configured.
        if (process.env.RAG_SERVICE_URL && document.mimeType === 'application/pdf') {
          await this.ingestIntoRag(document);
        } else {
          await this.ragService.processDocument(documentId);
        }

        logger.info(`Document processed successfully: ${documentId}`);

      } catch (error) {
        logger.error(`Error processing document ${documentId}:`, error);

        // Update document with error
        await prisma.document.update({
          where: { id: documentId },
          data: {
            status: 'FAILED',
            errorMessage: error instanceof Error ? error.message : 'Unknown error'
          }
        });
      }

    } catch (error) {
      logger.error(`Error in async document processing ${documentId}:`, error);
    }
  }

  private async ingestIntoRag(document: {
    filePath: string;
    fileName: string;
    title: string;
    institutionId: string;
  }): Promise<void> {
    const ragUrl = process.env.RAG_SERVICE_URL?.replace(/\/$/, '');
    if (!ragUrl) return;

    const form = new FormData();
    const file = await fs.readFile(document.filePath);
    form.append('tenant_id', document.institutionId);
    form.append('title', document.title || document.fileName);
    form.append('file', new Blob([file], { type: 'application/pdf' }), document.fileName);

    const response = await fetch(`${ragUrl}/ingest`, { method: 'POST', body: form });
    if (!response.ok) {
      throw new Error(`RAG ingestion failed with HTTP ${response.status}`);
    }
  }

  /**
   * Extract text from PDF
   */
  private async extractTextFromPDF(filePath: string): Promise<string> {
    try {
      const pdfParse = require('pdf-parse');
      const dataBuffer = await fs.readFile(filePath);
      const data = await pdfParse(dataBuffer);
      return data.text;
    } catch (error) {
      logger.error('Error extracting text from PDF:', error);
      throw error;
    }
  }

  /**
   * Extract keywords from text
   */
  private extractKeywords(text: string): string[] {
    // Simple keyword extraction (in production, use NLP libraries)
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);

    const wordCount: Record<string, number> = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    return Object.entries(wordCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);
  }

  /**
   * Validate audio file
   */
  private validateAudioFile(file: Express.Multer.File): { isValid: boolean; error?: string } {
    const allowedTypes = [
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/webm',
      'audio/ogg',
      'audio/m4a',
      'audio/mp4'
    ];

    const maxSize = 25 * 1024 * 1024; // 25MB

    if (!allowedTypes.includes(file.mimetype)) {
      return {
        isValid: false,
        error: 'Unsupported audio format'
      };
    }

    if (file.size > maxSize) {
      return {
        isValid: false,
        error: 'Audio file too large'
      };
    }

    return { isValid: true };
  }
}
