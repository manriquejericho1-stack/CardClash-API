# Changelog

All notable changes, newest first.

## 1.0.0 (Weeks 15 to 16): API documentation, Render prep, and SE1 portfolio
- Mounted OpenAPI 3.0.3 (`GET /api/v1/openapi.json`) and interactive Swagger UI (`GET /api/v1/docs/`) documenting all 26 operations before auth middleware, and enabled `tests/api/docs.api.test.js` (44 passing Jest tests, 92.24% line coverage).
- Added `docs:dictionary` and `docs:api` scripts in `package.json`, generated [docs/data-dictionary.md](docs/data-dictionary.md) (all 20 PostgreSQL tables) and [docs/api-reference.md](docs/api-reference.md), completed [docs/technical-spec.md](docs/technical-spec.md), [docs/user-guide.md](docs/user-guide.md), and [docs/se2-handoff.md](docs/se2-handoff.md), and produced the six as-built architecture/UML/ERD diagrams under `docs/diagrams/`.

## 0.4.0 (Week 14): Server hardening and automated test suite
- Added `trust proxy`, `helmet` (cross-origin resource policy), strict `cors` allow-list via `CORS_ORIGINS`, `DATABASE_URL` + optional `DB_SSL=true` configuration, isolated `<DB_NAME>_test` resolution when `NODE_ENV=test`, `start:render`, and the Render Blueprint in `render.yaml`.
- Added Jest + Supertest unit (`jest.mock`) and HTTP integration suites reaching >90% line coverage across `src/`.

## 0.3.0 (Week 13): Question bank, uploads, and live gameplay
- Added pagination/sorting/search (`GET /question-sets`), eager `?include=questions`, transactional nested `/question-sets/:id/questions` CRUD, and 1 MB PNG/JPEG cover uploads served under `/uploads/covers/`.
- Added server-timed live gameplay (`PATCH /sessions/:code`, `GET /sessions/:code/question`, `POST /sessions/:code/answers`, `GET /sessions/:code/leaderboard`), atomic `increment()` scoring, transaction-based `game_results` finalization, SQLSTATE `23001` error mapping, and a 107-request Postman/Newman collection.

## 0.2.0 (Week 12): Authentication, bcrypt passwords, and RBAC
- Added `password_hash` on `users`, seeded demo hashes (`CardClash-2026!`), `POST /auth/register` (enforcing `PLAYER`), timing-safe `POST /auth/login` with HS256 JWT tokens, `GET /auth/me`, admin `/users` and role management, and removed `X-Demo-User`.

## 0.1.0 (Weeks 10 to 11): Hub Contract & initial sessions foundation
- Created all 20 PostgreSQL migrations, finished-game seeder `418263`, Hub Contract v1.3 endpoints (`/health`, `/game-info`, `/results` with `X-Hub-Key`), question sets CRUD, and session join/rejoin workflows.
