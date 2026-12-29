# 16. Optional AI Service & Trade-Offs (Local Ollama vs. Hosted APIs)

---

## 1. Core Architectural Principle: Zero Hard Dependency
- `AI_ENABLED` defaults to `false` across `apps/api`, `apps/web`, and `services/ai`.
- All 10 core enterprise modules operate 100% normally without any LLM key or running AI container.
- Permission-aware RAG enforces document ACLs in NestJS *before* `services/ai` retrieves vector chunks, preventing unauthorized document leakage.

---

## 2. Local Models (Ollama) vs. Hosted LLM APIs

| Dimension | Local LLM (Ollama) | Hosted APIs (OpenAI / Anthropic / Gemini) |
| :--- | :--- | :--- |
| **Operational Cost** | `$0` per token (fixed compute/GPU cost) | Per-token usage billing (unbounded without caps) |
| **Data Privacy** | 100% data stays inside private VPC/host | Prompts leave VPC to third-party provider |
| **Hardware Needs** | Requires 8–24 GB VRAM/RAM for 7B–14B models | Zero local GPU required |
| **Latency & Throughput** | Depends on local GPU; lower concurrency | Fast TTFT, high concurrency |
| **Reasoning Quality** | Good for summarization & simple RAG | Best-in-class for complex synthesis |

---

## 3. Cost Controls Implemented
1. **Mock Mode (`AI_PROVIDER=mock`):** Deterministic zero-cost responses for local dev and CI.
2. **Per-Org Monthly Token Budget:** Tracks tokens per `organization_id` and returns `429` when budget is reached.
3. **Timeout & Circuit Breaker:** NestJS `AiProxyService` wraps calls with a 10s timeout and 3-failure circuit breaker so AI outages never degrade core workspace latency.
