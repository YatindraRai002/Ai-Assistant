import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

export interface CreateSessionData {
  sessionId?: string;
  userId?: string;
  institutionId?: string;
  language?: string;
  userAgent?: string;
  ipAddress?: string;
}

export interface SaveMessageData {
  sessionId: string;
  content: string;
  type: string;
  sender: 'USER' | 'BOT' | 'STAFF';
  language?: string;
  userId?: string;
  staffId?: string;
  confidence?: number;
  source?: string;
  isEscalated?: boolean;
  audioUrl?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
}

export interface GetChatHistoryOptions {
  sessionId: string;
  limit: number;
  offset: number;
}

export interface GetActiveSessionsOptions {
  institutionId?: string;
  status?: string;
  limit: number;
  offset: number;
}

export interface EscalateSessionData {
  sessionId: string;
  reason?: string;
  staffId?: string;
  escalatedBy?: string;
}

export interface GetAnalyticsOptions {
  institutionId?: string;
  startDate?: string;
  endDate?: string;
  groupBy: string;
}

export interface SearchMessagesOptions {
  query: string;
  institutionId?: string;
  sessionId?: string;
  limit: number;
  offset: number;
}

export class ChatService {
  /**
   * Create a new chat session or get existing one
   */
  async createOrGetSession(data: CreateSessionData) {
    try {
      const sessionId = data.sessionId || uuidv4();

      // Try to find existing session
      let session = await prisma.chatSession.findUnique({
        where: { sessionId },
        include: {
          institution: true,
          user: true,
          assignedStaff: true
        }
      });

      // If session doesn't exist, create new one
      if (!session) {
        session = await prisma.chatSession.create({
          data: {
            sessionId,
            userId: data.userId,
            institutionId: data.institutionId || 'default', // TODO: Get from domain or context
            language: data.language || 'en',
            userAgent: data.userAgent,
            ipAddress: data.ipAddress,
            metadata: {
              createdAt: new Date().toISOString(),
              userAgent: data.userAgent,
              ipAddress: data.ipAddress
            }
          },
          include: {
            institution: true,
            user: true,
            assignedStaff: true
          }
        });

        logger.info(`Created new chat session: ${sessionId}`);
      }

      return session;
    } catch (error) {
      logger.error('Error creating/getting session:', error);
      throw error;
    }
  }

  /**
   * Save a message to the database
   */
  async saveMessage(data: SaveMessageData) {
    try {
      const message = await prisma.message.create({
        data: {
          content: data.content,
          type: data.type.toUpperCase() as any,
          sender: data.sender,
          language: data.language || 'en',
          userId: data.userId,
          staffId: data.staffId,
          sessionId: data.sessionId,
          confidence: data.confidence,
          source: data.source,
          isEscalated: data.isEscalated || false,
          audioUrl: data.audioUrl,
          fileUrl: data.fileUrl,
          fileName: data.fileName,
          fileSize: data.fileSize,
          status: 'SENT'
        },
        include: {
          user: true,
          staff: true,
          session: true
        }
      });

      logger.info(`Saved message: ${message.id}`);
      return message;
    } catch (error) {
      logger.error('Error saving message:', error);
      throw error;
    }
  }

  /**
   * Get chat history for a session
   */
  async getChatHistory(options: GetChatHistoryOptions) {
    try {
      const messages = await prisma.message.findMany({
        where: { sessionId: options.sessionId },
        include: {
          user: true,
          staff: true
        },
        orderBy: { createdAt: 'asc' },
        take: options.limit,
        skip: options.offset
      });

      return messages;
    } catch (error) {
      logger.error('Error getting chat history:', error);
      throw error;
    }
  }

