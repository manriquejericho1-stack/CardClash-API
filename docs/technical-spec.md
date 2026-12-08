# Technical specification: CardClash API

Version 1.0.0, SE1 final build. Developer: Jericho Manrique (manriquejericho1-stack), BSCS 3-2. Group: Group 2 - CardClash.

## 1. Purpose and scope

CardClash is the backend API for Group 2's tournament-based multiplayer quiz game built for the SorSU Bulan Campus library under CS 313 Hub Contract v1.3. Accounts have three roles: **Players** register/sign in, join lobbies, read the live question, submit server-timed answers, and inspect leaderboards; **Hosts** build question banks, upload cover images, open sessions, advance questions sequentially, and close games; **Admins** manage account roles and can inspect or moderate all sets and sessions. The **Library Game Hub** polls `/api/v1/health`, `/api/v1/game-info`, and `/api/v1/results` using `X-Hub-Key`.

SE1 covers the entire REST backend, PostgreSQL schema migrations and seeders, JWT auth and RBAC guards, automated unit/HTTP/Postman tests, OpenAPI 3 documentation, and Render blueprint configuration. SE2 will add the browser frontend client (React/Vite on `CORS_ORIGINS`), real-time lobby updates, and extended card-battle UI flows.

## 2. Architecture

![Architecture](diagrams/architecture.png)

Every HTTP request enters [src/app.js](src/app.js) with `trust proxy = 1`, passes through `morgan` logging (skipped in `test`), `helmet` security headers (`crossOriginResourcePolicy: cross-origin`), `cors` origin allow-list filtering, `express.json()`, and static `/uploads` serving before reaching `/api/v1` in [src/routes/index.js](src/routes/index.js). Open Hub Contract (`/health`, `/game-info`, `/results`) and OpenAPI/Swagger endpoints mount before `currentUser`, which parses `Authorization: Bearer <token>` and populates `req.user`; downstream routes apply `requireUser(...)` before express-validator checks, controllers extract only `matchedData`, services enforce business rules and call repositories, repositories run Sequelize queries and transactions over PostgreSQL, and `notFound` / `errorHandler` normalize all errors into `{ "error": { "code", "message" } }`.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Map URLs to handlers and apply `requireUser`, validators, `validate`, and `uploadCover` in fixed order | Write business logic, SQL, or manual `res.json` error responses (except static docs router) |
| Validators | `src/validators` | Whitelist request params, query parameters, and body fields via `express-validator` | Touch Sequelize models, access `req.user`, or mutate database state |
| Controllers | `src/controllers` | Read sanitized `matchedData`, invoke one service function, serialize `toJson`, and set HTTP status | Enforce ownership/status rules, run DB queries, or leak `password_hash` / `is_correct` |
| Services | `src/services` | Enforce RBAC ownership, state machines, scoring formulas (`pointsFor`), ties, and app errors | Read Express `req`/`res` objects or build raw SQL queries |
| Repositories | `src/repositories` | Execute Sequelize queries, `Op.iLike` searches, eager `include`, atomic `increment`, and `sequelize.transaction` | Enforce HTTP status codes or decide business permissions |
| Models | `src/models` | Define Sequelize table mappings, column defaults, scopes (`withPassword`), and associations | Execute route handlers or skip migrations when altering schema |

## 3. Data

CardClash uses **20 PostgreSQL tables** across core accounts, question banks, match sessions, answers, card-battle entities, and finalized results; full column definitions and foreign-key cascades live in [docs/data-dictionary.md](data-dictionary.md).

![ERD](diagrams/erd.png)

PostgreSQL enforces core invariants directly at the storage layer, and [src/errors/db-errors.js](src/errors/db-errors.js) (catching `UniqueConstraintError`, `ForeignKeyConstraintError`, and SQLSTATEs `23001`, `23503`, `23505`) translates constraint violations through [src/errors/constraint-map.js](src/errors/constraint-map.js):

- `uq_users_school_id` (`UNIQUE(school_id)` on `users`) → `409 SCHOOL_ID_TAKEN`
- `uq_users_email` (`UNIQUE(email)` on `users`) → `409 EMAIL_TAKEN`
- `uq_game_sessions_join_code` (`UNIQUE(join_code)` on `game_sessions`) → `409 JOIN_CODE_TAKEN` (retried up to 5 times by `session.service.js`)
- `uq_seat_game_user` (`UNIQUE(game, user_id)` on `seat`) & `uq_players_session_user` (`UNIQUE(session_id, user_id)` on `players`) → `409 ALREADY_SEATED`
- `uq_players_session_nickname` (`UNIQUE(session_id, nickname)` on `players`) → `409 NICKNAME_TAKEN`
- `uq_answers_player_question` (`UNIQUE(player_id, question_id)` on `answers`) → `409 ALREADY_ANSWERED`
- `game_sessions_question_set_id_fkey` (`ON DELETE RESTRICT`, PostgreSQL SQLSTATE `23001`) → `409 QUESTION_SET_IN_USE`
- `CHECK` constraints `ck_users_role` (`PLAYER`, `HOST`, `ADMIN`), `ck_game_sessions_mode` (`SOLO`, `TEAM`), and `ck_game_sessions_status` (`LOBBY`, `RUNNING`, `CLOSED`)

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Hashed with `bcryptjs` (`cost = 10`, lengths `8`–`72`). `User` `defaultScope` excludes `password_hash`; only `userRepository.findForLogin` uses `withPassword`. |
| Login and tokens | Signed HS256 JWTs (`JWT_SECRET`, default `1h`). Unknown `school_id` still verifies against a dummy bcrypt hash and throws the exact same `401 INVALID_CREDENTIALS` error. |
| Roles | Three roles (`PLAYER`, `HOST`, `ADMIN`). Self-registration forces `PLAYER`; `requireUser(...)` runs before validation so unauthorized callers learn nothing about validation rules. |
| Input | Every endpoint uses `express-validator` + `matchedData`, `pageRules`, allow-listed `sortRules`, parameterized `Op.iLike`, and `multer` checks (`<= 1 MB`, PNG/JPEG only, UUID server filenames). |
| Your game's trust boundary | The server generates 6-digit `join_code`s, assigns `host_id` and question/choice positions, stamps `question_started_at`, checks `is_correct` (omitted from `GET /sessions/:code/question`), and computes `pointsFor` + increments `score` inside transactions. |
| Browsers (CORS) | `cors({ origin: (origin, done) => done(null, !origin || env.corsOrigins.includes(origin)) })` combined with `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` so listed origins work without wildcard `*` while `/uploads` remains embeddable. |
| The Hub | `/api/v1/results` is gated by `X-Hub-Key` timing-safe comparison against `HUB_API_KEY` (`401 HUB_KEY_REQUIRED` / `INVALID_HUB_KEY`). |

