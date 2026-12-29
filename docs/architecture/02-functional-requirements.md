# 02. Functional Requirements

Requirements are grouped by the 10 core application modules.

---

## Module 1: Organization Management (`FR-ORG`)
- **FR-ORG-01:** Users can create a new multi-tenant organization with a unique slug and name.
- **FR-ORG-02:** Org Admins can create, rename, and delete departments/teams and assign members to them.
- **FR-ORG-03:** Org Admins can invite users via email with a pre-assigned role and expiring invitation token.
- **FR-ORG-04:** Org Admins can update member roles, deactivate/remove members, and configure organization settings.

## Module 2: Authentication & Authorization (`FR-AUTH`)
- **FR-AUTH-01:** Users can register and log in with email/password (Argon2/bcrypt hashed) or OAuth2 (Google/GitHub).
- **FR-AUTH-02:** System issues short-lived JWT access tokens (15m) and rotating httpOnly refresh tokens with reuse detection.
- **FR-AUTH-03:** Users can view active sessions and revoke individual or all other sessions.
- **FR-AUTH-04:** Every API and WebSocket request enforces tenant membership and RBAC/ACL permissions.

## Module 3: Document Management (`FR-DOC`)
- **FR-DOC-01:** Users can create, rename, move, duplicate, soft-delete (Trash), restore, and permanently delete documents and nested folders.
- **FR-DOC-02:** Users can create documents from organization or starter templates.
- **FR-DOC-03:** Documents store metadata (title, icon, tags, folder, author, timestamps, version counter).
- **FR-DOC-04:** Document Owners/Editors can share documents with specific users or departments at `VIEWER`, `COMMENTER`, or `EDITOR` levels.
- **FR-DOC-05:** System records document version snapshots and allows authorized editors to preview and restore prior versions.
- **FR-DOC-06:** System records document activity history (created, edited, shared, renamed, restored).

## Module 4: Rich Text Document Editor (`FR-EDIT`)
- **FR-EDIT-01:** Editor supports headings (`H1`–`H3`), paragraphs, bold, italic, underline, bullet/ordered/task lists, tables, links, images, and syntax-highlighted code blocks.
- **FR-EDIT-02:** Editor provides a formatting toolbar, slash command menu (`/`), undo/redo, and debounced autosave with clear save status.

## Module 5: Real-Time Collaboration (`FR-COLLAB`)
- **FR-COLLAB-01:** Multiple authorized users can edit the same document concurrently over WebSockets using Yjs CRDTs.
- **FR-COLLAB-02:** Collaborators see live presence avatars and colored remote cursors with user names.
- **FR-COLLAB-03:** Offline or disconnected edits buffer locally and merge deterministically upon reconnection.
- **FR-COLLAB-04:** Collaborative state persists incrementally and compacts periodically into PostgreSQL snapshots.

## Module 6: Comments & Discussions (`FR-COMM`)
- **FR-COMM-01:** Authorized users (`COMMENTER`+) can create comments and threaded replies on a document.
- **FR-COMM-02:** Users can `@mention` organization members in comments with autocomplete.
- **FR-COMM-03:** Commenters/Editors can resolve and reopen comment threads.

## Module 7: File Management (`FR-FILE`)
- **FR-FILE-01:** Users can upload PDFs, images, and attachments directly to S3-compatible storage via presigned `PUT` URLs.
- **FR-FILE-02:** System stores file metadata in PostgreSQL and enforces document/org permissions before issuing presigned `GET` preview/download URLs.
- **FR-FILE-03:** Background workers process uploaded files (e.g., thumbnails/metadata extraction).

## Module 8: Search & Discovery (`FR-SRCH`)
- **FR-SRCH-01:** Users can run full-text search across document titles, tags, and body content within their organization.
- **FR-SRCH-02:** Search results strictly respect document permissions—unauthorized documents never appear.
- **FR-SRCH-03:** Search supports filtering (folder, author, date), sorting (relevance, updated, created), and cursor pagination.

## Module 9: Notifications (`FR-NOTIF`)
- **FR-NOTIF-01:** System generates in-app and email notifications for `@mentions`, document shares, and org invitations.
- **FR-NOTIF-02:** Notifications are processed asynchronously via background job queues with retries and Dead-Letter Queues.
- **FR-NOTIF-03:** Users can view unread counts, mark individual/all notifications as read, and jump to the target resource.

## Module 10: Administration & Analytics (`FR-ADMIN`)
- **FR-ADMIN-01:** Org Admins can view an organization dashboard with active users, document counts, and storage usage.
- **FR-ADMIN-02:** System records immutable audit logs for security-sensitive actions (logins, role changes, shares, deletions).
- **FR-ADMIN-03:** Org Admins can filter and inspect audit logs and access reports.
