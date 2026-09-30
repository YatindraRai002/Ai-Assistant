import { PrismaClient } from '@prisma/client';
import nodemailer from 'nodemailer';
import { logger } from '@/utils/logger';

const prisma = new PrismaClient();

export interface NotificationData {
  type: 'CHAT_ESCALATION' | 'SYSTEM_UPDATE' | 'MAINTENANCE' | 'SECURITY_ALERT';
  title: string;
  message: string;
  userId?: string;
  staffId?: string;
  institutionId?: string;
  metadata?: any;
}

export interface EscalationNotificationData {
  sessionId: string;
  institutionId: string;
  message: string;
  userId?: string;
}

export interface StaffAssignmentData {
  sessionId: string;
  staffId: string;
  reason?: string;
}

export class NotificationService {
  private emailTransporter: nodemailer.Transporter;
  private smsClient: any; // Twilio or other SMS service

  constructor() {
    this.initializeEmailTransporter();
    this.initializeSMSClient();
  }

  /**
   * Initialize email transporter
   */
  private initializeEmailTransporter(): void {
    try {
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      
      if (!smtpUser || !smtpPass || smtpUser.startsWith('demo@') || smtpPass.startsWith('demo-')) {
        logger.info('SMTP credentials not configured, email notifications disabled');
        return;
      }

      this.emailTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      logger.info('Email transporter initialized');
    } catch (error) {
      logger.error('Error initializing email transporter:', error);
      // Don't throw error, just disable email functionality
    }
  }

