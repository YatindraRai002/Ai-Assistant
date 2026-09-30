import os

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/academic_ai")

EMBED_MODEL = os.getenv("EMBED_MODEL", "BAAI/bge-m3")
RERANK_MODEL = os.getenv("RERANK_MODEL", "BAAI/bge-reranker-v2-m3")

# LLM (Anthropic API; swap call_llm() in answer.py for any other provider)
LLM_MODEL = os.getenv("LLM_MODEL", "claude-sonnet-5-5")
LLM_MAX_TOKENS = 700

# Chunking
CHUNK_CHARS = 900
CHUNK_OVERLAP = 150

# Retrieval
CANDIDATES_PER_RETRIEVER = 20   # taken from vector search and from keyword search
RRF_K = 60
TOP_K_AFTER_RERANK = 5

# Refuse and escalate below this reranker score (0-1). CALIBRATE on your eval set.
MIN_RERANK_SCORE = float(os.getenv("MIN_RERANK_SCORE", "0.30"))
