
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const ACCESS_TOKEN_EXPIRY = "10m";
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

function generateAccessToken(userId, sessionId) {
    return jwt.sign(
        {
            sub: userId.toString(),
            sid: sessionId.toString()
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: ACCESS_TOKEN_EXPIRY,
            issuer: "mern-todo-api",
            audience: "mern-todo-client",
            algorithm: "HS256"
        }
    );
}

function generateRefreshToken() {
    return crypto.randomBytes(64).toString("hex");
}

function hashRefreshToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

function getRefreshTokenExpiry() {
    const expiry = new Date();

    expiry.setDate(
        expiry.getDate() + REFRESH_TOKEN_EXPIRY_DAYS
    );

    return expiry;
}

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    getRefreshTokenExpiry
};
