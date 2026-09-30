'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Brain, 
  MessageSquare, 
  FileText, 
  Mic, 
  Languages,
  Search,
  Database,
  Zap,
  Settings,
  CheckCircle
} from 'lucide-react';

export function AIMLShowcase() {
  const [activeDemo, setActiveDemo] = useState('llm');
  const { currentLanguage } = useLanguage();

  const components = [
    {
      id: 'llm',
      title: 'Custom-trained Small Language Model',
      description: 'Advanced conversational AI optimized for academic institutions',
      icon: Brain,
      features: [
        'Context-aware responses',
        'Academic domain expertise',
        'Multi-turn conversations',
        'Efficient resource usage'
      ],
      demo: 'LLM Demo'
    },
    {
      id: 'rag',
      title: 'Retrieval-Augmented Generation Pipeline',
      description: 'Enhanced responses using institutional knowledge base',
      icon: Database,
      features: [
        'Document embedding',
        'Semantic search',
        'Context injection',
        'Source attribution'
      ],
      demo: 'RAG Demo'
    },
    {
      id: 'voice',
      title: 'Multilingual Voice & Text Processing',
      description: 'Speech-to-text and text-to-speech in multiple languages',
      icon: Mic,
      features: [
        'Real-time transcription',
        'Natural voice synthesis',
        '10+ Indian languages',
        'Accent adaptation'
      ],
      demo: 'Voice Demo'
    },
    {
      id: 'nlu',
      title: 'Natural Language Understanding',
      description: 'Intent recognition and entity extraction',
      icon: MessageSquare,
      features: [
        'Intent classification',
        'Entity extraction',
        'Sentiment analysis',
        'Context understanding'
      ],
      demo: 'NLU Demo'
    },
    {
      id: 'document',
      title: 'Document Processing & Knowledge Extraction',
      description: 'Automated extraction from academic documents',
      icon: FileText,
      features: [
        'PDF text extraction',
        'Table recognition',
        'Image processing',
        'Knowledge graph creation'
      ],
      demo: 'Document Demo'
    }
  ];

  const activeComponent = components.find(c => c.id === activeDemo);

  return (
    <section className="section-padding bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <div className="container-custom">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            <span className="text-gradient-animated">AI/ML Components</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Advanced artificial intelligence and machine learning components powering 
            the next generation of academic assistance
          </p>
        </motion.div>

        {/* Component Selector */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-4 mb-12"
        >
          {components.map((component) => {
            const Icon = component.icon;
            return (
              <button
                key={component.id}
                onClick={() => setActiveDemo(component.id)}
                className={`flex items-center space-x-3 px-6 py-3 rounded-xl transition-all duration-300 ${
                  activeDemo === component.id
                    ? 'bg-gradient-to-r from-primary-600 to-primary-700 text-white shadow-lg scale-105'
                    : 'bg-white text-gray-700 hover:bg-gray-50 shadow-md'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{component.title.split(' ')[0]}</span>
              </button>
            );
          })}
        </motion.div>

        {/* Active Component Display */}
        <motion.div
          key={activeDemo}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="interactive-card p-8 max-w-4xl mx-auto"
        >
          <div className="grid md:grid-cols-2 gap-8 items-center">
            {/* Component Info */}
            <div>
              <div className="flex items-center space-x-4 mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-200 rounded-2xl flex items-center justify-center neon-glow">
                  {activeComponent && <activeComponent.icon className="w-8 h-8 text-primary-600" />}
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {activeComponent?.title}
                  </h3>
                  <p className="text-gray-600">
                    {activeComponent?.description}
                  </p>
                </div>
              </div>

              {/* Features */}
              <div className="space-y-3">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Key Features:</h4>
                {activeComponent?.features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="flex items-center space-x-3"
                  >
                    <CheckCircle className="w-5 h-5 text-accent-600 flex-shrink-0" />
                    <span className="text-gray-700">{feature}</span>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Demo Area */}
            <div className="glass-morphism rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-semibold text-gray-900">
                  {activeComponent?.demo}
                </h4>
                <div className="flex space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
                </div>
              </div>
              
              {/* Demo Content Based on Active Component */}
              <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm">
                {activeDemo === 'llm' && (
                  <div className="space-y-2">
                    <div className="text-green-400">$ AI Model Status: Active</div>
                    <div className="text-blue-400">Model: academic-ai-v2.1</div>
                    <div className="text-yellow-400">Parameters: 7B optimized</div>
                    <div className="text-purple-400">Language: {currentLanguage.flag} {currentLanguage.name}</div>
                    <div className="text-cyan-400">Response time: ~200ms</div>
                    <div className="text-white mt-4">
                      &gt; Processing query in {currentLanguage.name}: "What are admission requirements?"<br/>
                      &gt; Language confidence: 98.5%<br/>
                      &gt; Intent confidence: 95.2%<br/>
                      &gt; <span className="animate-pulse">Generating response...</span>
                    </div>
                  </div>
                )}
                
                {activeDemo === 'rag' && (
                  <div className="space-y-2">
                    <div className="text-green-400">$ RAG Pipeline: Active</div>
                    <div className="text-blue-400">Vector DB: Connected</div>
                    <div className="text-yellow-400">Documents indexed: 1,247</div>
                    <div className="text-purple-400">Embedding model: sentence-transformers</div>
                    <div className="text-white mt-4">
                      &gt; Query: "Fee structure for engineering"<br/>
                      &gt; Retrieved 5 relevant documents<br/>
                      &gt; <span className="animate-pulse">Augmenting response...</span>
                    </div>
                  </div>
                )}

                {activeDemo === 'voice' && (
                  <div className="space-y-2">
                    <div className="text-green-400">$ Voice Service: Ready</div>
                    <div className="text-blue-400">Languages: 10 supported</div>
                    <div className="text-yellow-400">STT Model: Whisper-multilingual</div>
                    <div className="text-purple-400">TTS Model: Neural voices</div>
                    <div className="text-cyan-400">Active Language: {currentLanguage.flag} {currentLanguage.name}</div>
                    <div className="text-orange-400">Voice Profile: {currentLanguage.code}_optimized</div>
                    <div className="text-white mt-4">
                      &gt; Audio input detected in {currentLanguage.name}<br/>
                      &gt; Language confidence: 97.3%<br/>
                      &gt; Voice quality: HD Neural<br/>
                      &gt; <span className="animate-pulse">Processing {currentLanguage.nativeName} audio...</span>
                    </div>
                  </div>
                )}

                {activeDemo === 'nlu' && (
                  <div className="space-y-2">
                    <div className="text-green-400">$ NLU Engine: Running</div>
                    <div className="text-blue-400">Intent classifier: Loaded</div>
                    <div className="text-yellow-400">Entity extractor: Ready</div>
                    <div className="text-purple-400">Sentiment analyzer: Active</div>
                    <div className="text-cyan-400">Processing Language: {currentLanguage.flag} {currentLanguage.name}</div>
                    <div className="text-orange-400">Model: multilingual-nlu-v3</div>
                    <div className="text-white mt-4">
                      &gt; Input in {currentLanguage.name}: "I want to know about scholarship"<br/>
                      &gt; Language detected: {currentLanguage.name} (99.1%)<br/>
                      &gt; Intent: information_request<br/>
                      &gt; Entity: scholarship<br/>
                      &gt; Sentiment: neutral<br/>
                      &gt; <span className="animate-pulse">Confidence: 92.7%</span>
                    </div>
                  </div>
                )}

                {activeDemo === 'document' && (
                  <div className="space-y-2">
                    <div className="text-green-400">$ Document Processor: Online</div>
                    <div className="text-blue-400">OCR Engine: Tesseract</div>
                    <div className="text-yellow-400">PDF Parser: Active</div>
                    <div className="text-purple-400">Knowledge Extractor: Running</div>
                    <div className="text-white mt-4">
                      &gt; Processing: admission_guidelines.pdf<br/>
                      &gt; Pages: 45<br/>
                      &gt; Tables extracted: 12<br/>
                      &gt; <span className="animate-pulse">Building knowledge graph...</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Technical Architecture */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-20"
        >
          <h3 className="text-3xl font-bold text-gray-900 text-center mb-12">
            Technical Architecture
          </h3>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="interactive-card p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-blue-600" />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-3">Real-time Processing</h4>
              <p className="text-gray-600">
                Low-latency inference with optimized model serving and caching strategies
              </p>
            </div>

            <div className="interactive-card p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Languages className="w-8 h-8 text-purple-600" />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-3">Multilingual Support</h4>
              <p className="text-gray-600">
                Native support for Hindi, English, and 8+ regional Indian languages
              </p>
            </div>

            <div className="interactive-card p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-green-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Settings className="w-8 h-8 text-green-600" />
              </div>
              <h4 className="text-xl font-bold text-gray-900 mb-3">Scalable Infrastructure</h4>
              <p className="text-gray-600">
                Microservices architecture with auto-scaling and load balancing
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}