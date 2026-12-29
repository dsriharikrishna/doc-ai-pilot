from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class AISettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ai_enabled: bool = False
    ai_provider: Literal["mock", "ollama", "hosted"] = "mock"
    ai_internal_token: str = "dev-ai-internal-token"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    hosted_api_key: str = ""
    default_monthly_token_budget: int = 100_000


settings = AISettings()
