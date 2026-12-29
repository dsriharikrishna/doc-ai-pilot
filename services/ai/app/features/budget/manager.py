from dataclasses import dataclass


@dataclass
class OrgBudgetState:
    tokens_used: int = 0
    budget_limit: int = 100_000


class TokenBudgetManager:
    """Tracks monthly AI token consumption per organization."""

    def __init__(self, default_limit: int = 100_000) -> None:
        self.default_limit = default_limit
        self._usage: dict[str, OrgBudgetState] = {}

    def get_usage(self, organization_id: str) -> OrgBudgetState:
        if organization_id not in self._usage:
            self._usage[organization_id] = OrgBudgetState(
                tokens_used=0, budget_limit=self.default_limit
            )
        return self._usage[organization_id]

    def set_limit(self, organization_id: str, limit: int) -> OrgBudgetState:
        state = self.get_usage(organization_id)
        state.budget_limit = max(0, limit)
        return state

    def check_budget(self, organization_id: str) -> None:
        state = self.get_usage(organization_id)
        if state.tokens_used >= state.budget_limit:
            raise PermissionError(
                f"Organization monthly AI token budget exceeded ({state.tokens_used}/{state.budget_limit})"
            )

    def record(self, organization_id: str, tokens: int) -> OrgBudgetState:
        state = self.get_usage(organization_id)
        state.tokens_used += max(0, tokens)
        return state
