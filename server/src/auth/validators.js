// Input validation with express-validator. Rejecting malformed input early is
// both a usability feature and a security control (defence in depth alongside
// parameterised SQL). Errors are returned as a structured 400 response.
import { body, validationResult } from 'express-validator';

// Uzbek phone format used as the login identifier, e.g. +998901234567
const PHONE = /^\+998\d{9}$/;

export const registerValidators = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Name is required'),
  body('phone').trim().matches(PHONE).withMessage('Phone must be in the form +998XXXXXXXXX'),
  body('password')
    .isLength({ min: 12 })
    .withMessage('Password must be at least 12 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a digit'),
];

export const loginValidators = [
  body('phone').trim().matches(PHONE).withMessage('Valid phone required'),
  body('password').isString().notEmpty().withMessage('Password required'),
];

export function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}
