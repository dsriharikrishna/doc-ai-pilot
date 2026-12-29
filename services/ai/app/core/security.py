from fastapi import Header, HTTPException, status

from app.core.config import settings


def require_enabled_and_auth(
    x_internal_token: str = Header(default=""),
) -> None:
    """Rejects requests when AI is disabled or internal service token is invalid."""
    if not settings.ai_enabled:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service is disabled (AI_ENABLED=false)",
        )
    if x_internal_token != settings.ai_internal_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal service token",
        )
