import { logger } from '@/utils/logger';

export interface TranslationOptions {
  sourceLanguage: string;
  targetLanguage: string;
  text: string;
}

export interface LanguageDetectionResult {
  language: string;
  confidence: number;
}

export class TranslationService {
  private supportedLanguages: string[];
  private languageNames: Record<string, string>;

  constructor() {
    this.supportedLanguages = [
      'en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'gu', 'mr', 'pa'
    ];

    this.languageNames = {
      'en': 'English',
      'hi': 'Hindi',
      'ta': 'Tamil',
      'te': 'Telugu',
      'kn': 'Kannada',
      'ml': 'Malayalam',
      'bn': 'Bengali',
      'gu': 'Gujarati',
      'mr': 'Marathi',
      'pa': 'Punjabi'
    };
  }

  /**
   * Initialize the translation service
   */
  async initialize(): Promise<void> {
    try {
      // Initialize translation service
      // In production, this would connect to Google Translate API, Azure Translator, etc.
      logger.info('Translation service initialized');
    } catch (error) {
      logger.error('Error initializing translation service:', error);
      throw error;
    }
  }

  /**
   * Translate text from source language to target language
   */
  async translateText(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<string> {
    try {
      // If source and target languages are the same, return original text
      if (sourceLanguage === targetLanguage) {
        return text;
      }

      // Validate languages
      if (!this.isLanguageSupported(sourceLanguage) || !this.isLanguageSupported(targetLanguage)) {
        logger.warn(`Unsupported language pair: ${sourceLanguage} -> ${targetLanguage}`);
        return text;
      }

      // For development, return mock translations
      // In production, integrate with actual translation API
      if (process.env.NODE_ENV === 'development') {
        return this.getMockTranslation(text, sourceLanguage, targetLanguage);
      }

      // Use Google Translate API or other service
      return await this.translateWithAPI(text, sourceLanguage, targetLanguage);

    } catch (error) {
      logger.error('Error translating text:', error);
      return text; // Return original text on error
    }
  }

  /**
   * Detect the language of the given text
   */
  async detectLanguage(text: string): Promise<LanguageDetectionResult> {
    try {
      // Simple language detection based on character patterns
      // In production, use a proper language detection service
      
      const detection = this.detectLanguageByPattern(text);
      
      logger.info(`Detected language: ${detection.language} (confidence: ${detection.confidence})`);
      return detection;

    } catch (error) {
      logger.error('Error detecting language:', error);
      return { language: 'en', confidence: 0.5 };
    }
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): string[] {
    return [...this.supportedLanguages];
  }

  /**
   * Get language name from code
   */
  getLanguageName(languageCode: string): string {
    return this.languageNames[languageCode] || languageCode;
  }

  /**
   * Check if language is supported
   */
  isLanguageSupported(languageCode: string): boolean {
    return this.supportedLanguages.includes(languageCode);
  }

  /**
   * Translate text using external API
   */
  private async translateWithAPI(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<string> {
    try {
      // Example using Google Translate API
      if (process.env.GOOGLE_TRANSLATE_API_KEY) {
        const { Translate } = require('@google-cloud/translate').v2;
        const translate = new Translate({
          key: process.env.GOOGLE_TRANSLATE_API_KEY
        });

        const [translation] = await translate.translate(text, {
          from: sourceLanguage,
          to: targetLanguage
        });

        return translation;
      }

      // Fallback to mock translation
      return this.getMockTranslation(text, sourceLanguage, targetLanguage);

    } catch (error) {
      logger.error('Error with translation API:', error);
      return this.getMockTranslation(text, sourceLanguage, targetLanguage);
    }
  }

  /**
   * Get mock translation for development
   */
  private getMockTranslation(
    text: string,
    sourceLanguage: string,
    targetLanguage: string
  ): string {
    // Simple mock translations for development
    const mockTranslations: Record<string, Record<string, string>> = {
      'en': {
        'hi': `[Hindi] ${text}`,
        'ta': `[Tamil] ${text}`,
        'te': `[Telugu] ${text}`,
        'kn': `[Kannada] ${text}`,
        'ml': `[Malayalam] ${text}`,
        'bn': `[Bengali] ${text}`,
        'gu': `[Gujarati] ${text}`,
        'mr': `[Marathi] ${text}`,
        'pa': `[Punjabi] ${text}`
      },
      'hi': {
        'en': `[English] ${text}`,
        'ta': `[Tamil] ${text}`,
        'te': `[Telugu] ${text}`,
        'kn': `[Kannada] ${text}`,
        'ml': `[Malayalam] ${text}`,
        'bn': `[Bengali] ${text}`,
        'gu': `[Gujarati] ${text}`,
        'mr': `[Marathi] ${text}`,
        'pa': `[Punjabi] ${text}`
      }
    };

    // Add more language pairs as needed
    const commonTranslations: Record<string, string> = {
      'What are the admission requirements?': {
        'hi': 'प्रवेश आवश्यकताएं क्या हैं?',
        'ta': 'சேர்க்கை தேவைகள் என்ன?',
        'te': 'ప్రవేశ అవసరాలు ఏమిటి?',
        'kn': 'ಪ್ರವೇಶ ಅವಶ್ಯಕತೆಗಳು ಯಾವುವು?',
        'ml': 'പ്രവേശന ആവശ്യകതകൾ എന്താണ്?',
        'bn': 'ভর্তির প্রয়োজনীয়তা কী?',
        'gu': 'પ્રવેશની જરૂરિયાતો શું છે?',
        'mr': 'प्रवेश आवश्यकता काय आहेत?',
        'pa': 'ਦਾਖਲੇ ਦੀਆਂ ਜ਼ਰੂਰਤਾਂ ਕੀ ਹਨ?'
      },
      'What are the fee details?': {
        'hi': 'शुल्क विवरण क्या है?',
        'ta': 'கட்டண விவரங்கள் என்ன?',
        'te': 'ఫీజు వివరాలు ఏమిటి?',
        'kn': 'ಶುಲ್ಕದ ವಿವರಗಳು ಯಾವುವು?',
        'ml': 'ഫീസ് വിശദാംശങ്ങൾ എന്താണ്?',
        'bn': 'ফি বিস্তারিত কী?',
        'gu': 'ફીની વિગતો શું છે?',
        'mr': 'फीचे तपशील काय आहेत?',
        'pa': 'ਫੀ ਦੇ ਵੇਰਵੇ ਕੀ ਹਨ?'
      },
      'Show me the timetable': {
        'hi': 'मुझे समय सारणी दिखाएं',
        'ta': 'கால அட்டவணையைக் காட்டுங்கள்',
        'te': 'కాల పట్టికను చూపించండి',
        'kn': 'ಕಾಲ ಪಟ್ಟಿಯನ್ನು ತೋರಿಸಿ',
        'ml': 'സമയ പട്ടിക കാണിക്കുക',
        'bn': 'সময়সূচী দেখান',
        'gu': 'સમયપત્રક બતાવો',
        'mr': 'वेळापत्रक दाखवा',
        'pa': 'ਸਮਾਂ ਸਾਰਣੀ ਦਿਖਾਓ'
      },
      'What scholarships are available?': {
        'hi': 'कौन सी छात्रवृत्ति उपलब्ध है?',
        'ta': 'எந்த உதவித்தொகைகள் கிடைக்கின்றன?',
        'te': 'ఏ స్కాలర్షిప్లు అందుబాటులో ఉన్నాయి?',
        'kn': 'ಯಾವ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಲಭ್ಯವಿವೆ?',
        'ml': 'ഏത് സ്കോളർഷിപ്പുകൾ ലഭ്യമാണ്?',
        'bn': 'কোন বৃত্তি পাওয়া যায়?',
        'gu': 'કઈ સ્કોલરશિપ ઉપલબ્ધ છે?',
        'mr': 'कोणत्या शिष्यवृत्त्या उपलब्ध आहेत?',
        'pa': 'ਕਿਹੜੀਆਂ ਸਕਾਲਰਸ਼ਿਪਾਂ ਉਪਲਬਧ ਹਨ?'
      }
    };

    // Check for common phrases first
    if (commonTranslations[text] && commonTranslations[text][targetLanguage]) {
      return commonTranslations[text][targetLanguage];
    }

    // Return mock translation
    return mockTranslations[sourceLanguage]?.[targetLanguage] || text;
  }

  /**
   * Detect language by character patterns
   */
  private detectLanguageByPattern(text: string): LanguageDetectionResult {
    try {
      // Simple pattern-based language detection
      const patterns = {
        'hi': /[\u0900-\u097F]/g, // Devanagari script
        'ta': /[\u0B80-\u0BFF]/g, // Tamil script
        'te': /[\u0C00-\u0C7F]/g, // Telugu script
        'kn': /[\u0C80-\u0CFF]/g, // Kannada script
        'ml': /[\u0D00-\u0D7F]/g, // Malayalam script
        'bn': /[\u0980-\u09FF]/g, // Bengali script
        'gu': /[\u0A80-\u0AFF]/g, // Gujarati script
        'mr': /[\u0900-\u097F]/g, // Devanagari script (same as Hindi)
        'pa': /[\u0A00-\u0A7F]/g, // Gurmukhi script
        'en': /[a-zA-Z]/g // Latin script
      };

      let maxMatches = 0;
      let detectedLanguage = 'en';
      let confidence = 0.5;

      for (const [lang, pattern] of Object.entries(patterns)) {
        const matches = text.match(pattern);
        const matchCount = matches ? matches.length : 0;
        
        if (matchCount > maxMatches) {
          maxMatches = matchCount;
          detectedLanguage = lang;
          confidence = Math.min(0.9, matchCount / text.length * 10);
        }
      }

      // If no specific script matches, default to English
      if (maxMatches === 0) {
        detectedLanguage = 'en';
        confidence = 0.3;
      }

      return { language: detectedLanguage, confidence };
    } catch (error) {
      logger.error('Error in pattern-based language detection:', error);
      return { language: 'en', confidence: 0.3 };
    }
  }

  /**
   * Batch translate multiple texts
   */
  async batchTranslate(
    texts: string[],
    sourceLanguage: string,
    targetLanguage: string
  ): Promise<string[]> {
    try {
      const translations = await Promise.all(
        texts.map(text => this.translateText(text, sourceLanguage, targetLanguage))
      );

      return translations;
    } catch (error) {
      logger.error('Error in batch translation:', error);
      return texts; // Return original texts on error
    }
  }

  /**
   * Get language-specific formatting
   */
  getLanguageFormatting(languageCode: string): {
    direction: 'ltr' | 'rtl';
    fontFamily: string;
    fontSize: string;
  } {
    const formatting: Record<string, any> = {
      'en': { direction: 'ltr', fontFamily: 'Arial, sans-serif', fontSize: '14px' },
      'hi': { direction: 'ltr', fontFamily: 'Noto Sans Devanagari, sans-serif', fontSize: '14px' },
      'ta': { direction: 'ltr', fontFamily: 'Noto Sans Tamil, sans-serif', fontSize: '14px' },
      'te': { direction: 'ltr', fontFamily: 'Noto Sans Telugu, sans-serif', fontSize: '14px' },
      'kn': { direction: 'ltr', fontFamily: 'Noto Sans Kannada, sans-serif', fontSize: '14px' },
      'ml': { direction: 'ltr', fontFamily: 'Noto Sans Malayalam, sans-serif', fontSize: '14px' },
      'bn': { direction: 'ltr', fontFamily: 'Noto Sans Bengali, sans-serif', fontSize: '14px' },
      'gu': { direction: 'ltr', fontFamily: 'Noto Sans Gujarati, sans-serif', fontSize: '14px' },
      'mr': { direction: 'ltr', fontFamily: 'Noto Sans Devanagari, sans-serif', fontSize: '14px' },
      'pa': { direction: 'ltr', fontFamily: 'Noto Sans Gurmukhi, sans-serif', fontSize: '14px' }
    };

    return formatting[languageCode] || formatting['en'];
  }
}
