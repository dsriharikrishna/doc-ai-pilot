# Sprint 09: PostgreSQL Full-Text Search, Redis Caching & Performance

**Weeks:** 17–18 · **Effort:** 28 hours (2 hrs/day)  
**Phases:** Phase 9 (Search, Performance and Optimization)  
**System Design Focus:** C. Query Optimization & GIN Indexing · D. Caching, Rate Limiting & Cursor Pagination

---

## Sprint Goal
Build fast, permission-aware enterprise full-text search using PostgreSQL `tsvector` + GIN indexes, add Redis caching and rate limiting, and profile/optimize hot queries.

---

## Deliverables & Tasks

### 1. Backend Optimization (`apps/api` — `SearchModule`)
- [ ] **PostgreSQL Full-Text Search:** Maintain weighted `tsvector` column (`A` = title, `B` = tags/folder, `C` = extracted plain text) with GIN index and `ts_headline` snippet highlighting.
- [ ] **Permission-Aware Filtering:** Enforce tenant + effective document ACL checks directly in SQL so unauthorized documents never leak into results or counts.
- [ ] **Cursor Pagination & Sorting:** Implement keyset/cursor pagination for document lists, search results, and audit logs.
- [ ] **Redis Caching & Rate Limiting:** Cache-aside for user permissions & org metadata with explicit invalidation on updates; Redis-backed sliding-window rate limiter on auth and search endpoints.
- [ ] **Query Profiling:** Run `EXPLAIN (ANALYZE, BUFFERS)` on top 5 queries and eliminate N+1 patterns.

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
- [ ] Permission-aware full-text search returns ranked, highlighted results in `<100ms` on a 5,000+ document seed dataset.
- [ ] Rate limiting returns `429 Too Many Requests` with `Retry-After` header when thresholds are exceeded.
- [ ] `Cmd+K` command palette works seamlessly via keyboard across the entire app.
- [ ] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test` covering FTS permission SQL, cursor pagination, rate limiter) + Playwright E2E/regression tests (`apps/web`: `npm run test:e2e` covering `Cmd+K` search, `/search` filters, and prior sprint regression) pass against Docker.
