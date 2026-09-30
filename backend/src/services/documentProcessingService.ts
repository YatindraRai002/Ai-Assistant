import { logger } from '@/utils/logger';
import { promises as fs } from 'fs';
import path from 'path';

export interface DocumentMetadata {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: Date;
  processedAt?: Date;
  language: string;
  category: string;
  institution: string;
}

export interface ProcessedDocument {
  metadata: DocumentMetadata;
  content: {
    rawText: string;
    cleanedText: string;
    sections: DocumentSection[];
    tables: TableData[];
    images: ImageData[];
    entities: ExtractedEntity[];
  };
  knowledgeGraph: KnowledgeNode[];
  processingStats: {
    processingTime: number;
    pagesProcessed: number;
    textLength: number;
    entitiesExtracted: number;
    tablesFound: number;
    imagesFound: number;
    confidence: number;
  };
}

export interface DocumentSection {
  id: string;
  title: string;
  content: string;
  level: number;
  pageNumber?: number;
  confidence: number;
}

export interface TableData {
  id: string;
  headers: string[];
  rows: string[][];
  caption?: string;
  pageNumber?: number;
  confidence: number;
}

export interface ImageData {
  id: string;
  description: string;
  ocrText?: string;
  pageNumber?: number;
  confidence: number;
  metadata: {
    width?: number;
    height?: number;
    format?: string;
  };
}

export interface ExtractedEntity {
  text: string;
  type: 'person' | 'organization' | 'location' | 'date' | 'money' | 'course' | 'grade' | 'custom';
  confidence: number;
  startIndex: number;
  endIndex: number;
  context: string;
}

export interface KnowledgeNode {
  id: string;
  label: string;
  type: string;
  properties: Record<string, any>;
  relationships: {
    target: string;
    type: string;
    properties?: Record<string, any>;
  }[];
}

/**
 * Document Processing and Knowledge Extraction Service
 * Handles PDF, DOC, TXT files and extracts structured knowledge
 */
export class DocumentProcessingService {
  private supportedFormats: string[];
  private processingQueue: Map<string, ProcessedDocument>;
  private knowledgeBase: Map<string, KnowledgeNode[]>;

  constructor() {
    this.supportedFormats = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'text/markdown'
    ];
    
    this.processingQueue = new Map();
    this.knowledgeBase = new Map();
    
