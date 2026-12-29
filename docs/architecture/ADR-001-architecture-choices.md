# ADR-001: Foundational Architecture Choices

**Status:** Accepted (Sprint 01)

---

## Decision 1: Modular Monolith vs. Microservices (Backend)

- **Problem:** We need clear domain boundaries across 10+ enterprise modules without incurring distributed-systems operational overhead prematurely.
- **Alternatives Considered:**
  1. *Microservices from Day 1* (separate services for Auth, Docs, Search, Notifications).
  2. *Unstructured Monolith* (shared controllers/services with direct cross-table coupling).
  3. *Modular Monolith* (single NestJS deployment with strict module encapsulation).
- **Selected Solution:** **NestJS Modular Monolith** (with an independent Python FastAPI service *only* for optional AI).
- **Why & Trade-offs:** Eliminates network hops, distributed transactions, and multi-repo CI/CD complexity while keeping module boundaries clean enough to extract a module (e.g., Collaboration) later if scaling demands it.
- **Scaling Implication:** Scales horizontally via stateless containers behind an ALB + Redis Pub/Sub for WebSockets.

---

## Decision 2: PostgreSQL vs. MongoDB (Primary Database)

- **Problem:** We need strong multi-tenant relational integrity (orgs, RBAC, ACLs, audit logs) *and* flexible rich-text document storage + full-text search + future vector search.
- **Alternatives Considered:**
  1. *MongoDB* for documents + *PostgreSQL* for auth/RBAC (polyglot persistence).
  2. *PostgreSQL* as the single primary database using relational tables + `JSONB` + `tsvector` + `pgvector`.
- **Selected Solution:** **PostgreSQL** as the single primary database.
- **Why & Trade-offs:** Avoids dual-write consistency bugs between two databases; ACID transactions guarantee permission changes and document writes stay consistent. `JSONB` handles TipTap ASTs cleanly, and `tsvector`/GIN handles permission-aware search in one SQL query.
- **Scaling Implication:** Vertical scaling + read replicas + connection pooling (PgBouncer/RDS Proxy) cover 10x–50x growth before partitioning is needed.

---

## Decision 3: Yjs (CRDT) vs. Operational Transformation (OT)

- **Problem:** Multiple users must edit the same document concurrently and recover cleanly from brief offline periods.
- **Alternatives Considered:**
  1. *Operational Transformation (OT)* (central server transforms every operation index).
  2. *CRDT using Yjs* (commutative replicated data types with built-in TipTap bindings).
- **Selected Solution:** **Yjs CRDT** over NestJS WebSockets.
- **Why & Trade-offs:** OT requires complex central transformation matrices and struggles with offline merges. Yjs guarantees deterministic convergence regardless of message order or offline buffering, and integrates natively with TipTap (`@tiptap/extension-collaboration`). Trade-off: Yjs binary state grows with edit history, mitigated by periodic server-side snapshot compaction.
- **Scaling Implication:** Rooms are partitioned by `documentId` across NestJS instances using Redis Pub/Sub.
