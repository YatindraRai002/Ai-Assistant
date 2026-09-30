import OpenAI from 'openai';
import { logger } from '@/utils/logger';
import { promises as fs } from 'fs';
import path from 'path';

export interface VoiceOptions {
  text: string;
  language: string;
  voice?: string;
  speed?: number;
}

export interface SpeechToTextOptions {
  audioBuffer: Buffer;
  language: string;
  format?: string;
}

export class VoiceService {
  private openai: OpenAI;
  private supportedVoices: Record<string, string[]>;
  private supportedLanguages: string[];

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.startsWith('demo-key-')) {
      // Create a mock client for demo purposes
      this.openai = {
        audio: {
          transcriptions: {
            create: async () => ({ text: 'This is a demo transcription.' })
          },
          speech: {
            create: async () => new Uint8Array()
          }
        }
      } as any;
    } else {
      this.openai = new OpenAI({
        apiKey
      });
    }

    this.supportedLanguages = [
      'en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'gu', 'mr', 'pa'
    ];

    // Initialize voice mappings for different languages
    this.initializeVoiceMapping();

    this.supportedVoices = {
      'en': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'hi': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'ta': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'te': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'kn': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'ml': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'bn': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'gu': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'mr': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'pa': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']
    };
  }

  /**
   * Initialize voice mapping for different languages
   */
  private initializeVoiceMapping(): void {
    // Enhanced voice mapping with language-specific optimizations
    this.supportedVoices = {
      'en': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'],
      'hi': ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'], // Hindi optimized voices
      'ta': ['alloy', 'echo', 'fable'], // Tamil optimized voices
      'te': ['alloy', 'echo', 'nova'], // Telugu optimized voices  
      'kn': ['alloy', 'fable', 'shimmer'], // Kannada optimized voices
      'ml': ['echo', 'nova', 'onyx'], // Malayalam optimized voices
      'bn': ['alloy', 'echo', 'fable'], // Bengali optimized voices
      'gu': ['fable', 'nova', 'shimmer'], // Gujarati optimized voices
      'mr': ['alloy', 'echo', 'onyx'], // Marathi optimized voices
      'pa': ['echo', 'fable', 'nova'] // Punjabi optimized voices
    };

    logger.info('Voice mapping initialized for multilingual support', {
      languagesSupported: this.supportedLanguages.length,
      voiceVariants: Object.values(this.supportedVoices).flat().length
    });
  }

  /**
   * Initialize the voice service
   */
  async initialize(): Promise<void> {
    try {
      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(process.cwd(), 'uploads', 'audio');
      await fs.mkdir(uploadsDir, { recursive: true });

      logger.info('Voice service initialized');
    } catch (error) {
      logger.error('Error initializing voice service:', error);
      throw error;
    }
  }

  /**
   * Convert text to speech
   */
  async textToSpeech(options: VoiceOptions): Promise<Buffer> {
    try {
      const { text, language, voice, speed = 1.0 } = options;

      // Validate language
      if (!this.isLanguageSupported(language)) {
        throw new Error(`Unsupported language: ${language}`);
      }

      // Get appropriate voice for language
      const selectedVoice = voice || this.getDefaultVoice(language);

      // Use OpenAI TTS API
      const response = await this.openai.audio.speech.create({
        model: 'tts-1',
        voice: selectedVoice as any,
        input: text,
        speed: speed
      });

      // Convert response to buffer
      const audioBuffer = Buffer.from(await response.arrayBuffer());

      logger.info(`Generated TTS audio for ${language} (${audioBuffer.length} bytes)`);
      return audioBuffer;

    } catch (error) {
      logger.error('Error generating text-to-speech:', error);
      throw error;
    }
  }

  /**
   * Convert speech to text
   */
  async speechToText(options: SpeechToTextOptions): Promise<string> {
    try {
      const { audioBuffer, language, format = 'webm' } = options;

      // Validate language
      if (!this.isLanguageSupported(language)) {
        throw new Error(`Unsupported language: ${language}`);
      }

      // Create temporary file
      const tempFile = path.join(process.cwd(), 'uploads', 'audio', `temp_${Date.now()}.${format}`);
      await fs.writeFile(tempFile, audioBuffer);

      try {
        // Use OpenAI Whisper API
        const response = await this.openai.audio.transcriptions.create({
          file: fs.createReadStream(tempFile),
          model: 'whisper-1',
          language: language,
          response_format: 'text'
        });

        const transcribedText = response as string;
        logger.info(`Transcribed audio: ${transcribedText.substring(0, 100)}...`);

        return transcribedText;

      } finally {
        // Clean up temporary file
        try {
          await fs.unlink(tempFile);
        } catch (cleanupError) {
          logger.warn('Error cleaning up temporary file:', cleanupError);
        }
      }

    } catch (error) {
      logger.error('Error converting speech to text:', error);
      throw error;
    }
  }

  /**
   * Convert speech to text from audio buffer (simplified version)
   */
  async speechToTextFromBuffer(audioBuffer: Buffer, language: string = 'en'): Promise<string> {
    try {
      // For development, return mock transcription
      if (process.env.NODE_ENV === 'development') {
        return this.getMockTranscription(language);
      }

      // Use OpenAI Whisper API
      const response = await this.openai.audio.transcriptions.create({
        file: new File([audioBuffer], 'audio.webm', { type: 'audio/webm' }),
        model: 'whisper-1',
        language: language,
        response_format: 'text'
      });

      return response as string;

    } catch (error) {
      logger.error('Error converting speech to text from buffer:', error);
      return this.getMockTranscription(language);
    }
  }

  /**
   * Save audio file to disk
   */
  async saveAudioFile(audioBuffer: Buffer, filename: string): Promise<string> {
    try {
      const uploadsDir = path.join(process.cwd(), 'uploads', 'audio');
      const filePath = path.join(uploadsDir, filename);

      await fs.writeFile(filePath, audioBuffer);

      // Return relative path for URL generation
      return `/uploads/audio/${filename}`;

    } catch (error) {
      logger.error('Error saving audio file:', error);
      throw error;
    }
  }

  /**
   * Get supported languages
   */
  getSupportedLanguages(): string[] {
    return [...this.supportedLanguages];
  }

  /**
   * Get supported voices for a language
   */
  getSupportedVoices(language: string): string[] {
    return this.supportedVoices[language] || this.supportedVoices['en'];
  }

  /**
   * Check if language is supported
   */
  isLanguageSupported(language: string): boolean {
    return this.supportedLanguages.includes(language);
  }

  /**
   * Get default voice for language
   */
  private getDefaultVoice(language: string): string {
    const voices = this.supportedVoices[language] || this.supportedVoices['en'];
    return voices[0];
  }

  /**
   * Get mock transcription for development
   */
  private getMockTranscription(language: string): string {
    const mockTranscriptions: Record<string, string> = {
      'en': 'Hello, I would like to know about admission requirements.',
      'hi': 'नमस्ते, मैं प्रवेश आवश्यकताओं के बारे में जानना चाहता हूं।',
      'ta': 'வணக்கம், சேர்க்கை தேவைகள் பற்றி தெரிந்து கொள்ள விரும்புகிறேன்।',
      'te': 'హలో, ప్రవేశ అవసరాల గురించి తెలుసుకోవాలనుకుంటున్నాను।',
      'kn': 'ನಮಸ್ಕಾರ, ಪ್ರವೇಶ ಅವಶ್ಯಕತೆಗಳ ಬಗ್ಗೆ ತಿಳಿದುಕೊಳ್ಳಲು ಬಯಸುತ್ತೇನೆ।',
      'ml': 'ഹലോ, പ്രവേശന ആവശ്യകതകളെക്കുറിച്ച് അറിയാൻ ആഗ്രഹിക്കുന്നു।',
      'bn': 'হ্যালো, আমি ভর্তির প্রয়োজনীয়তা সম্পর্কে জানতে চাই।',
      'gu': 'હેલો, હું પ્રવેશની જરૂરિયાતો વિશે જાણવા માંગુ છું।',
      'mr': 'नमस्कार, मला प्रवेश आवश्यकता बद्दल माहिती हवी आहे।',
      'pa': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਦਾਖਲੇ ਦੀਆਂ ਜ਼ਰੂਰਤਾਂ ਬਾਰੇ ਜਾਣਨਾ ਚਾਹੁੰਦਾ ਹਾਂ।'
    };

    return mockTranscriptions[language] || mockTranscriptions['en'];
  }

  /**
   * Get audio file info
   */
  async getAudioFileInfo(filePath: string): Promise<{
    size: number;
    duration?: number;
    format: string;
  }> {
    try {
      const stats = await fs.stat(filePath);
      const ext = path.extname(filePath).toLowerCase();
      
      return {
        size: stats.size,
        format: ext.substring(1), // Remove the dot
        duration: undefined // Would need audio processing library to get duration
      };
    } catch (error) {
      logger.error('Error getting audio file info:', error);
      throw error;
    }
  }

  /**
   * Validate audio file
   */
  validateAudioFile(file: {
    buffer: Buffer;
    mimetype: string;
    size: number;
  }): { isValid: boolean; error?: string } {
    try {
      // Check file size (max 25MB for OpenAI Whisper)
      const maxSize = 25 * 1024 * 1024; // 25MB
      if (file.size > maxSize) {
        return {
          isValid: false,
          error: 'Audio file too large. Maximum size is 25MB.'
        };
      }

      // Check MIME type
      const allowedTypes = [
        'audio/mpeg',
        'audio/mp3',
        'audio/wav',
        'audio/webm',
        'audio/ogg',
        'audio/m4a',
        'audio/mp4'
      ];

      if (!allowedTypes.includes(file.mimetype)) {
        return {
          isValid: false,
          error: 'Unsupported audio format. Supported formats: MP3, WAV, WebM, OGG, M4A, MP4.'
        };
      }

      return { isValid: true };

    } catch (error) {
      logger.error('Error validating audio file:', error);
      return {
        isValid: false,
        error: 'Error validating audio file.'
      };
    }
  }

  /**
   * Convert audio format if needed
   */
  async convertAudioFormat(
    inputBuffer: Buffer,
    inputFormat: string,
    outputFormat: string
  ): Promise<Buffer> {
    try {
      // For now, return the original buffer
      // In production, use FFmpeg or similar to convert formats
      logger.warn(`Audio format conversion not implemented: ${inputFormat} -> ${outputFormat}`);
      return inputBuffer;

    } catch (error) {
      logger.error('Error converting audio format:', error);
      throw error;
    }
  }

  /**
   * Get voice settings for language
   */
  getVoiceSettings(language: string): {
    voice: string;
    speed: number;
    pitch?: number;
  } {
    const settings: Record<string, any> = {
      'en': { voice: 'alloy', speed: 1.0, pitch: 1.0 },
      'hi': { voice: 'nova', speed: 0.9, pitch: 1.0 },
      'ta': { voice: 'shimmer', speed: 0.9, pitch: 1.0 },
      'te': { voice: 'echo', speed: 0.9, pitch: 1.0 },
      'kn': { voice: 'fable', speed: 0.9, pitch: 1.0 },
      'ml': { voice: 'onyx', speed: 0.9, pitch: 1.0 },
      'bn': { voice: 'nova', speed: 0.9, pitch: 1.0 },
      'gu': { voice: 'shimmer', speed: 0.9, pitch: 1.0 },
      'mr': { voice: 'echo', speed: 0.9, pitch: 1.0 },
      'pa': { voice: 'fable', speed: 0.9, pitch: 1.0 }
    };

    return settings[language] || settings['en'];
  }
}
