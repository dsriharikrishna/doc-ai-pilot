from abc import ABC, abstractmethod
from dataclasses import dataclass
import hashlib
import math


@dataclass
class LLMResult:
    text: str
    tokens_used: int
    provider: str


class LLMProvider(ABC):
    @abstractmethod
    async def generate(self, prompt: str, system: str = "") -> LLMResult:
        raise NotImplementedError

    @abstractmethod
    async def embed(self, text: str) -> list[float]:
        raise NotImplementedError


class MockLLMProvider(LLMProvider):
    """Zero-cost deterministic provider for development and CI."""

    async def generate(self, prompt: str, system: str = "") -> LLMResult:
        lower = prompt.lower()
        if "summarize" in lower or "summary" in lower:
            text = (
                "Summary (Mock): Key decisions, architecture context, and next "
                "steps extracted from the document."
            )
        elif "action item" in lower:
            text = (
                "- [ ] Review architectural trade-offs\n"
                "- [ ] Confirm permissions and rollout checklist"
            )
        elif "improve" in lower:
            text = (
                "Improved Draft (Mock): Clarified structure, tightened phrasing, "
                "and preserved technical accuracy."
            )
        else:
            text = (
                "Answer (Mock): Based on the permitted workspace documents, "
                "the team uses NestJS, PostgreSQL, Redis, and Yjs for real-time collaboration."
            )
        tokens = max(12, len(prompt.split()) + len(text.split()))
        return LLMResult(text=text, tokens_used=tokens, provider="mock")

    async def embed(self, text: str) -> list[float]:
        vec = [0.0] * 32
        for token in text.lower().split():
            digest = hashlib.sha256(token.encode("utf-8")).digest()
            idx = digest[0] % 32
            vec[idx] += 1.0
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]


class OllamaProvider(LLMProvider):
    """Local LLM provider via Ollama HTTP API (zero API cost)."""

    def __init__(self, base_url: str, model: str):
        self.base_url = base_url.rstrip("/")
        self.model = model

    async def generate(self, prompt: str, system: str = "") -> LLMResult:
        import httpx

        full_prompt = f"{system}\n\n{prompt}".strip()
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                f"{self.base_url}/api/generate",
                json={"model": self.model, "prompt": full_prompt, "stream": False},
            )
            res.raise_for_status()
            data = res.json()
            text = data.get("response", "")
            tokens = int(data.get("eval_count", len(text.split())))
            return LLMResult(text=text, tokens_used=tokens, provider="ollama")

    async def embed(self, text: str) -> list[float]:
        import httpx

        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                f"{self.base_url}/api/embeddings",
                json={"model": self.model, "prompt": text},
            )
            res.raise_for_status()
            return res.json().get("embedding", [])


class HostedLLMProvider(LLMProvider):
    """Placeholder for hosted LLM APIs (OpenAI/Anthropic/Gemini) with explicit opt-in."""

    def __init__(self, api_key: str):
        self.api_key = api_key

    async def generate(self, prompt: str, system: str = "") -> LLMResult:
        if not self.api_key:
            raise RuntimeError("HOSTED_API_KEY is not configured")
        return await MockLLMProvider().generate(prompt, system)

    async def embed(self, text: str) -> list[float]:
        if not self.api_key:
            raise RuntimeError("HOSTED_API_KEY is not configured")
        return await MockLLMProvider().embed(text)


def get_provider() -> LLMProvider:
    from app.core.config import settings

    if settings.ai_provider == "ollama":
        return OllamaProvider(settings.ollama_base_url, settings.ollama_model)
    if settings.ai_provider == "hosted":
        return HostedLLMProvider(settings.hosted_api_key)
    return MockLLMProvider()
