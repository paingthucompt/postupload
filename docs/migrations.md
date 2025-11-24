# Migration Strategy

1. Use Prisma migrations for schema changes.
2. Before deploy, run `pnpm prisma migrate diff` locally to verify drift.
3. Apply migrations in CI/CD before app/worker start.
4. Prefer additive migrations; avoid destructive drops in the same release.
5. Back up Postgres before major changes.
6. Keep `SECURITY_KEY` and `WEBHOOK_SECRET` consistent across deployments to decrypt tokens.
7. Scale workers horizontally by setting `WORKER_CONCURRENCY_*` and Render worker count; ensure limiter config in QueueService is tuned per platform.
8. Configure S3/R2 lifecycle rules to expire old media (e.g., 30-90 days) to control storage costs.
