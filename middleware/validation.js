const { body, validationResult } = require('express-validator');

const validateUser = [
  body('username').notEmpty().withMessage('Username is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password')
    .if(body('password').exists())
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('fullName').notEmpty().withMessage('Full name is required'),
  body('role').isIn(['admin', 'teacher', 'student']).withMessage('Invalid role'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

const validateResult = [
  body('student').notEmpty().withMessage('Student is required'),
  body('semester').notEmpty().withMessage('Semester is required'),
  body('marks').isArray().withMessage('Marks must be an array'),
  body('marks.*.subject').notEmpty().withMessage('Subject name is required'),
  body('marks.*.subjectCode').notEmpty().withMessage('Subject code is required'),
  body('marks.*.internalMarks')
    .isFloat({ min: 0, max: 40 })
    .withMessage('Internal marks must be between 0 and 40'),
  body('marks.*.finalMarks')
    .isFloat({ min: 0, max: 60 })
    .withMessage('Final marks must be between 0 and 60'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];

module.exports = {
  validateUser,
  validateResult
};