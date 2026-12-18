# Development journey: CardClash API

Student: Jericho Manrique (manriquejericho1-stack) · Section: 3-2 · Group: Group 2 - CardClash

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Dec 8, 2026 · Time spent: 2 hours
- Goal: Replace the Week 11 `X-Demo-User` stand-in with real account registration, bcrypt password hashing, JWT authentication, and admin role management.
- What I built: `db/migrations/20261208060000-add-password-hash-to-users.js`, `db/seeders/20261208060100-demo-passwords.js`, `src/validators/auth.validator.js`, `src/services/auth.service.js`, `src/services/user.service.js`, `src/controllers/auth.controller.js`, `src/controllers/user.controller.js`, `src/routes/auth.routes.js`, `src/routes/user.routes.js`, `README.md`, and `postman/cardclash-week12.postman_collection.json`.
- Evidence: `feature/auth` -> `main` (`7dccf6b`, `91beed9`, `40adb9c`, `6a32d28`, `46e501b`)
- Problem I hit: `school_id` values in the Week 10 seed data (`20990001`) do not contain hyphens, whereas the automatic check registers `2099-9901` with a hyphen.
- How I solved it: Checked both formats in `src/validators/auth.validator.js` using `/^[0-9]{4}-?[0-9]{4}$/` so both seeded IDs and hyphenated school IDs pass validation cleanly while rejecting invalid inputs.
- Decision I made and why: Required at least one letter and one digit (8 to 72 characters) on registration passwords while keeping login validation presence-only so password policy updates never block existing accounts or leak policy hints on failed login.
- Changes to my design set: Added nullable `password_hash VARCHAR(60)` on `users` and mounted `/auth/register`, `/auth/login`, `/auth/me`, `/users`, and `/users/:id/role`.
- What I would explain to a classmate: Unknown school IDs and wrong passwords both compare against a dummy bcrypt hash and throw the exact same `401 INVALID_CREDENTIALS` error so attackers cannot enumerate valid school IDs by status code, error body, or response timing.

## M2 · The question bank
- Dates worked: Dec 8, 2026 · Time spent: 2 hours
- Goal: Upgrade question sets with paginated/searchable/sorted listings, eager-loaded `?include=questions`, transactional nested `/question-sets/:id/questions` CRUD, and PNG/JPEG cover uploads under `/uploads`.
- What I built: `db/migrations/20261208070000-add-week13-question-bank-columns.js`, `src/models/question.js`, `src/models/choice.js`, `src/models/question-card.js`, `src/serializers/question.serializer.js`, `src/validators/question-set.validator.js`, `src/validators/question.validator.js`, `src/repositories/question-set.repository.js`, `src/repositories/question.repository.js`, `src/services/question-set.service.js`, `src/services/question.service.js`, `src/controllers/question-set.controller.js`, `src/controllers/question.controller.js`, `src/routes/question.routes.js`, `src/app.js`, and `postman/cardclash-week13.postman_collection.json`.
- Evidence: `feature/question-bank` -> `main` (`8432425`, `1ee2290`, `dcfc8a3`, `a3fa71c`, `ab3627a`, `ae0cb39`)
- Problem I hit: Editing a single question field (`PATCH /question-sets/:id/questions/:questionId`) without a `choices` array could fail nested wildcard rules unless guarded with `.if(body('choices').exists())`, and rejected cover uploads on missing/unowned sets would leave orphan files on disk if not cleaned up.
- How I solved it: Guarded `choices.*` item validators cleanly for optional updates, ran multi-table question/choice/card writes inside `sequelize.transaction`, compacted `position` sequentially on delete, and unlinked temporary upload files in a `catch` block if ownership/existence checks reject the request.
- Decision I made and why: Kept `questions.position` contiguous (`1..N`) by re-numbering remaining rows inside the delete transaction instead of leaving gaps; the trade-off is extra updates on delete inside the transaction, in exchange for predictable question stepping in gameplay (`M3`).
- Changes to my design set: Added `cover_url` (`VARCHAR(255)`) to `question_sets` and added `position` (`INTEGER`) and `points` (`INTEGER`, default `1000`) to `questions`.
- What I would explain to a classmate: Allow-listing sort columns (`sortRules(['id', 'title', 'subject', 'created_at'])`) prevents SQL injection and sorting on internal fields because SQL ORDER BY identifiers cannot be bound as `$1` query parameters, while `?q=` search text can be safely bound via `Op.iLike`.

