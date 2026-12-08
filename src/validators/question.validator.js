const { body, oneOf, param } = require('express-validator');

const VALID_TYPES = ['MULTIPLE_CHOICE', 'TRUE_FALSE'];
const VALID_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];

const setIdParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 })
  .withMessage('questionId must be a positive whole number')
  .toInt();

const textField = () =>
  body('text')
    .exists({ values: 'null' })
    .withMessage('text is required')
    .bail()
    .isString()
    .withMessage('text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('text must be 1 to 1000 characters long');

const typeField = () =>
  body('type')
    .optional()
    .isString()
    .withMessage('type must be text')
    .bail()
    .isIn(VALID_TYPES)
    .withMessage(`type must be one of: ${VALID_TYPES.join(', ')}`);

const timeLimitField = () =>
  body('time_limit_sec')
    .optional()
    .isInt({ min: 5, max: 300 })
    .withMessage('time_limit_sec must be 5 to 300 seconds')
    .toInt();

const difficultyField = () =>
  body('difficulty')
    .optional()
    .isString()
    .withMessage('difficulty must be text')
    .bail()
    .isIn(VALID_DIFFICULTIES)
    .withMessage(`difficulty must be one of: ${VALID_DIFFICULTIES.join(', ')}`);

const pointsField = () =>
  body('points')
    .optional()
    .isInt({ min: 100, max: 5000 })
    .withMessage('points must be 100 to 5000')
    .toInt();

const choicesArray = () =>
  body('choices')
    .exists({ values: 'null' })
    .withMessage('choices is required')
    .bail()
    .isArray({ min: 2, max: 6 })
    .withMessage('choices must have 2 to 6 options')
    .bail()
    .custom((choices) => {
      const correctCount = choices.filter((choice) => choice && choice.is_correct === true).length;
      if (correctCount !== 1) {
        throw new Error('exactly one choice must have is_correct set to true');
      }
      return true;
    });

const choiceTextItem = (whenOptional = false) => {
  const chain = body('choices.*.choice_text');
  if (whenOptional) chain.if(body('choices').exists());
  return chain
    .exists({ values: 'null' })
    .withMessage('every choice must have choice_text')
    .bail()
    .isString()
    .withMessage('choice_text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 300 })
    .withMessage('choice_text must be 1 to 300 characters long');
};

const choiceCorrectItem = (whenOptional = false) => {
  const chain = body('choices.*.is_correct');
  if (whenOptional) chain.if(body('choices').exists());
  return chain
    .exists({ values: 'null' })
    .withMessage('every choice must specify is_correct')
    .bail()
    .isBoolean({ strict: true })
    .withMessage('is_correct must be true or false');
};

const listRules = [setIdParam];

const createRules = [
  setIdParam,
  textField(),
  typeField(),
  timeLimitField(),
  difficultyField(),
  pointsField(),
  choicesArray(),
  choiceTextItem(false),
  choiceCorrectItem(false),
];

const UPDATABLE_FIELDS = ['text', 'type', 'time_limit_sec', 'difficulty', 'points', 'choices'];

const updateRules = [
  setIdParam,
  questionIdParam,
  textField().optional(),
  typeField(),
  timeLimitField(),
  difficultyField(),
  pointsField(),
  choicesArray().optional(),
  choiceTextItem(true),
  choiceCorrectItem(true),
  oneOf(
    UPDATABLE_FIELDS.map((field) => body(field).exists()),
    { message: `send at least one of: ${UPDATABLE_FIELDS.join(', ')}` }
  ),
];

const deleteRules = [setIdParam, questionIdParam];

module.exports = {
  listRules,
  createRules,
  updateRules,
  deleteRules,
};
