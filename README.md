# Academic AI Assistant

A personal project exploring multilingual AI, document-grounded answers, and human-centered interfaces for academic information.

## Project Status

| Area | Status | Notes |
| --- | --- | --- |
| Frontend landing experience | ✅ Implemented | Next.js, responsive editorial UI, motion, language selector |
| Node backend scaffold | 🚧 In progress | Express routes, chat services, uploads, and Socket.io are present but still need end-to-end integration |
| PDF ingestion | ✅ Implemented | PyMuPDF extraction, paragraph-aware chunks, embeddings, metadata, and document version archiving |
| Hybrid RAG retrieval | ✅ Implemented | pgvector cosine search plus PostgreSQL full-text search, RRF fusion, and cross-encoder reranking |
| Grounded answers and citations | ✅ Implemented | Source-only prompting, `[1]` citations, refusal, and escalation response |
| RAG API | 🚧 In progress | FastAPI `/chat`, `/ingest`, and `/health` endpoints exist; Node JWT tenant resolution is still required |
| Evaluation | 🚧 In progress | Evaluation runner exists, but `golden.jsonl` still contains placeholders |
| OCR for scanned PDFs | 📋 Planned | Current ingestion rejects PDFs with no extractable text |
| Tool calling and structured data | 📋 Planned | Fees, application status, scheduling, and staff handoff tools |
| Voice, WhatsApp, and production hardening | 📋 Planned | Concrete provider selection, DPDP controls, observability, and deployment work remain |

The RAG implementation lives in [`ai-services/rag/`](ai-services/rag/).

## 🎯 Problem Solved

- **Repetitive Queries**: Students and parents frequently ask the same questions about admissions, fees, schedules, and eligibility
- **Language Barriers**: Information in English hinders students comfortable with Hindi or regional languages
- **Limited Access**: Office hours and staff availability create bottlenecks
- **Information Overload**: Dense PDFs and circulars are not user-friendly
- **Inequity**: Rural and first-generation learners lack personalized support

## 🚀 Current Direction

The first working vertical slice is intentionally narrow:
- Upload a text-based PDF for a tenant
- Extract and chunk its pages and tables
- Store multilingual `bge-m3` embeddings in PostgreSQL with pgvector
- Combine vector and keyword retrieval, then rerank candidates
- Generate a cited answer or return a refusal/escalation response

Voice, structured institutional tools, OCR, WhatsApp, and production multi-tenant controls are not presented as complete features yet.

## 🏗️ Architecture

### Frontend
- **Next.js 14** with TypeScript and TailwindCSS
- Responsive chatbot interface with voice support
- Institute dashboard for management
- Real-time chat components with Socket.io

### Backend
- **Node.js** with Express and TypeScript
- RESTful APIs and GraphQL
- Real-time messaging with Socket.io
- Microservices architecture

### Database
- **PostgreSQL** for persistent data
- **Redis** for caching and session management
- **Vector Database** for AI embeddings and RAG

### AI/ML Components
- RAG vertical slice in `ai-services/Rag/`
- `bge-m3` multilingual embeddings
- PostgreSQL full-text search plus pgvector retrieval
- Cross-encoder reranking with `bge-reranker-v2-m3`
- Provider adapter currently targeting Anthropic for answer generation
- Voice, NLU, and OCR integrations are planned rather than complete

### DevOps
- **Docker** containerization
- **Kubernetes** orchestration
- **CI/CD** with automated testing
- **Monitoring** with Grafana and Prometheus

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 14+
- Redis 6+
- Docker (optional)

### Installation

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd academic-ai-assistant
npm run install:all
```

2. **Set up environment variables:**
```bash
npm run setup:env
# Edit .env with your configuration
```

3. **Set up database:**
```bash
npm run setup:db
```

4. **Start development servers:**
```bash
npm run dev
```

5. **Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Admin Dashboard: http://localhost:3000/admin

### 🐳 Docker Setup (Alternative)

```bash
# Build and start all services
npm run docker:build
npm run docker:up

