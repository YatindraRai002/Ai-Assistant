import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { asyncHandler } from '@/middleware/errorHandler';
import { AuthController } from '@/controllers/authController';
import { logger } from '@/utils/logger';

const router = Router();
const authController = new AuthController();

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

// Register user
router.post(
  '/register',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('firstName').notEmpty().withMessage('First name is required'),
    body('lastName').notEmpty().withMessage('Last name is required'),
    body('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    body('role').optional().isIn(['STUDENT', 'PARENT', 'ADMIN']).withMessage('Invalid role'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.register(req);
    res.json(result);
  })
);

// Login user
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.login(req);
    res.json(result);
  })
);

// Refresh token
router.post(
  '/refresh',
  [
    body('refreshToken').notEmpty().withMessage('Refresh token is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.refreshToken(req);
    res.json(result);
  })
);

// Logout user
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    const result = await authController.logout(req);
    res.json(result);
  })
);

// Forgot password
router.post(
  '/forgot-password',
  [
    body('email').isEmail().withMessage('Valid email is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.forgotPassword(req);
    res.json(result);
  })
);

// Reset password
router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.resetPassword(req);
    res.json(result);
  })
);

// Verify email
router.post(
  '/verify-email',
  [
    body('token').notEmpty().withMessage('Verification token is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.verifyEmail(req);
    res.json(result);
  })
);

// Get current user profile
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const result = await authController.getCurrentUser(req);
    res.json(result);
  })
);

// Update user profile
router.put(
  '/me',
  [
    body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
    body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
    body('phone').optional().isMobilePhone('any').withMessage('Invalid phone number'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.updateProfile(req);
    res.json(result);
  })
);

// Change password
router.put(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const result = await authController.changePassword(req);
    res.json(result);
  })
);

export default router;
