const { body, oneOf, param, query } = require('express-validator');
const { pageRules, sortRules } = require('./list.validator');

const idParam = param('id')
  .isInt({ min: 1 })
  .withMessage('id must be a positive whole number')
  .toInt();

const listRules = [
  ...pageRules,
  ...sortRules(['id', 'title', 'subject', 'created_at']),
  query('q')
    .optional()
    .isString()
    .withMessage('q must be text')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('q must be at most 100 characters long'),
];

const getRules = [
  idParam,
  query('include')
    .optional()
    .isIn(['questions'])
    .withMessage('include must be questions'),
];

const title = () =>
  body('title')
    .exists({ values: 'null' })
    .withMessage('title is required')
    .bail()
    .isString()
    .withMessage('title must be text')
    .bail()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('title must be 3 to 150 characters long');

const nullableText = (field, maxLength) => () =>
  body(field)
    .optional()
    .custom((value) => {
      if (value !== null && typeof value !== 'string') {
        throw new Error(`${field} must be text`);
      }
      if (typeof value === 'string' && value.trim().length > maxLength) {
        throw new Error(`${field} must be at most ${maxLength} characters long`);
      }
      return true;
    })
    .customSanitizer((value) => (typeof value === 'string' ? value.trim() : value));

const description = nullableText('description', 1000);

const subject = () =>
  body('subject')
    .exists({ values: 'null' })
    .withMessage('subject is required')
    .bail()
    .isString()
    .withMessage('subject must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('subject must be 2 to 100 characters long');

const gradeLevel = nullableText('grade_level', 50);

const isPublic = () =>
  body('is_public')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('is_public must be true or false');

const createRules = [title(), description(), subject(), gradeLevel(), isPublic()];

const UPDATABLE_FIELDS = ['title', 'description', 'subject', 'grade_level', 'is_public'];

const updateRules = [
  idParam,
  title().optional(),
  description(),
  subject().optional(),
  gradeLevel(),
  isPublic(),
  oneOf(
    UPDATABLE_FIELDS.map((field) => body(field).exists()),
    { message: `send at least one of: ${UPDATABLE_FIELDS.join(', ')}` }
  ),
];

module.exports = {
  idParam,
  listRules,
  getRules,
  createRules,
  updateRules,
};
