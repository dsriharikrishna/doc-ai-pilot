# Sprint 10: Automated Testing, OWASP Security Hardening & OpenTelemetry

**Weeks:** 19–20 · **Effort:** 28 hours (2 hrs/day)  
**Phases:** Phase 10 (Testing, Security and Reliability)  
**System Design Focus:** G. OWASP & Tenant Security · H. Observability, Tracing & Fault Tolerance

---

## Sprint Goal
Harden the application to production standards with comprehensive automated tests, OWASP security protections, and OpenTelemetry observability.

---

## Deliverables & Tasks

### 1. Testing & Reliability (`apps/api` & `apps/web`)
- [ ] **Backend Unit & Integration Tests (Jest + Supertest):** Test permission resolvers, optimistic locking conflicts, token rotation reuse, and Yjs persistence against real test Postgres/Redis containers.
- [ ] **E2E Browser Tests (Playwright):** Critical flows — Register/Login → Create Org → Create & Share Doc → Two-browser real-time Yjs edit → Comment & `@mention` → Search.
- [ ] **Fault Tolerance:** Graceful shutdown hooks (`SIGTERM`) draining HTTP/WS connections and BullMQ workers; timeouts & circuit-breaker wrapper for external calls.

### 2. Security Hardening (OWASP)
- [ ] Rich-text XSS sanitization (DOMPurify / server-side schema validation on TipTap JSON).
- [ ] Strict CORS, `helmet` security headers (CSP), CSRF protection on cookie-based refresh, and IDOR/tenant-isolation regression tests.

### 3. Observability
- [ ] **OpenTelemetry:** Auto-instrumentation for NestJS HTTP, Prisma/PostgreSQL, and Redis; export traces + metrics to local Jaeger/Grafana/Prometheus (optional dev profile in `docker-compose`).

### 4. UI Instructions (`apps/web`)
- **Error Boundaries & Recovery Pages:**
  - Global `error.tsx` and route-level `not-found.tsx` / `403 Forbidden` views with clean illustration, correlation/request ID display, and "Back to Workspace" / "Retry" actions.
- **Session & Security UI (`/workspace/account/security`):**
  - Active Sessions list (device/IP/last active) with "Revoke Session" and "Log out all other devices" buttons.
- **Accessibility & UI Polish Audit:**
  - Verify keyboard navigation across modals, drawers, and TipTap toolbar.
  - Ensure all interactive icon buttons have `aria-label` and `Tooltip`.
  - Add `data-testid` attributes to critical interactive elements for stable Playwright E2E selectors.

---

## Definition of Done
- [ ] Full unit, integration, and Playwright E2E test suites pass reliably.
- [ ] Security checklist (XSS, IDOR, CSRF, headers, secrets) verified with zero high/critical gaps.
- [ ] Request traces span from Next.js → NestJS → PostgreSQL/Redis in local telemetry viewer.
- [ ] **Testing Gate:** Full Jest unit/integration/regression suite (`apps/api`: `npm test`) + full Playwright E2E/security/regression suite (`apps/web`: `npm run test:e2e`) pass cleanly against Docker.
