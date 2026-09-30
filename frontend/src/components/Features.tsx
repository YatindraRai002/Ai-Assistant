'use client';

import { motion } from 'framer-motion';
import { 
  Clock, 
  Languages, 
  Users, 
  FileText, 
  Mic, 
  Brain, 
  Shield, 
  BarChart3,
  MessageSquare,
  Upload,
  Settings,
  Zap
} from 'lucide-react';

const features = [
  {
    icon: Clock,
    title: '24/7 Availability',
    description: 'Round-the-clock support for students and parents, eliminating time zone and office hour limitations.',
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  {
    icon: Languages,
    title: 'Multilingual Support',
    description: 'Native support for Hindi, English, and 8+ regional languages with voice and text capabilities.',
    color: 'text-green-600',
    bgColor: 'bg-green-100',
  },
  {
    icon: Brain,
    title: 'AI-Powered Intelligence',
    description: 'Advanced RAG technology processes your documents to provide accurate, contextual responses.',
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
  },
  {
    icon: Users,
    title: 'Smart Escalation',
    description: 'Intelligent routing to human staff when complex queries require personal attention.',
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
  },
  {
    icon: FileText,
    title: 'Document Processing',
    description: 'Automatically extract and index information from PDFs, circulars, and other documents.',
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-100',
  },
  {
    icon: Mic,
    title: 'Voice Interaction',
    description: 'Students can speak their queries in their preferred language for natural communication.',
    color: 'text-pink-600',
    bgColor: 'bg-pink-100',
  },
  {
    icon: Shield,
    title: 'Secure & Compliant',
    description: 'Enterprise-grade security with GDPR compliance and data encryption at rest and in transit.',
    color: 'text-red-600',
    bgColor: 'bg-red-100',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'Comprehensive insights into query patterns, response times, and user satisfaction.',
    color: 'text-teal-600',
    bgColor: 'bg-teal-100',
  },
  {
    icon: MessageSquare,
    title: 'Live Chat Integration',
    description: 'Seamless handoff to human staff with real-time chat capabilities and notifications.',
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-100',
  },
  {
    icon: Upload,
    title: 'Easy Content Management',
    description: 'Upload documents, manage FAQs, and train the AI through an intuitive dashboard.',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100',
  },
  {
    icon: Settings,
    title: 'Customizable Branding',
    description: 'Match your institution\'s look and feel with customizable themes and branding.',
    color: 'text-gray-600',
    bgColor: 'bg-gray-100',
  },
  {
    icon: Zap,
    title: 'Lightning Fast Setup',
    description: 'Get started in minutes with our simple embed code and guided onboarding process.',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100',
  },
];

export function Features() {
  return (
    <section id="features" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Powerful Features for Modern Education
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Everything you need to transform your institution's communication 
            and provide exceptional support to students and parents.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300"
            >
              <div className={`w-12 h-12 ${feature.bgColor} rounded-lg flex items-center justify-center mb-4`}>
                <feature.icon className={`w-6 h-6 ${feature.color}`} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          viewport={{ once: true }}
          className="text-center mt-16"
        >
          <div className="bg-gradient-to-r from-primary-50 to-accent-50 rounded-2xl p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Ready to Transform Your Institution's Communication?
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Join hundreds of institutions already using our AI assistant to 
              provide better support to their students and parents.
            </p>
            <button className="btn-primary text-lg px-8 py-4">
              Start Your Free Trial Today
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
