import { Router } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { asyncHandler } from '@/middleware/errorHandler';
import { InstitutionController } from '@/controllers/institutionController';
import { authMiddleware, AuthRequest } from '@/middleware/auth';

const router = Router();
const institutionController = new InstitutionController();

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

// Get all institutions (public)
router.get(
  '/',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
    query('search').optional().isString().withMessage('Search must be a string'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await institutionController.getInstitutions(req);
    res.json(result);
  })
);

// Get institution by ID (public)
router.get(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await institutionController.getInstitutionById(req);
    res.json(result);
  })
);

// Get institution by domain (public)
router.get(
  '/domain/:domain',
  [
    param('domain').isString().withMessage('Invalid domain'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await institutionController.getInstitutionByDomain(req);
    res.json(result);
  })
);

// Create institution (admin only)
router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Institution name is required'),
    body('domain').isString().withMessage('Domain is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('address').optional().isString().withMessage('Address must be a string'),
    body('website').optional().isURL().withMessage('Website must be a valid URL'),
    body('description').optional().isString().withMessage('Description must be a string'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.createInstitution(req);
    res.json(result);
  })
);

// Update institution (admin only)
router.put(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('domain').optional().isString().withMessage('Domain must be a string'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('address').optional().isString().withMessage('Address must be a string'),
    body('website').optional().isURL().withMessage('Website must be a valid URL'),
    body('description').optional().isString().withMessage('Description must be a string'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.updateInstitution(req);
    res.json(result);
  })
);

// Delete institution (admin only)
router.delete(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.deleteInstitution(req);
    res.json(result);
  })
);

// Get institution staff
router.get(
  '/:id/staff',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.getInstitutionStaff(req);
    res.json(result);
  })
);

// Get institution analytics
router.get(
  '/:id/analytics',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
    query('startDate').optional().isISO8601().withMessage('Invalid start date'),
    query('endDate').optional().isISO8601().withMessage('Invalid end date'),
    query('groupBy').optional().isIn(['day', 'week', 'month']).withMessage('Invalid groupBy'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.getInstitutionAnalytics(req);
    res.json(result);
  })
);

// Get institution settings
router.get(
  '/:id/settings',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.getInstitutionSettings(req);
    res.json(result);
  })
);

// Update institution settings
router.put(
  '/:id/settings',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
    body('settings').isObject().withMessage('Settings must be an object'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await institutionController.updateInstitutionSettings(req);
    res.json(result);
  })
);

// Get institution chatbot embed code
router.get(
  '/:id/embed-code',
  [
    param('id').isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await institutionController.getEmbedCode(req);
    res.json(result);
  })
);

export default router;
