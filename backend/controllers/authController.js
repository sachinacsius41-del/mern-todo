
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");
const Session = require("../models/Session");

const {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    getRefreshTokenExpiry
} = require("../utils/tokenUtils");

// ==========================================
// COOKIE CONFIGURATION
// ==========================================

const COOKIE_OPTIONS = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
};

const setAuthCookies = (res, accessToken, refreshToken) => {
    res.cookie("accessToken", accessToken, {
        ...COOKIE_OPTIONS,
        maxAge: 10 * 60 * 1000,
        path: "/"
    });

    res.cookie("refreshToken", refreshToken, {
        ...COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/auth"
    });
};

const clearAuthCookies = (res) => {
    res.clearCookie("accessToken", {
        ...COOKIE_OPTIONS,
        path: "/"
    });

    res.clearCookie("refreshToken", {
        ...COOKIE_OPTIONS,
        path: "/api/auth"
    });
};

// ==========================================
// REGISTER
// ==========================================

exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email,
            passwordHash
        });

        res.status(201).json({
            message: "Account created successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Unable to create account with these details"
            });
        }

        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Registration failed"
        });
    }
};

// ==========================================
// LOGIN
// ==========================================

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email })
            .select("+passwordHash");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const refreshToken = generateRefreshToken();

        const session = await Session.create({
            userId: user._id,
            tokenHash: hashRefreshToken(refreshToken),
            familyId: crypto.randomUUID(),
            expiresAt: getRefreshTokenExpiry()
        });

        const accessToken = generateAccessToken(
            user._id,
            session._id
        );

        setAuthCookies(res, accessToken, refreshToken);

        res.status(200).json({
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });
    }
};

// ==========================================
// REFRESH TOKEN ROTATION
// ==========================================

exports.refresh = async (req, res) => {
    try {
        const oldToken = req.cookies?.refreshToken;

        if (!oldToken) {
            clearAuthCookies(res);

            return res.status(401).json({
                message: "Refresh token missing"
            });
        }

        const oldTokenHash = hashRefreshToken(oldToken);

        const oldSession = await Session.findOne({
            tokenHash: oldTokenHash
        }).select("+tokenHash");

        if (!oldSession) {
            clearAuthCookies(res);

            return res.status(401).json({
                message: "Invalid refresh token"
            });
        }

        // Detect expired sessions
        if (oldSession.expiresAt <= new Date()) {
            clearAuthCookies(res);

            return res.status(401).json({
                message: "Session expired"
            });
        }

        // Detect reuse of an already-revoked token
        if (oldSession.revokedAt) {
            await Session.updateMany(
                { familyId: oldSession.familyId },
                { revokedAt: new Date() }
            );

            clearAuthCookies(res);

            return res.status(401).json({
                message: "Refresh token reuse detected. Please log in again."
            });
        }

        // Atomically revoke the old session.
        // Only one concurrent request can successfully rotate it.
        const revokedSession = await Session.findOneAndUpdate(
            {
                _id: oldSession._id,
                revokedAt: null
            },
            {
                revokedAt: new Date()
            },
            {
                new: true
            }
        );

        if (!revokedSession) {
            await Session.updateMany(
                { familyId: oldSession.familyId },
                { revokedAt: new Date() }
            );

            clearAuthCookies(res);

            return res.status(401).json({
                message: "Refresh token reuse detected. Please log in again."
            });
        }

        // Create a new refresh token and session
        const newRefreshToken = generateRefreshToken();

        const newSession = await Session.create({
            userId: oldSession.userId,
            tokenHash: hashRefreshToken(newRefreshToken),
            familyId: oldSession.familyId,
            expiresAt: getRefreshTokenExpiry()
        });

        const newAccessToken = generateAccessToken(
            oldSession.userId,
            newSession._id
        );

        setAuthCookies(res, newAccessToken, newRefreshToken);

        res.status(200).json({
            message: "Session refreshed successfully"
        });

    } catch (error) {
        console.error("Refresh error:", error.message);

        clearAuthCookies(res);

        res.status(500).json({
            message: "Unable to refresh session"
        });
    }
};

// ==========================================
// LOGOUT
// ==========================================

exports.logout = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        if (refreshToken) {
            const tokenHash = hashRefreshToken(refreshToken);

            const session = await Session.findOne({
                tokenHash
            }).select("+tokenHash");

            if (session) {
                await Session.updateMany(
                    { familyId: session.familyId },
                    { revokedAt: new Date() }
                );
            }
        }

        clearAuthCookies(res);

        res.status(200).json({
            message: "Logged out successfully"
        });

    } catch (error) {
        console.error("Logout error:", error.message);

        clearAuthCookies(res);

        res.status(500).json({
            message: "Logout failed"
        });
    }
};

// ==========================================
// GET CURRENT USER
// ==========================================

exports.me = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("name email createdAt");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({ user });

    } catch (error) {
        res.status(500).json({
            message: "Unable to retrieve user"
        });
    }
};
