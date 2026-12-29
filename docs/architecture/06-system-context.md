# 06. System Context & UI Information Architecture

---

## 1. System Context Diagram

```mermaid
flowchart TB
    Users["Enterprise Users (Browser)"]
    OAuth["OAuth2 Providers (Google / GitHub)"]
    Email["SMTP / Email Provider"]

    subgraph Platform["doc-ai-pilot Platform"]
        Web["Next.js App Router (Frontend)"]
        API["NestJS Modular Monolith (REST + WebSockets + Workers)"]
        DB["PostgreSQL (Primary DB + FTS + pgvector)"]
        Redis["Redis (Cache, Pub/Sub, BullMQ, Rate Limits)"]
        S3["S3 / MinIO (Object Storage)"]
        AI["Optional FastAPI AI Service (Disabled by Default)"]
    end

    Users -->|"HTTPS + WSS"| Web
    Users -->|"Direct Presigned PUT/GET"| S3
    Web -->|"REST + WebSockets"| API
    API -->|"SQL / Prisma"| DB
    API -->|"Pub/Sub, Cache, Queues"| Redis
    API -->|"Presigned URLs"| S3
    API -->|"OAuth2"| OAuth
    API -->|"Async Emails"| Email
    API -.->|"Optional Internal HTTP"| AI
    AI -.->|"Vector Search"| DB
```

---

## 2. UI Information Architecture (IA) & Navigation

### Primary App Shell Layout
- **Left Sidebar (`260px` collapsible, `Sheet` on mobile):**
  - Top: **Org Switcher** (`Org Avatar + Name + Role`)
  - Action: **Quick Search (`Cmd+K`)** button
  - Primary Nav: `Home / Recent`, `Shared with Me`, `Favorites`, `Trash`
  - Tree: **Folders & Documents** (expandable hierarchy, `+ New` actions)
  - Bottom: **Org Settings & Admin** (role-gated)
- **Top Header Bar (`52px` sticky):**
  - Left: Breadcrumbs (`Org / Folder / Document`) + Save/Sync Status Pill
  - Right: **Presence Avatars**, **Share** button, **Comments** drawer toggle, **Version History** toggle, **Notifications Bell**, **User Menu**
- **Main Canvas:** Centered rich-text reading/editing surface (`max-width: 780px` for prose, expandable for wide tables).
- **Right Contextual Drawer (`360px` toggleable):** Hosts Comments, Version History, File Attachments, or Optional AI Assistant.

### Core User Flows

```mermaid
flowchart LR
    Auth["Login / Register / OAuth2"] --> OrgSel["Org Switcher / Create Org"]
    OrgSel --> Home["Workspace Home (Recent & Templates)"]
    Home --> Editor["Document Editor (TipTap + Yjs)"]
    Editor --> Share["Share Dialog (User / Dept ACLs)"]
    Editor --> Drawer["Right Drawer (Comments / Versions / Files)"]
    Home --> Search["Cmd+K Global Search"]
    Home --> Admin["Admin Dashboard (Members, Audit, Analytics)"]
```
