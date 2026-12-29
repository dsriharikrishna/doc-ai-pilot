# Sprint 10: Automated Testing, OWASP Security Hardening & OpenTelemetry

**Weeks:** 19–20 · **Effort:** 28 hours (2 hrs/day) · **Status:** Implemented (Docker E2E deferred)  
**Phases:** Phase 10 (Testing, Security and Reliability)  
**System Design Focus:** G. OWASP & Tenant Security · H. Observability, Tracing & Fault Tolerance

---

## Sprint Goal
Harden the application to production standards with comprehensive automated tests, OWASP security protections, and OpenTelemetry observability.

---

## Deliverables & Tasks

### 1. Testing & Reliability (`apps/api` & `apps/web`)
- [x] **Backend Unit & Integration Tests (Jest):** Permission resolvers, optimistic locking conflicts, token rotation reuse, Yjs persistence, rate limiter, XSS sanitizer, and circuit breaker.
- [x] **E2E Browser Tests (Playwright):** Critical flows added in `apps/web/e2e/workspace.spec.ts` covering Auth → Orgs → TipTap/Yjs → Comments/Files → Search → Account Security.
- [x] **Fault Tolerance:** Graceful shutdown hooks (`enableShutdownHooks()`), `CircuitBreaker` + `withTimeout` resilience utility.

### 2. Security Hardening (OWASP)
- [x] Rich-text XSS sanitization (`sanitizeTipTapJson` stripping `javascript:`/`data:text/html` URLs & `on*` attributes).
- [x] Strict CORS, `helmet` security headers, httpOnly `SameSite=Lax` refresh cookies, and IDOR/tenant-isolation regression tests.

### 3. Observability
- [x] **Tracing & Telemetry:** W3C `traceparent` `TracingInterceptor` + structured JSON logs + optional `jaeger` observability profile in `docker-compose.yml`.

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
- [x] Unit test suites, XSS sanitizer, `helmet`, `CircuitBreaker`, `TracingInterceptor`, error boundaries, and `/workspace/account/security` implemented.
- [ ] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test`) + `tsc --noEmit` + `next build` passed; Playwright E2E (`apps/web`: `npm run test:e2e`) deferred until final Docker run.
