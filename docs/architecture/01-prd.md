# 01. Product Requirements Document (PRD)

**Product:** Enterprise Knowledge & Document Workspace (`doc-ai-pilot`)  
**Version:** 1.0  
**Status:** Draft (Sprint 01)

---

## 1. Product Vision & Business Problem

Modern organizations fragment their institutional knowledge across disconnected tools: Google Docs for drafting, Notion/Confluence for wikis, Google Drive for files, and Slack/email for discussions. This fragmentation creates:
- **Permission sprawl:** Sensitive HR or engineering documents are accidentally exposed or orphaned when employees change teams.
- **Lost context:** Decisions happen in comments or chat, disconnected from the canonical document.
- **Collaboration friction:** Concurrent editing without deterministic conflict resolution causes overwritten work.

**`doc-ai-pilot`** unifies structured document editing, real-time multi-user collaboration, threaded discussions, enterprise file management, and permission-aware search into a single **multi-tenant** workspace. An optional, cost-controlled AI service can be enabled later for summarization and Q&A without creating a hard dependency on paid LLM APIs.

---

## 2. Target Enterprise Scenario (Baseline)

- **Organization Size:** 500 employees across multiple departments (Engineering, HR, Product, Finance, Legal).
- **Workload Profile:**
  - Hundreds to thousands of living documents (RFCs, runbooks, HR policies, meeting notes).
  - Multiple concurrent editors per document (2–25 active collaborators in a live session).
  - Strict tenant isolation (multiple organizations on the same platform) and intra-org access control (Org-wide, Department-level, and Document-level ACLs).

---

## 3. Actors & Responsibilities

| Actor | Scope | Primary Responsibilities |
| :--- | :--- | :--- |
| **Org Owner** | Organization | Billing/plan ownership, org deletion, full administrative control, transfer ownership. |
| **Org Admin** | Organization | Manage members, invitations, departments/teams, org settings, audit logs, and usage analytics. |
| **Department Lead** | Department | Organize department folders, manage team memberships, curate department knowledge bases. |
| **Editor** | Assigned Docs/Folders | Create, edit, organize, comment on, attach files to, and share documents (within policy). |
| **Commenter** | Shared Docs | Read documents, add/reply to comments, `@mention` teammates, resolve own threads. |
| **Viewer** | Shared Docs | Read-only access to documents, version history (read), and attached files. |

---

## 4. Scope Boundaries

### In Scope (Core Platform)
1. Multi-tenant Organization & Department Management
2. Authentication (Email/Password + OAuth2) & Enterprise RBAC
3. Hierarchical Document Management, Templates, Sharing & Version History
4. Rich Text Editor (TipTap) with Google Docs-like formatting
5. Real-Time Collaboration (WebSockets + Yjs CRDT + Presence/Cursors)
6. Threaded Comments, `@mentions` & Resolution Workflows
7. S3-Compatible File Uploads, Previews & Access Control
8. Permission-Aware Full-Text Search (PostgreSQL `tsvector`)
9. Background Jobs, In-App & Email Notifications
10. Admin Dashboard, Usage Analytics & Immutable Audit Logs

### In Scope (Optional, Decoupled)
- Standalone Python FastAPI AI Service (disabled by default; mock/local Ollama/hosted LLM support; `pgvector` RAG).

### Out of Scope (v1.0)
- Real-time audio/video calls inside documents.
- Native desktop/mobile offline-first apps (web-first responsive experience).
- Public internet publishing / custom CMS domains.

---

## 5. Success Metrics (v1.0)
- **Reliability:** Zero data loss during concurrent editing and network reconnects.
- **Performance:** API p95 `< 200ms`; real-time cursor/edit propagation `< 100ms`; permission-aware search `< 100ms`.
- **Security:** 100% tenant isolation verified by automated cross-tenant integration tests.
- **AI Independence:** 100% of core workflows pass with `AI_ENABLED=false`.