# View logs
npm run docker:logs

# Stop services
npm run docker:down
```


## 📁 Project Structure

```
academic-ai-assistant/
├── frontend/                 # Next.js frontend application
│   ├── src/
│   │   ├── app/             # Next.js 14 app directory
│   │   ├── components/      # Reusable UI components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── utils/           # Utility functions
│   │   ├── types/           # TypeScript type definitions
│   │   └── store/           # State management
│   └── public/              # Static assets
├── backend/                 # Node.js backend application
│   ├── src/
│   │   ├── controllers/     # API controllers
│   │   ├── models/          # Database models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Express middleware
│   │   ├── utils/           # Utility functions
│   │   └── types/           # TypeScript types
│   └── tests/               # Backend tests
├── ai-services/             # AI/ML services
│   └── rag/                 # Python RAG vertical slice
├── database/                # Database schemas and migrations
├── docker/                  # Docker configurations
├── docs/                    # Documentation
└── scripts/                 # Deployment and utility scripts
```

## 🔧 Key Features

### Current RAG slice
- PDF upload and text/table extraction for a tenant
- Paragraph-aware chunking with page and document metadata
- Multilingual `bge-m3` embeddings stored in pgvector
- Hybrid vector and PostgreSQL full-text retrieval
- Reciprocal rank fusion and cross-encoder reranking
- Cited answers, refusal, and escalation responses

### Planned product surface
- Student and parent-facing voice workflows
- Institution dashboards, FAQ management, and staff tools
- Structured fee/status/scheduling tool calls
- Analytics, WhatsApp, OCR, and production tenant isolation

## 🌐 API Documentation

### RAG service

The Python service is documented in [`ai-services/rag/README.md`](ai-services/rag/README.md).

```bash
cd ai-services/rag
pip install -r requirements.txt
python -c "from db import init_db; init_db()"
uvicorn api:app --port 8001
```

- `POST /ingest` accepts a PDF, `tenant_id`, title, version, and effective date.
- `POST /chat` accepts `{ "tenant_id": "...", "question": "..." }` and returns an answer, citations, score, and escalation state.
- `GET /health` checks service availability, but database connectivity is initialized during FastAPI startup.

The API currently trusts the submitted `tenant_id`. Resolve it from the authenticated Node/JWT request before exposing this service outside local development.

When `RAG_SERVICE_URL` is set, the Node chat path forwards text questions to `/chat`, and PDF uploads are forwarded to `/ingest`. Docker Compose starts the service at `http://rag-service:8001`; local Node development uses `http://localhost:8001`.

### Authentication
- JWT-based authentication
- Role-based access control (Admin, Staff, Student)

### Core Endpoints
- `POST /api/auth/login` - User authentication
- `GET /api/institutions` - List institutions
- `POST /api/chat/message` - Send chat message
- `GET /api/chat/history` - Get chat history
- `POST /api/admin/upload` - Upload documents
- `GET /api/admin/analytics` - Get analytics
- `POST /api/ai/process` - AI processing endpoint

## 🔒 Security

- JWT token authentication
- Rate limiting and DDoS protection
- Data encryption at rest and in transit
- Privacy and DPDP Act 2023 controls are not complete yet
- Secure file upload validation in the existing Node layer; RAG upload hardening remains in progress
- Input sanitization and validation

## 📊 Monitoring

- Real-time performance metrics
- Error tracking and logging
- User analytics and insights
- System health monitoring
- Automated alerting
- AI model performance tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation in `/docs`

## 🗺️ Roadmap

- [ ] Advanced voice recognition with regional accents
- [ ] Mobile app development (React Native)
- [ ] Integration with popular LMS platforms
- [ ] Advanced analytics and reporting
- [ ] Multi-tenant architecture improvements
- [ ] AI model fine-tuning interface
- [ ] Integration with WhatsApp Business API
- [ ] Advanced document processing (OCR, table extraction)
- [ ] Sentiment analysis and feedback loops
- [ ] Automated meeting scheduling with calendar integration
