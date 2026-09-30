"""Run:  uvicorn api:app --port 8001
Your Node backend calls these endpoints (add auth / tenant resolution from the JWT there)."""
import os
import tempfile
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from answer import answer
from db import init_db
from ingest import ingest

app = FastAPI(title="Academic AI - RAG service")


@app.on_event("startup")
def _startup():
    init_db(os.path.join(os.path.dirname(__file__), "schema.sql"))


class ChatIn(BaseModel):
    tenant_id: str
    question: str


@app.post("/chat")
def chat(body: ChatIn):
    if not body.question.strip():
        raise HTTPException(400, "empty question")
    try:
        return answer(body.question, body.tenant_id)
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc


@app.post("/ingest")
async def ingest_doc(tenant_id: str = Form(...), title: str = Form(...),
                     version: str | None = Form(None), effective_date: str | None = Form(None),
                     file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "PDF only")
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(await file.read())
    try:
        return ingest(tmp.name, tenant_id, title, version, effective_date)
    finally:
        os.unlink(tmp.name)


@app.get("/health")
def health():
    return {"ok": True}
