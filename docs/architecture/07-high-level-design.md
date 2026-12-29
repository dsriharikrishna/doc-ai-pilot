# 07. High-Level Design (HLD)

---

## 1. Modular Monolith Architecture (`apps/api`)

Instead of premature microservices, the NestJS backend is structured as a **Modular Monolith** with strict module boundaries and explicit service interfaces:

```mermaid
flowchart LR
    subgraph Gateway["API & WS Entry"]
        REST["REST Controllers"]
        WS["WebSocket Gateway (Yjs)"]
    end

    subgraph Modules["NestJS Domain Modules"]
        Identity["Identity & Auth"]
        Org["Organization & Teams"]
        Doc["Documents & Versions"]
        Collab["Collaboration (Yjs Rooms)"]
        Comm["Comments & Mentions"]
        File["File Management"]
        Search["Full-Text Search"]
        Notif["Notifications"]
        Audit["Audit & Analytics"]
    end

    subgraph Infra["Shared Infrastructure"]
        PG["PostgreSQL"]
        RD["Redis + BullMQ"]
        S3["S3 / MinIO"]
    end

    REST --> Identity
    REST --> Org
    REST --> Doc
    REST --> Comm
    REST --> File
    REST --> Search
    REST --> Audit
    WS --> Collab

    Collab --> RD
    Collab --> PG
    Notif --> RD
    File --> S3
    Doc --> PG
    Search --> PG
```

---

## 2. Core Communication & Lifecycles

### Synchronous vs. Asynchronous Paths
- **Synchronous (REST):** Auth, Org/Member management, Document metadata/ACL updates, Search queries, Presigned URL generation.
- **Real-Time Stateful (WebSockets):** Yjs CRDT binary sync frames, cursor/presence awareness, and live in-app notification delivery.
- **Asynchronous (BullMQ + Redis):** Email delivery, `@mention` notification fan-out, image thumbnailing/PDF metadata extraction, and periodic Yjs snapshot compaction.

### Document Creation & Editing Lifecycle
1. **Create:** User creates a document (blank or from template) → `DocumentModule` writes initial metadata + JSONB content to PostgreSQL and records an `AuditLog` + `Activity` entry.
2. **Open & Join:** Browser fetches document metadata via REST and opens a WebSocket connection to `CollaborationModule` → `TenantGuard` + ACL check authorize room join.
3. **Co-Edit:** TipTap + Yjs emits binary CRDT updates → NestJS broadcasts to room peers (and across instances via Redis Pub/Sub).
4. **Persist:** Incremental Yjs updates are buffered/appended and periodically compacted into PostgreSQL (`yjs_state` + `content_json` + `search_vector` update).
5. **Snapshot:** Users can trigger or rely on periodic version snapshots for point-in-time restore.
