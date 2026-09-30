import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '@/utils/logger';
import { ChatService } from './chatService';
import { NotificationService } from './notificationService';
import { AuthRequest } from '@/middleware/auth';
import jwt from 'jsonwebtoken';

export interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email: string;
    role: string;
    institutionId?: string;
  };
}

export class SocketService {
  private chatService: ChatService;
  private notificationService: NotificationService;
  private connectedUsers: Map<string, AuthenticatedSocket> = new Map();
  private connectedStaff: Map<string, AuthenticatedSocket> = new Map();

  constructor() {
    this.chatService = new ChatService();
    this.notificationService = new NotificationService();
  }

  /**
   * Setup socket handlers
   */
  setupSocketHandlers(io: SocketIOServer): void {
    // Authentication middleware
    io.use(this.authenticateSocket.bind(this));

    io.on('connection', (socket: AuthenticatedSocket) => {
      this.handleConnection(socket, io);
    });

    logger.info('Socket.IO handlers setup completed');
  }

  /**
   * Authenticate socket connection
   */
  private async authenticateSocket(socket: AuthenticatedSocket, next: Function): Promise<void> {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      // Verify JWT token
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;

      // Attach user info to socket
      socket.user = {
        id: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        institutionId: decoded.institutionId
      };

      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication error: Invalid token'));
    }
  }

  /**
   * Handle new socket connection
   */
  private handleConnection(socket: AuthenticatedSocket, io: SocketIOServer): void {
    const user = socket.user;
    
    if (!user) {
      socket.disconnect();
      return;
    }

    logger.info(`User connected: ${user.email} (${user.id})`);

    // Store connected user
    this.connectedUsers.set(user.id, socket);

    // Join user to their institution room
    if (user.institutionId) {
      socket.join(`institution:${user.institutionId}`);
    }

    // Join user to their personal room
    socket.join(`user:${user.id}`);

    // If user is staff, join staff room
    if (user.role === 'ADMIN' || user.role === 'STAFF' || user.role === 'MANAGER') {
      this.connectedStaff.set(user.id, socket);
      socket.join('staff');
      
      if (user.institutionId) {
        socket.join(`staff:${user.institutionId}`);
      }
    }

    // Handle chat events
    this.setupChatHandlers(socket, io);

    // Handle notification events
    this.setupNotificationHandlers(socket, io);

    // Handle typing indicators
    this.setupTypingHandlers(socket, io);

    // Handle disconnection
    socket.on('disconnect', () => {
      this.handleDisconnection(socket);
    });

    // Send connection confirmation
    socket.emit('connected', {
      message: 'Connected successfully',
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    });
  }

  /**
   * Setup chat event handlers
   */
  private setupChatHandlers(socket: AuthenticatedSocket, io: SocketIOServer): void {
    // Send message
    socket.on('send_message', async (data) => {
      try {
        const { content, type, language, sessionId, institutionId } = data;
        const user = socket.user!;

        // Create or get session
        const session = await this.chatService.createOrGetSession({
          sessionId,
          userId: user.id,
          institutionId: institutionId || user.institutionId,
          language,
          userAgent: socket.handshake.headers['user-agent'],
          ipAddress: socket.handshake.address
        });

        // Save user message
        const userMessage = await this.chatService.saveMessage({
          sessionId: session.id,
          content,
          type,
          sender: 'USER',
          language,
          userId: user.id
        });

        // Broadcast message to session participants
        io.to(`session:${session.id}`).emit('message_received', {
          message: userMessage,
          sessionId: session.id
        });

        // Notify staff if they're online
        if (user.institutionId) {
          io.to(`staff:${user.institutionId}`).emit('new_message', {
            sessionId: session.id,
            message: userMessage,
            user: {
              id: user.id,
              email: user.email
            }
          });
        }

      } catch (error) {
        logger.error('Error handling send_message:', error);
        socket.emit('error', {
          message: 'Failed to send message',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Join chat session
    socket.on('join_session', async (data) => {
      try {
        const { sessionId } = data;
        const user = socket.user!;

        // Verify user has access to this session
        const session = await this.chatService.getSessionDetails(sessionId);
        
        if (session.userId !== user.id && user.role !== 'ADMIN' && user.role !== 'STAFF') {
          socket.emit('error', { message: 'Access denied to this session' });
          return;
        }

        // Join session room
        socket.join(`session:${sessionId}`);

        // Get chat history
        const messages = await this.chatService.getChatHistory({
          sessionId,
          limit: 50,
          offset: 0
        });

        // Send chat history
        socket.emit('chat_history', {
          sessionId,
          messages
        });

        logger.info(`User ${user.email} joined session ${sessionId}`);

      } catch (error) {
        logger.error('Error handling join_session:', error);
        socket.emit('error', {
          message: 'Failed to join session',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Leave chat session
    socket.on('leave_session', (data) => {
      const { sessionId } = data;
      socket.leave(`session:${sessionId}`);
      logger.info(`User ${socket.user?.email} left session ${sessionId}`);
    });
  }

  /**
   * Setup notification event handlers
   */
  private setupNotificationHandlers(socket: AuthenticatedSocket, io: SocketIOServer): void {
    // Get notifications
    socket.on('get_notifications', async () => {
      try {
        const user = socket.user!;
        
        const notifications = await this.notificationService.getNotifications({
          userId: user.role === 'ADMIN' ? undefined : user.id,
          staffId: ['ADMIN', 'STAFF', 'MANAGER'].includes(user.role) ? user.id : undefined,
          institutionId: user.institutionId,
          isRead: false,
          limit: 20
        });

        socket.emit('notifications', notifications);

      } catch (error) {
        logger.error('Error getting notifications:', error);
        socket.emit('error', {
          message: 'Failed to get notifications',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    // Mark notification as read
    socket.on('mark_notification_read', async (data) => {
      try {
        const { notificationId } = data;
        await this.notificationService.markAsRead(notificationId);
        
        socket.emit('notification_read', { notificationId });

      } catch (error) {
        logger.error('Error marking notification as read:', error);
        socket.emit('error', {
          message: 'Failed to mark notification as read',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });
  }

  /**
   * Setup typing indicator handlers
   */
  private setupTypingHandlers(socket: AuthenticatedSocket, io: SocketIOServer): void {
    // Start typing
    socket.on('typing_start', (data) => {
      const { sessionId } = data;
      const user = socket.user!;

      socket.to(`session:${sessionId}`).emit('user_typing', {
        sessionId,
        userId: user.id,
        userName: user.email,
        isTyping: true
      });
    });

    // Stop typing
    socket.on('typing_stop', (data) => {
      const { sessionId } = data;
      const user = socket.user!;

      socket.to(`session:${sessionId}`).emit('user_typing', {
        sessionId,
        userId: user.id,
        userName: user.email,
        isTyping: false
      });
    });
  }

  /**
   * Handle socket disconnection
   */
  private handleDisconnection(socket: AuthenticatedSocket): void {
    const user = socket.user;
    
    if (user) {
      logger.info(`User disconnected: ${user.email} (${user.id})`);

      // Remove from connected users
      this.connectedUsers.delete(user.id);

      // Remove from connected staff
      if (this.connectedStaff.has(user.id)) {
        this.connectedStaff.delete(user.id);
      }

      // Notify staff if they're offline
      if (user.role === 'ADMIN' || user.role === 'STAFF' || user.role === 'MANAGER') {
        socket.to('staff').emit('staff_offline', {
          userId: user.id,
          email: user.email
        });
      }
    }
  }

  /**
   * Send message to specific user
   */
  public sendToUser(userId: string, event: string, data: any): void {
    const userSocket = this.connectedUsers.get(userId);
    if (userSocket) {
      userSocket.emit(event, data);
    }
  }

  /**
   * Send message to all staff
   */
  public sendToStaff(event: string, data: any, institutionId?: string): void {
    const room = institutionId ? `staff:${institutionId}` : 'staff';
    
    // Get all connected staff sockets
    const staffSockets = Array.from(this.connectedStaff.values());
    
    staffSockets.forEach(socket => {
      if (socket.rooms.has(room)) {
        socket.emit(event, data);
      }
    });
  }

  /**
   * Send message to institution
   */
  public sendToInstitution(institutionId: string, event: string, data: any): void {
    // This would be implemented with the io instance
    // io.to(`institution:${institutionId}`).emit(event, data);
  }

  /**
   * Get connected users count
   */
  public getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }

  /**
   * Get connected staff count
   */
  public getConnectedStaffCount(): number {
    return this.connectedStaff.size;
  }

  /**
   * Check if user is online
   */
  public isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  /**
   * Check if staff is online
   */
  public isStaffOnline(userId: string): boolean {
    return this.connectedStaff.has(userId);
  }
}

// Export singleton instance
export const socketService = new SocketService();

// Export setup function
export const setupSocketHandlers = (io: SocketIOServer): void => {
  socketService.setupSocketHandlers(io);
};
