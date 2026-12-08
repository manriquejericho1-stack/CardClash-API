# User guide: CardClash API

How each user role interacts with the CardClash API. Planned Render base URL once deployed: `https://cardclash-api-manrique.onrender.com/api/v1` (local development: `http://localhost:3001/api/v1`). Every endpoint is browsable and testable interactively in Swagger UI at `/api/v1/docs/`.

## Players

1. **Create an account**: Send `POST /auth/register` with `school_id` (`8` digits, optional hyphen such as `2099-3001`), `full_name`, `email`, and a strong `password` (`8`–`72` characters with at least one letter and one number). The server always sets `role: "PLAYER"` (`201 Created`).
2. **Log in and store your JWT**: Send `POST /auth/login` with `school_id` and `password`. Copy `token` from the `200 OK` body and pass `Authorization: Bearer <token>` on protected requests (`GET /auth/me` returns your profile).
3. **Join or rejoin a game session**: Call `POST /sessions/{code}/players` with `{ "nickname": "AcePlayer" }` (`LOBBY` sessions return `201`). If disconnected during a `LOBBY` or `RUNNING` match, calling the same endpoint again rejoins your existing seat (`200`, `rejoined: true`, existing score intact).
4. **Play through live questions**: Poll `GET /sessions/{code}/question` while `status` is `RUNNING` to load the active question and choices (`is_correct` is never exposed). Submit once per question via `POST /sessions/{code}/answers` with `{ "question_id": ..., "choice_id": ... }` (`201 Created`).
5. **View standings and completion**: Check `GET /sessions/{code}/leaderboard?limit=10` for live or final rankings with shared tie ranks (`1, 2, 2, 4`).

A player counts as **completed** (`COMPLETED`) only when they submit an answer for every question in the session's question set before the host closes the game (`PATCH /sessions/{code}` with `{ "status": "CLOSED" }`). Players who join late-abandon or miss any question are marked `LEFT_EARLY` / `INCOMPLETE`.

## Hosts

1. **Prepare a question bank**: Log in as a `HOST`, create a set with `POST /question-sets` (`201`), upload an optional PNG/JPEG cover image (up to `1 MB`) via `PUT /question-sets/{id}/cover` (`200`), and add questions and choices atomically with `POST /question-sets/{id}/questions` (`201`, server sets `position`, exactly one choice may have `is_correct: true`). List sets with `GET /question-sets?page=1&limit=10&sort=title&order=asc&q=...` (`200`) or inspect nested content via `GET /question-sets/{id}?include=questions`.
2. **Open a lobby and share the code**: Call `POST /sessions` with `{ "question_set_id": ..., "mode": "SOLO", "max_players": 30 }` (`201`) and share the server-generated 6-digit `code` with players.
3. **Run and finish the game**: Start the game via `PATCH /sessions/{code}` with `{ "status": "RUNNING" }` (sets `current_position = 1` and starts the server timer). Advance sequentially using `{ "current_position": 2 }`, then finish cleanly with `{ "status": "CLOSED" }` so final scores and podiums persist into `game_results`.

## Admins

- Admins can list all accounts (`GET /users`, `200`, excluding password hashes) and promote or demote another user via `PATCH /users/{id}/role` (`PLAYER`, `HOST`, `ADMIN`; attempting to alter your own role returns `409 SELF_ROLE_CHANGE_FORBIDDEN`).
- Admins may read and manage all hosts' question sets and sessions.
- In production (where demo seeders never run), the first admin account is provisioned automatically on startup by [scripts/create-admin.js](scripts/create-admin.js) from `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` configured in Render.

## The Library Game Hub

- Send `GET /api/v1/health` (`200` when DB `"up"`) and `GET /api/v1/game-info` (`200` metadata card with `slug: "card-clash"`).
- Send `GET /api/v1/results` with `X-Hub-Key: <HUB_API_KEY>` (optional `?since=<ISO-8601>` filter returning games ended strictly after that timestamp). Every closed match lists `session_code`, `started_at`, `ended_at`, every player's `school_id`, `nickname`, `score`, `completed` boolean, `rank`, and top-3 `podium` entries of completed players.

## When something goes wrong

Every error responds in `{ "error": { "code": "...", "message": "..." } }` (with optional `details` array on `400 VALIDATION_FAILED`). Common error codes:

- `400 VALIDATION_FAILED`, `INVALID_CHOICE`, `INVALID_FILE_TYPE`, `INVALID_SINCE`: Invalid field length/format, wrong question choice, non-PNG/JPEG cover upload, or malformed `?since=`.
- `401 AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS`, `HUB_KEY_REQUIRED`, `INVALID_HUB_KEY`: Missing/tampered Bearer JWT, mismatched login ID/password, or wrong `X-Hub-Key`.
- `403 FORBIDDEN`: Calling host/admin routes as `PLAYER`, answering without joining the session, or modifying another host's set/session.
- `404 QUESTION_SET_NOT_FOUND`, `QUESTION_NOT_FOUND`, `SESSION_NOT_FOUND`, `USER_NOT_FOUND`: Resource ID or 6-digit code does not exist.
- `409 SCHOOL_ID_TAKEN`, `EMAIL_TAKEN`, `NICKNAME_TAKEN`, `QUESTION_SET_IN_USE`, `ALREADY_IN_GAME`, `ALREADY_ANSWERED`, `SESSION_FULL`, `SESSION_NOT_JOINABLE`, `SESSION_ENDED`, `SESSION_NOT_RUNNING`, `NOT_CURRENT_QUESTION`, `NOT_NEXT_QUESTION`, `NO_MORE_QUESTIONS`, `INVALID_STATUS_CHANGE`, `SELF_ROLE_CHANGE_FORBIDDEN`: Conflict with unique constraints or session state rules.
- `413 FILE_TOO_LARGE`: Cover image exceeded `1 MB`.
