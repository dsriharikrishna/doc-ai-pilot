from fastapi import FastAPI

from app.features.assist.router import router as assist_router
from app.features.budget.router import router as budget_router
from app.features.health.router import router as health_router
from app.features.rag.router import router as rag_router

app = FastAPI(title="doc-ai-pilot AI Service", version="0.1.0")

app.include_router(health_router)
app.include_router(assist_router)
app.include_router(rag_router)
app.include_router(budget_router)
