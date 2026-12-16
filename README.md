# Bogcha — Kindergarten Management System

Full-stack web application for the **UDE5007CM Web Development** capstone coursework.
A kindergarten-management platform: role-based staff/admin portal, a parent view,
and a public landing page.

> AI assistance was used for implementation, debugging, tests and documentation. Review and understand all submitted work and acknowledge assistance in the report.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend (admin + parent) | React + Vite, Tailwind CSS + shadcn/ui |
| Public landing page | React/Vite static build |
| Backend | Node.js + Express, RESTful API |
| Database | PostgreSQL (`pg`, parameterised queries) |
| Auth | JWT access tokens + hashed refresh tokens, bcrypt password hashing |
| Hosting | Render and managed PostgreSQL |

## Repository layout

```
db/        SQL schema and seed scripts
docs/      ER diagram, API docs, install & user guides, technical report
server/    Node.js + Express API
web/        React admin + parent frontend
landing/   Public marketing landing page
```

## Documentation`n`nSee docs/api-guide.md, docs/install-guide.md, docs/user-guide.md and docs/er-diagram.md.`n`n## Local setup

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

