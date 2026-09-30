import { Router } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { asyncHandler } from '@/middleware/errorHandler';
import { AdminController } from '@/controllers/adminController';
import { authMiddleware, AuthRequest } from '@/middleware/auth';

const router = Router();
const adminController = new AdminController();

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

// Dashboard overview
router.get(
  '/dashboard',
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getDashboard(req);
    res.json(result);
  })
);

// User management
router.get(
  '/users',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
    query('search').optional().isString().withMessage('Search must be a string'),
    query('role').optional().isIn(['STUDENT', 'PARENT', 'ADMIN']).withMessage('Invalid role'),
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getUsers(req);
    res.json(result);
  })
);

router.get(
  '/users/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getUserById(req);
    res.json(result);
  })
);

router.put(
  '/users/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('role').optional().isIn(['STUDENT', 'PARENT', 'ADMIN']).withMessage('Invalid role'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.updateUser(req);
    res.json(result);
  })
);

router.delete(
  '/users/:id',
  [
    param('id').isUUID().withMessage('Invalid user ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.deleteUser(req);
    res.json(result);
  })
);

// Staff management
router.get(
  '/staff',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
    query('search').optional().isString().withMessage('Search must be a string'),
    query('role').optional().isIn(['SUPPORT', 'ADMIN', 'MANAGER']).withMessage('Invalid role'),
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getStaff(req);
    res.json(result);
  })
);

router.post(
  '/staff',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('role').isIn(['SUPPORT', 'ADMIN', 'MANAGER']).withMessage('Invalid role'),
    body('institutionId').isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.createStaff(req);
    res.json(result);
  })
);

router.put(
  '/staff/:id',
  [
    param('id').isUUID().withMessage('Invalid staff ID'),
    body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('role').optional().isIn(['SUPPORT', 'ADMIN', 'MANAGER']).withMessage('Invalid role'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.updateStaff(req);
    res.json(result);
  })
);

router.delete(
  '/staff/:id',
  [
    param('id').isUUID().withMessage('Invalid staff ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.deleteStaff(req);
    res.json(result);
  })
);

// Document management
router.get(
  '/documents',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
    query('search').optional().isString().withMessage('Search must be a string'),
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    query('status').optional().isIn(['UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED']).withMessage('Invalid status'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getDocuments(req);
    res.json(result);
  })
);

router.delete(
  '/documents/:id',
  [
    param('id').isUUID().withMessage('Invalid document ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.deleteDocument(req);
    res.json(result);
  })
);

// FAQ management
router.get(
  '/faqs',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
    query('search').optional().isString().withMessage('Search must be a string'),
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    query('category').optional().isString().withMessage('Category must be a string'),
    query('language').optional().isString().withMessage('Language must be a string'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getFAQs(req);
    res.json(result);
  })
);

router.post(
  '/faqs',
  [
    body('question').notEmpty().withMessage('Question is required'),
    body('answer').notEmpty().withMessage('Answer is required'),
    body('category').optional().isString().withMessage('Category must be a string'),
    body('language').isString().withMessage('Language is required'),
    body('priority').optional().isInt({ min: 0, max: 100 }).withMessage('Priority must be between 0 and 100'),
    body('institutionId').isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.createFAQ(req);
    res.json(result);
  })
);

router.put(
  '/faqs/:id',
  [
    param('id').isUUID().withMessage('Invalid FAQ ID'),
    body('question').optional().notEmpty().withMessage('Question cannot be empty'),
    body('answer').optional().notEmpty().withMessage('Answer cannot be empty'),
    body('category').optional().isString().withMessage('Category must be a string'),
    body('language').optional().isString().withMessage('Language must be a string'),
    body('priority').optional().isInt({ min: 0, max: 100 }).withMessage('Priority must be between 0 and 100'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.updateFAQ(req);
    res.json(result);
  })
);

router.delete(
  '/faqs/:id',
  [
    param('id').isUUID().withMessage('Invalid FAQ ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.deleteFAQ(req);
    res.json(result);
  })
);

// Analytics
router.get(
  '/analytics',
  [
    query('startDate').optional().isISO8601().withMessage('Invalid start date'),
    query('endDate').optional().isISO8601().withMessage('Invalid end date'),
    query('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    query('groupBy').optional().isIn(['day', 'week', 'month']).withMessage('Invalid groupBy'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getAnalytics(req);
    res.json(result);
  })
);

// System settings
router.get(
  '/settings',
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.getSystemSettings(req);
    res.json(result);
  })
);

router.put(
  '/settings',
  [
    body('settings').isObject().withMessage('Settings must be an object'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await adminController.updateSystemSettings(req);
    res.json(result);
  })
);

export default router;
