# University Portal

Full-stack university management portal built with **Node.js / Express 5 / PostgreSQL** and **React 19 / Vite / Tailwind CSS**.

## Project Structure

```text
university-portal/
├── backend/
│   ├── config/db.js          # PostgreSQL connection pool
│   ├── controllers/          # Auth, academic, courses, payments, scores, results, SIWES
│   ├── db/
│   │   ├── schema.sql        # Full PostgreSQL schema
│   │   ├── init.js           # Node runner for schema.sql
│   │   └── seed.js           # Idempotent demo data seeder
│   ├── middleware/           # JWT auth, RBAC, ownership resolver
│   └── routes/               # Express route modules
└── frontend/
    └── src/
        ├── api.js            # apiFetch wrapper, role/path helpers, academic settings loader
        ├── components/       # Shared Navbar
        ├── pages/            # Student, Staff, HOD, and Admin views
        └── ProtectedRoute.jsx
```

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your PostgreSQL credentials and a strong JWT_SECRET
npm run db:init   # Creates all tables and indexes
npm run db:seed   # Inserts demo faculties, courses, fees, and accounts
npm run dev       # Starts API on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev       # Starts Vite on http://localhost:5173
```

## Demo Accounts (after `npm run db:seed`)

All seeded accounts use password: **`Password123!`**

| Role     | Login Page     | ID               |
| -------- | -------------- | ---------------- |
| Student  | `/login`       | `CSC/2023/001`   |
| Lecturer | `/staff/login` | `STAFF/2022/042` |
| HOD      | `/staff/login` | `STAFF/2020/001` |
| Admin    | `/admin/login` | `ADMIN/2026/001` |

## API Overview

| Prefix          | Purpose                                                                 |
| --------------- | ----------------------------------------------------------------------- |
| `/api/auth`     | Login (student/staff/admin), change password, admin student management  |
| `/api/academic` | Active session/semester (`GET`/`PUT /current`), faculties, departments, programs, matric generation |
| `/api/courses`  | Available courses, registration add/remove/submit                       |
| `/api/payments` | Fee breakdown, payment status, RRR generation, payment confirmation     |
| `/api/scores`   | Course class list, save scores (server-graded), submit to HOD, approve  |
| `/api/results`  | Student results, sessions, CGPA & honours classification                |
| `/api/siwes`    | SIWES placement details and weekly logbook entries                      |

## Environment Variables

**Backend (`backend/.env`):**
- `PORT` — API port (default `5000`)
- `NODE_ENV` — `development` or `production` (student payment self-confirmation is disabled in production)
- `JWT_SECRET` — secret used to sign/verify JWTs
- `ALLOWED_ORIGINS` — comma-separated list of permitted CORS origins (e.g. `http://localhost:5173`)
- `DATABASE_PUBLIC_URL` *or* `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`

**Frontend (`frontend/.env`):**
- `VITE_API_URL` — backend base URL (e.g. `http://localhost:5000`)
