# Housekeeping Management System (HMS)

One repository, three parts:

| Folder | What |
|---|---|
| `backend/` | Node.js 22 + Express 5 + Socket.IO API (TypeScript, strict) |
| `frontend/` | React + Vite client with role-based views (housekeeper, supervisor, reception) |
| `db/` | MySQL migrations (`db/migrations/*.sql`) |

## Configuration

The database is reached through one environment link. Copy `.env.example` to `.env` and fill it in:

```
DATABASE_URL=mysql://user:password@host:3306/hms
JWT_SECRET=<32+ random characters>
SEED_PASSWORD=<demo staff password, non-production only>
PORT=3000
```

The server refuses to start if a required variable is missing or `DATABASE_URL` is not a `mysql://` link.

## Run locally

```bash
pnpm install
docker compose up -d db          # optional local MySQL (set MYSQL_PASSWORD / MYSQL_ROOT_PASSWORD)
set -a; source .env; set +a
pnpm db:migrate                  # applies db/migrations in order
pnpm db:seed                     # demo staff (e.g. anita.patel, priya.nair, arjun.desai) + 90 rooms
pnpm dev                         # API on :3000, web on :5173 (Vite proxies /api and /socket.io)
pnpm test                        # backend tests (in-memory adapters, no DB needed)
```

In production run `pnpm build` and start the backend; it serves `frontend/dist` itself, so the browser,
API and WebSocket share one origin and the HttpOnly session cookie needs no CORS.

## Security notes

- Auth: bcrypt passwords, HS256 JWT (12 h) in an `HttpOnly; SameSite=Strict` cookie (`Secure` in production). No tokens in browser storage.
- Server enforces every role and ownership rule; the UI only hides what a role cannot use.
- Audit logs older than 90 days are purged daily by the server.
- Not yet implemented: login rate limiting, security headers (helmet), CSRF tokens, server-side token revocation on logout (logout currently clears the cookie only), fault photos, turnaround timing, CSV export.
