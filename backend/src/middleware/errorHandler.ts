import { Request, Response, NextFunction } from 'express';
import { logger } from '@/utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

/**
 * Async error handler wrapper
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Custom error class
 */
export class CustomError extends Error implements AppError {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Global error handler middleware
 */
export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let { statusCode = 500, message } = error;

  // Log error
  logger.error('Error occurred:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  } else if (error.name === 'MongoError' && (error as any).code === 11000) {
    statusCode = 400;
    message = 'Duplicate field value';
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  } else if (error.name === 'MulterError') {
    statusCode = 400;
    if ((error as any).code === 'LIMIT_FILE_SIZE') {
      message = 'File too large';
    } else if ((error as any).code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files';
    } else if ((error as any).code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected file field';
    } else {
      message = 'File upload error';
    }
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && !error.isOperational) {
    message = 'Something went wrong';
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(process.env.NODE_ENV === 'development' && {
        stack: error.stack,
        details: error.message
      })
    }
  });
};

/**
 * 404 handler middleware
 */
export const notFound = (req: Request, res: Response, next: NextFunction) => {
  const error = new CustomError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

/**
 * Validation error handler
 */
export const handleValidationError = (error: any) => {
  const errors = Object.values(error.errors).map((err: any) => err.message);
  const message = `Invalid input data: ${errors.join('. ')}`;
  return new CustomError(message, 400);
};

/**
 * Duplicate field error handler
 */
export const handleDuplicateFieldError = (error: any) => {
  const field = Object.keys(error.keyValue)[0];
  const message = `${field} already exists`;
  return new CustomError(message, 400);
};

/**
 * Cast error handler
 */
export const handleCastError = (error: any) => {
  const message = `Invalid ${error.path}: ${error.value}`;
  return new CustomError(message, 400);
};

/**
 * JWT error handler
 */
export const handleJWTError = () => {
  return new CustomError('Invalid token. Please log in again!', 401);
};

/**
 * JWT expired error handler
 */
export const handleJWTExpiredError = () => {
  return new CustomError('Your token has expired! Please log in again.', 401);
};

/**
 * Rate limit error handler
 */
export const handleRateLimitError = () => {
  return new CustomError('Too many requests from this IP, please try again later.', 429);
};

/**
 * File upload error handler
 */
export const handleFileUploadError = (error: any) => {
  let message = 'File upload failed';
  
  if (error.code === 'LIMIT_FILE_SIZE') {
    message = 'File too large';
  } else if (error.code === 'LIMIT_FILE_COUNT') {
    message = 'Too many files';
  } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    message = 'Unexpected file field';
  } else if (error.code === 'LIMIT_PART_COUNT') {
    message = 'Too many parts';
  } else if (error.code === 'LIMIT_FIELD_KEY') {
    message = 'Field name too long';
  } else if (error.code === 'LIMIT_FIELD_VALUE') {
    message = 'Field value too long';
  } else if (error.code === 'LIMIT_FIELD_COUNT') {
    message = 'Too many fields';
  }

  return new CustomError(message, 400);
};

/**
 * Database connection error handler
 */
export const handleDatabaseError = (error: any) => {
  let message = 'Database error occurred';
  
  if (error.code === 'ECONNREFUSED') {
    message = 'Database connection refused';
  } else if (error.code === 'ENOTFOUND') {
    message = 'Database host not found';
  } else if (error.code === 'ETIMEDOUT') {
    message = 'Database connection timeout';
  }

  return new CustomError(message, 500);
};

/**
 * AI service error handler
 */
export const handleAIServiceError = (error: any) => {
  let message = 'AI service error occurred';
  
  if (error.code === 'API_KEY_INVALID') {
    message = 'AI service API key is invalid';
  } else if (error.code === 'QUOTA_EXCEEDED') {
    message = 'AI service quota exceeded';
  } else if (error.code === 'MODEL_NOT_FOUND') {
    message = 'AI model not found';
  }

  return new CustomError(message, 500);
};

/**
 * Process unhandled promise rejections
 */
export const handleUnhandledRejection = (reason: any, promise: Promise<any>) => {
  logger.error('Unhandled Promise Rejection:', {
    reason: reason?.message || reason,
    stack: reason?.stack,
    promise
  });

  // Close server gracefully
  process.exit(1);
};

/**
 * Process uncaught exceptions
 */
export const handleUncaughtException = (error: Error) => {
  logger.error('Uncaught Exception:', {
    error: error.message,
    stack: error.stack
  });

  // Close server gracefully
  process.exit(1);
};

/**
 * Setup global error handlers
 */
export const setupGlobalErrorHandlers = () => {
  process.on('unhandledRejection', handleUnhandledRejection);
  process.on('uncaughtException', handleUncaughtException);
};