# Sprint 11: Production Docker, GitHub Actions CI/CD & AWS Deployment

**Weeks:** 21–22 · **Effort:** 28 hours (2 hrs/day)  
**Phases:** Phase 11 (Docker, CI/CD and AWS Deployment)  
**System Design Focus:** H. AWS Architecture, High Availability, Backup/Restore, SLO/SLA & Cost Optimization

---

## Sprint Goal
Containerize frontend and backend for production, automate CI/CD via GitHub Actions, and deploy the core platform to AWS with monitoring and verified backup/restore.

---

## Deliverables & Tasks

### 1. Containerization & CI/CD
- [ ] **Production Dockerfiles:** Multi-stage builds (`node:20-alpine`), non-root user, minimal image size, `next.config` standalone output.
- [ ] **GitHub Actions Workflows:**
  - `ci.yml`: Lint, typecheck, unit/integration tests, Playwright E2E, Docker build check on every PR.
  - `cd.yml`: Build & push images to Amazon ECR, run Prisma migrations safely, deploy to AWS ECS/EC2 on `main` merge.

### 2. AWS Architecture & Operations
- [ ] **Infrastructure Setup (Terraform or AWS Console/CLI documented):**
  - VPC (public/private subnets), ALB with HTTPS (ACM), ECS Fargate (or EC2) for `web` and `api`.
  - Amazon RDS PostgreSQL (private subnet, automated backups), Amazon ElastiCache Redis, Amazon S3 (bucket policy + CORS for presigned URLs).
  - AWS Secrets Manager / SSM Parameter Store for runtime secrets.
- [ ] **Monitoring & DR:** CloudWatch logs/alarms (5xx rate, CPU/memory, RDS connections) + execute and document a full DB backup & restore drill (`docs/runbooks/backup-restore.md`).

### 3. UI Instructions (`apps/web`)
- **Production Asset & Environment Readiness:**
  - Configure `next.config` `images.remotePatterns` for production S3/CloudFront domain.
  - Verify `NEXT_PUBLIC_*` build-time vs runtime environment handling cleanly.
  - Add a subtle, non-intrusive **Offline / Reconnecting Banner** at the top of the viewport if the browser loses network connectivity (`navigator.onLine`) or API health degrades.
  - Verify Lighthouse performance, SEO/meta tags for auth pages, and Core Web Vitals on production build (`next build && next start`).

---

## Definition of Done
- [ ] CI/CD pipeline builds, tests, and deploys automatically to AWS.
- [ ] Live HTTPS URL serves the workspace with working WebSockets (ALB sticky/WS upgrade), S3 uploads, and RDS persistence.
- [ ] Database backup & restore drill completed and timed against RPO/RTO targets.
- [ ] **Testing Gate:** CI pipeline runs Jest unit/regression (`apps/api`) + Playwright E2E/regression (`apps/web`) against Dockerized containers before every deployment.
