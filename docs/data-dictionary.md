# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-08, then described by hand.

### `aid_requests`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of an aid request between participants. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE | Game session where the aid request occurred. |
| `requester_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant requesting assistance during gameplay. |
| `target_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant asked to provide aid. |
| `status` | character varying(30) | no |  |  | Current state of the request (for example PENDING, ACCEPTED, or EXPIRED). |
| `expires_at` | timestamp with time zone | yes |  |  | Timestamp when an unanswered aid request expires. |

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a submitted answer row. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE | Session in which the player answered. |
| `card_id` | integer | yes |  | FK REFERENCES cards(id) ON UPDATE CASCADE ON DELETE CASCADE | Optional deck card associated with card-mode play; nullable for direct quick-play answers. |
| `participant_id` | integer | yes |  | FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Optional participant record linked to the deck draw; nullable before session close. |
| `player_id` | integer | no |  | ; FK REFERENCES players(id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answers_player_question) | Seated player who submitted the answer. |
| `selected_choice` | integer | no |  |  | Choice identifier (`choices.id` or `choice_index`) selected by the player. |
| `correct` | boolean | no | `false` |  | True when the chosen option matched `is_correct = true` on the server. |
| `points_earned` | integer | no | `0` |  | Server-computed speed-weighted score added atomically to the player's total. |
| `hp_change` | integer | no | `0` |  | Net hit-point delta applied after the answer. |
| `answered_at` | timestamp with time zone | no | `now()` |  | Server timestamp recorded when the answer was persisted. |
| `question_id` | integer | yes |  | FK REFERENCES questions(id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answers_player_question) | Question answered; unique with `player_id` to guarantee at most one submission per question. |

### `cards`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a deck card instance. |
| `deck_id` | integer | no |  | ; FK REFERENCES decks(id) ON UPDATE CASCADE ON DELETE CASCADE | Deck holding this card instance. |
| `color` | character varying(30) | yes |  |  | Visual card suit/color tag (RED, BLUE, GREEN, or YELLOW). |
| `card_type` | character varying(30) | no |  |  | Card category (QUESTION or POWER). |
| `position` | integer | yes |  |  | Order position of the card inside its deck. |
| `status` | character varying(30) | no |  |  | Card draw state (for example AVAILABLE or USED). |
| `question_card_id` | integer | yes |  | FK REFERENCES question_cards(id) ON UPDATE CASCADE ON DELETE SET NULL | Linked question-card template when `card_type` is QUESTION. |
| `power_card_id` | integer | yes |  | FK REFERENCES power_cards(id) ON UPDATE CASCADE ON DELETE SET NULL | Linked power-card template when `card_type` is POWER. |

### `choices`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of an answer choice. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(id) ON UPDATE CASCADE ON DELETE CASCADE | Parent question owning this option. |
| `choice_index` | integer | no |  |  | Server-assigned 1-based display order of the option. |
| `choice_text` | text | no |  |  | Answer label displayed to players. |
| `is_correct` | boolean | no | `false` |  | Marks the single correct answer; stripped from live player gameplay responses. |

### `comeback_cards`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a comeback challenge card. |
| `challenge_id` | integer | no |  | ; FK REFERENCES comeback_challenges(id) ON UPDATE CASCADE ON DELETE CASCADE | Comeback challenge using this question card. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(id) ON UPDATE CASCADE ON DELETE CASCADE | Question posed in the comeback attempt. |
| `fixed_points` | integer | no | `0` |  | Fixed point value awarded on success. |
| `status` | character varying(30) | no |  |  | Card consumption state during the challenge. |

### `comeback_challenges`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a revival comeback challenge. |
| `revival_id` | integer | no |  | ; FK REFERENCES revivals(id) ON UPDATE CASCADE ON DELETE CASCADE | Revival event that triggered this challenge. |
| `participant_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Eliminated participant attempting to return. |
| `time_limit_sec` | integer | no |  |  | Duration in seconds allowed for the comeback challenge. |
| `points_lost` | integer | no | `0` |  | Points deducted before entering the challenge. |
| `points_recovered` | integer | no | `0` |  | Points restored upon completing the challenge. |
| `status` | character varying(30) | no |  |  | Lifecycle status of the comeback challenge. |
| `started_at` | timestamp with time zone | yes |  |  | Timestamp when the comeback attempt began. |
| `ended_at` | timestamp with time zone | yes |  |  | Timestamp when the comeback attempt finished. |

### `decks`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a participant's card deck. |
| `participant_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant owning this deck in a match. |
| `status` | character varying(30) | no |  |  | Current deck state (for example ACTIVE or EXHAUSTED). |

