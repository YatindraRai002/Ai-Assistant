export interface Message {
  id: string;
  content: string;
  sender: 'user' | 'bot' | 'staff';
  type: 'text' | 'voice' | 'file' | 'image';
  timestamp: string;
  status?: 'sent' | 'delivered' | 'read' | 'failed';
  language?: string;
  audioUrl?: string;
  fileUrl?: string;
  fileName?: string;
  metadata?: {
    confidence?: number;
    source?: string;
    escalation?: boolean;
    staffId?: string;
  };
}

export interface ChatSession {
  id: string;
  userId?: string;
  institutionId: string;
  messages: Message[];
  status: 'active' | 'escalated' | 'closed';
  createdAt: string;
  updatedAt: string;
  language: string;
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    referrer?: string;
  };
}

export interface SendMessageRequest {
  content: string | Blob;
  type: 'text' | 'voice' | 'file';
  language: string;
  sessionId?: string;
  institutionId?: string;
}

export interface SendMessageResponse {
  message: Message;
  sessionId: string;
  escalation?: {
    required: boolean;
    reason?: string;
    staffId?: string;
  };
}

export interface ChatConfig {
  institutionId: string;
  welcomeMessage: string;
  supportedLanguages: string[];
  escalationEnabled: boolean;
  voiceEnabled: boolean;
  fileUploadEnabled: boolean;
  maxFileSize: number;
  allowedFileTypes: string[];
  businessHours: {
    start: string;
    end: string;
    timezone: string;
  };
  staff: {
    id: string;
    name: string;
    status: 'online' | 'offline' | 'busy';
    languages: string[];
  }[];
}

