'use client';

import { motion } from 'framer-motion';

interface TypingIndicatorProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  color?: 'blue' | 'gray' | 'green';
}

export function TypingIndicator({ 
  className = '', 
  size = 'md', 
  color = 'blue' 
}: TypingIndicatorProps) {
  const sizeClasses = {
    sm: 'w-1 h-1',
    md: 'w-2 h-2',
    lg: 'w-3 h-3'
  };

  const colorClasses = {
    blue: 'bg-blue-500',
    gray: 'bg-gray-400',
    green: 'bg-green-500'
  };

  const containerSize = {
    sm: 'space-x-1',
    md: 'space-x-1.5',
    lg: 'space-x-2'
  };

  return (
    <div className={`flex items-center ${containerSize[size]} ${className}`}>
      <motion.div
        className={`${sizeClasses[size]} ${colorClasses[color]} rounded-full`}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 1, 0.5]
        }}
        transition={{
          duration: 1.4,
          repeat: Infinity,
          delay: 0
        }}
      />
      <motion.div
        className={`${sizeClasses[size]} ${colorClasses[color]} rounded-full`}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 1, 0.5]
        }}
        transition={{
          duration: 1.4,
          repeat: Infinity,
          delay: 0.2
        }}
      />
      <motion.div
        className={`${sizeClasses[size]} ${colorClasses[color]} rounded-full`}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 1, 0.5]
        }}
        transition={{
          duration: 1.4,
          repeat: Infinity,
          delay: 0.4
        }}
      />
    </div>
  );
}

// Alternative typing indicator with text
export function TypingIndicatorWithText({ 
  className = '', 
  text = 'Typing...',
  size = 'md',
  color = 'blue'
}: TypingIndicatorProps & { text?: string }) {
  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const colorClasses = {
    blue: 'text-blue-600',
    gray: 'text-gray-500',
    green: 'text-green-600'
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      <TypingIndicator size={size} color={color} />
      <span className={`${textSizeClasses[size]} ${colorClasses[color]} font-medium`}>
        {text}
      </span>
    </div>
  );
}

// Typing indicator for chat bubbles
export function ChatTypingIndicator({ 
  className = '',
  senderName = 'Someone'
}: { 
  className?: string;
  senderName?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className={`flex items-start space-x-3 ${className}`}
    >
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
        <div className="w-4 h-4 bg-gray-500 rounded-full" />
      </div>

      {/* Typing bubble */}
      <div className="bg-gray-100 border border-gray-200 rounded-2xl px-4 py-3">
        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-500 mb-1">{senderName} is typing</span>
        </div>
        <TypingIndicator size="sm" color="gray" />
      </div>
    </motion.div>
  );
}

// Pulsing dot indicator
export function PulsingDot({ 
  className = '',
  color = 'blue',
  size = 'md'
}: TypingIndicatorProps) {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const colorClasses = {
    blue: 'bg-blue-500',
    gray: 'bg-gray-400',
    green: 'bg-green-500'
  };

  return (
    <motion.div
      className={`${sizeClasses[size]} ${colorClasses[color]} rounded-full ${className}`}
      animate={{
        scale: [1, 1.5, 1],
        opacity: [0.5, 1, 0.5]
      }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut"
      }}
    />
  );
}