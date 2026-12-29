# Sprint 08: Background Jobs, Notifications, Audit Logs & Analytics

**Weeks:** 15–16 · **Effort:** 28 hours (2 hrs/day)  
**Phases:** Phase 8 (Background Jobs & Notifications) & Module 10 (Admin & Analytics)  
**System Design Focus:** E. Distributed Systems (Message Queues, Retries, Idempotency, Dead-Letter Queues)

---

## Sprint Goal
Decouple asynchronous work using BullMQ + Redis queues, deliver real-time and email notifications, and build enterprise audit logging and admin analytics.

---

## Deliverables & Tasks

### 1. Backend Modules (`apps/api` — `NotificationModule`, `AuditModule`, `AnalyticsModule`)
- [ ] **Queue Infrastructure (BullMQ + Redis):** Configure queues (`notifications`, `emails`, `file-processing`) with exponential backoff retries, idempotency keys, and Dead-Letter Queue (DLQ) inspection.
- [ ] **Notification Module:** In-app notification records triggered by `@mentions`, document shares, and org invites; real-time push via WebSocket/SSE; email worker (Mailhog/SMTP in dev).
- [ ] **Audit Module:** Append-only `audit_logs` table recording actor, action, target entity, IP/user-agent, and metadata for auth, role changes, sharing, and deletions.
- [ ] **Analytics Module:** Aggregated org metrics (active users 7d/30d, total documents, storage bytes used, top active docs).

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
- [ ] Mentions and document shares trigger async background jobs that deliver both in-app notifications and dev emails.
- [ ] Failed jobs retry with backoff and move to DLQ without crashing workers.
- [ ] Org Admins can view accurate storage/activity analytics and filter immutable audit logs.
- [ ] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test` covering BullMQ workers, DLQ, audit log immutability, analytics) + Playwright E2E/regression tests (`apps/web`: `npm run test:e2e` covering notifications, admin dashboard, audit log table, and prior sprint regression) pass against Docker.
