// Database constraint violations mapped to client-facing HTTP errors.
module.exports = {
  game_sessions_question_set_id_fkey: {
    status: 409,
    code: 'QUESTION_SET_IN_USE',
    message: 'This question set was used in a game session and cannot be deleted.',
  },
};
