from fastapi import APIRouter

from app.core.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    return {
        "status": "ok" if settings.ai_enabled else "disabled",
        "provider": settings.ai_provider,
    }
