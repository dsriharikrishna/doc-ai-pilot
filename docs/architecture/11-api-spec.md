# 11. REST API & WebSocket Specification

**Base URL:** `/api/v1`  
**Tenant Header:** `X-Organization-Id: <uuid>` (required on all org-scoped routes)

---

## 1. Standard Envelopes

### Success (Paginated List)
```json
{
  "data": [],
  "meta": { "nextCursor": "uuid_or_timestamp", "hasMore": true }
}
```

### Error Envelope
```json
{
  "code": "FORBIDDEN_TENANT_ACCESS",
  "message": "You do not have permission to access this resource.",
  "details": [],
  "requestId": "req_01J..."
}
```

---

## 2. Core REST Endpoints

| Module | Method & Path | Purpose | Auth / Role |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /auth/register`, `POST /auth/login` | Register & issue JWT + refresh cookie | Public |
| **Auth** | `POST /auth/refresh`, `POST /auth/logout` | Rotate refresh token / revoke session | Refresh Cookie |
| **Auth** | `GET /auth/sessions`, `DELETE /auth/sessions/:id` | List & revoke active sessions | Authenticated |
| **Orgs** | `POST /orgs`, `GET /orgs`, `PATCH /orgs/current` | Create/list/update organizations | Authenticated / Admin |
| **Orgs** | `POST /orgs/invitations`, `POST /invitations/:token/accept` | Invite member & accept invite | Admin / Authenticated |
| **Orgs** | `GET /orgs/members`, `PATCH /orgs/members/:id/role` | List members & update roles | Member / Admin |
| **Docs** | `GET /folders/tree`, `POST /folders` | Folder hierarchy & creation | Member+ |
| **Docs** | `GET /docs`, `POST /docs`, `GET /docs/:id`, `PATCH /docs/:id`, `DELETE /docs/:id` | Document CRUD (soft delete) | Doc ACL (`VIEWER`/`EDITOR`/`OWNER`) |
| **Docs** | `POST /docs/:id/share`, `GET /docs/:id/versions`, `POST /docs/:id/versions/:vid/restore` | ACL sharing & version restore | `OWNER`/`EDITOR` |
| **Comments** | `GET /docs/:id/comments`, `POST /docs/:id/comments`, `PATCH /comments/:cid/resolve` | Threaded comments & resolution | `COMMENTER`+ |
| **Files** | `POST /files/presign-upload`, `POST /files/:id/confirm`, `GET /files/:id/download-url` | Direct-to-S3 presigned upload & access | `EDITOR`+ / `VIEWER`+ |
| **Search** | `GET /search?q=...&folderId=...&cursor=...` | Permission-aware full-text search | Member+ |
| **Notifs** | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` | In-app notification feed | Authenticated |
| **Admin** | `GET /admin/analytics`, `GET /admin/audit-logs` | Org usage stats & immutable audit logs | Org Admin / Owner |

---

## 3. WebSocket Events (`/collab` & `/notifications`)

| Namespace | Event | Direction | Payload |
| :--- | :--- | :--- | :--- |
| `/collab` | `join-doc` | Client → Server | `{ documentId }` (verified via JWT + ACL) |
| `/collab` | `yjs-sync-step1` / `step2` | Bidirectional | Binary `Uint8Array` Yjs state vector / diff |
| `/collab` | `yjs-update` | Bidirectional | Binary `Uint8Array` incremental CRDT edit |
| `/collab` | `awareness-update` | Bidirectional | User cursor position, selection, color, name |
| `/notifications` | `notification:new` | Server → Client | `{ id, type, title, targetUrl, createdAt }` |
