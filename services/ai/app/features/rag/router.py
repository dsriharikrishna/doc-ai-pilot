from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.providers import get_provider
from app.core.security import require_enabled_and_auth
from app.features.budget.router import budget_manager
from app.features.rag.store import PermissionAwareVectorStore, chunk_text

vector_store = PermissionAwareVectorStore()

router = APIRouter(
    prefix="/v1",
    tags=["rag"],
    dependencies=[Depends(require_enabled_and_auth)],
)


class IndexDocRequest(BaseModel):
    organization_id: str
    document_id: str
    title: str
    plain_text: str


class QARequest(BaseModel):
    organization_id: str
    question: str
    allowed_document_ids: list[str] = Field(default_factory=list)


@router.post("/index-document")
async def index_document(req: IndexDocRequest):
    provider = get_provider()
    chunks = chunk_text(req.plain_text)
    embedded: list[tuple[str, list[float]]] = []
    for ch in chunks:
        emb = await provider.embed(ch)
        embedded.append((ch, emb))
    count = vector_store.upsert_document(
        req.organization_id, req.document_id, req.title, embedded
    )
    return {"indexedChunks": count}


@router.post("/qa")
async def qa(req: QARequest):
    try:
        budget_manager.check_budget(req.organization_id)
    except PermissionError as err:
        raise HTTPException(status_code=429, detail=str(err))

    provider = get_provider()
    q_emb = await provider.embed(req.question)
    hits = vector_store.search(
        req.organization_id,
        set(req.allowed_document_ids),
        q_emb,
        top_k=4,
    )
    context = "\n".join(f"[{h.title}] {h.content}" for h in hits)
    result = await provider.generate(
        f"Question: {req.question}\nContext:\n{context}"
    )
    usage = budget_manager.record(req.organization_id, result.tokens_used)
    citations = list({(h.document_id, h.title) for h in hits})
    return {
        "answer": result.text,
        "citations": [
            {"documentId": doc_id, "title": title} for doc_id, title in citations
        ],
        "provider": result.provider,
        "tokensUsed": result.tokens_used,
        "monthlyTokensUsed": usage.tokens_used,
        "monthlyBudgetLimit": usage.budget_limit,
    }
