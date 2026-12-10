# PeopleOS — AI & Developer Context Guide

This file gives any AI assistant or developer everything needed to understand **PeopleOS** and start working immediately from anywhere in the codebase.

---

## 1. Project Overview

**PeopleOS** is a multi-tenant, enterprise-grade **Human Resource Management System (HRMS) and Payroll** platform built as a TypeScript monorepo.

- **Architecture style:** Modular monolith (NestJS) + App Router frontend (Next.js) + shared TypeScript/Zod package.
- **No Firebase:** Firebase was completely removed. Do not reintroduce Firebase packages or patterns.
- **Git history:** Preserve `.git` commit history (do not re-init or rewrite history).

---

## 2. Technology Stack

| Layer | Technology | Location |
| --- | --- | --- |
| Monorepo | npm workspaces | `package.json` |
| Shared Types & Validation | TypeScript + Zod | `packages/shared` (`@peopleos/shared`) |
| Frontend | Next.js 15 (App Router), React 19, TypeScript | `apps/web` (`@peopleos/web`) |
| UI & Styling | Tailwind CSS v4, shadcn-style UI primitives, Lucide icons | `apps/web/src/components/ui` |
| State Management | TanStack Query (server state) + Zustand (client tenant state) | `apps/web/src/components/providers.tsx`, `apps/web/src/store/tenant-store.ts` |
| Charts | Recharts (installed, ready for dashboard modules) | `apps/web` |
| Backend | NestJS 10, Express, TypeScript, class-validator | `apps/api` (`@peopleos/api`) |
| Database & ORM | PostgreSQL (Neon / Docker) + Prisma 6 | `apps/api/prisma/schema.prisma` |
| Authentication | Better Auth (`emailAndPassword` + Prisma adapter) | `apps/api/src/auth/auth.config.ts` |
| Cache & Queues | Redis + BullMQ (optional until `REDIS_URL` is set) | `apps/api/src/queue/queue.module.ts` |
| Object Storage | Cloudflare R2 via `@aws-sdk/client-s3` | `apps/api/src/storage/storage.service.ts` |
| Deployment | Vercel (`apps/web`) + Docker / Google Cloud Run (`apps/api`) | `apps/api/Dockerfile`, `docker-compose.yml` |

---

## 3. Repository Structure

```text
PeopleOS/
├── AGENTS.md                       # This file (AI & onboarding guide)
├── README.md                       # Setup instructions
├── package.json                    # Root npm workspaces & scripts
├── tsconfig.base.json              # Shared TypeScript compiler settings
├── docker-compose.yml              # Optional local Postgres 16 + Redis 7
├── packages/
│   └── shared/
│       └── src/
│           ├── roles.ts            # 8-tier RBAC roles & role groups
│           └── schemas/            # Shared Zod schemas (auth, company, employee, attendance)
├── apps/
│   ├── api/                        # NestJS Backend (port 3001)
│   │   ├── Dockerfile
│   │   ├── .env.example
│   │   ├── prisma/schema.prisma    # Multi-tenant DB schema
│   │   └── src/
│   │       ├── main.ts             # Boots Express, Better Auth handler, CORS, ValidationPipe
│   │       ├── app.module.ts       # Root NestJS module
│   │       ├── prisma/             # Global PrismaService
│   │       ├── auth/               # Better Auth config, AuthGuard, RolesGuard, @Roles, @CurrentUser
│   │       ├── common/tenant.util.ts # requireOrganizationId() helper
│   │       ├── health/             # GET /api/health
│   │       ├── organizations/      # Organization, Branch, Department, Designation endpoints
│   │       ├── employees/          # Employee CRUD (tenant-scoped + audit logged)
│   │       ├── attendance/         # Check-in, check-out, manual attendance (tenant-scoped)
│   │       ├── storage/            # Cloudflare R2 presigned upload/download URLs
│   │       └── queue/              # BullMQ Redis configuration
│   └── web/                        # Next.js Frontend (port 3000)
│       ├── .env.example
│       └── src/
│           ├── app/
│           │   ├── layout.tsx      # Root layout with Providers + Navbar
│           │   ├── page.tsx        # Dashboard & tenant switcher
│           │   ├── (auth)/         # /login, /signup
│           │   └── (dashboard)/    # /organization, /employees, /attendance
│           ├── components/         # Navbar, Providers, shadcn-style UI primitives
│           ├── lib/
│           │   ├── api.ts          # REST client sending cookies + x-organization-id header
│           │   ├── auth-client.ts  # Better Auth React client
│           │   └── utils.ts        # cn() Tailwind helper
│           └── store/
│               └── tenant-store.ts # Zustand persisted activeOrganizationId
```

