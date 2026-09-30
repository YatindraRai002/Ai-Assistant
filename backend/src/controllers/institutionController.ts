import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';
import { AuthRequest } from '@/middleware/auth';

const prisma = new PrismaClient();

export class InstitutionController {
  /**
   * Get all institutions
   */
  async getInstitutions(req: Request, res: Response) {
    try {
      const { limit = 20, offset = 0, search } = req.query;

      const where: any = {
        isActive: true
      };

      if (search) {
        where.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { domain: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      const institutions = await prisma.institution.findMany({
        where,
        select: {
          id: true,
          name: true,
          domain: true,
          email: true,
          phone: true,
          address: true,
          website: true,
          logo: true,
          description: true,
          isActive: true,
          createdAt: true
        },
        orderBy: { name: 'asc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.institution.count({ where });

      res.json({
        success: true,
        data: {
          institutions,
          total,
          hasMore: institutions.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting institutions:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get institutions',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get institution by ID
   */
  async getInstitutionById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const institution = await prisma.institution.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          domain: true,
          email: true,
          phone: true,
          address: true,
          website: true,
          logo: true,
          description: true,
          settings: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              users: true,
              staff: true,
              chatSessions: true,
              documents: true,
              faqs: true
            }
          }
        }
      });

      if (!institution) {
        return res.status(404).json({
          success: false,
          error: { message: 'Institution not found' }
        });
      }

      res.json({
        success: true,
        data: { institution }
      });

    } catch (error) {
      logger.error('Error getting institution by ID:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get institution',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get institution by domain
   */
  async getInstitutionByDomain(req: Request, res: Response) {
    try {
      const { domain } = req.params;

      const institution = await prisma.institution.findUnique({
        where: { domain },
        select: {
          id: true,
          name: true,
          domain: true,
          email: true,
          phone: true,
          address: true,
          website: true,
          logo: true,
          description: true,
          settings: true,
          isActive: true,
          createdAt: true,
          updatedAt: true
        }
      });

      if (!institution) {
        return res.status(404).json({
          success: false,
          error: { message: 'Institution not found' }
        });
      }

      res.json({
        success: true,
        data: { institution }
      });

    } catch (error) {
      logger.error('Error getting institution by domain:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get institution',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Create institution
   */
  async createInstitution(req: AuthRequest, res: Response) {
    try {
      const userRole = req.user?.role;

      // Only admins can create institutions
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const {
        name,
        domain,
        email,
        phone,
        address,
        website,
        description
      } = req.body;

      // Check if domain already exists
      const existingInstitution = await prisma.institution.findUnique({
        where: { domain }
      });

      if (existingInstitution) {
        return res.status(400).json({
          success: false,
          error: { message: 'Institution with this domain already exists' }
        });
      }

      // Create institution
      const institution = await prisma.institution.create({
        data: {
          name,
          domain,
          email,
          phone,
          address,
          website,
          description,
          settings: {
            chatbot: {
              enabled: true,
              welcomeMessage: 'Hello! How can I help you today?',
              theme: 'default',
              position: 'bottom-right'
            },
            notifications: {
              email: true,
              sms: false,
              push: true
            },
            languages: ['en', 'hi'],
            businessHours: {
              enabled: false,
              timezone: 'Asia/Kolkata',
              hours: {
                monday: { start: '09:00', end: '17:00', enabled: true },
                tuesday: { start: '09:00', end: '17:00', enabled: true },
                wednesday: { start: '09:00', end: '17:00', enabled: true },
                thursday: { start: '09:00', end: '17:00', enabled: true },
                friday: { start: '09:00', end: '17:00', enabled: true },
                saturday: { start: '09:00', end: '13:00', enabled: true },
                sunday: { start: '09:00', end: '13:00', enabled: false }
              }
            }
          }
        }
      });

      logger.info(`Institution created: ${institution.name} (${institution.domain})`);

      res.status(201).json({
        success: true,
        data: { institution }
      });

    } catch (error) {
      logger.error('Error creating institution:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to create institution',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update institution
   */
  async updateInstitution(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can update institutions
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const updateData = req.body;

      // Check if institution exists
      const existingInstitution = await prisma.institution.findUnique({
        where: { id }
      });

      if (!existingInstitution) {
        return res.status(404).json({
          success: false,
          error: { message: 'Institution not found' }
        });
      }

      // Check if domain is being changed and if it already exists
      if (updateData.domain && updateData.domain !== existingInstitution.domain) {
        const domainExists = await prisma.institution.findUnique({
          where: { domain: updateData.domain }
        });

        if (domainExists) {
          return res.status(400).json({
            success: false,
            error: { message: 'Institution with this domain already exists' }
          });
        }
      }

      // Update institution
      const institution = await prisma.institution.update({
        where: { id },
        data: updateData
      });

      logger.info(`Institution updated: ${institution.name} (${institution.domain})`);

      res.json({
        success: true,
        data: { institution }
      });

    } catch (error) {
      logger.error('Error updating institution:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update institution',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Delete institution
   */
  async deleteInstitution(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const userRole = req.user?.role;

      // Only admins can delete institutions
      if (userRole !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      // Check if institution exists
      const institution = await prisma.institution.findUnique({
        where: { id }
      });

      if (!institution) {
        return res.status(404).json({
          success: false,
          error: { message: 'Institution not found' }
        });
      }

      // Soft delete by setting isActive to false
      await prisma.institution.update({
        where: { id },
        data: { isActive: false }
      });

      logger.info(`Institution deleted: ${institution.name} (${institution.domain})`);

      res.json({
        success: true,
        message: 'Institution deleted successfully'
      });

    } catch (error) {
      logger.error('Error deleting institution:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to delete institution',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get institution staff
   */
  async getInstitutionStaff(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { limit = 20, offset = 0 } = req.query;

      const staff = await prisma.staff.findMany({
        where: { institutionId: id },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isActive: true,
          isOnline: true,
          lastActiveAt: true,
          createdAt: true
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      });

      const total = await prisma.staff.count({
        where: { institutionId: id }
      });

      res.json({
        success: true,
        data: {
          staff,
          total,
          hasMore: staff.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting institution staff:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get institution staff',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get institution analytics
   */
  async getInstitutionAnalytics(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { startDate, endDate, groupBy = 'day' } = req.query;

      // Get basic metrics
      const totalUsers = await prisma.user.count({
        where: { institutionId: id }
      });

      const totalStaff = await prisma.staff.count({
        where: { institutionId: id }
      });

      const totalSessions = await prisma.chatSession.count({
        where: { institutionId: id }
      });

      const totalMessages = await prisma.message.count({
        where: {
          session: { institutionId: id }
        }
      });

      // Get recent activity
      const recentSessions = await prisma.chatSession.findMany({
        where: { institutionId: id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: {
            select: { firstName: true, lastName: true, email: true }
          },
          _count: {
            select: { messages: true }
          }
        }
      });

      res.json({
        success: true,
        data: {
          metrics: {
            totalUsers,
            totalStaff,
            totalSessions,
            totalMessages
          },
          recentSessions
        }
      });

    } catch (error) {
      logger.error('Error getting institution analytics:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get institution analytics',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get institution settings
   */
  async getInstitutionSettings(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const institution = await prisma.institution.findUnique({
        where: { id },
        select: { settings: true }
      });

      if (!institution) {
        return res.status(404).json({
          success: false,
          error: { message: 'Institution not found' }
        });
      }

      res.json({
        success: true,
        data: { settings: institution.settings }
      });

    } catch (error) {
      logger.error('Error getting institution settings:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get institution settings',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update institution settings
   */
  async updateInstitutionSettings(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { settings } = req.body;

      const institution = await prisma.institution.update({
        where: { id },
        data: { settings }
      });

      res.json({
        success: true,
        data: { settings: institution.settings }
      });

    } catch (error) {
      logger.error('Error updating institution settings:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update institution settings',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get institution chatbot embed code
   */
  async getEmbedCode(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const institution = await prisma.institution.findUnique({
        where: { id },
        select: { name: true, domain: true, settings: true }
      });

      if (!institution) {
        return res.status(404).json({
          success: false,
          error: { message: 'Institution not found' }
        });
      }

      const embedCode = `
<!-- Academic AI Assistant Chatbot -->
<script>
  (function() {
    var script = document.createElement('script');
    script.src = '${process.env.FRONTEND_URL || 'http://localhost:3000'}/chatbot.js';
    script.setAttribute('data-institution-id', '${id}');
    script.setAttribute('data-domain', '${institution.domain}');
    script.async = true;
    document.head.appendChild(script);
  })();
</script>
<!-- End Academic AI Assistant Chatbot -->
      `.trim();

      res.json({
        success: true,
        data: {
          embedCode,
          institution: {
            name: institution.name,
            domain: institution.domain
          }
        }
      });

    } catch (error) {
      logger.error('Error getting embed code:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get embed code',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }
}
