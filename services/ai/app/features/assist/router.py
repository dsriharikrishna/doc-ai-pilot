from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.providers import get_provider
from app.core.security import require_enabled_and_auth
from app.features.budget.router import budget_manager

router = APIRouter(
    prefix="/v1",
    tags=["assist"],
    dependencies=[Depends(require_enabled_and_auth)],
)


class AssistRequest(BaseModel):
    organization_id: str
    document_id: str
    action: str = Field(pattern="^(summarize|improve|action_items)$")
    content_text: str


@router.post("/assist")
async def assist(req: AssistRequest):
    try:
        budget_manager.check_budget(req.organization_id)
    except PermissionError as err:
        raise HTTPException(status_code=429, detail=str(err))

    provider = get_provider()
    prompt = f"Action: {req.action}\nDocument Content:\n{req.content_text[:4000]}"
    result = await provider.generate(prompt)
    usage = budget_manager.record(req.organization_id, result.tokens_used)
    return {
        "text": result.text,
        "provider": result.provider,
        "tokensUsed": result.tokens_used,
        "monthlyTokensUsed": usage.tokens_used,
        "monthlyBudgetLimit": usage.budget_limit,
    }
