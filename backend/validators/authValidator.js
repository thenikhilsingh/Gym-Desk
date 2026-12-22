const { body, validationResult } = require("express-validator");

const registerValidator = [
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required!")
    .isLength({ max: 100 })
    .withMessage("First name must be 100 characters or fewer"),

  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required!")
    .isLength({ max: 100 })
    .withMessage("Last name must be 100 characters or fewer"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required!")
    .isEmail()
    .withMessage("Please enter a valid email address")
    .normalizeEmail(),

  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required!")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

const loginValidator = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required!")
    .isEmail()
    .withMessage("Please enter a valid email address")
    .normalizeEmail(),

  body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required!")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

const changePasswordValidator = [
  body("newPassword")
    .trim()
    .notEmpty()
    .withMessage("New password is required!")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

module.exports = {
  validationResult,
  registerValidator,
  loginValidator,
  changePasswordValidator,
};
