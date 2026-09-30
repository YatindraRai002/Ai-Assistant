import { useState, useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { apiClient } from '@/utils/api';

export interface Message {
  id: string;
  content: string;
  type: 'text' | 'voice' | 'file';
  sender: 'USER' | 'BOT' | 'STAFF';
  language: string;
  timestamp: Date;
  confidence?: number;
  source?: string;
  isEscalated?: boolean;
  audioUrl?: string;
  fileUrl?: string;
  fileName?: string;
}

export interface SendMessageData {
  content: string;
  language: string;
  type: 'text' | 'voice' | 'file';
}

export interface UseChatOptions {
  institutionId?: string;
  userId?: string;
  sessionId?: string;
  autoConnect?: boolean;
}

export function useChat(institutionId?: string, userId?: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sessionId = `session-${userId || 'anonymous'}-${Date.now()}`;
  const autoConnect = true;

  // Initialize socket connection
  useEffect(() => {
    if (!autoConnect) return;

    const newSocket = io(process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000', {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true
    });

    // Connection events
    newSocket.on('connect', () => {
      setIsConnected(true);
      setError(null);
      console.log('Connected to chat server');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from chat server');
    });

    newSocket.on('connect_error', (error) => {
      setError('Failed to connect to chat server');
      console.error('Connection error:', error);
    });

    // Chat events
    newSocket.on('message_received', (data) => {
      const { message } = data;
      setMessages(prev => [...prev, {
        ...message,
        timestamp: new Date(message.createdAt)
      }]);
    });

    newSocket.on('user_typing', (data) => {
      setIsTyping(data.isTyping);
    });

    newSocket.on('error', (error) => {
      setError(error.message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [autoConnect]);

  // Join session when socket is connected
  useEffect(() => {
    if (socket && isConnected && sessionId) {
      socket.emit('join_session', { sessionId });
    }
  }, [socket, isConnected, sessionId]);

  // Send message
  const sendMessage = useCallback(async (data: SendMessageData) => {
    setIsLoading(true);
    setError(null);

    try {
      // Add user message to local state immediately
      const userMessage: Message = {
        id: `temp-${Date.now()}`,
        content: data.content,
        type: data.type,
        sender: 'USER',
        language: data.language,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, userMessage]);

      // Try socket first, fall back to API
      if (socket && isConnected) {
        socket.emit('send_message', {
          content: data.content,
          type: data.type,
          language: data.language,
          sessionId,
          institutionId
        });
      } else {
        // Fallback to API call
        const response = await apiClient.post('/api/chat/message', {
          content: data.content,
          type: data.type,
          language: data.language,
          sessionId,
          institutionId
        });

        // Add bot response
        const botResponse = response.data.data;
        const botMessage: Message = {
          id: botResponse.id || `bot-${Date.now()}`,
          content: botResponse.content || 'Thank you for your message. I am processing your request.',
          type: 'text',
          sender: 'BOT',
          language: data.language,
          timestamp: new Date(),
          confidence: botResponse.confidence
        };

        setMessages(prev => [...prev, botMessage]);
      }

    } catch (error) {
      setError('Failed to send message');
      console.error('Error sending message:', error);
      
      // Add error message
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        content: 'Sorry, I\'m having trouble connecting right now. Please try again later.',
        type: 'text',
        sender: 'BOT',
        language: data.language,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [socket, isConnected, sessionId, institutionId]);

  // Send text message
  const sendTextMessage = useCallback((content: string, language: string = 'en') => {
    return sendMessage({
      content,
      language,
      type: 'text'
    });
  }, [sendMessage]);

  // Send voice message
  const sendVoiceMessage = useCallback((audioBlob: Blob, language: string = 'en') => {
    // Convert blob to base64 for transmission
    const reader = new FileReader();
    reader.onload = () => {
      const base64Audio = reader.result as string;
      sendMessage({
        content: base64Audio,
        language,
        type: 'voice'
      });
    };
    reader.readAsDataURL(audioBlob);
  }, [sendMessage]);

  // Send file message
  const sendFileMessage = useCallback((file: File, language: string = 'en') => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64File = reader.result as string;
      sendMessage({
        content: base64File,
        language,
        type: 'file'
      });
    };
    reader.readAsDataURL(file);
  }, [sendMessage]);

  // Get chat history
  const getChatHistory = useCallback(async (sessionId: string) => {
    try {
      const response = await apiClient.get(`/api/chat/history/${sessionId}`);
      const { messages: historyMessages } = response.data.data;
      
      setMessages(historyMessages.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.createdAt)
      })));
    } catch (error) {
      setError('Failed to load chat history');
      console.error('Error loading chat history:', error);
    }
  }, []);

  // Clear messages
  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  // Start typing indicator
  const startTyping = useCallback(() => {
    if (socket && sessionId) {
      socket.emit('typing_start', { sessionId });
    }
  }, [socket, sessionId]);

  // Stop typing indicator
  const stopTyping = useCallback(() => {
    if (socket && sessionId) {
      socket.emit('typing_stop', { sessionId });
    }
  }, [socket, sessionId]);

  // Disconnect socket
  const disconnect = useCallback(() => {
    if (socket) {
      socket.close();
      setSocket(null);
      setIsConnected(false);
    }
  }, [socket]);

  // Reconnect socket
  const reconnect = useCallback(() => {
    disconnect();
    // Socket will reconnect automatically due to useEffect
  }, [disconnect]);

  return {
    messages,
    isLoading,
    isTyping,
    isConnected,
    error,
    sendMessage,
    sendTextMessage,
    sendVoiceMessage,
    sendFileMessage,
    getChatHistory,
    clearMessages,
    startTyping,
    stopTyping,
    disconnect,
    reconnect
  };
}