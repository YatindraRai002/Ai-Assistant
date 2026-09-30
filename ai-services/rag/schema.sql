CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
    id             SERIAL PRIMARY KEY,
    tenant_id      TEXT NOT NULL,
    title          TEXT NOT NULL,
    source_path    TEXT,
    version        TEXT,
    effective_date DATE,
    status         TEXT NOT NULL DEFAULT 'active',   -- active | archived
    created_at     TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chunks (
    id        BIGSERIAL PRIMARY KEY,
    doc_id    INT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    tenant_id TEXT NOT NULL,
    page      INT,
    content   TEXT NOT NULL,
    embedding vector(1024),                           -- bge-m3 dimension
    tsv       tsvector GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED
);

CREATE INDEX IF NOT EXISTS chunks_tenant_idx ON chunks (tenant_id);
CREATE INDEX IF NOT EXISTS chunks_tsv_idx    ON chunks USING gin (tsv);
CREATE INDEX IF NOT EXISTS chunks_emb_idx    ON chunks USING hnsw (embedding vector_cosine_ops);
