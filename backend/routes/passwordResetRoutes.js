const express = require("express");
const rateLimit = require("express-rate-limit");
const { body } = require("express-validator");

const {
    forgotPassword,
    resetPassword
} = require("../controllers/passwordResetController");

const validate = (rules) => [
    ...rules,
    (req, res, next) => {
        const { validationResult } = require("express-validator");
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

const router = express.Router();

// Limit password reset requests.
const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many password reset attempts. Please try again later."
    }
});

// POST /api/auth/forgot-password
router.post(
    "/forgot-password",
    passwordResetLimiter,
    validate([
        body("email")
            .isString()
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address")
            .normalizeEmail()
    ]),
    forgotPassword
);

// POST /api/auth/reset-password
router.post(
    "/reset-password",
    passwordResetLimiter,
    validate([
        body("token")
            .isString()
            .withMessage("Reset token is required"),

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
    ]),
    resetPassword
);

module.exports = router;