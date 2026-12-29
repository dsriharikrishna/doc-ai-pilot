# 15. UI Design System, Component Inventory & Wireframes

---

## 1. Design Tokens & Typography
- **Aesthetic:** Clean, high-density enterprise workspace (inspired by Linear, Notion, Google Docs).
- **Typography:** `Inter` (UI & prose), `JetBrains Mono` (code blocks, IDs, audit JSON). Prose max-width `780px`, line-height `1.65`.
- **CSS Variables (`shadcn/ui` Light & Dark):**
  - `--background`, `--foreground`, `--card`, `--muted`, `--border` (neutral zinc/slate scale).
  - `--primary` (crisp indigo/blue accent for primary CTAs & active states), `--destructive` (red for delete/revoke).

---

## 2. `shadcn/ui` Component Inventory

| Category | Components | Primary Usage |
| :--- | :--- | :--- |
| **Navigation** | `Sidebar`, `Breadcrumb`, `Command` | Left folder tree, top doc path, `Cmd+K` global search |
| **Data Display** | `DataTable`, `Badge`, `Avatar`, `AvatarGroup` | Members, Audit logs, Role tags, Live presence cursors |
| **Overlays** | `Dialog`, `Sheet`, `DropdownMenu`, `Popover`, `Tooltip` | Share modal, Comments/Versions drawers, Menus |
| **Feedback** | `Skeleton`, `Sonner` (Toast), `Progress` | Loading states, Autosave/Error toasts, S3 upload progress |

---

## 3. Document Workspace Wireframe

```text
+-----------------------------------------------------------------------------+
| [Org Switcher v] | Org / Engineering / RFC-01   [Sync: Saved]  [Share] [?]  |
+------------------+----------------------------------------------------------+
| [Search Cmd+K  ] |  [B] [I] [U] [H1] [H2] [List] [Table] [Code] [Image]     |
|                  +-------------------------------------+--------------------+
| > Home           |                                     | Comments (3)   [x] |
| > Shared with Me |   # RFC-01: Real-Time Sync          | ------------------ |
| > Favorites      |                                     | @Alex: Should we   |
|                  |   ## 1. Overview                    | compact every 100  |
| FOLDERS          |   Multiple editors can collaborate  | updates?           |
| v Engineering    |   simultaneously using Yjs...       |   [Reply...]       |
|   - RFC-01   <-- |                                     |   [Resolve]        |
|   - Runbooks     |   [|Sarah] <- live remote cursor    |                    |
| > HR Policies    |                                     |                    |
|                  |                                     |                    |
| [Trash]          |                                     |                    |
| [Org Settings]   |                                     |                    |
+------------------+-------------------------------------+--------------------+
```

---

## 4. Mandatory UX Interaction Rules
1. **Optimistic Updates:** Document rename, favorite toggle, comment resolution, and notification read-state update immediately in TanStack Query cache with automatic rollback on API error.
2. **Editor Save Status:** Header displays `Saved`, `Syncing...`, or `Offline — edits buffered locally`.
3. **Role-Gated UI:** Read-only users (`VIEWER`/`COMMENTER`) see the TipTap editor in `editable: false` mode with the formatting toolbar hidden.
4. **Empty & Error States:** Every list/table provides a skeleton loader while fetching, an actionable empty state when zero items exist, and an inline retry button on failure.
