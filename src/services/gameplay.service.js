const sessionService = require('./session.service');
const playerRepository = require('../repositories/player.repository');
const questionRepository = require('../repositories/question.repository');
const gameplayRepository = require('../repositories/gameplay.repository');
const { pointsFor, rankLeaderboard } = require('./scoring.service');
const { badRequest, conflict, forbidden, notFound } = require('../errors/app-error');

async function getCurrentQuestion(code, user) {
  const session = await sessionService.findOrFail(code);

  if (session.status !== 'RUNNING' || session.current_position < 1) {
    throw conflict(
      'SESSION_NOT_RUNNING',
      'Current question is available only while the game is running.'
    );
  }

  const isHostOrAdmin = session.host_id === user.user_id || user.role === 'ADMIN';
  if (!isHostOrAdmin) {
    const player = await playerRepository.findSeat(session.id, user.user_id);
    if (!player) {
      throw forbidden('Join this game session before viewing the current question.');
    }
  }

  const question = await questionRepository.findByPositionInSet(
    session.question_set_id,
    session.current_position
  );
  if (!question) {
    throw notFound(
      'QUESTION_NOT_FOUND',
      `No question exists at position ${session.current_position}.`
    );
  }

  const totalQuestions = await questionRepository.countByQuestionSet(session.question_set_id);
  return { session, question, totalQuestions };
}

// Checks in order: game RUNNING (409), caller seated (403), current question (409), choice belongs to it (400).
async function submitAnswer(code, { question_id: questionId, choice_id: choiceId }, user) {
  const session = await sessionService.findOrFail(code);

  if (session.status !== 'RUNNING') {
    throw conflict('SESSION_NOT_RUNNING', 'Answers are accepted only while the game is running.');
  }

  const player = await playerRepository.findSeat(session.id, user.user_id);
  if (!player) {
    throw forbidden('Join this game session before submitting answers.');
  }

  const currentQuestion = await questionRepository.findByPositionInSet(
    session.question_set_id,
    session.current_position
  );
  if (!currentQuestion || currentQuestion.id !== questionId) {
    throw conflict('NOT_CURRENT_QUESTION', 'You can answer only the current question.');
  }

  const choice = Array.isArray(currentQuestion.choices)
    ? currentQuestion.choices.find((item) => item.id === choiceId)
    : null;
  if (!choice) {
    throw badRequest('INVALID_CHOICE', 'That choice does not belong to the current question.');
  }

  const startedAtMs = session.question_started_at
    ? new Date(session.question_started_at).getTime()
    : Date.now();
  const elapsedMs = Math.max(0, Date.now() - startedAtMs);
  const isCorrect = Boolean(choice.is_correct);
  const pointsEarned = pointsFor(currentQuestion, isCorrect, elapsedMs);

  const { answer, totalScore } = await gameplayRepository.recordAnswerAndScore({
    sessionId: session.id,
    questionId: currentQuestion.id,
    player,
    choiceId: choice.id,
    isCorrect,
    pointsEarned,
  });

  return {
    answer_id: answer.id,
    session_code: session.join_code,
    question_id: currentQuestion.id,
    choice_id: choice.id,
    correct: answer.correct,
    points_earned: answer.points_earned,
    total_score: totalScore,
  };
}

async function getLeaderboard(code, limit = 10) {
  const session = await sessionService.findOrFail(code);
  const players = await playerRepository.leaderboardBySession(session.id, limit);

  return {
    session_code: session.join_code,
    status: session.status,
    leaderboard: rankLeaderboard(players),
  };
}

module.exports = {
  getCurrentQuestion,
  submitAnswer,
  getLeaderboard,
};
