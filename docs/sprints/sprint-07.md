# Sprint 07: Comments, Threaded Discussions & S3 File Management

**Weeks:** 13–14 · **Effort:** 28 hours (2 hrs/day) · **Status:** Completed  
**Phases:** Phase 6 (cont.) & Phase 8 (File Storage)  
**System Design Focus:** D. Presigned URLs & Direct Object Storage · E. Async File Processing

---

## Sprint Goal
Enable threaded document discussions with `@mentions` and build a secure, S3-compatible file upload, preview, and attachment pipeline.

---

## Deliverables & Tasks

### 1. Backend Modules (`apps/api` — `CommentsModule`, `FileModule`)
- [x] **Comments Module:** Create comment, reply to thread, edit/delete own comment, resolve/reopen thread, parse `@mentions` and emit `comment.created` domain events.
- [x] **File Module:**
  - Request upload: validate MIME type & size limit → generate S3 presigned `PUT` URL + create `PENDING` file record.
  - Confirm upload: verify object exists in S3 (`HeadObject`) → mark `READY` + emit `file.uploaded` event.
  - Secure access: generate short-lived presigned `GET` URLs only after checking document/org permissions.

### 2. UI Instructions (`apps/web`)
- **Comments Drawer (`CommentsSheet`):**
  - Right-hand slide-over drawer (`360px` width) toggled from the top header bar (with unread/open count badge).
  - Filter tabs: `Open` | `Resolved`.
  - `CommentThread` card: Author avatar, relative timestamp, comment body with highlighted `@mentions`, nested replies, `Reply` input, and `Resolve` / `Reopen` button.
  - **Mention Autocomplete:** Typing `@` in comment input opens a floating popover (`Command` list) of organization members.
- **File & Attachment UI:**
  - **In-Editor Image/File Dropzone:** Drag-and-drop or toolbar upload button in TipTap; shows inline upload progress bar (`0%–100%`) using XHR/fetch progress on the presigned `PUT`.
  - **Attachments Drawer/Tab:** Grid/List view of attached PDFs, images, and files with file size, uploader, and `Preview` / `Download` actions.
  - **File Preview Modal:** `Dialog` rendering inline image preview or embedded PDF viewer (`<iframe>` / object viewer) via presigned `GET` URL.

---

## Definition of Done
- [x] Users can create, reply to, `@mention` in, and resolve comment threads.
- [x] Files upload directly to S3 via presigned URLs without streaming through NestJS memory.
- [x] Unauthorized users cannot obtain presigned download URLs for private document files.
- [x] **Testing Gate:** Jest unit/regression tests (`apps/api`: `npm test` covering comments, `@mentions`, presigned URL ACLs) + Playwright E2E/regression tests (`apps/web`: `npm run test:e2e` covering comment threads, resolve, file upload/preview, and prior sprint regression) pass against Docker.
