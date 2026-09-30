import OpenAI from 'openai';
import { logger } from '@/utils/logger';

export interface Document {
  id: string;
  title: string;
  content: string;
  metadata: {
    source: string;
    category: string;
    lastUpdated: Date;
    language: string;
    institution: string;
  };
  embedding?: number[];
}

export interface RAGQuery {
  query: string;
  language?: string;
  institutionId?: string;
  maxDocuments?: number;
  threshold?: number;
}

export interface RAGResponse {
  answer: string;
  sources: Document[];
  confidence: number;
  processingTime: number;
  metadata: {
    documentsFound: number;
    averageScore: number;
    processingSteps: string[];
  };
}

/**
 * Enhanced RAG (Retrieval-Augmented Generation) Service
 * Advanced document retrieval with semantic search and context injection
 */
export class EnhancedRAGService {
  private openai: OpenAI;
  private vectorStore: Document[];
  private isInitialized: boolean = false;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.startsWith('demo-key-')) {
      // Create a mock client for demo purposes
      this.openai = {
        embeddings: {
          create: async () => ({
            data: [{ embedding: new Array(1536).fill(0.1) }]
          })
        },
        chat: {
          completions: {
            create: async () => ({
              choices: [{
                message: {
                  content: 'This is a demo RAG response with retrieved context.'
                }
              }]
            })
          }
        }
      } as any;
    } else {
      this.openai = new OpenAI({
        apiKey
      });
    }
    
    this.vectorStore = [];
    this.initializeKnowledgeBase();
  }

  /**
   * Initialize knowledge base with academic documents
   */
  private async initializeKnowledgeBase(): Promise<void> {
    try {
      // Sample academic documents for demo
      const sampleDocuments: Document[] = [
        {
          id: 'doc-1',
          title: 'Admission Guidelines 2024',
          content: `Admission Requirements:
          1. Minimum 75% marks in qualifying examination
          2. Valid entrance test score (JEE/NEET/CET)
          3. Document verification process
          4. Personal interview
          5. Medical certificate
          
          Application Process:
          - Online application through official portal
          - Application fee: ₹1,500
          - Last date for submission: March 31, 2024
          - Merit list publication: April 15, 2024
          
          Eligibility Criteria:
          - Age limit: 17-25 years
          - Nationality: Indian/NRI/PIO
          - Educational qualification: 12th pass with PCM/PCB`,
          metadata: {
            source: 'admission_guidelines.pdf',
            category: 'admissions',
            lastUpdated: new Date('2024-01-15'),
            language: 'en',
            institution: 'default'
          }
        },
        {
          id: 'doc-2',
          title: 'Fee Structure Academic Year 2024-25',
          content: `Fee Structure:
          Tuition Fee: ₹85,000 per annum
          Development Fee: ₹15,000 (one-time)
          Laboratory Fee: ₹8,000 per annum
          Library Fee: ₹3,000 per annum
          Sports Fee: ₹2,000 per annum
          Examination Fee: ₹5,000 per annum
          
          Total Annual Fee: ₹1,18,000
          
          Payment Options:
          - Full payment: 5% discount
          - Semester-wise: 2 installments
          - Quarterly: 4 installments
          
          Late Payment Charges:
          - After due date: ₹500 per month
          - Defaulter fee: ₹1,000
          
          Refund Policy:
          - Before admission: 100% refund (minus processing fee)
          - Within 30 days: 90% refund
          - After 30 days: No refund`,
          metadata: {
            source: 'fee_structure.pdf',
            category: 'fees',
            lastUpdated: new Date('2024-02-01'),
            language: 'en',
            institution: 'default'
          }
        },
        {
          id: 'doc-3',
          title: 'Scholarship Programs',
          content: `Available Scholarships:
          
          1. Merit Scholarship:
             - Top 10% students: 50% fee waiver
             - Next 15% students: 25% fee waiver
             - Criteria: Academic performance
          
          2. Need-based Financial Aid:
             - Family income < ₹2 lakhs: 75% assistance
             - Family income ₹2-5 lakhs: 50% assistance
             - Documentation required: Income certificate
          
          3. Sports Excellence Awards:
             - State level: ₹25,000
             - National level: ₹50,000
             - International level: Full fee waiver
          
          4. Research Fellowships:
             - PhD scholars: ₹31,000/month
             - M.Tech scholars: ₹12,400/month
             - Duration: 2-5 years
          
          5. Minority Scholarships:
             - Various categories available
             - Government sponsored programs
             - Up to 100% fee coverage
          
          Application Process:
          - Online application portal
          - Required documents verification
          - Committee review process
          - Quarterly disbursement`,
          metadata: {
            source: 'scholarship_guide.pdf',
            category: 'scholarships',
            lastUpdated: new Date('2024-01-20'),
            language: 'en',
            institution: 'default'
          }
        },
        {
          id: 'doc-4',
          title: 'Academic Calendar & Timetable',
          content: `Academic Calendar 2024-25:
          
          Semester 1:
          - Start Date: July 15, 2024
          - Mid-term Exams: September 15-20, 2024
          - End Date: December 15, 2024
          - Final Exams: December 1-15, 2024
          
          Semester 2:
          - Start Date: January 8, 2025
          - Mid-term Exams: March 10-15, 2025
          - End Date: May 30, 2025
          - Final Exams: May 15-30, 2025
          
          Daily Timetable:
          Morning Session: 9:00 AM - 12:30 PM
          - Period 1: 9:00 - 9:50 AM
          - Period 2: 10:00 - 10:50 AM
          - Period 3: 11:00 - 11:50 AM
          - Period 4: 12:00 - 12:50 PM
          
          Afternoon Session: 1:30 PM - 5:00 PM
          - Period 5: 1:30 - 2:20 PM
          - Period 6: 2:30 - 3:20 PM
          - Period 7: 3:30 - 4:20 PM
          - Period 8: 4:30 - 5:20 PM
          
          Evening Labs: 5:30 PM - 7:30 PM
          
          Holidays:
          - National holidays as per government calendar
          - Festival holidays: Diwali, Eid, Christmas
          - Summer vacation: May 31 - July 14`,
          metadata: {
            source: 'academic_calendar.pdf',
            category: 'timetable',
            lastUpdated: new Date('2024-03-01'),
            language: 'en',
            institution: 'default'
          }
        }
      ];

      // Generate embeddings for documents (simulated)
      for (const doc of sampleDocuments) {
        doc.embedding = await this.generateEmbedding(doc.content);
      }

      this.vectorStore = sampleDocuments;
      this.isInitialized = true;
      
      logger.info('Enhanced RAG Service initialized', {
        documentsLoaded: this.vectorStore.length,
        categories: [...new Set(sampleDocuments.map(d => d.metadata.category))]
      });

    } catch (error) {
      logger.error('Failed to initialize RAG knowledge base', error);
      this.isInitialized = false;
    }
  }

  /**
   * Generate embedding for text
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text.substring(0, 8000) // Limit input size
      });
      
      return response.data[0].embedding;
    } catch (error) {
      // Return mock embedding for demo
      return new Array(1536).fill(0).map(() => Math.random() * 0.1);
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    
    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Retrieve relevant documents using semantic search
   */
  async retrieveDocuments(query: RAGQuery): Promise<Document[]> {
    if (!this.isInitialized) {
      logger.warn('RAG service not initialized, returning empty results');
      return [];
    }

    try {
      // Generate query embedding
      const queryEmbedding = await this.generateEmbedding(query.query);
      
      // Calculate similarities and rank documents
      const scoredDocuments = this.vectorStore
        .filter(doc => {
          // Filter by institution if specified
          if (query.institutionId && doc.metadata.institution !== query.institutionId) {
            return false;
          }
          // Filter by language if specified
          if (query.language && doc.metadata.language !== query.language) {
            return false;
          }
          return true;
        })
        .map(doc => ({
          ...doc,
          score: doc.embedding ? this.cosineSimilarity(queryEmbedding, doc.embedding) : 0
        }))
        .filter(doc => doc.score > (query.threshold || 0.7))
        .sort((a, b) => b.score - a.score)
        .slice(0, query.maxDocuments || 5);

      return scoredDocuments;
    } catch (error) {
      logger.error('Error retrieving documents', error);
      return [];
    }
  }

  /**
   * Generate enhanced response with retrieved context
   */
  async generateRAGResponse(query: RAGQuery): Promise<RAGResponse> {
    const startTime = Date.now();
    const processingSteps: string[] = [];

    try {
      processingSteps.push('Query analysis started');
      
      // Retrieve relevant documents
      const relevantDocs = await this.retrieveDocuments(query);
      processingSteps.push(`Retrieved ${relevantDocs.length} relevant documents`);

      if (relevantDocs.length === 0) {
        return {
          answer: "I couldn't find specific information related to your query in our knowledge base. Please try rephrasing your question or contact our support team for more assistance.",
          sources: [],
          confidence: 0.3,
          processingTime: Date.now() - startTime,
          metadata: {
            documentsFound: 0,
            averageScore: 0,
            processingSteps
          }
        };
      }

      // Prepare context from retrieved documents
      const context = relevantDocs
        .map(doc => `Source: ${doc.title}\n${doc.content}`)
        .join('\n\n---\n\n');

      processingSteps.push('Context prepared for generation');

      // Generate response using context
      const systemPrompt = `You are an AI assistant for an academic institution. Use the provided context to answer the user's question accurately and helpfully. If the context doesn't contain enough information, say so clearly.

Context:
${context}

Instructions:
- Provide accurate, helpful responses based on the context
- If information is not in the context, clearly state this
- Include relevant details like dates, amounts, procedures
- Be concise but comprehensive
- Maintain a professional, friendly tone`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: query.query }
        ],
        max_tokens: 500,
        temperature: 0.3
      });

      processingSteps.push('Response generated successfully');

      const answer = response.choices[0]?.message?.content || 
        'I apologize, but I encountered an issue generating a response. Please try again.';

      const averageScore = relevantDocs.reduce((sum, doc) => sum + (doc.score || 0), 0) / relevantDocs.length;
      const confidence = Math.min(0.95, averageScore + 0.1);

      return {
        answer,
        sources: relevantDocs,
        confidence,
        processingTime: Date.now() - startTime,
        metadata: {
          documentsFound: relevantDocs.length,
          averageScore,
          processingSteps
        }
      };

    } catch (error) {
      logger.error('Error in RAG generation', error);
      processingSteps.push(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);

      return {
        answer: "I'm experiencing technical difficulties. Please try again later or contact support.",
        sources: [],
        confidence: 0,
        processingTime: Date.now() - startTime,
        metadata: {
          documentsFound: 0,
          averageScore: 0,
          processingSteps
        }
      };
    }
  }

  /**
   * Add new document to knowledge base
   */
  async addDocument(document: Omit<Document, 'id' | 'embedding'>): Promise<string> {
    try {
      const id = `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const embedding = await this.generateEmbedding(document.content);
      
      const newDoc: Document = {
        ...document,
        id,
        embedding
      };

      this.vectorStore.push(newDoc);
      
      logger.info('Document added to knowledge base', { 
        id, 
        title: document.title,
        category: document.metadata.category 
      });

      return id;
    } catch (error) {
      logger.error('Error adding document', error);
      throw error;
    }
  }

  /**
   * Get service status and statistics
   */
  getServiceInfo() {
    const categoryStats = this.vectorStore.reduce((acc, doc) => {
      const category = doc.metadata.category;
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      status: this.isInitialized ? 'active' : 'initializing',
      documentsCount: this.vectorStore.length,
      categoriesCount: Object.keys(categoryStats).length,
      categoryBreakdown: categoryStats,
      lastUpdated: new Date().toISOString(),
      version: '2.1.0',
      capabilities: [
        'Semantic search',
        'Multi-language support',
        'Context injection',
        'Source attribution',
        'Real-time document addition'
      ]
    };
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      if (!this.isInitialized) return false;
      
      const testResponse = await this.generateRAGResponse({
        query: 'test health check',
        maxDocuments: 1
      });
      
      return testResponse.confidence > 0;
    } catch (error) {
      logger.error('RAG health check failed', error);
      return false;
    }
  }
}