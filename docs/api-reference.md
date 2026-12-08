# API reference: CardClash API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check whether the API and PostgreSQL database are reachable | nothing | 200, 503 |
| GET | `/game-info` | Read game metadata displayed by the Library Game Hub | nothing | 200 |
| GET | `/results` | Fetch finished game results, player completion flags, and top-3 podiums | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a new PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | Verify school ID and password and issue a Bearer JWT | nothing | 200, 400, 401 |
| GET | `/auth/me` | Read the signed-in caller profile | login | 200, 401 |
| GET | `/users` | List all user accounts without password hashes (ADMIN only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change another user account role (ADMIN only) | login | 200, 400, 401, 403, 404, 409 |

## Question Bank

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List paginated question sets with allow-listed sorting and text search | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a new question set owned by the signed-in host | login | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read one question set with optional eager-loaded questions | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update fields on an unused question set | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}` | Delete an unused question set | login | 204, 400, 401, 403, 404, 409 |
| PUT | `/question-sets/{id}/cover` | Upload a PNG or JPEG cover image (up to 1 MB) for a question set | login | 200, 400, 401, 403, 404, 413 |
| GET | `/question-sets/{id}/questions` | List questions and choices in a question set ordered by position | login | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Add a question and choices to an unused question set inside a transaction | login | 201, 400, 401, 403, 404, 409 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question and optionally replace its choices inside a transaction | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question and compact remaining positions inside a transaction | login | 204, 400, 401, 403, 404, 409 |

## Sessions & Players

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a new game session lobby with a server-generated 6-digit join code | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read game session state by 6-digit join code | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Start (RUNNING), advance current_position, or close (CLOSED) a session | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List players currently seated in a game session | nothing | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join a lobby (201) or rejoin an existing seat in the same session (200) | login | 200, 201, 400, 401, 404, 409 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/question` | Read the current active question and choices without exposing is_correct | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit an answer for the current question and compute score server-side | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | List top session players ranked by score with competition tie ranks | nothing | 200, 400, 404 |

