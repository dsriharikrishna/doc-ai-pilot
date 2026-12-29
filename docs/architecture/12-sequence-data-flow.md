# 12. Sequence & Data Flow Diagrams

---

## 1. Refresh Token Rotation & Reuse Detection

```mermaid
sequenceDiagram
    participant C as Next.js Client
    participant API as NestJS Identity
    participant DB as PostgreSQL (sessions)

    C->>API: POST /auth/refresh (httpOnly cookie)
    API->>DB: Lookup session by token hash
    alt Token already revoked (Reuse Detected!)
        API->>DB: Revoke entire session family_id
        API-->>C: 401 Unauthorized (Force re-login)
    else Valid active token
        API->>DB: Mark old token revoked, insert new token in family
        API-->>C: 200 OK (New JWT + New httpOnly Refresh Cookie)
    end
```

---

## 2. Real-Time Yjs Collaboration & Persistence

```mermaid
sequenceDiagram
    participant U1 as Browser 1 (TipTap + Yjs)
    participant WS1 as NestJS Instance 1
    participant RD as Redis Pub/Sub
    participant WS2 as NestJS Instance 2
    participant U2 as Browser 2 (TipTap + Yjs)
    participant PG as PostgreSQL

    U1->>WS1: join-doc (JWT + docId)
    WS1->>PG: Verify ACL + Load yjs_state + yjs_updates
    WS1-->>U1: yjs-sync-step2 (Initial merged state)
    U1->>WS1: yjs-update (binary delta)
    WS1->>PG: Append to yjs_updates
    WS1->>RD: PUBLISH doc:{id} (binary delta)
    RD-->>WS2: Message doc:{id}
    WS2-->>U2: yjs-update (binary delta)
```

---

## 3. Direct-to-S3 Presigned File Upload

```mermaid
sequenceDiagram
    participant C as Browser
    participant API as NestJS FileModule
    participant S3 as S3 / MinIO
    participant Q as BullMQ Worker

    C->>API: POST /files/presign-upload (docId, mime, size)
    API->>API: Check EDITOR ACL + size/mime policy
    API-->>C: { fileId, presignedPutUrl }
    C->>S3: PUT presignedPutUrl (binary file)
    S3-->>C: 200 OK
    C->>API: POST /files/:id/confirm
    API->>S3: HeadObject (verify exists)
    API->>Q: Enqueue file-processing job (thumbnail/metadata)
    API-->>C: 200 OK (status: READY)
```

---

## 4. Document Create & Optimistic-Lock Autosave

```mermaid
sequenceDiagram
    participant C as TipTap Client
    participant API as NestJS DocumentModule
    participant PG as PostgreSQL

    C->>API: POST /docs (folderId, title, templateId)
    API->>PG: INSERT documents (version=1) + document_activities
    API-->>C: 201 Created { id, version: 1, contentJson }

    Note over C: User edits offline/single-user mode (1.5s debounce)
    C->>API: PATCH /docs/:id { contentJson, expectedVersion: 1 }
    API->>PG: UPDATE documents SET content_json=..., version=2 WHERE id=:id AND version=1
    alt Row updated (version matched)
        API-->>C: 200 OK { version: 2, updatedAt }
    else 0 rows updated (409 Conflict)
        API-->>C: 409 Conflict (Reload or merge via Yjs)
    end
```

---

## 5. Permission-Aware Full-Text Search

```mermaid
sequenceDiagram
    participant C as Cmd+K Search UI
    participant API as NestJS SearchModule
    participant PG as PostgreSQL (GIN + ACLs)

    C->>API: GET /search?q=onboarding&cursor=...
    API->>API: TenantGuard verifies userId + organizationId
    API->>PG: SELECT d.id, d.title, ts_headline(...) FROM documents d WHERE d.organization_id = :orgId AND d.search_vector @@ plainto_tsquery(:q) AND EXISTS (ACL check) ORDER BY rank DESC LIMIT 20
    PG-->>API: Permitted ranked rows only
    API-->>C: 200 OK { data, meta: { nextCursor, hasMore } }
```
