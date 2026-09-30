'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageCircle, 
  X, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX,
  Settings,
  User,
  Bot
} from 'lucide-react';
import { useChat } from '@/hooks/useChat';
import { useVoice } from '@/hooks/useVoice';
import { MessageBubble } from './MessageBubble';
import { LanguageSelector } from './LanguageSelector';
import { TypingIndicator } from './TypingIndicator';

interface ChatWidgetProps {
  institutionId?: string;
  userId?: string;
}

export function ChatWidget({ institutionId, userId }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const {
    messages,
    isLoading,
    sendMessage,
    clearMessages,
    isTyping
  } = useChat(institutionId, userId);
  
  const {
    isRecording,
    isPlaying,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio,
    isSupported: isVoiceSupported
  } = useVoice({ language: selectedLanguage });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (content: string) => {
    if (!content.trim()) return;
    
    await sendMessage({
      content: content.trim(),
      language: selectedLanguage,
      type: 'text'
    });
  };

  const handleVoiceMessage = async () => {
    if (isRecording) {
      const audioBlob = await stopRecording();
      if (audioBlob) {
        await sendMessage({
          content: URL.createObjectURL(audioBlob),
          language: selectedLanguage,
          type: 'voice'
        });
      }
    } else {
      await startRecording();
    }
  };

  const handlePlayAudio = (audioUrl: string) => {
    if (isPlaying) {
      stopAudio();
    } else {
      playAudio(audioUrl);
    }
  };

  return (
    <div className="chat-widget">
      {/* Chat Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="chat-widget-button"
            aria-label="Open chat"
          >
            <MessageCircle className="w-6 h-6" />
            {messages.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {messages.length}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Popup */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`chat-widget-popup ${isMinimized ? 'h-12' : ''}`}
          >
            {/* Header */}
            <div className="bg-primary-600 text-white p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Bot className="w-5 h-5" />
                <span className="font-medium">AI Assistant</span>
                {isTyping && <TypingIndicator />}
              </div>
              <div className="flex items-center space-x-2">
                <LanguageSelector
                  selectedLanguage={selectedLanguage}
                  onLanguageChange={setSelectedLanguage}
                />
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1 hover:bg-primary-700 rounded"
                  aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-primary-700 rounded"
                  aria-label="Close chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 h-64">
                  {messages.length === 0 ? (
                    <div className="text-center text-gray-500 py-8">
                      <Bot className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p className="text-sm">
                        Hi! I'm your AI assistant. How can I help you today?
                      </p>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <MessageBubble
                        key={message.id}
                        message={message}
                        onPlayAudio={handlePlayAudio}
                        isPlaying={isPlaying}
                      />
                    ))
                  )}
                  {isLoading && <TypingIndicator />}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="border-t p-4">
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        placeholder="Type your message..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleSendMessage(e.currentTarget.value);
                            e.currentTarget.value = '';
                          }
                        }}
                        disabled={isLoading}
                      />
                    </div>
                    
                    {/* Voice Button */}
                    {isVoiceSupported && (
                      <button
                        onClick={handleVoiceMessage}
                        className={`p-2 rounded-lg transition-colors ${
                          isRecording
                            ? 'bg-red-500 text-white animate-pulse'
                            : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                        }`}
                        aria-label={isRecording ? 'Stop recording' : 'Start recording'}
                      >
                        {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      </button>
                    )}
                    
                    {/* Send Button */}
                    <button
                      onClick={() => {
                        const input = document.querySelector('input[type="text"]') as HTMLInputElement;
                        if (input) {
                          handleSendMessage(input.value);
                          input.value = '';
                        }
                      }}
                      className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                      disabled={isLoading}
                      aria-label="Send message"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                  
                  {/* Quick Actions */}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleSendMessage('What are the admission requirements?')}
                      className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded-full transition-colors"
                    >
                      Admissions
                    </button>
                    <button
                      onClick={() => handleSendMessage('What are the fee details?')}
                      className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded-full transition-colors"
                    >
                      Fees
                    </button>
                    <button
                      onClick={() => handleSendMessage('Show me the timetable')}
                      className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded-full transition-colors"
                    >
                      Timetable
                    </button>
                    <button
                      onClick={() => handleSendMessage('What scholarships are available?')}
                      className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded-full transition-colors"
                    >
                      Scholarships
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
