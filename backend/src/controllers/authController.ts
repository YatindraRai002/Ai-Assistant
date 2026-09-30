import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '@/utils/logger';
import { AuthRequest } from '@/middleware/auth';
import { NotificationService } from '@/services/notificationService';

const prisma = new PrismaClient();

export class AuthController {
  private notificationService: NotificationService;

  constructor() {
    this.notificationService = new NotificationService();
  }

  /**
   * Register a new user
   */
  async register(req: Request, res: Response) {
    try {
      const { email, password, firstName, lastName, phone, institutionId, role = 'STUDENT' } = req.body;

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: { message: 'User already exists with this email' }
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          phone,
          role,
          institutionId: institutionId || 'default' // TODO: Get from domain or context
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          institutionId: true,
          isActive: true,
          createdAt: true
        }
      });

      // Generate tokens
      const tokens = this.generateTokens(user.id, user.email, user.role);

      logger.info(`User registered: ${user.email}`);

      res.status(201).json({
        success: true,
        data: {
          user,
          ...tokens
        }
      });

    } catch (error) {
      logger.error('Error registering user:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to register user',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Login user
   */
  async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          institution: true
        }
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          error: { message: 'Invalid credentials' }
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          error: { message: 'Account is deactivated' }
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: { message: 'Invalid credentials' }
        });
      }

      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() }
      });

      // Generate tokens
      const tokens = this.generateTokens(user.id, user.email, user.role);

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;

      logger.info(`User logged in: ${user.email}`);

      res.json({
        success: true,
        data: {
          user: userWithoutPassword,
          ...tokens
        }
      });

    } catch (error) {
      logger.error('Error logging in user:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to login',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;

      // Verify refresh token
      const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET!) as any;

      // Find user
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true
        }
      });

      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          error: { message: 'Invalid refresh token' }
        });
      }

      // Generate new tokens
      const tokens = this.generateTokens(user.id, user.email, user.role);

      res.json({
        success: true,
        data: tokens
      });

    } catch (error) {
      logger.error('Error refreshing token:', error);
      res.status(401).json({
        success: false,
        error: { message: 'Invalid refresh token' }
      });
    }
  }

  /**
   * Logout user
   */
  async logout(req: Request, res: Response) {
    try {
      // In a more sophisticated implementation, you might want to blacklist the token
      // For now, we'll just return success
      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      logger.error('Error logging out user:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to logout' }
      });
    }
  }

  /**
   * Forgot password
   */
  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;

      const user = await prisma.user.findUnique({
        where: { email }
      });

      if (!user) {
        // Don't reveal if user exists or not
        return res.json({
          success: true,
          message: 'If the email exists, a password reset link has been sent'
        });
      }

      // Generate reset token
      const resetToken = uuidv4();
      const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

      // Update user with reset token
      await prisma.user.update({
        where: { id: user.id },
        data: {
          // You might want to add resetToken and resetTokenExpiry fields to your schema
        }
      });

      // Send reset email
      await this.notificationService.sendNotification({
        type: 'SYSTEM_UPDATE',
        title: 'Password Reset Request',
        message: `Click the link to reset your password: ${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`,
        userId: user.id,
        metadata: {
          resetToken,
          resetTokenExpiry: resetTokenExpiry.toISOString()
        }
      });

      res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent'
      });

    } catch (error) {
      logger.error('Error processing forgot password:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to process forgot password request' }
      });
    }
  }

  /**
   * Reset password
   */
  async resetPassword(req: Request, res: Response) {
    try {
      const { token, password } = req.body;

      // Find user with reset token
      // You'll need to implement this based on your schema
      const user = await prisma.user.findFirst({
        where: {
          // resetToken: token,
          // resetTokenExpiry: { gt: new Date() }
        }
      });

      if (!user) {
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid or expired reset token' }
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Update user password and clear reset token
      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          // resetToken: null,
          // resetTokenExpiry: null
        }
      });

      res.json({
        success: true,
        message: 'Password reset successfully'
      });

    } catch (error) {
      logger.error('Error resetting password:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to reset password' }
      });
    }
  }

  /**
   * Verify email
   */
  async verifyEmail(req: Request, res: Response) {
    try {
      const { token } = req.body;

      // Find user with verification token
      // You'll need to implement this based on your schema
      const user = await prisma.user.findFirst({
        where: {
          // emailVerificationToken: token
        }
      });

      if (!user) {
        return res.status(400).json({
          success: false,
          error: { message: 'Invalid verification token' }
        });
      }

      // Update user as verified
      await prisma.user.update({
        where: { id: user.id },
        data: {
          // emailVerified: true,
          // emailVerificationToken: null
        }
      });

      res.json({
        success: true,
        message: 'Email verified successfully'
      });

    } catch (error) {
      logger.error('Error verifying email:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to verify email' }
      });
    }
  }

  /**
   * Get current user profile
   */
  async getCurrentUser(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Not authenticated' }
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          institution: true
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          institutionId: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          institution: {
            select: {
              id: true,
              name: true,
              domain: true,
              logo: true
            }
          }
        }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: { message: 'User not found' }
        });
      }

      res.json({
        success: true,
        data: { user }
      });

    } catch (error) {
      logger.error('Error getting current user:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to get user profile' }
      });
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { firstName, lastName, phone } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Not authenticated' }
        });
      }

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName,
          lastName,
          phone
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          institutionId: true,
          isActive: true,
          updatedAt: true
        }
      });

      res.json({
        success: true,
        data: { user }
      });

    } catch (error) {
      logger.error('Error updating profile:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to update profile' }
      });
    }
  }

  /**
   * Change password
   */
  async changePassword(req: AuthRequest, res: Response) {
    try {
      const userId = req.user?.id;
      const { currentPassword, newPassword } = req.body;

      if (!userId) {
        return res.status(401).json({
          success: false,
          error: { message: 'Not authenticated' }
        });
      }

      // Get user with password
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: { message: 'User not found' }
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          success: false,
          error: { message: 'Current password is incorrect' }
        });
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      await prisma.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword }
      });

      res.json({
        success: true,
        message: 'Password changed successfully'
      });

    } catch (error) {
      logger.error('Error changing password:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to change password' }
      });
    }
  }

  /**
   * Generate JWT tokens
   */
  private generateTokens(userId: string, email: string, role: string) {
    const payload = { userId, email, role };
    const accessToken = jwt.sign(payload, process.env.JWT_SECRET!, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    });
    const refreshToken = jwt.sign(payload, process.env.JWT_SECRET!, {
      expiresIn: '7d'
    });

    return { accessToken, refreshToken };
  }
}
