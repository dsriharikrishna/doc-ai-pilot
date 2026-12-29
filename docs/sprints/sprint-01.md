# Sprint 01: Product Understanding & High-Level Architecture

**Weeks:** 1–2 · **Effort:** 28 hours (2 hrs/day)  
**Phases:** Phase 1 (Product Understanding & Requirements) & Phase 2 (High-Level Architecture)  
**System Design Focus:** A. Requirements Engineering · B. Architecture Fundamentals

---

## Sprint Goal
Establish complete clarity on the product vision, user personas, functional/non-functional requirements, capacity targets, and high-level system architecture before designing schemas or writing code.

---

## Deliverables & Tasks

### 1. Product & Requirements Documentation (`docs/architecture/`)
- [x] **PRD ([`01-prd.md`](../architecture/01-prd.md)):** Vision, 500-employee enterprise scenario, scope boundaries, success metrics.
- [x] **Functional Requirements ([`02-functional-requirements.md`](../architecture/02-functional-requirements.md)):** Numbered requirements across all 10 core modules.
- [x] **Non-Functional Requirements ([`03-non-functional-requirements.md`](../architecture/03-non-functional-requirements.md)):** Availability (99.9%), latency targets (API p95 < 200ms, WS sync < 100ms), durability, security, multi-tenancy isolation.
- [x] **User Roles & Permission Matrix ([`04-roles-permissions.md`](../architecture/04-roles-permissions.md)):** Org Owner, Org Admin, Department Lead, Editor, Commenter, Viewer across Org, Folder, Document, and File actions.
- [x] **User Stories & Use Case Diagrams ([`05-user-stories-use-cases.md`](../architecture/05-user-stories-use-cases.md)):** Mermaid use-case diagrams + acceptance criteria.
- [x] **Capacity Estimation ([`03-non-functional-requirements.md`](../architecture/03-non-functional-requirements.md)):** Storage (docs, Yjs updates, S3 files), WebSocket concurrent connections, DB QPS for 500–5,000 employees.

### 2. High-Level Architecture
- [x] **System Context Diagram & UI IA ([`06-system-context.md`](../architecture/06-system-context.md)):** Users, Next.js Web App, NestJS Modular Monolith, PostgreSQL, Redis, S3, Email/OAuth providers, Optional AI Service.
- [x] **High-Level Design ([`07-high-level-design.md`](../architecture/07-high-level-design.md)):** Modular Monolith boundaries, sync vs. async flows, real-time collaboration path.
- [x] **ADR-001 ([`ADR-001-architecture-choices.md`](../architecture/ADR-001-architecture-choices.md)):** Why Modular Monolith over Microservices; why PostgreSQL over MongoDB; why Yjs CRDT over OT.

---

## UI Instructions (Information Architecture & Navigation)
*No production UI code in Sprint 01—focus on UX flows and Information Architecture (IA).*

- **Define Primary App Shell Layout:**
  - **Left Sidebar (Collapsible, 240px–280px):** Org Switcher at top, Quick Search (`Cmd+K`) trigger, Primary Nav (Home/Recent, Shared with Me, Favorites, Trash), Folder/Document Tree, Admin Settings link (role-gated).
  - **Top Header Bar (48px–56px):** Breadcrumbs (`Org / Folder / Doc`), Share button, Presence avatars (active collaborators), Version History toggle, Comments drawer toggle, Notification bell, User profile menu.
  - **Main Canvas:** Centered reading/editing surface (max-width `720px`–`840px` for prose, expandable to full-width for tables).
  - **Right Contextual Drawer (320px–380px, toggleable):** Comments thread, Document Activity/Versions, or File Attachments.
- **Map Core User Flows:** Onboarding/Login → Org Selection → Workspace Home → Document Editor → Share Modal → Admin Dashboard.

---

## System Design Learning Checkpoint
- Complete **Topic 01: Requirements Engineering** (concept → trade-offs → capacity math → exercise & evaluation).

---

## Definition of Done
- [x] Engineering docs `01` through `07` + `ADR-001` written with Mermaid diagrams.
- [x] Capacity estimation numbers documented and sanity-checked.
- [x] Topic 01 exercise reviewed and passed *(confirmed complete to proceed to Sprint 02)*.