## M3 · Gameplay
- Dates worked: Dec 8, 2026 · Time spent: 2 hours
- Goal: Implement timed live gameplay where hosts advance session questions sequentially, players submit once per question, scores increment atomically inside transactions, and closed games finalize `game_results` for `/results`.
- What I built: `db/migrations/20261208080000-add-week13-gameplay-columns.js`, `src/models/answer.js`, `src/models/participant.js`, `src/models/participant-member.js`, `src/models/game-result.js`, `src/errors/constraint-map.js`, `src/services/scoring.service.js`, `src/repositories/gameplay.repository.js`, `src/services/session.service.js`, `src/services/gameplay.service.js`, `src/controllers/session.controller.js`, `src/controllers/gameplay.controller.js`, `src/validators/session.validator.js`, `src/routes/session.routes.js`, and `postman/cardclash-week13.postman_collection.json`.
- Evidence: `feature/gameplay` -> `main` (`51f4ec9`, `408bb15`, `8830507`, `3c8827e`)
- Problem I hit: CardClash's Week 10 `answers` table had `NOT NULL` constraints on deck-based `card_id` and `participant_id` without a direct `question_id`, and `results.repository.js` checks `game_results.final_status = 'COMPLETED'`, so newly played quick sessions wouldn't appear completed in `/results` without finalizing participants and results on `CLOSED`.
- How I solved it: Added nullable `question_id` with `UNIQUE (player_id, question_id)` (`uq_answers_player_question` -> `409 ALREADY_ANSWERED`), made `card_id`/`participant_id` nullable on `answers` while leaving the Week 10 seeder untouched, and finalized `players.status` plus `participants`, `participant_members`, and `game_results` in one transaction when closing a session.
- Decision I made and why: Required a player to answer every question in the session's question set before `CLOSED` to earn `final_status = 'COMPLETED'`; the trade-off is that leaving one question unanswered marks the player `INCOMPLETE`, matching the Hub Contract podium rule cleanly.
- Changes to my design set: Added `question_started_at` on `game_sessions`, added `question_id` and `uq_answers_player_question` on `answers`, and added `/sessions/:code/question`, `/sessions/:code/answers`, and `/sessions/:code/leaderboard`.
- What I would explain to a classmate: Speed scoring must use server timestamps (`question_started_at` saved when advancing) and atomic `player.increment()` inside the same database transaction as `Answer.create()` so clients cannot spoof response times and concurrent requests never lose points or bypass the one-answer constraint.

