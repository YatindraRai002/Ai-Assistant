import { logger } from '@/utils/logger';

export interface NLURequest {
  text: string;
  language?: string;
  context?: string;
}

export interface Intent {
  name: string;
  confidence: number;
  description: string;
}

export interface Entity {
  name: string;
  value: string;
  type: string;
  confidence: number;
  startIndex: number;
  endIndex: number;
}

export interface Sentiment {
  label: 'positive' | 'negative' | 'neutral';
  confidence: number;
  score: number; // -1 to 1
}

export interface NLUResponse {
  intent: Intent;
  entities: Entity[];
  sentiment: Sentiment;
  language: string;
  processingTime: number;
  metadata: {
    textLength: number;
    tokenCount: number;
    processingSteps: string[];
  };
}

/**
 * Natural Language Understanding Service
 * Provides intent recognition, entity extraction, and sentiment analysis
 */
export class NLUService {
  private intents: Record<string, {
    patterns: string[];
    entities: string[];
    description: string;
    category: string;
  }>;
  
  private entityPatterns: Record<string, {
    regex: RegExp;
    type: string;
    examples: string[];
  }>;

  constructor() {
    this.initializeIntents();
    this.initializeEntityPatterns();
    logger.info('NLU Service initialized with academic domain knowledge');
  }

  /**
   * Initialize academic domain intents
   */
  private initializeIntents(): void {
    this.intents = {
      // Information seeking intents
      'admission_inquiry': {
        patterns: [
          'admission', 'प्रवेश', 'how to apply', 'application process',
          'admission requirements', 'eligibility criteria', 'entrance exam',
          'admission dates', 'merit list', 'counseling', 'seat allotment'
        ],
        entities: ['course', 'year', 'category', 'exam_type'],
        description: 'User asking about admission process, requirements, or dates',
        category: 'information'
      },
      
      'fee_inquiry': {
        patterns: [
          'fee', 'fees', 'फीस', 'cost', 'payment', 'tuition',
          'fee structure', 'total fees', 'installment', 'scholarship',
          'financial aid', 'fee payment', 'refund', 'late fee'
        ],
        entities: ['amount', 'course', 'year', 'payment_type'],
        description: 'User asking about fees, payments, or financial matters',
        category: 'information'
      },

      'scholarship_inquiry': {
        patterns: [
          'scholarship', 'छात्रवृत्ति', 'financial aid', 'grant',
          'merit scholarship', 'need based', 'fee waiver',
          'education loan', 'stipend', 'fellowship'
        ],
        entities: ['scholarship_type', 'eligibility', 'amount'],
        description: 'User asking about scholarships or financial assistance',
        category: 'information'
      },

      'timetable_inquiry': {
        patterns: [
          'timetable', 'schedule', 'समय सारिणी', 'class timing',
          'exam schedule', 'academic calendar', 'semester dates',
          'holiday list', 'working days', 'class hours'
        ],
        entities: ['course', 'semester', 'year', 'exam_type'],
        description: 'User asking about schedules, timetables, or academic calendar',
        category: 'information'
      },

      'course_inquiry': {
        patterns: [
          'course', 'कोर्स', 'subjects', 'curriculum', 'syllabus',
          'course details', 'duration', 'specialization', 'branch',
          'degree program', 'certification'
        ],
        entities: ['course_name', 'duration', 'specialization'],
        description: 'User asking about courses, curriculum, or academic programs',
        category: 'information'
      },

      'facility_inquiry': {
        patterns: [
          'facilities', 'सुविधाएं', 'hostel', 'library', 'lab',
          'canteen', 'transport', 'sports', 'wifi', 'campus',
          'placement', 'internship', 'research'
        ],
        entities: ['facility_type', 'location'],
        description: 'User asking about campus facilities and services',
        category: 'information'
      },

      'complaint_report': {
        patterns: [
          'complaint', 'शिकायत', 'problem', 'issue', 'not working',
          'poor service', 'dissatisfied', 'urgent', 'help needed',
          'resolve', 'fix', 'maintenance'
        ],
        entities: ['problem_type', 'urgency', 'location'],
        description: 'User reporting a complaint or requesting help',
        category: 'support'
      },

      'greeting': {
        patterns: [
          'hello', 'हैलो', 'hi', 'namaste', 'नमस्ते', 'good morning',
          'good afternoon', 'good evening', 'hey', 'greetings'
        ],
        entities: [],
        description: 'User greeting or starting conversation',
        category: 'social'
      },

      'thanks': {
        patterns: [
          'thank you', 'धन्यवाद', 'thanks', 'appreciate', 'helpful',
          'great', 'perfect', 'awesome', 'excellent'
        ],
        entities: [],
        description: 'User expressing gratitude or satisfaction',
        category: 'social'
      },

      'general_inquiry': {
        patterns: [
          'what is', 'how to', 'can you', 'please help', 'information',
          'details about', 'tell me about', 'explain', 'clarify'
        ],
        entities: ['topic'],
        description: 'General information request',
        category: 'information'
      }
    };
  }

