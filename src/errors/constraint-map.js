// Database constraint violations mapped to client-facing HTTP errors.
module.exports = {
  uq_users_school_id: {
    status: 409,
    code: 'SCHOOL_ID_TAKEN',
    message: 'That school ID is already registered.',
  },
  uq_users_email: {
    status: 409,
    code: 'EMAIL_TAKEN',
    message: 'That email address is already registered.',
  },
  uq_game_sessions_join_code: {
    status: 409,
    code: 'JOIN_CODE_TAKEN',
    message: 'That join code is already in use.',
  },
  uq_seat_game_user: {
    status: 409,
    code: 'ALREADY_SEATED',
    message: 'This account already holds a seat in that game session.',
  },
  uq_players_session_user: {
    status: 409,
    code: 'ALREADY_SEATED',
    message: 'This account already holds a seat in that game session.',
  },
  uq_players_session_nickname: {
    status: 409,
    code: 'NICKNAME_TAKEN',
    message: 'That nickname is already used in this game session.',
  },
  uq_answers_player_question: {
    status: 409,
    code: 'ALREADY_ANSWERED',
    message: 'You have already answered this question.',
  },
  game_sessions_question_set_id_fkey: {
    status: 409,
    code: 'QUESTION_SET_IN_USE',
    message: 'This question set was used in a game session and cannot be deleted.',
  },
};
