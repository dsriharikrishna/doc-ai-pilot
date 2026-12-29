# 03. Non-Functional Requirements & Capacity Estimation

---

## 1. Non-Functional Requirements (SLOs & Quality Attributes)

| Category | Requirement | Target / Metric |
| :--- | :--- | :--- |
| **Availability** | Core API & WebSocket workspace uptime | `99.9%` monthly uptime (~43m downtime/month max) |
| **Latency (REST)** | Standard CRUD & metadata APIs | `p95 < 200ms`, `p99 < 500ms` |
| **Latency (Real-Time)** | Yjs WebSocket update broadcast | `p95 < 100ms` within region |
| **Latency (Search)** | Permission-aware full-text search | `p95 < 100ms` on 10k docs/org |
| **Durability** | Zero silent data loss for saved docs & files | PostgreSQL WAL + S3 11-9s durability; RPO `< 5 min`, RTO `< 30 min` |
| **Multi-Tenancy** | Strict tenant isolation | Every query scoped by `organization_id`; zero cross-tenant leakage |
| **Security** | Transport, storage & OWASP | TLS 1.2+, Argon2/bcrypt passwords, httpOnly cookies, XSS sanitization |
| **Scalability** | Horizontal stateless scaling | Stateless NestJS API + Redis Pub/Sub for multi-instance WebSockets |
| **Observability** | Logs, metrics & traces | Structured JSON logs with `requestId` + OpenTelemetry tracing |

---

## 2. Capacity Estimation (500-Employee Org Baseline → 10x Growth)

### Assumptions (Single 500-Employee Org, Scaled to 20 Orgs = 10,000 Users)
- **Daily Active Users (DAU):** ~60% of 10,000 = `6,000 DAU`.
- **Peak Concurrent Users:** ~15% of DAU = `900 concurrent users` (~300–500 active WebSocket connections).
- **Documents:** ~20 docs/user created over time = `200,000 documents`.
  - Average document JSON/text size: `25 KB` → `200,000 × 25 KB = 5 GB` active doc content.
  - Version snapshots (avg 10/doc): `50 GB` (compressed/compacted).
  - Yjs incremental updates (before compaction): ~`10 GB` rolling.
- **File Attachments:** Avg 5 MB/user/month = `50 GB/month` → `~600 GB/year` in S3.
- **Traffic / QPS:**
  - Avg REST requests: ~30 req/DAU/day = `180,000 req/day` (~2 req/sec avg, ~20–50 req/sec peak).
  - WebSocket edit frames: ~50 active editors × 2 updates/sec = `~100 WS frames/sec` peak.

### Architectural Takeaway
A **single well-indexed PostgreSQL instance** (with connection pooling) + **single Redis instance** + **2 stateless NestJS containers** easily handles the 10,000-user workload with substantial headroom. No sharding or microservices split is justified at this scale.