  /**
   * Initialize entity extraction patterns
   */
  private initializeEntityPatterns(): void {
    this.entityPatterns = {
      'amount': {
        regex: /₹?\s*(\d+(?:,\d+)*(?:\.\d+)?)\s*(rupees?|rs\.?|lakhs?|thousands?)?/gi,
        type: 'money',
        examples: ['₹50,000', 'Rs. 1 lakh', '25000 rupees']
      },
      
      'date': {
        regex: /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})|(\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{2,4})/gi,
        type: 'date',
        examples: ['15/03/2024', '15 March 2024', '31-12-2023']
      },

      'course': {
        regex: /(engineering|medical|commerce|arts|science|law|management|computer science|mechanical|electrical|civil|it|btech|mtech|bsc|msc|ba|ma|mba|phd|diploma)/gi,
        type: 'course',
        examples: ['Engineering', 'Medical', 'B.Tech', 'MBA']
      },

      'year': {
        regex: /(first|second|third|fourth|final)\s+(year|semester)|(\d{1,2})(st|nd|rd|th)?\s+(year|sem|semester)/gi,
        type: 'academic_year',
        examples: ['first year', '2nd semester', 'final year']
      },

      'exam_type': {
        regex: /(jee|neet|cet|gate|cat|mat|entrance|board|cbse|icse|hsc)/gi,
        type: 'exam',
        examples: ['JEE', 'NEET', 'Board exams', 'GATE']
      },

      'email': {
        regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi,
        type: 'contact',
        examples: ['user@example.com', 'student@college.edu']
      },

