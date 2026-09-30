import { Router } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { asyncHandler } from '@/middleware/errorHandler';
import { authMiddleware, AuthRequest } from '@/middleware/auth';
import { ChatController } from '@/controllers/chatController';
import { logger } from '@/utils/logger';

const router = Router();
const chatController = new ChatController();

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

// Send message
router.post(
  '/message',
  [
    body('content').notEmpty().withMessage('Content is required'),
    body('type').isIn(['text', 'voice', 'file']).withMessage('Invalid message type'),
    body('language').isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
    body('sessionId').optional().isUUID().withMessage('Invalid session ID'),
    body('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.sendMessage(req);
    res.json(result);
  })
);

// Get chat history
router.get(
  '/history/:sessionId',
  [
    param('sessionId').isUUID().withMessage('Invalid session ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.getChatHistory(req);
    res.json(result);
  })
);

// Get active sessions
router.get(
  '/sessions',
  [
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    query('status').optional().isIn(['ACTIVE', 'ESCALATED', 'CLOSED', 'ARCHIVED']).withMessage('Invalid status'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.getActiveSessions(req);
    res.json(result);
  })
);

// Close session
router.post(
  '/sessions/:sessionId/close',
  [
    param('sessionId').isUUID().withMessage('Invalid session ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.closeSession(req);
    res.json(result);
  })
);

// Escalate session
router.post(
  '/sessions/:sessionId/escalate',
  [
    param('sessionId').isUUID().withMessage('Invalid session ID'),
    body('reason').optional().isString().withMessage('Reason must be a string'),
    body('staffId').optional().isUUID().withMessage('Invalid staff ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.escalateSession(req);
    res.json(result);
  })
);

// Get session details
router.get(
  '/sessions/:sessionId',
  [
    param('sessionId').isUUID().withMessage('Invalid session ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.getSessionDetails(req);
    res.json(result);
  })
);

// Update message status
router.patch(
  '/messages/:messageId/status',
  [
    param('messageId').isUUID().withMessage('Invalid message ID'),
    body('status').isIn(['SENT', 'DELIVERED', 'READ', 'FAILED']).withMessage('Invalid status'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.updateMessageStatus(req);
    res.json(result);
  })
);

// Get analytics
router.get(
  '/analytics',
  [
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    query('startDate').optional().isISO8601().withMessage('Invalid start date'),
    query('endDate').optional().isISO8601().withMessage('Invalid end date'),
    query('groupBy').optional().isIn(['day', 'week', 'month']).withMessage('Invalid groupBy'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.getAnalytics(req);
    res.json(result);
  })
);

// Search messages
router.get(
  '/search',
  [
    query('query').notEmpty().withMessage('Search query is required'),
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    query('sessionId').optional().isUUID().withMessage('Invalid session ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await chatController.searchMessages(req);
    res.json(result);
  })
);

export default router;