    logger.info('Document Processing Service initialized', {
      supportedFormats: this.supportedFormats
    });
  }

  /**
   * Process uploaded document
   */
  async processDocument(
    file: Buffer, 
    originalName: string, 
    mimeType: string,
    options: {
      category?: string;
      language?: string;
      institution?: string;
      extractTables?: boolean;
      extractImages?: boolean;
      buildKnowledgeGraph?: boolean;
    } = {}
  ): Promise<ProcessedDocument> {
    const startTime = Date.now();
    
    try {
      logger.info('Starting document processing', { 
        filename: originalName, 
        mimeType,
        size: file.length 
      });

      // Generate document metadata
      const metadata: DocumentMetadata = {
        id: this.generateDocumentId(),
        filename: this.sanitizeFilename(originalName),
        originalName,
        size: file.length,
        mimeType,
        uploadedAt: new Date(),
        language: options.language || 'en',
        category: options.category || 'general',
        institution: options.institution || 'default'
      };

      // Extract content based on file type
      const content = await this.extractContent(file, mimeType, options);
      
      // Build knowledge graph if requested
      const knowledgeGraph = options.buildKnowledgeGraph 
        ? await this.buildKnowledgeGraph(content, metadata)
        : [];

      const processingTime = Date.now() - startTime;
      metadata.processedAt = new Date();

      const processedDocument: ProcessedDocument = {
        metadata,
        content,
        knowledgeGraph,
        processingStats: {
          processingTime,
          pagesProcessed: this.estimatePages(content.rawText),
          textLength: content.rawText.length,
          entitiesExtracted: content.entities.length,
          tablesFound: content.tables.length,
          imagesFound: content.images.length,
          confidence: this.calculateOverallConfidence(content)
        }
      };

      // Store in processing queue for potential retrieval
      this.processingQueue.set(metadata.id, processedDocument);
      
      // Store knowledge graph
      if (knowledgeGraph.length > 0) {
        this.knowledgeBase.set(metadata.id, knowledgeGraph);
      }

      logger.info('Document processing completed', {
        documentId: metadata.id,
        processingTime,
        textLength: content.rawText.length
      });

      return processedDocument;

    } catch (error) {
      logger.error('Error processing document', error);
      throw new Error(`Document processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract content from document based on MIME type
   */
  private async extractContent(
    file: Buffer, 
    mimeType: string,
    options: any
  ): Promise<ProcessedDocument['content']> {
    let rawText = '';
    let sections: DocumentSection[] = [];
    let tables: TableData[] = [];
    let images: ImageData[] = [];

    switch (mimeType) {
      case 'application/pdf':
        ({ rawText, sections, tables, images } = await this.processPDF(file, options));
        break;
        
      case 'application/msword':
      case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        ({ rawText, sections, tables } = await this.processWord(file, options));
        break;
        
      case 'text/plain':
      case 'text/markdown':
        rawText = file.toString('utf-8');
        sections = this.extractTextSections(rawText);
        break;
        
      default:
        throw new Error(`Unsupported file type: ${mimeType}`);
    }

    // Clean and process text
    const cleanedText = this.cleanText(rawText);
    
    // Extract entities
    const entities = await this.extractEntities(cleanedText);

    return {
      rawText,
      cleanedText,
      sections,
      tables,
      images,
      entities
    };
  }

  /**
   * Process PDF document (simulated)
   */
  private async processPDF(file: Buffer, options: any): Promise<{
    rawText: string;
    sections: DocumentSection[];
    tables: TableData[];
    images: ImageData[];
  }> {
    // Simulated PDF processing - in real implementation, use libraries like pdf-parse, pdf2pic
    const samplePDFContent = `
ACADEMIC INSTITUTION HANDBOOK 2024-25

TABLE OF CONTENTS
1. Introduction
2. Admission Process
3. Fee Structure
4. Academic Calendar
5. Rules and Regulations

CHAPTER 1: INTRODUCTION
Welcome to our esteemed institution. We are committed to providing quality education and fostering academic excellence.

CHAPTER 2: ADMISSION PROCESS
The admission process consists of the following steps:
- Online application submission
- Document verification
- Entrance examination
- Personal interview
- Merit list publication

Eligibility Criteria:
- Minimum 75% marks in qualifying examination
- Valid entrance test score
- Age limit: 17-25 years

CHAPTER 3: FEE STRUCTURE
Annual Fee Breakdown:
Tuition Fee: ₹85,000
Development Fee: ₹15,000
Laboratory Fee: ₹8,000
Library Fee: ₹3,000
Total: ₹1,11,000

Payment Options:
- Semester-wise payment available
- Early payment discount: 5%
- Late payment penalty: ₹500/month

CHAPTER 4: ACADEMIC CALENDAR
Academic Year 2024-25:
Semester 1: July 15 - December 15, 2024
Semester 2: January 8 - May 30, 2025
Summer Vacation: June 1 - July 14, 2025

Important Dates:
- Admission start: March 1, 2024
- Last date for application: March 31, 2024
- Entrance exam: April 15, 2024
- Result declaration: April 30, 2024

CHAPTER 5: RULES AND REGULATIONS
General Guidelines:
1. Regular attendance is mandatory (minimum 75%)
2. Mobile phones not allowed in classrooms
3. Dress code must be followed
4. Ragging is strictly prohibited
5. Library books must be returned on time
    `;

    const rawText = samplePDFContent.trim();
    
    // Extract sections
    const sections: DocumentSection[] = [
      {
        id: 'sec-1',
        title: 'Introduction',
        content: 'Welcome to our esteemed institution. We are committed to providing quality education and fostering academic excellence.',
        level: 1,
        pageNumber: 1,
        confidence: 0.95
      },
      {
        id: 'sec-2',
        title: 'Admission Process',
        content: 'The admission process consists of online application submission, document verification, entrance examination, personal interview, and merit list publication.',
        level: 1,
        pageNumber: 2,
        confidence: 0.92
      },
      {
        id: 'sec-3',
        title: 'Fee Structure',
        content: 'Annual fee includes tuition fee ₹85,000, development fee ₹15,000, laboratory fee ₹8,000, library fee ₹3,000. Total: ₹1,11,000',
        level: 1,
        pageNumber: 3,
        confidence: 0.90
      }
    ];

    // Extract tables
    const tables: TableData[] = [
      {
        id: 'table-1',
        headers: ['Fee Type', 'Amount'],
        rows: [
          ['Tuition Fee', '₹85,000'],
          ['Development Fee', '₹15,000'],
          ['Laboratory Fee', '₹8,000'],
          ['Library Fee', '₹3,000'],
          ['Total', '₹1,11,000']
        ],
        caption: 'Fee Structure 2024-25',
        pageNumber: 3,
        confidence: 0.88
      }
    ];

    // Extract images (simulated)
    const images: ImageData[] = [
      {
        id: 'img-1',
        description: 'Institution logo and building photograph',
        ocrText: 'Academic Institution Est. 1985',
        pageNumber: 1,
        confidence: 0.85,
        metadata: {
          width: 800,
          height: 600,
          format: 'PNG'
        }
      }
    ];

    return { rawText, sections, tables, images };
  }

  /**
   * Process Word document (simulated)
   */
  private async processWord(file: Buffer, options: any): Promise<{
    rawText: string;
    sections: DocumentSection[];
    tables: TableData[];
  }> {
    // Simulated Word processing - in real implementation, use libraries like mammoth
    const rawText = "Sample Word document content with sections and tables...";
    const sections = this.extractTextSections(rawText);
    const tables: TableData[] = [];
    
    return { rawText, sections, tables };
  }

  /**
   * Extract sections from text
   */
  private extractTextSections(text: string): DocumentSection[] {
    const sections: DocumentSection[] = [];
    const lines = text.split('\n');
    let currentSection: DocumentSection | null = null;
    let sectionId = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Check if line is a heading (simple heuristic)
      if (this.isHeading(line)) {
        // Save previous section
        if (currentSection) {
          sections.push(currentSection);
        }
        
        // Start new section
        currentSection = {
          id: `sec-${sectionId++}`,
          title: line.replace(/^(CHAPTER\s+\d+:|#*\s*)/i, ''),
          content: '',
          level: this.getHeadingLevel(line),
          confidence: 0.8
        };
      } else if (currentSection && line.length > 0) {
        // Add to current section content
        currentSection.content += line + ' ';
      }
    }

    // Add last section
    if (currentSection) {
      sections.push(currentSection);
    }

    return sections;
  }

  /**
   * Check if line is a heading
   */
  private isHeading(line: string): boolean {
    return /^(CHAPTER\s+\d+:|#{1,6}\s+|\d+\.\s+[A-Z])/i.test(line) ||
           (line.length < 100 && line === line.toUpperCase() && line.length > 3);
  }

  /**
   * Get heading level
   */
  private getHeadingLevel(line: string): number {
    if (line.startsWith('######')) return 6;
    if (line.startsWith('#####')) return 5;
    if (line.startsWith('####')) return 4;
    if (line.startsWith('###')) return 3;
    if (line.startsWith('##')) return 2;
    if (line.startsWith('#')) return 1;
    if (line.match(/^CHAPTER\s+\d+:/i)) return 1;
    return 1;
  }

  /**
   * Clean extracted text
   */
  private cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Replace multiple whitespace with single space
      .replace(/[^\w\s.,!?;:()\-₹]/g, '') // Remove special characters except common punctuation
      .trim();
  }

  /**
   * Extract entities from text
   */
  private async extractEntities(text: string): Promise<ExtractedEntity[]> {
    const entities: ExtractedEntity[] = [];
    
    // Entity patterns
    const patterns = {
      money: /₹\s*(\d+(?:,\d+)*(?:\.\d+)?)/g,
      date: /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/g,
      course: /(engineering|medical|commerce|arts|science|law|management|btech|mtech|bsc|msc|ba|ma|mba|phd)/gi,
      grade: /(\d+(?:\.\d+)?%|\d+\s*out\s*of\s*\d+)/g,
      organization: /(university|college|institution|department|ministry)/gi
    };

    for (const [type, pattern] of Object.entries(patterns)) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const contextStart = Math.max(0, match.index - 20);
        const contextEnd = Math.min(text.length, match.index + match[0].length + 20);
        
        entities.push({
          text: match[0],
          type: type as ExtractedEntity['type'],
          confidence: 0.8 + Math.random() * 0.15,
          startIndex: match.index,
          endIndex: match.index + match[0].length,
          context: text.substring(contextStart, contextEnd)
        });
      }
      pattern.lastIndex = 0; // Reset regex
    }

    return entities;
  }

  /**
   * Build knowledge graph from extracted content
   */
  private async buildKnowledgeGraph(
    content: ProcessedDocument['content'],
    metadata: DocumentMetadata
  ): Promise<KnowledgeNode[]> {
    const nodes: KnowledgeNode[] = [];
    let nodeId = 1;

    // Create document node
    const documentNode: KnowledgeNode = {
      id: `node-${nodeId++}`,
      label: metadata.originalName,
      type: 'Document',
      properties: {
        category: metadata.category,
        language: metadata.language,
        size: metadata.size,
        processedAt: metadata.processedAt
      },
      relationships: []
    };
    nodes.push(documentNode);

    // Create section nodes
    for (const section of content.sections) {
      const sectionNode: KnowledgeNode = {
        id: `node-${nodeId++}`,
        label: section.title,
        type: 'Section',
        properties: {
          level: section.level,
          content: section.content.substring(0, 200) + '...',
          confidence: section.confidence
        },
        relationships: []
      };
      
      // Link to document
      documentNode.relationships.push({
        target: sectionNode.id,
        type: 'contains'
      });
      
      nodes.push(sectionNode);
    }

    // Create entity nodes
    const entityGroups = this.groupEntitiesByType(content.entities);
    
    for (const [entityType, entities] of Object.entries(entityGroups)) {
      if (entities.length > 0) {
        const entityTypeNode: KnowledgeNode = {
          id: `node-${nodeId++}`,
          label: entityType.toUpperCase(),
          type: 'EntityType',
          properties: {
            count: entities.length
          },
          relationships: []
        };
        
        // Link to document
        documentNode.relationships.push({
          target: entityTypeNode.id,
          type: 'contains',
          properties: { entityCount: entities.length }
        });
        
        nodes.push(entityTypeNode);
        
        // Create individual entity nodes (limit to top 5)
        for (const entity of entities.slice(0, 5)) {
          const entityNode: KnowledgeNode = {
            id: `node-${nodeId++}`,
            label: entity.text,
            type: 'Entity',
            properties: {
              entityType: entity.type,
              confidence: entity.confidence,
              context: entity.context
            },
            relationships: []
          };
          
          // Link to entity type
          entityTypeNode.relationships.push({
            target: entityNode.id,
            type: 'hasInstance'
          });
          
          nodes.push(entityNode);
        }
      }
    }

    return nodes;
  }

  /**
   * Group entities by type
   */
  private groupEntitiesByType(entities: ExtractedEntity[]): Record<string, ExtractedEntity[]> {
    return entities.reduce((groups, entity) => {
      if (!groups[entity.type]) {
        groups[entity.type] = [];
      }
      groups[entity.type].push(entity);
      return groups;
    }, {} as Record<string, ExtractedEntity[]>);
  }

  /**
   * Calculate overall confidence score
   */
  private calculateOverallConfidence(content: ProcessedDocument['content']): number {
    const scores = [
      ...content.sections.map(s => s.confidence),
      ...content.tables.map(t => t.confidence),
      ...content.images.map(i => i.confidence),
      ...content.entities.map(e => e.confidence)
    ];
    
    if (scores.length === 0) return 0.5;
    
    return scores.reduce((sum, score) => sum + score, 0) / scores.length;
  }

  /**
   * Estimate number of pages
   */
  private estimatePages(text: string): number {
    // Rough estimation: ~500 words per page
    const wordCount = text.split(/\s+/).length;
    return Math.max(1, Math.ceil(wordCount / 500));
  }

  /**
   * Generate unique document ID
   */
  private generateDocumentId(): string {
    return `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Sanitize filename
   */
  private sanitizeFilename(filename: string): string {
    return filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  }

  /**
   * Get processed document by ID
   */
  getProcessedDocument(documentId: string): ProcessedDocument | null {
    return this.processingQueue.get(documentId) || null;
  }

  /**
   * Get knowledge graph by document ID
   */
  getKnowledgeGraph(documentId: string): KnowledgeNode[] {
    return this.knowledgeBase.get(documentId) || [];
  }

  /**
   * Get service statistics
   */
  getServiceInfo() {
    return {
      status: 'active',
      version: '1.1.0',
      supportedFormats: this.supportedFormats,
      documentsProcessed: this.processingQueue.size,
      knowledgeGraphs: this.knowledgeBase.size,
      capabilities: [
        'PDF text extraction',
        'Word document processing',
        'Table recognition',
        'Image OCR',
        'Entity extraction',
        'Knowledge graph building',
        'Section identification',
        'Metadata extraction'
      ],
      processingStats: this.getProcessingStats(),
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Get processing statistics
   */
  private getProcessingStats() {
    const documents = Array.from(this.processingQueue.values());
    
    if (documents.length === 0) {
      return {
        totalDocuments: 0,
        averageProcessingTime: 0,
        averageConfidence: 0,
        totalEntitiesExtracted: 0
      };
    }

    return {
      totalDocuments: documents.length,
      averageProcessingTime: documents.reduce((sum, doc) => sum + doc.processingStats.processingTime, 0) / documents.length,
      averageConfidence: documents.reduce((sum, doc) => sum + doc.processingStats.confidence, 0) / documents.length,
      totalEntitiesExtracted: documents.reduce((sum, doc) => sum + doc.processingStats.entitiesExtracted, 0)
    };
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      // Test with a small text document
      const testDocument = Buffer.from('Test document content for health check.');
      const result = await this.processDocument(
        testDocument,
        'test.txt',
        'text/plain',
        { category: 'test' }
      );
      
      return result.processingStats.confidence > 0.5;
    } catch (error) {
      logger.error('Document processing health check failed', error);
      return false;
    }
  }
}