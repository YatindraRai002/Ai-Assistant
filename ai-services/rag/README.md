# RAG service (ai-services/rag)

This is the first working vertical slice: PDF ingestion, hybrid retrieval, reranking, cited answers, refusal, and escalation. The Node backend forwards requests here when `RAG_SERVICE_URL` is configured.

```bash
pip install -r requirements.txt
export ANTHROPIC_API_KEY=...            # or edit call_llm() in answer.py
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/academic_ai
# Postgres needs pgvector:  docker run -e POSTGRES_PASSWORD=postgres -p 5432:5432 pgvector/pgvector:pg16

python -c "from db import init_db; init_db()"
python ingest.py fees.pdf --tenant demo-college --title "Fee Circular 2026" --version v1 --effective 2026-07-01
uvicorn api:app --port 8001

curl -X POST localhost:8001/chat -H 'content-type: application/json' \
  -d '{"tenant_id":"demo-college","question":"बी.टेक की फीस कितनी है?"}'

python -m eval.run_eval eval/golden.jsonl
```

Response shape: `{answer, escalate, reason, sources[{n,title,page,version,effective_date}], top_score}`.
When `escalate` is true, your Node backend should hand the chat to staff.
