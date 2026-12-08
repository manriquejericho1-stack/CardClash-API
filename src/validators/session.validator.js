const { body, oneOf, param, query } = require('express-validator');
const gameInfo = require('../config/game-info');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/)
  .withMessage('code must be a six-digit join code not starting with 0');

const createRules = [
  body('question_set_id')
    .exists({ values: 'null' })
    .withMessage('question_set_id is required')
    .bail()
    .isInt({ min: 1 })
    .withMessage('question_set_id must be a positive whole number')
    .toInt(),
  body('mode')
    .optional()
    .isString()
    .withMessage('mode must be text')
    .bail()
    .isIn(['SOLO', 'TEAM'])
    .withMessage('mode must be SOLO or TEAM'),
  body('max_players')
    .optional()
    .isInt({ min: gameInfo.min_players, max: gameInfo.max_players })
    .withMessage(
      `max_players must be a whole number from ${gameInfo.min_players} to ${gameInfo.max_players}`
    )
    .toInt(),
];

const updateRules = [
  codeParam,
  body('status')
    .optional()
    .isString()
    .withMessage('status must be text')
    .bail()
    .isIn(['RUNNING', 'CLOSED'])
    .withMessage('status must be RUNNING or CLOSED'),
  body('current_position')
    .optional()
    .isInt({ min: 1 })
    .withMessage('current_position must be a positive whole number')
    .toInt(),
  oneOf(
    [body('status').exists(), body('current_position').exists()],
    { message: 'send status or current_position' }
  ),
];

const joinRules = [
  codeParam,
  body('nickname')
    .exists({ values: 'null' })
    .withMessage('nickname is required')
    .bail()
    .isString()
    .withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 24 })
    .withMessage('nickname must be 2 to 24 characters long'),
];

const answerRules = [
  codeParam,
  body('question_id')
    .exists({ values: 'null' })
    .withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 })
    .withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice_id')
    .exists({ values: 'null' })
    .withMessage('choice_id is required')
    .bail()
    .isInt({ min: 1 })
    .withMessage('choice_id must be a positive whole number')
    .toInt(),
];

const leaderboardRules = [
  codeParam,
  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('limit must be 1 to 50')
    .toInt(),
];

module.exports = {
  codeParam,
  createRules,
  statusRules: updateRules,
  updateRules,
  joinRules,
  answerRules,
  leaderboardRules,
};