### `game_results`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a finalized game outcome row. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE | Closed session associated with this result. |
| `participant_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant whose final result was summarized. |
| `final_score` | integer | no | `0` |  | Final cumulative points reported to the Library Game Hub. |
| `final_hp` | integer | no | `0` |  | Remaining hit points when the session closed. |
| `correct_answers` | integer | no | `0` |  | Total correct answers submitted by the participant. |
| `wrong_answers` | integer | no | `0` |  | Total incorrect answers submitted by the participant. |
| `power_cards_used` | integer | no | `0` |  | Number of power cards activated during the match. |
| `revivals_used` | integer | no | `0` |  | Number of revivals completed during the match. |
| `comeback_points` | integer | no | `0` |  | Bonus comeback points earned. |
| `final_status` | character varying(30) | no |  |  | Completion classification (`COMPLETED` when all questions were answered, else `INCOMPLETE`). |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a hosted game session. |
| `join_code` | character varying(6) | no |  | ; UNIQUE (uq_game_sessions_join_code) | Server-generated 6-digit numeric join code (`100000`–`999999`). |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(id) ON UPDATE CASCADE ON DELETE RESTRICT | Question bank played in this session (`RESTRICT` freezes used sets). |
| `mode` | character varying(30) | no |  | ; CHECK (ck_game_sessions_mode) | Gameplay mode constrained to `SOLO` or `TEAM`. |
| `status` | character varying(30) | no |  | ; CHECK (ck_game_sessions_status) | Session lifecycle stage constrained to `LOBBY`, `RUNNING`, or `CLOSED`. |
| `started_at` | timestamp with time zone | yes |  |  | Timestamp when the session transitioned to `RUNNING`. |
| `ended_at` | timestamp with time zone | yes |  |  | Timestamp when the session transitioned to `CLOSED`. |
| `host_id` | integer | yes |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | Account of the host who created the session. |
| `max_players` | integer | no | `30` |  | Configured player seat cap (`1` to `30`). |
| `current_position` | integer | no | `0` |  | Active 1-based question position (`0` while in `LOBBY`). |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Timestamp when the lobby was created. |
| `question_started_at` | timestamp with time zone | yes |  |  | Server timestamp set when entering the current question for speed scoring. |

### `participant_members`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a participant-to-player link. |
| `participant_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant entity in the session. |
| `player_id` | integer | no |  | ; FK REFERENCES players(id) ON UPDATE CASCADE ON DELETE CASCADE | Seated player belonging to that participant. |

