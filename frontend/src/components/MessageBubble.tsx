'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Bot, 
  Volume2, 
  VolumeX, 
  Download, 
  FileText,
  Clock,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Message } from '@/hooks/useChat';

interface MessageBubbleProps {
  message: Message;
  onPlayAudio?: (audioUrl: string) => void;
  isPlaying?: boolean;
}

export function MessageBubble({ message, onPlayAudio, isPlaying }: MessageBubbleProps) {
  const [showTimestamp, setShowTimestamp] = useState(false);

  const isUser = message.sender === 'USER';
  const isBot = message.sender === 'BOT';
  const isStaff = message.sender === 'STAFF';

  const getSenderIcon = () => {
    if (isUser) return <User className="w-4 h-4" />;
    if (isStaff) return <User className="w-4 h-4" />;
    return <Bot className="w-4 h-4" />;
  };

  const getSenderName = () => {
    if (isUser) return 'You';
    if (isStaff) return 'Staff';
    return 'AI Assistant';
  };

  const getStatusIcon = () => {
    if (message.isEscalated) {
      return <AlertCircle className="w-3 h-3 text-orange-500" />;
    }
    if (message.confidence && message.confidence > 0.8) {
      return <CheckCircle className="w-3 h-3 text-green-500" />;
    }
    return <Clock className="w-3 h-3 text-gray-400" />;
  };

  const formatTimestamp = (timestamp: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(timestamp);
  };

  const handlePlayAudio = () => {
    if (message.audioUrl && onPlayAudio) {
      onPlayAudio(message.audioUrl);
    }
  };

  const handleDownloadFile = () => {
    if (message.fileUrl) {
      const link = document.createElement('a');
      link.href = message.fileUrl;
      link.download = message.fileName || 'file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`flex max-w-[80%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 ${isUser ? 'ml-3' : 'mr-3'}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            isUser 
              ? 'bg-blue-500 text-white' 
              : isStaff 
                ? 'bg-green-500 text-white'
                : 'bg-gray-500 text-white'
          }`}>
            {getSenderIcon()}
          </div>
        </div>

        {/* Message Content */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          {/* Sender Name */}
          <div className={`text-xs text-gray-500 mb-1 ${isUser ? 'text-right' : 'text-left'}`}>
            {getSenderName()}
            {message.confidence && (
              <span className="ml-2">
                {getStatusIcon()}
              </span>
            )}
          </div>

          {/* Message Bubble */}
          <div
            className={`relative px-4 py-2 rounded-2xl ${
              isUser
                ? 'bg-blue-500 text-white'
                : isStaff
                  ? 'bg-green-100 text-green-900 border border-green-200'
                  : 'bg-gray-100 text-gray-900 border border-gray-200'
            } ${message.isEscalated ? 'border-orange-300 bg-orange-50' : ''}`}
            onMouseEnter={() => setShowTimestamp(true)}
            onMouseLeave={() => setShowTimestamp(false)}
          >
            {/* Text Content */}
            {message.type === 'text' && (
              <div className="whitespace-pre-wrap break-words">
                {message.content}
              </div>
            )}

            {/* Voice Content */}
            {message.type === 'voice' && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePlayAudio}
                  className={`p-2 rounded-full transition-colors ${
                    isPlaying
                      ? 'bg-red-500 text-white'
                      : isUser
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {isPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <span className="text-sm">
                  {isPlaying ? 'Playing...' : 'Voice message'}
                </span>
              </div>
            )}

            {/* File Content */}
            {message.type === 'file' && (
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4" />
                <span className="text-sm">{message.fileName || 'File'}</span>
                {message.fileUrl && (
                  <button
                    onClick={handleDownloadFile}
                    className="p-1 rounded hover:bg-gray-200 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {/* Source Information */}
            {message.source && message.source !== 'ai_generated' && (
              <div className="mt-2 text-xs opacity-75">
                Source: {message.source}
              </div>
            )}

            {/* Escalation Notice */}
            {message.isEscalated && (
              <div className="mt-2 text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">
                This conversation has been escalated to human staff
              </div>
            )}
          </div>

          {/* Timestamp */}
          {showTimestamp && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`text-xs text-gray-400 mt-1 ${isUser ? 'text-right' : 'text-left'}`}
            >
              {formatTimestamp(message.timestamp)}
            </motion.div>
          )}

          {/* Confidence Score */}
          {message.confidence && (
            <div className={`text-xs text-gray-400 mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
              Confidence: {Math.round(message.confidence * 100)}%
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}