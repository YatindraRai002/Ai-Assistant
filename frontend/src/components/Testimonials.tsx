'use client';

import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Dr. Priya Sharma',
    role: 'Principal',
    institution: 'Delhi Public School',
    content: 'The AI assistant has revolutionized how we handle student queries. Response time has improved by 80% and our staff can focus on more important tasks.',
    rating: 5,
    avatar: '👩‍🏫'
  },
  {
    name: 'Rajesh Kumar',
    role: 'IT Director',
    institution: 'IIT Delhi',
    content: 'Multilingual support was a game-changer for us. Students from different states can now get help in their preferred language, improving accessibility significantly.',
    rating: 5,
    avatar: '👨‍💻'
  },
  {
    name: 'Dr. Anjali Mehta',
    role: 'Admissions Head',
    institution: 'University of Mumbai',
    content: 'The document processing feature is incredible. We uploaded all our admission brochures and the AI can now answer complex queries about eligibility and procedures.',
    rating: 5,
    avatar: '👩‍🎓'
  },
  {
    name: 'Suresh Patel',
    role: 'Administrator',
    institution: 'Gujarat University',
    content: 'Setup was incredibly easy. Within 30 minutes, we had the chatbot live on our website. The analytics dashboard helps us understand student needs better.',
    rating: 5,
    avatar: '👨‍💼'
  },
  {
    name: 'Dr. Kavitha Reddy',
    role: 'Dean',
    institution: 'Anna University',
    content: 'The escalation system works perfectly. When the AI can\'t handle a query, it seamlessly transfers to our staff with full context. Students love the experience.',
    rating: 5,
    avatar: '👩‍🎓'
  },
  {
    name: 'Amit Singh',
    role: 'Student Affairs',
    institution: 'JNU',
    content: 'Voice support in Hindi and regional languages has made the system accessible to students from rural backgrounds. It\'s truly inclusive technology.',
    rating: 5,
    avatar: '👨‍🎓'
  }
];

export function Testimonials() {
  return (
    <section className="py-20 bg-white">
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
            Trusted by Leading Institutions
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            See what educators and administrators are saying about 
            their experience with our AI assistant.
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 hover:shadow-xl transition-shadow duration-300"
            >
              {/* Quote Icon */}
              <div className="flex justify-start mb-4">
                <Quote className="w-8 h-8 text-primary-200" />
              </div>

              {/* Rating */}
              <div className="flex items-center mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                ))}
              </div>

              {/* Content */}
              <p className="text-gray-600 mb-6 leading-relaxed">
                "{testimonial.content}"
              </p>

              {/* Author */}
              <div className="flex items-center">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-2xl mr-4">
                  {testimonial.avatar}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">
                    {testimonial.name}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {testimonial.role}
                  </p>
                  <p className="text-sm text-primary-600 font-medium">
                    {testimonial.institution}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-16 bg-gradient-to-r from-primary-50 to-accent-50 rounded-2xl p-8"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-primary-600 mb-2">500+</div>
              <div className="text-sm text-gray-600">Institutions</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-accent-600 mb-2">1M+</div>
              <div className="text-sm text-gray-600">Queries Handled</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-600 mb-2">95%</div>
              <div className="text-sm text-gray-600">Satisfaction Rate</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-orange-600 mb-2">24/7</div>
              <div className="text-sm text-gray-600">Support</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

