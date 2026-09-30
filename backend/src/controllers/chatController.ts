import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '@/utils/logger';
import { AuthRequest } from '@/middleware/auth';
import { ChatService } from '@/services/chatService';
import { AIService } from '@/services/aiService';
import { NotificationService } from '@/services/notificationService';

const prisma = new PrismaClient();

export class ChatController {
  private chatService: ChatService;
  private aiService: AIService;
  private notificationService: NotificationService;

  constructor() {
    this.chatService = new ChatService();
    this.aiService = new AIService();
    this.notificationService = new NotificationService();
  }

  /**
   * Send a message and get AI response
   */
  async sendMessage(req: AuthRequest, res: Response) {
    try {
      const { content, type, language, sessionId, institutionId } = req.body;
      const userId = req.user?.id;

      // Create or get session
      const session = await this.chatService.createOrGetSession({
        sessionId,
        userId,
        institutionId,
        language,
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip
      });

      // Save user message
      const userMessage = await this.chatService.saveMessage({
        sessionId: session.id,
        content,
        type,
        sender: 'USER',
        language,
        userId
      });

      // Get AI response
      const aiResponse = await this.aiService.processMessage({
        content,
        type,
        language,
        sessionId: session.id,
        institutionId: session.institutionId,
        userId
      });

      // Save AI response
      const botMessage = await this.chatService.saveMessage({
        sessionId: session.id,
        content: aiResponse.content,
        type: 'text',
        sender: 'BOT',
        language,
        confidence: aiResponse.confidence,
        source: aiResponse.source,
        isEscalated: aiResponse.isEscalated
      });

      // If escalated, notify staff
      if (aiResponse.isEscalated) {
        await this.notificationService.notifyStaffEscalation({
          sessionId: session.id,
          institutionId: session.institutionId,
          message: content,
          userId
        });
      }

      // Update session
      await this.chatService.updateSession(session.id, {
        lastMessageAt: new Date(),
        status: aiResponse.isEscalated ? 'ESCALATED' : 'ACTIVE'
      });

      res.json({
        success: true,
        data: {
          sessionId: session.id,
          userMessage,
          botMessage,
          isEscalated: aiResponse.isEscalated
        }
      });

    } catch (error) {
      logger.error('Error sending message:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to send message',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get chat history for a session
   */
  async getChatHistory(req: AuthRequest, res: Response) {
    try {
      const { sessionId } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      const messages = await this.chatService.getChatHistory({
        sessionId,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      });

      res.json({
        success: true,
        data: {
          messages,
          total: messages.length,
          hasMore: messages.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting chat history:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get chat history',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get active chat sessions
   */
  async getActiveSessions(req: AuthRequest, res: Response) {
    try {
      const { institutionId, status, limit = 20, offset = 0 } = req.query;
      const userRole = req.user?.role;

      // Only admins and staff can view all sessions
      if (userRole !== 'ADMIN' && userRole !== 'STAFF') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const sessions = await this.chatService.getActiveSessions({
        institutionId: institutionId as string,
        status: status as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      });

      res.json({
        success: true,
        data: {
          sessions,
          total: sessions.length,
          hasMore: sessions.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error getting active sessions:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get active sessions',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Close a chat session
   */
  async closeSession(req: AuthRequest, res: Response) {
    try {
      const { sessionId } = req.params;
      const userRole = req.user?.role;

      // Only admins and staff can close sessions
      if (userRole !== 'ADMIN' && userRole !== 'STAFF') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const session = await this.chatService.closeSession(sessionId);

      res.json({
        success: true,
        data: { session }
      });

    } catch (error) {
      logger.error('Error closing session:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to close session',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Escalate a chat session to human staff
   */
  async escalateSession(req: AuthRequest, res: Response) {
    try {
      const { sessionId } = req.params;
      const { reason, staffId } = req.body;
      const userRole = req.user?.role;

      // Only admins and staff can escalate sessions
      if (userRole !== 'ADMIN' && userRole !== 'STAFF') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const session = await this.chatService.escalateSession({
        sessionId,
        reason,
        staffId,
        escalatedBy: req.user?.id
      });

      // Notify assigned staff
      if (staffId) {
        await this.notificationService.notifyStaffAssignment({
          sessionId,
          staffId,
          reason
        });
      }

      res.json({
        success: true,
        data: { session }
      });

    } catch (error) {
      logger.error('Error escalating session:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to escalate session',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get session details
   */
  async getSessionDetails(req: AuthRequest, res: Response) {
    try {
      const { sessionId } = req.params;
      const userRole = req.user?.role;

      const session = await this.chatService.getSessionDetails(sessionId);

      // Check permissions
      if (userRole !== 'ADMIN' && userRole !== 'STAFF' && session.userId !== req.user?.id) {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      res.json({
        success: true,
        data: { session }
      });

    } catch (error) {
      logger.error('Error getting session details:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to get session details',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Update message status
   */
  async updateMessageStatus(req: AuthRequest, res: Response) {
    try {
      const { messageId } = req.params;
      const { status } = req.body;

      const message = await this.chatService.updateMessageStatus(messageId, status);

      res.json({
        success: true,
        data: { message }
      });

    } catch (error) {
      logger.error('Error updating message status:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to update message status',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }

  /**
   * Get chat analytics
   */
  async getAnalytics(req: AuthRequest, res: Response) {
    try {
      const { institutionId, startDate, endDate, groupBy = 'day' } = req.query;
      const userRole = req.user?.role;

      // Only admins and staff can view analytics
      if (userRole !== 'ADMIN' && userRole !== 'STAFF') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const analytics = await this.chatService.getAnalytics({
        institutionId: institutionId as string,
        startDate: startDate as string,
        endDate: endDate as string,
        groupBy: groupBy as string
      });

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
   * Search messages
   */
  async searchMessages(req: AuthRequest, res: Response) {
    try {
      const { query, institutionId, sessionId, limit = 20, offset = 0 } = req.query;
      const userRole = req.user?.role;

      // Only admins and staff can search messages
      if (userRole !== 'ADMIN' && userRole !== 'STAFF') {
        return res.status(403).json({
          success: false,
          error: { message: 'Insufficient permissions' }
        });
      }

      const messages = await this.chatService.searchMessages({
        query: query as string,
        institutionId: institutionId as string,
        sessionId: sessionId as string,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      });

      res.json({
        success: true,
        data: {
          messages,
          total: messages.length,
          hasMore: messages.length === parseInt(limit as string)
        }
      });

    } catch (error) {
      logger.error('Error searching messages:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to search messages',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      });
    }
  }
}