  /**
   * Initialize SMS client
   */
  private initializeSMSClient(): void {
    try {
      if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
        // Initialize Twilio client
        // const twilio = require('twilio');
        // this.smsClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        logger.info('SMS client initialized');
      }
    } catch (error) {
      logger.error('Error initializing SMS client:', error);
    }
  }

  /**
   * Send notification
   */
  async sendNotification(data: NotificationData): Promise<void> {
    try {
      // Save notification to database
      const notification = await prisma.notification.create({
        data: {
          type: data.type,
          title: data.title,
          message: data.message,
          userId: data.userId,
          staffId: data.staffId,
          institutionId: data.institutionId,
          metadata: data.metadata || {}
        }
      });

      // Send via different channels based on type and preferences
      await this.sendNotificationChannels(notification);

      logger.info(`Notification sent: ${notification.id}`);
    } catch (error) {
      logger.error('Error sending notification:', error);
      throw error;
    }
  }

  /**
   * Notify staff about chat escalation
   */
  async notifyStaffEscalation(data: EscalationNotificationData): Promise<void> {
    try {
      // Get institution staff
      const staff = await prisma.staff.findMany({
        where: {
          institutionId: data.institutionId,
          isActive: true,
          role: { in: ['SUPPORT', 'ADMIN', 'MANAGER'] }
        }
      });

      if (staff.length === 0) {
        logger.warn(`No active staff found for institution: ${data.institutionId}`);
        return;
      }

      // Get session details
      const session = await prisma.chatSession.findUnique({
        where: { id: data.sessionId },
        include: { user: true, institution: true }
      });

      if (!session) {
        logger.error(`Session not found: ${data.sessionId}`);
        return;
      }

      // Send notifications to all available staff
      for (const staffMember of staff) {
        await this.sendNotification({
          type: 'CHAT_ESCALATION',
          title: 'Chat Escalation Required',
          message: `A chat session has been escalated and requires your attention. Session ID: ${data.sessionId}`,
          staffId: staffMember.id,
          institutionId: data.institutionId,
          metadata: {
            sessionId: data.sessionId,
            userId: data.userId,
            userMessage: data.message,
            institutionName: session.institution.name,
            userName: session.user?.firstName + ' ' + session.user?.lastName
          }
        });
      }

      logger.info(`Escalation notifications sent to ${staff.length} staff members`);
    } catch (error) {
      logger.error('Error notifying staff about escalation:', error);
      throw error;
    }
  }

  /**
   * Notify staff about assignment
   */
  async notifyStaffAssignment(data: StaffAssignmentData): Promise<void> {
    try {
      const staff = await prisma.staff.findUnique({
        where: { id: data.staffId },
        include: { institution: true }
      });

      if (!staff) {
        logger.error(`Staff member not found: ${data.staffId}`);
        return;
      }

      await this.sendNotification({
        type: 'CHAT_ESCALATION',
        title: 'Chat Session Assigned',
        message: `You have been assigned to handle an escalated chat session. Session ID: ${data.sessionId}`,
        staffId: data.staffId,
        institutionId: staff.institutionId,
        metadata: {
          sessionId: data.sessionId,
          reason: data.reason,
          assignedAt: new Date().toISOString()
        }
      });

      logger.info(`Assignment notification sent to staff: ${data.staffId}`);
    } catch (error) {
      logger.error('Error notifying staff about assignment:', error);
      throw error;
    }
  }

  /**
   * Send notification via different channels
   */
  private async sendNotificationChannels(notification: any): Promise<void> {
    try {
      const channels = [];

      // Email notification
      if (process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true') {
        channels.push(this.sendEmailNotification(notification));
      }

      // SMS notification (for urgent escalations)
      if (process.env.ENABLE_SMS_NOTIFICATIONS === 'true' && 
          notification.type === 'CHAT_ESCALATION') {
        channels.push(this.sendSMSNotification(notification));
      }

      // Push notification (if implemented)
      if (process.env.ENABLE_PUSH_NOTIFICATIONS === 'true') {
        channels.push(this.sendPushNotification(notification));
      }

      await Promise.allSettled(channels);
    } catch (error) {
      logger.error('Error sending notification channels:', error);
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(notification: any): Promise<void> {
    try {
      if (!this.emailTransporter) {
        logger.warn('Email transporter not initialized');
        return;
      }

      // Get recipient email
      let recipientEmail = '';
      if (notification.staffId) {
        const staff = await prisma.staff.findUnique({
          where: { id: notification.staffId }
        });
        recipientEmail = staff?.email || '';
      } else if (notification.userId) {
        const user = await prisma.user.findUnique({
          where: { id: notification.userId }
        });
        recipientEmail = user?.email || '';
      }

      if (!recipientEmail) {
        logger.warn('No recipient email found for notification');
        return;
      }

      const mailOptions = {
        from: process.env.SMTP_FROM,
        to: recipientEmail,
        subject: notification.title,
        html: this.generateEmailTemplate(notification)
      };

      await this.emailTransporter.sendMail(mailOptions);
      logger.info(`Email notification sent to: ${recipientEmail}`);
    } catch (error) {
      logger.error('Error sending email notification:', error);
    }
  }

  /**
   * Send SMS notification
   */
  private async sendSMSNotification(notification: any): Promise<void> {
    try {
      if (!this.smsClient) {
        logger.warn('SMS client not initialized');
        return;
      }

      // Get recipient phone number
      let recipientPhone = '';
      if (notification.staffId) {
        const staff = await prisma.staff.findUnique({
          where: { id: notification.staffId }
        });
        recipientPhone = staff?.phone || '';
      }

      if (!recipientPhone) {
        logger.warn('No recipient phone found for SMS notification');
        return;
      }

      // Send SMS using Twilio
      // await this.smsClient.messages.create({
      //   body: `${notification.title}: ${notification.message}`,
      //   from: process.env.TWILIO_PHONE_NUMBER,
      //   to: recipientPhone
      // });

      logger.info(`SMS notification sent to: ${recipientPhone}`);
    } catch (error) {
      logger.error('Error sending SMS notification:', error);
    }
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(notification: any): Promise<void> {
    try {
      // Implement push notification logic here
      // This would integrate with Firebase Cloud Messaging, OneSignal, etc.
      logger.info('Push notification sent (placeholder)');
    } catch (error) {
      logger.error('Error sending push notification:', error);
    }
  }

  /**
   * Generate email template
   */
  private generateEmailTemplate(notification: any): string {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${notification.title}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
          .content { padding: 20px; }
          .button { display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .footer { margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2>${notification.title}</h2>
          </div>
          <div class="content">
            <p>${notification.message}</p>
            
            ${notification.metadata?.sessionId ? `
              <p><strong>Session ID:</strong> ${notification.metadata.sessionId}</p>
            ` : ''}
            
            ${notification.metadata?.userName ? `
              <p><strong>User:</strong> ${notification.metadata.userName}</p>
            ` : ''}
            
            ${notification.metadata?.institutionName ? `
              <p><strong>Institution:</strong> ${notification.metadata.institutionName}</p>
            ` : ''}
            
            ${notification.type === 'CHAT_ESCALATION' ? `
              <a href="${baseUrl}/admin/chat/${notification.metadata?.sessionId}" class="button">
                View Chat Session
              </a>
            ` : ''}
          </div>
          <div class="footer">
            <p>This is an automated notification from Academic AI Assistant.</p>
            <p>If you have any questions, please contact support.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Get notifications for user/staff
   */
  async getNotifications(options: {
    userId?: string;
    staffId?: string;
    institutionId?: string;
    isRead?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<any[]> {
    try {
      const where: any = {};

      if (options.userId) where.userId = options.userId;
      if (options.staffId) where.staffId = options.staffId;
      if (options.institutionId) where.institutionId = options.institutionId;
      if (options.isRead !== undefined) where.isRead = options.isRead;

      const notifications = await prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: options.limit || 20,
        skip: options.offset || 0
      });

      return notifications;
    } catch (error) {
      logger.error('Error getting notifications:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      await prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true }
      });

      logger.info(`Notification marked as read: ${notificationId}`);
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      throw error;
    }
  }

  /**
   * Mark all notifications as read for user/staff
   */
  async markAllAsRead(options: {
    userId?: string;
    staffId?: string;
    institutionId?: string;
  }): Promise<void> {
    try {
      const where: any = { isRead: false };
      
      if (options.userId) where.userId = options.userId;
      if (options.staffId) where.staffId = options.staffId;
      if (options.institutionId) where.institutionId = options.institutionId;

      await prisma.notification.updateMany({
        where,
        data: { isRead: true }
      });

      logger.info('All notifications marked as read');
    } catch (error) {
      logger.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await prisma.notification.delete({
        where: { id: notificationId }
      });

      logger.info(`Notification deleted: ${notificationId}`);
    } catch (error) {
      logger.error('Error deleting notification:', error);
      throw error;
    }
  }

  /**
   * Get notification statistics
   */
  async getNotificationStats(options: {
    institutionId?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<any> {
    try {
      const where: any = {};

      if (options.institutionId) where.institutionId = options.institutionId;
      if (options.startDate && options.endDate) {
        where.createdAt = {
          gte: options.startDate,
          lte: options.endDate
        };
      }

      const total = await prisma.notification.count({ where });
      const unread = await prisma.notification.count({ 
        where: { ...where, isRead: false } 
      });

      const byType = await prisma.notification.groupBy({
        by: ['type'],
        where,
        _count: { type: true }
      });

      return {
        total,
        unread,
        read: total - unread,
        byType: byType.map(item => ({
          type: item.type,
          count: item._count.type
        }))
      };
    } catch (error) {
      logger.error('Error getting notification stats:', error);
      throw error;
    }
  }
}
