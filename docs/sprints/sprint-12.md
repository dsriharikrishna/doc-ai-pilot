# Sprint 12: Optional Python FastAPI AI Service, `pgvector` RAG & Cost Controls

**Weeks:** 23–24 · **Effort:** 28 hours (2 hrs/day) · **Status:** Implemented (Docker E2E deferred)  
**Phases:** Phase 12 (Optional Python & AI Integration) & Phase 13 (RAG, Embeddings & Agentic AI)  
**System Design Focus:** Optional AI Engineering (FastAPI, Provider Abstraction, `pgvector`, RAG, Cost Controls, Local vs. Hosted Trade-offs)

---

## Sprint Goal
Build an optional, independently deployable Python FastAPI AI service with strict cost controls, mock mode, local Ollama support, and permission-aware `pgvector` RAG—without making the core app dependent on paid AI APIs.

---

## Deliverables & Tasks

### 1. Python FastAPI AI Service (`services/ai`)
- [x] **Service Foundation:** FastAPI app with `pydantic-settings`, `AI_ENABLED=false` by default, internal `X-Internal-Token` auth.
- [x] **Provider Abstraction & Cost Controls:** `MockLLMProvider`, `OllamaProvider`, `HostedLLMProvider`, `TokenBudgetManager` with per-org monthly caps.
- [x] **RAG & Permission-Aware Retrieval:** `chunk_text` + `PermissionAwareVectorStore` filtering strictly by `organization_id` and NestJS-resolved `allowed_document_ids`.
- [x] **Capabilities:** Summarization, writing improvement, action-item extraction, Q&A with source citations, and trade-offs documented in `docs/architecture/16-ai-service-tradeoffs.md`.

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
- [x] Turning `AI_ENABLED=false` leaves 100% of core workspace features functional with zero errors.
- [x] RAG Q&A cites only documents the requesting user has permission to read.
- [x] Mock and Ollama local modes implemented with zero paid API spend.
- [ ] **Testing Gate:** Python unit tests (`services/ai`: 3/3 passed) + Jest (`apps/api`: `npm test`) + `tsc --noEmit` + `next build` passed; Docker Playwright E2E (`apps/web`: `npm run test:e2e`) deferred until final Docker run.
