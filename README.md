# PeopleOS — Enterprise HRMS & Payroll Platform

PeopleOS is a multi-tenant Human Resource Management System (HRMS) and Payroll platform structured as a TypeScript monorepo.

## Workspace Structure

```text
PeopleOS/
├── apps/
│   ├── web/            # Next.js 15 + Tailwind CSS + TanStack Query + Zustand (Vercel)
│   └── api/            # NestJS + Prisma + Better Auth + BullMQ + Redis + R2 (Cloud Run)
├── packages/
│   └── shared/         # Shared TypeScript types, RBAC roles, and Zod schemas
└── docker-compose.yml  # Optional local PostgreSQL + Redis
```

## Getting Started

1. Install dependencies from the repository root:
   ```bash
   npm install
   ```
2. Configure environment variables using `.env.example` in `apps/api` and `apps/web`.
3. Generate Prisma Client and run migrations:
   ```bash
   npm run db:generate
   npm run db:migrate
   ```
4. Run the backend and frontend in separate terminals:
   ```bash
   npm run dev:api
   npm run dev:web
   ```
