import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';
import { AuthRequest } from '@/middleware/auth';

const prisma = new PrismaClient();

export class AdminController {
  /**
   * Get dashboard overview
   */
  async getDashboard(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;
      const institutionId = req.user?.institutionId;

      // Only admins can access dashboard
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      // Get basic metrics
      const totalInstitutions = await prisma.institution.count({
        where: { isActive: true }
      });

      const totalUsers = await prisma.user.count({
        where: institutionId ? { institutionId } : {}
      });

      const totalStaff = await prisma.staff.count({
        where: institutionId ? { institutionId } : {}
      });

      const totalSessions = await prisma.chatSession.count({
        where: institutionId ? { institutionId } : {}
      });

      const totalMessages = await prisma.message.count({
        where: institutionId ? {
          session: { institutionId }
        } : {}
      });

      // Get recent activity
      const recentSessions = await prisma.chatSession.findMany({
        where: institutionId ? { institutionId } : {},
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: {
            select: { firstName: true, lastName: true, email: true }
          },
          institution: {
            select: { name: true, domain: true }
          },
          _count: {
            select: { messages: true }
          }
        }
      });

      // Get system health
      const systemHealth = {
        database: 'healthy',
        redis: 'healthy',
        aiServices: 'healthy',
        storage: 'healthy'
      };

