# Sprint 05: Document Management, Versioning & TipTap Rich Text Editor

**Weeks:** 9–10 · **Effort:** 28 hours (2 hrs/day) · **Status:** Completed  
**Phases:** Phase 6 (Document Management & Rich Text Editor)  
**System Design Focus:** C. JSONB Storage, Optimistic Locking & Version Snapshots

---

## Sprint Goal
Build the complete document lifecycle (folders, templates, sharing, ACLs, version history) paired with a Google Docs-like TipTap rich text editor.

---

## Deliverables & Tasks

### 1. Backend Module (`apps/api` — `DocumentModule`)
- [x] **Document & Folder CRUD:** Hierarchical folders, documents with `JSONB` content, metadata (tags, icon, favorite), soft delete/trash & permanent delete.
- [x] **Templates:** Organization-level and starter document templates (Engineering RFC, Meeting Notes).
- [x] **Sharing & ACLs:** Per-document permissions (`VIEWER`, `COMMENTER`, `EDITOR`, `OWNER`), department-level sharing, and effective permission resolver (Org role + Doc ACL).
- [x] **Versioning & Activity:** Automatic/manual version snapshots, restore endpoint, optimistic locking (`version` increment), document activity log.

### 2. UI Instructions (`apps/web`)
- **Routes to Implement:**
  - `/workspace/[orgSlug]` — Workspace Home (Recent docs, Favorites, Quick-create from templates).
  - `/workspace/[orgSlug]/docs/[docId]` — Document Editor view.
  - `/workspace/[orgSlug]/trash` — Soft-deleted documents with Restore / Delete Forever actions.
- **Sidebar Folder Tree:**
  - Recursive `FolderTree` component with expand/collapse chevrons, `+ New Doc` / `+ New Folder` hover actions, active document highlight, and context menu (`Rename`, `Duplicate`, `Move`, `Delete`).
- **TipTap Rich Text Editor (`DocumentEditor`):**
  - Extensions: `StarterKit`, `Underline`, `Link`, `Image`, `Table` (`TableRow`, `TableCell`, `TableHeader`), `CodeBlockLowlight` (syntax highlighting), `Placeholder`, `TaskList`.
  - **Formatting Toolbar:** Sticky top toolbar with Headings (`H1`–`H3`), Bold, Italic, Underline, Bullet/Ordered/Task lists, Table insert/controls, Link popover, Code block, Undo/Redo.
  - **Slash Command Menu (`/`) & Bubble Menu:** Floating bubble menu on text selection for quick formatting.
  - **Autosave UX:** Debounced autosave (`1.5s`) with header status pill (`Saving...` → `Saved just now` → `Offline / Retry`).
- **Drawers & Modals:**
  - `ShareDocumentDialog`: Search org members/departments, assign permission level, copy document link.
  - `VersionHistorySheet`: Right-side drawer listing timestamped versions + author, preview mode (read-only TipTap), and "Restore this version" confirmation.

---

## Definition of Done
- [x] Users can organize folders, create from templates, share docs with granular ACLs, and restore previous versions.
- [x] TipTap editor supports all required rich-text blocks, keyboard shortcuts, and reliable autosave.
- [x] Read-only mode is enforced in UI and API for `VIEWER` / `COMMENTER` roles.
- [x] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test` covering ACL resolver, optimistic locking, versioning) + Playwright E2E/regression tests (`apps/web`: `npm run test:e2e` covering TipTap editing, autosave, share dialog, version restore, and prior sprint regression) pass against Docker.
