import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { asyncHandler } from '@/middleware/errorHandler';
import { AIController } from '@/controllers/aiController';

const router = Router();
const aiController = new AIController();

// Validation middleware
const validateRequest = (req: any, res: any, next: any) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed',
        details: errors.array(),
      },
    });
  }
  next();
};

// Process AI request
router.post(
  '/process',
  [
    body('content').notEmpty().withMessage('Content is required'),
    body('type').isIn(['text', 'voice', 'file']).withMessage('Invalid message type'),
    body('language').isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
    body('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await aiController.processRequest(req);
    res.json(result);
  })
);

// Get AI model status
router.get(
  '/status',
  asyncHandler(async (req, res) => {
    const result = await aiController.getStatus(req);
    res.json(result);
  })
);

// Translate text
router.post(
  '/translate',
  [
    body('text').notEmpty().withMessage('Text is required'),
    body('sourceLanguage').isLength({ min: 2, max: 5 }).withMessage('Invalid source language'),
    body('targetLanguage').isLength({ min: 2, max: 5 }).withMessage('Invalid target language'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await aiController.translateText(req);
    res.json(result);
  })
);

// Detect language
router.post(
  '/detect-language',
  [
    body('text').notEmpty().withMessage('Text is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await aiController.detectLanguage(req);
    res.json(result);
  })
);

// Text to speech
router.post(
  '/text-to-speech',
  [
    body('text').notEmpty().withMessage('Text is required'),
    body('language').isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
    body('voice').optional().isString().withMessage('Voice must be a string'),
    body('speed').optional().isFloat({ min: 0.5, max: 2.0 }).withMessage('Speed must be between 0.5 and 2.0'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await aiController.textToSpeech(req);
    res.json(result);
  })
);

// Speech to text
router.post(
  '/speech-to-text',
  [
    body('audioData').notEmpty().withMessage('Audio data is required'),
    body('language').isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
    body('format').optional().isString().withMessage('Format must be a string'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await aiController.speechToText(req);
    res.json(result);
  })
);

// Get supported languages
router.get(
  '/languages',
  asyncHandler(async (req, res) => {
    const result = await aiController.getSupportedLanguages(req);
    res.json(result);
  })
);

// Get supported voices
router.get(
  '/voices',
  [
    body('language').optional().isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await aiController.getSupportedVoices(req);
    res.json(result);
  })
);

// Health check
router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const result = await aiController.healthCheck(req);
    res.json(result);
  })
);

export default router;
