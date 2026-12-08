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

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