  /**
   * Get active chat sessions
   */
  async getActiveSessions(options: GetActiveSessionsOptions) {
    try {
      const where: any = {};

      if (options.institutionId) {
        where.institutionId = options.institutionId;
      }

      if (options.status) {
        where.status = options.status;
      }

      const sessions = await prisma.chatSession.findMany({
        where,
        include: {
          institution: true,
          user: true,
          assignedStaff: true,
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' }
          },
          _count: {
            select: { messages: true }
          }
        },
        orderBy: { lastMessageAt: 'desc' },
        take: options.limit,
        skip: options.offset
      });

      return sessions;
    } catch (error) {
      logger.error('Error getting active sessions:', error);
      throw error;
    }
  }

  /**
   * Close a chat session
   */
  async closeSession(sessionId: string) {
    try {
      const session = await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          status: 'CLOSED',
          updatedAt: new Date()
        },
        include: {
          institution: true,
          user: true,
          assignedStaff: true
        }
      });

      logger.info(`Closed session: ${sessionId}`);
      return session;
    } catch (error) {
      logger.error('Error closing session:', error);
      throw error;
    }
  }

  /**
   * Escalate a chat session
   */
  async escalateSession(data: EscalateSessionData) {
    try {
      const session = await prisma.chatSession.update({
        where: { id: data.sessionId },
        data: {
          status: 'ESCALATED',
          assignedStaffId: data.staffId,
          updatedAt: new Date(),
          metadata: {
            escalatedAt: new Date().toISOString(),
            escalatedBy: data.escalatedBy,
            reason: data.reason
          }
        },
        include: {
          institution: true,
          user: true,
          assignedStaff: true
        }
      });

      logger.info(`Escalated session: ${data.sessionId}`);
      return session;
    } catch (error) {
      logger.error('Error escalating session:', error);
      throw error;
    }
  }

  /**
   * Get session details
   */
  async getSessionDetails(sessionId: string) {
    try {
      const session = await prisma.chatSession.findUnique({
        where: { id: sessionId },
        include: {
          institution: true,
          user: true,
          assignedStaff: true,
          messages: {
            include: {
              user: true,
              staff: true
            },
            orderBy: { createdAt: 'asc' }
          }
        }
      });

      if (!session) {
        throw new Error('Session not found');
      }

      return session;
    } catch (error) {
      logger.error('Error getting session details:', error);
      throw error;
    }
  }

  /**
   * Update message status
   */
  async updateMessageStatus(messageId: string, status: string) {
    try {
      const message = await prisma.message.update({
        where: { id: messageId },
        data: { status: status.toUpperCase() as any },
        include: {
          user: true,
          staff: true,
          session: true
        }
      });

      return message;
    } catch (error) {
      logger.error('Error updating message status:', error);
      throw error;
    }
  }

  /**
   * Update session
   */
  async updateSession(sessionId: string, data: any) {
    try {
      const session = await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          ...data,
          updatedAt: new Date()
        }
      });

      return session;
    } catch (error) {
      logger.error('Error updating session:', error);
      throw error;
    }
  }

  /**
   * Get chat analytics
   */
  async getAnalytics(options: GetAnalyticsOptions) {
    try {
      const where: any = {};

      if (options.institutionId) {
        where.institutionId = options.institutionId;
      }

      if (options.startDate && options.endDate) {
        where.createdAt = {
          gte: new Date(options.startDate),
          lte: new Date(options.endDate)
        };
      }

      // Get basic metrics
      const totalSessions = await prisma.chatSession.count({ where });
      const activeSessions = await prisma.chatSession.count({
        where: { ...where, status: 'ACTIVE' }
      });
      const escalatedSessions = await prisma.chatSession.count({
        where: { ...where, status: 'ESCALATED' }
      });
      const closedSessions = await prisma.chatSession.count({
        where: { ...where, status: 'CLOSED' }
      });

      // Get message statistics
      const totalMessages = await prisma.message.count({
        where: {
          session: where
        }
      });

      const botMessages = await prisma.message.count({
        where: {
          session: where,
          sender: 'BOT'
        }
      });

      const userMessages = await prisma.message.count({
        where: {
          session: where,
          sender: 'USER'
        }
      });

      // Get language distribution
      const languageStats = await prisma.message.groupBy({
        by: ['language'],
        where: {
          session: where
        },
        _count: {
          language: true
        }
      });

      // Get average response time (simplified)
      const sessionsWithMessages = await prisma.chatSession.findMany({
        where,
        include: {
          messages: {
            orderBy: { createdAt: 'asc' }
          }
        }
      });

      let totalResponseTime = 0;
      let responseCount = 0;

      sessionsWithMessages.forEach(session => {
        const messages = session.messages;
        for (let i = 0; i < messages.length - 1; i++) {
          if (messages[i].sender === 'USER' && messages[i + 1].sender === 'BOT') {
            const responseTime = messages[i + 1].createdAt.getTime() - messages[i].createdAt.getTime();
            totalResponseTime += responseTime;
            responseCount++;
          }
        }
      });

      const averageResponseTime = responseCount > 0 ? totalResponseTime / responseCount : 0;

      return {
        totalSessions,
        activeSessions,
        escalatedSessions,
        closedSessions,
        totalMessages,
        botMessages,
        userMessages,
        averageResponseTime,
        languageStats: languageStats.map(stat => ({
          language: stat.language,
          count: stat._count.language
        })),
        escalationRate: totalSessions > 0 ? (escalatedSessions / totalSessions) * 100 : 0,
        resolutionRate: totalSessions > 0 ? (closedSessions / totalSessions) * 100 : 0
      };
    } catch (error) {
      logger.error('Error getting analytics:', error);
      throw error;
    }
  }

  /**
   * Search messages
   */
  async searchMessages(options: SearchMessagesOptions) {
    try {
      const where: any = {
        content: {
          contains: options.query,
          mode: 'insensitive'
        }
      };

      if (options.institutionId) {
        where.session = {
          institutionId: options.institutionId
        };
      }

      if (options.sessionId) {
        where.sessionId = options.sessionId;
      }

      const messages = await prisma.message.findMany({
        where,
        include: {
          user: true,
          staff: true,
          session: {
            include: {
              institution: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: options.limit,
        skip: options.offset
      });

      return messages;
    } catch (error) {
      logger.error('Error searching messages:', error);
      throw error;
    }
  }
}
