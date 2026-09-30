'use client';

import { motion } from 'framer-motion';
import { ArrowRight, UserPlus, Upload, MessageCircle, Users } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    title: '1. Institute Onboarding',
    description: 'Sign up and create your institution profile with custom branding and settings.',
    details: [
      'Create your institution account',
      'Set up custom branding and colors',
      'Configure business hours and timezone',
      'Add staff members and their roles'
    ]
  },
  {
    icon: Upload,
    title: '2. Upload Your Data',
    description: 'Upload documents, FAQs, and knowledge base materials to train your AI assistant.',
    details: [
      'Upload admission brochures and forms',
      'Add fee structures and payment details',
      'Include academic calendars and timetables',
      'Set up frequently asked questions'
    ]
  },
  {
    icon: MessageCircle,
    title: '3. Embed & Launch',
    description: 'Get your embed code and add the chatbot to your website in minutes.',
    details: [
      'Copy the provided embed code',
      'Add to your website or portal',
      'Customize appearance and behavior',
      'Test with sample queries'
    ]
  },
  {
    icon: Users,
    title: '4. Monitor & Improve',
    description: 'Track performance, handle escalations, and continuously improve responses.',
    details: [
      'Monitor query analytics and trends',
      'Handle escalated conversations',
      'Update knowledge base regularly',
      'Review and improve AI responses'
    ]
  }
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 bg-gray-50">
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
            How It Works
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get your AI assistant up and running in just 4 simple steps. 
            No technical expertise required.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="space-y-12">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: index * 0.2 }}
              viewport={{ once: true }}
              className={`flex flex-col lg:flex-row items-center gap-8 ${
                index % 2 === 1 ? 'lg:flex-row-reverse' : ''
              }`}
            >
              {/* Content */}
              <div className="flex-1">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mr-4">
                    <step.icon className="w-6 h-6 text-primary-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    {step.title}
                  </h3>
                </div>
                <p className="text-lg text-gray-600 mb-6">
                  {step.description}
                </p>
                <ul className="space-y-2">
                  {step.details.map((detail, detailIndex) => (
                    <li key={detailIndex} className="flex items-start">
                      <div className="w-2 h-2 bg-primary-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                      <span className="text-gray-600">{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Visual */}
              <div className="flex-1">
                <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
                  <div className="aspect-video bg-gradient-to-br from-primary-50 to-accent-50 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <step.icon className="w-16 h-16 text-primary-600 mx-auto mb-4" />
                      <p className="text-gray-600 font-medium">
                        Step {index + 1} Preview
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Arrow */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute left-1/2 transform -translate-x-1/2 mt-8">
                  <ArrowRight className="w-6 h-6 text-primary-600 rotate-90" />
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          viewport={{ once: true }}
          className="text-center mt-16"
        >
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Ready to Get Started?
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Join the future of educational communication. Set up your AI assistant 
              in minutes and start providing better support to your students today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="btn-primary text-lg px-8 py-4">
                Start Free Trial
              </button>
              <button className="btn-secondary text-lg px-8 py-4">
                Schedule Demo
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

