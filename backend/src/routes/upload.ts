import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import { asyncHandler } from '@/middleware/errorHandler';
import { UploadController } from '@/controllers/uploadController';
import { authMiddleware, AuthRequest } from '@/middleware/auth';

const router = Router();
const uploadController = new UploadController();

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

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads', 'documents');
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown'];
  const maxSize = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB default

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, TXT, and MD files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') // 10MB default
  }
});

// Upload document
router.post(
  '/document',
  authMiddleware,
  upload.single('document'),
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('description').optional().isString().withMessage('Description must be a string'),
    body('language').optional().isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
    body('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.uploadDocument(req);
    res.json(result);
  })
);

// Upload multiple documents
router.post(
  '/documents',
  authMiddleware,
  upload.array('documents', 10), // Max 10 files
  [
    body('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
    body('language').optional().isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.uploadMultipleDocuments(req);
    res.json(result);
  })
);

// Upload audio file
router.post(
  '/audio',
  authMiddleware,
  upload.single('audio'),
  [
    body('language').optional().isLength({ min: 2, max: 5 }).withMessage('Invalid language code'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.uploadAudio(req);
    res.json(result);
  })
);

// Upload image
router.post(
  '/image',
  authMiddleware,
  upload.single('image'),
  [
    body('description').optional().isString().withMessage('Description must be a string'),
  ],
  validateRequest,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.uploadImage(req);
    res.json(result);
  })
);

// Get upload status
router.get(
  '/status/:id',
  [
    param('id').isUUID().withMessage('Invalid upload ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.getUploadStatus(req);
    res.json(result);
  })
);

// Delete uploaded file
router.delete(
  '/:id',
  [
    param('id').isUUID().withMessage('Invalid upload ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.deleteUpload(req);
    res.json(result);
  })
);

// Get upload history
router.get(
  '/history',
  [
    body('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Invalid limit'),
    body('offset').optional().isInt({ min: 0 }).withMessage('Invalid offset'),
    body('institutionId').optional().isUUID().withMessage('Invalid institution ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.getUploadHistory(req);
    res.json(result);
  })
);

// Process document (trigger processing for uploaded document)
router.post(
  '/process/:id',
  [
    param('id').isUUID().withMessage('Invalid document ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.processDocument(req);
    res.json(result);
  })
);

// Get file info
router.get(
  '/info/:id',
  [
    param('id').isUUID().withMessage('Invalid file ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.getFileInfo(req);
    res.json(result);
  })
);

// Download file
router.get(
  '/download/:id',
  [
    param('id').isUUID().withMessage('Invalid file ID'),
  ],
  validateRequest,
  authMiddleware,
  asyncHandler(async (req: AuthRequest, res) => {
    const result = await uploadController.downloadFile(req, res);
  })
);

export default router;
