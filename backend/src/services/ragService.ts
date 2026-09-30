import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';
import { logger } from '@/utils/logger';

const prisma = new PrismaClient();

export interface GetRelevantContextOptions {
  query: string;
  institutionId: string;
  language?: string;
  limit?: number;
}

export interface ContextItem {
  id: string;
  title?: string;
  content: string;
  source: string;
  score: number;
  type: 'document' | 'faq' | 'knowledge';
}

export class RAGService {
  private openai: OpenAI;
  private vectorStore: any; // Will be replaced with actual vector store implementation

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.startsWith('demo-key-')) {
      // Create a mock client for demo purposes
      this.openai = {
        embeddings: {
          create: async () => ({
            data: [{ embedding: new Array(1536).fill(0) }]
          })
        }
      } as any;
    } else {
      this.openai = new OpenAI({
        apiKey
      });
    }
  }

  /**
   * Initialize the RAG service
   */
  async initialize(): Promise<void> {
    try {
      // Initialize vector store (Qdrant, Pinecone, etc.)
      // For now, we'll use a simple text-based similarity search
      logger.info('RAG service initialized');
    } catch (error) {
      logger.error('Error initializing RAG service:', error);
      throw error;
    }
  }

  /**
   * Get relevant context for a query using RAG
   */
  async getRelevantContext(options: GetRelevantContextOptions): Promise<ContextItem[]> {
    try {
      const { query, institutionId, language = 'en', limit = 5 } = options;

      // Get embeddings for the query
      const queryEmbedding = await this.getEmbedding(query);

      // Search in documents
      const documentContext = await this.searchDocuments({
        query,
        queryEmbedding,
        institutionId,
        language,
        limit: Math.ceil(limit * 0.6) // 60% from documents
      });

      // Search in FAQs
      const faqContext = await this.searchFAQs({
        query,
        queryEmbedding,
        institutionId,
        language,
        limit: Math.ceil(limit * 0.4) // 40% from FAQs
      });

      // Combine and rank results
      const allContext = [...documentContext, ...faqContext];
      const rankedContext = this.rankContext(allContext, query);

      return rankedContext.slice(0, limit);
    } catch (error) {
      logger.error('Error getting relevant context:', error);
      return [];
    }
  }

  /**
   * Search documents for relevant content
   */
  private async searchDocuments(options: {
    query: string;
    queryEmbedding: number[];
    institutionId: string;
    language: string;
    limit: number;
  }): Promise<ContextItem[]> {
    try {
      const documents = await prisma.document.findMany({
        where: {
          institutionId: options.institutionId,
          status: 'PROCESSED',
          language: options.language
        },
        take: 20 // Get more documents for better selection
      });

      const contextItems: ContextItem[] = [];

      for (const doc of documents) {
        if (!doc.extractedText) continue;

        // Simple text similarity (in production, use vector similarity)
        const similarity = this.calculateTextSimilarity(options.query, doc.extractedText);
        
        if (similarity > 0.3) { // Threshold for relevance
          contextItems.push({
            id: doc.id,
            title: doc.title,
            content: this.extractRelevantText(doc.extractedText, options.query),
            source: `Document: ${doc.title}`,
            score: similarity,
            type: 'document'
          });
        }
      }

      return contextItems.sort((a, b) => b.score - a.score).slice(0, options.limit);
    } catch (error) {
      logger.error('Error searching documents:', error);
      return [];
    }
  }

  /**
   * Search FAQs for relevant content
   */
  private async searchFAQs(options: {
    query: string;
    queryEmbedding: number[];
    institutionId: string;
    language: string;
    limit: number;
  }): Promise<ContextItem[]> {
    try {
      const faqs = await prisma.fAQ.findMany({
        where: {
          institutionId: options.institutionId,
          isActive: true,
          language: options.language
        },
        take: 20 // Get more FAQs for better selection
      });

      const contextItems: ContextItem[] = [];

      for (const faq of faqs) {
        // Calculate similarity for both question and answer
        const questionSimilarity = this.calculateTextSimilarity(options.query, faq.question);
        const answerSimilarity = this.calculateTextSimilarity(options.query, faq.answer);
        const maxSimilarity = Math.max(questionSimilarity, answerSimilarity);

        if (maxSimilarity > 0.3) { // Threshold for relevance
          contextItems.push({
            id: faq.id,
            title: faq.question,
            content: faq.answer,
            source: `FAQ: ${faq.category || 'General'}`,
            score: maxSimilarity,
            type: 'faq'
          });
        }
      }

      return contextItems.sort((a, b) => b.score - a.score).slice(0, options.limit);
    } catch (error) {
      logger.error('Error searching FAQs:', error);
      return [];
    }
  }

  /**
   * Get embedding for text using OpenAI
   */
  private async getEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: process.env.EMBEDDING_MODEL || 'text-embedding-ada-002',
        input: text
      });

      return response.data[0].embedding;
    } catch (error) {
      logger.error('Error getting embedding:', error);
      return [];
    }
  }

  /**
   * Calculate text similarity using simple cosine similarity
   */
  private calculateTextSimilarity(text1: string, text2: string): number {
    try {
      // Simple word-based similarity
      const words1 = text1.toLowerCase().split(/\s+/);
      const words2 = text2.toLowerCase().split(/\s+/);
      
      const set1 = new Set(words1);
      const set2 = new Set(words2);
      
      const intersection = new Set([...set1].filter(x => set2.has(x)));
      const union = new Set([...set1, ...set2]);
      
      return intersection.size / union.size;
    } catch (error) {
      logger.error('Error calculating text similarity:', error);
      return 0;
    }
  }

  /**
   * Extract relevant text snippet from document
   */
  private extractRelevantText(text: string, query: string): string {
    try {
      const queryWords = query.toLowerCase().split(/\s+/);
      const sentences = text.split(/[.!?]+/);
      
      // Find sentences that contain query words
      const relevantSentences = sentences.filter(sentence => {
        const lowerSentence = sentence.toLowerCase();
        return queryWords.some(word => lowerSentence.includes(word));
      });

      if (relevantSentences.length > 0) {
        // Return the most relevant sentence with some context
        const bestSentence = relevantSentences[0];
        const startIndex = Math.max(0, text.indexOf(bestSentence) - 100);
        const endIndex = Math.min(text.length, text.indexOf(bestSentence) + bestSentence.length + 100);
        
        return text.substring(startIndex, endIndex).trim();
      }

      // Fallback: return first 200 characters
      return text.substring(0, 200).trim() + '...';
    } catch (error) {
      logger.error('Error extracting relevant text:', error);
      return text.substring(0, 200).trim() + '...';
    }
  }

  /**
   * Rank context items by relevance
   */
  private rankContext(contextItems: ContextItem[], query: string): ContextItem[] {
    try {
      return contextItems.sort((a, b) => {
        // Prioritize FAQs over documents for common questions
        if (a.type === 'faq' && b.type === 'document') {
          return b.score - a.score + 0.1; // Boost FAQ score slightly
        }
        if (a.type === 'document' && b.type === 'faq') {
          return b.score - a.score - 0.1; // Reduce document score slightly
        }
        
        // Otherwise, sort by score
        return b.score - a.score;
      });
    } catch (error) {
      logger.error('Error ranking context:', error);
      return contextItems;
    }
  }

  /**
   * Process and index a document
   */
  async processDocument(documentId: string): Promise<void> {
    try {
      const document = await prisma.document.findUnique({
        where: { id: documentId }
      });

      if (!document || !document.extractedText) {
        throw new Error('Document not found or not processed');
      }

      // Generate embeddings for the document
      const embedding = await this.getEmbedding(document.extractedText);

      // Update document with embeddings
      await prisma.document.update({
        where: { id: documentId },
        data: {
          embeddings: embedding,
          status: 'PROCESSED',
          processedAt: new Date()
        }
      });

      logger.info(`Document ${documentId} processed and indexed`);
    } catch (error) {
      logger.error('Error processing document:', error);
      
      // Mark document as failed
      await prisma.document.update({
        where: { id: documentId },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Process and index an FAQ
   */
  async processFAQ(faqId: string): Promise<void> {
    try {
      const faq = await prisma.fAQ.findUnique({
        where: { id: faqId }
      });

      if (!faq) {
        throw new Error('FAQ not found');
      }

      // Generate embeddings for the FAQ
      const questionEmbedding = await this.getEmbedding(faq.question);
      const answerEmbedding = await this.getEmbedding(faq.answer);
      
      // Use average of question and answer embeddings
      const combinedEmbedding = questionEmbedding.map((val, index) => 
        (val + answerEmbedding[index]) / 2
      );

      // Update FAQ with embeddings
      await prisma.fAQ.update({
        where: { id: faqId },
        data: {
          embeddings: combinedEmbedding
        }
      });

      logger.info(`FAQ ${faqId} processed and indexed`);
    } catch (error) {
      logger.error('Error processing FAQ:', error);
    }
  }

  /**
   * Search across all content types
   */
  async searchAllContent(options: {
    query: string;
    institutionId: string;
    language?: string;
    limit?: number;
  }): Promise<ContextItem[]> {
    try {
      const { query, institutionId, language = 'en', limit = 10 } = options;

      // Get embeddings for the query
      const queryEmbedding = await this.getEmbedding(query);

      // Search in documents
      const documentResults = await this.searchDocuments({
        query,
        queryEmbedding,
        institutionId,
        language,
        limit: Math.ceil(limit * 0.5)
      });

      // Search in FAQs
      const faqResults = await this.searchFAQs({
        query,
        queryEmbedding,
        institutionId,
        language,
        limit: Math.ceil(limit * 0.5)
      });

      // Combine and rank results
      const allResults = [...documentResults, ...faqResults];
      const rankedResults = this.rankContext(allResults, query);

      return rankedResults.slice(0, limit);
    } catch (error) {
      logger.error('Error searching all content:', error);
      return [];
    }
  }
}
