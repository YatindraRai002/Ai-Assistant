import OpenAI from 'openai';
import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';
import { RAGService } from './ragService';
import { TranslationService } from './translationService';
import { VoiceService } from './voiceService';

const prisma = new PrismaClient();

export interface ProcessMessageData {
  content: string;
  type: string;
  language: string;
  sessionId: string;
  institutionId: string;
  userId?: string;
}

export interface AIResponse {
  content: string;
  confidence: number;
  source: string;
  isEscalated: boolean;
  suggestedActions?: string[];
}

interface RagResponse {
  answer: string;
  escalate: boolean;
  reason: string | null;
  sources: Array<{ n: number; title: string; page: number; version?: string | null }>;
  top_score: number;
}

export class AIService {
  private openai: OpenAI;
  private ragService: RAGService;
  private translationService: TranslationService;
  private voiceService: VoiceService;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.startsWith('demo-key-')) {
      // Create a mock client for demo purposes
      this.openai = {
        chat: {
          completions: {
            create: async () => ({
              choices: [{
                message: {
                  content: 'This is a demo response. Please configure your OpenAI API key.'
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
    this.ragService = new RAGService();
    this.translationService = new TranslationService();
    this.voiceService = new VoiceService();
  }

  /**
   * Process a user message and generate AI response
   */
  async processMessage(data: ProcessMessageData): Promise<AIResponse> {
    try {
      logger.info(`Processing message: ${data.content.substring(0, 100)}...`);

      const ragResponse = await this.askRagService(data);
      if (ragResponse) {
        return {
          content: ragResponse.answer,
          confidence: ragResponse.top_score,
          source: ragResponse.sources.length ? 'rag' : 'rag_escalation',
          isEscalated: ragResponse.escalate,
          suggestedActions: ragResponse.escalate ? ['Contact staff', 'Schedule meeting'] : undefined
        };
      }

      // Handle voice messages
      if (data.type === 'voice') {
        const transcribedText = await this.voiceService.speechToText(data.content);
        data.content = transcribedText;
        data.type = 'text';
      }

      // Translate to English for processing if needed
      let processedContent = data.content;
      if (data.language !== 'en') {
        processedContent = await this.translationService.translateText(
          data.content,
          data.language,
          'en'
        );
      }

      // Get relevant context using RAG
      const context = await this.ragService.getRelevantContext({
        query: processedContent,
        institutionId: data.institutionId,
        language: data.language
      });

      // Determine if escalation is needed
      const shouldEscalate = await this.shouldEscalate(processedContent, context);

      if (shouldEscalate) {
        return {
          content: await this.getEscalationMessage(data.language),
          confidence: 0.8,
          source: 'escalation',
          isEscalated: true,
          suggestedActions: ['Contact staff', 'Schedule meeting']
        };
      }

      // Generate AI response
      const response = await this.generateResponse({
        userMessage: processedContent,
        context,
        language: data.language,
        institutionId: data.institutionId
      });

      // Translate response back to user's language if needed
      let finalContent = response.content;
      if (data.language !== 'en') {
        finalContent = await this.translationService.translateText(
          response.content,
          'en',
          data.language
        );
      }

      return {
        content: finalContent,
        confidence: response.confidence,
        source: response.source,
        isEscalated: false,
        suggestedActions: response.suggestedActions
      };

    } catch (error) {
      logger.error('Error processing message:', error);
      
      // Return fallback response
      return {
        content: await this.getFallbackMessage(data.language),
        confidence: 0.3,
        source: 'fallback',
        isEscalated: false
      };
    }
  }

  private async askRagService(data: ProcessMessageData): Promise<RagResponse | null> {
    const ragUrl = process.env.RAG_SERVICE_URL;
    if (!ragUrl || data.type !== 'text') return null;

    try {
      const response = await fetch(`${ragUrl.replace(/\/$/, '')}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenant_id: data.institutionId, question: data.content })
      });

      if (!response.ok) {
        logger.warn(`RAG service returned HTTP ${response.status}`);
        return null;
      }

      return await response.json() as RagResponse;
    } catch (error) {
      logger.warn('RAG service unavailable; using the existing fallback path', error);
      return null;
    }
  }

  /**
   * Generate AI response using OpenAI
   */
  private async generateResponse(data: {
    userMessage: string;
    context: any[];
    language: string;
    institutionId: string;
  }): Promise<AIResponse> {
    try {
      // Get institution context
      const institution = await prisma.institution.findUnique({
        where: { id: data.institutionId },
        include: {
          faqs: {
            where: { isActive: true },
            take: 10
          }
        }
      });

      // Build context string
      const contextString = data.context
        .map(item => `${item.title || item.question}: ${item.content || item.answer}`)
        .join('\n\n');

      const faqContext = institution?.faqs
        .map(faq => `Q: ${faq.question}\nA: ${faq.answer}`)
        .join('\n\n') || '';

      const systemPrompt = `You are an AI assistant for ${institution?.name || 'an academic institution'}. 
You help students and parents with questions about admissions, fees, scholarships, timetables, and other academic matters.

Context from knowledge base:
${contextString}

Frequently Asked Questions:
${faqContext}

Instructions:
1. Provide accurate, helpful responses based on the context above
2. If you don't have enough information, ask for clarification
3. Be friendly and professional
4. If the question is complex or requires human intervention, suggest escalation
5. Provide specific, actionable information when possible
6. If asking about documents or forms, provide guidance on where to find them

Respond in a helpful, conversational tone. Keep responses concise but informative.`;

      const completion = await this.openai.chat.completions.create({
        model: process.env.DEFAULT_MODEL || 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: data.userMessage }
        ],
        max_tokens: parseInt(process.env.MAX_TOKENS || '1000'),
        temperature: parseFloat(process.env.TEMPERATURE || '0.7'),
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      });

      const response = completion.choices[0]?.message?.content || 'I apologize, but I cannot process your request at the moment.';

      // Calculate confidence based on context relevance
      const confidence = this.calculateConfidence(data.context, data.userMessage);

      return {
        content: response,
        confidence,
        source: 'ai_generated',
        isEscalated: false,
        suggestedActions: this.getSuggestedActions(data.userMessage)
      };

    } catch (error) {
      logger.error('Error generating AI response:', error);
      throw error;
    }
  }

  /**
   * Determine if a query should be escalated to human staff
   */
  private async shouldEscalate(message: string, context: any[]): Promise<boolean> {
    try {
      // Check for escalation keywords
      const escalationKeywords = [
        'complaint', 'problem', 'issue', 'error', 'bug', 'broken',
        'urgent', 'emergency', 'immediately', 'asap',
        'not working', 'doesn\'t work', 'failed', 'failure',
        'human', 'staff', 'manager', 'supervisor', 'help me',
        'complex', 'complicated', 'detailed', 'specific case'
      ];

      const lowerMessage = message.toLowerCase();
      const hasEscalationKeywords = escalationKeywords.some(keyword => 
        lowerMessage.includes(keyword)
      );

      // Check context relevance
      const hasRelevantContext = context.length > 0 && context.some(item => 
        item.score && item.score > 0.7
      );

      // If no relevant context and has escalation keywords, escalate
      if (!hasRelevantContext && hasEscalationKeywords) {
        return true;
      }

      // Check for complex queries that might need human intervention
      const complexQueryPatterns = [
        /personal information/i,
        /financial aid/i,
        /special circumstances/i,
        /appeal/i,
        /exception/i,
        /override/i
      ];

      const isComplexQuery = complexQueryPatterns.some(pattern => 
        pattern.test(message)
      );

      return isComplexQuery && !hasRelevantContext;

    } catch (error) {
      logger.error('Error checking escalation:', error);
      return false;
    }
  }

  /**
   * Calculate confidence score based on context relevance
   */
  private calculateConfidence(context: any[], userMessage: string): number {
    if (context.length === 0) {
      return 0.3; // Low confidence without context
    }

    // Calculate average relevance score
    const avgScore = context.reduce((sum, item) => sum + (item.score || 0), 0) / context.length;
    
    // Boost confidence if we have multiple relevant sources
    const sourceBoost = Math.min(context.length * 0.1, 0.3);
    
    return Math.min(avgScore + sourceBoost, 1.0);
  }

  /**
   * Get suggested actions based on user message
   */
  private getSuggestedActions(message: string): string[] {
    const lowerMessage = message.toLowerCase();
    const actions: string[] = [];

    if (lowerMessage.includes('admission') || lowerMessage.includes('apply')) {
      actions.push('View admission requirements', 'Check application deadlines');
    }

    if (lowerMessage.includes('fee') || lowerMessage.includes('payment')) {
      actions.push('View fee structure', 'Check payment methods');
    }

    if (lowerMessage.includes('scholarship') || lowerMessage.includes('financial aid')) {
      actions.push('Browse scholarships', 'Check eligibility criteria');
    }

    if (lowerMessage.includes('timetable') || lowerMessage.includes('schedule')) {
      actions.push('View class schedule', 'Check exam dates');
    }

    if (lowerMessage.includes('contact') || lowerMessage.includes('help')) {
      actions.push('Contact support', 'Schedule meeting');
    }

    return actions.slice(0, 3); // Limit to 3 actions
  }

  /**
   * Get escalation message in user's language
   */
  private async getEscalationMessage(language: string): Promise<string> {
    const messages = {
      en: "I understand your concern. Let me connect you with our support staff who can provide more detailed assistance.",
      hi: "मैं आपकी चिंता समझता हूं। मैं आपको हमारे सहायता कर्मचारियों से जोड़ता हूं जो अधिक विस्तृत सहायता प्रदान कर सकते हैं।",
      ta: "உங்கள் கவலையை நான் புரிந்துகொள்கிறேன். மேலும் விரிவான உதவியை வழங்கக்கூடிய எங்கள் ஆதரவு ஊழியர்களுடன் உங்களை இணைக்கிறேன்.",
      te: "మీ ఆందోళనను నేను అర్థం చేసుకుంటున్నాను. మరింత వివరణాత్మక సహాయం అందించగల మా మద్దతు సిబ్బందితో మిమ్మల్ని కనెక్ట్ చేస్తాను.",
      kn: "ನಿಮ್ಮ ಕಾಳಜಿಯನ್ನು ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ. ಹೆಚ್ಚು ವಿವರವಾದ ಸಹಾಯವನ್ನು ನೀಡಬಹುದಾದ ನಮ್ಮ ಬೆಂಬಲ ಸಿಬ್ಬಂದಿಯೊಂದಿಗೆ ನಿಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸುತ್ತೇನೆ.",
      ml: "നിങ്ങളുടെ ആശങ്ക ഞാൻ മനസ്സിലാക്കുന്നു. കൂടുതൽ വിശദമായ സഹായം നൽകാൻ കഴിയുന്ന ഞങ്ങളുടെ പിന്തുണ സ്റ്റാഫുമായി നിങ്ങളെ ബന്ധിപ്പിക്കുന്നു.",
      bn: "আমি আপনার উদ্বেগ বুঝতে পারছি। আমি আপনাকে আমাদের সহায়তা কর্মীদের সাথে সংযুক্ত করছি যারা আরও বিস্তারিত সহায়তা প্রদান করতে পারেন।",
      gu: "હું તમારી ચિંતા સમજું છું. હું તમને અમારા સહાયતા કર્મચારીઓ સાથે જોડું છું જે વધુ વિગતવાર સહાયતા પ્રદાન કરી શકે છે।",
      mr: "मी तुमची चिंता समजतो. मी तुम्हाला आमच्या सहायता कर्मचाऱ्यांशी जोडतो जे अधिक तपशीलवार सहायता प्रदान करू शकतात।",
      pa: "ਮੈਂ ਤੁਹਾਡੀ ਚਿੰਤਾ ਸਮਝਦਾ ਹਾਂ। ਮੈਂ ਤੁਹਾਨੂੰ ਸਾਡੇ ਸਹਾਇਤਾ ਸਟਾਫ ਨਾਲ ਜੋੜਦਾ ਹਾਂ ਜੋ ਵਧੇਰੇ ਵਿਸਤ੍ਰਿਤ ਸਹਾਇਤਾ ਪ੍ਰਦਾਨ ਕਰ ਸਕਦੇ ਹਨ।"
    };

    return messages[language as keyof typeof messages] || messages.en;
  }

  /**
   * Get fallback message in user's language
   */
  private async getFallbackMessage(language: string): Promise<string> {
    const messages = {
      en: "I apologize, but I'm having trouble processing your request right now. Please try rephrasing your question or contact our support team for assistance.",
      hi: "मुझे खेद है, लेकिन मुझे आपके अनुरोध को संसाधित करने में अभी कठिनाई हो रही है। कृपया अपना प्रश्न फिर से बताएं या सहायता के लिए हमारी सहायता टीम से संपर्क करें।",
      ta: "மன்னிக்கவும், ஆனால் இப்போது உங்கள் கோரிக்கையை செயலாக்குவதில் எனக்கு சிக்கல் உள்ளது. தயவுசெய்து உங்கள் கேள்வியை மீண்டும் வெளிப்படுத்தவும் அல்லது உதவிக்காக எங்கள் ஆதரவு குழுவைத் தொடர்பு கொள்ளவும்।",
      te: "క్షమించండి, కానీ ప్రస్తుతం మీ అభ్యర్థనను ప్రాసెస్ చేయడంలో నాకు ఇబ్బంది ఉంది. దయచేసి మీ ప్రశ్నను తిరిగి రూపొందించండి లేదా సహాయం కోసం మా మద్దతు బృందాన్ని సంప్రదించండి।",
      kn: "ಕ್ಷಮಿಸಿ, ಆದರೆ ಪ್ರಸ್ತುತ ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲು ನನಗೆ ತೊಂದರೆ ಇದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಮತ್ತೆ ಹೇಳಿ ಅಥವಾ ಸಹಾಯಕ್ಕಾಗಿ ನಮ್ಮ ಬೆಂಬಲ ತಂಡವನ್ನು ಸಂಪರ್ಕಿಸಿ।",
      ml: "ക്ഷമിക്കണം, പക്ഷേ ഇപ്പോൾ നിങ്ങളുടെ അഭ്യർത്ഥന പ്രോസസ്സ് ചെയ്യുന്നതിൽ എനിക്ക് പ്രശ്നമുണ്ട്. ദയവായി നിങ്ങളുടെ ചോദ്യം വീണ്ടും പ്രകടിപ്പിക്കുക അല്ലെങ്കിൽ സഹായത്തിനായി ഞങ്ങളുടെ പിന്തുണ ടീമിനെ സമീപിക്കുക।",
      bn: "আমি দুঃখিত, কিন্তু এখনই আপনার অনুরোধ প্রক্রিয়াকরণে আমার সমস্যা হচ্ছে। অনুগ্রহ করে আপনার প্রশ্নটি আবার বলুন অথবা সহায়তার জন্য আমাদের সহায়তা দলের সাথে যোগাযোগ করুন।",
      gu: "હું માફી માંગું છું, પરંતુ હમણાં તમારી વિનંતીને પ્રક્રિયા કરવામાં મને મુશ્કેલી આવી રહી છે. કૃપા કરીને તમારો પ્રશ્ન ફરીથી કહો અથવા સહાયતા માટે અમારી સહાયતા ટીમનો સંપર્ક કરો।",
      mr: "माफ करा, पण सध्या तुमच्या विनंतीची प्रक्रिया करताना मला अडचण येत आहे. कृपया तुमचा प्रश्न पुन्हा सांगा किंवा मदतीसाठी आमच्या सहायता संघाशी संपर्क साधा।",
      pa: "ਮੈਂ ਮੁਆਫੀ ਮੰਗਦਾ ਹਾਂ, ਪਰ ਹੁਣ ਤੁਹਾਡੀ ਬੇਨਤੀ ਨੂੰ ਪ੍ਰਕਿਰਿਆ ਕਰਨ ਵਿੱਚ ਮੈਨੂੰ ਮੁਸ਼ਕਲ ਆ ਰਹੀ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ ਸਵਾਲ ਦੁਬਾਰਾ ਕਹੋ ਜਾਂ ਸਹਾਇਤਾ ਲਈ ਸਾਡੀ ਸਹਾਇਤਾ ਟੀਮ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।"
    };

    return messages[language as keyof typeof messages] || messages.en;
  }

  /**
   * Initialize AI services
   */
  async initialize(): Promise<void> {
    try {
      await this.ragService.initialize();
      await this.translationService.initialize();
      await this.voiceService.initialize();
      
      logger.info('AI services initialized successfully');
    } catch (error) {
      logger.error('Error initializing AI services:', error);
      throw error;
    }
  }
}
