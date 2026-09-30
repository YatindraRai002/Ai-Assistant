"""PDF -> chunks -> embeddings -> Postgres.

CLI:  python ingest.py path/to.pdf --tenant demo-college --title "Fee Circular 2026" \
                       --version 2026-v1 --effective 2026-07-01
"""
import argparse
import re
import fitz  # pymupdf
from config import CHUNK_CHARS, CHUNK_OVERLAP
from db import get_conn
from models import embed


def extract_pages(path: str) -> list[tuple[int, str]]:
    """Return [(page_no, text)]. Tables become separate pipe-delimited blocks."""
    out = []
    with fitz.open(path) as doc:
        for i, page in enumerate(doc, start=1):
            text = page.get_text("text").strip()
            if text:
                out.append((i, text))
            try:
                for t in page.find_tables().tables:
                    rows = [" | ".join((c or "").replace("\n", " ").strip() for c in r) for r in t.extract()]
                    if rows:
                        out.append((i, "TABLE:\n" + "\n".join(rows)))
            except Exception:
                pass  # find_tables needs pymupdf >= 1.23; scanned pages need OCR (not handled)
    return out


def split_text(text: str, size: int = CHUNK_CHARS, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """Paragraph-aware splitter with character overlap."""
    paras = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    chunks, cur = [], ""
    for p in paras:
        if len(cur) + len(p) + 2 <= size:
            cur = f"{cur}\n\n{p}" if cur else p
            continue
        if cur:
            chunks.append(cur)
        while len(p) > size:                      # very long paragraph / table
            chunks.append(p[:size])
            p = p[size - overlap:]
        cur = (chunks[-1][-overlap:] + "\n\n" + p) if chunks and len(p) < size - overlap else p
    if cur:
        chunks.append(cur)
    return chunks


def ingest(path: str, tenant_id: str, title: str, version: str | None = None,
           effective_date: str | None = None) -> dict:
    pages = extract_pages(path)
    if not pages:
        raise ValueError("No extractable text (scanned PDF? add OCR).")

    records = []  # (page, content)
    for page_no, text in pages:
        for c in split_text(text):
            records.append((page_no, f"[{title} | page {page_no}]\n{c}"))  # header helps retrieval

    vecs = embed([r[1] for r in records])

    with get_conn() as conn, conn.transaction():
        # Freshness: archive older versions of the same document for this tenant.
        conn.execute("UPDATE documents SET status='archived' WHERE tenant_id=%s AND title=%s AND status='active'",
                     (tenant_id, title))
        doc_id = conn.execute(
            """INSERT INTO documents (tenant_id, title, source_path, version, effective_date)
               VALUES (%s,%s,%s,%s,%s) RETURNING id""",
            (tenant_id, title, path, version, effective_date)).fetchone()[0]
        with conn.cursor() as cur:
            cur.executemany(
                "INSERT INTO chunks (doc_id, tenant_id, page, content, embedding) VALUES (%s,%s,%s,%s,%s)",
                [(doc_id, tenant_id, pg, txt, v) for (pg, txt), v in zip(records, vecs)])
    return {"doc_id": doc_id, "chunks": len(records)}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("path")
    ap.add_argument("--tenant", required=True)
    ap.add_argument("--title", required=True)
    ap.add_argument("--version")
    ap.add_argument("--effective")
    a = ap.parse_args()
    print(ingest(a.path, a.tenant, a.title, a.version, a.effective))
