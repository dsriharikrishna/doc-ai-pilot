# Sprint 03: Monorepo, Local Infra, NestJS Core & Next.js App Shell

**Weeks:** 5–6 · **Effort:** 28 hours (2 hrs/day) · **Status:** Completed  
**Phases:** Phase 4 (NestJS Architecture & Backend Development)  
**System Design Focus:** B. Modular Monolith · C. Connection Pooling & Migrations · H. Local Containerization

---

## Sprint Goal
Bootstrap a production-structured monorepo with Dockerized local dependencies (PostgreSQL, Redis, MinIO), a clean NestJS Modular Monolith core, and a responsive Next.js App Router shell.

---

## Deliverables & Tasks

### 1. Separate Applications & Local Infrastructure
- [x] Initialize separate application structure (`apps/web` for Next.js frontend and `apps/api` for NestJS backend, no shared runtime package, no root `node_modules`).
- [x] `docker-compose.yml`: PostgreSQL 16, Redis 7, SeaweedFS (S3-compatible storage) with persistent volumes and healthchecks.
- [x] `.env.example` files with strict startup validation (`zod`).

### 2. NestJS Core (`apps/api`)
- [x] Configure NestJS Modular Monolith root (`AppModule`) with `ConfigModule`, `PrismaModule`, `LoggerModule` (structured JSON logs with request correlation IDs).
- [x] Global `ValidationPipe`, `HttpExceptionFilter` (standardized error envelope), and `HealthModule` (`/health/live`, `/health/ready` checking Postgres + Redis).
- [x] Prisma schema initial setup + first migration + deterministic seed script.

### 3. UI Instructions (`apps/web`)
- **Setup & Tooling:**
  - Initialize Next.js App Router (TypeScript, Tailwind CSS) and install `shadcn/ui` base components (`Button`, `Input`, `Dialog`, `DropdownMenu`, `Sheet`, `Skeleton`, `Toast`/`Sonner`, `Tooltip`, `Separator`).
  - Configure `QueryClientProvider` (TanStack Query) with sensible defaults (`staleTime: 30_000`, `retry: 1`) and a global error toast handler.
  - Create Zustand `useUIStore` for sidebar open/collapsed state, active right drawer (`none | comments | history | files`), and theme (`light | dark | system`).
- **Routes to Implement:**
  - `/` — Marketing/Landing redirect or Workspace entry.
  - `/workspace` — Protected App Shell layout (`apps/web/src/app/(workspace)/layout.tsx`).
- **Layout & Visual Details:**
  - Build responsive **WorkspaceShell**: collapsible left sidebar (`260px` desktop, `Sheet` drawer on mobile `< 768px`), sticky `52px` top header bar, and scrollable main content area.
  - Include a **System Status** badge in dev mode showing API `/health/ready` connectivity.
  - Implement skeleton loaders for sidebar tree and main canvas.

---

## Definition of Done
- [x] `docker compose up -d` brings up Postgres, Redis, and S3-compatible storage cleanly.
- [x] `apps/api` starts, runs migrations, and `/health/ready` returns `200 OK`.
- [x] `apps/web` builds cleanly and renders the responsive WorkspaceShell with working sidebar toggle, theme switch, and API health check.
