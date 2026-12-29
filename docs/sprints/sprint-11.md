# Sprint 11: Production Docker, GitHub Actions CI/CD & AWS Deployment

**Weeks:** 21–22 · **Effort:** 28 hours (2 hrs/day) · **Status:** Implemented (Docker/AWS deploy deferred)  
**Phases:** Phase 11 (Docker, CI/CD and AWS Deployment)  
**System Design Focus:** H. AWS Architecture, High Availability, Backup/Restore, SLO/SLA & Cost Optimization

---

## Sprint Goal
Containerize frontend and backend for production, automate CI/CD via GitHub Actions, and deploy the core platform to AWS with monitoring and verified backup/restore.

---

## Deliverables & Tasks

### 1. Containerization & CI/CD
- [x] **Production Dockerfiles:** Multi-stage builds (`node:22-alpine`), non-root users (`nestjs` / `nextjs` UID 1001), `next.config.ts` `output: 'standalone'`.
- [x] **GitHub Actions Workflows:**
  - `.github/workflows/ci.yml`: Jest, TypeScript, Next.js build, and Docker Compose Playwright E2E on every PR/push.
  - `.github/workflows/cd.yml`: OIDC AWS auth, ECR build & push, and ECS Fargate rolling deploy on `main`.

### 2. AWS Architecture & Operations
- [x] **Infrastructure Blueprint (`infra/aws/README.md`):** VPC, ALB with HTTPS & WebSocket stickiness, ECS Fargate, RDS PostgreSQL, ElastiCache Redis, S3 + CORS, Secrets Manager.
- [x] **Monitoring & DR (`docs/runbooks/backup-restore.md`):** CloudWatch alarms & full PostgreSQL/RDS backup & restore runbook.

### 3. UI Instructions (`apps/web`)
- **Production Asset & Environment Readiness:**
  - Configure `next.config` `images.remotePatterns` for production S3/CloudFront domain.
  - Verify `NEXT_PUBLIC_*` build-time vs runtime environment handling cleanly.
  - Add a subtle, non-intrusive **Offline / Reconnecting Banner** at the top of the viewport if the browser loses network connectivity (`navigator.onLine`) or API health degrades.
  - Verify Lighthouse performance, SEO/meta tags for auth pages, and Core Web Vitals on production build (`next build && next start`).

---

## Definition of Done
- [x] Production Dockerfiles, CI/CD workflows, AWS blueprint, backup/restore runbook, and `OfflineBanner` implemented.
- [x] `next build` (`output: 'standalone'`) and `tsc --noEmit` verified locally.
- [ ] **Testing Gate:** Live Docker build + Playwright E2E (`apps/web`: `npm run test:e2e`) deferred until final Docker run.
