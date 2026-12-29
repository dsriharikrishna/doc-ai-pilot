# AWS Production Deployment Blueprint

## 1. Network & Compute Topology
- **VPC:** 2 Public Subnets (ALB, NAT Gateway) + 2 Private Subnets (ECS Fargate, RDS, ElastiCache).
- **Application Load Balancer (ALB):**
  - HTTPS listener (`443`) with ACM TLS certificate (`HTTP:80` → `HTTPS:443` redirect).
  - Path routing: `/api/*`, `/health/*`, `/socket.io/*` → `api` Target Group (`4000`); `/*` → `web` Target Group (`3000`).
  - **WebSocket Support:** Enable Target Group stickiness (duration-based cookie) and idle timeout `>= 120s` for Socket.IO `/collab` & `/notifications`.
- **ECS Fargate Services:**
  - `api`: 2+ tasks (`512 CPU`, `1024 MiB`), health check `GET /health/ready`.
  - `web`: 2+ tasks (`256 CPU`, `512 MiB`), Next.js standalone server.

## 2. Data & Storage
- **Amazon RDS PostgreSQL 16:** Private subnet, Multi-AZ for HA, automated daily snapshots (7-day retention), encryption at rest (KMS).
- **Amazon ElastiCache Redis 7:** Private subnet, used for Yjs Pub/Sub, BullMQ queues, caching, and rate limiting.
- **Amazon S3:** Private bucket (`BlockPublicAcls: true`) with CORS allowing `PUT`/`GET` from the production web origin for presigned URLs.

## 3. Secrets & Observability
- **AWS Secrets Manager:** Inject `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` into ECS task definitions.
- **CloudWatch Alarms:**
  - ALB `HTTPCode_Target_5XX_Count > 10` over 5 minutes.
  - RDS `CPUUtilization > 80%` or `FreeStorageSpace < 5 GB`.
  - ECS task `MemoryUtilization > 85%`.