---

## 4. Critical Architecture Rules & Invariants

1. **Multi-Tenant Data Isolation:**
   - Every business record (`Branch`, `Department`, `Designation`, `Shift`, `Holiday`, `Employee`, `AttendanceRecord`, `AuditLog`) has an `organizationId` foreign key.
   - Frontend sends `x-organization-id` from `useTenantStore` via `apiRequest()` in `apps/web/src/lib/api.ts`.
   - Backend `AuthGuard` (`apps/api/src/auth/auth.guard.ts`) verifies the user's `OrganizationMember` record for that `organizationId`. Always call `requireOrganizationId(user)` in controllers before querying tenant data.
2. **8-Tier RBAC:**
   - Roles in `packages/shared/src/roles.ts` and `schema.prisma`:
     `SYSTEM_ADMIN`, `ORG_ADMIN`, `HR_MANAGER`, `HR_EXECUTIVE`, `FINANCE_MANAGER`, `PAYROLL_EXECUTIVE`, `MANAGER`, `EMPLOYEE`.
   - Protect routes with `@UseGuards(AuthGuard, RolesGuard)` and `@Roles(...)`.
3. **Better Auth Stream Order in NestJS (`apps/api/src/main.ts`):**
   - `NestFactory.create(AppModule, { bodyParser: false })` is intentional.
   - `expressApp.use('/api/auth', toNodeHandler(auth))` **must** run **before** `express.json()`, because Better Auth reads raw request streams.
4. **Auditability:**
   - Important mutations (creating orgs, creating/updating employees, manual attendance overrides) should write a record to `AuditLog` inside the same Prisma `$transaction`.
5. **Shared Validation:**
   - Put shared enums, types, and Zod schemas in `packages/shared/src/` and rebuild `@peopleos/shared` (`npm run build --workspace=@peopleos/shared`) when changing them.
6. **Offline-Safe Next.js Fonts:**
   - Do not use `next/font/google` unless required; `globals.css` uses a system/Inter font stack so `next build` succeeds even in offline/sandboxed environments.

---

## 5. Common Commands

Run all commands from the repository root (`d:\Developer\PeopleOS`):

```bash
# Install all workspace dependencies
npm install

# Build shared package (run after editing packages/shared)
npm run build --workspace=@peopleos/shared

# Prisma client & database migrations
npm run db:generate
npm run db:migrate

# Start backend (http://localhost:3001/api) and frontend (http://localhost:3000)
npm run dev:api
npm run dev:web

# Verification checks
npm run typecheck
npm run lint
npm run build
```

*(Note on Windows PowerShell: if `npm.ps1` is blocked by execution policy, use `npm.cmd` and `npx.cmd`.)*

---

## 6. Current Implementation Status & Roadmap

### Completed (Phase 1 Foundation)
- Monorepo setup (`@peopleos/shared`, `@peopleos/api`, `@peopleos/web`).
- Prisma schema for Better Auth, Multi-Tenant Organizations, Company Structure, Employees + Sensitive Profiles, Attendance, and Audit Logs.
- NestJS API for Health, Better Auth, Organizations/Branches/Departments/Designations, Employees, Attendance (Check-In, Check-Out, Manual Entry), R2 Storage service, and BullMQ module.
- Next.js UI for Auth (`/login`, `/signup`), Dashboard & Organization Switcher (`/`), Organization Setup (`/organization`), Employee Directory (`/employees`), and Attendance (`/attendance`).

### Upcoming Modules (Next Phases)
1. **Company & Employee Completion:** Shifts, Holidays, Employee Edit/Detail views, Sensitive Profile (Bank/PAN/Aadhaar), Document Uploads to Cloudflare R2.
2. **Attendance Enhancements:** Regularization requests, Manager approvals, Overtime calculation.
3. **Leave Management:** Leave policies, Leave types, Balances, Requests & Approvals.
4. **Payroll Engine:** Salary structures, Attendance/Leave integration, Payroll runs via BullMQ background jobs, Payslip PDF generation & R2 storage.
5. **Dashboards & Reports:** Recharts analytics, role-specific dashboards, CSV/PDF exports.
