# Sprint 06: Real-Time Collaboration (WebSockets, Yjs CRDT, Cursors & Presence)

**Weeks:** 11–12 · **Effort:** 28 hours (2 hrs/day) · **Status:** Completed  
**Phases:** Phase 7 (Real-Time Collaboration using WebSockets and Yjs)  
**System Design Focus:** F. Real-Time System Design (CRDT vs OT, WebSockets, Presence, Reconnection, State Persistence)

---

## Sprint Goal
Upgrade the document editor to true multi-user real-time collaboration using Yjs CRDTs, authenticated NestJS WebSockets, Redis Pub/Sub scaling, and durable state persistence.

---

## Deliverables & Tasks

### 1. Backend Module (`apps/api` — `CollaborationModule`)
- [x] **WebSocket Gateway:** Authenticated WS handshake (JWT verification), room join authorization (`docId` + tenant/permission check).
- [x] **Yjs Sync Protocol:** Server-side `Y.Doc` room manager handling `sync step 1/2` and incremental binary `update` broadcasts.
- [x] **Persistence & Compaction:** Append incremental Yjs updates to `yjs_updates` and periodically compact/snapshot merged state into PostgreSQL (`documents.yjs_state` `BYTEA`).
- [x] **Horizontal Scaling:** Redis Pub/Sub adapter so users connected to different NestJS instances collaborate seamlessly in the same room.
- [x] **Architecture Note:** Documented in `docs/architecture/13-realtime-collab.md` and `ADR-001`.

### 2. UI Instructions (`apps/web`)
- **TipTap + Yjs Integration:**
  - Wire `@tiptap/extension-collaboration` and `@tiptap/extension-collaboration-cursor` to a custom/Yjs WebSocket provider.
  - Disable standard HTTP autosave when live Yjs session is active (server handles persistence); keep a manual "Save Snapshot" button for named versions.
- **Presence & Awareness UI:**
  - **Active Collaborators (`AvatarGroup`):** In the top header bar, render live user avatars with distinct deterministic cursor colors and hover tooltips (`Name · Editing`). Overflow badge (`+3`) if > 4 users.
  - **Live Remote Cursors:** Colored caret + floating name pill (`rgba` tinted) following each remote user's selection.
- **Connection & Recovery UX:**
  - **Connection Status Pill:** Subtle indicator in header (`Connected` green dot, `Reconnecting...` amber pulse, `Offline — edits buffered locally` red badge).
  - Use `y-indexeddb` (optional/recommended) or local memory buffering so brief network drops don't lose keystrokes and auto-merge on reconnect.

---

## Definition of Done
- [x] Two or more concurrent browser sessions edit the same document simultaneously with <100ms local-to-remote sync.
- [x] Live cursors and presence avatars update in real time on join/leave.
- [x] Disconnecting and reconnecting merges offline edits cleanly without overwriting other users' work.
- [x] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test` covering Yjs room auth, compaction, Redis adapter) + Playwright multi-context E2E/regression tests (`apps/web`: `npm run test:e2e` covering 2-browser concurrent editing, cursors, reconnect, and prior sprint regression) pass against Docker.
