# Bogcha — Kindergarten Management System

Full-stack web application for the **UDE5007CM Web Development** capstone coursework.
A kindergarten-management platform: role-based staff/admin portal, a parent view,
and a public landing page.

> Academic integrity: this is my own work. AI tools were used to assist with
> planning, design guidance, concept explanation, debugging and proofreading, as
> declared in the technical report's AI Acknowledgement section. All submitted
> code and documentation are my own, written and understood by me.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend (admin + parent) | React + Vite, Tailwind CSS + shadcn/ui |
| Public landing page | React/Vite static build |
| Backend | Node.js + Express, RESTful API |
| Database | PostgreSQL (`pg`, parameterised queries) |
| Auth | JWT access tokens + hashed refresh tokens, bcrypt password hashing |
| Hosting | Microsoft Azure (App Service + Azure Database for PostgreSQL) |

## Repository layout

```
db/        SQL schema and seed scripts
docs/      ER diagram, API docs, install & user guides, technical report
server/    Node.js + Express API
web/        React admin + parent frontend
landing/   Public marketing landing page
```

## Status — build milestones

- [x] M0 — Repo, PostgreSQL schema, ER diagram
- [ ] M1 — Express skeleton: config, middleware, security headers, CORS, DB pool
- [ ] M2 — Auth: register, login, JWT, password hashing, validation
- [ ] M3 — CRUD modules: kindergartens, groups, children, attendance, invoices, payments
- [ ] M4 — Frontend wired to API, responsive, design system
- [ ] M5 — Deploy to Azure (HTTPS, managed Postgres, secrets)
- [ ] M6 — Testing, technical report, install/user guides, demo video

## Local setup

See `docs/install-guide.md` (added in M6). In brief:

```bash
# 1. Database
createdb bogcha
psql bogcha -f db/schema.sql

# 2. Backend
cd server && npm install
cp ../.env.example .env   # then edit .env
npm run dev

# 3. Frontend
cd web && npm install && npm run dev
```
