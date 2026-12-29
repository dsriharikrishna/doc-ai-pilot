# 14. Security, Deployment & Failure/Recovery Architecture

---

## 1. Security Architecture (OWASP & Multi-Tenancy)
- **Tenant Isolation:** Every database query on tenant-scoped tables filters by `organization_id` derived from the verified `TenantGuard` context—never from unverified request bodies.
- **Authentication:** Short-lived JWT (15m) in memory/header + httpOnly, `Secure`, `SameSite=Lax` refresh token cookie with family-based reuse detection.
- **XSS Prevention:** TipTap content is stored as structured `JSONB` (ProseMirror schema); any HTML rendering or `ts_headline` snippets are strictly sanitized.
- **File Security:** Presigned URLs expire in 60–300 seconds; MIME types and max file sizes are validated server-side; S3 bucket blocks all public access.

---

## 2. AWS Production Deployment Architecture

```mermaid
flowchart TB
    Users["Users (HTTPS / WSS)"] --> CF["CloudFront / Route53"]
    CF --> ALB["Application Load Balancer (TLS Termination)"]
    ALB --> Web["ECS Fargate: Next.js Web"]
    ALB --> API["ECS Fargate: NestJS API + WS"]
    API --> RDS["Amazon RDS PostgreSQL (Private Subnet)"]
    API --> Redis["Amazon ElastiCache Redis (Private Subnet)"]
    API --> S3["Amazon S3 (Private Bucket)"]
    API --> Secrets["AWS Secrets Manager"]
```

---

## 3. Failure & Recovery Design
- **Targets:** `RTO < 30 minutes` · `RPO < 5 minutes`.
- **Database Recovery:** RDS automated daily snapshots + continuous WAL archiving (Point-In-Time Recovery).
- **Queue Resilience:** BullMQ jobs use exponential backoff (3–5 retries), idempotency keys, and move poison messages to a Dead-Letter Queue (DLQ) for inspection.
- **Graceful Degradation:**
  - If **AI Service** is down or disabled → Core workspace operates 100% normally.
  - If **Redis** experiences transient blip → API falls back to PostgreSQL for permissions; WS clients buffer edits locally and reconnect.