## M4 · Automated tests and server preparation
- Dates worked: Dec 8, 2026 · Time spent: 2 hours
- Goal: Harden the Express app and Render config (`trust proxy`, `helmet`, `cors` allow-list, `DATABASE_URL` / `DB_SSL`), isolate the `_test` database, and reach >= 60% coverage with fast `jest.mock` unit tests and `supertest` HTTP tests.
- What I built: `src/app.js`, `src/config/env.js`, `src/config/database.js`, `src/models/index.js`, `render.yaml`, `package.json`, `tests/unit/scoring.service.test.js`, `tests/unit/gameplay.service.test.js`, `tests/unit/auth.service.test.js`, `tests/unit/question.service.test.js`, `tests/unit/session.service.test.js`, `tests/api/auth.api.test.js`, `tests/api/question-sets.api.test.js`, `tests/api/gameplay.api.test.js`, and `README.md`.
- Evidence: `feature/deploy-prep` (`7586d54`, `8971384`, `5181dfa`) and `feature/tests` (`2b41728`, `4590267`, `5d6dc3d`) -> `main`
- Problem I hit: `GET /api/v1/users` returns a plain JSON array rather than `{ users: [...] }`, which initially caused a `TypeError` in `tests/api/auth.api.test.js`, and Jest unit tests needed mocked repositories so Sequelize wouldn't open an unclosed pool handle during pure unit suites.
- How I solved it: Updated the admin user assertion to read `usersRes.body` directly, kept `afterAll(() => sequelize.close())` on every `supertest` suite, mocked repositories cleanly at the service boundary in `tests/unit/`, and rehearsed `NODE_ENV=production` over `DATABASE_URL` with `create-admin.js`.
- Decision I made and why: Mocked `./session.service` and all gameplay repositories in unit tests while reserving real SQL transactions for `tests/api/`; the trade-off is maintaining mock shapes across service refactors in exchange for fast, isolated rule assertions at 90.99% overall line coverage.
- Changes to my design set: none (added middleware, test infrastructure, and `DATABASE_URL` support without changing public API contracts or database tables).
- What I would explain to a classmate: `cors({ origin: (origin, done) => done(null, !origin || env.corsOrigins.includes(origin)) })` controls browser cross-origin reads without blocking non-browser clients (Postman/Hub) that send no `Origin`, while `X-Hub-Key` protects `/results`.

## M5 · API documentation and deployment
- Dates worked: Dec 8, 2026 · Time spent: 2 hours
- Goal: Document all 26 operations in OpenAPI 3 / Swagger UI, deploy the API and PostgreSQL database cleanly to Render via Blueprint, and connect the live deployment URL and check badge in `README.md`.
- What I built: `src/routes/docs.routes.js`, `src/docs/openapi.yaml`, `src/routes/index.js`, `tests/api/docs.api.test.js`, `README.md` (`Live API`, workflow check badge, `/docs/` links, and `Deploying to Render`), `docs/technical-spec.md`, and `docs/user-guide.md`.
- Evidence: `feature/api-docs` (`#9`: `f365d34`, `ed66710`, `c3bb737`) and `feature/deploy` -> `main` (`0176391`)
- Problem I hit: On initial Render deployment (`dep-dcc1qke7bikc738ur2t0`), `npm run start:render` failed at boot with `Missing required .env keys: HUB_API_KEY, CORS_ORIGINS` because Blueprint keys marked `sync: false` are not pre-populated until supplied in the dashboard.
- How I solved it: Mounted `docs.routes.js` before `currentUser` in `src/routes/index.js` so `/openapi.json` and `/docs/` stay public, documented all 26 operations in `src/docs/openapi.yaml`, added `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` in Render's **Environment** tab, verified live `/api/v1/health` (`"database": "up"`) and `/api/v1/game-info`, and added `Live API: https://cardclash-api-manrique.onrender.com/api/v1` to `README.md`.
- Decision I made and why: Configured `servers: [{ url: /api/v1 }]` in `src/docs/openapi.yaml` instead of hardcoding localhost; the trade-off is resolving requests relative to the active host, which lets Swagger UI **Try it out** succeed both locally (`localhost:3001`) and live on Render without cross-origin mismatches.
- Changes to my design set: none (documented existing 26 endpoints and schemas and added `GET /api/v1/openapi.json` and `GET /api/v1/docs/`).
- What I would explain to a classmate: `render.yaml` marks `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID`, and `ADMIN_PASSWORD` as `sync: false` so secrets stay out of Git, while `npm run start:render` migrates the schema and runs `scripts/create-admin.js` without loading demo seeders whose password is published in `README.md`.

