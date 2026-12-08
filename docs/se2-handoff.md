# SE2 handoff: building the CardClash frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://cardclash-api-manrique.onrender.com/api/v1 (via `render.yaml` Blueprint) |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/api/v1/docs/`, spec at `/api/v1/openapi.json` (`src/docs/openapi.yaml`) |
| CORS | Configure comma-separated frontend origins in `CORS_ORIGINS` (for example `http://localhost:5173,https://your-se2-app.onrender.com`). Wildcard `*` is disallowed because credentials/tokens are used. |
| Login | Store the `token` returned by `POST /auth/login` in app state/session storage and send `Authorization: Bearer <token>` on every authenticated fetch. On `401 AUTH_REQUIRED` or `INVALID_TOKEN`, clear the stale token and redirect back to the sign-in screen. |
| First request | On Render's free plan, the web service spins down after 15 minutes idle and may take ~50–60 s to cold-start on the first request; show a waking spinner or pre-ping `GET /api/v1/health` when opening the app. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Sign in / Register | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Host Question Bank & Editor | `GET /question-sets` (`?page`, `?limit`, `?sort`, `?order`, `?q`), `POST /question-sets`, `GET /question-sets/{id}?include=questions`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}`, `PUT /question-sets/{id}/cover`, `POST/PATCH/DELETE /question-sets/{id}/questions` |
| Admin Accounts Panel | `GET /users`, `PATCH /users/{id}/role` |
| Host Lobby & Match Control | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `PATCH /sessions/{code}` (`RUNNING`, `current_position`, `CLOSED`) |
| Player Join & Live Question Arena | `GET /sessions/{code}`, `POST /sessions/{code}/players`, `GET /sessions/{code}/question`, `POST /sessions/{code}/answers` |
| Podium & Results | `GET /sessions/{code}/leaderboard?limit=10`, Hub `GET /results` (server-to-server via `X-Hub-Key`) |

## Known limits and the SE2 backlog

1. **Polling vs WebSockets**: SE1 exposes HTTP polling endpoints (`GET /sessions/{code}`, `GET /sessions/{code}/players`, `GET /sessions/{code}/question`, `GET /sessions/{code}/leaderboard`). SE2 should add Socket.IO / SSE push events or tuned polling intervals (`1–2 s`) so lobbies and question advances feel instantaneous.
2. **Ephemeral upload storage on Render free plan**: Uploaded covers under `/uploads/covers/` vanish if the free container restarts; SE2 should persist media to S3/Cloudinary/R2 or Render Persistent Disk when upgrading tiers.
3. **Full card-battle deck/aid/revival mechanics**: SE1 schema migrations and models already provision `decks`, `cards`, `power_cards`, `aid_requests`, `revivals`, and `comeback_challenges` (and `POST /sessions` supports `mode: "TEAM"`), while SE1 gameplay routes focus on timed questions, scoring, and completion results; SE2 can layer card drawing, HP damage, and revival challenge flows onto those existing tables cleanly.
4. **30-day Render free PostgreSQL expiry**: Re-provision or upgrade PostgreSQL on Render prior to the 30-day deadline to retain production accounts and custom question banks.
5. **Password reset & refresh tokens**: Currently logins issue short-lived HS256 JWTs (`JWT_EXPIRES_IN=1h`); SE2 can add self-service password reset or refresh token rotation if longer classroom sessions require it.
