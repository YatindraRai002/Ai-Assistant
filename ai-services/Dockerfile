# Use Node.js 18 Alpine as base image
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Install system dependencies for AI/ML processing
RUN apk add --no-cache \
    python3 \
    py3-pip \
    make \
    g++ \
    cairo-dev \
    jpeg-dev \
    pango-dev \
    musl-dev \
    giflib-dev \
    pixman-dev \
    pangomm-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    tesseract-ocr \
    tesseract-ocr-data-eng \
    tesseract-ocr-data-hin \
    tesseract-ocr-data-tam \
    tesseract-ocr-data-tel \
    tesseract-ocr-data-kan \
    tesseract-ocr-data-mal \
    tesseract-ocr-data-ben \
    tesseract-ocr-data-guj \
    tesseract-ocr-data-mar \
    tesseract-ocr-data-pan \
    ffmpeg \
    espeak \
    espeak-data \
    espeak-voices-en \
    espeak-voices-hi \
    curl

# Install Python packages for AI/ML
RUN pip3 install --no-cache-dir \
    numpy \
    scipy \
    scikit-learn \
    pandas \
    transformers \
    torch \
    sentence-transformers \
    faiss-cpu \
    langchain \
    openai \
    tiktoken

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install Node.js dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# Create directories for models and data
RUN mkdir -p models data uploads

# Download pre-trained models
RUN python3 -c "
import sentence_transformers
model = sentence_transformers.SentenceTransformer('all-MiniLM-L6-v2')
model.save('models/all-MiniLM-L6-v2')
"

# Expose port
EXPOSE 5001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5001/health || exit 1

# Start the application
CMD ["npm", "start"]

