const express = require("express");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const {
    register,
    login,
    refresh,
    logout,
    me
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

const {
    registerValidation,
    loginValidation
} = require("../utils/validation");


// ==========================================
// LOGIN RATE LIMITER
// ==========================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    },
    skipSuccessfulRequests: true
});


// ==========================================
// REGISTRATION RATE LIMITER
// ==========================================

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Please try again later."
    }
});


// ==========================================
// REFRESH TOKEN RATE LIMITER
// ==========================================

const refreshLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many session refresh requests. Please try again later."
    }
});


// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

router.post(
    "/register",
    registerLimiter,
    registerValidation,
    register
);

router.post(
    "/login",
    loginLimiter,
    loginValidation,
    login
);

router.post(
    "/refresh",
    refreshLimiter,
    refresh
);

router.post(
    "/logout",
    logout
);

router.get(
    "/me",
    authMiddleware,
    me
);

module.exports = router;