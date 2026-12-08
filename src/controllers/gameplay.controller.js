const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');
const { toPlayableQuestionJson } = require('../serializers/question.serializer');

async function getQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { session, question, totalQuestions } = await gameplayService.getCurrentQuestion(
    code,
    req.user
  );

  res.status(200).json({
    session_code: session.join_code,
    position: session.current_position,
    total_questions: totalQuestions,
    question_started_at: session.question_started_at,
    question: toPlayableQuestionJson(question),
  });
}

async function submitAnswer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const payload = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.submitAnswer(code, payload, req.user);
  res.status(201).json(result);
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const query = matchedData(req, { locations: ['query'] });
  const limit = query.limit ?? 10;
  const board = await gameplayService.getLeaderboard(code, limit);
  res.status(200).json(board);
}

module.exports = {
  getQuestion,
  submitAnswer,
  leaderboard,
};
