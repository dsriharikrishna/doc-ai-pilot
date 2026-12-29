# Sprint 08: Background Jobs, Notifications, Audit Logs & Analytics

**Weeks:** 15–16 · **Effort:** 28 hours (2 hrs/day) · **Status:** Implemented (Docker E2E deferred)  
**Phases:** Phase 8 (Background Jobs & Notifications) & Module 10 (Admin & Analytics)  
**System Design Focus:** E. Distributed Systems (Message Queues, Retries, Idempotency, Dead-Letter Queues)

---

## Sprint Goal
Decouple asynchronous work using BullMQ + Redis queues, deliver real-time and email notifications, and build enterprise audit logging and admin analytics.

---

## Deliverables & Tasks

### 1. Backend Modules (`apps/api` — `NotificationModule`, `AuditModule`, `AnalyticsModule`)
- [x] **Queue Infrastructure (BullMQ + Redis):** Configured `notifications` + `notifications-dlq` with exponential backoff retries, idempotency `jobId` keys, and DLQ forwarding.
- [x] **Notification Module:** In-app notifications triggered by `@mentions`, real-time push via `/notifications` WebSocket gateway, and REST read/read-all endpoints.
- [x] **Audit Module:** Append-only `audit_logs` table recording actor, action, target entity, and metadata (`GET /admin/audit-logs`).
- [x] **Analytics Module:** Aggregated org metrics (`totalMembers`, `activeUsers30d`, `totalDocuments`, `storageBytesUsed`, 7-day `activitySeries`).

### 2. UI Instructions (`apps/web`)
- **Notification Center (`NotificationBell`):**
  - Bell icon in top header with unread count badge.
  - Popover list (`380px` wide) showing grouped notifications, unread dot indicator, `Mark all as read` action, and click-to-navigate directly to the target document/comment.
  - Real-time toast (`Sonner`) when a new mention or share arrives while active.
- **Admin Dashboard (`/workspace/[orgSlug]/admin`):**
  - **KPI Summary Cards:** Total Members, Active Users (30d), Total Documents, Storage Used (with progress bar against quota).
  - **Activity Chart:** Clean bar/area chart (e.g. Recharts) showing daily document edits & creations.
  - **Audit Log Viewer (`AuditLogTable`):** Searchable, filterable `DataTable` (filter by Action type, Actor, Date range) with expandable JSON metadata drawer for inspecting event details.
  - Role-gated strictly to `Org Owner` and `Org Admin`.

---

## Definition of Done
- [x] Mentions trigger async BullMQ jobs that deliver in-app notifications over WebSockets.
- [x] Failed jobs retry with exponential backoff and move to `notifications-dlq` without crashing workers.
- [x] Org Admins can view storage/activity analytics and filter immutable audit logs.
- [ ] **Testing Gate:** Jest unit/regression tests (`apps/api`: 15/15 suites, 32/32 tests passed) + `tsc --noEmit` + `next build` passed; Playwright E2E (`apps/web`: `npm run test:e2e`) deferred until final Docker run.
