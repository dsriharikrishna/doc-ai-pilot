# Sprint 09: PostgreSQL Full-Text Search, Redis Caching & Performance

**Weeks:** 17–18 · **Effort:** 28 hours (2 hrs/day) · **Status:** Implemented (Docker E2E deferred)  
**Phases:** Phase 9 (Search, Performance and Optimization)  
**System Design Focus:** C. Query Optimization & GIN Indexing · D. Caching, Rate Limiting & Cursor Pagination

---

## Sprint Goal
Build fast, permission-aware enterprise full-text search using PostgreSQL `tsvector` + GIN indexes, add Redis caching and rate limiting, and profile/optimize hot queries.

---

## Deliverables & Tasks

### 1. Backend Optimization (`apps/api` — `SearchModule`)
- [x] **PostgreSQL Full-Text Search:** Weighted `tsvector` trigger (`A` = title, `B` = tags, `C` = `jsonb_to_tsvector` body strings), GIN index, and `ts_headline` snippet highlighting.
- [x] **Permission-Aware Filtering:** Enforced tenant + effective document ACL checks directly in SQL.
- [x] **Cursor Pagination & Sorting:** Keyset cursor pagination (`updatedAt` + `hasMore`/`nextCursor`) and sorting (`relevance`, `updated`, `created`).
- [x] **Redis Caching & Rate Limiting:** `RedisCacheService` + `RateLimitGuard` (`@RateLimit`) returning `429` with `Retry-After` on auth and search endpoints.
- [x] **Query Profiling:** Eliminated N+1 queries via single SQL join + grouped `Promise.all` lookups.

### 2. UI Instructions (`apps/web`)
- **Global Command Palette (`Cmd+K` / `Ctrl+K`):**
  - `CommandDialog` (`shadcn/ui`) accessible anywhere in the workspace.
  - Debounced search input (`200ms`) querying `/api/search`.
  - Grouped results: `Documents`, `Folders`, `Members` with highlighted matched snippets (`ts_headline` rendered safely without raw HTML injection) and keyboard arrow navigation (`↑`/`↓`/`Enter`).
- **Dedicated Search Page (`/workspace/[orgSlug]/search`):**
  - Left/Top filter bar: Folder filter, Author filter, Date range, Document status.
  - Sort dropdown: `Relevance`, `Last Updated`, `Created Date`.
  - Infinite scroll / "Load More" cursor pagination with skeleton cards.
- **Performance UX:**
  - Prefetch document metadata on sidebar hover (`queryClient.prefetchQuery`) for instant-feeling navigation.

---

## Definition of Done
- [x] Permission-aware full-text search SQL with GIN index and `ts_headline` highlighting implemented.
- [x] Rate limiting returns `429 Too Many Requests` with `Retry-After` header when thresholds are exceeded.
- [x] `Cmd+K` command palette and `/workspace/[orgSlug]/search` page implemented.
- [ ] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test`) + `tsc --noEmit` + `next build` passed; Playwright E2E (`apps/web`: `npm run test:e2e`) deferred until final Docker run.