### `participant_power_cards`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of an acquired power card row. |
| `participant_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant holding the power card. |
| `power_card_id` | integer | no |  | ; FK REFERENCES power_cards(id) ON UPDATE CASCADE ON DELETE CASCADE | Catalog template of the acquired power card. |
| `acquired_card_id` | integer | yes |  | FK REFERENCES cards(id) ON UPDATE CASCADE ON DELETE SET NULL | Drawn deck card that granted this power card. |
| `status` | character varying(30) | no |  |  | Inventory usage state (for example STORED or USED). |
| `stored_at` | timestamp with time zone | yes |  |  | Timestamp when the card was stored. |

### `participants`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a scoring participant (solo player or team). |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE | Session in which the participant competes. |
| `type` | character varying(30) | no |  |  | Participant format (`SOLO` or `TEAM`). |
| `name` | character varying(100) | no |  |  | Display name shown on standings and results. |
| `score` | integer | no | `0` |  | Accumulated participant score. |
| `hp` | integer | no | `0` |  | Participant hit-point balance (`100` active, `0` eliminated). |
| `revival_count` | integer | no | `0` |  | Count of successful revivals used by the participant. |
| `status` | character varying(30) | no |  |  | Match status (`ACTIVE` or `ELIMINATED`). |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a player seat entry. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_players_session_nickname); UNIQUE (uq_players_session_user) | Game session joined by the player. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_players_session_user) | Authenticated user account holding this seat. |
| `nickname` | character varying(24) | no |  | ; UNIQUE (uq_players_session_nickname) | Player display name (`2`–`24` chars), unique within the session. |
| `token` | character varying(255) | yes |  |  | Optional legacy token column retained for seeded game compatibility. |
| `status` | character varying(30) | no |  |  | Player session state (`READY`, `COMPLETED`, or `LEFT_EARLY`). |
| `score` | integer | no | `0` |  | Player's cumulative session points incremented atomically on answers. |
| `last_seen_at` | timestamp with time zone | yes |  |  | Timestamp of initial join or latest rejoin activity. |

### `power_cards`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a power card catalog entry. |
| `name` | character varying(100) | no |  |  | Display name of the power card. |
| `type` | character varying(50) | no |  |  | Power effect classification (for example REVIVAL). |
| `description` | text | yes |  |  | Summary of how the power card behaves. |
| `effect` | text | yes |  |  | Game-rule effect description applied on activation. |

### `question_cards`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a question-card descriptor. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(id) ON UPDATE CASCADE ON DELETE CASCADE | Underlying question linked to this card. |
| `difficulty` | character varying(30) | no |  |  | Card difficulty label synced with the question. |
| `team_points` | integer | no | `0` |  | Base points configured for `TEAM` mode. |
| `solo_points` | integer | no | `0` |  | Base points configured for `SOLO` mode. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a question set. |
| `title` | character varying(150) | no |  |  | Title of the question set (`3`–`150` chars). |
| `description` | text | yes |  |  | Optional detailed summary (`<= 1000` chars). |
| `subject` | character varying(100) | no |  |  | Topic or academic subject (`2`–`100` chars). |
| `grade_level` | character varying(50) | yes |  |  | Optional target level (`<= 50` chars). |
| `host_id` | integer | yes |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | Owning host user assigned by the server on creation. |
| `is_public` | boolean | no | `false` |  | Controls whether non-owning hosts may read or run the set. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Timestamp when the question set was created. |
| `cover_url` | character varying(255) | yes |  |  | Server-generated `/uploads/covers/...` path of the uploaded cover image. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a question. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(id) ON UPDATE CASCADE ON DELETE CASCADE | Parent question set containing this question. |
| `text` | text | no |  |  | Question prompt text (`1`–`1000` chars). |
| `type` | character varying(50) | no |  |  | Question format (`MULTIPLE_CHOICE` or `TRUE_FALSE`). |
| `time_limit_sec` | integer | no |  |  | Response countdown limit in seconds (`5`–`300`). |
| `difficulty` | character varying(30) | no |  |  | Difficulty rating (`EASY`, `MEDIUM`, or `HARD`). |
| `position` | integer | yes |  |  | Server-managed 1-based play order within the question set. |
| `points` | integer | no | `1000` |  | Base point reward (`100`–`5000`) used in server-side speed scoring. |

### `revivals`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a participant revival transaction. |
| `aid_request_id` | integer | no |  | ; FK REFERENCES aid_requests(id) ON UPDATE CASCADE ON DELETE CASCADE | Accepted aid request authorizing this revival. |
| `aiding_participant_id` | integer | no |  | ; FK REFERENCES participants(id) ON UPDATE CASCADE ON DELETE CASCADE | Participant transferring points to revive a teammate/ally. |
| `outcome` | character varying(30) | no |  |  | Outcome status (`SUCCESS` or `FAILED`). |
| `revival_cost` | integer | no | `0` |  | Point cost deducted for attempting the revival. |
| `points_before_revival` | integer | no | `0` |  | Aiding participant's score prior to transfer. |
| `points_retained` | integer | no | `0` |  | Aiding participant's remaining score after transfer. |
| `points_transferred` | integer | no | `0` |  | Points transferred to the aided participant. |
| `processed_at` | timestamp with time zone | no | `now()` |  | Timestamp when the revival settled. |

### `seat`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `id` | integer | no | auto number | ; PK | Primary identifier of a seat reservation row. |
| `game` | integer | no |  | ; FK REFERENCES game_sessions(id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_seat_game_user) | Session ID referenced by the seat reservation. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_seat_game_user) | Account holding the unique seat in that session. |
| `seat_number` | integer | yes |  |  | Sequential 1-based seat number assigned on join. |
| `joined_at` | timestamp with time zone | no | `now()` |  | Timestamp when the user reserved the seat. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Primary identifier of an account. |
| `school_id` | character varying(255) | no |  | ; UNIQUE (uq_users_school_id) | Unique university ID (`8` digits with optional hyphen). |
| `full_name` | character varying(255) | no |  |  | Display name (`2`–`100` chars). |
| `email` | character varying(255) | no |  | ; UNIQUE (uq_users_email) | Unique normalized email address. |
| `role` | character varying(255) | no |  | ; CHECK (ck_users_role) | Authorization role constrained to `PLAYER`, `HOST`, or `ADMIN`. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Account registration timestamp. |
| `password_hash` | character varying(60) | yes |  |  | 60-character bcrypt hash (`cost = 10`); excluded by model `defaultScope`. |
