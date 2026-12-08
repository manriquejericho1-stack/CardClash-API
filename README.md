# CardClash API

[![CS 313 check](https://github.com/manriquejericho1-stack/CardClash-API/actions/workflows/check.yml/badge.svg)](https://github.com/manriquejericho1-stack/CardClash-API/actions/workflows/check.yml)

Backend API for **CardClash**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

Live API: https://cardclash-api-manrique.onrender.com/api/v1

- Developer: Jericho Manrique (manriquejericho1-stack), BSCS 3-2
- Group and game concept: Group 2 - CardClash
- Interactive API docs (Swagger UI): [Live Docs](https://cardclash-api-manrique.onrender.com/api/v1/docs/) · [Local Docs](http://localhost:3001/api/v1/docs/) (`GET /api/v1/openapi.json`)

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/manriquejericho1-stack/CardClash-API.git
cd CardClash-API
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | card_clash | Database name: game slug with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (64 hex chars) | Secret key used to sign and verify HS256 JWT tokens. |
| JWT_EXPIRES_IN | 1h | Lifetime of issued login tokens. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated allowed browser origins. |

## Endpoints (Hub Contract v1.3)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

## Week 12 Endpoints (Accounts, Passwords & Admin)

Protected endpoints require `Authorization: Bearer <token>` returned by `POST /auth/login`.

| Method | Path | Who may call it | Purpose | Success |
|---|---|---|---|---|
| POST | /auth/register | Public | Register a new `PLAYER` account (ignores client-sent roles) | 201 |
| POST | /auth/login | Public | Verify credentials and return a JWT bearer token | 200 |
| GET | /auth/me | Any signed-in user | Read the authenticated user's profile | 200 |
| GET | /users | `ADMIN` | List all user accounts without password hashes | 200 |
| PATCH | /users/{id}/role | `ADMIN` | Change another user's role (`PLAYER`, `HOST`, `ADMIN`) | 200 |

## Week 11 & Week 13 Endpoints (Question Bank & Uploads)

Send `Authorization: Bearer <token>` when calling protected endpoints.

| Method | Path | Who may call it | Purpose | Success |
|---|---|---|---|---|
| GET | /question-sets | `HOST`, `ADMIN` | List question sets with `?page=`, `?limit=`, `?sort=`, `?order=`, and `?q=` in `{ data, meta }` | 200 |
| POST | /question-sets | `HOST`, `ADMIN` | Create a question set owned by the caller | 201 |
| GET | /question-sets/{id} | `HOST` (owner or public), `ADMIN` | Read one question set (`?include=questions` eager-loads questions and choices) | 200 |
| PATCH | /question-sets/{id} | `HOST` (owner), `ADMIN` | Update fields on an unused question set (`409` if used in a game) | 200 |
| DELETE | /question-sets/{id} | `HOST` (owner), `ADMIN` | Delete an unused question set | 204 |
| PUT | /question-sets/{id}/cover | `HOST` (owner), `ADMIN` | Upload a PNG or JPEG cover image (`<= 1 MB`) served under `/uploads/covers/` | 200 |
| GET | /question-sets/{id}/questions | `HOST` (owner or public), `ADMIN` | List ordered questions and choices for a question set | 200 |
| POST | /question-sets/{id}/questions | `HOST` (owner), `ADMIN` | Create a question and choices inside a transaction (`409` if set used) | 201 |
| PATCH | /question-sets/{id}/questions/{questionId} | `HOST` (owner), `ADMIN` | Update a question and optionally replace choices inside a transaction | 200 |
| DELETE | /question-sets/{id}/questions/{questionId} | `HOST` (owner), `ADMIN` | Remove a question and re-number remaining positions inside a transaction | 204 |

## Week 11 & Week 13 Endpoints (Sessions, Players & Gameplay)

| Method | Path | Who may call it | Purpose | Success |
|---|---|---|---|---|
| POST | /sessions | `HOST`, `ADMIN` | Start a new session lobby with a server-generated 6-digit code | 201 |
| GET | /sessions/{code} | Anyone | Read session details by 6-digit join code | 200 |
| PATCH | /sessions/{code} | `HOST` (owner), `ADMIN` | Start (`RUNNING`), advance `current_position` (`409` on invalid step), or close (`CLOSED`) | 200 |
| POST | /sessions/{code}/players | Any signed-in user | Join a lobby (`201`) or rejoin existing seat (`200`) | 201 / 200 |
| GET | /sessions/{code}/players | Anyone | List player nicknames and scores for a session | 200 |
| GET | /sessions/{code}/question | Seated player, session `HOST`, `ADMIN` | Read the active question and choices (`is_correct` is never returned) | 200 |
| POST | /sessions/{code}/answers | Seated player | Submit `{ question_id, choice_id }` scored server-side (`409` on duplicate/non-current) | 201 |
| GET | /sessions/{code}/leaderboard | Anyone | List top players ordered by score with shared competition ranks (`?limit=10`) | 200 |

## Demo accounts

All seeded accounts share the demo password: `CardClash-2026!`

| School ID | Name | Role | Notes |
|---|---|---|---|
| `20990001` – `20990004` | Demo Player One – Four | `PLAYER` | Participated in seeded finished game `418263` |
| `20990005` | Demo Host | `HOST` | Owns seeded question set `1` and game `418263` |
| `20990006` | Demo Host Two | `HOST` | Second host for ownership checks (`403`) |
| `20990007` | Demo Admin | `ADMIN` | Admin account |
| `20990008` | Demo Player Five | `PLAYER` | Free player account |
| `20990009` | Demo Player Six | `PLAYER` | Second free player account |

## Scoring and completion rules

- **Time-weighted scoring**: Wrong or late submissions (`elapsedMs > time_limit_sec * 1000`) award `0` points. Otherwise `points = Math.round(base * (1 - elapsedMs / (2 * limitMs)))`, computed strictly on the server from `game_sessions.question_started_at`.
- **Completed player definition**: A player counts as `COMPLETED` only when they answer every question in the session's question set before the host closes the game, which records `final_status = 'COMPLETED'` in `game_results` (`LEFT_EARLY` / `INCOMPLETE` otherwise).

## What "completed" means in my game

A player is considered to have completed the game when they submit an answer for every question in the session before it closes, giving their `game_results` row `final_status = 'COMPLETED'`. Players who leave early or miss questions receive `INCOMPLETE` and are not marked completed in `/results`.

## Tables

1. `users` — Stores player and host accounts.
2. `question_sets` — Stores sets of questions used in games.
3. `power_cards` — Stores the available power cards and their effects.
4. `questions` — Stores questions belonging to question sets.
5. `game_sessions` — Stores game sessions, join codes, modes, and game status.
6. `seat` — Stores the seats assigned to users in a game session.
7. `players` — Stores players participating in a game session.
8. `participants` — Stores the game participants, their score, HP, and status.
9. `choices` — Stores the answer choices for questions.
10. `question_cards` — Stores question cards and their point values.
11. `decks` — Stores the card decks assigned to participants.
12. `participant_members` — Links players to their game participants.
13. `cards` — Stores cards belonging to participant decks.
14. `participant_power_cards` — Stores power cards acquired by participants.
15. `answers` — Stores player answers, correctness, points earned, and HP changes.
16. `aid_requests` — Stores requests for assistance between participants.
17. `revivals` — Stores revival attempts and their results.
18. `comeback_challenges` — Stores challenges created during revival/comeback situations.
19. `comeback_cards` — Stores the question cards used in comeback challenges.
20. `game_results` — Stores the final results of participants after a game ends.

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |
| npx newman run postman/cardclash-week13.postman_collection.json | Runs the full 107-request Week 13 API collection against the running server |

## How to run the tests

Automated tests use Jest and Supertest against a separate `<DB_NAME>_test` PostgreSQL database rebuilt automatically by [tests/setup/global-setup.js](tests/setup/global-setup.js) whenever `NODE_ENV=test` (your development database is never touched).

```powershell
npm test
npm run test:coverage
```

- **Unit tests (`tests/unit/`)**: Use `jest.mock(...)` on repositories so scoring boundaries (`pointsFor`), shared ranks (`rankLeaderboard`), auth/enumeration guards, question rules, and session step checks run in milliseconds without a database.
- **HTTP integration tests (`tests/api/`)**: Use `supertest` against the Express app and `<DB_NAME>_test`, asserting HTTP statuses and specific `error.code` payloads for auth, question bank, uploads, CORS, sessions, gameplay, and Hub `/results`.

## Deploying to Render

The repository includes [render.yaml](render.yaml), a Render Blueprint defining the `cardclash-api-manrique` Node web service and `cardclash-db-manrique` free PostgreSQL database (`card_clash`, Singapore region).

1. In Render, choose **New → Blueprint** and select this repository.
2. In the web service's **Environment** tab, configure the four `sync: false` secrets/settings (never committed to Git or `render.yaml`):
   - `HUB_API_KEY`: Shared secret sent by the Library Game Hub in `X-Hub-Key`.
   - `CORS_ORIGINS`: Comma-separated allowed browser origins (never `*`).
   - `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` (minimum `12` characters): Used on boot by [scripts/create-admin.js](scripts/create-admin.js) to provision the initial `ADMIN` account.
   - `DATABASE_URL` (from `cardclash-db-manrique`), `JWT_SECRET` (auto-generated), `NODE_ENV=production`, and `JWT_EXPIRES_IN=1h` are injected automatically by `render.yaml`.
3. Render builds with `npm ci` and starts via `npm run start:render`:
   `sequelize-cli db:migrate && node scripts/create-admin.js && node src/server.js`
   (Demo seeders are never run in production.)
4. Verify deployment health via `GET https://cardclash-api-manrique.onrender.com/api/v1/health` (`"database": "up"`) and explore routes in [Swagger UI](https://cardclash-api-manrique.onrender.com/api/v1/docs/).

> **Free-tier limits**: Render's free web service sleeps after ~15 minutes of inactivity (~50–60 s cold start on the next request), container uploads under `/uploads/covers/` are ephemeral across restarts, and the free PostgreSQL database expires 30 days after provisioning.

## SE1 Portfolio & Documentation

- Interactive Swagger UI: [Live](https://cardclash-api-manrique.onrender.com/api/v1/docs/) · [Local](http://localhost:3001/api/v1/docs/) (OpenAPI 3.0.3 JSON at `/api/v1/openapi.json`)
- [Technical specification](docs/technical-spec.md)
- [Data dictionary (all 20 tables)](docs/data-dictionary.md) (`npm run docs:dictionary`)
- [Generated API reference (26 operations)](docs/api-reference.md) (`npm run docs:api`)
- [User guide by role](docs/user-guide.md)
- [SE2 frontend handoff](docs/se2-handoff.md)
- [Architecture and UML diagrams](docs/diagrams/README.md)
- [Development journey](docs/development-journey.md) · [Changelog](CHANGELOG.md)
