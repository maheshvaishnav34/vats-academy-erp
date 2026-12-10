# 🎓 Vats Academy — Backend API

> **Admission Management Portal · Student CRM · Multi-Branch ERP**
> Node.js · Express · TypeScript · MySQL 8 · Prisma ORM

---

## 📋 Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Quick Start](#quick-start)
4. [Environment Variables](#environment-variables)
5. [Database Setup](#database-setup)
6. [Running the Server](#running-the-server)
7. [API Conventions](#api-conventions)
8. [Module Architecture](#module-architecture)
9. [Authentication & RBAC](#authentication--rbac)
10. [Branch Isolation](#branch-isolation)
11. [Available Scripts](#available-scripts)
12. [Development Stages](#development-stages)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js ≥ 18 |
| Framework | Express.js 4 |
| Language | TypeScript 5 (strict mode) |
| ORM | Prisma 5 |
| Database | MySQL 8 |
| Auth | JWT (access + refresh tokens) |
| Validation | Zod |
| Logging | Winston + Daily Rotate |
| Caching | Redis (ioredis) |
| Security | Helmet, CORS, Rate Limiter |

---

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma          # MySQL schema
│   ├── migrations/            # Prisma migrations
│   └── seed.ts                # DB seeder
│
├── src/
│   ├── config/
│   │   ├── env.ts             # Zod-validated env loader
│   │   ├── database.ts        # Prisma singleton
│   │   ├── redis.ts           # Redis client
│   │   └── app.config.ts      # App constants
│   │
│   ├── modules/               # 29 feature modules
│   │   ├── auth/
│   │   ├── users/
│   │   ├── roles/
│   │   ├── permissions/
│   │   ├── branches/
│   │   ├── students/
│   │   ├── admissions/
│   │   ├── leads/
│   │   ├── counselling/
│   │   ├── universities/
│   │   ├── colleges/
│   │   ├── courses/
│   │   ├── academic-sessions/
│   │   ├── intakes/
│   │   ├── fee-structures/
│   │   ├── scholarships/
│   │   ├── payments/
│   │   ├── receipts/
│   │   ├── refunds/
│   │   ├── documents/
│   │   ├── comparisons/
│   │   ├── recommendations/
│   │   ├── notifications/
│   │   ├── reports/
│   │   ├── dashboard/
│   │   ├── cms/
│   │   ├── blogs/
│   │   ├── faqs/
│   │   └── audit-logs/
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts       # JWT verification
│   │   ├── rbac.middleware.ts       # Role + permission check
│   │   ├── branch.middleware.ts     # Branch isolation
│   │   ├── error.middleware.ts      # Global error handler
│   │   ├── validate.middleware.ts   # Zod schema runner
│   │   ├── audit.middleware.ts      # Audit logger
│   │   └── rateLimiter.middleware.ts
│   │
│   ├── services/
│   │   ├── token.service.ts         # JWT sign/verify
│   │   ├── email.service.ts         # Nodemailer
│   │   ├── cache.service.ts         # Redis wrapper
│   │   └── upload.service.ts        # Multer
│   │
│   ├── utils/
│   │   ├── ApiResponse.ts           # Success response shape
│   │   ├── ApiError.ts              # Custom error class
│   │   ├── asyncHandler.ts          # Async route wrapper
│   │   ├── logger.ts                # Winston logger
│   │   ├── pagination.ts            # Pagination helpers
│   │   └── constants.ts             # Global constants
│   │
│   ├── routes/index.ts              # Master router
│   ├── types/
│   │   ├── express.d.ts             # Augmented Request
│   │   └── global.types.ts          # Shared interfaces
│   │
│   ├── app.ts                       # Express factory
│   └── server.ts                    # HTTP server entry
│
├── tests/
├── docs/
├── uploads/
├── .env.example
├── package.json
└── tsconfig.json
```

---

## Quick Start

### Prerequisites

- Node.js ≥ 18
- MySQL 8 running locally or remote
- Redis (optional — app starts without it)

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Setup environment

```bash
cp .env.example .env
# Open .env and fill in your values
```

> **Required:** `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`

### 3. Create the database

```sql
-- In MySQL client:
CREATE DATABASE vats_academy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Run Prisma migration

```bash
npm run prisma:generate
npm run prisma:migrate:dev
```

### 5. Seed initial data

```bash
npm run prisma:seed
```

This creates:
- 5 default roles (super_admin, branch_admin, counsellor, accountant, receptionist)
- 15 core permissions
- 1 head-office branch
- 1 super-admin user

> **Default login:** `admin@vatsacademy.com` / `Admin@123!` *(change immediately!)*

### 6. Start the server

```bash
npm run dev
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | MySQL connection string |
| `JWT_ACCESS_SECRET` | ✅ | Min 32 chars |
| `JWT_REFRESH_SECRET` | ✅ | Min 32 chars |
| `PORT` | ❌ | Default: `5000` |
| `REDIS_HOST` | ❌ | Default: `127.0.0.1` |
| `SMTP_USER` | ❌ | Email credentials |

See [`.env.example`](.env.example) for the full list.

---

## Database Setup

```bash
# Generate Prisma client after schema changes
npm run prisma:generate

# Create and run a new migration (development)
npm run prisma:migrate:dev

# Apply migrations in production
npm run prisma:migrate:deploy

# Open Prisma Studio (GUI)
npm run prisma:studio

# Re-run seed
npm run prisma:seed
```

---

## Running the Server

```bash
# Development (hot-reload)
npm run dev

# TypeScript type-check only
npm run typecheck

# Production build
npm run build
npm start
```

---

## API Conventions

### Base URL
```
http://localhost:5000/api/v1
```

### Health Check
```
GET /api/v1/health
```

### Success Response Shape
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Students fetched",
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "timestamp": "2026-11-19T05:30:00.000Z"
}
```

### Error Response Shape
```json
{
  "success": false,
  "statusCode": 422,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Invalid email" }
  ],
  "timestamp": "2026-11-19T05:30:00.000Z"
}
```

### Authentication Header
```
Authorization: Bearer <access_token>
```

### Branch Header (for super_admin cross-branch access)
```
X-Branch-Id: <branch_cuid>
```

---

## Module Architecture

Every module follows the same 7-file pattern:

```
module/
├── module.routes.ts      → Define endpoints
├── module.controller.ts  → Handle HTTP req/res
├── module.service.ts     → Business logic
├── module.repository.ts  → Prisma DB calls
├── module.validation.ts  → Zod schemas
├── module.types.ts       → TypeScript interfaces
└── index.ts              → Barrel export
```

**Responsibility boundaries:**
- Routes → Validation → Controller → Service → Repository → Prisma
- **Never** call Prisma directly from controllers or services
- **Never** write business logic in repositories

---

## Authentication & RBAC

### Flow
1. `POST /api/v1/auth/login` → returns `accessToken` + `refreshToken`
2. Send `Authorization: Bearer <accessToken>` on every protected request
3. Access token expires in 15 min; use `POST /api/v1/auth/refresh` with the refresh token

### Middleware
```typescript
// Protect a route
router.get('/students', authenticate, studentsController.getAll);

// Require a role
router.delete('/students/:id', authenticate, requireRole('super_admin'), controller.delete);

// Require a specific permission
router.post('/payments', authenticate, requirePermission('payments:create'), controller.create);
```

### Default Roles & Slugs
| Role | Slug |
|------|------|
| Super Admin | `super_admin` |
| Branch Admin | `branch_admin` |
| Counsellor | `counsellor` |
| Accountant | `accountant` |
| Receptionist | `receptionist` |

---

## Branch Isolation

All multi-branch data is isolated using the `resolveBranch` middleware:

- **super_admin** → can query any branch via `X-Branch-Id` header
- **All other users** → auto-locked to their assigned `branchId`
- Every repository **must** filter by `branchId` where applicable

```typescript
router.get('/', authenticate, resolveBranch, controller.getAll);
// req.branchId is now set and safe to use in repository
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot-reload |
| `npm run build` | Compile TypeScript → dist/ |
| `npm start` | Run compiled production server |
| `npm run typecheck` | TypeScript type-check (no emit) |
| `npm run prisma:generate` | Regenerate Prisma client |
| `npm run prisma:migrate:dev` | Create + apply migration (dev) |
| `npm run prisma:migrate:deploy` | Apply migrations (production) |
| `npm run prisma:studio` | Open Prisma GUI |
| `npm run prisma:seed` | Seed initial data |
| `npm test` | Run Jest tests |
| `npm run test:coverage` | Run tests with coverage |

---

## Development Stages

| Stage | Status | Description |
|-------|--------|-------------|
| ✅ **Stage 1** | Complete | Project scaffold, config, middleware, utils, module stubs |
| 🔜 **Stage 2** | Next | `auth` module — login, register, refresh, logout |
| 🔜 **Stage 3** | — | `users`, `roles`, `permissions` modules |
| 🔜 **Stage 4** | — | `branches`, `students` modules |
| 🔜 **Stage 5** | — | `leads`, `counselling`, `admissions` modules |
| 🔜 **Stage 6** | — | `universities`, `colleges`, `courses`, `academic-sessions`, `intakes` |
| 🔜 **Stage 7** | — | `fee-structures`, `scholarships`, `payments`, `receipts`, `refunds` |
| 🔜 **Stage 8** | — | `documents`, `notifications`, `reports`, `dashboard` |
| 🔜 **Stage 9** | — | `cms`, `blogs`, `faqs`, `comparisons`, `recommendations`, `audit-logs` |
| 🔜 **Stage 10** | — | Tests, API docs, production hardening |

---

*Built for Vats Academy Pvt. Ltd. — Confidential & Proprietary*
