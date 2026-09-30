"""Lazy-loaded singletons so models load once per process."""
from functools import lru_cache
import numpy as np
from config import EMBED_MODEL, RERANK_MODEL


@lru_cache(maxsize=1)
def _embedder():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(EMBED_MODEL)


@lru_cache(maxsize=1)
def _reranker():
    from sentence_transformers import CrossEncoder
    return CrossEncoder(RERANK_MODEL)


def embed(texts: list[str]) -> np.ndarray:
    return _embedder().encode(texts, normalize_embeddings=True, batch_size=16, show_progress_bar=False)


def rerank_scores(query: str, passages: list[str]) -> np.ndarray:
    """Return scores in 0-1 regardless of sentence-transformers version."""
    raw = np.asarray(_reranker().predict([(query, p) for p in passages]), dtype=float)
    if raw.min() < 0 or raw.max() > 1:      # got logits -> squash
        raw = 1 / (1 + np.exp(-raw))
    return raw
