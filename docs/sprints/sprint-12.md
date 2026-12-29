# Sprint 12: Optional Python FastAPI AI Service, `pgvector` RAG & Cost Controls

**Weeks:** 23–24 · **Effort:** 28 hours (2 hrs/day)  
**Phases:** Phase 12 (Optional Python & AI Integration) & Phase 13 (RAG, Embeddings & Agentic AI)  
**System Design Focus:** Optional AI Engineering (FastAPI, Provider Abstraction, `pgvector`, RAG, Cost Controls, Local vs. Hosted Trade-offs)

---

## Sprint Goal
Build an optional, independently deployable Python FastAPI AI service with strict cost controls, mock mode, local Ollama support, and permission-aware `pgvector` RAG—without making the core app dependent on paid AI APIs.

---

## Deliverables & Tasks

### 1. Python FastAPI AI Service (`services/ai`)
- [ ] **Service Foundation:** FastAPI app with `pydantic` settings, `AI_ENABLED=false` by default, internal service-to-service auth token.
- [ ] **Provider Abstraction & Cost Controls:**
  - `LLMProvider` interface with `MockLLMProvider` (zero-cost dev/CI), `OllamaProvider` (local), and `HostedLLMProvider` (OpenAI/Anthropic/Gemini).
  - Token usage tracking table, per-organization daily/monthly budget & request rate limits, Redis response caching.
- [ ] **RAG & `pgvector` Pipeline:**
  - Chunk document plain text → generate embeddings → store in PostgreSQL `pgvector` with `organization_id` and `document_id`.
  - **Permission-Aware Retrieval:** NestJS passes authorized `documentIds` (or verifies ACLs) before returning RAG context so AI never leaks restricted docs.
- [ ] **Capabilities:** Document summarization, Q&A over workspace docs (with source citations), and optional LangGraph workflow / MCP tool prototype.

### 2. UI Instructions (`apps/web`)
- **Feature-Flagged AI UI:**
  - Entire AI UI is hidden when `NEXT_PUBLIC_AI_ENABLED !== 'true'` or org AI setting is disabled—zero clutter when AI is off.
- **AI Assistant Drawer (`AIAssistantSheet`):**
  - Sparkle/AI button in the document header opening a clean right-hand drawer (`380px`).
  - **Quick Actions:** `Summarize Document`, `Improve Writing`, `Extract Action Items`.
  - **Ask Workspace Q&A:** Chat-style input with streaming or loading skeleton response, clickable **Source Citations** (chips linking directly to the cited document), and a subtle `Mock Mode` / `Local` / `Token Budget` badge.
  - **Insert / Copy Actions:** One-click `Insert into Document` (inserts at TipTap cursor) or `Copy`.
- **Org AI Settings (`/workspace/[orgSlug]/settings/ai`):**
  - Toggle AI features for the org, view monthly token usage meter, and configure budget cap.

---

## Definition of Done
- [ ] Turning `AI_ENABLED=false` leaves 100% of core workspace features functional with zero errors.
- [ ] RAG Q&A cites only documents the requesting user has permission to read.
- [ ] Mock and Ollama local modes work end-to-end with zero paid API spend.
- [ ] **Testing Gate:** Jest (`apps/api`) + pytest (`services/ai`) + Playwright E2E/regression (`apps/web`: `npm run test:e2e` covering AI disabled mode, mock RAG citations, budget caps, and full core workspace regression) pass against Docker.
