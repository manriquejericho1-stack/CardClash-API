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

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
