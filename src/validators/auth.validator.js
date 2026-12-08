const { body, param } = require('express-validator');

const registerRules = [
  body('school_id')
    .exists({ values: 'null' })
    .withMessage('school_id is required')
    .bail()
    .isString()
    .withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^[0-9]{4}-?[0-9]{4}$/)
    .withMessage('school_id must be 8 digits, optionally separated by a hyphen'),
  body('full_name')
    .exists({ values: 'null' })
    .withMessage('full_name is required')
    .bail()
    .isString()
    .withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('full_name must be 2 to 100 characters long'),
  body('email')
    .exists({ values: 'null' })
    .withMessage('email is required')
    .bail()
    .isString()
    .withMessage('email must be text')
    .bail()
    .trim()
    .isEmail()
    .withMessage('email must be a valid email address')
    .bail()
    .isLength({ max: 255 })
    .withMessage('email must be at most 255 characters long')
    .normalizeEmail(),
  body('password')
    .exists({ values: 'null' })
    .withMessage('password is required')
    .bail()
    .isString()
    .withMessage('password must be text')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('password must be 8 to 72 characters long')
    .bail()
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage('password must include at least one letter and one number'),
];

const loginRules = [
  body('school_id')
    .exists({ values: 'null' })
    .withMessage('school_id is required')
    .bail()
    .isString()
    .withMessage('school_id must be text')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('school_id is required'),
  body('password')
    .exists({ values: 'null' })
    .withMessage('password is required')
    .bail()
    .isString()
    .withMessage('password must be text')
    .bail()
    .notEmpty()
    .withMessage('password is required'),
];

const roleRules = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('id must be a positive whole number')
    .toInt(),
  body('role')
    .exists({ values: 'null' })
    .withMessage('role is required')
    .bail()
    .isString()
    .withMessage('role must be text')
    .bail()
    .isIn(['PLAYER', 'HOST', 'ADMIN'])
    .withMessage('role must be PLAYER, HOST, or ADMIN'),
];

module.exports = {
  registerRules,
  loginRules,
  roleRules,
};
