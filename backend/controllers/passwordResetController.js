const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Session = require("../models/Session");
const PasswordReset = require("../models/PasswordReset");

const sendPasswordResetEmail = require("../utils/emailService");

// ==========================================
// FORGOT PASSWORD
// ==========================================

const forgotPassword = async (req, res, next) => {
    try {
        const email = req.body.email.trim().toLowerCase();

        // Always use the same public response.
        const genericMessage =
            "If an account exists with this email, a password reset link will be sent.";

        const user = await User.findOne({ email });

        // Do not reveal whether an email is registered.
        if (!user) {
            return res.status(200).json({
                success: true,
                message: genericMessage
            });
        }

        // Invalidate any previous reset requests.
        await PasswordReset.deleteMany({
            userId: user._id
        });

        // Generate a secure random token.
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store only the SHA-256 hash in MongoDB.
        const tokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Token expires in 15 minutes.
        const expiresAt = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await PasswordReset.create({
            userId: user._id,
            tokenHash,
            expiresAt
        });

        const frontendUrl =
            process.env.FRONTEND_URL || process.env.CLIENT_URL;

        if (!frontendUrl) {
            throw new Error("Frontend URL is missing");
        }

        const resetUrl = new URL(
            "/reset-password",
            frontendUrl
        );

        resetUrl.searchParams.set("token", resetToken);

        try {
            await sendPasswordResetEmail(
                user.email,
                resetUrl.toString()
            );
        } catch (emailError) {
            // Do not leave an unusable reset token in the database.
            await PasswordReset.deleteMany({
                userId: user._id
            });

            // Log the actual error only on the server.
            console.error(
                "Password reset email failed:",
                emailError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: genericMessage
        });

    } catch (error) {
        next(error);
    }
};


// ==========================================
// RESET PASSWORD
// ==========================================

const resetPassword = async (req, res, next) => {
    try {
        const { token, password } = req.body;

        // Validate token format.
        if (
            typeof token !== "string" ||
            !/^[a-f0-9]{64}$/i.test(token)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset link."
            });
        }

        // Password validation.
        if (
            typeof password !== "string" ||
            password.length < 12 ||
            password.length > 72 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 12 and 72 characters."
            });
        }

        // Hash the submitted token.
        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find a valid, unused token.
        const resetRecord = await PasswordReset.findOne({
            tokenHash,
            usedAt: null,
            expiresAt: { $gt: new Date() }
        }).select("+tokenHash");

        if (!resetRecord) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset link."
            });
        }

        // Hash the new password.
        const passwordHash = await bcrypt.hash(password, 12);

        // Atomically consume the token.
        // Only one request can successfully use it.
        const consumedToken = await PasswordReset.findOneAndUpdate(
            {
                _id: resetRecord._id,
                usedAt: null,
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    usedAt: new Date()
                }
            },
            {
                new: true
            }
        );

        if (!consumedToken) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired password reset link."
            });
        }

        // Update the user's password.
        const updatedUser = await User.findByIdAndUpdate(
            resetRecord.userId,
            {
                $set: {
                    passwordHash
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedUser) {
            return res.status(400).json({
                success: false,
                message: "Unable to reset password. Please try again."
            });
        }

        // Revoke all active sessions for this user.
        await Session.updateMany(
            {
                userId: resetRecord.userId,
                revokedAt: null
            },
            {
                $set: {
                    revokedAt: new Date()
                }
            }
        );

        // Invalidate any other outstanding reset requests.
        await PasswordReset.deleteMany({
            userId: resetRecord.userId,
            _id: { $ne: resetRecord._id }
        });

        // Clear authentication cookies.
        const cookieOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        };

        res.clearCookie("accessToken", {
            ...cookieOptions,
            path: "/"
        });

        res.clearCookie("refreshToken", {
            ...cookieOptions,
            path: "/api/auth"
        });

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please log in again."
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    forgotPassword,
    resetPassword
};