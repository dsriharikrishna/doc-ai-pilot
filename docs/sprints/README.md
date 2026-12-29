# Sprint Plan & Execution Guide

**Project:** Enterprise Knowledge & Document Workspace (`doc-ai-pilot`)  
**Cadence:** 2-week sprints · **2 hours/day** (14 hours/week · **28 hours/sprint**)  
**Total Horizon:** 12 Sprints (24 Weeks · ~336 Hours)

## Sprint Index

| Sprint | Weeks | Focus | Phases | File |
| :--- | :--- | :--- | :--- | :--- |
| **Sprint 01** | 1–2 | Product Understanding, Requirements & High-Level Architecture | 1, 2 | [sprint-01.md](sprint-01.md) |
| **Sprint 02** | 3–4 | Detailed Design, Database Modeling, API Contracts & UI Wireframes | 2, 3 | [sprint-02.md](sprint-02.md) |
| **Sprint 03** | 5–6 | Monorepo, Docker Local Infra, NestJS Core & Next.js App Shell | 4 | [sprint-03.md](sprint-03.md) |
| **Sprint 04** | 7–8 | Authentication, Multi-Tenancy, Orgs & Enterprise RBAC | 5 | [sprint-04.md](sprint-04.md) |
| **Sprint 05** | 9–10 | Document Management, Versioning & TipTap Rich Text Editor | 6 | [sprint-05.md](sprint-05.md) |
| **Sprint 06** | 11–12 | Real-Time Collaboration (WebSockets, Yjs CRDT, Cursors & Presence) | 7 | [sprint-06.md](sprint-06.md) |
| **Sprint 07** | 13–14 | Comments, Threaded Discussions & S3 File Management | 6, 8 | [sprint-07.md](sprint-07.md) |
| **Sprint 08** | 15–16 | Background Jobs (BullMQ), Notifications, Audit Logs & Analytics | 8 | [sprint-08.md](sprint-08.md) |
| **Sprint 09** | 17–18 | PostgreSQL Full-Text Search, Redis Caching & Performance | 9 | [sprint-09.md](sprint-09.md) |
| **Sprint 10** | 19–20 | Automated Testing, OWASP Security Hardening & OpenTelemetry | 10 | [sprint-10.md](sprint-10.md) |
| **Sprint 11** | 21–22 | Production Docker, GitHub Actions CI/CD & AWS Deployment | 11 | [sprint-11.md](sprint-11.md) |
| **Sprint 12** | 23–24 | Optional Python FastAPI AI Service, `pgvector` RAG & Cost Controls | 12, 13 | [sprint-12.md](sprint-12.md) |

## Global UI & UX Standards (Applies to All Sprints)

- **Stack:** Next.js App Router, TypeScript, Tailwind CSS, `shadcn/ui`, TanStack Query, Zustand, React Hook Form + Zod, TipTap.
- **Design Aesthetic:** Clean, high-density enterprise workspace (inspired by Linear, Notion, and Google Docs). Neutral slate/zinc palette with a single crisp accent color, clear typographic hierarchy, and generous whitespace in the reading/editing canvas.
- **State Separation:**
  - **Server State:** TanStack Query (caching, background refetch, optimistic updates, pagination).
  - **Client / UI State:** Zustand (sidebar collapse, active modal/drawer, theme, collaboration presence UI state).
  - **Form State:** React Hook Form + Zod schemas shared or mirrored with backend DTOs.
- **Mandatory UX States:** Every view must handle **Loading** (skeletons, not generic full-page spinners), **Empty** (actionable CTA), **Error** (inline retry / toast), and **Unauthorized/403** states cleanly.
- **Accessibility:** Full keyboard navigation (`Tab`, `Esc`, `Cmd+K` command palette), ARIA labels on icon buttons, and visible focus rings.

## Global Testing & Verification Gate (Applies to Every Sprint)

Every implementation sprint (Sprints 03–12) is only complete when **all** of the following pass against the Dockerized stack (`docker compose up -d --build`):
1. **Backend Unit & Regression Tests (`apps/api`):** `npm test` (Jest) covering new module logic, guards, error paths, and regression suites.
2. **Frontend & API E2E + Regression Tests (`apps/web`):** `npm run test:e2e` (Playwright Chromium) covering new UI flows, permissions, and previously shipped features.
3. **TypeScript & Build Verification:** `npm run lint` (`tsc --noEmit`) and `npm run build` pass in both `apps/api` and `apps/web`.
