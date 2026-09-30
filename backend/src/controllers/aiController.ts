import { Request, Response } from 'express';
import { logger } from '@/utils/logger';
import { AIService } from '@/services/aiService';
import { TranslationService } from '@/services/translationService';
import { VoiceService } from '@/services/voiceService';

export class AIController {
  private aiService: AIService;
  private translationService: TranslationService;
  private voiceService: VoiceService;

  constructor() {
    this.aiService = new AIService();
    this.translationService = new TranslationService();
    this.voiceService = new VoiceService();
  }

  /**
   * Process AI request
   */
  async processRequest(req: Request, res: Response) {
    try {
      const { content, type, language, institutionId } = req.body;

      const result = await this.aiService.processMessage({
        content,
        type,
        language,
        sessionId: 'temp-session', // This would come from the request
        institutionId: institutionId || 'default',
        userId: undefined
      });

      res.json({
        success: true,
        data: result
      });

    } catch (error) {
      logger.error('Error processing AI request:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to process AI request',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get AI service status
   */
  async getStatus(req: Request, res: Response) {
    try {
      const status = {
        aiService: 'healthy',
        translationService: 'healthy',
        voiceService: 'healthy',
        models: {
          default: process.env.DEFAULT_MODEL || 'gpt-3.5-turbo',
          embedding: process.env.EMBEDDING_MODEL || 'text-embedding-ada-002',
          speechToText: process.env.SPEECH_TO_TEXT_MODEL || 'whisper-1'
        },
        supportedLanguages: this.translationService.getSupportedLanguages(),
        supportedVoices: this.voiceService.getSupportedLanguages()
      };

      res.json({
        success: true,
        data: { status }
      });

    } catch (error) {
      logger.error('Error getting AI status:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get AI status',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Translate text
   */
  async translateText(req: Request, res: Response) {
    try {
      const { text, sourceLanguage, targetLanguage } = req.body;

      const translatedText = await this.translationService.translateText(
        text,
        sourceLanguage,
        targetLanguage
      );

      res.json({
        success: true,
        data: {
          originalText: text,
          translatedText,
          sourceLanguage,
          targetLanguage
        }
      });

    } catch (error) {
      logger.error('Error translating text:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to translate text',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Detect language
   */
  async detectLanguage(req: Request, res: Response) {
    try {
      const { text } = req.body;

      const detection = await this.translationService.detectLanguage(text);

      res.json({
        success: true,
        data: detection
      });

    } catch (error) {
      logger.error('Error detecting language:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to detect language',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Text to speech
   */
  async textToSpeech(req: Request, res: Response) {
    try {
      const { text, language, voice, speed } = req.body;

      const audioBuffer = await this.voiceService.textToSpeech({
        text,
        language,
        voice,
        speed
      });

      // Set appropriate headers for audio response
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', audioBuffer.length);
      res.setHeader('Content-Disposition', 'inline; filename="speech.mp3"');

      res.send(audioBuffer);

    } catch (error) {
      logger.error('Error generating text-to-speech:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to generate speech',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Speech to text
   */
  async speechToText(req: Request, res: Response) {
    try {
      const { audioData, language, format } = req.body;

      // Convert base64 audio data to buffer
      const audioBuffer = Buffer.from(audioData, 'base64');

      const transcribedText = await this.voiceService.speechToTextFromBuffer(
        audioBuffer,
        language
      );

      res.json({
        success: true,
        data: {
          transcribedText,
          language,
          confidence: 0.9 // This would come from the actual service
        }
      });

    } catch (error) {
      logger.error('Error converting speech to text:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to transcribe speech',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get supported languages
   */
  async getSupportedLanguages(req: Request, res: Response) {
    try {
      const languages = this.translationService.getSupportedLanguages();
      const languageNames = languages.map(code => ({
        code,
        name: this.translationService.getLanguageName(code)
      }));

      res.json({
        success: true,
        data: { languages: languageNames }
      });

    } catch (error) {
      logger.error('Error getting supported languages:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get supported languages',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get supported voices
   */
  async getSupportedVoices(req: Request, res: Response) {
    try {
      const { language } = req.body;
      const targetLanguage = language || 'en';

      const voices = this.voiceService.getSupportedVoices(targetLanguage);
      const voiceSettings = this.voiceService.getVoiceSettings(targetLanguage);

      res.json({
        success: true,
        data: {
          language: targetLanguage,
          voices,
          defaultVoice: voiceSettings.voice,
          defaultSpeed: voiceSettings.speed
        }
      });

    } catch (error) {
      logger.error('Error getting supported voices:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get supported voices',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Health check
   */
  async healthCheck(req: Request, res: Response) {
    try {
      const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        services: {
          aiService: 'healthy',
          translationService: 'healthy',
          voiceService: 'healthy'
        },
        version: '1.0.0'
      };

      res.json({
        success: true,
        data: { health }
      });

    } catch (error) {
      logger.error('Error in health check:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Health check failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }
}
