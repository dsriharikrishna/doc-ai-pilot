from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import require_enabled_and_auth
from app.features.budget.manager import TokenBudgetManager

budget_manager = TokenBudgetManager(
    default_limit=settings.default_monthly_token_budget
)

router = APIRouter(
    prefix="/v1/usage",
    tags=["budget"],
    dependencies=[Depends(require_enabled_and_auth)],
)


class BudgetUpdateRequest(BaseModel):
    budget_limit: int = Field(ge=0)


@router.get("/{organization_id}")
def get_usage(organization_id: str):
    state = budget_manager.get_usage(organization_id)
    return {
        "tokensUsed": state.tokens_used,
        "budgetLimit": state.budget_limit,
    }


@router.patch("/{organization_id}")
def update_budget(organization_id: str, req: BudgetUpdateRequest):
    state = budget_manager.set_limit(organization_id, req.budget_limit)
    return {
        "tokensUsed": state.tokens_used,
        "budgetLimit": state.budget_limit,
    }
