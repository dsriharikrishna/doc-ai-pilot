# 08. Low-Level Design (LLD) & Component Architecture

---

## 1. NestJS Modular Monolith Structure (`apps/api/src`)

Each domain module follows a consistent layered internal structure:
- `*.controller.ts` (or `*.gateway.ts`): HTTP/WS transport, DTO validation, Guard enforcement.
- `*.service.ts`: Business logic, transaction orchestration, domain event emission.
- `*.repository.ts` (optional for complex SQL): Prisma + raw SQL (`tsvector`, `pgvector`) queries.
- `dto/` & `entities/`: Zod/class-validator DTOs and response mappers.

```text
apps/api/src/
├── common/                 # Guards, Pipes, Filters, Interceptors, Decorators, RequestContext
├── config/                 # Zod-validated env config
├── prisma/                 # PrismaService, transaction helpers, health check
└── modules/
    ├── identity/           # Auth, JWT, Refresh Tokens, OAuth2, Sessions
    ├── organization/       # Orgs, Departments, Invitations, Memberships
    ├── user/               # User profiles & preferences
    ├── document/           # Folders, Docs, Templates, ACLs, Versions, Activity
    ├── collaboration/      # Yjs WebSocket Gateway, RoomManager, Redis Pub/Sub
    ├── comments/           # Threaded comments, Replies, @mentions, Resolve
    ├── file/               # S3 presigned URLs, File metadata, Processing queue
    ├── search/             # PostgreSQL FTS (tsvector), Permission-aware queries
    ├── notification/       # In-app notifications, Email BullMQ worker, DLQ
    ├── analytics/          # Org dashboard metrics, Storage & activity aggregations
    └── audit/              # Append-only AuditLog service & query API
```

---

## 2. Module Responsibilities & Boundaries

| Module | Owns Tables | Depends On | Emits Events |
| :--- | :--- | :--- | :--- |
| **Identity** | `users`, `sessions`, `oauth_accounts` | `Audit` | `user.registered`, `user.logged_in` |
| **Organization** | `organizations`, `departments`, `memberships`, `invitations` | `Audit`, `Notification` | `org.member_invited`, `org.role_changed` |
| **User** | `users` (profile read/update) | `Identity` | `user.updated` |
| **Document** | `folders`, `documents`, `document_acls`, `document_versions`, `document_activities` | `Organization`, `Audit` | `doc.created`, `doc.shared`, `doc.updated` |
| **Collaboration** | `yjs_updates` | `Document`, `Organization` | `collab.snapshot_due` |
| **Comments** | `comments` | `Document`, `Notification`, `Audit` | `comment.created`, `comment.mentioned` |
| **File** | `files` | `Document`, `Organization`, `Audit` | `file.uploaded` |
| **Search** | Reads `documents`, `folders`, `document_acls` | `Organization` | — |
| **Notification** | `notifications` | `User`, `Organization` | — |
| **Analytics** | Reads `documents`, `files`, `memberships`, `document_activities` | `Organization` | — |
| **Audit** | `audit_logs` | — | — |

### Architectural Rules
1. **No Circular Dependencies:** Modules communicate downward or via NestJS `EventEmitter2` / BullMQ for side effects (e.g., `Comments` emits `comment.mentioned` → `Notification` enqueues job).
2. **Tenant Context Everywhere:** `TenantGuard` attaches `{ userId, organizationId, orgRole }` to `request.tenantContext` so no service ever trusts a client-supplied `organizationId` without membership verification.
