# Sprint 02: Detailed Design, Database Modeling & API Contracts

**Weeks:** 3–4 · **Effort:** 28 hours (2 hrs/day) · **Status:** Completed  
**Phases:** Phase 2 (cont.) & Phase 3 (Database Modeling & Advanced PostgreSQL)  
**System Design Focus:** C. Database System Design · F. Real-Time Architecture · G. Security Architecture

---

## Sprint Goal
Complete all remaining engineering documentation (items 8–19), design a normalized multi-tenant PostgreSQL schema, and lock down REST + WebSocket API contracts and UI wireframes.

---

## Deliverables & Tasks

### 1. Low-Level & Database Architecture (`docs/architecture/`)
- [x] **Low-Level Design & Component Architecture ([`08-lld-components.md`](../architecture/08-lld-components.md)):** Internal structure of the 11 NestJS modules (Identity, Organization, User, Document, Collaboration, Comments, File, Search, Notification, Analytics, Audit).
- [x] **Database ER Diagram ([`09-er-diagram.md`](../architecture/09-er-diagram.md)):** Mermaid `erDiagram` covering Tenants/Orgs, Users, Memberships, Roles, Departments, Folders, Documents, DocumentVersions, YjsSnapshots, Comments, Files, Notifications, AuditLogs.
- [x] **Database Schema Design ([`10-database-schema.md`](../architecture/10-database-schema.md)):** Data types (`UUID`, `TIMESTAMPTZ`, `JSONB`, `BYTEA`, `TSVECTOR`), foreign keys, composite indexes (`(organization_id, created_at)`), GIN indexes, soft-delete patterns, optimistic locking (`version` column).

### 2. Contracts, Flows & Reliability
- [x] **API Specification ([`11-api-spec.md`](../architecture/11-api-spec.md)):** REST endpoints, request/response shapes, pagination, error envelope (`{ code, message, details, requestId }`), and WebSocket event contracts.
- [x] **Sequence & Data Flow Diagrams ([`12-sequence-data-flow.md`](../architecture/12-sequence-data-flow.md)):** JWT refresh flow, Document create/autosave, Yjs sync + persistence, S3 presigned upload, Permission-aware search.
- [x] **Real-Time Collaboration Design ([`13-realtime-collab.md`](../architecture/13-realtime-collab.md)):** Yjs document rooms, Redis Pub/Sub fan-out, snapshot compaction, reconnection.
- [x] **Security, Deployment & Failure/Recovery ([`14-security-deployment-recovery.md`](../architecture/14-security-deployment-recovery.md)):** Threat model, tenant isolation, AWS topology draft, RTO/RPO targets.
- [x] **UI Design System & Wireframes ([`15-ui-design-system-wireframes.md`](../architecture/15-ui-design-system-wireframes.md)):** Design tokens, `shadcn/ui` component inventory, workspace wireframe, UX rules.

---

## UI Instructions (Design System & Component Wireframes)
*Produce lightweight markdown/ASCII or Figma/Excalidraw wireframes and finalize the UI component inventory before Sprint 03.*

- **Design Tokens & Theme Spec:**
  - Define light/dark mode CSS variables for `shadcn/ui` (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--destructive`).
  - Typography: Sans-serif UI (`Inter`), Monospace code (`JetBrains Mono`), prose line-height `1.65`.
- **Component Inventory Mapping:**
  - Navigation: `Sidebar`, `Breadcrumb`, `Command` (`Cmd+K` palette).
  - Data Display: `DataTable` (users, audit logs, files), `Badge` (roles, status), `Avatar` + `AvatarGroup` (presence).
  - Overlays: `Dialog` (Create Org, Share Doc, Invite User), `Sheet` (Comments, Version History), `DropdownMenu`, `Toast` (`Sonner`).
- **Key UX Rules to Document:**
  - Optimistic UI for document rename, favorite toggle, and comment submission.
  - Unsaved/Syncing/Saved status indicator in the editor header.

---

## System Design Learning Checkpoint
- Complete **Database Modeling & Indexing** exercises (normalization vs. denormalization, composite index ordering, JSONB vs. relational columns).

---

## Definition of Done
- [x] All 19 required engineering documents completed and cross-linked.
- [x] Every core query path has a planned index strategy.
- [x] UI component inventory and layout wireframes finalized.
