'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Play, MessageCircle, Globe, Mic, Brain } from 'lucide-react';

export function Hero() {
  return (
    <section className="relative bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 section-padding overflow-hidden">
      <div className="container-custom">
        <div className="text-center">
          {/* Main Heading */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-5xl mx-auto"
          >
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-gray-900 mb-8 leading-tight">
              <span className="gradient-text-primary text-shadow">24/7 AI Assistant</span>
              <br />
              <span className="text-gray-800">for Academic Institutions</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed">
              Streamline student queries with our multilingual AI chatbot. 
              Handle admissions, fees, schedules, and more in Hindi, English, 
              and regional languages with intelligent escalation to human staff.
            </p>
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-6 justify-center mb-16"
          >
            <button className="btn-primary text-lg px-10 py-4 flex items-center justify-center group">
              Start Free Trial
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
            </button>
            <button className="btn-secondary text-lg px-10 py-4 flex items-center justify-center group">
              <Play className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform duration-200" />
              Watch Demo
            </button>
          </motion.div>

          {/* Features Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto"
          >
            <motion.div 
              className="interactive-card group"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 neon-glow">
                <MessageCircle className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Multilingual Support
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Communicate in Hindi, English, and 8+ regional languages with voice and text support.
              </p>
            </motion.div>

            <motion.div 
              className="interactive-card group"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-accent-100 to-accent-200 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 neon-glow-accent">
                <Brain className="w-8 h-8 text-accent-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Smart AI Responses
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Powered by advanced AI with RAG technology for accurate, contextual answers from your documents.
              </p>
            </motion.div>

            <motion.div 
              className="interactive-card group"
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.2 }}
            >
              <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 animate-morphing">
                <Globe className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Easy Integration
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Simple embed code to add the chatbot to your website in minutes.
              </p>
            </motion.div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto"
          >
            <motion.div 
              className="text-center group"
              whileHover={{ scale: 1.1 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-4xl md:text-5xl font-bold text-gradient-animated mb-3 group-hover:scale-110 transition-transform duration-300 text-glow">24/7</div>
              <div className="text-sm font-medium text-gray-600 uppercase tracking-wide">Availability</div>
            </motion.div>
            <motion.div 
              className="text-center group"
              whileHover={{ scale: 1.1 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-4xl md:text-5xl font-bold gradient-text-accent mb-3 group-hover:scale-110 transition-transform duration-300 animate-shimmer">10+</div>
              <div className="text-sm font-medium text-gray-600 uppercase tracking-wide">Languages</div>
            </motion.div>
            <motion.div 
              className="text-center group"
              whileHover={{ scale: 1.1 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-4xl md:text-5xl font-bold text-purple-600 mb-3 group-hover:scale-110 transition-transform duration-300">95%</div>
              <div className="text-sm font-medium text-gray-600 uppercase tracking-wide">Accuracy</div>
            </motion.div>
            <motion.div 
              className="text-center group"
              whileHover={{ scale: 1.1 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-4xl md:text-5xl font-bold text-orange-600 mb-3 group-hover:scale-110 transition-transform duration-300">5min</div>
              <div className="text-sm font-medium text-gray-600 uppercase tracking-wide">Setup Time</div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Enhanced Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-br from-primary-200 to-primary-300 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-br from-accent-200 to-accent-300 rounded-full mix-blend-multiply filter blur-3xl opacity-60 animate-float" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-br from-purple-200 to-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-pulse-slow"></div>
        
        {/* Floating particles */}
        <div className="absolute top-20 left-20 w-2 h-2 bg-primary-400 rounded-full animate-bounce-gentle opacity-60"></div>
        <div className="absolute top-40 right-32 w-3 h-3 bg-accent-400 rounded-full animate-bounce-gentle opacity-60" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute bottom-32 left-32 w-2 h-2 bg-purple-400 rounded-full animate-bounce-gentle opacity-60" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-20 right-20 w-3 h-3 bg-orange-400 rounded-full animate-bounce-gentle opacity-60" style={{ animationDelay: '1.5s' }}></div>
      </div>
    </section>
  );
}