## 5. Quality

- **Automated Jest suites (`tests/unit/` and `tests/api/`)**: **44 passing tests across 11 suites**, achieving **92.24% line coverage** across `src/` (excluding `src/server.js`) against the isolated `<DB_NAME>_test` database built by [tests/setup/global-setup.js](tests/setup/global-setup.js). Unit suites use `jest.mock(...)` for millisecond edge verification (`pointsFor` at `0 ms`, half-way, limit, `1 ms` late, wrong answer; unseated guards; duplicate choices; login failure identity), and `supertest` suites exercise every module end to end.
- **Postman / Newman end-to-end suite**: **107 saved requests and 204 assertions** in [postman/cardclash-week13.postman_collection.json](postman/cardclash-week13.postman_collection.json) passing on a freshly wiped/seeded database (`0` failures), playing a complete 2-question match to `CLOSED` and verifying `/results?since=`.
- **Automatic check & CI**: Verified via `npm run check` (`scripts/ci-check.js`) and GitHub Actions (`.github/workflows/check.yml`), covering Criteria `A`–`O` across database setup, migrations, Hub contract, Git history, auth, Postman gameplay, Jest coverage, CORS, OpenAPI/Swagger UI, live Render deployment, and portfolio docs.

## 6. Deployment

Production deployment runs on Render using the Blueprint in [render.yaml](render.yaml), defining one free Singapore Node web service (`cardclash-api-manrique`) and one free PostgreSQL database (`cardclash-db-manrique`, database `card_clash`). [src/config/env.js](src/config/env.js) and [src/config/database.js](src/config/database.js) read `DATABASE_URL` (plus optional `DB_SSL=true`) when deployed, and `npm run start:render` executes `sequelize-cli db:migrate && node scripts/create-admin.js && node src/server.js` (never running demo seeders in production). Live production base URL on Render: `https://cardclash-api-manrique.onrender.com/api/v1`. Render free-tier limits apply: services spin down after 15 minutes of inactivity (~50–60 s cold start), uploaded files under `/uploads/covers/` do not persist across container restarts, and the free PostgreSQL database expires 30 days after provisioning.

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Catch PostgreSQL SQLSTATE `23001` (`restrict_violation`) in `db-errors.js` | Sequelize 6 wraps `ON DELETE RESTRICT` errors as `SequelizeDatabaseError` rather than `ForeignKeyConstraintError`, which previously leaked `500 INTERNAL_ERROR` on `DELETE /question-sets/1`. | Catching FK errors manually inside every controller `try/catch` (would duplicate error-handling logic). |
| Finalize `participants`, `participant_members`, and `game_results` in a transaction on `CLOSED` | Preserves CardClash's existing `results.repository.js` definition (`game_results.final_status = 'COMPLETED'`) seamlessly across seeded finished games and live played matches. | Rewriting `/results` SQL to bypass `game_results`, which would diverge from the seeded data dictionary. |
| Require answering all questions in a session's set to earn `COMPLETED` | Matches Hub Contract fairness so players who abandon a match early stay `INCOMPLETE` and off the podium while still recording their partial `players.score`. | Counting joining or answering one question as `COMPLETED`, which would over-report abandoned seats. |
| Compact `questions.position` sequentially inside `deleteInTransaction` | Keeps `current_position` (`1..N`) contiguous for sequential host stepping during live gameplay (`PATCH /sessions/:code`). | Leaving gaps in `position` (which would break `current_position + 1` assumptions without sparse lookup cursor logic). |
| Keep `answers.question_id`, `card_id`, and `participant_id` nullable with partial-null `UNIQUE(player_id, question_id)` | Allows live quick-play submissions without card-deck rows while keeping all seeded Week 10 `demo-finished-game` rows valid untouched. | Tightening `question_id NOT NULL` immediately and rewriting the Week 10 seeder (violates starter seeder freeze). |
| Reclaim rejected or replaced files cleanly in `questionSetService.uploadCover` | Prevents orphan PNG/JPEG files from filling disk when ownership (`403`) or missing-set (`404`) checks reject after `multer` writes to `uploads/covers/`. | Storing uploads permanently regardless of subsequent ownership checks or switching to memory buffers before validation. |