      res.json({
        success: true,
        data: {
          metrics: {
            totalInstitutions,
            totalUsers,
            totalStaff,
            totalSessions,
            totalMessages
          },
          recentSessions,
          systemHealth
        }
      });

    } catch (error) {
      logger.error('Error getting dashboard:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get dashboard data',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get users
   */
  async getUsers(req: AuthRequest, res: Response) {
    try {
      const { limit = 20, offset = 0, search, role, institutionId } = req.query;
      const userRole = req.user?.role;

      // Only admins can view users
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const where: any = {};

      if (search) {
        where.OR = [
          { firstName: { contains: search as string, mode: 'insensitive' } },
          { lastName: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      if (role) {
        where.role = role;
      }

      if (institutionId) {
        where.institutionId = institutionId;
      }

      const users = await prisma.user.findMany({
        where,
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
          institution: {
            select: { name: true, domain: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.user.count({ where });

      res.json({
        success: true,
        data: {
          users,
          total,
          hasMore: users.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting users:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get users',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can view user details
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          institution: true,
          chatSessions: {
            take: 10,
            orderBy: { createdAt: 'desc' },
            include: {
              _count: {
                select: { messages: true }
              }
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

      // Remove password from response
      const { password, ...userWithoutPassword } = user;

      res.json({
        success: true,
        data: { user: userWithoutPassword }
      });

    } catch (error) {
      logger.error('Error getting user by ID:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get user',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update user
   */
  async updateUser(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can update users
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const updateData = req.body;

      const user = await prisma.user.update({
        where: { id },
        data: updateData,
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
      logger.error('Error updating user:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update user',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Delete user
   */
  async deleteUser(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can delete users
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      // Soft delete by setting isActive to false
      await prisma.user.update({
        where: { id },
        data: { isActive: false }
      });

      res.json({
        success: true,
        message: 'User deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting user:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to delete user',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get staff
   */
  async getStaff(req: AuthRequest, res: Response) {
    try {
      const { limit = 20, offset = 0, search, role, institutionId } = req.query;
      const userRole = req.user?.role;

      // Only admins can view staff
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const where: any = {};

      if (search) {
        where.OR = [
          { firstName: { contains: search as string, mode: 'insensitive' } },
          { lastName: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      if (role) {
        where.role = role;
      }

      if (institutionId) {
        where.institutionId = institutionId;
      }

      const staff = await prisma.staff.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          institutionId: true,
          isActive: true,
          isOnline: true,
          lastActiveAt: true,
          createdAt: true,
          institution: {
            select: { name: true, domain: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.staff.count({ where });

      res.json({
        success: true,
        data: {
          staff,
          total,
          hasMore: staff.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting staff:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get staff',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Create staff
   */
  async createStaff(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;

      // Only admins can create staff
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const {
        email,
        password,
        firstName,
        lastName,
        phone,
        role,
        institutionId
      } = req.body;

      // Check if staff already exists
      const existingStaff = await prisma.staff.findUnique({
        where: { email }
      });

      if (existingStaff) {
        return res.status(400).json({
          success: false,
          error: { message: 'Staff member already exists with this email' }
        });
      }

      // Hash password
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create staff
      const staff = await prisma.staff.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          phone,
          role,
          institutionId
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

      logger.info(`Staff created: ${staff.email}`);

      res.status(201).json({
        success: true,
        data: { staff }
      });

    } catch (error) {
      logger.error('Error creating staff:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to create staff',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update staff
   */
  async updateStaff(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can update staff
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const updateData = req.body;

      const staff = await prisma.staff.update({
        where: { id },
        data: updateData,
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
        data: { staff }
      });

    } catch (error) {
      logger.error('Error updating staff:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update staff',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Delete staff
   */
  async deleteStaff(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can delete staff
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      // Soft delete by setting isActive to false
      await prisma.staff.update({
        where: { id },
        data: { isActive: false }
      });

      res.json({
        success: true,
        message: 'Staff deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting staff:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to delete staff',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get documents
   */
  async getDocuments(req: AuthRequest, res: Response) {
    try {
      const { limit = 20, offset = 0, search, institutionId, status } = req.query;
      const userRole = req.user?.role;

      // Only admins can view documents
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const where: any = {};

      if (search) {
        where.OR = [
          { title: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } },
          { fileName: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      if (institutionId) {
        where.institutionId = institutionId;
      }

      if (status) {
        where.status = status;
      }

      const documents = await prisma.document.findMany({
        where,
        include: {
          institution: {
            select: { name: true, domain: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.document.count({ where });

      res.json({
        success: true,
        data: {
          documents,
          total,
          hasMore: documents.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting documents:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get documents',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Delete document
   */
  async deleteDocument(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can delete documents
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      await prisma.document.delete({
        where: { id }
      });

      res.json({
        success: true,
        message: 'Document deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting document:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to delete document',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get FAQs
   */
  async getFAQs(req: AuthRequest, res: Response) {
    try {
      const { limit = 20, offset = 0, search, institutionId, category, language } = req.query;
      const userRole = req.user?.role;

      // Only admins can view FAQs
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const where: any = {};

      if (search) {
        where.OR = [
          { question: { contains: search as string, mode: 'insensitive' } },
          { answer: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      if (institutionId) {
        where.institutionId = institutionId;
      }

      if (category) {
        where.category = category;
      }

      if (language) {
        where.language = language;
      }

      const faqs = await prisma.fAQ.findMany({
        where,
        include: {
          institution: {
            select: { name: true, domain: true }
          }
        },
        orderBy: { priority: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.fAQ.count({ where });

      res.json({
        success: true,
        data: {
          faqs,
          total,
          hasMore: faqs.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting FAQs:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get FAQs',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Create FAQ
   */
  async createFAQ(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;

      // Only admins can create FAQs
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const {
        question,
        answer,
        category,
        language,
        priority = 0,
        institutionId
      } = req.body;

      const faq = await prisma.fAQ.create({
        data: {
          question,
          answer,
          category,
          language,
          priority,
          institutionId,
          keywords: [], // Will be populated by AI processing
          embeddings: [] // Will be populated by AI processing
        }
      });

      logger.info(`FAQ created: ${faq.id}`);

      res.status(201).json({
        success: true,
        data: { faq }
      });

    } catch (error) {
      logger.error('Error creating FAQ:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to create FAQ',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update FAQ
   */
  async updateFAQ(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can update FAQs
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const updateData = req.body;

      const faq = await prisma.fAQ.update({
        where: { id },
        data: updateData
      });

      res.json({
        success: true,
        data: { faq }
      });

    } catch (error) {
      logger.error('Error updating FAQ:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update FAQ',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Delete FAQ
   */
  async deleteFAQ(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can delete FAQs
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      await prisma.fAQ.delete({
        where: { id }
      });

      res.json({
        success: true,
        message: 'FAQ deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting FAQ:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to delete FAQ',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get analytics
   */
  async getAnalytics(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;

      // Only admins can view analytics
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      // This would be implemented with more detailed analytics
      const analytics = {
        totalUsers: await prisma.user.count(),
        totalStaff: await prisma.staff.count(),
        totalSessions: await prisma.chatSession.count(),
        totalMessages: await prisma.message.count(),
        totalDocuments: await prisma.document.count(),
        totalFAQs: await prisma.fAQ.count()
      };

      res.json({
        success: true,
        data: { analytics }
      });

    } catch (error) {
      logger.error('Error getting analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get analytics',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get system settings
   */
  async getSystemSettings(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;

      // Only admins can view system settings
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      // This would be implemented with actual system settings
      const settings = {
        maintenance: false,
        registrationEnabled: true,
        maxFileSize: process.env.MAX_FILE_SIZE || '10485760',
        supportedLanguages: ['en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'gu', 'mr', 'pa'],
        aiModel: process.env.DEFAULT_MODEL || 'gpt-3.5-turbo'
      };

      res.json({
        success: true,
        data: { settings }
      });

    } catch (error) {
      logger.error('Error getting system settings:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get system settings',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update system settings
   */
  async updateSystemSettings(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;

      // Only admins can update system settings
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const { settings } = req.body;

      // This would be implemented with actual system settings storage
      logger.info('System settings updated:', settings);

      res.json({
        success: true,
        message: 'System settings updated successfully'
      });

    } catch (error) {
      logger.error('Error updating system settings:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update system settings',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }
}
