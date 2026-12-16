# Installation guide

Install Node.js 20 or newer and PostgreSQL. From the repository root create an empty PostgreSQL database. Set DATABASE_URL to its connection string, JWT_SECRET to a strong random value and IDENTITY_KEY to a base64-encoded 32-byte random key. Keep secrets outside Git. For local non-TLS PostgreSQL set PGSSLMODE=disable.

Run npm ci in server, then npm run migrate and npm run seed against the new development database only. In web run npm ci followed by npm run build. From the root run node server/src/server.js and open http://localhost:3000 (or the configured PORT). The server serves the built frontend. Check /api/health. For development run npm run dev in web alongside the backend.

On Render build the frontend and install server dependencies using render.yaml. Set DATABASE_URL and IDENTITY_KEY in the service environment, generate JWT_SECRET, use TLS for PostgreSQL and apply migrations to a fresh database before serving traffic. Never seed production with real personal data. The hosted demonstration uses a separate managed database.

For richer synthetic local history, set DATABASE_URL explicitly to a loopback PostgreSQL database, run the standard seed, then run npm run seed:history in server. The script is repeatable and refuses production or remote database URLs. It does not populate the hosted demo.
