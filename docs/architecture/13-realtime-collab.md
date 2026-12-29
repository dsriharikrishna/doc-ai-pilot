# 13. Real-Time Collaboration Architecture

---

## 1. Yjs CRDT Room Lifecycle
- **Room Key:** `doc:{documentId}` managed in memory per active NestJS WebSocket instance.
- **Load on First Join:**
  1. Verify JWT and `TenantGuard` + Document ACL (`VIEWER` can receive updates; `EDITOR`+ can send `yjs-update`).
  2. Fetch `documents.yjs_state` (latest compacted snapshot) + any newer `yjs_updates` rows from PostgreSQL.
  3. Hydrate server-side `Y.Doc` and perform Yjs `sync step 1 / step 2` with the client.

## 2. Multi-Instance Fan-Out (Redis Pub/Sub)
- Because NestJS runs multiple stateless containers behind an ALB, Collaborator A may connect to Instance 1 while Collaborator B connects to Instance 2.
- Every `yjs-update` and `awareness-update` received by Instance 1 is published to Redis channel `collab:doc:{documentId}` (tagged with `originInstanceId` to avoid echo loops) and broadcast to local socket room members on all subscribed instances.

## 3. Snapshot Compaction & Search Sync
- Appending every keystroke to `yjs_updates` indefinitely slows down room hydration.
- **Compaction Trigger:** Every `N` updates (e.g., 100 updates) or `T` seconds after the last edit (debounced worker job):
  1. Merge `Y.Doc` state into a single `Y.encodeStateAsUpdate(ydoc)` binary blob.
  2. Extract plain text + TipTap JSON for `documents.content_json` and `documents.search_vector`.
  3. Inside a PostgreSQL transaction, update `documents` and delete compacted `yjs_updates` rows `<= max_id`.

## 4. Reconnection & Offline Recovery
- Client keeps local `Y.Doc` state in memory (and optionally `y-indexeddb`).
- On WebSocket disconnect, the UI displays `Reconnecting...` / `Offline — edits buffered`.
- On reconnect, Yjs exchanges state vectors (`sync step 1`), transmitting only missing deltas and merging deterministically with zero conflicts.
