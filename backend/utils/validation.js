
const { body, validationResult } = require("express-validator");

const validate = (rules) => [
    ...rules,

    (req, res, next) => {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: errors.array().map((error) => ({
                    field: error.path,
                    message: error.msg
                }))
            });
        }

        next();
    }
];

// ==========================================
// REGISTER VALIDATION
// ==========================================

const registerValidation = validate([
    body("name")
        .isString()
        .trim()
        .isLength({ min: 2, max: 60 })
        .withMessage("Name must be between 2 and 60 characters"),

    body("email")
        .isEmail()
        .withMessage("Enter a valid email address")
        .normalizeEmail(),

    body("password")
        .isString()
        .isLength({ min: 12, max: 72 })
        .withMessage("Password must be between 12 and 72 characters")
        .custom((value) => {
            if (Buffer.byteLength(value, "utf8") > 72) {
                throw new Error("Password exceeds the maximum byte length");
            }

            return true;
        })
]);

// ==========================================
// LOGIN VALIDATION
// ==========================================

const loginValidation = validate([
    body("email")
        .isEmail()
        .withMessage("Enter a valid email address")
        .normalizeEmail(),

    body("password")
        .isString()
        .notEmpty()
        .withMessage("Password is required")
        .isLength({ max: 72 })
        .withMessage("Invalid password")
]);

module.exports = {
    registerValidation,
    loginValidation
};
