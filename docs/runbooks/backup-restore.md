# Database Backup & Restore Runbook

**Targets:** `RPO < 5 minutes` · `RTO < 30 minutes`

---

## 1. Local / Docker Drill

### Create Backup (`pg_dump`)
```bash
docker compose exec -T postgres pg_dump -U postgres -Fc doc_ai_pilot > backup_$(date +%Y%m%d_%H%M%S).dump
```

### Restore to Clean Database (`pg_restore`)
```bash
docker compose exec -T postgres createdb -U postgres doc_ai_pilot_restore
docker compose exec -T postgres pg_restore -U postgres -d doc_ai_pilot_restore --clean --if-exists < backup_YYYYMMDD_HHMMSS.dump
```

### Verification Checklist
1. Confirm row counts match: `SELECT count(*) FROM organizations; SELECT count(*) FROM documents;`
2. Confirm `documents_search_vector_gin_idx` index is intact.
3. Point `api` `DATABASE_URL` to restored DB and verify `GET /health/ready` returns `200 OK`.

---

## 2. Production AWS RDS Point-In-Time Recovery (PITR)
```bash
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier doc-ai-pilot-prod \
  --target-db-instance-identifier doc-ai-pilot-prod-restored \
  --use-latest-restorable-time
```
1. Wait for restored RDS instance status `available`.
2. Update `DATABASE_URL` in AWS Secrets Manager.
3. Force new ECS deployment on `api` service (`aws ecs update-service --force-new-deployment`).
4. Verify `/health/ready` and smoke-test document read/write.
