# Automatic Posting Monorepo

This monorepo is structured with pnpm workspaces and contains:
- `apps/web`: Next.js 14 application using the App Router
- `apps/api`: NestJS application
- `apps/worker`: Node.js worker powered by BullMQ
- `packages/shared`: Shared TypeScript utilities and types

Docker Compose services for PostgreSQL and Redis are defined in `docker-compose.yml`.