## M6 · The SE1 portfolio and the release
- Dates worked: Dec 8, 2026 · Time spent: 2 hours
- Goal: Complete the five as-built SE1 portfolio documents (`technical-spec.md`, `data-dictionary.md`, `api-reference.md`, `user-guide.md`, `se2-handoff.md`), `CHANGELOG.md`, and six architecture/UML/ERD PNG diagrams matching the live codebase.
- What I built: `package.json` (`docs:dictionary`, `docs:api`), `docs/data-dictionary.md`, `docs/api-reference.md`, `docs/technical-spec.md`, `docs/user-guide.md`, `docs/se2-handoff.md`, `docs/diagrams/*.png`, `CHANGELOG.md`, and `README.md`.
- Evidence: `feature/portfolio` -> `main` (`76353f6`, `2c686a3`, `cdda4ce`)
- Problem I hit: Initial PNG renders of `architecture.png`, `activity.png`, and `class.png` had minor label clipping on wide error titles and horizontal dashed lines crossing entity attributes.
- How I solved it: Wrapped the error header into a two-line block, increased activity box height (`72 px`), widened sequence participant headers (`208 px`), routed service dependency connectors through gutter rails, and visually verified every rendered PNG before committing.
- Decision I made and why: Generated `docs/data-dictionary.md` directly from PostgreSQL `information_schema` and `docs/api-reference.md` directly from `src/docs/openapi.yaml` instead of transcribing them by hand; the trade-off is running generator scripts after schema/spec updates in exchange for guaranteed sync across migrations, Swagger UI, and docs.
- Changes to my design set: documented all 20 as-built PostgreSQL tables (including nullable gameplay columns on `answers`, `question_sets.cover_url`, and `questions.position`/`points`) and 26 OpenAPI operations cleanly.
- What I would explain to a classmate: Generating the API reference from `openapi.yaml` and the data dictionary from PostgreSQL guarantees a single source of truth so controllers, validators, Swagger UI, and handoff docs never drift out of sync.

## M7 · The Test Report
- Dates worked: Dec 18, 2026 · Time spent: 2 hours
- Goal: Complete full-stack verification across Postman/Newman, Jest unit and Supertest HTTP suites, Istanbul coverage, Swagger UI, curl security probes, GitHub Actions, and the live Render API, fix every discrepancy found, and produce `docs/test-report.pdf`.
- What I built: `src/docs/openapi.yaml` (`HubKeyUnauthorized` and response schemas), `tests/api/docs.api.test.js`, `tests/api/gameplay.api.test.js` (`GET /sessions/:code/players` and join-conflict tests), `postman/cardclash-local.postman_environment.json`, `postman/cardclash-render.postman_environment.json`, `docs/cardclash-render-smoke.postman_collection.json`, and `docs/test-report.pdf`.
- Evidence: `main` (`abec1e7`, `d2e3f39`, `84bb996`)
- Problem I hit: Swagger UI documented `GET /results` `401` using `#/components/responses/Unauthorized` (`AUTH_REQUIRED`) instead of `HUB_KEY_REQUIRED`, and `player.controller.js` stood at `63.63%` line coverage because `GET /sessions/:code/players` and join-state `409` guards were only covered in Postman/Newman and never in Jest HTTP suites.
- How I solved it: Added `#/components/responses/HubKeyUnauthorized` in `src/docs/openapi.yaml` with a regression test in `tests/api/docs.api.test.js`, and added HTTP assertions for `GET /sessions/:code/players`, `SESSION_NOT_JOINABLE`, `ALREADY_IN_GAME`, and `SESSION_ENDED` in `tests/api/gameplay.api.test.js`.
- Decision I made and why: Kept `postman/cardclash-week13.postman_collection.json` as the sole collection under `postman/` (storing the Render smoke collection in `docs/cardclash-render-smoke.postman_collection.json` alongside environment files in `postman/`) so `scripts/ci-check.js`'s one-collection check passes while both local and Render runs stay one click away.
- Changes to my design set: none (aligned `openapi.yaml` `401` example and schemas with existing runtime behaviour).
- What I would explain to a classmate: High line coverage (`93.27%`) still leaves defensive branches and lower-coverage files (`question-set.service.js` at `74.46%` and `question.service.js` at `76.31%`), so you must inspect uncovered lines individually and compare Swagger docs against real HTTP responses rather than trusting percentages alone.
