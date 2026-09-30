"""Hybrid retrieval: pgvector cosine + Postgres full-text, fused with RRF, then cross-encoder rerank.
Every query is filtered by tenant_id and active documents only."""
import string
from config import CANDIDATES_PER_RETRIEVER, RRF_K, TOP_K_AFTER_RERANK
from db import get_conn
from models import embed, rerank_scores

_COLS = "c.id, c.content, c.page, d.title, d.version, d.effective_date"


def _vector_search(conn, qvec, tenant_id, n):
    return conn.execute(
        f"""SELECT {_COLS} FROM chunks c JOIN documents d ON d.id = c.doc_id
            WHERE c.tenant_id = %s AND d.status = 'active'
            ORDER BY c.embedding <=> %s LIMIT %s""",
        (tenant_id, qvec, n)).fetchall()


def _keyword_search(conn, query, tenant_id, n):
    # OR of per-token plainto_tsquery: safe from tsquery syntax injection, good recall for long questions.
    tokens = [t.strip(string.punctuation + "।?¿") for t in query.split()]
    tokens = [t for t in tokens if len(t) > 1][:20]
    if not tokens:
        return []
    tsq = " || ".join(["plainto_tsquery('simple', %s)"] * len(tokens))
    return conn.execute(
        f"""SELECT {_COLS} FROM chunks c JOIN documents d ON d.id = c.doc_id
            WHERE c.tenant_id = %s AND d.status = 'active' AND c.tsv @@ ({tsq})
            ORDER BY ts_rank_cd(c.tsv, ({tsq})) DESC LIMIT %s""",
        (tenant_id, *tokens, *tokens, n)).fetchall()


def retrieve(query: str, tenant_id: str, top_k: int = TOP_K_AFTER_RERANK) -> list[dict]:
    qvec = embed([query])[0]
    with get_conn() as conn:
        vec_rows = _vector_search(conn, qvec, tenant_id, CANDIDATES_PER_RETRIEVER)
        kw_rows = _keyword_search(conn, query, tenant_id, CANDIDATES_PER_RETRIEVER)

    # Reciprocal Rank Fusion
    fused: dict[int, dict] = {}
    for rows in (vec_rows, kw_rows):
        for rank, r in enumerate(rows):
            d = fused.setdefault(r[0], {
                "id": r[0], "content": r[1], "page": r[2], "title": r[3],
                "version": r[4], "effective_date": str(r[5]) if r[5] else None, "rrf": 0.0})
            d["rrf"] += 1.0 / (RRF_K + rank + 1)
    candidates = sorted(fused.values(), key=lambda x: x["rrf"], reverse=True)
    if not candidates:
        return []

    scores = rerank_scores(query, [c["content"] for c in candidates])
    for c, s in zip(candidates, scores):
        c["score"] = float(s)
    return sorted(candidates, key=lambda x: x["score"], reverse=True)[:top_k]
