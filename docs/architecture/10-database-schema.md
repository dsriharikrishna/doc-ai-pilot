# 10. PostgreSQL Database Schema Design & Indexing Strategy

---

## 1. Core Design Conventions
- **Primary Keys:** `UUID` (`gen_random_uuid()`) for all business entities; `BIGSERIAL` for high-write append-only `yjs_updates`.
- **Timestamps:** Always `TIMESTAMPTZ` (UTC).
- **Multi-Tenancy:** Every tenant-owned table includes `organization_id UUID NOT NULL` with a foreign key to `organizations(id)`.
- **Soft Delete:** `deleted_at TIMESTAMPTZ NULL` on `folders` and `documents` (enables Trash & restore).
- **Optimistic Locking:** `documents.version INT NOT NULL DEFAULT 1` incremented on REST updates to prevent lost overwrites.

---

## 2. Key Table Highlights & Types

| Table | Notable Columns & Types | Purpose |
| :--- | :--- | :--- |
| `sessions` | `refresh_token_hash TEXT`, `family_id UUID`, `revoked_at TIMESTAMPTZ` | Enables refresh token rotation & reuse detection. |
| `documents` | `content_json JSONB`, `yjs_state BYTEA`, `search_vector TSVECTOR`, `version INT` | Stores TipTap AST, compacted Yjs CRDT state, and weighted FTS vector. |
| `document_acls` | `user_id UUID NULL`, `department_id UUID NULL`, `permission DocPermission` | Check constraint ensures exactly one of `user_id` or `department_id` is set. |
| `yjs_updates` | `id BIGSERIAL`, `document_id UUID`, `update_blob BYTEA` | Append-only incremental CRDT frames; purged after compaction into `documents.yjs_state`. |
| `files` | `s3_key TEXT UNIQUE`, `size_bytes BIGINT`, `status FileStatus` (`PENDING \| READY \| FAILED`) | Tracks presigned upload lifecycle and storage quota accounting. |

---

## 3. Indexing Strategy (Mapped to Query Paths)

| Table | Index | Query Path Optimized |
| :--- | :--- | :--- |
| `memberships` | `UNIQUE (organization_id, user_id)` | Fast `TenantGuard` membership + role lookup on every request. |
| `documents` | `(organization_id, folder_id, deleted_at, updated_at DESC)` | Sidebar folder listing & Trash view with cursor pagination. |
| `documents` | `GIN (search_vector)` | Full-text search across title, tags, and body text. |
| `document_acls` | `(document_id, user_id)` & `(document_id, department_id)` | Permission resolver & SQL `EXISTS` filter in search. |
| `yjs_updates` | `(document_id, id ASC)` | Replaying incremental CRDT updates on room load. |
| `comments` | `(document_id, is_resolved, created_at ASC)` | Loading open/resolved threads in the Comments drawer. |
| `notifications` | `(user_id, organization_id, read_at, created_at DESC)` | Unread count badge & notification popover. |
| `audit_logs` | `(organization_id, created_at DESC)` & `(organization_id, action, created_at DESC)` | Admin Audit Log table filtering & pagination. |

---

## 4. Connection Pooling & Transactions
- **Prisma + PgBouncer/RDS Proxy:** Configure connection pool limits (`connection_limit` tuned per NestJS container) to avoid exhausting PostgreSQL `max_connections`.
- **Transactions (`prisma.$transaction`):** Used for atomic operations such as:
  - Creating an organization + initial `OWNER` membership.
  - Restoring a document version + writing `document_activities` + `audit_logs`.
  - Refresh token rotation (revoke old + issue new).
