const { body, param } = require('express-validator');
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

const statusRules = [
  codeParam,
  body('status')
    .exists({ values: 'null' })
    .withMessage('status is required')
    .bail()
    .isString()
    .withMessage('status must be text')
    .bail()
    .isIn(['RUNNING', 'CLOSED'])
    .withMessage('status must be RUNNING or CLOSED'),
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

module.exports = {
  codeParam,
  createRules,
  statusRules,
  joinRules,
};