      'phone': {
        regex: /(\+91[-\s]?)?[6-9]\d{9}/g,
        type: 'contact',
        examples: ['+91 9876543210', '9876543210']
      }
    };
  }

  /**
   * Classify intent from text
   */
  private classifyIntent(text: string, language: string = 'en'): Intent {
    const normalizedText = text.toLowerCase();
    const words = normalizedText.split(/\s+/);
    
    let bestIntent = 'general_inquiry';
    let bestScore = 0;

    // Check each intent pattern
    for (const [intentName, intentData] of Object.entries(this.intents)) {
      let score = 0;
      let matches = 0;

      // Check pattern matches
      for (const pattern of intentData.patterns) {
        if (normalizedText.includes(pattern.toLowerCase())) {
          matches++;
          // Weight longer patterns more
          score += pattern.split(' ').length;
        }
      }

      if (matches > 0) {
        // Calculate confidence based on matches and pattern relevance
        const confidence = (score / Math.max(1, intentData.patterns.length)) * (matches / Math.max(1, words.length));
        
        if (confidence > bestScore) {
          bestScore = confidence;
          bestIntent = intentName;
        }
      }
    }

    // Normalize confidence to 0-1 range
    const normalizedConfidence = Math.min(0.95, Math.max(0.1, bestScore * 2));

    return {
      name: bestIntent,
      confidence: normalizedConfidence,
      description: this.intents[bestIntent]?.description || 'General information request'
    };
  }

  /**
   * Extract entities from text
   */
  private extractEntities(text: string): Entity[] {
    const entities: Entity[] = [];

    for (const [entityName, entityConfig] of Object.entries(this.entityPatterns)) {
      let match;
      while ((match = entityConfig.regex.exec(text)) !== null) {
        entities.push({
          name: entityName,
          value: match[0],
          type: entityConfig.type,
          confidence: 0.8 + Math.random() * 0.15, // 0.8 to 0.95
          startIndex: match.index,
          endIndex: match.index + match[0].length
        });
      }
      // Reset regex lastIndex
      entityConfig.regex.lastIndex = 0;
    }

    // Remove duplicate entities
    return entities.filter((entity, index, self) =>
      index === self.findIndex(e => 
        e.name === entity.name && 
        e.startIndex === entity.startIndex && 
        e.value === entity.value
      )
    );
  }

  /**
   * Analyze sentiment
   */
  private analyzeSentiment(text: string): Sentiment {
    const positiveWords = [
      'good', 'great', 'excellent', 'awesome', 'perfect', 'amazing',
      'helpful', 'thank', 'appreciate', 'love', 'like', 'happy',
      'satisfied', 'pleased', 'wonderful', 'fantastic'
    ];

    const negativeWords = [
      'bad', 'terrible', 'awful', 'hate', 'dislike', 'angry',
      'frustrated', 'disappointed', 'upset', 'problem', 'issue',
      'complaint', 'wrong', 'error', 'fail', 'poor', 'worst'
    ];

    const words = text.toLowerCase().split(/\s+/);
    let positiveScore = 0;
    let negativeScore = 0;

    for (const word of words) {
      if (positiveWords.some(pw => word.includes(pw))) {
        positiveScore++;
      }
      if (negativeWords.some(nw => word.includes(nw))) {
        negativeScore++;
      }
    }

    const totalScore = positiveScore + negativeScore;
    
    if (totalScore === 0) {
      return {
        label: 'neutral',
        confidence: 0.7,
        score: 0
      };
    }

    const score = (positiveScore - negativeScore) / Math.max(1, words.length);
    const absScore = Math.abs(score);
    
    if (score > 0.1) {
      return {
        label: 'positive',
        confidence: Math.min(0.95, 0.6 + absScore),
        score: Math.min(1, score * 3)
      };
    } else if (score < -0.1) {
      return {
        label: 'negative',
        confidence: Math.min(0.95, 0.6 + absScore),
        score: Math.max(-1, score * 3)
      };
    } else {
      return {
        label: 'neutral',
        confidence: 0.8,
        score: score
      };
    }
  }

  /**
   * Detect language (simplified)
   */
  private detectLanguage(text: string): string {
    // Simple language detection based on character patterns
    const hindiPattern = /[\u0900-\u097F]/;
    const englishPattern = /[a-zA-Z]/;

    if (hindiPattern.test(text)) {
      return 'hi';
    } else if (englishPattern.test(text)) {
      return 'en';
    }
    
    return 'en'; // default to English
  }

  /**
   * Process text with NLU
   */
  async processText(request: NLURequest): Promise<NLUResponse> {
    const startTime = Date.now();
    const processingSteps: string[] = [];

    try {
      processingSteps.push('Text preprocessing started');
      
      const text = request.text.trim();
      const detectedLanguage = request.language || this.detectLanguage(text);
      
      processingSteps.push(`Language detected: ${detectedLanguage}`);

      // Intent classification
      processingSteps.push('Intent classification started');
      const intent = this.classifyIntent(text, detectedLanguage);
      processingSteps.push(`Intent classified: ${intent.name} (confidence: ${intent.confidence.toFixed(3)})`);

      // Entity extraction
      processingSteps.push('Entity extraction started');
      const entities = this.extractEntities(text);
      processingSteps.push(`Extracted ${entities.length} entities`);

      // Sentiment analysis
      processingSteps.push('Sentiment analysis started');
      const sentiment = this.analyzeSentiment(text);
      processingSteps.push(`Sentiment: ${sentiment.label} (score: ${sentiment.score.toFixed(3)})`);

      const tokenCount = text.split(/\s+/).length;
      processingSteps.push('NLU processing completed');

      return {
        intent,
        entities,
        sentiment,
        language: detectedLanguage,
        processingTime: Date.now() - startTime,
        metadata: {
          textLength: text.length,
          tokenCount,
          processingSteps
        }
      };

    } catch (error) {
      logger.error('Error in NLU processing', error);
      processingSteps.push(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      return {
        intent: {
          name: 'error',
          confidence: 0,
          description: 'Error processing request'
        },
        entities: [],
        sentiment: {
          label: 'neutral',
          confidence: 0,
          score: 0
        },
        language: request.language || 'en',
        processingTime: Date.now() - startTime,
        metadata: {
          textLength: request.text.length,
          tokenCount: request.text.split(/\s+/).length,
          processingSteps
        }
      };
    }
  }

  /**
   * Get supported intents
   */
  getSupportedIntents(): Record<string, any> {
    const intentSummary: Record<string, any> = {};
    
    for (const [name, config] of Object.entries(this.intents)) {
      intentSummary[name] = {
        description: config.description,
        category: config.category,
        entityTypes: config.entities,
        examplePatterns: config.patterns.slice(0, 3)
      };
    }
    
    return intentSummary;
  }

  /**
   * Get service statistics
   */
  getServiceInfo() {
    const categoryStats = Object.values(this.intents).reduce((acc, intent) => {
      acc[intent.category] = (acc[intent.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      status: 'active',
      version: '1.2.0',
      intentsCount: Object.keys(this.intents).length,
      entityTypesCount: Object.keys(this.entityPatterns).length,
      supportedLanguages: ['en', 'hi'],
      categoriesCount: Object.keys(categoryStats).length,
      categoryBreakdown: categoryStats,
      capabilities: [
        'Intent classification',
        'Entity extraction',
        'Sentiment analysis',
        'Language detection',
        'Multi-language support'
      ],
      lastUpdated: new Date().toISOString()
    };
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      const testResult = await this.processText({
        text: 'Hello, I want to know about admission fees.'
      });
      
      return testResult.intent.confidence > 0 && testResult.processingTime < 1000;
    } catch (error) {
      logger.error('NLU health check failed', error);
      return false;
    }
  }
}